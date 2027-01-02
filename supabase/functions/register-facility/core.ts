export const MAX_DOCUMENT_BYTES = 5 * 1024 * 1024;
export const DOCUMENT_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
export const PENDING_FACILITY = { status: 'pending' as const, role: 'facility_admin' as const };
export type RegistrationCode = 'invalid_input' | 'invalid_document' | 'facility_failed' | 'upload_failed' | 'account_failed' | 'setup_failed' | 'review_required';
export class RegistrationError extends Error {
  constructor(public code: RegistrationCode) { super(code); }
}
export function validateDocument(file: { size: number; type: string }) {
  if (!file.size || file.size > MAX_DOCUMENT_BYTES || !DOCUMENT_TYPES.includes(file.type)) throw new RegistrationError('invalid_document');
}
export type RegistrationSteps = {
  createFacility: () => Promise<void>;
  uploadDocuments: () => Promise<void>;
  createAccount: () => Promise<string>;
  configureAccount: (userId: string, assignment: typeof PENDING_FACILITY) => Promise<void>;
  deleteAccount: (userId: string) => Promise<void>;
  deleteDocuments: () => Promise<void>;
  deleteFacility: () => Promise<void>;
};
// Only a newly-created account ID may enter this workflow. Existing accounts must never be deleted.
export async function registerFacility(steps: RegistrationSteps) {
  let newUserId: string | undefined;
  let stage: RegistrationCode = 'facility_failed';
  try {
    await steps.createFacility();
    stage = 'upload_failed';
    await steps.uploadDocuments();
    stage = 'account_failed';
    newUserId = await steps.createAccount();
    if (!newUserId) throw new RegistrationError('account_failed');
    stage = 'setup_failed';
    await steps.configureAccount(newUserId, PENDING_FACILITY);
  } catch (error) {
    let cleanupFailed = false;
    // Continue cleanup even when one operation fails; surface incomplete rollback explicitly.
    for (const cleanup of [
      ...(newUserId ? [() => steps.deleteAccount(newUserId!)] : []),
      steps.deleteDocuments,
      steps.deleteFacility,
    ]) {
      try { await cleanup(); } catch { cleanupFailed = true; }
    }
    throw new RegistrationError(cleanupFailed ? 'review_required' : error instanceof RegistrationError ? error.code : stage);
  }
}
