import React, { useEffect, useState } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import { Bell, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';

const NotificationsPage = () => {
  const { t, lang } = useLanguage();
  const [notifications, setNotifications] = useState<any[]>([]);

  useEffect(() => { fetchNotifications(); }, []);

  const fetchNotifications = async () => {
    const { data } = await supabase.from('notifications').select('*').order('created_at', { ascending: false });
    setNotifications(data || []);
  };

  const markRead = async (id: string) => {
    await supabase.from('notifications').update({ is_read: true }).eq('id', id);
    fetchNotifications();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{t('notifications')}</h1>
        <p className="text-muted-foreground">{t('total')}: {notifications.length}</p>
      </div>

      <div className="space-y-3">
        {notifications.map(n => (
          <Card key={n.id} className={n.is_read ? 'opacity-60' : ''}>
            <CardContent className="pt-4">
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-3">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${n.is_read ? 'bg-muted' : 'bg-primary/10'}`}>
                    <Bell className={`w-4 h-4 ${n.is_read ? 'text-muted-foreground' : 'text-primary'}`} />
                  </div>
                  <div>
                    <p className="font-medium text-sm">{lang === 'ar' ? n.title_ar : (n.title_en || n.title_ar)}</p>
                    <p className="text-sm text-muted-foreground">{lang === 'ar' ? n.message_ar : (n.message_en || n.message_ar)}</p>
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
        ))}
        {notifications.length === 0 && <div className="text-center py-12 text-muted-foreground">{t('noData')}</div>}
      </div>
    </div>
  );
};

export default NotificationsPage;
