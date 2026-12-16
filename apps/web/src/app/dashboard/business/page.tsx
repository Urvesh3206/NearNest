"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  Store, 
  ShoppingBag, 
  Clock, 
  Star, 
  Plus, 
  CheckCircle2, 
  Bike, 
  Sparkles,
  ArrowRight,
  TrendingUp,
  MapPin
} from 'lucide-react';
import { RbacProfileSwitcher } from '@/components/auth/RbacProfileSwitcher';
import { useAuth } from '@/providers/AuthProvider';
import { getBrowserLiveCoordinates, reverseGeocode, searchWorldwidePlaces } from '@/lib/geo';
import { getStoredBookings, ServiceBookingRecord } from '@/actions/bookingActions';
import toast from 'react-hot-toast';

export default function BusinessDashboardPage() {
  const { user } = useAuth();
  const [isOpenForOrders, setIsOpenForOrders] = useState(true);
  const [flashDeals, setFlashDeals] = useState([
    { id: '1', title: '20% OFF Fresh Society Specials', code: 'SOCIETY20', active: true },
  ]);
  const [newDealTitle, setNewDealTitle] = useState('');

  const [orders, setOrders] = useState<ServiceBookingRecord[]>([]);
  const [myBusinesses, setMyBusinesses] = useState<any[]>([]);
  const [showAddForm, setShowAddForm] = useState(false);

  // Add Business form state
  const [shopName, setShopName] = useState('');
  const [shopCategory, setShopCategory] = useState('Grocery & Mart');
  const [shopAddress, setShopAddress] = useState('');
  const [shopCoords, setShopCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [shopPhone, setShopPhone] = useState(user?.phone || '');
  const [shopHours, setShopHours] = useState('8:00 AM - 10:00 PM');
  const [shopPriceRange, setShopPriceRange] = useState('₹₹');
  const [shopTagline, setShopTagline] = useState('');
  const [isDetectingLoc, setIsDetectingLoc] = useState(false);
  const [isSavingShop, setIsSavingShop] = useState(false);

  useEffect(() => {
    async function loadDashboardData() {
      // Load real businesses owned by this user
      let apiList: any[] = [];
      try {
        const res = await fetch('/api/businesses');
        const data = await res.json();
        if (data.success && Array.isArray(data.businesses)) {
          apiList = data.businesses;
        }
      } catch {}

      let localList: any[] = [];
      try {
        const raw = localStorage.getItem('nearnest_custom_businesses');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) localList = parsed;
        }
      } catch {}

      const mergedMap = new Map<string, any>();
      [...localList, ...apiList].forEach((b) => {
        if (b && (b.id || b.name)) {
          mergedMap.set(b.id || b.name, b);
        }
      });
      const all = Array.from(mergedMap.values());
      const mine = user
        ? all.filter(
            (b) =>
              (b.email && user.email && b.email.toLowerCase() === user.email.toLowerCase()) ||
              (b.owner && user.name && b.owner === user.name)
          )
        : [];

      setMyBusinesses(mine);
      if (mine.length === 0) {
        setShowAddForm(true);
      }

      // Load real orders
      try {
        const res = await fetch('/api/bookings');
        if (res.ok) {
          const data = await res.json();
          if (data.success && Array.isArray(data.bookings)) {
            setOrders(data.bookings);
            return;
          }
        }
      } catch {}
      setOrders(getStoredBookings());
    }

    loadDashboardData();
  }, [user]);

  const handleDetectShopLocation = async () => {
    setIsDetectingLoc(true);
    try {
      const coords = await getBrowserLiveCoordinates();
      setShopCoords({ lat: coords.lat, lng: coords.lng });
      const geo = await reverseGeocode(coords.lat, coords.lng);
      const addr = geo.formattedAddress || geo.formattedName || geo.neighborhood || geo.city || '';
      if (addr) setShopAddress(addr);
      toast.success(`Shop location detected: ${geo.city || addr || 'GPS Locked'}`);
    } catch (err: any) {
      toast.error(err?.message || 'Could not detect GPS location.');
    } finally {
      setIsDetectingLoc(false);
    }
  };

  const handleSaveShopDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopName.trim() || !shopAddress.trim()) {
      toast.error('Please enter your shop name and address.');
      return;
    }
    setIsSavingShop(true);
    try {
      let finalLat = shopCoords?.lat;
      let finalLng = shopCoords?.lng;

      if (finalLat === undefined || finalLng === undefined) {
        const places = await searchWorldwidePlaces(shopAddress);
        if (places.length > 0) {
          finalLat = places[0].lat;
          finalLng = places[0].lng;
          setShopCoords({ lat: finalLat, lng: finalLng });
        }
      }

      const payload = {
        name: shopName.trim(),
        category: shopCategory,
        address: shopAddress.trim(),
        lat: finalLat,
        lng: finalLng,
        phone: shopPhone.trim() || user?.phone || '',
        email: user?.email || '',
        hours: shopHours.trim() || '8:00 AM - 10:00 PM',
        priceRange: shopPriceRange,
        tagline: shopTagline.trim() || `Verified ${shopCategory} near ${shopAddress.trim()}`,
        owner: user?.name || shopName.trim(),
      };

      let savedBusiness: any = {
        id: `biz_${Date.now()}`,
        ...payload,
        lat: finalLat ?? 18.606,
        lng: finalLng ?? 73.875,
        rating: 4.8,
        reviews: 0,
        openNow: isOpenForOrders,
        verified: true,
        status: 'APPROVED',
        isCustom: true,
      };

      try {
        const res = await fetch('/api/businesses', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (res.ok && data.success && data.business) {
          savedBusiness = data.business;
        }
      } catch {}

      try {
        localStorage.setItem('nearnest_my_business_profile', JSON.stringify(payload));
        const existingRaw = localStorage.getItem('nearnest_custom_businesses');
        const existing = existingRaw ? JSON.parse(existingRaw) : [];
        const updated = [
          savedBusiness,
          ...(Array.isArray(existing) ? existing.filter((b: any) => b.id !== savedBusiness.id) : []),
        ];
        localStorage.setItem('nearnest_custom_businesses', JSON.stringify(updated));
      } catch {}

      setMyBusinesses((prev) => [savedBusiness, ...prev.filter((b) => b.id !== savedBusiness.id)]);
      setShowAddForm(false);
      setShopName('');
      setShopAddress('');
      setShopCoords(null);
      setShopTagline('');

      toast.success('Business added! Nearby residents can now find your store on NearNest.');
    } catch {
      toast.error('Could not save business details. Please try again.');
    } finally {
      setIsSavingShop(false);
    }
  };

  const handleAddDeal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDealTitle.trim()) return;
    const newDeal = {
      id: Date.now().toString(),
      title: newDealTitle.trim(),
      code: `DEAL${Math.floor(100 + Math.random() * 900)}`,
      active: true,
    };
    setFlashDeals([newDeal, ...flashDeals]);
    setNewDealTitle('');
    toast.success('Live Daily Offer Published to Society Feed!');
  };

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Interactive RBAC Switcher Banner */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-mono uppercase tracking-wider text-text-tertiary">
            Interactive Test Hub
          </span>
          <span className="text-xs text-amber-600 dark:text-amber-400 font-bold bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20">
            🏪 Business Owner Zone (/dashboard/business)
          </span>
        </div>
        <RbacProfileSwitcher />
      </div>

      {/* Business Header */}
      <div className="bg-surface border border-border-hairline rounded-3xl p-6 sm:p-8 shadow-card flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 text-xs font-mono font-bold">
              BUSINESS Specification
            </span>
            <span className="text-xs text-text-tertiary">
              {myBusinesses[0]?.address || user?.city || 'Add your shop address below'}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-text-primary mt-2">
            {myBusinesses.length > 0
              ? `${myBusinesses[0].name} (${user?.name || 'Owner'})`
              : `${user?.name || 'Business Owner'} — Business Console`}
          </h1>
          <p className="text-sm text-text-secondary mt-1">
            Add your business details and shop address so nearby residents can discover your store on NearNest.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              setShopName('');
              setShopAddress('');
              setShopCoords(null);
              setShopTagline('');
              setShowAddForm(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-sm transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Add Business</span>
          </button>

          {/* Store Active Status Toggle */}
          <div className="flex items-center gap-3 bg-surface-subtle p-2 rounded-2xl border border-border-hairline shrink-0">
            <div className="text-right">
              <span className="text-xs font-bold text-text-primary block">
                {isOpenForOrders ? 'Store Open & Accepting' : 'Orders Paused'}
              </span>
              <span className="text-[10px] text-text-tertiary">Doorstep Dispatch: 15 mins</span>
            </div>
            <button
              onClick={() => {
                setIsOpenForOrders(!isOpenForOrders);
                toast.success(`Store status updated: ${!isOpenForOrders ? 'Open' : 'Paused'}`);
              }}
              className={`w-12 h-6 rounded-full transition-colors relative p-1 ${
                isOpenForOrders ? 'bg-emerald-500' : 'bg-slate-400'
              }`}
            >
              <div
                className={`w-4 h-4 rounded-full bg-white transition-transform ${
                  isOpenForOrders ? 'translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>
      </div>

      {/* My Businesses & Add Business Section */}
      <div className="bg-surface border border-border-hairline rounded-3xl p-6 shadow-card space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border-hairline">
          <div className="flex items-center gap-2.5">
            <Store className="w-5 h-5 text-amber-500" />
            <div>
              <h3 className="text-base font-bold text-text-primary">
                My Businesses on NearNest ({myBusinesses.length})
              </h3>
              <p className="text-xs text-text-secondary">
                Nearby residents see your stores in Nearby Businesses based on your shop address.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setShopName('');
              setShopAddress('');
              setShopCoords(null);
              setShopTagline('');
              setShowAddForm(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs transition-all shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add Business</span>
          </button>
        </div>

        {myBusinesses.length === 0 ? (
          <div className="p-4 rounded-2xl bg-surface-subtle border border-border-hairline text-xs text-text-secondary">
            You haven&apos;t added a business yet. Fill in your shop details and address below to publish it to nearby residents.
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {myBusinesses.map((biz) => (
              <div key={biz.id} className="p-4 rounded-2xl bg-surface-subtle border border-border-hairline space-y-2 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="font-bold text-sm text-text-primary">{biz.name}</h4>
                    <span className="text-[11px] font-semibold text-amber-600">{biz.category}</span>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600">
                    LIVE
                  </span>
                </div>
                <p className="text-text-secondary flex items-start gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                  <span>{biz.address}</span>
                </p>
                <div className="flex items-center justify-between pt-1 text-[11px] text-text-tertiary">
                  <span>{biz.hours || '8:00 AM - 10:00 PM'}</span>
                  <Link href="/businesses" className="font-bold text-amber-600 hover:underline">
                    View Nearby →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}

        {showAddForm && (
          <form onSubmit={handleSaveShopDetails} className="pt-4 border-t border-border-hairline space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-sm text-text-primary">Add Business Details & Address</h4>
              {myBusinesses.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="text-xs font-semibold text-text-tertiary hover:text-text-primary"
                >
                  Close
                </button>
              )}
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-text-secondary mb-1">Shop / Business Name *</label>
                <input
                  required
                  type="text"
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  placeholder="e.g. Zope Hardware & Tools"
                  className="w-full p-2.5 bg-surface-subtle border border-border-hairline rounded-xl text-xs text-text-primary outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
              <div>
                <label className="block font-bold text-text-secondary mb-1">Business Category *</label>
                <select
                  value={shopCategory}
                  onChange={(e) => setShopCategory(e.target.value)}
                  className="w-full p-2.5 bg-surface-subtle border border-border-hairline rounded-xl text-xs text-text-primary outline-none focus:ring-2 focus:ring-amber-500"
                >
                  <option value="Grocery & Mart">Grocery & Mart</option>
                  <option value="Pharmacy & Health">Pharmacy & Health</option>
                  <option value="Bakery & Cafe">Bakery & Cafe</option>
                  <option value="Restaurant & Dining">Restaurant & Dining</option>
                  <option value="Electronics & Repair">Electronics & Repair</option>
                  <option value="Salon & Spa">Salon & Spa</option>
                  <option value="Fitness & Yoga">Fitness & Yoga</option>
                  <option value="Laundry & Dry Clean">Laundry & Dry Clean</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block font-bold text-text-secondary">Shop Address & Area *</label>
                <button
                  type="button"
                  onClick={handleDetectShopLocation}
                  disabled={isDetectingLoc}
                  className="text-[11px] font-bold text-amber-600 hover:underline flex items-center gap-1"
                >
                  <MapPin className="w-3 h-3" />
                  {isDetectingLoc ? 'Detecting GPS...' : 'Use Current GPS Location'}
                </button>
              </div>
              <input
                required
                type="text"
                value={shopAddress}
                onChange={(e) => {
                  setShopAddress(e.target.value);
                  setShopCoords(null);
                }}
                placeholder="e.g. Shop 4, Lohegaon, Pune"
                className="w-full p-2.5 bg-surface-subtle border border-border-hairline rounded-xl text-xs text-text-primary outline-none focus:ring-2 focus:ring-amber-500"
              />
              {shopCoords && (
                <p className="text-[10px] text-emerald-600 font-semibold mt-1">
                  ✓ Coordinates locked ({shopCoords.lat.toFixed(4)}, {shopCoords.lng.toFixed(4)}) for Nearby Businesses discovery
                </p>
              )}
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label className="block font-bold text-text-secondary mb-1">Contact Phone</label>
                <input
                  type="text"
                  value={shopPhone}
                  onChange={(e) => setShopPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full p-2.5 bg-surface-subtle border border-border-hairline rounded-xl text-xs text-text-primary outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
              <div>
                <label className="block font-bold text-text-secondary mb-1">Opening Hours</label>
                <input
                  type="text"
                  value={shopHours}
                  onChange={(e) => setShopHours(e.target.value)}
                  placeholder="8:00 AM - 10:00 PM"
                  className="w-full p-2.5 bg-surface-subtle border border-border-hairline rounded-xl text-xs text-text-primary outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
              <div>
                <label className="block font-bold text-text-secondary mb-1">Price Range</label>
                <select
                  value={shopPriceRange}
                  onChange={(e) => setShopPriceRange(e.target.value)}
                  className="w-full p-2.5 bg-surface-subtle border border-border-hairline rounded-xl text-xs text-text-primary outline-none focus:ring-2 focus:ring-amber-500"
                >
                  <option value="₹">₹ (Budget)</option>
                  <option value="₹₹">₹₹ (Moderate)</option>
                  <option value="₹₹₹">₹₹₹ (Premium)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block font-bold text-text-secondary mb-1">Shop Description / Tagline</label>
              <textarea
                rows={2}
                value={shopTagline}
                onChange={(e) => setShopTagline(e.target.value)}
                placeholder="Describe your products, daily fresh stock, or doorstep delivery offer..."
                className="w-full p-2.5 bg-surface-subtle border border-border-hairline rounded-xl text-xs text-text-primary outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isSavingShop}
                className="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs transition-all"
              >
                {isSavingShop ? 'Saving Business...' : 'Save & Publish Business'}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Business KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Businesses Listed', val: `${myBusinesses.length}`, icon: Store, color: 'text-amber-500 bg-amber-500/10' },
          { label: 'Active Orders', val: `${orders.length}`, icon: Bike, color: 'text-emerald-500 bg-emerald-500/10' },
          { label: 'Store Status', val: isOpenForOrders ? 'Open Now' : 'Paused', icon: Clock, color: 'text-blue-500 bg-blue-500/10' },
          { label: 'Active Deals', val: `${flashDeals.length}`, icon: TrendingUp, color: 'text-purple-500 bg-purple-500/10' },
        ].map((kpi, i) => {
          const Icon = kpi.icon;
          return (
            <div key={i} className="bg-surface border border-border-hairline rounded-2xl p-5 shadow-card">
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center mb-3 ${kpi.color}`}>
                <Icon className="w-5 h-5" />
              </div>
              <p className="text-xs text-text-tertiary font-medium">{kpi.label}</p>
              <h3 className="text-xl font-bold text-text-primary mt-0.5">{kpi.val}</h3>
            </div>
          );
        })}
      </div>

      {/* Two Column Grid: Doorstep Delivery Queue & Flash Deals */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Doorstep Delivery Orders */}
        <div className="lg:col-span-2 bg-surface border border-border-hairline rounded-3xl p-6 shadow-card space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-border-hairline">
            <h3 className="text-base font-bold text-text-primary flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-amber-500" />
              <span>Society Doorstep Orders Queue</span>
            </h3>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/10 text-amber-600 font-bold">
              Live Fulfillment
            </span>
          </div>

          <div className="space-y-3">
            {orders.length === 0 ? (
              <div className="p-6 rounded-2xl bg-surface-subtle border border-border-hairline text-center text-xs text-text-secondary">
                No incoming orders yet. Real resident orders will appear here.
              </div>
            ) : (
              orders.map((ord) => (
                <div
                  key={ord.id}
                  className="p-4 rounded-2xl bg-surface-subtle border border-border-hairline flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-bold text-text-tertiary">{ord.id}</span>
                      <span className="text-sm font-bold text-text-primary">{ord.residentName}</span>
                      <span className="text-xs font-bold text-amber-600 dark:text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-full">
                        {ord.residentFlat}
                      </span>
                    </div>
                    <p className="text-xs text-text-secondary mt-1">{ord.taskDescription}</p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${
                      ord.status === 'COMPLETED' || ord.status === 'ACCEPTED' ? 'bg-emerald-500/10 text-emerald-600' : 'bg-blue-500/10 text-blue-600'
                    }`}>
                      {ord.status}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Publish Daily Flash Deals */}
        <div className="bg-surface border border-border-hairline rounded-3xl p-6 shadow-card space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-border-hairline">
            <h3 className="text-base font-bold text-text-primary flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-500" />
              <span>Broadcast Flash Deal</span>
            </h3>
          </div>

          <form onSubmit={handleAddDeal} className="space-y-3">
            <div>
              <label className="text-xs font-semibold text-text-secondary block mb-1">
                Society Flash Deal Text
              </label>
              <input
                type="text"
                placeholder="e.g. 15% OFF Cold-Pressed Mustard Oil"
                value={newDealTitle}
                onChange={(e) => setNewDealTitle(e.target.value)}
                className="w-full text-xs px-3 py-2 rounded-xl border border-border-hairline bg-surface-subtle focus:outline-none focus:ring-1 focus:ring-amber-500"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs transition-all shadow-md"
            >
              🚀 Publish Deal to Resident Feed
            </button>
          </form>

          <div className="space-y-2 pt-2 border-t border-border-hairline">
            <span className="text-[10px] uppercase font-mono text-text-tertiary tracking-wider block">
              Active Society Offers:
            </span>
            {flashDeals.map((d) => (
              <div key={d.id} className="p-3 rounded-xl bg-surface-subtle border border-border-hairline flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-text-primary block">{d.title}</span>
                  <span className="text-[10px] font-mono text-amber-600 font-bold">Use Code: {d.code}</span>
                </div>
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
