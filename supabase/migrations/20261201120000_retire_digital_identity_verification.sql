-- Retire the digital identity verification workflow alongside its dashboard and
-- CRM controls. Withdrawal requests continue through the existing staff review.
-- Preserve profile fields and verification history for historical records.

DROP TRIGGER IF EXISTS request_identity_verification_on_withdrawal_trg
  ON public.transaction_requests;
DROP TRIGGER IF EXISTS require_verified_identity_for_withdrawal_trg
  ON public.transaction_requests;

DROP FUNCTION IF EXISTS public.request_identity_verification_on_withdrawal();
DROP FUNCTION IF EXISTS public.require_verified_identity_for_withdrawal();

NOTIFY pgrst, 'reload schema';
