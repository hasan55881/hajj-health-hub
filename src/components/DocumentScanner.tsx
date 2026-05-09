import React, { useEffect, useRef, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Camera, Upload, ScanLine, AlertCircle, Loader2, X } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useToast } from '@/hooks/use-toast';
import { BrowserMultiFormatReader } from '@zxing/browser';
import { parse as parseMrz } from 'mrz';

export type ScannedData = {
  full_name?: string;
  passport_number?: string;
  nusk_number?: string;
  nationality?: string;
  age?: string;
  gender?: 'male' | 'female' | '';
  raw?: string;
  link?: string;
  source?: string;
};

interface Props {
  open: boolean;
  onClose: () => void;
  onConfirm: (data: ScannedData) => void;
}

const DocumentScanner: React.FC<Props> = ({ open, onClose, onConfirm }) => {
  const { lang } = useLanguage();
  const { toast } = useToast();
  const ar = lang === 'ar';
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const readerRef = useRef<BrowserMultiFormatReader | null>(null);
  const controlsRef = useRef<{ stop: () => void } | null>(null);

  const [mode, setMode] = useState<'idle' | 'camera' | 'processing'>('idle');
  const [error, setError] = useState<string | null>(null);
  const [extracted, setExtracted] = useState<ScannedData | null>(null);

  useEffect(() => {
    if (!open) {
      stopCamera();
      setMode('idle');
      setError(null);
      setExtracted(null);
    }
  }, [open]);

  const stopCamera = () => {
    try { controlsRef.current?.stop(); } catch {}
    controlsRef.current = null;
    if (videoRef.current?.srcObject) {
      (videoRef.current.srcObject as MediaStream).getTracks().forEach(t => t.stop());
      videoRef.current.srcObject = null;
    }
  };

  const interpretText = (text: string): ScannedData => {
    const data: ScannedData = { raw: text };

    // URL? (Nusk card often contains URL with id)
    const urlMatch = text.match(/https?:\/\/\S+/i);
    if (urlMatch) {
      data.link = urlMatch[0];
      data.source = 'url';
      const idMatch = urlMatch[0].match(/(?:id|nusk|n)[=/]([A-Za-z0-9-]+)/i) || urlMatch[0].match(/\/([A-Za-z0-9]{6,})(?:\?|$|\/)/);
      if (idMatch) data.nusk_number = idMatch[1];
      return data;
    }

    // MRZ? (2 or 3 lines, 30/36/44 chars, contains <)
    const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const mrzLines = lines.filter(l => /^[A-Z0-9<]+$/.test(l) && l.length >= 30);
    if (mrzLines.length >= 2) {
      try {
        const result: any = parseMrz(mrzLines);
        if (result?.fields) {
          const f = result.fields;
          data.source = 'mrz';
          data.full_name = [f.firstName, f.lastName].filter(Boolean).join(' ');
          data.passport_number = f.documentNumber || undefined;
          data.nationality = f.nationality || undefined;
          data.gender = f.sex === 'male' ? 'male' : f.sex === 'female' ? 'female' : '';
          if (f.birthDate) {
            const bd = String(f.birthDate);
            const yy = parseInt(bd.slice(0, 2));
            const year = yy > 30 ? 1900 + yy : 2000 + yy;
            data.age = String(new Date().getFullYear() - year);
          }
          return data;
        }
      } catch {}
    }

    // Try simple key=value pairs (some PDF417 IDs)
    const kv: Record<string, string> = {};
    text.split(/[\n;|]/).forEach(seg => {
      const m = seg.match(/^([A-Za-z_]+)\s*[:=]\s*(.+)$/);
      if (m) kv[m[1].toLowerCase()] = m[2].trim();
    });
    if (Object.keys(kv).length) {
      data.source = 'kv';
      data.full_name = kv.name || kv.fullname;
      data.passport_number = kv.passport || kv.passportnumber;
      data.nusk_number = kv.nusk || kv.id;
      data.nationality = kv.nationality || kv.country;
      return data;
    }

    // Looks like just an ID/number
    if (/^[A-Z0-9-]{4,}$/i.test(text.trim())) {
      data.source = 'id';
      data.nusk_number = text.trim();
    } else {
      data.source = 'unknown';
    }
    return data;
  };

  const handleResult = (text: string) => {
    stopCamera();
    const result = interpretText(text);
    setExtracted(result);
    setMode('idle');
  };

  const startCamera = async () => {
    setError(null);
    setMode('camera');
    try {
      const reader = new BrowserMultiFormatReader();
      readerRef.current = reader;
      const controls = await reader.decodeFromVideoDevice(
        undefined,
        videoRef.current!,
        (result, _err, ctrl) => {
          if (result) {
            controlsRef.current = ctrl;
            handleResult(result.getText());
          } else if (ctrl) {
            controlsRef.current = ctrl;
          }
        }
      );
      controlsRef.current = controls;
    } catch (e: any) {
      setError(ar ? 'تعذّر فتح الكاميرا. تحقق من الأذونات.' : 'Cannot open camera. Check permissions.');
      setMode('idle');
    }
  };

  const handleFile = async (file: File) => {
    setError(null);
    setMode('processing');
    try {
      const reader = new BrowserMultiFormatReader();
      const url = URL.createObjectURL(file);
      try {
        const result = await reader.decodeFromImageUrl(url);
        handleResult(result.getText());
      } finally {
        URL.revokeObjectURL(url);
      }
    } catch (e) {
      setMode('idle');
      setError(ar ? 'لم يتم التعرف على أي رمز في الصورة.' : 'No code recognised in image.');
    }
  };

  const confirm = () => {
    if (extracted) onConfirm(extracted);
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ScanLine className="w-5 h-5" />
            {ar ? 'مسح مستند / بطاقة' : 'Scan Document / Card'}
          </DialogTitle>
        </DialogHeader>

        {!extracted && mode === 'idle' && (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              {ar
                ? 'امسح QR لبطاقة نسك، أو باركود الهوية/الإقامة، أو MRZ الجواز.'
                : 'Scan Nusk QR, ID/Iqama barcode, or passport MRZ.'}
            </p>
            <div className="grid grid-cols-2 gap-3">
              <Button onClick={startCamera} className="h-24 flex-col gap-2">
                <Camera className="w-6 h-6" />
                {ar ? 'فتح الكاميرا' : 'Open Camera'}
              </Button>
              <Button variant="outline" onClick={() => fileInputRef.current?.click()} className="h-24 flex-col gap-2">
                <Upload className="w-6 h-6" />
                {ar ? 'رفع صورة' : 'Upload Image'}
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
              />
            </div>
            {error && (
              <div className="flex items-start gap-2 text-sm text-destructive bg-destructive/10 p-3 rounded">
                <AlertCircle className="w-4 h-4 mt-0.5" />
                <span>{error}</span>
              </div>
            )}
          </div>
        )}

        {mode === 'camera' && (
          <div className="space-y-3">
            <div className="relative bg-black rounded-lg overflow-hidden aspect-video">
              <video ref={videoRef} className="w-full h-full object-cover" />
              <div className="absolute inset-x-8 top-1/2 h-0.5 bg-primary/70 animate-pulse" />
            </div>
            <p className="text-xs text-center text-muted-foreground">
              {ar ? 'وجّه الكاميرا نحو الرمز...' : 'Point the camera at the code...'}
            </p>
            <Button variant="outline" className="w-full" onClick={() => { stopCamera(); setMode('idle'); }}>
              <X className="w-4 h-4 me-2" />
              {ar ? 'إلغاء' : 'Cancel'}
            </Button>
          </div>
        )}

        {mode === 'processing' && (
          <div className="flex items-center justify-center py-12 text-muted-foreground">
            <Loader2 className="w-6 h-6 animate-spin me-2" />
            {ar ? 'جاري التحليل...' : 'Processing...'}
          </div>
        )}

        {extracted && (
          <div className="space-y-4">
            <div className="text-sm font-medium">
              {ar ? 'مراجعة البيانات المستخرجة' : 'Review extracted data'}
              {extracted.source && <span className="ms-2 text-xs text-muted-foreground">({extracted.source.toUpperCase()})</span>}
            </div>

            {extracted.source === 'unknown' && (
              <div className="flex items-start gap-2 text-sm text-amber-700 bg-amber-500/10 p-3 rounded">
                <AlertCircle className="w-4 h-4 mt-0.5" />
                <span>{ar ? 'لم يتم التعرف على نوع المستند. يمكنك الإدخال يدويًا.' : 'Document type not recognised. You can enter manually.'}</span>
              </div>
            )}

            {extracted.link && (
              <div className="space-y-1">
                <Label className="text-xs">{ar ? 'الرابط المستخرج' : 'Extracted link'}</Label>
                <Input value={extracted.link} readOnly dir="ltr" className="text-xs" />
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <Field label={ar ? 'الاسم' : 'Name'} value={extracted.full_name} onChange={v => setExtracted({ ...extracted, full_name: v })} />
              <Field label={ar ? 'رقم الجواز' : 'Passport'} value={extracted.passport_number} onChange={v => setExtracted({ ...extracted, passport_number: v })} ltr />
              <Field label={ar ? 'رقم النسك' : 'Nusk'} value={extracted.nusk_number} onChange={v => setExtracted({ ...extracted, nusk_number: v })} ltr />
              <Field label={ar ? 'الجنسية' : 'Nationality'} value={extracted.nationality} onChange={v => setExtracted({ ...extracted, nationality: v })} />
              <Field label={ar ? 'العمر' : 'Age'} value={extracted.age} onChange={v => setExtracted({ ...extracted, age: v })} ltr />
              <Field label={ar ? 'الجنس' : 'Gender'} value={extracted.gender} onChange={v => setExtracted({ ...extracted, gender: v as any })} />
            </div>

            {extracted.raw && (
              <details className="text-xs text-muted-foreground">
                <summary className="cursor-pointer">{ar ? 'البيانات الخام' : 'Raw data'}</summary>
                <pre className="mt-2 p-2 bg-muted rounded overflow-auto max-h-32" dir="ltr">{extracted.raw}</pre>
              </details>
            )}

            <DialogFooter className="gap-2">
              <Button variant="outline" onClick={() => { setExtracted(null); }}>
                {ar ? 'إعادة المسح' : 'Re-scan'}
              </Button>
              <Button onClick={confirm}>
                {ar ? 'تأكيد تعبئة البيانات' : 'Confirm & fill form'}
              </Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

const Field = ({ label, value, onChange, ltr }: { label: string; value?: string; onChange: (v: string) => void; ltr?: boolean }) => (
  <div className="space-y-1">
    <Label className="text-xs">{label}</Label>
    <Input value={value || ''} onChange={e => onChange(e.target.value)} dir={ltr ? 'ltr' : undefined} />
  </div>
);

export default DocumentScanner;
