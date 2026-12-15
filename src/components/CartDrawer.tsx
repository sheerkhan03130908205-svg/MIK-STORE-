import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { MessageCircle, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatPKR } from '../data/products';
import { ProductVisual } from './ProductVisual';

export const CartDrawer: React.FC = () => {
  const {
    products,
    storeSettings,
    cart,
    cartDrawerOpen,
    setCartDrawerOpen,
    updateCartQuantity,
    removeFromCart,
    cartSubtotal,
    estimatedShipping,
    cartTotal,
    language,
    t,
  } = useStore();

  const navigate = useNavigate();

  return (
    <AnimatePresence>
      {cartDrawerOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-[#032C25]/60 backdrop-blur-sm flex justify-end"
          onClick={() => setCartDrawerOpen(false)}
        >
          <motion.aside
            initial={{ x: language === 'ur' ? '-100%' : '100%' }}
            animate={{ x: 0 }}
            exit={{ x: language === 'ur' ? '-100%' : '100%' }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white h-full flex flex-col shadow-2xl"
          >
            <div className="px-6 py-4 border-b border-[#032C25]/10 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="w-5 h-5 text-[#032C25]" />
                <h2 className="font-display font-bold text-lg text-[#032C25]">{t('cartTitle')}</h2>
              </div>
              <button
                type="button"
                onClick={() => setCartDrawerOpen(false)}
                aria-label="Close"
                className="w-10 h-10 rounded-xl flex items-center justify-center text-[#032C25] hover:bg-[#F5F7F3]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {cart.length === 0 ? (
                <div className="py-16 text-center space-y-4">
                  <div className="w-14 h-14 mx-auto rounded-2xl bg-[#F5F7F3] flex items-center justify-center text-[#064438]">
                    <ShoppingBag className="w-6 h-6" />
                  </div>
                  <h3 className="font-display font-semibold text-[#032C25]">{t('cartEmptyTitle')}</h3>
                  <p className="text-sm text-[#4E635E]">{t('cartEmptyDesc')}</p>
                  <button
                    type="button"
                    onClick={() => {
                      setCartDrawerOpen(false);
                      navigate('/shop');
                    }}
                    className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-[#032C25] text-white text-sm font-semibold hover:bg-[#064438]"
                  >
                    {t('continueShopping')}
                  </button>
                </div>
              ) : (
                cart.map((item) => {
                  const prod = products.find((p) => p.id === item.productId);
                  if (!prod) return null;
                  const title = language === 'ur' ? prod.nameUr : prod.name;
                  return (
                    <div
                      key={`${item.productId}-${item.selectedColor}-${item.selectedSize}`}
                      className="flex gap-3.5 pb-4 border-b border-[#032C25]/10"
                    >
                      <div className="w-20 h-16 rounded-xl overflow-hidden bg-[#F5F7F3] shrink-0">
                        <ProductVisual
                          image={prod.image}
                          svgKind={prod.svgKind}
                          accentHex={prod.accentHex}
                          alt={title}
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <Link
                          to={`/product/${prod.slug}`}
                          onClick={() => setCartDrawerOpen(false)}
                          className="font-display font-semibold text-sm text-[#032C25] line-clamp-1 hover:underline"
                        >
                          {title}
                        </Link>
                        {(item.selectedColor || item.selectedSize) && (
                          <div className="text-xs text-[#4E635E] mt-0.5">
                            {[item.selectedColor, item.selectedSize].filter(Boolean).join(' · ')}
                          </div>
                        )}
                        <div className="text-sm font-bold text-[#032C25] mt-1 tabular-nums">
                          {formatPKR(prod.price * item.quantity, language)}
                        </div>
                        <div className="flex items-center justify-between mt-2">
                          <div className="inline-flex items-center border border-[#032C25]/15 rounded-lg">
                            <button
                              type="button"
                              onClick={() =>
                                updateCartQuantity(
                                  item.productId,
                                  item.quantity - 1,
                                  item.selectedColor,
                                  item.selectedSize
                                )
                              }
                              aria-label="Decrease"
                              className="w-8 h-8 flex items-center justify-center text-[#032C25] hover:bg-[#F5F7F3]"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="px-2.5 text-xs font-semibold tabular-nums">{item.quantity}</span>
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
                              className="w-8 h-8 flex items-center justify-center text-[#032C25] hover:bg-[#F5F7F3] disabled:opacity-40"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              removeFromCart(item.productId, item.selectedColor, item.selectedSize)
                            }
                            aria-label={t('remove')}
                            className="p-1.5 text-[#4E635E] hover:text-red-600 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {cart.length > 0 && (
              <div className="p-6 border-t border-[#032C25]/10 bg-[#F5F7F3] space-y-3">
                <div className="flex justify-between text-sm text-[#4E635E]">
                  <span>{t('subtotal')}</span>
                  <span className="font-semibold text-[#032C25] tabular-nums">
                    {formatPKR(cartSubtotal, language)}
                  </span>
                </div>
                <div className="flex justify-between text-sm text-[#4E635E]">
                  <span>{t('estimatedShipping')}</span>
                  <span className="font-semibold text-[#032C25] tabular-nums">
                    {estimatedShipping === 0 ? t('freeShipping') : formatPKR(estimatedShipping, language)}
                  </span>
                </div>
                <div className="flex justify-between text-base font-bold text-[#032C25] pt-2 border-t border-[#032C25]/10">
                  <span>{t('total')}</span>
                  <span className="tabular-nums">{formatPKR(cartTotal, language)}</span>
                </div>
                <div className="grid grid-cols-2 gap-2.5 pt-2">
                  <Link
                    to="/cart"
                    onClick={() => setCartDrawerOpen(false)}
                    className="py-3 px-4 rounded-xl border border-[#032C25] text-[#032C25] text-xs font-semibold text-center hover:bg-white transition-colors"
                  >
                    {t('cartTitle')}
                  </Link>
                  <Link
                    to="/checkout"
                    onClick={() => setCartDrawerOpen(false)}
                    className="py-3 px-4 rounded-xl bg-[#C7FF45] text-[#032C25] text-xs font-bold text-center hover:bg-[#D8FF79] transition-colors"
                  >
                    {t('proceedToCheckout')}
                  </Link>
                </div>
                <a
                  href={`https://wa.me/${
                    (storeSettings.whatsappNumber || '923185333007').replace(/\D/g, '') || '923185333007'
                  }?text=${encodeURIComponent(
                    `Hello ${storeSettings.storeName}, I want to order:\n${cart
                      .map((item) => {
                        const prod = products.find((p) => p.id === item.productId);
                        return prod ? `• ${prod.name} × ${item.quantity}` : '';
                      })
                      .filter(Boolean)
                      .join('\n')}\nTotal: PKR ${cartTotal.toLocaleString('en-PK')}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2.5 px-4 rounded-xl bg-[#25D366] text-[#032C25] text-xs font-bold flex items-center justify-center gap-2 hover:bg-[#2EE070] transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>{language === 'ur' ? 'واٹس ایپ پر آرڈر کریں' : 'Order via WhatsApp'}</span>
                </a>
              </div>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
