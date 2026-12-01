-- Require identity verification before accepting withdrawal requests.
-- Keep the existing staff permissions, audit trail, and review RPC.

CREATE OR REPLACE FUNCTION public.protect_identity_verification()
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
    -- Clients may request an initial review before submitting a withdrawal.
    IF NOT (auth.uid() IS NOT NULL AND auth.uid() = OLD.id
        AND OLD.identity_verification_status = 'not_requested'
        AND NEW.identity_verification_status = 'pending'
        AND NEW.identity_verification_message IS NULL) THEN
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
CREATE OR REPLACE FUNCTION public.require_verified_identity_for_withdrawal()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_status text;
BEGIN
  IF NEW.type <> 'withdraw' THEN RETURN NEW; END IF;

  IF TG_OP = 'UPDATE' THEN
    -- Allow staff to reject or cancel existing requests without verification.
    IF NEW.status NOT IN ('pending', 'approved', 'processing') THEN RETURN NEW; END IF;
    IF NEW.status IS NOT DISTINCT FROM OLD.status
       AND NEW.customer_id IS NOT DISTINCT FROM OLD.customer_id
       AND NEW.type IS NOT DISTINCT FROM OLD.type THEN RETURN NEW; END IF;
  END IF;

  SELECT identity_verification_status INTO v_status FROM public.profiles
  WHERE id = NEW.customer_id FOR UPDATE;
  IF v_status IS DISTINCT FROM 'verified' THEN
    RAISE EXCEPTION 'Identity verification must be approved before submitting a withdrawal request'
      USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS require_verified_identity_for_withdrawal_trg
  ON public.transaction_requests;
CREATE TRIGGER require_verified_identity_for_withdrawal_trg
BEFORE INSERT OR UPDATE OF status, customer_id, type ON public.transaction_requests
FOR EACH ROW EXECUTE FUNCTION public.require_verified_identity_for_withdrawal();

NOTIFY pgrst, 'reload schema';
