import React from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useTheme } from '@/contexts/ThemeContext';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Users, Building2, UserPlus, Stethoscope,
  Bell, LogOut, Globe, HeartPulse, Pill, ArrowRightLeft, MapPin, ListOrdered, Moon, Sun, BarChart3
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { ROLE_LABEL, ROLE_STAGE, type AppRole } from '@/lib/roles';

const AppSidebar = () => {
  const { signOut, userRole, profile } = useAuth();
  const { t, lang, setLang, isRTL } = useLanguage();
  const { theme, toggle: toggleTheme } = useTheme();
  const location = useLocation();
  const role = (userRole || 'staff') as AppRole;

  const isActive = (path: string) => location.pathname === path;

  type Link = { path: string; icon: any; label: string };
  const allLinks: Record<string, Link> = {
    dashboard: { path: '/dashboard', icon: LayoutDashboard, label: t('dashboard') },
    organizations: { path: '/organizations', icon: Building2, label: t('organizations') },
    users: { path: '/users', icon: UserPlus, label: lang === 'ar' ? 'المستخدمون' : 'Users' },
    queue: { path: '/queue', icon: ListOrdered, label: lang === 'ar' ? 'طابور الانتظار' : 'Queue' },
    patients: { path: '/patients', icon: Users, label: t('patients') },
    doctors: { path: '/doctors', icon: Stethoscope, label: t('doctors') },
    prescriptions: { path: '/prescriptions', icon: Pill, label: t('prescriptions') },
    referrals: { path: '/referrals', icon: ArrowRightLeft, label: t('referrals') },
    map: { path: '/map', icon: MapPin, label: lang === 'ar' ? 'الخريطة' : 'Map' },
    notifications: { path: '/notifications', icon: Bell, label: t('notifications') },
    reports: { path: '/reports', icon: BarChart3, label: lang === 'ar' ? 'التقارير التنفيذية' : 'Executive Reports' },
  };

  let keys: string[] = [];
  if (role === 'admin') {
    keys = ['dashboard', 'organizations', 'users', 'patients', 'doctors', 'prescriptions', 'referrals', 'map', 'reports', 'notifications'];
  } else if (role === 'viewer') {
    keys = ['dashboard', 'organizations', 'patients', 'doctors', 'prescriptions', 'referrals', 'map', 'notifications'];
  } else if (role === 'facility_admin') {
    keys = ['dashboard', 'users', 'queue', 'patients', 'doctors', 'prescriptions', 'referrals', 'map', 'notifications'];
  } else if (role === 'receptionist') {
    keys = ['dashboard', 'queue', 'patients', 'notifications'];
  } else if (role === 'nurse') {
    keys = ['dashboard', 'queue', 'patients', 'notifications'];
  } else if (role === 'doctor') {
    keys = ['dashboard', 'queue', 'patients', 'prescriptions', 'referrals', 'notifications'];
  } else if (role === 'pharmacist') {
    keys = ['dashboard', 'queue', 'prescriptions', 'patients', 'notifications'];
  } else if (role === 'lab_tech' || role === 'radiology_tech') {
    keys = ['dashboard', 'queue', 'patients', 'notifications'];
  } else {
    keys = ['dashboard', 'patients', 'notifications'];
  }

  const links = keys.map(k => allLinks[k]).filter(Boolean);
  const myStage = ROLE_STAGE[role];

  return (
    <aside className="fixed top-0 bottom-0 w-64 bg-sidebar flex flex-col z-50" style={{ [isRTL ? 'right' : 'left']: 0 }}>
      <div className="p-6 border-b border-sidebar-border">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-sidebar-primary flex items-center justify-center">
            <HeartPulse className="w-5 h-5 text-sidebar-primary-foreground" />
          </div>
          <div className="min-w-0">
            <h2 className="font-bold text-sidebar-foreground text-sm truncate">{t('appName')}</h2>
            <p className="text-xs text-sidebar-foreground/50 truncate">{profile?.full_name}</p>
            <p className="text-[10px] text-sidebar-primary/80 truncate">{ROLE_LABEL[role]?.[lang]}</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        {links.map((link) => (
          <NavLink
            key={link.path}
            to={link.path}
            className={cn('sidebar-link', isActive(link.path) && 'sidebar-link-active')}
          >
            <link.icon className="w-5 h-5 shrink-0" />
            <span className="text-sm">{link.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t border-sidebar-border space-y-2">
        <Button variant="ghost" size="sm" onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
          className="w-full justify-start text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent">
          <Globe className="w-4 h-4 me-2" />{t('language')}
        </Button>
        <Button variant="ghost" size="sm" onClick={toggleTheme}
          className="w-full justify-start text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent">
          {theme === 'dark' ? <Sun className="w-4 h-4 me-2" /> : <Moon className="w-4 h-4 me-2" />}
          {lang === 'ar' ? (theme === 'dark' ? 'الوضع الفاتح' : 'الوضع الداكن') : (theme === 'dark' ? 'Light Mode' : 'Dark Mode')}
        </Button>
        <Button variant="ghost" size="sm" onClick={signOut}
          className="w-full justify-start text-destructive hover:text-destructive hover:bg-destructive/10">
          <LogOut className="w-4 h-4 me-2" />{t('logout')}
        </Button>
      </div>
    </aside>
  );
};

export default AppSidebar;
