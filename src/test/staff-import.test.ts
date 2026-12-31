import { describe, it, expect } from 'vitest';
import { FACILITY_ROLES, validateStaffRows } from '../../supabase/functions/_shared/staff-import';

const row = { full_name: 'أحمد محمد', email: 'doctor@example.com', role: 'doctor', specialty_ar: 'باطنية' };
describe('facility Excel import', () => {
  it('accepts all facility roles without central admin', () => {
    for (const role of FACILITY_ROLES) expect(validateStaffRows([{ ...row, role }]).errors).toEqual([]);
    expect(validateStaffRows([{ ...row, role: 'admin' }]).errors.length).toBeGreaterThan(0);
  });
  it('keeps doctor specialty and normalizes email without passwords', () => {
    const result = validateStaffRows([{ ...row, email: ' Doctor@Example.com ', password: 'not-to-import' }]);
    expect(result.rows[0]).toMatchObject({ email: 'doctor@example.com', specialty_ar: 'باطنية' });
    expect(result.rows[0]).not.toHaveProperty('password');
  });
  it('rejects duplicates regardless of email capitalization', () => {
    expect(validateStaffRows([row, { ...row, email: 'Doctor@Example.com' }]).errors.join()).toContain('Duplicate');
  });
  it('requires a name, email and valid role', () => {
    expect(validateStaffRows([{ full_name: '', email: 'invalid', role: 'unknown' }]).errors).toHaveLength(3);
  });
  it('rejects empty imports and more than 50 staff', () => {
    expect(validateStaffRows([]).errors).toHaveLength(1);
    expect(validateStaffRows(Array(51).fill(row)).errors).toHaveLength(1);
  });
});