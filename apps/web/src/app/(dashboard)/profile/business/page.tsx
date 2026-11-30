"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Sparkles, ArrowRight, Check, X, Phone, MessageSquare, CheckCircle2 } from 'lucide-react';
import { Button, Badge } from '@/components/ui';
import { RoleGuard } from '@/components/auth/RoleGuard';
import { ProfileHeader } from '@/components/profile/ProfileHeader';
import {
  getStoredBookings,
  updateBookingStatusAction,
  BookingStatus,
  ServiceBookingRecord,
} from '@/actions/bookingActions';
import toast from 'react-hot-toast';

export default function BusinessProfilePage() {
  const [businessTab, setBusinessTab] = useState<'store' | 'orders' | 'reviews' | 'contact'>('orders');
  const [isStoreOpen, setIsStoreOpen] = useState(true);
  const [dealTitle, setDealTitle] = useState('');
  const [dealDiscount, setDealDiscount] = useState('20% OFF');
  const [deals, setDeals] = useState([
    { id: 'd1', title: 'Fresh Farm Organic Tomatoes & Greens', discount: '20% OFF', code: 'SOCIETY20', expiry: 'Today Only' },
    { id: 'd2', title: 'Buy 2 Get 1 Free on Fresh Farm Dairy Butter', discount: 'B2G1 FREE', code: 'DAIRYFREE', expiry: 'This Weekend' },
  ]);
  const [orders, setOrders] = useState<ServiceBookingRecord[]>([]);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  useEffect(() => {
    const loadOrders = async () => {
      try {
        const res = await fetch('/api/bookings');
        if (res.ok) {
          const data = await res.json();
          if (data.success && Array.isArray(data.bookings) && data.bookings.length > 0) {
            setOrders(data.bookings);
            return;
          }
        }
      } catch {
        // Fallback to localStorage
      }
      setOrders(getStoredBookings());
    };

    loadOrders();
    const pollTimer = setInterval(loadOrders, 10000);
    const handleNewBooking = () => {
      loadOrders();
      toast('New Resident Order Received!', { icon: '🛍️' });
    };
    window.addEventListener('nearnest:new-booking-request', handleNewBooking);
    return () => {
      clearInterval(pollTimer);
      window.removeEventListener('nearnest:new-booking-request', handleNewBooking);
    };
  }, []);

  const handleOrderStatus = async (bookingId: string, status: BookingStatus) => {
    setUpdatingId(bookingId);
    const res = await updateBookingStatusAction(bookingId, status);
    if (res.success) {
      setOrders(getStoredBookings());
      toast.success(`Order ${status.toLowerCase()}!`);
    } else {
      toast.error(res.message || 'Could not update order');
    }
    setUpdatingId(null);
  };

  const handleAddDeal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dealTitle.trim()) {
      toast.error('Please enter deal description');
      return;
    }
    setDeals([
      { id: `d_${Date.now()}`, title: dealTitle, discount: dealDiscount, code: 'NEIGHBOR10', expiry: 'Active' },
      ...deals,
    ]);
    setDealTitle('');
    toast.success('Special society deal published!');
  };

  const pendingCount = orders.filter((o) => o.status === 'PENDING').length;

  return (
    <RoleGuard
      allowedRoles={['BUSINESS', 'ADMIN']}
      fallbackTitle="Business Profile Restricted"
      fallbackMessage="This storefront profile is restricted to verified Business Owners to manage daily offers, customer orders, and shop hours."
    >
      <div className="space-y-6 pb-12">
        <ProfileHeader
          role="BUSINESS"
          roleTitle="Verified Society Merchant"
          stats={[
            { label: 'Store Rating (140)', value: '4.9 ★', valueClassName: 'text-amber-600' },
            { label: 'Pending Orders', value: `${pendingCount} New`, valueClassName: 'text-brand-600' },
            { label: 'Avg Doorstep Speed', value: '15 Mins', valueClassName: 'text-brand-600' },
            {
              label: 'Store Status',
              value: isStoreOpen ? 'OPEN NOW' : 'CLOSED',
              valueClassName: isStoreOpen ? 'text-emerald-600' : 'text-coral-600',
            },
          ]}
        />

        {/* Quick Link to Business Console */}
        <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-bold text-sm text-amber-900 dark:text-amber-200">Merchant Business Console</h3>
            <p className="text-xs text-amber-700 dark:text-amber-300">Manage catalog items, store analytics, and appointment bookings.</p>
          </div>
          <Button asChild className="bg-amber-600 hover:bg-amber-700 text-white text-xs rounded-xl shrink-0">
            <Link href="/dashboard/business">
              Open Business Console <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
            </Link>
          </Button>
        </div>

        {/* Business Navigation Tabs */}
        <div className="flex border-b border-border-hairline gap-2 overflow-x-auto pb-1">
          {[
            { id: 'orders', label: `📦 Incoming Resident Orders (${pendingCount})` },
            { id: 'store', label: '🏪 Storefront & Daily Offers' },
            { id: 'reviews', label: '⭐ Resident Reviews' },
            { id: 'contact', label: '📞 Hours & WhatsApp Ordering' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setBusinessTab(tab.id as any)}
              className={`px-4 py-2.5 font-bold text-xs sm:text-sm rounded-xl transition-all flex items-center gap-2 whitespace-nowrap ${
                businessTab === tab.id
                  ? 'bg-amber-500 text-white shadow-sm'
                  : 'bg-surface hover:bg-surface-subtle text-text-secondary border border-border-hairline'
              }`}
            >
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Tab 1: Orders */}
        {businessTab === 'orders' && (
          <div className="bg-surface rounded-2xl border border-border-hairline p-6 shadow-sm space-y-4">
            <div className="flex justify-between items-center pb-3 border-b border-border-hairline">
              <div>
                <h3 className="font-bold text-base text-text-primary">Live Society Resident Orders & Requests</h3>
                <p className="text-xs text-text-secondary">Accept incoming orders when you are free and fulfill them</p>
              </div>
              <Badge variant={pendingCount > 0 ? 'warning' : 'success'} className="text-xs">
                {pendingCount > 0 ? `${pendingCount} Pending` : 'All Caught Up'}
              </Badge>
            </div>

            <div className="space-y-3">
              {orders.map((order) => (
                <div key={order.id} className="p-4 bg-canvas rounded-2xl border border-border-hairline space-y-3 text-xs">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-black text-amber-600">{order.providerName}</span>
                      <span className="font-bold text-text-primary">• {order.residentName}</span>
                      <span className="text-text-tertiary">({order.residentFlat})</span>
                      <Badge
                        variant={
                          order.status === 'COMPLETED' || order.status === 'ACCEPTED'
                            ? 'success'
                            : order.status === 'DECLINED'
                            ? 'secondary'
                            : 'warning'
                        }
                        className="text-[10px]"
                      >
                        {order.status}
                      </Badge>
                    </div>
                  </div>
                  <p className="text-text-secondary font-medium">{order.taskDescription}</p>
                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border-hairline">
                    {order.status === 'PENDING' && (
                      <>
                        <Button
                          disabled={updatingId === order.id}
                          onClick={() => handleOrderStatus(order.id, 'ACCEPTED')}
                          className="py-1.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs flex items-center gap-1"
                        >
                          <Check className="w-3.5 h-3.5" /> Accept Request
                        </Button>
                        <Button
                          disabled={updatingId === order.id}
                          onClick={() => handleOrderStatus(order.id, 'DECLINED')}
                          variant="outline"
                          className="py-1.5 px-3 rounded-xl text-xs text-coral-600 border-coral-300 flex items-center gap-1"
                        >
                          <X className="w-3.5 h-3.5" /> Decline
                        </Button>
                      </>
                    )}
                    {order.status === 'ACCEPTED' && (
                      <Button
                        disabled={updatingId === order.id}
                        onClick={() => handleOrderStatus(order.id, 'COMPLETED')}
                        className="py-1.5 px-3 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Mark Completed
                      </Button>
                    )}
                    {order.residentPhone && (
                      <Button
                        onClick={() => toast.success(`Calling ${order.residentName} at ${order.residentPhone}...`)}
                        variant="outline"
                        className="py-1.5 px-3 rounded-xl text-xs flex items-center gap-1"
                      >
                        <Phone className="w-3.5 h-3.5" /> Call
                      </Button>
                    )}
                    <Button
                      onClick={() =>
                        window.open(
                          `https://wa.me/?text=${encodeURIComponent(
                            `Hi ${order.residentName}, we received your order on NearNest: ${order.taskDescription}.`
                          )}`,
                          '_blank'
                        )
                      }
                      variant="outline"
                      className="py-1.5 px-3 rounded-xl text-xs flex items-center gap-1"
                    >
                      <MessageSquare className="w-3.5 h-3.5" /> WhatsApp
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 2: Storefront & Daily Offers */}
        {businessTab === 'store' && (
          <div className="space-y-6">
            <div className="p-4 bg-surface rounded-2xl border border-border-hairline shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className={`w-3.5 h-3.5 rounded-full ${isStoreOpen ? 'bg-emerald-500 animate-pulse' : 'bg-coral-500'}`} />
                <div>
                  <h3 className="font-bold text-sm text-text-primary">
                    Store Status: {isStoreOpen ? 'Accepting Society Orders (Open)' : 'Temporarily Closed'}
                  </h3>
                  <p className="text-xs text-text-secondary">Residents can view your items and order for 15-minute doorstep delivery</p>
                </div>
              </div>
              <Button
                onClick={() => {
                  setIsStoreOpen(!isStoreOpen);
                  toast.success(isStoreOpen ? 'Store closed for new orders' : 'Store is now OPEN live on NearNest!');
                }}
                variant={isStoreOpen ? 'outline' : 'default'}
                className="text-xs rounded-xl"
              >
                {isStoreOpen ? 'Pause Orders' : 'Open Store Now'}
              </Button>
            </div>

            <div className="bg-surface rounded-2xl border border-border-hairline p-5 shadow-sm space-y-4">
              <div className="flex items-center gap-2 pb-2 border-b border-border-hairline">
                <Sparkles className="w-5 h-5 text-amber-500" />
                <div>
                  <h3 className="font-bold text-sm text-text-primary">Publish Special Deal for Society Residents</h3>
                  <p className="text-[11px] text-text-secondary">Appears directly on the Society Community Feed & Business Showcase</p>
                </div>
              </div>

              <form onSubmit={handleAddDeal} className="flex flex-col sm:flex-row gap-3">
                <input
                  required
                  type="text"
                  value={dealTitle}
                  onChange={(e) => setDealTitle(e.target.value)}
                  placeholder="e.g. Fresh Organic Strawberries arrived @ ₹60/box"
                  className="flex-1 p-2.5 bg-canvas border border-border-hairline rounded-xl text-xs text-text-primary outline-none focus:ring-2 focus:ring-amber-500"
                />
                <select
                  value={dealDiscount}
                  onChange={(e) => setDealDiscount(e.target.value)}
                  className="p-2.5 bg-canvas border border-border-hairline rounded-xl text-xs text-text-primary outline-none"
                >
                  <option>10% OFF</option>
                  <option>20% OFF</option>
                  <option>BUY 1 GET 1</option>
                  <option>SPECIAL PRICE</option>
                </select>
                <Button type="submit" className="bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-bold px-4">
                  Publish Deal
                </Button>
              </form>

              <div className="space-y-2 pt-2">
                <span className="text-[11px] font-bold text-text-secondary uppercase">Active Society Promotions</span>
                <div className="grid sm:grid-cols-2 gap-3">
                  {deals.map((deal) => (
                    <div key={deal.id} className="p-3.5 bg-canvas rounded-xl border border-amber-200 dark:border-amber-900/40 flex justify-between items-center text-xs">
                      <div>
                        <p className="font-bold text-text-primary">{deal.title}</p>
                        <p className="text-[11px] text-amber-700 dark:text-amber-400 font-semibold mt-0.5">{deal.discount} • Code: {deal.code}</p>
                      </div>
                      <Badge className="bg-amber-100 text-amber-800 text-[10px]">{deal.expiry}</Badge>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Reviews */}
        {businessTab === 'reviews' && (
          <div className="bg-surface rounded-2xl border border-border-hairline p-6 shadow-sm space-y-4">
            <h3 className="font-bold text-base text-text-primary pb-2 border-b border-border-hairline">
              Verified Resident Reviews (4.9 ★ Average)
            </h3>
            <div className="space-y-3 text-xs">
              {[
                { name: 'Aarav Patel (Tower B)', rating: '5.0 ★', comment: 'Always fresh organic vegetables and delivered in less than 15 minutes to my flat door!' },
                { name: 'Meera Joshi (Tower A)', rating: '5.0 ★', comment: 'The dairy items and cold pressed oils are unmatched in quality.' },
              ].map((rev, i) => (
                <div key={i} className="p-4 bg-canvas rounded-2xl border border-border-hairline space-y-1.5">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-text-primary">{rev.name}</span>
                    <span className="text-amber-500 font-bold">{rev.rating}</span>
                  </div>
                  <p className="text-text-secondary leading-relaxed">"{rev.comment}"</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 4: Contact & Hours */}
        {businessTab === 'contact' && (
          <div className="bg-surface rounded-2xl border border-border-hairline p-6 shadow-sm space-y-4">
            <h3 className="font-bold text-base text-text-primary pb-2 border-b border-border-hairline">
              Storefront Hours & Direct Resident Ordering
            </h3>
            <div className="grid sm:grid-cols-2 gap-4 text-xs">
              <div className="p-4 bg-canvas rounded-2xl border border-border-hairline">
                <span className="text-[10px] font-bold text-text-tertiary uppercase">Operating Schedule</span>
                <p className="font-bold text-sm text-text-primary mt-1">7:00 AM – 10:00 PM (Daily)</p>
                <p className="text-emerald-600 font-semibold mt-1">Doorstep Society Delivery Available All Day</p>
              </div>
              <div className="p-4 bg-canvas rounded-2xl border border-border-hairline">
                <span className="text-[10px] font-bold text-text-tertiary uppercase">Direct WhatsApp Ordering</span>
                <p className="font-bold text-sm text-text-primary mt-1">+91 91234 56789</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </RoleGuard>
  );
}
