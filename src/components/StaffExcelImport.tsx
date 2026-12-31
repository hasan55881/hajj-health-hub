import { useState } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { ROLE_LABEL } from '@/lib/roles';
import { validateStaffRows, type StaffRow } from '../../supabase/functions/_shared/staff-import';

type Result = { email: string; ok: boolean; message: string };
export default function StaffExcelImport({ onImported }: { onImported: () => void }) {
  const { lang } = useLanguage();
  const ar = lang === 'ar';
  const [rows, setRows] = useState<StaffRow[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [results, setResults] = useState<Result[]>([]);
  const [busy, setBusy] = useState(false);
  const [reading, setReading] = useState(false);
  const read = async (file?: File) => {
    setRows([]); setErrors([]); setResults([]);
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.xlsx') || file.size > 2 * 1024 * 1024) {
      setErrors([ar ? 'اختر ملف xlsx بحجم لا يتجاوز 2 ميجابايت.' : 'Choose an xlsx file up to 2 MB.']); return;
    }
    setReading(true);
    try {
      const XLSX = await import('xlsx');
      const wb = XLSX.read(await file.arrayBuffer(), { type: 'array' });
      if (!wb.Sheets.Staff) throw new Error(ar ? 'ورقة Staff غير موجودة؛ استخدم القالب.' : 'Staff sheet missing; use the template.');
      const raw = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets.Staff, { defval: '' });
      const checked = validateStaffRows(raw);
      setRows(checked.rows); setErrors(checked.errors);
    } catch (e) { setErrors([e instanceof Error ? e.message : (ar ? 'تعذر قراءة الملف.' : 'Unable to read file.')]); }
    finally { setReading(false); }
  };
  const invite = async () => {
    setBusy(true); setErrors([]);
    try {
      const { data, error } = await supabase.functions.invoke('invite-staff', { body: { rows } });
      if (error || data?.error) throw new Error(data?.error || (ar ? 'تعذر إرسال الدعوات. تحقق من صلاحيتك وتفعيل المنشأة.' : 'Unable to send invitations. Check your permissions and facility approval.'));
      setResults(data.results); setRows(rows.filter(r => !data.results.some((v: Result) => v.ok && v.email === r.email))); onImported();
    } catch(e) { setErrors([e instanceof Error ? e.message : String(e)]); }
    finally { setBusy(false); }
  };
  return <Card><CardContent className="p-6 space-y-4">
    <h2 className="font-semibold">{ar ? 'استيراد موظفي المنشأة من Excel' : 'Import facility staff from Excel'}</h2>
    <p className="text-sm text-muted-foreground">{ar ? 'حمّل القالب وأدخل الاسم والبريد والصلاحية. البريد هو اسم الدخول؛ لا تضع كلمات مرور. راجع البيانات ثم أرسل الدعوات ليختار كل موظف كلمة مروره. الحد 50 موظفاً للملف.' : 'Download the template and enter names, emails and roles. Email is the login; do not add passwords. Review, then send invitations so each employee chooses their password. Maximum 50 staff per file.'}</p>
    <Button variant="outline" asChild><a href="/downloads/staff-template.xlsx" download="staff-template.xlsx">{ar ? 'تحميل قالب Excel' : 'Download Excel template'}</a></Button>
    <div className="space-y-2"><Label htmlFor="staff-excel">{ar ? 'رفع ملف الموظفين' : 'Upload staff file'}</Label><Input id="staff-excel" type="file" accept=".xlsx" disabled={busy || reading} onChange={e => read(e.target.files?.[0])} /></div>
    {reading && <p role="status">{ar ? 'جارٍ قراءة الملف…' : 'Reading file…'}</p>}
    {!!errors.length && <div role="alert" className="text-sm text-destructive space-y-1">{errors.map((e,i) => <p key={i}>{e}</p>)}</div>}
    {!!rows.length && <><div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b"><th className="p-2 text-start">{ar ? 'الاسم' : 'Name'}</th><th className="p-2 text-start">{ar ? 'البريد / اسم الدخول' : 'Email / Login'}</th><th className="p-2 text-start">{ar ? 'الصلاحية' : 'Role'}</th><th className="p-2 text-start">{ar ? 'التخصص' : 'Specialty'}</th></tr></thead><tbody>{rows.map((r,i) => <tr className="border-b" key={i}><td className="p-2">{r.full_name}</td><td className="p-2" dir="ltr">{r.email}</td><td className="p-2">{ROLE_LABEL[r.role]?.[lang] || r.role}</td><td className="p-2">{r.role === 'doctor' ? (ar ? r.specialty_ar : r.specialty_en) || '—' : '—'}</td></tr>)}</tbody></table></div>
    <Button disabled={busy || reading || !!errors.length} onClick={invite}>{busy ? (ar ? 'جارٍ إرسال الدعوات…' : 'Sending invitations…') : (ar ? `تأكيد وإرسال ${rows.length} دعوة` : `Confirm and send ${rows.length} invitations`)}</Button></>}
    {!!results.length && <div role="status" className="text-sm space-y-2">{results.map(r => <p key={r.email} className={r.ok ? 'text-success' : 'text-destructive'}><span dir="ltr">{r.email}</span>: {r.message}</p>)}</div>}
  </CardContent></Card>;
}
