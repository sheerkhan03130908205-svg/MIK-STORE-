import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { Check, Eye, Heart, ShoppingBag, Star, Zap } from 'lucide-react';
import { Product } from '../types/store';
import { formatPKR } from '../data/products';
import { useStore } from '../context/StoreContext';
import { ProductVisual } from './ProductVisual';

interface ProductCardProps {
  product: Product;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const {
    language,
    t,
    categories,
    addToCart,
    startDirectBuy,
    toggleWishlist,
    isWishlisted,
    setQuickViewProduct,
  } = useStore();

  const navigate = useNavigate();
  const [justAdded, setJustAdded] = useState(false);

  const wishlisted = isWishlisted(product.id);
  const category = categories.find((c) => c.slug === product.categorySlug);

  const title = language === 'ur' ? product.nameUr : product.name;
  const catName = category ? (language === 'ur' ? category.nameUr : category.name) : product.categorySlug;

  const handleAddToCart = () => {
    if (!product.inStock) return;
    addToCart(product.id, 1);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1200);
  };

  const handleBuyNow = () => {
    if (!product.inStock) return;
    startDirectBuy(product.id, 1);
    navigate('/checkout?mode=direct');
  };

  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
      className="group bg-white rounded-2xl border border-[#032C25]/10 overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-[#032C25]/8"
    >
      {/* Image Canvas */}
      <div className="relative aspect-[4/3] w-full bg-[#F5F7F3] overflow-hidden">
        <Link to={`/product/${product.slug}`} className="block w-full h-full">
          <ProductVisual
            image={product.image}
            svgKind={product.svgKind}
            accentHex={product.accentHex}
            alt={title}
          />
        </Link>

        {/* Subtle Single Text Tag (Max 1 tag — discount or new/stock) */}
        {(product.discountPercent || product.isNew || !product.inStock) && (
          <span
            className={`absolute top-3 start-3 px-2.5 py-1 rounded-md text-[11px] font-bold tracking-wide ${
              !product.inStock
                ? 'bg-[#032C25]/85 text-white'
                : product.discountPercent
                ? 'bg-[#C7FF45] text-[#032C25]'
                : 'bg-[#032C25] text-white'
            }`}
          >
            {!product.inStock
              ? t('outOfStock')
              : product.discountPercent
              ? `-${product.discountPercent}% ${t('off')}`
              : t('sectionNewArrivals')}
          </span>
        )}

        {/* Wishlist & Quick View Buttons */}
        <div className="absolute top-3 end-3 flex flex-col gap-2">
          <motion.button
            type="button"
            whileTap={{ scale: 0.9 }}
            onClick={() => toggleWishlist(product.id)}
            aria-label={t('wishlistTitle')}
            className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors border ${
              wishlisted
                ? 'bg-[#032C25] text-[#C7FF45] border-[#032C25]'
                : 'bg-white/95 text-[#032C25] border-[#032C25]/10 hover:bg-[#032C25] hover:text-white'
            }`}
          >
            <motion.span
              animate={{ scale: wishlisted ? [1, 1.28, 1] : 1 }}
              transition={{ duration: 0.28 }}
              className="flex items-center justify-center"
            >
              <Heart className="w-4 h-4" fill={wishlisted ? 'currentColor' : 'none'} />
            </motion.span>
          </motion.button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.9 }}
            onClick={() => setQuickViewProduct(product)}
            aria-label={t('quickView')}
            className="w-10 h-10 rounded-full bg-white/95 text-[#032C25] border border-[#032C25]/10 flex items-center justify-center hover:bg-[#032C25] hover:text-white transition-colors"
          >
            <Eye className="w-4 h-4" />
          </motion.button>
        </div>
      </div>

      {/* Card Body */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3.5">
        <div>
          {/* Clean unboxed metadata */}
          <div className="flex items-center gap-1.5 text-xs text-[#4E635E] mb-1.5 truncate">
            <span className="truncate">{catName}</span>
            <span aria-hidden="true">·</span>
            <span className="font-medium text-[#032C25]/80 truncate">{product.brand}</span>
          </div>

          <Link
            to={`/product/${product.slug}`}
            className="block font-display text-base font-semibold text-[#032C25] leading-snug line-clamp-2 hover:text-[#064438] transition-colors"
          >
            {title}
          </Link>

          <div className="flex items-center justify-between gap-2 mt-2">
            {/* Rating */}
            <div className="flex items-center gap-1 text-xs text-[#4E635E] tabular-nums">
              <Star className="w-3.5 h-3.5 text-[#064438] fill-[#C7FF45]" />
              <span className="font-semibold text-[#032C25]">{product.rating.toFixed(1)}</span>
              <span aria-hidden="true">·</span>
              <span>({product.reviewCount})</span>
            </div>

            {/* Price */}
            <div className="text-end">
              <span className="font-display text-base font-bold text-[#032C25] tabular-nums">
                {formatPKR(product.price, language)}
              </span>
              {product.previousPrice && (
                <span className="text-[11px] text-[#4E635E] line-through tabular-nums ms-1.5">
                  {formatPKR(product.previousPrice, language)}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Two Buying Options: Add to Cart + Direct BUY NOW */}
        <div className="pt-3 border-t border-[#032C25]/10 grid grid-cols-2 gap-2">
          <motion.button
            type="button"
            whileTap={product.inStock ? { scale: 0.97 } : undefined}
            disabled={!product.inStock}
            onClick={handleAddToCart}
            className={`h-10 px-2.5 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
              !product.inStock
                ? 'bg-[#032C25]/10 text-[#4E635E] cursor-not-allowed'
                : justAdded
                ? 'bg-[#064438] text-[#C7FF45]'
                : 'bg-[#032C25] text-white hover:bg-[#064438]'
            }`}
          >
            {justAdded ? <Check className="w-3.5 h-3.5 shrink-0" /> : <ShoppingBag className="w-3.5 h-3.5 shrink-0" />}
            <span className="truncate">
              {!product.inStock ? t('outOfStock') : justAdded ? t('addedToCart') : t('addToCart')}
            </span>
          </motion.button>

          <motion.button
            type="button"
            whileTap={product.inStock ? { scale: 0.97 } : undefined}
            disabled={!product.inStock}
            onClick={handleBuyNow}
            className={`h-10 px-2.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
              product.inStock
                ? 'bg-[#C7FF45] text-[#032C25] hover:bg-[#D8FF79]'
                : 'bg-[#032C25]/10 text-[#4E635E] cursor-not-allowed'
            }`}
          >
            <Zap className="w-3.5 h-3.5 shrink-0" />
            <span className="uppercase tracking-wide truncate">{t('buyNow')}</span>
          </motion.button>
        </div>
      </div>
    </motion.article>
  );
};
