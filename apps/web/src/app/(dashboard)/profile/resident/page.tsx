"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  QrCode,
  CreditCard,
  Wrench,
  AlertTriangle,
  Phone,
  Plus,
  Download,
  MapPin,
  Navigation,
  Loader2,
} from 'lucide-react';
import { Button, Badge } from '@/components/ui';
import { useAuth } from '@/providers/AuthProvider';
import { RoleGuard } from '@/components/auth/RoleGuard';
import { ProfileHeader } from '@/components/profile/ProfileHeader';
import { getBrowserLiveCoordinates, reverseGeocode } from '@/lib/geo';
import toast from 'react-hot-toast';

export default function ResidentProfilePage() {
  const { user, updateProfile } = useAuth();
  const [isLocating, setIsLocating] = useState(false);
  const [residentTab, setResidentTab] = useState<'passes' | 'dues' | 'services' | 'complaints' | 'emergency'>('passes');
  const [visitorName, setVisitorName] = useState('');
  const [visitorVehicle, setVisitorVehicle] = useState('');
  const [visitorPurpose, setVisitorPurpose] = useState('Guest / Family Visit');
  const [generatedPass, setGeneratedPass] = useState<any>(null);
  const [workOrders, setWorkOrders] = useState<any[]>([]);

  useEffect(() => {
    async function loadBookings() {
      try {
        const res = await fetch('/api/bookings');
        const data = await res.json();
        if (data.success && Array.isArray(data.bookings) && data.bookings.length > 0) {
          setWorkOrders(data.bookings);
          return;
        }
      } catch {
        // Fallback below
      }
      setWorkOrders([
        {
          id: 'book_demo_1',
          providerName: 'Rajesh Kumar',
          providerCategory: 'Electrician',
          serviceRequired: 'MCB tripping fix & electrical circuit diagnostics',
          date: 'Today',
          time: '03:30 PM',
          rate: '₹250/hr',
          status: 'CONFIRMED',
        },
      ]);
    }
    loadBookings();
  }, []);

  const handleGeneratePass = (e: React.FormEvent) => {
    e.preventDefault();
    if (!visitorName.trim()) {
      toast.error('Please enter the visitor name');
      return;
    }
    const newPass = {
      id: `PASS-${Math.floor(1000 + Math.random() * 9000)}`,
      name: visitorName,
      vehicle: visitorVehicle || 'Walking / Cab',
      purpose: visitorPurpose,
      validUntil: 'Today, 11:59 PM',
      society: user?.society || 'Ajeenkya Residency',
      unit: user?.unit || 'Unit 402, Tower B',
    };
    setGeneratedPass(newPass);
    toast.success(`Digital Gate Pass generated for ${visitorName}!`);
  };

  const handleDetectLocation = async () => {
    setIsLocating(true);
    try {
      const coords = await getBrowserLiveCoordinates();
      const geo = await reverseGeocode(coords.lat, coords.lng);
      const areaName = geo.neighborhood || geo.formattedName || 'Local Area';
      const cityName = geo.city || 'Your City';
      const displayLoc = areaName !== cityName ? `${areaName}, ${cityName}` : cityName;
      updateProfile({
        city: displayLoc,
        society: user?.society || areaName,
      });
      toast.success(`Live location detected: ${displayLoc}`);
    } catch (err: any) {
      toast.error(err?.message || 'Could not detect location. Please allow location access.');
    } finally {
      setIsLocating(false);
    }
  };

  return (
    <RoleGuard
      allowedRoles={['RESIDENT', 'ADMIN']}
      fallbackTitle="Resident Profile Restricted"
      fallbackMessage="This profile portal contains society flat passes, maintenance dues, and resident services. Switch to a Resident account to view."
    >
      <div className="space-y-6 pb-12">
        <ProfileHeader
          role="RESIDENT"
          roleTitle="Verified Society Resident"
          stats={[
            { label: 'Society Flat', value: user?.unit?.split(',')[0] || 'Unit 402' },
            { label: 'Oct 2026 Dues', value: 'PAID', valueClassName: 'text-emerald-600' },
            { label: 'Hired Services', value: `${workOrders.length} Active` },
            { label: 'Visitor Passes', value: '5 Valid', valueClassName: 'text-brand-600' },
          ]}
        />

        {/* Resident Live Location Bar */}
        <div className="bg-surface rounded-2xl border border-border-hairline p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-text-primary">My Live Location</h3>
              <p className="text-xs text-text-secondary">
                {user?.city ? `Current Area: ${user.city}` : 'Detect your location to find nearby businesses & service providers'}
              </p>
            </div>
          </div>
          <Button
            type="button"
            onClick={handleDetectLocation}
            disabled={isLocating}
            className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs rounded-xl flex items-center gap-1.5 shrink-0"
          >
            {isLocating ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Detecting...</span>
              </>
            ) : (
              <>
                <Navigation className="w-3.5 h-3.5" />
                <span>Detect Live Location</span>
              </>
            )}
          </Button>
        </div>

        {/* Resident Navigation Tabs */}
        <div className="flex border-b border-border-hairline gap-2 overflow-x-auto pb-1">
          {[
            { id: 'passes', label: '🎫 Visitor Gate Passes' },
            { id: 'dues', label: '💳 Maintenance & Bills' },
            { id: 'services', label: '🛠️ My Hired Services' },
            { id: 'complaints', label: '📢 Society Complaints' },
            { id: 'emergency', label: '🚨 Emergency Info' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setResidentTab(tab.id as any)}
              className={`px-4 py-2.5 font-bold text-xs sm:text-sm rounded-xl transition-all flex items-center gap-2 whitespace-nowrap ${
                residentTab === tab.id
                  ? 'bg-brand-500 text-white shadow-sm'
                  : 'bg-surface hover:bg-surface-subtle text-text-secondary border border-border-hairline'
              }`}
            >
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Tab 1: Visitor Gate Passes */}
        {residentTab === 'passes' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-surface rounded-2xl border border-border-hairline p-5 shadow-sm space-y-4">
              <div className="flex items-center gap-2 pb-2 border-b border-border-hairline">
                <QrCode className="w-5 h-5 text-brand-600" />
                <div>
                  <h3 className="font-bold text-sm text-text-primary">Instant Visitor Gate Pass</h3>
                  <p className="text-[11px] text-text-secondary">Generate secure digital entry pass for security gate approval</p>
                </div>
              </div>

              <form onSubmit={handleGeneratePass} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-text-primary mb-1">Visitor Full Name *</label>
                  <input
                    required
                    type="text"
                    value={visitorName}
                    onChange={(e) => setVisitorName(e.target.value)}
                    placeholder="e.g. Ramesh Kulkarni (Delivery / Guest)"
                    className="w-full p-2.5 bg-canvas border border-border-hairline rounded-xl text-xs text-text-primary outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-text-primary mb-1">Vehicle / Cab No.</label>
                    <input
                      type="text"
                      value={visitorVehicle}
                      onChange={(e) => setVisitorVehicle(e.target.value)}
                      placeholder="e.g. MH 12 AB 4455"
                      className="w-full p-2.5 bg-canvas border border-border-hairline rounded-xl text-xs text-text-primary outline-none focus:ring-2 focus:ring-brand-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-text-primary mb-1">Visit Purpose</label>
                    <select
                      value={visitorPurpose}
                      onChange={(e) => setVisitorPurpose(e.target.value)}
                      className="w-full p-2.5 bg-canvas border border-border-hairline rounded-xl text-xs text-text-primary outline-none focus:ring-2 focus:ring-brand-500"
                    >
                      <option>Guest / Family Visit</option>
                      <option>Package Delivery</option>
                      <option>Cab / Uber Pickup</option>
                      <option>Service Technician</option>
                    </select>
                  </div>
                </div>

                <Button type="submit" className="w-full py-2.5 bg-brand-500 hover:bg-brand-600 text-white rounded-xl text-xs font-bold shadow-sm">
                  Generate Digital Gate Pass
                </Button>
              </form>
            </div>

            <div className="bg-surface rounded-2xl border border-border-hairline p-5 shadow-sm space-y-4">
              <h3 className="font-bold text-sm text-text-primary flex items-center justify-between pb-2 border-b border-border-hairline">
                <span>Current Digital Gate Pass</span>
                <Badge variant="success" className="text-[10px]">Security Verified</Badge>
              </h3>

              <div className="p-4 bg-surface-subtle rounded-2xl border border-dashed border-brand-300 dark:border-brand-800 text-center space-y-3">
                <div className="w-28 h-28 mx-auto bg-white p-2 rounded-xl shadow-sm border border-gray-200 flex items-center justify-center">
                  <img
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(generatedPass ? generatedPass.id : 'PASS-7721-UNIT402')}`}
                    alt="Gate Pass QR"
                    className="w-full h-full"
                  />
                </div>
                <div>
                  <h4 className="font-extrabold text-sm text-text-primary">
                    {generatedPass ? generatedPass.name : 'Vikas Jadhav (Family Guest)'}
                  </h4>
                  <p className="text-xs text-text-secondary">
                    Destination: <strong className="text-brand-600">{user?.unit || 'Unit 402, Tower B'}</strong>
                  </p>
                  <p className="text-[11px] text-text-tertiary mt-1">
                    Pass ID: {generatedPass ? generatedPass.id : 'PASS-7721'} • Valid for 24 Hours
                  </p>
                </div>

                <div className="flex gap-2 justify-center pt-1">
                  <Button
                    onClick={() => toast.success('Gate Pass copied to clipboard & ready to share on WhatsApp!')}
                    variant="outline"
                    className="text-xs py-1.5 px-3 rounded-xl"
                  >
                    Share via WhatsApp
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Maintenance Dues & Bills */}
        {residentTab === 'dues' && (
          <div className="bg-surface rounded-2xl border border-border-hairline p-6 shadow-sm space-y-5">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-3 border-b border-border-hairline">
              <div>
                <h3 className="font-bold text-base text-text-primary">Society Maintenance Dues & Digital Receipts</h3>
                <p className="text-xs text-text-secondary">Track payments, download GST invoices, and verify society accounts</p>
              </div>
              <Button
                onClick={() => toast.success('Official payment receipt downloaded (PDF)!')}
                variant="outline"
                className="text-xs flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Receipt (PDF)</span>
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800 rounded-2xl">
                <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">Status</span>
                <p className="text-2xl font-black text-emerald-600 mt-1">PAID IN FULL</p>
                <p className="text-[11px] text-emerald-800/80 dark:text-emerald-300/80 mt-1">Paid via UPI</p>
              </div>
              <div className="p-4 bg-surface-subtle border border-border-hairline rounded-2xl">
                <span className="text-xs font-semibold text-text-secondary">Total Amount</span>
                <p className="text-2xl font-black text-text-primary mt-1">₹4,500.00</p>
                <p className="text-[11px] text-text-tertiary mt-1">Transaction Ref: TXN_99214481</p>
              </div>
              <div className="p-4 bg-surface-subtle border border-border-hairline rounded-2xl">
                <span className="text-xs font-semibold text-text-secondary">Next Due Date</span>
                <p className="text-2xl font-black text-text-primary mt-1">05 Dec 2026</p>
                <p className="text-[11px] text-text-tertiary mt-1">Auto-reminder enabled</p>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: My Hired Services */}
        {residentTab === 'services' && (
          <div className="bg-surface rounded-2xl border border-border-hairline p-6 shadow-sm space-y-4">
            <div className="flex justify-between items-center pb-3 border-b border-border-hairline">
              <div>
                <h3 className="font-bold text-base text-text-primary">My Hired Services & Home Technicians</h3>
                <p className="text-xs text-text-secondary">Work requests and technicians arriving at your society flat</p>
              </div>
              <Button asChild className="text-xs bg-brand-500 hover:bg-brand-600 text-white rounded-xl">
                <Link href="/services"><Plus className="w-3.5 h-3.5 mr-1" /> Hire Service Pro</Link>
              </Button>
            </div>

            <div className="space-y-3">
              {workOrders.slice(0, 5).map((order) => (
                <div key={order.id} className="p-4 bg-canvas rounded-2xl border border-border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-bold text-sm text-text-primary">{order.providerName}</h4>
                      <span className="px-2 py-0.5 bg-brand-50 text-brand-700 text-[10px] font-bold rounded">
                        {order.providerCategory || 'Home Services'}
                      </span>
                      <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-bold rounded">
                        {order.status || 'PENDING'}
                      </span>
                    </div>
                    <p className="text-xs text-text-secondary mt-1">
                      Task: <strong>{order.taskDescription || order.serviceRequired}</strong>
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 4: Complaints */}
        {residentTab === 'complaints' && (
          <div className="bg-surface rounded-2xl border border-border-hairline p-6 shadow-sm space-y-4">
            <div className="flex justify-between items-center pb-3 border-b border-border-hairline">
              <div>
                <h3 className="font-bold text-base text-text-primary">Logged Society Complaints & Tickets</h3>
                <p className="text-xs text-text-secondary">Official facility maintenance tickets for your apartment</p>
              </div>
              <Button
                onClick={() => toast.success('Ticket form opened! Society manager notified.', { icon: '🎫' })}
                className="text-xs bg-brand-500 hover:bg-brand-600 text-white rounded-xl"
              >
                <Plus className="w-3.5 h-3.5 mr-1" /> Log New Issue
              </Button>
            </div>

            <div className="space-y-3">
              {[
                { id: 'TKT-104', title: 'Elevator B display flicker and door sensor delay', status: 'RESOLVED', date: 'Oct 10, 2026', resolved: 'Technician replaced door optic sensor' },
                { id: 'TKT-112', title: 'Clubhouse gym treadmill belt loose', status: 'IN PROGRESS', date: 'Oct 14, 2026', resolved: 'Assigned to Fitness Gear Services' },
              ].map((ticket) => (
                <div key={ticket.id} className="p-4 bg-canvas rounded-2xl border border-border-hairline space-y-2">
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-xs text-brand-600">{ticket.id}</span>
                      <h4 className="font-bold text-xs sm:text-sm text-text-primary">{ticket.title}</h4>
                    </div>
                    <Badge variant={ticket.status === 'RESOLVED' ? 'success' : 'warning'} className="text-[10px]">
                      {ticket.status}
                    </Badge>
                  </div>
                  <p className="text-[11px] text-text-secondary">
                    Logged on: {ticket.date} • Resolution Note: <span className="font-medium text-text-primary">{ticket.resolved}</span>
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 5: Emergency Contacts */}
        {residentTab === 'emergency' && (
          <div className="bg-surface rounded-2xl border border-border-hairline p-6 shadow-sm space-y-4">
            <h3 className="font-bold text-base text-text-primary pb-2 border-b border-border-hairline">
              Society Emergency Contacts & Quick Dial
            </h3>
            <div className="grid sm:grid-cols-2 gap-4 text-xs">
              <div className="p-4 bg-coral-50 dark:bg-coral-950/20 rounded-2xl border border-coral-200 dark:border-coral-800">
                <span className="text-[10px] font-bold text-coral-600 uppercase">24/7 Security Gate</span>
                <p className="text-base font-bold text-text-primary mt-1">Gate 1 Security Main Intercom</p>
                <p className="text-coral-700 dark:text-coral-300 font-semibold mt-1">Intercom: Ext 101 / +91 98220 00101</p>
              </div>
              <div className="p-4 bg-blue-50 dark:bg-blue-950/20 rounded-2xl border border-blue-200 dark:border-blue-800">
                <span className="text-[10px] font-bold text-blue-600 uppercase">Facility Manager</span>
                <p className="text-base font-bold text-text-primary mt-1">Ajeenkya Estate Desk</p>
                <p className="text-blue-700 dark:text-blue-300 font-semibold mt-1">+91 98220 00102 (Mon-Sun)</p>
              </div>
              <div className="p-4 bg-canvas rounded-2xl border border-border-hairline">
                <span className="text-[10px] font-bold text-text-tertiary uppercase">Personal Emergency Contact</span>
                <p className="text-base font-bold text-text-primary mt-1">{user?.emergencyContact || 'Family Member'}</p>
                <p className="text-text-secondary font-semibold mt-1">{user?.emergencyPhone || '+91 98765 00000'}</p>
              </div>
              <div className="p-4 bg-canvas rounded-2xl border border-border-hairline">
                <span className="text-[10px] font-bold text-text-tertiary uppercase">Nearest Hospital / Ambulance</span>
                <p className="text-base font-bold text-text-primary mt-1">Columbia Asia & DHH Care</p>
                <p className="text-brand-600 font-semibold mt-1">Emergency Dial: 108 / 020 6165 5555</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </RoleGuard>
  );
}
