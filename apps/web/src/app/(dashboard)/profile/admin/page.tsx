"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui';
import { RoleGuard } from '@/components/auth/RoleGuard';
import { ProfileHeader } from '@/components/profile/ProfileHeader';
import toast from 'react-hot-toast';

export default function AdminProfilePage() {
  const [adminTab, setAdminTab] = useState<'governance' | 'broadcast' | 'financials' | 'system'>('governance');

  return (
    <RoleGuard
      allowedRoles={['ADMIN']}
      fallbackTitle="Admin Profile Restricted"
      fallbackMessage="Only Society & Platform Administrators can access master governance controls, financial ERP summaries, and system audit logs."
    >
      <div className="space-y-6 pb-12">
        <ProfileHeader
          role="ADMIN"
          roleTitle="Platform Super Administrator"
          stats={[
            { label: 'Managed Societies', value: '12', valueClassName: 'text-purple-600' },
            { label: 'Total Residents', value: '1,240' },
            { label: 'Dues Collected (96%)', value: '₹48,500', valueClassName: 'text-emerald-600' },
            { label: 'System Audit', value: 'CLEAR', valueClassName: 'text-brand-600' },
          ]}
        />

        {/* Admin Navigation Tabs */}
        <div className="flex border-b border-border-hairline gap-2 overflow-x-auto pb-1">
          {[
            { id: 'governance', label: '🛡️ Master Governance Controls' },
            { id: 'broadcast', label: '📢 Society Broadcast Console' },
            { id: 'financials', label: '📊 Financial ERP Summary' },
            { id: 'system', label: '🔒 System Architecture & Sync' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setAdminTab(tab.id as any)}
              className={`px-4 py-2.5 font-bold text-xs sm:text-sm rounded-xl transition-all flex items-center gap-2 whitespace-nowrap ${
                adminTab === tab.id
                  ? 'bg-purple-600 text-white shadow-sm'
                  : 'bg-surface hover:bg-surface-subtle text-text-secondary border border-border-hairline'
              }`}
            >
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Tab 1: Governance */}
        {adminTab === 'governance' && (
          <div className="bg-surface rounded-2xl border border-border-hairline p-6 shadow-sm space-y-4">
            <div className="flex justify-between items-center pb-3 border-b border-border-hairline">
              <div>
                <h3 className="font-bold text-base text-text-primary">Super Administrator Master Controls</h3>
                <p className="text-xs text-text-secondary">Review verifications, manage society members, and maintain platform stability</p>
              </div>
              <Button asChild className="text-xs bg-purple-600 hover:bg-purple-700 text-white rounded-xl">
                <Link href="/admin">Open Full Admin Dashboard <ArrowRight className="w-3.5 h-3.5 ml-1" /></Link>
              </Button>
            </div>

            <div className="grid sm:grid-cols-3 gap-4 text-xs">
              <div className="p-4 bg-canvas rounded-2xl border border-border-hairline space-y-2">
                <h4 className="font-bold text-text-primary">Verification Approvals</h4>
                <p className="text-text-secondary">Review resident registrations, commercial shops, and service pros</p>
                <Button asChild variant="outline" className="w-full text-xs py-1.5 rounded-xl">
                  <Link href="/dashboard/admin/approvals">Review Queue</Link>
                </Button>
              </div>
              <div className="p-4 bg-canvas rounded-2xl border border-border-hairline space-y-2">
                <h4 className="font-bold text-text-primary">Admin ERP Console</h4>
                <p className="text-text-secondary">Audit all society bookings and operations</p>
                <Button asChild variant="outline" className="w-full text-xs py-1.5 rounded-xl">
                  <Link href="/dashboard/admin">Open ERP</Link>
                </Button>
              </div>
              <div className="p-4 bg-canvas rounded-2xl border border-border-hairline space-y-2">
                <h4 className="font-bold text-text-primary">Society Gate ERP</h4>
                <p className="text-text-secondary">Live visitor check-in logs and gate scanner records</p>
                <Button asChild variant="outline" className="w-full text-xs py-1.5 rounded-xl">
                  <Link href="/society">Gate Scanner</Link>
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Broadcast */}
        {adminTab === 'broadcast' && (
          <div className="bg-surface rounded-2xl border border-border-hairline p-6 shadow-sm space-y-4">
            <h3 className="font-bold text-base text-text-primary pb-2 border-b border-border-hairline">
              Emergency Society Broadcaster
            </h3>
            <div className="space-y-3 text-xs max-w-xl">
              <div>
                <label className="block font-semibold text-text-primary mb-1">Target Society Towers</label>
                <select className="w-full p-2.5 bg-canvas border border-border-hairline rounded-xl text-xs text-text-primary">
                  <option>All Towers (Tower A, B, C & Commercial Complex)</option>
                  <option>Tower A Only</option>
                  <option>Tower B Only</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-text-primary mb-1">Announcement Message</label>
                <textarea
                  rows={3}
                  placeholder="e.g. Municipal water pipeline inspection scheduled for tomorrow 2 PM - 4 PM."
                  className="w-full p-2.5 bg-canvas border border-border-hairline rounded-xl text-xs text-text-primary outline-none"
                />
              </div>
              <Button
                onClick={() => toast.success('Broadcast sent to all 1,240 society members!', { icon: '📢' })}
                className="bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs py-2 px-4 font-bold"
              >
                Send Society Broadcast
              </Button>
            </div>
          </div>
        )}

        {/* Tab 3: Financials */}
        {adminTab === 'financials' && (
          <div className="bg-surface rounded-2xl border border-border-hairline p-6 shadow-sm space-y-4">
            <h3 className="font-bold text-base text-text-primary pb-2 border-b border-border-hairline">
              Society Financial Health & Sinking Funds
            </h3>
            <div className="grid sm:grid-cols-2 gap-4 text-xs">
              <div className="p-4 bg-canvas rounded-2xl border border-border-hairline space-y-1">
                <span className="text-[10px] font-bold text-text-tertiary uppercase">Current Month Inflow</span>
                <p className="text-2xl font-black text-text-primary">₹48,500.00</p>
                <p className="text-emerald-600 font-semibold">96% of planned revenue collected</p>
              </div>
              <div className="p-4 bg-canvas rounded-2xl border border-border-hairline space-y-1">
                <span className="text-[10px] font-bold text-text-tertiary uppercase">Capital Reserve / Sinking Fund</span>
                <p className="text-2xl font-black text-text-primary">₹12,40,000.00</p>
                <p className="text-purple-600 font-semibold">Held in HDFC Society Escrow Account</p>
              </div>
            </div>
          </div>
        )}

        {/* Tab 4: System Architecture */}
        {adminTab === 'system' && (
          <div className="bg-surface rounded-2xl border border-border-hairline p-6 shadow-sm space-y-4">
            <h3 className="font-bold text-base text-text-primary pb-2 border-b border-border-hairline">
              System Status & Database Sync
            </h3>
            <div className="p-4 bg-canvas rounded-2xl border border-border-hairline text-xs space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-text-secondary">Edge Database:</span>
                <span className="font-mono text-[11px] text-text-primary">Cloudflare D1 (nearnest-db)</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-text-secondary">RBAC Clearance:</span>
                <span className="font-bold text-purple-600">Level 5 (Master Root Access)</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-text-secondary">Work Order Dispatch Protocol:</span>
                <span className="font-bold text-emerald-600">Active (Resend Edge API)</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </RoleGuard>
  );
}
