"use client";

import React from 'react';
import Link from 'next/link';
import {
  Camera,
  MapPin,
  Building2,
  Calendar,
  Edit3,
  Phone,
  Mail,
  ShieldCheck,
  LogOut,
} from 'lucide-react';
import { Button, Badge } from '@/components/ui';
import { useAuth } from '@/providers/AuthProvider';
import { UserRole } from '@/types';

export interface ProfileStatItem {
  label: string;
  value: string;
  valueClassName?: string;
}

interface ProfileHeaderProps {
  role: UserRole;
  roleTitle: string;
  stats: ProfileStatItem[];
}

export function ProfileHeader({ role, roleTitle, stats }: ProfileHeaderProps) {
  const { user, logout } = useAuth();

  const badgeStyle =
    role === 'ADMIN'
      ? 'bg-purple-100 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300'
      : role === 'BUSINESS'
      ? 'bg-amber-100 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300'
      : role === 'SERVICE_PROVIDER'
      ? 'bg-blue-100 dark:bg-blue-950/40 text-blue-800 dark:text-blue-300'
      : 'bg-emerald-100 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300';

  return (
    <div className="bg-surface rounded-3xl border border-border-hairline overflow-hidden shadow-card">
      {/* Cover Photo */}
      <div
        className="relative h-44 sm:h-56 bg-cover bg-center"
        style={{
          backgroundImage: `url('${
            user?.coverURL ||
            'https://images.unsplash.com/photo-1519501025264-65ba15a82390?q=80&w=1600&auto=format&fit=crop'
          }')`,
        }}
      >
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent pointer-events-none" />
        <div className="absolute top-4 right-4">
          <Button
            asChild
            variant="outline"
            className="bg-black/40 hover:bg-black/60 border-white/30 text-white backdrop-blur-md rounded-full text-xs"
          >
            <Link href="/profile/edit">
              <Camera className="h-3.5 w-3.5 mr-1.5" /> Change Cover
            </Link>
          </Button>
        </div>
      </div>

      {/* Profile Info Row */}
      <div className="px-5 sm:px-8 pb-6 -mt-14 sm:-mt-16 relative z-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-4">
          <div className="relative inline-block">
            <img
              src={
                user?.photoURL ||
                'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=400&auto=format&fit=crop'
              }
              alt={user?.name || 'User'}
              className="h-28 w-28 sm:h-36 sm:w-36 rounded-full object-cover border-4 border-surface shadow-xl bg-surface"
            />
            <Link
              href="/profile/edit"
              className="absolute bottom-1 right-1 bg-brand-500 hover:bg-brand-600 text-white p-2 rounded-full shadow-md transition-transform hover:scale-105"
              title="Change Photo"
            >
              <Camera className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              asChild
              className="rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-medium px-4 text-xs"
            >
              <Link href="/profile/edit">
                <Edit3 className="h-3.5 w-3.5 mr-1.5" /> Edit Profile Details
              </Link>
            </Button>
            <Button
              onClick={logout}
              variant="outline"
              className="rounded-xl text-coral-600 hover:bg-coral-50 border-coral-200 text-xs"
            >
              <LogOut className="h-3.5 w-3.5 mr-1.5" /> Sign Out
            </Button>
          </div>
        </div>

        <div>
          <div className="flex items-center gap-3 mb-1.5 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-extrabold text-text-primary">{user?.name}</h1>
            <Badge className={`border-none rounded-full px-3 py-1 font-bold text-xs ${badgeStyle}`}>
              <ShieldCheck className="w-3.5 h-3.5 mr-1 inline" />
              {roleTitle}
            </Badge>
          </div>

          <p className="text-text-secondary mb-4 max-w-3xl text-xs sm:text-sm leading-relaxed">
            {user?.bio}
          </p>

          <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-text-secondary">
            <span className="flex items-center">
              <Building2 className="h-3.5 w-3.5 mr-1 text-brand-500" /> {user?.society}, {user?.unit}
            </span>
            <span className="flex items-center">
              <MapPin className="h-3.5 w-3.5 mr-1 text-emerald-500" /> {user?.city}
            </span>
            <span className="flex items-center">
              <Mail className="h-3.5 w-3.5 mr-1 text-blue-500" /> {user?.email}
            </span>
            <span className="flex items-center">
              <Phone className="h-3.5 w-3.5 mr-1 text-amber-500" /> {user?.phone}
            </span>
            <span className="flex items-center">
              <Calendar className="h-3.5 w-3.5 mr-1 text-purple-500" /> Joined {user?.joinedDate}
            </span>
          </div>
        </div>
      </div>

      {/* Role-Specific KPI Stats Bar */}
      <div className="border-t border-border-hairline bg-surface-subtle/40 px-5 sm:px-8 py-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
          {stats.map((stat) => (
            <div key={stat.label} className="p-2">
              <span className={`block font-black text-xl ${stat.valueClassName || 'text-text-primary'}`}>
                {stat.value}
              </span>
              <span className="text-[11px] text-text-secondary uppercase font-semibold">
                {stat.label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
