export type IdentityVerificationStatus = 'not_requested' | 'pending' | 'verified' | 'rejected';

export interface IdentityVerificationFields {
  identity_verification_status?: string | null;
  identity_verification_requested_at?: string | null;
  identity_verification_reviewed_at?: string | null;
  identity_verification_reviewed_by?: string | null;
  identity_verification_message?: string | null;
}

export function identityVerificationStatus(profile?: IdentityVerificationFields | null): IdentityVerificationStatus {
  const status = profile?.identity_verification_status;
  return status === 'pending' || status === 'verified' || status === 'rejected' ? status : 'not_requested';
}
