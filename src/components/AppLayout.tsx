import React from 'react';
import { Outlet } from 'react-router-dom';
import AppSidebar from '@/components/AppSidebar';
import { useLanguage } from '@/contexts/LanguageContext';

const AppLayout = () => {
  const { isRTL } = useLanguage();

  return (
    <div className="min-h-screen bg-background">
      <AppSidebar />
      <main
        className="transition-all duration-200"
        style={{ [isRTL ? 'marginRight' : 'marginLeft']: '16rem' }}
      >
        <div className="p-6 max-w-[1400px] mx-auto">
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default AppLayout;
