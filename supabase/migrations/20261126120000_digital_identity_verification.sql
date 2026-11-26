-- Manual identity review is independent of the withdrawal payment decision.
ALTER TABLE public.profiles
  ADD COLUMN identity_verification_status text NOT NULL DEFAULT 'not_requested'
    CHECK (identity_verification_status IN ('not_requested', 'pending', 'verified', 'rejected')),
  ADD COLUMN identity_verification_requested_at timestamptz,
  ADD COLUMN identity_verification_reviewed_at timestamptz,
  ADD COLUMN identity_verification_reviewed_by uuid,
  ADD COLUMN identity_verification_message text
    CHECK (char_length(identity_verification_message) <= 1000);

-- Include existing withdrawals which are still awaiting a decision.
UPDATE public.profiles AS profile
SET identity_verification_status = 'pending',
    identity_verification_requested_at = requests.requested_at
FROM (
  SELECT customer_id, coalesce(min(created_at), now()) AS requested_at
  FROM public.transaction_requests
  WHERE type = 'withdraw' AND status IN ('pending', 'processing')
  GROUP BY customer_id
) AS requests
WHERE profile.id = requests.customer_id;

CREATE TABLE public.identity_verification_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  previous_status text NOT NULL,
  status text NOT NULL,
  client_message text,
  changed_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX identity_verification_history_customer_idx
  ON public.identity_verification_history(customer_id, created_at DESC);
ALTER TABLE public.identity_verification_history ENABLE ROW LEVEL SECURITY;
INSERT INTO public.identity_verification_history
  (customer_id, previous_status, status, created_at)
SELECT id, 'not_requested', 'pending', identity_verification_requested_at
FROM public.profiles WHERE identity_verification_status = 'pending';

CREATE FUNCTION public.can_review_identity_verification(p_customer_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT auth.uid() IS NOT NULL AND auth.uid() <> p_customer_id AND (
    public.has_role(auth.uid(), 'admin'::public.app_role)
    OR ((public.has_role(auth.uid(), 'group_admin'::public.app_role)
         OR public.has_role(auth.uid(), 'supervisor'::public.app_role))
        AND public.is_same_group(auth.uid(), p_customer_id))
    OR (public.has_role(auth.uid(), 'agent'::public.app_role)
        AND EXISTS (SELECT 1 FROM public.profiles
                    WHERE id = p_customer_id AND assigned_to = auth.uid()))
  );
$$;
REVOKE ALL ON FUNCTION public.can_review_identity_verification(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.can_review_identity_verification(uuid) TO authenticated;

CREATE POLICY "Authorized staff can read identity review history"
ON public.identity_verification_history FOR SELECT TO authenticated
USING (public.can_review_identity_verification(customer_id));
GRANT SELECT ON public.identity_verification_history TO authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.identity_verification_history FROM anon, authenticated;

CREATE FUNCTION public.protect_identity_verification()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.identity_verification_status <> 'not_requested'
       OR NEW.identity_verification_requested_at IS NOT NULL
       OR NEW.identity_verification_reviewed_at IS NOT NULL
       OR NEW.identity_verification_reviewed_by IS NOT NULL
       OR NEW.identity_verification_message IS NOT NULL THEN
      RAISE EXCEPTION 'Identity verification must be reviewed through the CRM' USING ERRCODE = '42501';
    END IF;
    RETURN NEW;
  END IF;

  IF ROW(NEW.identity_verification_status, NEW.identity_verification_requested_at,
         NEW.identity_verification_reviewed_at, NEW.identity_verification_reviewed_by,
         NEW.identity_verification_message)
     IS NOT DISTINCT FROM
     ROW(OLD.identity_verification_status, OLD.identity_verification_requested_at,
         OLD.identity_verification_reviewed_at, OLD.identity_verification_reviewed_by,
         OLD.identity_verification_message) THEN
    RETURN NEW;
  END IF;

  IF NOT public.can_review_identity_verification(OLD.id) THEN
    -- Clients can start the initial review only after submitting a withdrawal.
    IF NOT (auth.uid() IS NOT NULL AND auth.uid() = OLD.id
        AND OLD.identity_verification_status = 'not_requested'
        AND NEW.identity_verification_status = 'pending'
        AND NEW.identity_verification_message IS NULL
        AND EXISTS (SELECT 1 FROM public.transaction_requests
                    WHERE customer_id = OLD.id AND type = 'withdraw' AND status = 'pending')) THEN
      RAISE EXCEPTION 'Only authorized CRM staff can review identity verification' USING ERRCODE = '42501';
    END IF;
  END IF;

  IF NEW.identity_verification_status = OLD.identity_verification_status
     OR NEW.identity_verification_status = 'not_requested'
     OR (NEW.identity_verification_status IN ('verified', 'rejected')
         AND OLD.identity_verification_status <> 'pending') THEN
    RAISE EXCEPTION 'Invalid identity verification transition' USING ERRCODE = '22023';
  END IF;
  NEW.identity_verification_message := nullif(trim(NEW.identity_verification_message), '');
  IF NEW.identity_verification_status = 'rejected' AND NEW.identity_verification_message IS NULL THEN
    RAISE EXCEPTION 'Explain what the client needs to correct' USING ERRCODE = '22023';
  END IF;
  IF NEW.identity_verification_status = 'pending' THEN
    NEW.identity_verification_requested_at := now();
    NEW.identity_verification_reviewed_at := NULL;
    NEW.identity_verification_reviewed_by := NULL;
  ELSE
    NEW.identity_verification_requested_at := OLD.identity_verification_requested_at;
    NEW.identity_verification_reviewed_at := now();
    NEW.identity_verification_reviewed_by := auth.uid();
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER protect_identity_verification_trg
BEFORE INSERT OR UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.protect_identity_verification();

CREATE FUNCTION public.record_identity_verification_review()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF NEW.identity_verification_status IS DISTINCT FROM OLD.identity_verification_status THEN
    INSERT INTO public.identity_verification_history
      (customer_id, previous_status, status, client_message, changed_by)
    VALUES (NEW.id, OLD.identity_verification_status, NEW.identity_verification_status,
            NEW.identity_verification_message, auth.uid());
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER record_identity_verification_review_trg
AFTER UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.record_identity_verification_review();

CREATE FUNCTION public.review_identity_verification(
  p_customer_id uuid, p_status text, p_expected_status text, p_message text DEFAULT NULL
)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_status text;
BEGIN
  IF NOT public.can_review_identity_verification(p_customer_id) THEN
    RAISE EXCEPTION 'You do not have permission to review this customer' USING ERRCODE = '42501';
  END IF;
  IF p_status IS NULL OR p_status NOT IN ('pending', 'verified', 'rejected') THEN
    RAISE EXCEPTION 'Invalid verification status' USING ERRCODE = '22023';
  END IF;
  SELECT identity_verification_status INTO v_status FROM public.profiles
  WHERE id = p_customer_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Customer not found'; END IF;
  IF v_status IS DISTINCT FROM p_expected_status THEN
    RAISE EXCEPTION 'Verification has changed. Refresh this customer before reviewing again.' USING ERRCODE = '40001';
  END IF;
  UPDATE public.profiles
  SET identity_verification_status = p_status, identity_verification_message = p_message
  WHERE id = p_customer_id;
END;
$$;
REVOKE ALL ON FUNCTION public.review_identity_verification(uuid, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.review_identity_verification(uuid, text, text, text) TO authenticated;

CREATE FUNCTION public.request_identity_verification_on_withdrawal()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF NEW.type = 'withdraw' THEN
    UPDATE public.profiles
    SET identity_verification_status = 'pending'
    WHERE id = NEW.customer_id AND identity_verification_status = 'not_requested';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER request_identity_verification_on_withdrawal_trg
AFTER INSERT ON public.transaction_requests
FOR EACH ROW EXECUTE FUNCTION public.request_identity_verification_on_withdrawal();

CREATE FUNCTION public.require_verified_identity_for_withdrawal()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_status text;
BEGIN
  IF NEW.type <> 'withdraw' OR NEW.status NOT IN ('approved', 'processing') THEN RETURN NEW; END IF;
  IF TG_OP = 'UPDATE' THEN
    IF NEW.status = OLD.status AND NEW.customer_id = OLD.customer_id AND NEW.type = OLD.type THEN RETURN NEW; END IF;
  END IF;
  SELECT identity_verification_status INTO v_status FROM public.profiles
  WHERE id = NEW.customer_id FOR UPDATE;
  IF v_status IS DISTINCT FROM 'verified' THEN
    RAISE EXCEPTION 'Digital identity verification must be approved in the CRM before processing this withdrawal' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER require_verified_identity_for_withdrawal_trg
BEFORE INSERT OR UPDATE OF status, customer_id, type ON public.transaction_requests
FOR EACH ROW EXECUTE FUNCTION public.require_verified_identity_for_withdrawal();

NOTIFY pgrst, 'reload schema';
