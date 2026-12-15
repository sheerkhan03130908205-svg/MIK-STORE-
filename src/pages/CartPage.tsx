import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, MessageCircle, Minus, Plus, ShoppingBag, Tag, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatPKR } from '../data/products';
import { ProductVisual } from '../components/ProductVisual';

export const CartPage: React.FC = () => {
  const {
    products,
    storeSettings,
    cart,
    updateCartQuantity,
    removeFromCart,
    cartSubtotal,
    estimatedShipping,
    couponCode,
    couponDiscount,
    applyCoupon,
    removeCoupon,
    cartTotal,
    language,
    t,
  } = useStore();

  const [couponInput, setCouponInput] = useState('');
  const [couponFeedback, setCouponFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    const res = applyCoupon(couponInput);
    setCouponFeedback(res);
    if (res.ok) setCouponInput('');
  };

  const waDigits = (storeSettings.whatsappNumber || '923185333007').replace(/\D/g, '') || '923185333007';
  const waSummaryLines = cart
    .map((item) => {
      const prod = products.find((p) => p.id === item.productId);
      if (!prod) return null;
      const variant = [item.selectedColor, item.selectedSize].filter(Boolean).join(' / ');
      return `• ${prod.name}${variant ? ` (${variant})` : ''} × ${item.quantity} = PKR ${(prod.price * item.quantity).toLocaleString('en-PK')}`;
    })
    .filter(Boolean)
    .join('\n');
  const waOrderHref = `https://wa.me/${waDigits}?text=${encodeURIComponent(
    `Hello ${storeSettings.storeName}, I would like to place an order:\n${waSummaryLines}\nTotal: PKR ${cartTotal.toLocaleString('en-PK')}`
  )}`;

  return (
    <div className="bg-[#F5F7F3] min-h-screen pb-20">
      <div className="bg-[#032C25] text-white py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <h1 className="font-display font-bold text-3xl">{t('cartTitle')}</h1>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        {cart.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 border border-[#032C25]/10 text-center max-w-xl mx-auto space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-[#F5F7F3] text-[#064438] flex items-center justify-center mx-auto">
              <ShoppingBag className="w-7 h-7" />
            </div>
            <h2 className="font-display font-bold text-xl text-[#032C25]">{t('cartEmptyTitle')}</h2>
            <p className="text-sm text-[#4E635E]">{t('cartEmptyDesc')}</p>
            <Link
              to="/shop"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#C7FF45] text-[#032C25] font-display font-bold text-sm hover:bg-[#D8FF79]"
            >
              <span>{t('continueShopping')}</span>
              <ArrowRight className="w-4 h-4 rtl:rotate-180" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Items Column */}
            <div className="lg:col-span-8 bg-white rounded-3xl border border-[#032C25]/10 divide-y divide-[#032C25]/10 overflow-hidden">
              {cart.map((item) => {
                const prod = products.find((p) => p.id === item.productId);
                if (!prod) return null;
                const title = language === 'ur' ? prod.nameUr : prod.name;

                return (
                  <div
                    key={`${item.productId}-${item.selectedColor}-${item.selectedSize}`}
                    className="p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center gap-5"
                  >
                    <Link
                      to={`/product/${prod.slug}`}
                      className="w-28 h-22 rounded-2xl bg-[#F5F7F3] overflow-hidden shrink-0"
                    >
                      <ProductVisual
                        image={prod.image}
                        svgKind={prod.svgKind}
                        accentHex={prod.accentHex}
                        alt={title}
                      />
                    </Link>

                    <div className="flex-1 min-w-0">
                      <div className="text-xs text-[#4E635E]">{prod.brand}</div>
                      <Link
                        to={`/product/${prod.slug}`}
                        className="font-display font-bold text-base text-[#032C25] hover:underline"
                      >
                        {title}
                      </Link>
                      {(item.selectedColor || item.selectedSize) && (
                        <div className="text-xs text-[#4E635E] mt-1">
                          {[item.selectedColor, item.selectedSize].filter(Boolean).join(' · ')}
                        </div>
                      )}
                      <div className="text-sm font-semibold text-[#064438] mt-1 tabular-nums">
                        {formatPKR(prod.price, language)}
                      </div>
                    </div>

                    <div className="flex items-center gap-4 self-end sm:self-center">
                      <div className="inline-flex items-center border border-[#032C25]/15 rounded-xl bg-[#F5F7F3]">
                        <button
                          type="button"
                          onClick={() =>
                            updateCartQuantity(item.productId, item.quantity - 1, item.selectedColor, item.selectedSize)
                          }
                          aria-label="Decrease"
                          className="w-9 h-9 flex items-center justify-center text-[#032C25]"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-8 text-center text-xs font-bold tabular-nums">{item.quantity}</span>
                        <button
                          type="button"
                          disabled={item.quantity >= prod.stockCount}
                          onClick={() =>
                            updateCartQuantity(
                              item.productId,
                              Math.min(prod.stockCount, item.quantity + 1),
                              item.selectedColor,
                              item.selectedSize
                            )
                          }
                          aria-label="Increase"
                          className="w-9 h-9 flex items-center justify-center text-[#032C25] disabled:opacity-40"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="w-28 text-end font-display font-bold text-sm text-[#032C25] tabular-nums">
                        {formatPKR(prod.price * item.quantity, language)}
                      </div>

                      <button
                        type="button"
                        onClick={() => removeFromCart(item.productId, item.selectedColor, item.selectedSize)}
                        aria-label={t('remove')}
                        className="p-2 text-[#4E635E] hover:text-red-600 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Summary Column */}
            <aside className="lg:col-span-4 bg-white rounded-3xl p-6 border border-[#032C25]/10 space-y-5 sticky top-20">
              <h2 className="font-display font-bold text-lg text-[#032C25]">
                {language === 'ur' ? 'آرڈر کا خلاصہ' : 'Order Summary'}
              </h2>

              {/* Promo Code */}
              <form onSubmit={handleApplyCoupon} className="space-y-2">
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="w-3.5 h-3.5 text-[#4E635E] absolute top-1/2 -translate-y-1/2 start-3" />
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      placeholder={t('couponPlaceholder')}
                      className="w-full h-10 ps-9 pe-3 rounded-xl bg-[#F5F7F3] border border-[#032C25]/10 text-xs text-[#032C25] focus:outline-none focus:border-[#032C25]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-4 h-10 rounded-xl bg-[#032C25] text-white text-xs font-semibold hover:bg-[#064438]"
                  >
                    {t('applyCoupon')}
                  </button>
                </div>

                {couponCode && (
                  <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#C7FF45]/25 text-xs font-semibold text-[#032C25]">
                    <span>{couponCode}</span>
                    <button type="button" onClick={removeCoupon} aria-label="Remove coupon">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {couponFeedback && (
                  <p className={`text-xs ${couponFeedback.ok ? 'text-[#064438]' : 'text-amber-700'}`}>
                    {couponFeedback.message}
                  </p>
                )}
              </form>

              <div className="space-y-2.5 text-sm pt-3 border-t border-[#032C25]/10">
                <div className="flex justify-between text-[#4E635E]">
                  <span>{t('subtotal')}</span>
                  <span className="font-semibold text-[#032C25] tabular-nums">{formatPKR(cartSubtotal, language)}</span>
                </div>
                <div className="flex justify-between text-[#4E635E]">
                  <span>{t('estimatedShipping')}</span>
                  <span className="font-semibold text-[#032C25] tabular-nums">
                    {estimatedShipping === 0 ? t('freeShipping') : formatPKR(estimatedShipping, language)}
                  </span>
                </div>
                {couponDiscount > 0 && (
                  <div className="flex justify-between text-[#064438]">
                    <span>{t('discountLabel')}</span>
                    <span className="font-semibold tabular-nums">-{formatPKR(couponDiscount, language)}</span>
                  </div>
                )}
                <div className="flex justify-between text-base font-bold text-[#032C25] pt-3 border-t border-[#032C25]/10">
                  <span>{t('total')}</span>
                  <span className="tabular-nums">{formatPKR(cartTotal, language)}</span>
                </div>
              </div>

              <div className="space-y-2.5 pt-2">
                <Link
                  to="/checkout"
                  className="w-full py-3.5 px-5 rounded-xl bg-[#C7FF45] text-[#032C25] font-display font-bold text-sm flex items-center justify-center gap-2 hover:bg-[#D8FF79] transition-colors"
                >
                  <span>{t('proceedToCheckout')}</span>
                  <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                </Link>
                <a
                  href={waOrderHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-3 px-5 rounded-xl bg-[#25D366] text-[#032C25] font-display font-bold text-xs flex items-center justify-center gap-2 hover:bg-[#2EE070] transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>{language === 'ur' ? 'واٹس ایپ پر آرڈر کریں' : 'Order via WhatsApp'}</span>
                </a>
                <Link
                  to="/shop"
                  className="w-full py-3 px-5 rounded-xl border border-[#032C25]/15 text-[#032C25] font-semibold text-xs flex items-center justify-center hover:bg-[#F5F7F3] transition-colors"
                >
                  {t('continueShopping')}
                </Link>
              </div>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
};
