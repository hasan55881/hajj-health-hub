export const FACILITY_ROLES = ['facility_admin', 'staff', 'receptionist', 'nurse', 'doctor', 'pharmacist', 'lab_tech', 'radiology_tech', 'viewer'] as const;
export type StaffRow = { full_name: string; email: string; role: typeof FACILITY_ROLES[number]; specialty_ar?: string; specialty_en?: string };
export function validateStaffRows(rows: unknown): { rows: StaffRow[]; errors: string[] } {
  const errors: string[] = [];
  if (!Array.isArray(rows) || !rows.length || rows.length > 50) return { rows: [], errors: ['يجب أن يحتوي الملف على 1 إلى 50 موظفاً / File must contain 1–50 staff.'] };
  const seen = new Set<string>();
  const normalized: StaffRow[] = [];
  rows.forEach((value, index) => {
    const r = value && typeof value === 'object' ? value as Record<string, unknown> : {};
    const text = (key: string) => typeof r[key] === 'string' ? (r[key] as string).trim() : '';
    const row = { full_name: text('full_name'), email: text('email').toLowerCase(), role: text('role'), specialty_ar: text('specialty_ar'), specialty_en: text('specialty_en') };
    const at = `صف / Row ${index + 2}: `;
    if (!row.full_name || row.full_name.length > 150) errors.push(at + 'الاسم مطلوب (150 حرفاً كحد أقصى) / Name required (max 150).');
    if (row.email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(row.email)) errors.push(at + 'بريد غير صحيح / Invalid email.');
    if (seen.has(row.email)) errors.push(at + 'بريد مكرر / Duplicate email.');
    seen.add(row.email);
    if (!(FACILITY_ROLES as readonly string[]).includes(row.role)) errors.push(at + 'صلاحية غير متاحة للمنشأة / Invalid facility role.');
    if (row.specialty_ar.length > 150 || row.specialty_en.length > 150) errors.push(at + 'التخصص أطول من المسموح / Specialty too long.');
    normalized.push(row as StaffRow);
  });
  return { rows: normalized, errors };
}
