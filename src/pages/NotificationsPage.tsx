import React, { useEffect, useState } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import { Bell, Check, Send, Megaphone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';

const NotificationsPage = () => {
  const { t, lang } = useLanguage();
  const { userRole } = useAuth();
  const { toast } = useToast();
  const [notifications, setNotifications] = useState<any[]>([]);
  const [orgs, setOrgs] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [form, setForm] = useState({
    target: 'all',
    title_ar: '',
    title_en: '',
    message_ar: '',
    message_en: '',
  });

  useEffect(() => {
    fetchNotifications();
    if (userRole === 'admin') {
      supabase.from('organizations').select('id, name_ar, name_en').then(({ data }) => setOrgs(data || []));
    }
  }, [userRole]);

  const fetchNotifications = async () => {
    const { data } = await supabase
      .from('notifications')
      .select('*')
      .order('created_at', { ascending: false });
    setNotifications(data || []);
  };

  const markRead = async (id: string) => {
    await supabase.from('notifications').update({ is_read: true }).eq('id', id);
    fetchNotifications();
  };

  const sendBroadcast = async () => {
    if (!form.title_ar || !form.message_ar) {
      toast({ title: lang === 'ar' ? 'العنوان والرسالة مطلوبان' : 'Title and message required', variant: 'destructive' });
      return;
    }
    setSending(true);
    const targets = form.target === 'all' ? orgs.map(o => o.id) : [form.target];
    const rows = targets.map(orgId => ({
      type: 'general' as const,
      title_ar: form.title_ar,
      title_en: form.title_en || form.title_ar,
      message_ar: form.message_ar,
      message_en: form.message_en || form.message_ar,
      recipient_organization_id: orgId,
    }));
    const { error } = await supabase.from('notifications').insert(rows);
    setSending(false);
    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: lang === 'ar' ? `تم الإرسال إلى ${rows.length} جهة` : `Sent to ${rows.length} facilities` });
      setOpen(false);
      setForm({ target: 'all', title_ar: '', title_en: '', message_ar: '', message_en: '' });
      fetchNotifications();
    }
  };

  const typeLabel = (type: string) => {
    const map: Record<string, { ar: string; en: string; color: string }> = {
      patient_transfer: { ar: 'تحويل مريض', en: 'Patient Transfer', color: 'bg-blue-500/10 text-blue-600' },
      lab_result: { ar: 'نتيجة مختبر', en: 'Lab Result', color: 'bg-amber-500/10 text-amber-600' },
      radiology_result: { ar: 'نتيجة أشعة', en: 'Radiology Result', color: 'bg-purple-500/10 text-purple-600' },
      general: { ar: 'تنبيه عام', en: 'Announcement', color: 'bg-primary/10 text-primary' },
    };
    return map[type] || map.general;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold">{t('notifications')}</h1>
          <p className="text-muted-foreground">{t('total')}: {notifications.length}</p>
        </div>
        {userRole === 'admin' && (
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button><Megaphone className="w-4 h-4 me-2" />{lang === 'ar' ? 'إرسال تنبيه' : 'Send Announcement'}</Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>{lang === 'ar' ? 'إرسال تنبيه للمنشآت' : 'Broadcast Announcement'}</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>{lang === 'ar' ? 'الجهة المستهدفة' : 'Target'}</Label>
                  <Select value={form.target} onValueChange={v => setForm({ ...form, target: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">{lang === 'ar' ? `جميع المنشآت (${orgs.length})` : `All Facilities (${orgs.length})`}</SelectItem>
                      {orgs.map(o => (
                        <SelectItem key={o.id} value={o.id}>{lang === 'ar' ? o.name_ar : o.name_en}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label>{lang === 'ar' ? 'العنوان (عربي)' : 'Title (AR)'}</Label>
                    <Input value={form.title_ar} onChange={e => setForm({ ...form, title_ar: e.target.value })} />
                  </div>
                  <div className="space-y-2">
                    <Label>{lang === 'ar' ? 'العنوان (إنجليزي)' : 'Title (EN)'}</Label>
                    <Input value={form.title_en} onChange={e => setForm({ ...form, title_en: e.target.value })} dir="ltr" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label>{lang === 'ar' ? 'الرسالة (عربي)' : 'Message (AR)'}</Label>
                    <Textarea rows={4} value={form.message_ar} onChange={e => setForm({ ...form, message_ar: e.target.value })} />
                  </div>
                  <div className="space-y-2">
                    <Label>{lang === 'ar' ? 'الرسالة (إنجليزي)' : 'Message (EN)'}</Label>
                    <Textarea rows={4} value={form.message_en} onChange={e => setForm({ ...form, message_en: e.target.value })} dir="ltr" />
                  </div>
                </div>
                <div className="flex gap-2 justify-end">
                  <Button variant="outline" onClick={() => setOpen(false)}>{t('cancel')}</Button>
                  <Button onClick={sendBroadcast} disabled={sending}>
                    <Send className="w-4 h-4 me-2" />
                    {sending ? '...' : (lang === 'ar' ? 'إرسال' : 'Send')}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <div className="space-y-3">
        {notifications.map(n => {
          const tl = typeLabel(n.type);
          return (
            <Card key={n.id} className={n.is_read ? 'opacity-60' : ''}>
              <CardContent className="pt-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 flex-1 min-w-0">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${n.is_read ? 'bg-muted' : 'bg-primary/10'}`}>
                      <Bell className={`w-4 h-4 ${n.is_read ? 'text-muted-foreground' : 'text-primary'}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-medium text-sm">{lang === 'ar' ? n.title_ar : (n.title_en || n.title_ar)}</p>
                        <span className={`text-[10px] px-2 py-0.5 rounded-full ${tl.color}`}>
                          {lang === 'ar' ? tl.ar : tl.en}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground whitespace-pre-wrap">{lang === 'ar' ? n.message_ar : (n.message_en || n.message_ar)}</p>
                      <p className="text-xs text-muted-foreground mt-1">{new Date(n.created_at).toLocaleString(lang === 'ar' ? 'ar-SA' : 'en-US')}</p>
                    </div>
                  </div>
                  {!n.is_read && (
                    <Button variant="ghost" size="sm" onClick={() => markRead(n.id)}>
                      <Check className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
        {notifications.length === 0 && <div className="text-center py-12 text-muted-foreground">{t('noData')}</div>}
      </div>
    </div>
  );
};

export default NotificationsPage;
