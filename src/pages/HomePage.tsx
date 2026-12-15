import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Award,
  Lock,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Truck,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  HERO_PRODUCT_IMAGE,
  PROMO_BEAUTY_IMAGE,
  PROMO_ELECTRONICS_IMAGE,
  PROMO_FASHION_IMAGE,
  PROMO_HOME_IMAGE,
} from '../data/categories';
import { ProductSection } from '../types/store';
import { ProductCard } from '../components/ProductCard';
import { ProductVisual } from '../components/ProductVisual';

export const HomePage: React.FC = () => {
  const { language, t, categories, products } = useStore();
  const [activeTab, setActiveTab] = useState<ProductSection>('bestseller');

  const heroProduct =
    products.find((p) => p.slug === 'khyber-anc-studio-headphones') || products[0];
  const featuredProductsRaw = products.filter((p) => p.sections.includes('featured'));
  const featuredProducts = (featuredProductsRaw.length > 0 ? featuredProductsRaw : products).slice(0, 4);
  const tabbedProducts = products.filter((p) => p.sections.includes(activeTab)).slice(0, 4);
  const specialOfferProducts = products.filter((p) => p.sections.includes('special_offer')).slice(0, 4);

  const sectionTabs: { id: ProductSection; label: string }[] = [
    { id: 'bestseller', label: t('sectionBestSellers') },
    { id: 'new_arrival', label: t('sectionNewArrivals') },
    { id: 'trending', label: t('sectionTrending') },
    { id: 'recommended', label: t('sectionRecommended') },
    { id: 'special_offer', label: t('sectionSpecialOffers') },
  ];

  const trustItems = [
    { icon: Award, title: t('trustQualityTitle'), desc: t('trustQualityDesc') },
    { icon: RefreshCw, title: t('trustReturnsTitle'), desc: t('trustReturnsDesc') },
    { icon: Truck, title: t('trustDeliveryTitle'), desc: t('trustDeliveryDesc') },
    { icon: Lock, title: t('trustSecureTitle'), desc: t('trustSecureDesc') },
  ];

  return (
    <div className="bg-[#F5F7F3] text-[#032C25]">
      {/* 1. CINEMATIC HERO SECTION */}
      <section className="relative bg-[#032C25] text-white overflow-hidden">
        {/* Soft studio radial gradient atmosphere */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 75% 45%, rgba(199, 255, 69, 0.14) 0%, rgba(6, 68, 56, 0.55) 38%, rgba(3, 44, 37, 1) 75%)',
          }}
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
          {/* Left Copy Column — renders immediately with zero delay */}
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-wide text-[#D8FF79]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{t('heroEyebrow')}</span>
            </div>

            <h1 className="font-display font-extrabold text-[clamp(2.35rem,4.4vw,3.9rem)] leading-[1.08] tracking-tight text-balance">
              {t('heroTitleLine1')}{' '}
              <span className="text-[#C7FF45]">{t('heroTitleHighlight')}</span>{' '}
              <br className="hidden sm:block" />
              {t('heroTitleLine2')}{' '}
              <span className="text-[#C7FF45]">{t('heroTitleHighlight2')}</span>
            </h1>

            <p className="text-base sm:text-lg text-white/80 max-w-xl leading-relaxed">
              {t('heroSubtitle')}
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <Link
                to="/shop"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#C7FF45] text-[#032C25] font-display font-bold text-sm hover:bg-[#D8FF79] transition-colors whitespace-nowrap"
              >
                <span>{t('heroShopNow')}</span>
                <ArrowRight className="w-4 h-4 rtl:rotate-180" />
              </Link>

              <Link
                to="/collections"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl border border-white/25 text-white font-display font-semibold text-sm hover:border-[#C7FF45] hover:text-[#C7FF45] transition-colors whitespace-nowrap"
              >
                <span>{t('heroExploreCollections')}</span>
              </Link>
            </div>

          </div>

          {/* Right Product Showcase Column */}
          <div className="lg:col-span-6 flex items-center justify-center">
            <Link
              to={heroProduct ? `/product/${heroProduct.slug}` : '/shop'}
              className="group relative w-full max-w-[440px] aspect-square flex items-center justify-center"
            >
              {/* Glowing circular ring */}
              <div className="absolute inset-4 rounded-full bg-gradient-to-tr from-[#064438] via-[#0E6B58]/50 to-[#C7FF45]/25 blur-2xl opacity-80 group-hover:opacity-100 transition-opacity" />
              <div className="relative w-[88%] h-[88%] rounded-full border border-[#C7FF45]/25 bg-[#064438]/50 p-3 shadow-2xl overflow-hidden">
                <motion.div
                  animate={{ y: [0, -8, 0] }}
                  transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
                  className="w-full h-full rounded-full overflow-hidden"
                >
                  <img
                    src={heroProduct?.image || HERO_PRODUCT_IMAGE}
                    alt={t('heroFeaturedTag')}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover rounded-full group-hover:scale-105 transition-transform duration-500"
                  />
                </motion.div>
              </div>
              <div className="absolute -bottom-2 bg-[#032C25]/90 border border-white/15 px-4 py-2 rounded-xl text-xs font-medium text-white/90 shadow-lg">
                {t('heroFeaturedTag')}
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* 2. TRUST & BENEFITS STRIP */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 -mt-6 relative z-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {trustItems.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="bg-white rounded-2xl p-5 border border-[#032C25]/10 shadow-sm hover:-translate-y-0.5 hover:shadow-md transition-all duration-200 flex items-start gap-3.5"
              >
                <div className="w-10 h-10 rounded-xl bg-[#032C25] text-[#C7FF45] flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-sm text-[#032C25]">{item.title}</h3>
                  <p className="text-xs text-[#4E635E] mt-1 leading-relaxed">{item.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. SHOP BY CATEGORY (12 Categories) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#032C25] text-balance">
              {t('categoriesHeading')}
            </h2>
            <p className="text-sm text-[#4E635E] mt-1.5">{t('categoriesSubheading')}</p>
          </div>
          <Link
            to="/categories"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#032C25] hover:text-[#064438] whitespace-nowrap"
          >
            <span>{t('viewAllProducts')}</span>
            <ArrowRight className="w-4 h-4 rtl:rotate-180" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
          {categories.map((cat) => (
            <Link
              key={cat.slug}
              to={`/shop?category=${cat.slug}`}
              className="group bg-white rounded-2xl border border-[#032C25]/10 overflow-hidden hover:-translate-y-0.5 hover:shadow-lg hover:shadow-[#032C25]/5 transition-all duration-200 flex flex-col"
            >
              <div className="aspect-[4/3] w-full bg-[#F5F7F3] overflow-hidden">
                <ProductVisual
                  image={cat.image}
                  svgKind={cat.svgKind}
                  accentHex="#064438"
                  alt={language === 'ur' ? cat.nameUr : cat.name}
                />
              </div>
              <div className="p-4 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="font-display font-bold text-sm sm:text-base text-[#032C25] truncate">
                    {language === 'ur' ? cat.nameUr : cat.name}
                  </h3>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#064438] group-hover:text-[#032C25] mt-1">
                    <span>{t('shopNowLink')}</span>
                    <ArrowRight className="w-3 h-3 rtl:rotate-180 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 4. FEATURED PRODUCTS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-16">
        <div className="flex items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#032C25]">
              {t('sectionFeatured')}
            </h2>
          </div>
          <Link
            to="/shop?section=featured"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#032C25] hover:text-[#064438] whitespace-nowrap"
          >
            <span>{t('viewAllProducts')}</span>
            <ArrowRight className="w-4 h-4 rtl:rotate-180" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {featuredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* 5. ELECTRONICS PROMOTIONAL BANNER */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.12 }}
        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
        className="max-w-7xl mx-auto px-4 sm:px-6 pb-16"
      >
        <div className="rounded-3xl bg-[#032C25] text-white overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch border border-[#064438]">
          <div className="lg:col-span-6 p-8 sm:p-12 flex flex-col justify-center space-y-4">
            <div className="text-xs font-semibold text-[#C7FF45] tracking-wide">
              {t('promoElectronicsEyebrow')}
            </div>
            <h2 className="font-display font-bold text-2xl sm:text-3xl lg:text-4xl text-balance leading-tight">
              {t('promoElectronicsTitle')}
            </h2>
            <p className="text-sm sm:text-base text-white/75 leading-relaxed max-w-lg">
              {t('promoElectronicsDesc')}
            </p>
            <div className="pt-2">
              <Link
                to="/shop?category=electronics"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#C7FF45] text-[#032C25] font-display font-bold text-sm hover:bg-[#D8FF79] transition-colors"
              >
                <span>{t('heroShopNow')}</span>
                <ArrowRight className="w-4 h-4 rtl:rotate-180" />
              </Link>
            </div>
          </div>
          <div className="lg:col-span-6 min-h-[260px] lg:min-h-[340px]">
            <img
              src={PROMO_ELECTRONICS_IMAGE}
              alt={t('promoElectronicsTitle')}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </motion.section>

      {/* 6. CURATED COLLECTIONS TABS (Best Sellers, New Arrivals, Trending, Recommended, Special Offers) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-16">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-8">
          <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#032C25]">
            {t('navCollections')}
          </h2>

          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-white rounded-xl border border-[#032C25]/10">
            {sectionTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'bg-[#032C25] text-[#C7FF45]'
                    : 'text-[#4E635E] hover:text-[#032C25]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {tabbedProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>

        <div className="mt-6 text-end">
          <Link
            to={`/shop?section=${activeTab}`}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#032C25] hover:text-[#064438]"
          >
            <span>{t('viewAllProducts')}</span>
            <ArrowRight className="w-4 h-4 rtl:rotate-180" />
          </Link>
        </div>
      </section>

      {/* 7. DUAL PROMOTIONAL BANNERS (Fashion Collection + New Arrivals) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-16 grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Fashion Collection Banner */}
        <div className="group relative rounded-3xl overflow-hidden min-h-[320px] flex items-end bg-[#032C25]">
          <img
            src={PROMO_FASHION_IMAGE}
            alt={t('promoFashionTitle')}
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#032C25]/95 via-[#032C25]/55 to-transparent" />
          <div className="relative p-7 sm:p-8 text-white space-y-2.5 max-w-md">
            <div className="text-xs font-semibold text-[#C7FF45]">{t('promoFashionEyebrow')}</div>
            <h3 className="font-display font-bold text-2xl">{t('promoFashionTitle')}</h3>
            <p className="text-xs sm:text-sm text-white/80">{t('promoFashionDesc')}</p>
            <div className="pt-2">
              <Link
                to="/shop?category=fashion-clothing"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#C7FF45] text-[#032C25] font-bold text-xs hover:bg-[#D8FF79] transition-colors"
              >
                <span>{t('heroShopNow')}</span>
                <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
              </Link>
            </div>
          </div>
        </div>

        {/* New Arrivals Banner */}
        <div className="group relative rounded-3xl overflow-hidden min-h-[320px] flex items-end bg-[#032C25]">
          <img
            src={PROMO_HOME_IMAGE}
            alt={t('promoNewArrivalsTitle')}
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#032C25]/95 via-[#032C25]/55 to-transparent" />
          <div className="relative p-7 sm:p-8 text-white space-y-2.5 max-w-md">
            <div className="text-xs font-semibold text-[#C7FF45]">{t('promoNewArrivalsEyebrow')}</div>
            <h3 className="font-display font-bold text-2xl">{t('promoNewArrivalsTitle')}</h3>
            <p className="text-xs sm:text-sm text-white/80">{t('promoNewArrivalsDesc')}</p>
            <div className="pt-2">
              <Link
                to="/shop?section=new_arrival"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#C7FF45] text-[#032C25] font-bold text-xs hover:bg-[#D8FF79] transition-colors"
              >
                <span>{t('navNewArrivals')}</span>
                <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 8. SEASONAL OFFERS BANNER + SPECIAL OFFERS GRID */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-20 space-y-8">
        <div className="rounded-3xl bg-[#064438] text-white overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-5 min-h-[240px]">
            <img
              src={PROMO_BEAUTY_IMAGE}
              alt={t('promoSeasonalTitle')}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="lg:col-span-7 p-8 sm:p-10 flex flex-col justify-center space-y-3">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C7FF45]">
              <ShieldCheck className="w-4 h-4" />
              <span>{t('promoSeasonalEyebrow')}</span>
            </div>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-balance">
              {t('promoSeasonalTitle')}
            </h2>
            <p className="text-sm text-white/80 max-w-xl">{t('promoSeasonalDesc')}</p>
            <div className="pt-2">
              <Link
                to="/shop?section=special_offer"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#C7FF45] text-[#032C25] font-display font-bold text-sm hover:bg-[#D8FF79] transition-colors"
              >
                <span>{t('sectionSpecialOffers')}</span>
                <ArrowRight className="w-4 h-4 rtl:rotate-180" />
              </Link>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {specialOfferProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>
    </div>
  );
};
