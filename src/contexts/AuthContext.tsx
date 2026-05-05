import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { User } from '@supabase/supabase-js';
import type { AppRole } from '@/lib/roles';

interface AuthContextType {
  user: User | null;
  profile: any;
  userRole: AppRole | null;
  organizationId: string | null;
  accountStatus: 'pending' | 'approved' | 'rejected' | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, fullName: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<any>(null);
  const [userRole, setUserRole] = useState<'admin' | 'staff' | null>(null);
  const [organizationId, setOrganizationId] = useState<string | null>(null);
  const [accountStatus, setAccountStatus] = useState<'pending' | 'approved' | 'rejected' | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchUserData = async (userId: string) => {
    try {
      const [profileRes, roleRes] = await Promise.all([
        supabase.from('profiles').select('*').eq('user_id', userId).maybeSingle(),
        supabase.from('user_roles').select('role').eq('user_id', userId).maybeSingle(),
      ]);

      if (profileRes.data) {
        setProfile(profileRes.data);
        setOrganizationId(profileRes.data.organization_id);
        setAccountStatus((profileRes.data as any).status ?? 'pending');
      }
      if (roleRes.data) {
        setUserRole(roleRes.data.role as 'admin' | 'staff');
      }
    } catch (err) {
      console.error('Error fetching user data:', err);
    }
  };

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (session?.user) {
          setUser(session.user);
          setTimeout(() => fetchUserData(session.user.id), 0);
        } else {
          setUser(null);
          setProfile(null);
          setUserRole(null);
          setOrganizationId(null);
          setAccountStatus(null);
        }
        setLoading(false);
      }
    );

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        setUser(session.user);
        fetchUserData(session.user.id);
      }
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const signIn = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    // Check status
    if (data.user) {
      const { data: prof } = await supabase.from('profiles').select('status').eq('user_id', data.user.id).maybeSingle();
      const status = (prof as any)?.status;
      if (status === 'pending') {
        await supabase.auth.signOut();
        throw new Error('حسابك قيد المراجعة من قبل المدير. يرجى الانتظار حتى يتم تفعيله.');
      }
      if (status === 'rejected') {
        await supabase.auth.signOut();
        throw new Error('تم رفض حسابك. يرجى التواصل مع المدير.');
      }
    }
  };

  const signUp = async (email: string, password: string, fullName: string) => {
    const redirectUrl = `${window.location.origin}/`;
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: redirectUrl,
        data: { full_name: fullName },
      },
    });
    if (error) throw error;
    // Sign out immediately so user must wait for approval
    await supabase.auth.signOut();
  };

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  return (
    <AuthContext.Provider value={{ user, profile, userRole, organizationId, accountStatus, loading, signIn, signUp, signOut }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};
