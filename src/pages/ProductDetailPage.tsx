import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Heart,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Star,
  Zap,
  ZoomIn,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatPKR } from '../data/products';
import { ProductVisual } from '../components/ProductVisual';
import { ProductCard } from '../components/ProductCard';

export const ProductDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { language, t, products, categories, storeSettings, addToCart, startDirectBuy, toggleWishlist, isWishlisted } =
    useStore();

  const product = products.find((p) => p.slug === slug);
  const category = product ? categories.find((c) => c.slug === product.categorySlug) : undefined;

  const extraGallery = (product?.galleryUrls ?? []).filter((u) => u && u !== product?.image);
  const [angle, setAngle] = useState<'studio' | 'front' | 'detail'>('studio');
  const [selectedGalleryUrl, setSelectedGalleryUrl] = useState<string | null>(null);
  const [zoomed, setZoomed] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 50 });
  const [selectedColor, setSelectedColor] = useState<string | undefined>(product?.colors?.[0]?.name);
  const [selectedSize, setSelectedSize] = useState<string | undefined>(product?.sizes?.[0]);
  const [quantity, setQuantity] = useState<number>(1);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setAngle('studio');
    setSelectedGalleryUrl(null);
    setZoomed(false);
    setSelectedColor(product?.colors?.[0]?.name);
    setSelectedSize(product?.sizes?.[0]);
    setQuantity(1);
  }, [product?.id]);

  if (!product) {
    return (
      <div className="bg-[#F5F7F3] min-h-screen py-20 px-4 text-center">
        <div className="max-w-md mx-auto bg-white rounded-3xl p-10 border border-[#032C25]/10 space-y-4">
          <h1 className="font-display font-bold text-xl text-[#032C25]">
            {language === 'ur' ? 'پروڈکٹ نہیں ملا' : 'Product Not Found'}
          </h1>
          <p className="text-sm text-[#4E635E]">
            {language === 'ur'
              ? 'مطلوبہ مصنوعات کیٹلاگ میں دستیاب نہیں ہے۔'
              : 'The requested item could not be found in our catalog.'}
          </p>
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#032C25] text-[#C7FF45] text-sm font-bold"
          >
            {t('pdpBackToShop')}
          </Link>
        </div>
      </div>
    );
  }

  const title = language === 'ur' ? product.nameUr : product.name;
  const description =
    (language === 'ur' ? product.descriptionUr : product.description) ||
    (language === 'ur' ? product.shortDescriptionUr : product.shortDescription);
  const catName = category ? (language === 'ur' ? category.nameUr : category.name) : product.categorySlug;

  const related = products
    .filter((p) => p.id !== product.id && (p.categorySlug === product.categorySlug || p.sections.includes('recommended')))
    .slice(0, 4);

  const wishlisted = isWishlisted(product.id);
  const maxQty = Math.max(1, product.stockCount);
  const waDigits = (storeSettings.whatsappNumber || '923185333007').replace(/\D/g, '') || '923185333007';
  const waVariant = [selectedColor, selectedSize].filter(Boolean).join(' / ');
  const waOrderHref = `https://wa.me/${waDigits}?text=${encodeURIComponent(
    `Hello ${storeSettings.storeName}, I want to order:\n• ${product.name}${waVariant ? ` (${waVariant})` : ''} × ${quantity}\nPrice: PKR ${(product.price * quantity).toLocaleString('en-PK')}`
  )}`;

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setZoomOrigin({ x, y });
  };

  return (
    <div className="bg-[#F5F7F3] min-h-screen pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-[#4E635E] mb-6">
          <Link to="/shop" className="inline-flex items-center gap-1.5 font-semibold text-[#032C25] hover:underline">
            <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" />
            <span>{t('pdpBackToShop')}</span>
          </Link>
          <span>/</span>
          <Link to={`/shop?category=${product.categorySlug}`} className="hover:text-[#032C25]">
            {catName}
          </Link>
          <span>/</span>
          <span className="truncate text-[#032C25] font-medium">{title}</span>
        </div>

        {/* Main PDP Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* Gallery Column */}
          <div className="lg:col-span-7 space-y-4">
            <div
              onMouseEnter={() => setZoomed(true)}
              onMouseLeave={() => setZoomed(false)}
              onMouseMove={handleMouseMove}
              onClick={() => setZoomed((z) => !z)}
              className="relative aspect-[4/3] w-full bg-white rounded-3xl border border-[#032C25]/10 overflow-hidden cursor-zoom-in"
            >
              <div
                className="w-full h-full transition-transform duration-200 ease-out"
                style={{
                  transform: zoomed ? 'scale(1.65)' : 'scale(1)',
                  transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
                }}
              >
                <ProductVisual
                  image={selectedGalleryUrl ?? product.image}
                  svgKind={product.svgKind}
                  accentHex={product.accentHex}
                  angle={selectedGalleryUrl ? 'studio' : angle}
                  alt={title}
                />
              </div>

              <div className="absolute bottom-3 end-3 px-3 py-1.5 rounded-xl bg-white/90 border border-[#032C25]/10 text-[11px] font-medium text-[#032C25] inline-flex items-center gap-1.5 pointer-events-none">
                <ZoomIn className="w-3.5 h-3.5" />
                <span>{t('pdpZoomHint')}</span>
              </div>
            </div>

            {/* Thumbnails */}
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
              {(['studio', 'front', 'detail'] as const).map((ang) => (
                <button
                  key={ang}
                  type="button"
                  onClick={() => {
                    setSelectedGalleryUrl(null);
                    setAngle(ang);
                  }}
                  className={`aspect-[4/3] rounded-2xl overflow-hidden border-2 transition-all bg-white ${
                    !selectedGalleryUrl && angle === ang
                      ? 'border-[#032C25] shadow-md'
                      : 'border-transparent opacity-75 hover:opacity-100'
                  }`}
                >
                  <ProductVisual
                    image={product.image}
                    svgKind={product.svgKind}
                    accentHex={product.accentHex}
                    angle={ang}
                    alt={`${title} ${ang}`}
                  />
                </button>
              ))}
              {extraGallery.map((url, idx) => (
                <button
                  key={url}
                  type="button"
                  onClick={() => setSelectedGalleryUrl(url)}
                  className={`aspect-[4/3] rounded-2xl overflow-hidden border-2 transition-all bg-white ${
                    selectedGalleryUrl === url
                      ? 'border-[#032C25] shadow-md'
                      : 'border-transparent opacity-75 hover:opacity-100'
                  }`}
                >
                  <img
                    src={url}
                    alt={`${title} ${idx + 2}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          </div>

          {/* Contiguous Purchase Module */}
          <div className="lg:col-span-5 bg-white rounded-3xl p-6 sm:p-8 border border-[#032C25]/10 space-y-5 lg:sticky lg:top-20">
            <div>
              <div className="flex items-center gap-2 text-xs text-[#4E635E]">
                <span>{catName}</span>
                <span>·</span>
                <span className="font-semibold text-[#032C25]">{product.brand}</span>
                <span>·</span>
                <span className={product.inStock ? 'text-[#064438] font-semibold' : 'text-red-600 font-semibold'}>
                  {product.inStock ? `${t('inStock')} (${product.stockCount})` : t('outOfStock')}
                </span>
              </div>

              <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#032C25] mt-2 leading-tight">
                {title}
              </h1>

              <div className="flex items-center gap-2 mt-3 text-xs text-[#4E635E]">
                <div className="flex items-center gap-1">
                  <Star className="w-4 h-4 fill-[#C7FF45] text-[#064438]" />
                  <span className="font-bold text-[#032C25] tabular-nums">{product.rating.toFixed(1)}</span>
                </div>
                <span>·</span>
                <span className="tabular-nums">{product.reviewCount} {t('pdpReviews')}</span>
              </div>
            </div>

            {/* Pricing */}
            <div className="py-4 border-y border-[#032C25]/10 flex items-baseline gap-3 flex-wrap">
              <span className="font-display font-extrabold text-3xl text-[#032C25] tabular-nums">
                {formatPKR(product.price, language)}
              </span>
              {product.previousPrice && (
                <span className="text-base text-[#4E635E] line-through tabular-nums">
                  {formatPKR(product.previousPrice, language)}
                </span>
              )}
              {product.discountPercent && (
                <span className="px-2.5 py-0.5 rounded-md bg-[#C7FF45] text-[#032C25] text-xs font-bold">
                  -{product.discountPercent}% {t('off')}
                </span>
              )}
            </div>

            <p className="text-sm text-[#4E635E] leading-relaxed">{description}</p>

            {/* Color Variants */}
            {product.colors && product.colors.length > 0 && (
              <div>
                <div className="text-xs font-semibold text-[#032C25] mb-2">
                  {t('pdpColors')}: <span className="text-[#4E635E]">{selectedColor}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {product.colors.map((c) => (
                    <button
                      key={c.name}
                      type="button"
                      onClick={() => setSelectedColor(c.name)}
                      className={`px-3 py-2 rounded-xl text-xs border transition-colors flex items-center gap-2 ${
                        selectedColor === c.name
                          ? 'border-[#032C25] bg-[#F5F7F3] font-semibold text-[#032C25]'
                          : 'border-[#032C25]/15 text-[#4E635E] hover:border-[#032C25]/40'
                      }`}
                    >
                      <span className="w-3.5 h-3.5 rounded-full border border-black/15" style={{ background: c.hex }} />
                      <span>{language === 'ur' ? c.nameUr : c.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Sizes */}
            {product.sizes && product.sizes.length > 0 && (
              <div>
                <div className="text-xs font-semibold text-[#032C25] mb-2">{t('pdpSizes')}</div>
                <div className="flex flex-wrap gap-2">
                  {product.sizes.map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setSelectedSize(sz)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                        selectedSize === sz
                          ? 'bg-[#032C25] text-[#C7FF45] border-[#032C25]'
                          : 'bg-white text-[#032C25] border-[#032C25]/15 hover:border-[#032C25]'
                      }`}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quantity & Actions */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center gap-3">
                <div className="inline-flex items-center border border-[#032C25]/15 rounded-xl bg-[#F5F7F3]">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="w-11 h-11 flex items-center justify-center text-[#032C25]"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-10 text-center text-sm font-bold tabular-nums">{quantity}</span>
                  <button
                    type="button"
                    disabled={quantity >= maxQty}
                    onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                    aria-label="Increase quantity"
                    className="w-11 h-11 flex items-center justify-center text-[#032C25] disabled:opacity-40"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={!product.inStock}
                  onClick={() => addToCart(product.id, quantity, selectedColor, selectedSize)}
                  className="flex-1 h-11 px-5 rounded-xl bg-[#C7FF45] text-[#032C25] font-display font-bold text-sm inline-flex items-center justify-center gap-2 hover:bg-[#D8FF79] transition-colors disabled:opacity-50"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>{product.inStock ? t('addToCart') : t('outOfStock')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => toggleWishlist(product.id)}
                  aria-label={t('wishlistTitle')}
                  className={`w-11 h-11 rounded-xl border flex items-center justify-center transition-colors ${
                    wishlisted
                      ? 'bg-[#032C25] text-[#C7FF45] border-[#032C25]'
                      : 'border-[#032C25]/15 text-[#032C25] hover:bg-[#F5F7F3]'
                  }`}
                >
                  <Heart className="w-4 h-4" fill={wishlisted ? 'currentColor' : 'none'} />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={!product.inStock}
                  onClick={() => {
                    startDirectBuy(product.id, quantity, selectedColor, selectedSize);
                    navigate('/checkout?mode=direct');
                  }}
                  className="w-full h-11 rounded-xl bg-[#032C25] text-white font-display font-bold text-sm inline-flex items-center justify-center gap-2 hover:bg-[#064438] transition-colors disabled:opacity-50"
                >
                  <Zap className="w-4 h-4 text-[#C7FF45]" />
                  <span className="uppercase">{t('buyNow')}</span>
                </button>

                <a
                  href={waOrderHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full h-11 rounded-xl bg-[#25D366] text-[#032C25] font-display font-bold text-xs inline-flex items-center justify-center gap-2 hover:bg-[#2EE070] transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>{language === 'ur' ? 'واٹس ایپ آرڈر' : 'Order via WhatsApp'}</span>
                </a>
              </div>
            </div>

            <div className="pt-3 border-t border-[#032C25]/10 text-[11px] text-[#4E635E] flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5 text-[#064438]" />
              <span>{t('trustDeliveryDesc')}</span>
            </div>
          </div>
        </div>

        {/* Specifications & Reviews */}
        {(product.specs.length > 0 || product.reviews.length > 0) && (
          <div className="mt-12 grid grid-cols-1 lg:grid-cols-12 gap-8">
            {product.specs.length > 0 && (
              <div
                className={`${
                  product.reviews.length > 0 ? 'lg:col-span-5' : 'lg:col-span-12'
                } bg-white rounded-3xl p-6 sm:p-7 border border-[#032C25]/10`}
              >
                <h2 className="font-display font-bold text-lg text-[#032C25] mb-4">{t('pdpSpecs')}</h2>
                <dl
                  className={
                    product.reviews.length > 0
                      ? 'divide-y divide-[#032C25]/10'
                      : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 divide-y divide-[#032C25]/10 sm:divide-y-0 sm:gap-y-4'
                  }
                >
                  {product.specs.map((spec) => (
                    <div
                      key={spec.label}
                      className="py-3 flex items-center justify-between gap-4 text-sm sm:border-b sm:border-[#032C25]/10"
                    >
                      <dt className="text-[#4E635E]">{language === 'ur' ? spec.labelUr : spec.label}</dt>
                      <dd className="font-semibold text-[#032C25] text-end tabular-nums">
                        {language === 'ur' ? spec.valueUr : spec.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}

            {product.reviews.length > 0 && (
              <div
                className={`${
                  product.specs.length > 0 ? 'lg:col-span-7' : 'lg:col-span-12'
                } bg-white rounded-3xl p-6 sm:p-7 border border-[#032C25]/10`}
              >
                <h2 className="font-display font-bold text-lg text-[#032C25] mb-4">{t('pdpReviews')}</h2>
                <div className="space-y-4">
                  {product.reviews.map((rev) => (
                    <div key={rev.id} className="p-4 rounded-2xl bg-[#F5F7F3] space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <div className="font-semibold text-[#032C25]">
                          {rev.author} · <span className="text-[#4E635E] font-normal">{rev.city}</span>
                        </div>
                        <div className="flex items-center gap-1 text-[#064438] font-bold tabular-nums">
                          <Star className="w-3.5 h-3.5 fill-[#C7FF45]" />
                          <span>{rev.rating}</span>
                          <span className="text-[#4E635E] font-normal ms-1">· {rev.date}</span>
                        </div>
                      </div>
                      <p className="text-sm text-[#032C25]/90 leading-relaxed">
                        {language === 'ur' ? rev.commentUr : rev.comment}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Related Products */}
        <section className="mt-16">
          <h2 className="font-display font-bold text-2xl text-[#032C25] mb-6">{t('pdpRelated')}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
