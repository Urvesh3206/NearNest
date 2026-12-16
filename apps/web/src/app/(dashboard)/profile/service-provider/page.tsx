"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Phone,
  Mail,
  CheckCircle2,
  MessageSquare,
  ArrowRight,
  Check,
  X,
  Navigation,
} from 'lucide-react';
import { Button, Badge } from '@/components/ui';
import { useAuth } from '@/providers/AuthProvider';
import { RoleGuard } from '@/components/auth/RoleGuard';
import { ProfileHeader } from '@/components/profile/ProfileHeader';
import { RouteNavigationModal } from '@/components/services/RouteNavigationModal';
import { getBrowserLiveCoordinates, reverseGeocode, searchWorldwidePlaces } from '@/lib/geo';
import {
  getStoredBookings,
  updateBookingStatusAction,
  BookingStatus,
  ServiceBookingRecord,
} from '@/actions/bookingActions';
import toast from 'react-hot-toast';

export default function ServiceProviderProfilePage() {
  const { user } = useAuth();
  const [serviceTab, setServiceTab] = useState<'workorders' | 'listing' | 'rates' | 'skills' | 'reviews' | 'email'>('workorders');
  const [isAvailableToday, setIsAvailableToday] = useState(true);
  const [workOrders, setWorkOrders] = useState<ServiceBookingRecord[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [navigatingOrder, setNavigatingOrder] = useState<ServiceBookingRecord | null>(null);

  // Public Service Registration Form state (saved to /api/services DB)
  const [srvCategory, setSrvCategory] = useState(user?.serviceCategory || 'Electrician');
  const [srvRate, setSrvRate] = useState(user?.hourlyRate || '₹299/hr');
  const [srvExperience, setSrvExperience] = useState('4 years');
  const [srvLocation, setSrvLocation] = useState(user?.city || '');
  const [srvCoords, setSrvCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [isDetectingLoc, setIsDetectingLoc] = useState(false);
  const [srvPhone, setSrvPhone] = useState(user?.phone || '+91 ');
  const [srvSpeciality, setSrvSpeciality] = useState('');
  const [isSavingListing, setIsSavingListing] = useState(false);

  const handleDetectServiceArea = async () => {
    setIsDetectingLoc(true);
    try {
      const coords = await getBrowserLiveCoordinates();
      setSrvCoords({ lat: coords.lat, lng: coords.lng });
      const geo = await reverseGeocode(coords.lat, coords.lng);
      const area = geo.formattedName || geo.neighborhood || geo.city || 'My Service Area';
      setSrvLocation(area);
      toast.success(`Service area set to ${area}`);
    } catch (err: any) {
      toast.error(err?.message || 'Could not detect location.');
    } finally {
      setIsDetectingLoc(false);
    }
  };

  const handleSaveServiceListing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.name) {
      toast.error('Please log in first.');
      return;
    }
    setIsSavingListing(true);
    try {
      let finalLat = srvCoords?.lat;
      let finalLng = srvCoords?.lng;

      if (finalLat === undefined || finalLng === undefined) {
        const places = await searchWorldwidePlaces(srvLocation);
        if (places.length > 0) {
          finalLat = places[0].lat;
          finalLng = places[0].lng;
        }
      }

      const res = await fetch('/api/services', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: user.name,
          category: srvCategory,
          location: srvLocation,
          lat: finalLat,
          lng: finalLng,
          availableToday: isAvailableToday,
          rate: srvRate,
          experience: srvExperience,
          speciality: srvSpeciality || `Verified ${srvCategory} services for society residents`,
          phone: srvPhone || user.phone,
          email: user.email,
          submittedBy: `${user.name} (SERVICE_PROVIDER)`,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success('Your Service Provider profile is saved to the database! Residents can now find and book you.');
      } else {
        toast.error(data.error || 'Could not save service listing.');
      }
    } catch {
      toast.error('Failed to save service listing to database.');
    } finally {
      setIsSavingListing(false);
    }
  };

  useEffect(() => {
    async function loadBookings() {
      try {
        const res = await fetch('/api/bookings');
        if (res.ok) {
          const data = await res.json();
          if (data.success && Array.isArray(data.bookings) && data.bookings.length > 0) {
            setWorkOrders(data.bookings);
            setLoadingOrders(false);
            return;
          }
        }
      } catch {
        // Fallback below
      }
      setWorkOrders(getStoredBookings());
      setLoadingOrders(false);
    }
    setLoadingOrders(true);
    loadBookings();
    const timer = setInterval(loadBookings, 10000);
    return () => clearInterval(timer);
  }, [user]);

  const handleStatusUpdate = async (bookingId: string, status: BookingStatus) => {
    setUpdatingId(bookingId);
    const res = await updateBookingStatusAction(bookingId, status);
    if (res.success) {
      setWorkOrders(getStoredBookings());
      toast.success(`Work order ${status.toLowerCase()}!`);
    } else {
      toast.error(res.message || 'Failed to update status');
    }
    setUpdatingId(null);
  };

  return (
    <RoleGuard
      allowedRoles={['SERVICE_PROVIDER', 'ADMIN']}
      fallbackTitle="Service Provider Profile Restricted"
      fallbackMessage="This profile is exclusively for verified Service Providers to manage incoming work orders, rate cards, and dispatch notifications."
    >
      <div className="space-y-6 pb-12">
        <ProfileHeader
          role="SERVICE_PROVIDER"
          roleTitle="Certified Service Professional"
          stats={[
            { label: 'Client Rating (120)', value: '4.9 ★', valueClassName: 'text-blue-600' },
            { label: 'Society Visits', value: '340+' },
            { label: 'Standard Rate', value: user?.hourlyRate || '₹250/hr', valueClassName: 'text-emerald-600' },
            {
              label: "Today's Schedule",
              value: isAvailableToday ? 'AVAILABLE' : 'BUSY',
              valueClassName: isAvailableToday ? 'text-emerald-600' : 'text-amber-600',
            },
          ]}
        />

        {/* Quick Link to Live Dispatch Dashboard */}
        <div className="p-4 rounded-2xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-bold text-sm text-blue-900 dark:text-blue-200">Live Work Order Dispatch Console</h3>
            <p className="text-xs text-blue-700 dark:text-blue-300">Open the live dashboard with real-time 3.5s auto-polling and doorbell audio alerts.</p>
          </div>
          <Button asChild className="bg-blue-600 hover:bg-blue-700 text-white text-xs rounded-xl shrink-0">
            <Link href="/dashboard/service">
              Open Live Console <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
            </Link>
          </Button>
        </div>

        {/* Service Pro Navigation Tabs */}
        <div className="flex border-b border-border-hairline gap-2 overflow-x-auto pb-1">
          {[
            { id: 'workorders', label: '📋 Incoming Work Orders' },
            { id: 'listing', label: '📝 Register / Edit Public Service' },
            { id: 'rates', label: '💼 Rate Card & Specialities' },
            { id: 'skills', label: '🛠️ License & Tools' },
            { id: 'reviews', label: '⭐ Client Testimonials' },
            { id: 'email', label: '📧 Email Dispatch Hub' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setServiceTab(tab.id as any)}
              className={`px-4 py-2.5 font-bold text-xs sm:text-sm rounded-xl transition-all flex items-center gap-2 whitespace-nowrap ${
                serviceTab === tab.id
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-surface hover:bg-surface-subtle text-text-secondary border border-border-hairline'
              }`}
            >
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Tab 1: Incoming Society Work Orders */}
        {serviceTab === 'workorders' && (
          <div className="bg-surface rounded-2xl border border-border-hairline p-6 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-3 border-b border-border-hairline">
              <div>
                <h3 className="font-bold text-base text-text-primary">Incoming Society Work Orders & Bookings</h3>
                <p className="text-xs text-text-secondary">Residents who hired your services on NearNest</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-text-secondary">Schedule Status:</span>
                <Button
                  onClick={() => {
                    setIsAvailableToday(!isAvailableToday);
                    toast.success(isAvailableToday ? 'Marked status as BUSY' : 'Marked status as AVAILABLE TODAY!');
                  }}
                  variant={isAvailableToday ? 'outline' : 'default'}
                  className="text-xs rounded-xl"
                >
                  {isAvailableToday ? '🟢 Available Today' : '🔴 Currently Busy'}
                </Button>
              </div>
            </div>

            {loadingOrders && (
              <div className="py-8 text-center text-xs text-text-secondary">Loading work orders...</div>
            )}

            {!loadingOrders && workOrders.length === 0 && (
              <div className="py-8 text-center text-xs text-text-secondary bg-canvas rounded-2xl border border-border-hairline">
                No incoming work orders yet. Real resident service requests will appear here.
              </div>
            )}

            <div className="space-y-3">
              {workOrders.map((order) => (
                <div key={order.id} className="p-4 bg-canvas rounded-2xl border border-border-hairline space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-border-hairline text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-blue-600 text-sm">📍 {order.residentFlat}</span>
                      <Badge variant="success" className="text-[10px]">
                        {order.status || 'PENDING'}
                      </Badge>
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-text-tertiary block font-semibold text-[10px]">WORK REQUIRED:</span>
                      <p className="font-semibold text-text-primary mt-0.5">{order.taskDescription}</p>
                    </div>

                    <div>
                      <span className="text-text-tertiary block font-semibold text-[10px]">SOCIETY MEMBER:</span>
                      <p className="font-semibold text-text-primary mt-0.5">{order.residentName}</p>
                      <p className="text-text-secondary text-[11px] mt-1">Contact Phone: <strong>{order.residentPhone}</strong></p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-2 border-t border-border-hairline text-xs">
                    {order.status === 'PENDING' && (
                      <>
                        <Button
                          disabled={updatingId === order.id}
                          onClick={() => handleStatusUpdate(order.id, 'ACCEPTED')}
                          className="py-1.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs flex items-center gap-1"
                        >
                          <Check className="w-3.5 h-3.5" /> Accept Request
                        </Button>
                        <Button
                          disabled={updatingId === order.id}
                          onClick={() => handleStatusUpdate(order.id, 'DECLINED')}
                          variant="outline"
                          className="py-1.5 px-3 rounded-xl text-xs text-coral-600 border-coral-300 flex items-center gap-1"
                        >
                          <X className="w-3.5 h-3.5" /> Decline
                        </Button>
                      </>
                    )}
                    {order.status === 'ACCEPTED' && (
                      <>
                        <Button
                          type="button"
                          onClick={() => setNavigatingOrder(order)}
                          className="inline-flex items-center gap-1.5 py-1.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold"
                        >
                          <Navigation className="w-3.5 h-3.5" /> Navigate on Map
                        </Button>
                        <Button
                          disabled={updatingId === order.id}
                          onClick={() => handleStatusUpdate(order.id, 'COMPLETED')}
                          variant="outline"
                          className="py-1.5 px-3 rounded-xl text-xs text-emerald-600 border-emerald-300"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Mark Done
                        </Button>
                      </>
                    )}
                    <Button
                      onClick={() => toast.success(`Calling resident ${order.residentName} at ${order.residentPhone}...`)}
                      className="py-1.5 px-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs flex items-center gap-1.5"
                    >
                      <Phone className="w-3.5 h-3.5" /> Call Resident
                    </Button>
                    <Button
                      onClick={() =>
                        window.open(
                          `https://wa.me/?text=${encodeURIComponent(
                            `Hi ${order.residentName}, confirming my arrival at ${order.residentFlat} for: ${order.taskDescription}.`
                          )}`,
                          '_blank'
                        )
                      }
                      variant="outline"
                      className="py-1.5 px-3 rounded-xl text-xs flex items-center gap-1.5"
                    >
                      <MessageSquare className="w-3.5 h-3.5" /> WhatsApp Arrival Time
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 1.5: Register / Publish Public Service Listing */}
        {serviceTab === 'listing' && (
          <div className="bg-surface rounded-2xl border border-border-hairline p-6 shadow-sm space-y-4">
            <div className="pb-3 border-b border-border-hairline">
              <h3 className="font-bold text-base text-text-primary">Register Your Service in Resident Directory</h3>
              <p className="text-xs text-text-secondary">
                Save your service details to the database so Residents can discover, contact, and book you on NearNest.
              </p>
            </div>
            <form onSubmit={handleSaveServiceListing} className="space-y-4 text-xs">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-text-primary mb-1">Service Category</label>
                  <select
                    value={srvCategory}
                    onChange={(e) => setSrvCategory(e.target.value)}
                    className="w-full p-2.5 bg-canvas border border-border-hairline rounded-xl text-xs text-text-primary"
                  >
                    <option>Electrician</option>
                    <option>Plumber</option>
                    <option>AC Repair</option>
                    <option>Carpenter</option>
                    <option>Maid</option>
                    <option>Cook</option>
                    <option>Painter</option>
                    <option>RO Repair</option>
                    <option>Driver</option>
                    <option>Mechanic</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-text-primary mb-1">Standard Rate</label>
                  <input
                    required
                    type="text"
                    value={srvRate}
                    onChange={(e) => setSrvRate(e.target.value)}
                    placeholder="e.g. ₹299/hr"
                    className="w-full p-2.5 bg-canvas border border-border-hairline rounded-xl text-xs text-text-primary"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block font-semibold text-text-primary">Service Area / Location</label>
                    <button
                      type="button"
                      onClick={handleDetectServiceArea}
                      disabled={isDetectingLoc}
                      className="text-[11px] font-bold text-blue-600 hover:underline flex items-center gap-1"
                    >
                      <Navigation className="w-3 h-3" />
                      <span>{isDetectingLoc ? 'Detecting...' : 'Detect My Area GPS'}</span>
                    </button>
                  </div>
                  <input
                    required
                    type="text"
                    value={srvLocation}
                    onChange={(e) => {
                      setSrvLocation(e.target.value);
                      setSrvCoords(null);
                    }}
                    placeholder="e.g. DY Patil University Road, Pune"
                    className="w-full p-2.5 bg-canvas border border-border-hairline rounded-xl text-xs text-text-primary"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-text-primary mb-1">Phone Number</label>
                  <input
                    required
                    type="text"
                    value={srvPhone}
                    onChange={(e) => setSrvPhone(e.target.value)}
                    placeholder="+91 98..."
                    className="w-full p-2.5 bg-canvas border border-border-hairline rounded-xl text-xs text-text-primary"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-text-primary mb-1">Speciality & Skills</label>
                <textarea
                  rows={2}
                  value={srvSpeciality}
                  onChange={(e) => setSrvSpeciality(e.target.value)}
                  placeholder="Describe your experience, tools, and services offered..."
                  className="w-full p-2.5 bg-canvas border border-border-hairline rounded-xl text-xs text-text-primary"
                />
              </div>
              <Button
                type="submit"
                disabled={isSavingListing}
                className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold px-5 py-2.5"
              >
                {isSavingListing ? 'Saving to Database...' : 'Save & Publish to Resident Directory'}
              </Button>
            </form>
          </div>
        )}

        {/* Tab 2: Rate Card */}
        {serviceTab === 'rates' && (
          <div className="bg-surface rounded-2xl border border-border-hairline p-6 shadow-sm space-y-4">
            <h3 className="font-bold text-base text-text-primary pb-2 border-b border-border-hairline">
              Standard Rate Card & Pricing
            </h3>
            <div className="grid sm:grid-cols-2 gap-3 text-xs">
              {[
                { service: 'General Inspection & Troubleshooting', price: '₹250 / visit' },
                { service: 'MCB & Main Distribution Box Upgrade', price: '₹499' },
                { service: 'Inverter & Battery Wiring Setup', price: '₹750' },
                { service: 'Emergency Night Callout (After 9 PM)', price: '₹500' },
              ].map((item, idx) => (
                <div key={idx} className="p-3.5 bg-canvas rounded-xl border border-border-hairline flex justify-between items-center">
                  <span className="font-medium text-text-primary">{item.service}</span>
                  <span className="font-bold text-blue-600">{item.price}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 3: Skills & License */}
        {serviceTab === 'skills' && (
          <div className="bg-surface rounded-2xl border border-border-hairline p-6 shadow-sm space-y-4">
            <h3 className="font-bold text-base text-text-primary pb-2 border-b border-border-hairline">
              Certifications, Government License & Tools
            </h3>
            <div className="grid sm:grid-cols-2 gap-4 text-xs">
              <div className="p-4 bg-canvas rounded-2xl border border-border-hairline space-y-1">
                <span className="text-[10px] font-bold text-text-tertiary uppercase">Contractor License</span>
                <p className="font-bold text-sm text-text-primary">Govt. License: MH-PRO-44910</p>
                <p className="text-emerald-600 font-semibold">Verified by Society Administration</p>
              </div>
              <div className="p-4 bg-canvas rounded-2xl border border-border-hairline space-y-1">
                <span className="text-[10px] font-bold text-text-tertiary uppercase">Tools Carried for Society Clearance</span>
                <p className="font-medium text-text-primary">Insulation Megger, Digital Multimeter, Cordless Impact Drill</p>
              </div>
            </div>
          </div>
        )}

        {/* Tab 4: Reviews */}
        {serviceTab === 'reviews' && (
          <div className="bg-surface rounded-2xl border border-border-hairline p-6 shadow-sm space-y-4">
            <h3 className="font-bold text-base text-text-primary pb-2 border-b border-border-hairline">
              Resident Reviews & Satisfaction (4.9 ★)
            </h3>
            <div className="space-y-3 text-xs">
              {[
                { name: 'Sunita Rao (Tower A)', rating: '5.0 ★', text: 'Fixed our tripping kitchen MCB within 20 minutes on Sunday morning. Polite and wore shoe covers.' },
                { name: 'Vikram Seth (Tower B)', rating: '5.0 ★', text: 'Carried official ID at the gate, accurate quote and clean work. Highly recommended.' },
              ].map((r, i) => (
                <div key={i} className="p-4 bg-canvas rounded-2xl border border-border-hairline space-y-1">
                  <div className="flex justify-between">
                    <span className="font-bold text-text-primary">{r.name}</span>
                    <span className="text-amber-500 font-bold">{r.rating}</span>
                  </div>
                  <p className="text-text-secondary leading-relaxed">"{r.text}"</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 5: Email Dispatch Settings */}
        {serviceTab === 'email' && (
          <div className="bg-surface rounded-2xl border border-border-hairline p-6 shadow-sm space-y-4">
            <h3 className="font-bold text-base text-text-primary pb-2 border-b border-border-hairline flex items-center gap-2">
              <Mail className="w-4 h-4 text-blue-600" />
              <span>Configured Email for Work Order Dispatch</span>
            </h3>
            <div className="p-4 bg-blue-50 dark:bg-blue-950/20 rounded-2xl border border-blue-200 dark:border-blue-800 text-xs space-y-2">
              <p className="text-text-primary">
                All society member hire requests are dispatched automatically to your registered email:
              </p>
              <div className="p-3 bg-surface rounded-xl border border-blue-300 font-bold text-blue-700 dark:text-blue-300 text-sm">
                {user?.email || 'rajesh.electrician@nearnest.com'}
              </div>
            </div>
          </div>
        )}
        <RouteNavigationModal
          isOpen={Boolean(navigatingOrder)}
          onClose={() => setNavigatingOrder(null)}
          order={navigatingOrder}
        />
      </div>
    </RoleGuard>
  );
}
