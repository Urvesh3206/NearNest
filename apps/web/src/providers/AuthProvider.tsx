"use client";

import React, { createContext, useContext, useEffect, useState } from 'react';
import { AuthUser, UserRole } from '@/types';
import { getBrowserLiveCoordinates, reverseGeocode } from '@/lib/geo';
import toast from 'react-hot-toast';

export const DEMO_PROFILES: Record<UserRole, AuthUser> = {
  ADMIN: {
    uid: 'usr_admin_001',
    name: 'Urvesh Rane',
    email: 'urveshrane3206@gmail.com',
    phone: '+91 9373571631',
    photoURL: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=400&auto=format&fit=crop',
    coverURL: 'https://images.unsplash.com/photo-1519501025264-65ba15a82390?q=80&w=1600&auto=format&fit=crop',
    role: 'ADMIN',
    bio: 'Founder & Super Administrator of NearNest. Master access to platform security, society operations, and verified business registries.',
    society: 'Ajeenkya Residency & Central Society',
    unit: 'Tower A 401',
    city: 'Pune, Maharashtra',
    street: 'ADYPU Campus Road, Lohegaon',
    zip: '411047',
    emergencyContact: 'Sumit Gurjar (Co-Lead)',
    emergencyPhone: 'sumit.gurjar@adypu.edu.in',
    interests: ['Platform Architecture', 'Community Security', 'Civic Tech', 'Smart Housing'],
    joinedDate: 'January 2024',
  },
  RESIDENT: {
    uid: 'usr_resident_102',
    name: 'Aarav Patel',
    email: 'aarav.patel@nearnest.com',
    phone: '+91 98765 43210',
    photoURL: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=400&auto=format&fit=crop',
    coverURL: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?q=80&w=1600&auto=format&fit=crop',
    role: 'RESIDENT',
    bio: 'Society resident on NearNest.',
    society: 'Ajeenkya Residency',
    unit: 'Unit 402, Tower B',
    city: 'Pune, India',
    joinedDate: 'March 2024',
  },
  BUSINESS: {
    uid: 'usr_business_203',
    name: 'Priya Sharma (Green Mart)',
    email: 'contact@greenmartorganic.com',
    phone: '+91 91234 56789',
    photoURL: 'https://images.unsplash.com/photo-1542838132-92c53300491e?q=80&w=400&auto=format&fit=crop',
    coverURL: 'https://images.unsplash.com/photo-1578916171728-46686eac8d58?q=80&w=1600&auto=format&fit=crop',
    role: 'BUSINESS',
    bio: 'Verified Business Owner on NearNest.',
    society: 'Ajeenkya Commercial Complex',
    unit: 'Shop No. 12, Ground Floor',
    city: 'Pune, India',
    businessName: 'Green Mart Organic Groceries',
    businessCategory: 'Grocery & Daily Essentials',
    joinedDate: 'June 2024',
  },
  SERVICE_PROVIDER: {
    uid: 'usr_service_304',
    name: 'Rajesh Kumar (Electrician)',
    email: 'rajesh.electrician@nearnest.com',
    phone: '+91 98989 12121',
    photoURL: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?q=80&w=400&auto=format&fit=crop',
    coverURL: 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?q=80&w=1600&auto=format&fit=crop',
    role: 'SERVICE_PROVIDER',
    bio: 'Verified Service Professional on NearNest.',
    society: 'Sector 14 Service Hub',
    unit: 'Service Zone A',
    city: 'Pune, India',
    serviceCategory: 'Electrician & Home Appliances',
    hourlyRate: '₹299/visit',
    joinedDate: 'August 2024',
  },
};

export interface AuthActionResult {
  success: boolean;
  user?: AuthUser;
  error?: string;
}

interface AuthContextType {
  user: AuthUser | null;
  loading: boolean;
  login: (email: string, name?: string, role?: UserRole) => void;
  loginWithCredentials: (email: string, password: string) => Promise<AuthActionResult>;
  signupWithCredentials: (payload: {
    name: string;
    email: string;
    password: string;
    role: UserRole;
    phone?: string;
    society?: string;
    unit?: string;
  }) => Promise<AuthActionResult>;
  loginWithGoogle: () => Promise<void>;
  updateProfile: (updatedData: Partial<AuthUser>) => void;
  switchRole: (role: UserRole) => void;
  logout: () => void;
  isAdmin: boolean;
  isResident: boolean;
  isBusiness: boolean;
  isServiceProvider: boolean;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: false,
  login: () => {},
  loginWithCredentials: async () => ({ success: false }),
  signupWithCredentials: async () => ({ success: false }),
  loginWithGoogle: async () => {},
  updateProfile: () => {},
  switchRole: () => {},
  logout: () => {},
  isAdmin: false,
  isResident: false,
  isBusiness: false,
  isServiceProvider: false,
});

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  const syncCookie = (role: UserRole | null) => {
    if (typeof document !== 'undefined') {
      if (role) {
        document.cookie = `user_role=${role}; path=/; max-age=31536000; SameSite=Lax`;
      } else {
        document.cookie = `user_role=; path=/; max-age=0; SameSite=Lax`;
      }
    }
  };

  const persistSession = (authUser: AuthUser) => {
    localStorage.removeItem('nearnest_logged_out');
    localStorage.setItem('nearnest_profile', JSON.stringify(authUser));
    setUser(authUser);
    syncCookie(authUser.role);
  };

  const syncLiveLocationForUser = async (authUser: AuthUser) => {
    try {
      const coords = await getBrowserLiveCoordinates();
      const geo = await reverseGeocode(coords.lat, coords.lng);
      const areaName = geo.neighborhood || geo.city || '';
      const cityName = geo.city || '';
      const liveCity =
        areaName && cityName && areaName !== cityName
          ? `${areaName}, ${cityName}`
          : cityName || areaName || geo.formattedName;

      if (liveCity) {
        setUser((prev) => {
          if (!prev || prev.email !== authUser.email) return prev;
          const updated = { ...prev, city: liveCity };
          localStorage.setItem('nearnest_profile', JSON.stringify(updated));
          fetch('/api/auth', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'update', email: updated.email, updates: { city: liveCity } }),
          }).catch(() => {});
          return updated;
        });
      }
    } catch {
      // Ignore if user denies location or offline
    }
  };

  useEffect(() => {
    try {
      const isLoggedOut = localStorage.getItem('nearnest_logged_out') === 'true';
      if (isLoggedOut) {
        setUser(null);
        syncCookie(null);
      } else {
        const stored = localStorage.getItem('nearnest_profile');
        if (stored) {
          const parsed = JSON.parse(stored);
          setUser(parsed);
          syncCookie(parsed.role || 'RESIDENT');
          syncLiveLocationForUser(parsed);
        } else {
          setUser(null);
          syncCookie(null);
        }
      }
    } catch (e) {
      console.warn('localStorage profile parse error:', e);
      setUser(null);
      syncCookie(null);
    } finally {
      setLoading(false);
    }
  }, []);

  const loginWithCredentials = async (email: string, password: string): Promise<AuthActionResult> => {
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'login', email, password }),
      });
      const rawText = await res.text();
      let data: any = {};
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        data = {};
      }
      if (!res.ok || !data.success || !data.user) {
        return { success: false, error: data.error || `Login failed (HTTP ${res.status}).` };
      }
      persistSession(data.user);
      syncLiveLocationForUser(data.user);
      toast.success(`Welcome back, ${data.user.name}!`);
      return { success: true, user: data.user };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Unable to reach authentication server.' };
    }
  };

  const signupWithCredentials = async (payload: {
    name: string;
    email: string;
    password: string;
    role: UserRole;
    phone?: string;
    society?: string;
    unit?: string;
  }): Promise<AuthActionResult> => {
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'signup', ...payload }),
      });
      const rawText = await res.text();
      let data: any = {};
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        data = {};
      }
      if (!res.ok || !data.success || !data.user) {
        return { success: false, error: data.error || `Signup failed (HTTP ${res.status}).` };
      }
      persistSession(data.user);
      syncLiveLocationForUser(data.user);
      toast.success(`Account created & saved! Welcome, ${data.user.name}`);
      return { success: true, user: data.user };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Unable to save account to database.' };
    }
  };

  const login = (email: string, name?: string, role: UserRole = 'RESIDENT') => {
    const cleanName =
      name && name.trim().length > 0
        ? name.trim()
        : email.split('@')[0].replace(/[0-9_.-]+/g, ' ').trim().replace(/\b\w/g, (l) => l.toUpperCase()) ||
          'Member';

    const newUser: AuthUser = {
      uid: `usr_${Date.now()}`,
      email,
      name: cleanName,
      role,
      joinedDate: new Date().toLocaleString('en-US', { month: 'long', year: 'numeric' }),
    };
    persistSession(newUser);
  };

  const loginWithGoogle = async () => {
    toast.error('Please use your saved email & password to sign in.');
  };

  // ONLY ADMIN users can switch between interfaces / roles
  const switchRole = (newRole: UserRole) => {
    if (user?.role !== 'ADMIN') {
      toast.error('Access denied: Only Admin users can switch interfaces.');
      return;
    }
    const profile = DEMO_PROFILES[newRole];
    if (profile) {
      persistSession(profile);
      toast.success(`Admin Preview switched to: ${newRole}`, {
        icon: newRole === 'ADMIN' ? '👑' : newRole === 'BUSINESS' ? '🏪' : newRole === 'SERVICE_PROVIDER' ? '🔧' : '🏡',
      });
    }
  };

  const updateProfile = (updatedData: Partial<AuthUser>) => {
    setUser((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, ...updatedData };
      localStorage.setItem('nearnest_profile', JSON.stringify(updated));
      if (updated.role) syncCookie(updated.role);

      // Sync profile update to database in background
      fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'update', email: updated.email, updates: updatedData }),
      }).catch(() => {});

      return updated;
    });
    toast.success('Profile updated & saved!');
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('nearnest_profile');
    localStorage.setItem('nearnest_logged_out', 'true');
    syncCookie(null);
    toast.success('You have been logged out successfully.');
    if (typeof window !== 'undefined') {
      window.location.href = '/login';
    }
  };

  const role = user?.role || 'RESIDENT';
  const isAdmin = user?.role === 'ADMIN';
  const isResident = role === 'RESIDENT';
  const isBusiness = role === 'BUSINESS';
  const isServiceProvider = role === 'SERVICE_PROVIDER';

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        loginWithCredentials,
        signupWithCredentials,
        loginWithGoogle,
        updateProfile,
        switchRole,
        logout,
        isAdmin,
        isResident,
        isBusiness,
        isServiceProvider,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
