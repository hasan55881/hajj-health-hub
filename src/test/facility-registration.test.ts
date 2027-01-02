import { describe, expect, it, vi } from 'vitest';
import { MAX_DOCUMENT_BYTES, PENDING_FACILITY, registerFacility, validateDocument, type RegistrationSteps } from '../../supabase/functions/register-facility/core';
function steps(): RegistrationSteps {
  return { createFacility: vi.fn().mockResolvedValue(undefined), uploadDocuments: vi.fn().mockResolvedValue(undefined), createAccount: vi.fn().mockResolvedValue('new-user'), configureAccount: vi.fn().mockResolvedValue(undefined), deleteAccount: vi.fn().mockResolvedValue(undefined), deleteDocuments: vi.fn().mockResolvedValue(undefined), deleteFacility: vi.fn().mockResolvedValue(undefined) };
}
describe('facility registration rules', () => {
  it('keeps the new manager pending with only the facility-admin role', async () => {
    const s = steps(); await registerFacility(s);
    expect(s.configureAccount).toHaveBeenCalledWith('new-user', { status: 'pending', role: 'facility_admin' });
    expect(PENDING_FACILITY.role).not.toBe('admin');
    expect(s.deleteAccount).not.toHaveBeenCalled();
  });
  it('rolls back the facility and uploaded files if account creation fails, without deleting an existing account', async () => {
    const s = steps(); vi.mocked(s.createAccount).mockRejectedValue(new Error());
    await expect(registerFacility(s)).rejects.toMatchObject({ code: 'account_failed' });
    expect(s.deleteFacility).toHaveBeenCalledOnce(); expect(s.deleteDocuments).toHaveBeenCalledOnce(); expect(s.deleteAccount).not.toHaveBeenCalled();
  });
  it('does not create an account when upload fails and removes partial files', async () => {
    const s = steps(); vi.mocked(s.uploadDocuments).mockRejectedValue(new Error());
    await expect(registerFacility(s)).rejects.toMatchObject({ code: 'upload_failed' });
    expect(s.createAccount).not.toHaveBeenCalled(); expect(s.deleteDocuments).toHaveBeenCalledOnce(); expect(s.deleteFacility).toHaveBeenCalledOnce();
  });
  it('removes the newly created account when linking fails', async () => {
    const s = steps(); vi.mocked(s.configureAccount).mockRejectedValue(new Error());
    await expect(registerFacility(s)).rejects.toMatchObject({ code: 'setup_failed' });
    expect(s.deleteAccount).toHaveBeenCalledWith('new-user'); expect(s.deleteFacility).toHaveBeenCalledOnce();
  });
  it('reports failed rollback and continues the remaining cleanup', async () => {
    const s = steps(); vi.mocked(s.configureAccount).mockRejectedValue(new Error()); vi.mocked(s.deleteAccount).mockRejectedValue(new Error());
    await expect(registerFacility(s)).rejects.toMatchObject({ code: 'review_required' });
    expect(s.deleteDocuments).toHaveBeenCalledOnce(); expect(s.deleteFacility).toHaveBeenCalledOnce();
  });
  it('accepts only supported non-empty documents up to 5 MB', () => {
    expect(() => validateDocument({ size: MAX_DOCUMENT_BYTES, type: 'application/pdf' })).not.toThrow();
    for (const file of [{ size: MAX_DOCUMENT_BYTES + 1, type: 'application/pdf' }, { size: 0, type: 'image/png' }, { size: 12, type: 'image/svg+xml' }]) expect(() => validateDocument(file)).toThrow();
  });
});
