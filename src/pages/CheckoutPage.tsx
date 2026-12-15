import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  AlertCircle,
  Banknote,
  CheckCircle2,
  CreditCard,
  Loader2,
  MessageCircle,
  Minus,
  Plus,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatPKR } from '../data/products';
import { DemoOrder } from '../types/store';
import { ProductVisual } from '../components/ProductVisual';

const PAKISTAN_PROVINCES = [
  'Punjab',
  'Sindh',
  'Khyber Pakhtunkhwa',
  'Balochistan',
  'Islamabad Capital Territory',
  'Gilgit-Baltistan',
  'Azad Jammu & Kashmir',
];

export const CheckoutPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const {
    products,
    storeSettings,
    cart,
    directBuyItem,
    updateDirectBuyQuantity,
    cartSubtotal,
    couponCode,
    couponDiscount,
    user,
    placeOrder,
    language,
    t,
  } = useStore();

  const isDirectMode = searchParams.get('mode') === 'direct' && Boolean(directBuyItem);
  const activeItems = isDirectMode && directBuyItem ? [directBuyItem] : cart;

  const activeSubtotal =
    isDirectMode && directBuyItem
      ? (() => {
          const prod = products.find((p) => p.id === directBuyItem.productId);
          return prod ? prod.price * directBuyItem.quantity : 0;
        })()
      : cartSubtotal;

  const activeShipping =
    activeSubtotal === 0
      ? 0
      : activeSubtotal >= storeSettings.freeShippingThreshold
      ? 0
      : storeSettings.flatShippingFee;
  const activeDiscount = isDirectMode ? 0 : couponDiscount;
  const activeTotal = Math.max(0, activeSubtotal + activeShipping - activeDiscount);

  const [confirmedOrder, setConfirmedOrder] = useState<DemoOrder | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'card'>(
    storeSettings.codEnabled ? 'cod' : 'card'
  );
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [form, setForm] = useState({
    fullName: user.fullName || '',
    phone: user.phone || '',
    email: user.email || '',
    province: user.province || 'Punjab',
    city: user.city || 'Lahore',
    address: user.address || '',
    postalCode: user.postalCode || '',
  });

  useEffect(() => {
    if (paymentMethod === 'cod' && !storeSettings.codEnabled && storeSettings.cardGatewayEnabled) {
      setPaymentMethod('card');
    } else if (paymentMethod === 'card' && !storeSettings.cardGatewayEnabled && storeSettings.codEnabled) {
      setPaymentMethod('cod');
    }
  }, [storeSettings.codEnabled, storeSettings.cardGatewayEnabled, paymentMethod]);

  useEffect(() => {
    if (user.isLoggedIn) {
      setForm((prev) => ({
        fullName: prev.fullName || user.fullName || '',
        phone: prev.phone || user.phone || '',
        email: prev.email || user.email || '',
        province: prev.province || user.province || 'Punjab',
        city: prev.city || user.city || 'Lahore',
        address: prev.address || user.address || '',
        postalCode: prev.postalCode || user.postalCode || '',
      }));
    }
  }, [user]);

  const waDigits = (storeSettings.whatsappNumber || '923185333007').replace(/\D/g, '') || '923185333007';

  const handleConfirmOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const items = activeItems
      .map((item) => {
        const prod = products.find((p) => p.id === item.productId);
        if (!prod) return null;
        return {
          productId: prod.id,
          name: prod.name,
          nameUr: prod.nameUr,
          price: prod.price,
          quantity: item.quantity,
          selectedColor: item.selectedColor,
          selectedSize: item.selectedSize,
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));

    if (items.length === 0) return;

    setSubmitting(true);
    try {
      const order = await placeOrder(
        {
          customer: form,
          paymentMethod,
          items,
          couponCode: isDirectMode ? undefined : couponCode,
        },
        isDirectMode
      );
      setConfirmedOrder(order);
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : language === 'ur'
          ? 'آرڈر محفوظ کرنے میں مسئلہ پیش آیا۔'
          : 'Unable to save order. Please check your details and try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedOrder) {
    return (
      <div className="bg-[#F5F7F3] min-h-screen py-14 px-4 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="max-w-2xl mx-auto bg-white rounded-3xl p-8 sm:p-10 border border-[#032C25]/10 shadow-sm space-y-6"
        >
          <div className="w-14 h-14 rounded-2xl bg-[#032C25] text-[#C7FF45] flex items-center justify-center">
            <CheckCircle2 className="w-8 h-8" />
          </div>

          <div>
            <div className="text-xs font-semibold text-[#064438]">
              {language === 'ur'
                ? 'آرڈر کامیابی سے ڈیٹا بیس میں محفوظ ہو گیا'
                : 'Order Saved to MIK STORE Database'}
            </div>
            <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#032C25] mt-1">
              {language === 'ur' ? 'آرڈر کی تصدیق ہو گئی' : 'Order Confirmed'}
            </h1>
            <p className="text-sm text-[#4E635E] mt-1">
              {language === 'ur'
                ? 'MIK STORE پر آرڈر دینے کا شکریہ۔ آپ ذیل میں دیا گیا آرڈر نمبر ٹریک کر سکتے ہیں۔'
                : 'Thank you for your order with MIK STORE. Save your order number below for tracking.'}
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[#F5F7F3] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="text-xs text-[#4E635E]">
              {language === 'ur' ? 'آرڈر نمبر' : 'Order Number'}
            </span>
            <span className="font-mono font-bold text-base text-[#032C25]">{confirmedOrder.orderNumber}</span>
          </div>

          <div className="space-y-2.5 text-sm border-t border-[#032C25]/10 pt-4">
            <div className="flex justify-between gap-4">
              <span className="text-[#4E635E]">{t('fullName')}</span>
              <span className="font-semibold text-[#032C25] text-end">{confirmedOrder.customer.fullName}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#4E635E]">{t('phoneNumber')}</span>
              <span className="font-semibold text-[#032C25] tabular-nums">{confirmedOrder.customer.phone}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#4E635E]">{t('city')}</span>
              <span className="font-semibold text-[#032C25] text-end">
                {confirmedOrder.customer.city}, {confirmedOrder.customer.province}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#4E635E]">{t('stepPayment')}</span>
              <span className="font-semibold text-[#032C25]">
                {confirmedOrder.paymentMethod === 'cod' ? t('paymentCod') : t('paymentCard')}
              </span>
            </div>
            <div className="flex justify-between gap-4 pt-2 border-t border-[#032C25]/10">
              <span className="text-[#032C25] font-bold">{t('total')}</span>
              <span className="font-bold text-[#032C25] tabular-nums">
                {formatPKR(confirmedOrder.total, language)}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              to={`/account?tab=tracking&order=${encodeURIComponent(confirmedOrder.orderNumber)}`}
              className="px-6 py-3 rounded-xl bg-[#C7FF45] text-[#032C25] font-display font-bold text-sm hover:bg-[#D8FF79] transition-colors"
            >
              {t('trackOrder')}
            </Link>
            <a
              href={`https://wa.me/${waDigits}?text=${encodeURIComponent(
                `Hello ${storeSettings.storeName}, I just placed Order ${confirmedOrder.orderNumber} (${confirmedOrder.customer.fullName}, ${confirmedOrder.customer.city}) for PKR ${confirmedOrder.total.toLocaleString('en-PK')}.`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-6 py-3 rounded-xl bg-[#25D366] text-[#032C25] font-display font-bold text-sm inline-flex items-center gap-2 hover:bg-[#2EE070] transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>{language === 'ur' ? 'واٹس ایپ پر شیئر کریں' : 'Confirm via WhatsApp'}</span>
            </a>
            <Link
              to="/shop"
              className="px-6 py-3 rounded-xl border border-[#032C25]/20 text-[#032C25] font-semibold text-sm hover:bg-[#F5F7F3] transition-colors"
            >
              {t('continueShopping')}
            </Link>
          </div>
        </motion.div>
      </div>
    );
  }

  if (activeItems.length === 0) {
    return (
      <div className="bg-[#F5F7F3] min-h-screen py-16 px-4 text-center">
        <div className="max-w-md mx-auto bg-white rounded-3xl p-10 border border-[#032C25]/10 space-y-4">
          <h1 className="font-display font-bold text-xl text-[#032C25]">{t('cartEmptyTitle')}</h1>
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#032C25] text-white text-sm font-semibold hover:bg-[#064438] transition-colors"
          >
            <span>{t('continueShopping')}</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#F5F7F3] min-h-screen pb-20">
      <div className="bg-[#032C25] text-white py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-2">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display font-bold text-3xl">{t('checkoutTitle')}</h1>
            {isDirectMode && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#C7FF45] text-[#032C25] text-xs font-bold">
                <Zap className="w-3.5 h-3.5" />
                <span>{t('directCheckoutBadge')}</span>
              </span>
            )}
          </div>
        </div>
      </div>

      <form onSubmit={handleConfirmOrder} className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Customer Delivery Info + Two Payment Choices */}
          <div className="lg:col-span-7 space-y-6">
            <section className="bg-white rounded-3xl p-6 sm:p-8 border border-[#032C25]/10 space-y-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display font-bold text-xl text-[#032C25]">{t('stepShipping')}</h2>
                <span className="text-xs text-[#4E635E]">
                  {language === 'ur' ? 'آسان آرڈر فارم' : 'Quick Order Form'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#032C25] mb-1.5">
                    {t('fullName')} <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    placeholder={language === 'ur' ? 'اپنا پورا نام لکھیں' : 'e.g. Muhammad Usman'}
                    className="w-full h-11 px-3.5 rounded-xl bg-[#F5F7F3] border border-[#032C25]/15 text-sm text-[#032C25] focus:outline-none focus:border-[#032C25]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#032C25] mb-1.5">
                    {t('phoneNumber')} <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="03XX-XXXXXXX"
                    className="w-full h-11 px-3.5 rounded-xl bg-[#F5F7F3] border border-[#032C25]/15 text-sm text-[#032C25] focus:outline-none focus:border-[#032C25]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#032C25] mb-1.5">
                    {t('city')} <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    placeholder={language === 'ur' ? 'مثلاً لاہور، کراچی، اسلام آباد' : 'e.g. Lahore, Karachi, Islamabad'}
                    className="w-full h-11 px-3.5 rounded-xl bg-[#F5F7F3] border border-[#032C25]/15 text-sm text-[#032C25] focus:outline-none focus:border-[#032C25]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#032C25] mb-1.5">{t('province')}</label>
                  <select
                    value={form.province}
                    onChange={(e) => setForm({ ...form, province: e.target.value })}
                    className="w-full h-11 px-3.5 rounded-xl bg-[#F5F7F3] border border-[#032C25]/15 text-sm text-[#032C25] focus:outline-none focus:border-[#032C25]"
                  >
                    {PAKISTAN_PROVINCES.map((prov) => (
                      <option key={prov} value={prov}>
                        {prov}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#032C25] mb-1.5">
                  {t('completeAddress')} <span className="text-red-600">*</span>
                </label>
                <textarea
                  required
                  rows={2}
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  placeholder={
                    language === 'ur'
                      ? 'گھر نمبر، گلی، محلہ / سیکٹر اور قریبی مشہور جگہ'
                      : 'House #, Street, Sector / Block & nearby landmark'
                  }
                  className="w-full p-3.5 rounded-xl bg-[#F5F7F3] border border-[#032C25]/15 text-sm text-[#032C25] focus:outline-none focus:border-[#032C25]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#4E635E] mb-1.5">{t('emailAddress')}</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="you@example.pk"
                    className="w-full h-10 px-3.5 rounded-xl bg-[#F5F7F3] border border-[#032C25]/10 text-xs text-[#032C25]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#4E635E] mb-1.5">{t('postalCode')}</label>
                  <input
                    type="text"
                    value={form.postalCode}
                    onChange={(e) => setForm({ ...form, postalCode: e.target.value })}
                    placeholder="54660"
                    className="w-full h-10 px-3.5 rounded-xl bg-[#F5F7F3] border border-[#032C25]/10 text-xs text-[#032C25]"
                  />
                </div>
              </div>
            </section>

            {/* Two Equally Prominent Payment Methods */}
            <section className="bg-white rounded-3xl p-6 sm:p-8 border border-[#032C25]/10 space-y-5">
              <div>
                <h2 className="font-display font-bold text-xl text-[#032C25]">{t('stepPayment')}</h2>
                <p className="text-xs text-[#4E635E] mt-1">
                  {language === 'ur'
                    ? 'ادائیگی کے ان دو آسان طریقوں میں سے ایک منتخب کریں:'
                    : 'Choose either Cash on Delivery or Online Card Payment below:'}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {storeSettings.codEnabled && (
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('cod')}
                    className={`text-start p-5 rounded-2xl border-2 transition-all flex flex-col justify-between gap-3 ${
                      paymentMethod === 'cod'
                        ? 'border-[#032C25] bg-[#032C25] text-white shadow-lg'
                        : 'border-[#032C25]/15 bg-[#F5F7F3] text-[#032C25] hover:border-[#032C25]/45'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <div
                        className={`w-11 h-11 rounded-xl flex items-center justify-center ${
                          paymentMethod === 'cod' ? 'bg-[#C7FF45] text-[#032C25]' : 'bg-white text-[#032C25]'
                        }`}
                      >
                        <Banknote className="w-5 h-5" />
                      </div>
                      <span
                        className={`text-[11px] font-bold px-2.5 py-1 rounded-md ${
                          paymentMethod === 'cod' ? 'bg-[#C7FF45] text-[#032C25]' : 'bg-white text-[#064438]'
                        }`}
                      >
                        {language === 'ur' ? 'آپشن A' : 'Option A'}
                      </span>
                    </div>

                    <div>
                      <div className="font-display font-bold text-base">{t('paymentCod')}</div>
                      <p
                        className={`text-xs mt-1.5 leading-relaxed ${
                          paymentMethod === 'cod' ? 'text-white/80' : 'text-[#4E635E]'
                        }`}
                      >
                        {t('paymentCodDesc')}
                      </p>
                    </div>
                  </button>
                )}

                {storeSettings.cardGatewayEnabled && (
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('card')}
                    className={`text-start p-5 rounded-2xl border-2 transition-all flex flex-col justify-between gap-3 ${
                      paymentMethod === 'card'
                        ? 'border-[#032C25] bg-[#032C25] text-white shadow-lg'
                        : 'border-[#032C25]/15 bg-[#F5F7F3] text-[#032C25] hover:border-[#032C25]/45'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <div
                        className={`w-11 h-11 rounded-xl flex items-center justify-center ${
                          paymentMethod === 'card' ? 'bg-[#C7FF45] text-[#032C25]' : 'bg-white text-[#032C25]'
                        }`}
                      >
                        <CreditCard className="w-5 h-5" />
                      </div>
                      <span
                        className={`text-[11px] font-bold px-2.5 py-1 rounded-md ${
                          paymentMethod === 'card' ? 'bg-[#C7FF45] text-[#032C25]' : 'bg-white text-[#064438]'
                        }`}
                      >
                        {language === 'ur' ? 'آپشن B' : 'Option B'}
                      </span>
                    </div>

                    <div>
                      <div className="font-display font-bold text-base">{t('paymentCard')}</div>
                      <p
                        className={`text-xs mt-1.5 leading-relaxed ${
                          paymentMethod === 'card' ? 'text-white/80' : 'text-[#4E635E]'
                        }`}
                      >
                        {t('paymentCardDesc')}
                      </p>
                    </div>
                  </button>
                )}
              </div>

              {paymentMethod === 'card' && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                  className="p-5 rounded-2xl bg-[#F5F7F3] border border-[#032C25]/15 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-bold text-[#032C25]">
                      <ShieldCheck className="w-4 h-4 text-[#064438]" />
                      <span>
                        {language === 'ur'
                          ? 'پیمنٹ گیٹ وے انٹرفیس (کارڈ انٹری محفوظ رکھنے کے لیے غیر فعال)'
                          : 'Payment Gateway Ready Interface (No Raw Card Data Collected)'}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#032C25]">
                      <span className="px-2 py-0.5 rounded bg-white border border-[#032C25]/10">VISA</span>
                      <span className="px-2 py-0.5 rounded bg-white border border-[#032C25]/10">Mastercard</span>
                    </div>
                  </div>

                  <p className="text-xs text-[#4E635E] leading-relaxed">
                    {language === 'ur'
                      ? 'آرڈر محفوظ کرتے وقت ادائیگی کی حیثیت "gateway_pending" کے طور پر ریکارڈ کی جاتی ہے۔ حقیقی کارڈ نمبر یا CVV کبھی محفوظ نہیں کیا جاتا۔'
                      : 'Your order is saved securely with payment status marked as gateway_pending until connected to your live payment processor. Real card numbers or CVV codes are never collected.'}
                  </p>
                </motion.div>
              )}
            </section>
          </div>

          {/* Right Column: Order Summary & Confirm Order */}
          <aside className="lg:col-span-5 bg-white rounded-3xl p-6 sm:p-8 border border-[#032C25]/10 space-y-5 lg:sticky lg:top-20">
            <h2 className="font-display font-bold text-xl text-[#032C25]">{t('stepReview')}</h2>

            <div className="space-y-4 max-h-80 overflow-y-auto pe-1">
              {activeItems.map((item) => {
                const prod = products.find((p) => p.id === item.productId);
                if (!prod) return null;
                const title = language === 'ur' ? prod.nameUr : prod.name;
                return (
                  <div
                    key={`${item.productId}-${item.selectedColor}-${item.selectedSize}`}
                    className="flex items-center gap-3.5 pb-3.5 border-b border-[#032C25]/10"
                  >
                    <div className="w-16 h-14 rounded-xl overflow-hidden bg-[#F5F7F3] shrink-0">
                      <ProductVisual
                        image={prod.image}
                        svgKind={prod.svgKind}
                        accentHex={prod.accentHex}
                        alt={title}
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-display font-semibold text-xs sm:text-sm text-[#032C25] truncate">
                        {title}
                      </div>
                      {(item.selectedColor || item.selectedSize) && (
                        <div className="text-[11px] text-[#4E635E] truncate">
                          {[item.selectedColor, item.selectedSize].filter(Boolean).join(' · ')}
                        </div>
                      )}
                      {isDirectMode ? (
                        <div className="inline-flex items-center border border-[#032C25]/15 rounded-lg mt-1.5 bg-[#F5F7F3]">
                          <button
                            type="button"
                            onClick={() => updateDirectBuyQuantity(item.quantity - 1)}
                            aria-label="Decrease quantity"
                            className="w-7 h-7 flex items-center justify-center text-[#032C25]"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="px-2 text-xs font-bold tabular-nums">{item.quantity}</span>
                          <button
                            type="button"
                            disabled={item.quantity >= prod.stockCount}
                            onClick={() => updateDirectBuyQuantity(item.quantity + 1)}
                            aria-label="Increase quantity"
                            className="w-7 h-7 flex items-center justify-center text-[#032C25] disabled:opacity-40"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      ) : (
                        <div className="text-xs text-[#4E635E] mt-0.5 tabular-nums">× {item.quantity}</div>
                      )}
                    </div>
                    <div className="font-bold text-sm text-[#032C25] tabular-nums shrink-0">
                      {formatPKR(prod.price * item.quantity, language)}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between text-[#4E635E]">
                <span>{t('subtotal')}</span>
                <span className="tabular-nums font-semibold text-[#032C25]">
                  {formatPKR(activeSubtotal, language)}
                </span>
              </div>
              <div className="flex justify-between text-[#4E635E]">
                <span>{t('estimatedShipping')}</span>
                <span className="tabular-nums font-semibold text-[#032C25]">
                  {activeShipping === 0 ? t('freeShipping') : formatPKR(activeShipping, language)}
                </span>
              </div>
              {activeDiscount > 0 && (
                <div className="flex justify-between text-[#064438]">
                  <span>{t('discountLabel')}</span>
                  <span className="tabular-nums font-semibold">-{formatPKR(activeDiscount, language)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-bold text-[#032C25] pt-3 border-t border-[#032C25]/10">
                <span>{t('total')}</span>
                <span className="tabular-nums">{formatPKR(activeTotal, language)}</span>
              </div>
            </div>

            {submitError && (
              <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{submitError}</span>
              </div>
            )}

            <motion.button
              type="submit"
              disabled={submitting}
              whileTap={{ scale: 0.98 }}
              className="w-full py-4 px-6 rounded-xl bg-[#C7FF45] text-[#032C25] font-display font-bold text-sm flex items-center justify-center gap-2 hover:bg-[#D8FF79] transition-colors shadow-sm disabled:opacity-60"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <CheckCircle2 className="w-4 h-4" />
              )}
              <span>
                {submitting
                  ? language === 'ur'
                    ? 'آرڈر محفوظ ہو رہا ہے...'
                    : 'Saving Order...'
                  : language === 'ur'
                  ? 'آرڈر کی تصدیق کریں'
                  : 'Confirm Order'}
              </span>
            </motion.button>

            <a
              href={`https://wa.me/${waDigits}?text=${encodeURIComponent(
                `Hello ${storeSettings.storeName}, I want to order:\n${activeItems
                  .map((item) => {
                    const prod = products.find((p) => p.id === item.productId);
                    return prod ? `• ${prod.name} × ${item.quantity}` : '';
                  })
                  .filter(Boolean)
                  .join('\n')}\nCustomer: ${form.fullName || '-'} (${form.phone || '-'})\nAddress: ${form.address || '-'}, ${form.city || '-'}\nTotal: PKR ${activeTotal.toLocaleString('en-PK')}`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3 px-5 rounded-xl bg-[#25D366] text-[#032C25] font-display font-bold text-xs flex items-center justify-center gap-2 hover:bg-[#2EE070] transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>{language === 'ur' ? 'واٹس ایپ کے ذریعے آرڈر کریں' : 'Order via WhatsApp'}</span>
            </a>
          </aside>
        </div>
      </form>
    </div>
  );
};
