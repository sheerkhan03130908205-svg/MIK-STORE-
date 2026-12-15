import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Heart,
  Loader2,
  LogIn,
  MessageCircle,
  Package,
  Search,
  Settings,
  ShieldCheck,
  Truck,
  User,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatPKR } from '../data/products';
import { ProductCard } from '../components/ProductCard';
import { trackSupabaseOrder } from '../lib/supabaseService';
import { TrackedOrderSummary } from '../types/store';

type AccountTab = 'profile' | 'orders' | 'wishlist' | 'tracking' | 'settings' | 'auth';

export const AccountPage: React.FC = () => {
  const {
    language,
    t,
    products,
    storeSettings,
    dbStatus,
    user,
    authLoading,
    updateUser,
    signInWithEmail,
    signUpWithEmail,
    resetPasswordEmail,
    signOutUser,
    orders,
    getOrderOverride,
    wishlist,
    showToast,
  } = useStore();

  const [searchParams] = useSearchParams();
  const initialTab = (searchParams.get('tab') as AccountTab | null) || 'profile';
  const initialOrderParam = searchParams.get('order') || '';

  const [activeTab, setActiveTab] = useState<AccountTab>(initialTab);
  const [authMode, setAuthMode] = useState<'login' | 'signup' | 'forgot'>('login');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authName, setAuthName] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authFeedback, setAuthFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  const [trackInput, setTrackInput] = useState(initialOrderParam || orders[0]?.orderNumber || '');
  const [trackedResult, setTrackedResult] = useState<TrackedOrderSummary | null>(null);
  const [trackingBusy, setTrackingBusy] = useState(false);
  const [trackingSearched, setTrackingSearched] = useState(false);

  const [profileForm, setProfileForm] = useState({
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    city: user.city,
    province: user.province,
    address: user.address,
    postalCode: user.postalCode || '',
  });
  const [profileSaving, setProfileSaving] = useState(false);

  useEffect(() => {
    const paramTab = searchParams.get('tab') as AccountTab | null;
    if (paramTab) setActiveTab(paramTab);
    const paramOrder = searchParams.get('order');
    if (paramOrder) {
      setTrackInput(paramOrder);
      void runTrackLookup(paramOrder);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  useEffect(() => {
    setProfileForm({
      fullName: user.fullName,
      email: user.email,
      phone: user.phone,
      city: user.city,
      province: user.province,
      address: user.address,
      postalCode: user.postalCode || '',
    });
  }, [user]);

  const runTrackLookup = async (orderNumber: string) => {
    const clean = orderNumber.trim();
    if (!clean) return;
    setTrackingBusy(true);
    setTrackingSearched(true);
    try {
      if (dbStatus === 'connected') {
        const res = await trackSupabaseOrder(clean);
        if (res) {
          const ov = getOrderOverride(res.orderNumber);
          setTrackedResult(ov ? { ...res, status: ov.status, statusUr: ov.statusUr } : res);
          return;
        }
      }
      const localMatch = orders.find((o) => o.orderNumber.toLowerCase() === clean.toLowerCase());
      if (localMatch) {
        setTrackedResult({
          orderNumber: localMatch.orderNumber,
          createdAt: localMatch.createdAt,
          status: localMatch.status,
          statusUr: localMatch.statusUr,
          city: localMatch.customer.city,
          province: localMatch.customer.province,
          paymentMethod: localMatch.paymentMethod === 'card' ? 'card' : 'cod',
          total: localMatch.total,
          items: localMatch.items.map((it) => ({
            productName: it.name,
            productNameUr: it.nameUr,
            quantity: it.quantity,
            unitPrice: it.price,
          })),
        });
      } else {
        setTrackedResult(null);
      }
    } finally {
      setTrackingBusy(false);
    }
  };

  const wishlistProducts = products.filter((p) => wishlist.includes(p.id));

  const tabs: { id: AccountTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'profile', label: t('tabProfile'), icon: User },
    { id: 'orders', label: t('tabOrders'), icon: Package },
    { id: 'wishlist', label: t('tabWishlist'), icon: Heart },
    { id: 'tracking', label: t('tabTracking'), icon: Truck },
    { id: 'settings', label: t('tabSettings'), icon: Settings },
    { id: 'auth', label: t('tabAuth'), icon: LogIn },
  ];

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthFeedback(null);
    setAuthBusy(true);
    try {
      if (authMode === 'forgot') {
        await resetPasswordEmail(authEmail.trim());
        setAuthFeedback({
          type: 'success',
          text:
            language === 'ur'
              ? 'پاس ورڈ ری سیٹ لنک آپ کی ای میل پر بھیج دیا گیا ہے۔'
              : 'Password reset email sent. Check your inbox.',
        });
        return;
      }

      if (authMode === 'signup') {
        const res = await signUpWithEmail(authEmail.trim(), authPassword, authName.trim());
        if (res.needsEmailConfirmation) {
          setAuthFeedback({
            type: 'success',
            text:
              language === 'ur'
                ? 'اکاؤنٹ بن گیا! براہ کرم سائن ان کرنے سے پہلے اپنا ای میل ان باکس چیک کرکے تصدیق کریں۔'
                : 'Account created! Please check your email inbox and confirm your address before signing in.',
          });
          setAuthMode('login');
        } else {
          setActiveTab('profile');
          showToast(language === 'ur' ? 'اکاؤنٹ بن گیا اور سائن ان ہو گیا' : 'Account created and signed in.');
        }
        return;
      }

      await signInWithEmail(authEmail.trim(), authPassword);
      setActiveTab('profile');
      showToast(language === 'ur' ? 'کامیابی سے سائن ان ہو گیا' : 'Signed in successfully.');
    } catch (err) {
      setAuthFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Authentication failed.',
      });
    } finally {
      setAuthBusy(false);
    }
  };

  return (
    <div className="bg-[#F5F7F3] min-h-screen pb-20">
      <div className="bg-[#032C25] text-white py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-display font-bold text-3xl">
              {language === 'ur' ? 'میرا اکاؤنٹ' : 'My Account'}
            </h1>
            <p className="text-xs text-[#D8FF79] mt-1.5">
              {user.isLoggedIn
                ? `${user.fullName || user.email} · ${user.role === 'admin' ? 'Store Admin' : 'Customer'}`
                : language === 'ur'
                ? 'اپنے آرڈرز اور پروفائل کو محفوظ رکھنے کے لیے سائن ان کریں۔'
                : 'Sign in or create an account to save your profile, orders, and wishlist.'}
            </p>
          </div>
          {user.isLoggedIn && user.role === 'admin' && (
            <Link
              to="/admin"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#C7FF45] text-[#032C25] text-xs font-bold hover:bg-[#D8FF79]"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{language === 'ur' ? 'ایڈمن ڈیش بورڈ کھولیں' : 'Open Admin Dashboard'}</span>
            </Link>
          )}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Sidebar Tabs */}
        <aside className="lg:col-span-3 bg-white rounded-3xl p-4 border border-[#032C25]/10 space-y-1">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-[#032C25] text-[#C7FF45]'
                    : 'text-[#4E635E] hover:bg-[#F5F7F3] hover:text-[#032C25]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </aside>

        {/* Main Content */}
        <div className="lg:col-span-9 bg-white rounded-3xl p-6 sm:p-8 border border-[#032C25]/10">
          {activeTab === 'profile' && (
            <>
              {!authLoading && !user.isLoggedIn ? (
                <div className="py-8 space-y-4">
                  <h2 className="font-display font-bold text-xl text-[#032C25]">
                    {language === 'ur' ? 'اکاؤنٹ میں سائن ان کریں' : 'Sign in to view your profile'}
                  </h2>
                  <p className="text-sm text-[#4E635E] max-w-lg">
                    {language === 'ur'
                      ? 'آپ بغیر سائن ان کے بھی آرڈر کر سکتے ہیں، یا پروفائل اور آرڈر ہسٹری محفوظ رکھنے کے لیے اکاؤنٹ بنائیں۔'
                      : 'You can shop and check out as a guest anytime, or sign in to sync your saved address, wishlist, and order history.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('auth')}
                    className="px-6 py-3 rounded-xl bg-[#C7FF45] text-[#032C25] font-display font-bold text-sm hover:bg-[#D8FF79]"
                  >
                    {t('tabAuth')}
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setProfileSaving(true);
                    try {
                      await updateUser(profileForm);
                      showToast(language === 'ur' ? 'پروفائل محفوظ ہو گئی' : 'Profile saved to database.');
                    } catch (err) {
                      showToast(err instanceof Error ? err.message : 'Unable to save profile.');
                    } finally {
                      setProfileSaving(false);
                    }
                  }}
                  className="space-y-5"
                >
                  <div className="flex items-center justify-between">
                    <h2 className="font-display font-bold text-xl text-[#032C25]">{t('tabProfile')}</h2>
                    <span className="text-xs font-semibold text-[#064438]">
                      {user.email}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#032C25] mb-1.5">{t('fullName')}</label>
                      <input
                        type="text"
                        value={profileForm.fullName}
                        onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })}
                        className="w-full h-11 px-3.5 rounded-xl bg-[#F5F7F3] border border-[#032C25]/15 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#032C25] mb-1.5">{t('emailAddress')}</label>
                      <input
                        type="email"
                        disabled
                        value={profileForm.email}
                        className="w-full h-11 px-3.5 rounded-xl bg-[#F5F7F3] border border-[#032C25]/10 text-sm text-[#4E635E]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#032C25] mb-1.5">{t('phoneNumber')}</label>
                      <input
                        type="text"
                        value={profileForm.phone}
                        onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                        className="w-full h-11 px-3.5 rounded-xl bg-[#F5F7F3] border border-[#032C25]/15 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#032C25] mb-1.5">{t('city')}</label>
                      <input
                        type="text"
                        value={profileForm.city}
                        onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })}
                        className="w-full h-11 px-3.5 rounded-xl bg-[#F5F7F3] border border-[#032C25]/15 text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#032C25] mb-1.5">{t('completeAddress')}</label>
                    <input
                      type="text"
                      value={profileForm.address}
                      onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                      className="w-full h-11 px-3.5 rounded-xl bg-[#F5F7F3] border border-[#032C25]/15 text-sm"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={profileSaving}
                    className="px-6 py-3 rounded-xl bg-[#C7FF45] text-[#032C25] font-display font-bold text-sm hover:bg-[#D8FF79] inline-flex items-center gap-2 disabled:opacity-60"
                  >
                    {profileSaving && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>{t('saveChanges')}</span>
                  </button>
                </form>
              )}
            </>
          )}

          {activeTab === 'orders' && (
            <div className="space-y-4">
              <h2 className="font-display font-bold text-xl text-[#032C25]">{t('tabOrders')}</h2>
              {orders.length === 0 ? (
                <p className="text-sm text-[#4E635E]">
                  {language === 'ur'
                    ? 'ابھی تک کوئی آرڈر موجود نہیں ہے۔'
                    : 'No orders found for this session yet.'}
                </p>
              ) : (
                orders.map((ord) => (
                  <div
                    key={ord.orderNumber}
                    className="p-5 rounded-2xl bg-[#F5F7F3] border border-[#032C25]/10 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-mono font-bold text-sm text-[#032C25]">{ord.orderNumber}</span>
                        <span className="text-xs text-[#4E635E] ms-2">· {ord.createdAt}</span>
                      </div>
                      <span className="px-2.5 py-1 rounded-md bg-[#032C25] text-[#C7FF45] text-xs font-semibold">
                        {language === 'ur' ? ord.statusUr : ord.status}
                      </span>
                    </div>
                    <div className="text-xs text-[#4E635E] space-y-1">
                      {ord.items.map((it, idx) => (
                        <div key={`${it.productId}-${idx}`} className="flex justify-between">
                          <span>
                            {language === 'ur' ? it.nameUr : it.name} × {it.quantity}
                          </span>
                          <span className="font-semibold text-[#032C25] tabular-nums">
                            {formatPKR(it.price * it.quantity, language)}
                          </span>
                        </div>
                      ))}
                    </div>
                    <div className="pt-2 border-t border-[#032C25]/10 flex flex-wrap items-center justify-between gap-2 text-sm font-bold text-[#032C25]">
                      <span>
                        {t('total')}: <span className="tabular-nums">{formatPKR(ord.total, language)}</span>
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setTrackInput(ord.orderNumber);
                            setActiveTab('tracking');
                            void runTrackLookup(ord.orderNumber);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[#032C25] text-[#C7FF45] text-xs font-semibold"
                        >
                          {t('trackOrder')}
                        </button>
                        <a
                          href={`https://wa.me/${
                            (storeSettings.whatsappNumber || '923185333007').replace(/\D/g, '') || '923185333007'
                          }?text=${encodeURIComponent(
                            `Hello ${storeSettings.storeName}, I need help with Order ${ord.orderNumber}.`
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3 py-1.5 rounded-lg bg-[#25D366] text-[#032C25] text-xs font-bold inline-flex items-center gap-1"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>WhatsApp</span>
                        </a>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'wishlist' && (
            <div className="space-y-4">
              <h2 className="font-display font-bold text-xl text-[#032C25]">{t('tabWishlist')}</h2>
              {wishlistProducts.length === 0 ? (
                <p className="text-sm text-[#4E635E]">
                  {language === 'ur' ? 'آپ کی پسندیدہ فہرست خالی ہے۔' : 'Your wishlist is currently empty.'}
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {wishlistProducts.map((p) => (
                    <ProductCard key={p.id} product={p} />
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'tracking' && (
            <div className="space-y-5">
              <h2 className="font-display font-bold text-xl text-[#032C25]">{t('tabTracking')}</h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void runTrackLookup(trackInput);
                }}
                className="flex gap-2 max-w-md"
              >
                <input
                  type="text"
                  value={trackInput}
                  onChange={(e) => setTrackInput(e.target.value)}
                  placeholder="MIK-2026-4812"
                  className="flex-1 h-11 px-3.5 rounded-xl bg-[#F5F7F3] border border-[#032C25]/15 text-sm font-mono"
                />
                <button
                  type="submit"
                  disabled={trackingBusy}
                  className="h-11 px-4 rounded-xl bg-[#032C25] text-[#C7FF45] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#064438]"
                >
                  {trackingBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                  <span>{t('trackOrder')}</span>
                </button>
              </form>

              {trackedResult ? (
                <div className="p-6 rounded-2xl bg-[#F5F7F3] border border-[#032C25]/10 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-mono font-bold text-base text-[#032C25]">{trackedResult.orderNumber}</div>
                      <div className="text-xs text-[#4E635E]">
                        {trackedResult.city}, {trackedResult.province} · {trackedResult.createdAt}
                      </div>
                    </div>
                    <div className="px-3 py-1 rounded-lg bg-[#032C25] text-[#C7FF45] text-xs font-semibold">
                      {language === 'ur' ? trackedResult.statusUr : trackedResult.status}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    {['Confirmed', 'Preparing', 'Dispatched', 'Delivered'].map((st, idx) => {
                      const stages = ['Confirmed', 'Preparing', 'Dispatched', 'Delivered'];
                      const reached = stages.indexOf(trackedResult.status) >= idx;
                      return (
                        <div
                          key={st}
                          className={`p-3 rounded-xl border ${
                            reached
                              ? 'bg-[#032C25] text-[#C7FF45] border-[#032C25]'
                              : 'bg-white text-[#4E635E] border-[#032C25]/10'
                          }`}
                        >
                          <CheckCircle2 className="w-4 h-4 mb-1" />
                          <div className="font-semibold">{st}</div>
                        </div>
                      );
                    })}
                  </div>

                  {trackedResult.items.length > 0 && (
                    <div className="bg-white rounded-xl p-4 border border-[#032C25]/10 space-y-2 text-xs">
                      {trackedResult.items.map((it, idx) => (
                        <div key={idx} className="flex justify-between gap-2">
                          <span>
                            {language === 'ur' ? it.productNameUr : it.productName} × {it.quantity}
                          </span>
                          <span className="font-semibold text-[#032C25] tabular-nums">
                            {formatPKR(it.unitPrice * it.quantity, language)}
                          </span>
                        </div>
                      ))}
                      <div className="pt-2 border-t border-[#032C25]/10 flex justify-between text-sm font-bold text-[#032C25]">
                        <span>{t('total')}</span>
                        <span className="tabular-nums">{formatPKR(trackedResult.total, language)}</span>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-sm text-[#4E635E]">
                  {trackingSearched
                    ? language === 'ur'
                      ? 'اس نمبر کا کوئی آرڈر نہیں ملا۔'
                      : 'No order found matching that order number.'
                    : language === 'ur'
                    ? 'لائیو اسٹیٹس دیکھنے کے لیے اپنا آرڈر نمبر درج کریں۔'
                    : 'Enter your order number (e.g. MIK-2026-XXXX) to check live status.'}
                </p>
              )}
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="space-y-5">
              <h2 className="font-display font-bold text-xl text-[#032C25]">{t('tabSettings')}</h2>
              <div className="p-4 rounded-2xl bg-[#F5F7F3] flex items-center justify-between">
                <div>
                  <div className="font-semibold text-sm text-[#032C25]">
                    {language === 'ur' ? 'نیوز لیٹر اپڈیٹس' : 'Newsletter Updates'}
                  </div>
                  <div className="text-xs text-[#4E635E]">{t('footerNewsletterDesc')}</div>
                </div>
                <input
                  type="checkbox"
                  checked={user.newsletterSubscribed}
                  onChange={(e) => {
                    void updateUser({ newsletterSubscribed: e.target.checked });
                  }}
                  className="w-5 h-5 accent-[#032C25]"
                />
              </div>

              {user.isLoggedIn && (
                <button
                  type="button"
                  onClick={async () => {
                    await signOutUser();
                    setActiveTab('auth');
                    showToast(language === 'ur' ? 'سائن آؤٹ ہو گیا' : 'Signed out.');
                  }}
                  className="px-5 py-2.5 rounded-xl border border-[#032C25]/20 text-xs font-semibold text-[#032C25] hover:bg-[#F5F7F3]"
                >
                  {t('signOut')}
                </button>
              )}
            </div>
          )}

          {activeTab === 'auth' && (
            <div className="max-w-md space-y-5">
              {user.isLoggedIn ? (
                <div className="p-5 rounded-2xl bg-[#F5F7F3] border border-[#032C25]/10 space-y-3">
                  <div className="text-sm font-bold text-[#032C25]">
                    {language === 'ur' ? 'آپ سائن ان ہیں:' : 'Signed in as'} {user.email}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveTab('profile')}
                      className="px-4 py-2 rounded-xl bg-[#032C25] text-[#C7FF45] text-xs font-bold"
                    >
                      {t('tabProfile')}
                    </button>
                    {user.role === 'admin' && (
                      <Link
                        to="/admin"
                        className="px-4 py-2 rounded-xl bg-[#C7FF45] text-[#032C25] text-xs font-bold"
                      >
                        Admin Dashboard
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={() => void signOutUser()}
                      className="px-4 py-2 rounded-xl border border-[#032C25]/20 text-xs font-semibold text-[#032C25]"
                    >
                      {t('signOut')}
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex gap-2 p-1 bg-[#F5F7F3] rounded-xl">
                    {[
                      { id: 'login' as const, label: t('signIn') },
                      { id: 'signup' as const, label: t('signUp') },
                      { id: 'forgot' as const, label: t('forgotPassword') },
                    ].map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          setAuthMode(m.id);
                          setAuthFeedback(null);
                        }}
                        className={`flex-1 py-2 rounded-lg text-xs font-semibold transition-colors ${
                          authMode === m.id ? 'bg-[#032C25] text-[#C7FF45]' : 'text-[#4E635E]'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>

                  {authFeedback && (
                    <div
                      className={`p-3.5 rounded-xl text-xs flex items-start gap-2 border ${
                        authFeedback.type === 'error'
                          ? 'bg-red-50 border-red-200 text-red-800'
                          : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      }`}
                    >
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{authFeedback.text}</span>
                    </div>
                  )}

                  <form onSubmit={handleAuthSubmit} className="space-y-4">
                    {authMode === 'signup' && (
                      <div>
                        <label className="block text-xs font-semibold text-[#032C25] mb-1.5">{t('fullName')}</label>
                        <input
                          type="text"
                          required
                          value={authName}
                          onChange={(e) => setAuthName(e.target.value)}
                          className="w-full h-11 px-3.5 rounded-xl bg-[#F5F7F3] border border-[#032C25]/15 text-sm"
                        />
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-semibold text-[#032C25] mb-1.5">{t('emailAddress')}</label>
                      <input
                        type="email"
                        required
                        value={authEmail}
                        onChange={(e) => setAuthEmail(e.target.value)}
                        placeholder="you@example.pk"
                        className="w-full h-11 px-3.5 rounded-xl bg-[#F5F7F3] border border-[#032C25]/15 text-sm"
                      />
                    </div>

                    {authMode !== 'forgot' && (
                      <div>
                        <label className="block text-xs font-semibold text-[#032C25] mb-1.5">
                          {language === 'ur' ? 'پاس ورڈ' : 'Password'}
                        </label>
                        <input
                          type="password"
                          required
                          minLength={6}
                          value={authPassword}
                          onChange={(e) => setAuthPassword(e.target.value)}
                          placeholder="••••••••"
                          className="w-full h-11 px-3.5 rounded-xl bg-[#F5F7F3] border border-[#032C25]/15 text-sm"
                        />
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={authBusy}
                      className="w-full h-11 rounded-xl bg-[#C7FF45] text-[#032C25] font-display font-bold text-sm hover:bg-[#D8FF79] inline-flex items-center justify-center gap-2 disabled:opacity-60"
                    >
                      {authBusy && <Loader2 className="w-4 h-4 animate-spin" />}
                      <span>
                        {authMode === 'login' ? t('signIn') : authMode === 'signup' ? t('signUp') : t('forgotPassword')}
                      </span>
                    </button>
                  </form>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
