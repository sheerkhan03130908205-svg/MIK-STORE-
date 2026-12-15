import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Heart, ShoppingBag, Star, X, Zap } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatPKR } from '../data/products';
import { ProductVisual } from './ProductVisual';

export const QuickViewModal: React.FC = () => {
  const {
    quickViewProduct,
    setQuickViewProduct,
    language,
    t,
    addToCart,
    startDirectBuy,
    toggleWishlist,
    isWishlisted,
  } = useStore();
  const navigate = useNavigate();

  const [selectedColor, setSelectedColor] = useState<string | undefined>();
  const [selectedSize, setSelectedSize] = useState<string | undefined>();

  useEffect(() => {
    if (quickViewProduct) {
      setSelectedColor(quickViewProduct.colors?.[0]?.name);
      setSelectedSize(quickViewProduct.sizes?.[0]);
    }
  }, [quickViewProduct]);

  return (
    <AnimatePresence>
      {quickViewProduct && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-[#032C25]/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setQuickViewProduct(null)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-3xl w-full overflow-hidden shadow-2xl border border-[#032C25]/10 grid grid-cols-1 md:grid-cols-2 relative"
          >
            <button
              type="button"
              onClick={() => setQuickViewProduct(null)}
              aria-label="Close"
              className="absolute top-3 end-3 z-10 w-10 h-10 rounded-full bg-white/95 text-[#032C25] border border-[#032C25]/10 flex items-center justify-center hover:bg-[#032C25] hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="bg-[#F5F7F3] aspect-[4/3] md:aspect-auto md:min-h-[340px]">
              <ProductVisual
                image={quickViewProduct.image}
                svgKind={quickViewProduct.svgKind}
                accentHex={quickViewProduct.accentHex}
                alt={language === 'ur' ? quickViewProduct.nameUr : quickViewProduct.name}
              />
            </div>

            <div className="p-6 flex flex-col justify-between gap-4">
              <div>
                <div className="text-xs text-[#4E635E] mb-1">
                  {quickViewProduct.brand} · ★ {quickViewProduct.rating.toFixed(1)}
                </div>
                <h3 className="font-display text-xl font-bold text-[#032C25]">
                  {language === 'ur' ? quickViewProduct.nameUr : quickViewProduct.name}
                </h3>

                <div className="flex items-center gap-2 mt-2">
                  <span className="font-display text-xl font-bold text-[#032C25] tabular-nums">
                    {formatPKR(quickViewProduct.price, language)}
                  </span>
                  {quickViewProduct.previousPrice && (
                    <span className="text-sm text-[#4E635E] line-through tabular-nums">
                      {formatPKR(quickViewProduct.previousPrice, language)}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5 mt-2 text-xs text-[#4E635E]">
                  <Star className="w-3.5 h-3.5 text-[#064438] fill-[#C7FF45]" />
                  <span>{quickViewProduct.rating.toFixed(1)}</span>
                  <span>·</span>
                  <span>({quickViewProduct.reviewCount})</span>
                </div>

                <p className="mt-3 text-sm text-[#4E635E] leading-relaxed">
                  {language === 'ur' ? quickViewProduct.shortDescriptionUr : quickViewProduct.shortDescription}
                </p>

                {quickViewProduct.colors && quickViewProduct.colors.length > 0 && (
                  <div className="mt-4">
                    <div className="text-xs font-semibold text-[#032C25] mb-1.5">{t('pdpColors')}</div>
                    <div className="flex flex-wrap gap-2">
                      {quickViewProduct.colors.map((c) => (
                        <button
                          key={c.name}
                          type="button"
                          onClick={() => setSelectedColor(c.name)}
                          className={`px-2.5 py-1 rounded-lg text-xs border transition-colors flex items-center gap-1.5 ${
                            selectedColor === c.name
                              ? 'border-[#032C25] bg-[#F5F7F3] font-semibold text-[#032C25]'
                              : 'border-[#032C25]/15 text-[#4E635E]'
                          }`}
                        >
                          <span className="w-3 h-3 rounded-full border border-black/15" style={{ background: c.hex }} />
                          <span>{language === 'ur' ? c.nameUr : c.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {quickViewProduct.sizes && quickViewProduct.sizes.length > 0 && (
                  <div className="mt-3">
                    <div className="text-xs font-semibold text-[#032C25] mb-1.5">{t('pdpSizes')}</div>
                    <div className="flex flex-wrap gap-2">
                      {quickViewProduct.sizes.map((sz) => (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => setSelectedSize(sz)}
                          className={`px-2.5 py-1 rounded-lg text-xs border transition-colors ${
                            selectedSize === sz
                              ? 'border-[#032C25] bg-[#032C25] text-white font-semibold'
                              : 'border-[#032C25]/15 text-[#032C25]'
                          }`}
                        >
                          {sz}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-2 pt-3 border-t border-[#032C25]/10">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={!quickViewProduct.inStock}
                    onClick={() => {
                      addToCart(quickViewProduct.id, 1, selectedColor, selectedSize);
                      setQuickViewProduct(null);
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-3 rounded-xl bg-[#032C25] text-white font-semibold text-xs hover:bg-[#064438] transition-colors disabled:opacity-50 whitespace-nowrap"
                  >
                    <ShoppingBag className="w-4 h-4 shrink-0" />
                    <span>{quickViewProduct.inStock ? t('addToCart') : t('outOfStock')}</span>
                  </button>

                  <button
                    type="button"
                    disabled={!quickViewProduct.inStock}
                    onClick={() => {
                      startDirectBuy(quickViewProduct.id, 1, selectedColor, selectedSize);
                      setQuickViewProduct(null);
                      navigate('/checkout?mode=direct');
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-3 rounded-xl bg-[#C7FF45] text-[#032C25] font-bold text-xs hover:bg-[#D8FF79] transition-colors disabled:opacity-50 whitespace-nowrap"
                  >
                    <Zap className="w-4 h-4 shrink-0" />
                    <span className="uppercase">{t('buyNow')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleWishlist(quickViewProduct.id)}
                    aria-label={t('wishlistTitle')}
                    className={`w-11 h-11 rounded-xl border flex items-center justify-center transition-colors shrink-0 ${
                      isWishlisted(quickViewProduct.id)
                        ? 'bg-[#032C25] text-[#C7FF45] border-[#032C25]'
                        : 'border-[#032C25]/15 text-[#032C25] hover:bg-[#F5F7F3]'
                    }`}
                  >
                    <Heart className="w-4 h-4" fill={isWishlisted(quickViewProduct.id) ? 'currentColor' : 'none'} />
                  </button>
                </div>

                <Link
                  to={`/product/${quickViewProduct.slug}`}
                  onClick={() => setQuickViewProduct(null)}
                  className="text-center text-xs font-semibold text-[#064438] hover:text-[#032C25] underline underline-offset-4 py-1"
                >
                  {language === 'ur' ? 'مکمل تفصیلات دیکھیں' : 'View Full Product Details'}
                </Link>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
