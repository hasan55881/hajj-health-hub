import React from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Users, Building2, UserPlus, Stethoscope,
  Bell, LogOut, Globe, HeartPulse, Pill, ArrowRightLeft, MapPin
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const AppSidebar = () => {
  const { signOut, userRole, profile } = useAuth();
  const { t, lang, setLang, isRTL } = useLanguage();
  const location = useLocation();

  const isActive = (path: string) => location.pathname === path;

  const adminLinks = [
    { path: '/dashboard', icon: LayoutDashboard, label: t('dashboard') },
    { path: '/organizations', icon: Building2, label: t('organizations') },
    { path: '/users', icon: UserPlus, label: t('users') },
    { path: '/patients', icon: Users, label: t('patients') },
    { path: '/doctors', icon: Stethoscope, label: t('doctors') },
    { path: '/prescriptions', icon: Pill, label: t('prescriptions') },
    { path: '/referrals', icon: ArrowRightLeft, label: t('referrals') },
    { path: '/map', icon: MapPin, label: lang === 'ar' ? 'الخريطة' : 'Map' },
    { path: '/notifications', icon: Bell, label: t('notifications') },
  ];

  const staffLinks = [
    { path: '/dashboard', icon: LayoutDashboard, label: t('dashboard') },
    { path: '/patients', icon: Users, label: t('patients') },
    { path: '/doctors', icon: Stethoscope, label: t('doctors') },
    { path: '/prescriptions', icon: Pill, label: t('prescriptions') },
    { path: '/referrals', icon: ArrowRightLeft, label: t('referrals') },
    { path: '/map', icon: MapPin, label: lang === 'ar' ? 'الخريطة' : 'Map' },
    { path: '/notifications', icon: Bell, label: t('notifications') },
  ];

  const links = userRole === 'admin' ? adminLinks : staffLinks;

  return (
    <aside className="fixed top-0 bottom-0 w-64 bg-sidebar flex flex-col z-50" style={{ [isRTL ? 'right' : 'left']: 0 }}>
      {/* Logo */}
      <div className="p-6 border-b border-sidebar-border">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-sidebar-primary flex items-center justify-center">
            <HeartPulse className="w-5 h-5 text-sidebar-primary-foreground" />
          </div>
          <div>
            <h2 className="font-bold text-sidebar-foreground text-sm">{t('appName')}</h2>
            <p className="text-xs text-sidebar-foreground/50">{profile?.full_name}</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        {links.map((link) => (
          <NavLink
            key={link.path}
            to={link.path}
            className={cn(
              'sidebar-link',
              isActive(link.path) && 'sidebar-link-active'
            )}
          >
            <link.icon className="w-5 h-5 shrink-0" />
            <span className="text-sm">{link.label}</span>
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-sidebar-border space-y-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
          className="w-full justify-start text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent"
        >
          <Globe className="w-4 h-4 me-2" />
          {t('language')}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={signOut}
          className="w-full justify-start text-destructive hover:text-destructive hover:bg-destructive/10"
        >
          <LogOut className="w-4 h-4 me-2" />
          {t('logout')}
        </Button>
      </div>
    </aside>
  );
};

export default AppSidebar;
