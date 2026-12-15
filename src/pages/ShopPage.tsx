import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { RotateCcw, Search, SlidersHorizontal, Star, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatPKR } from '../data/products';
import { ProductSection } from '../types/store';
import { ProductCard } from '../components/ProductCard';

type SortOption = 'popular' | 'newest' | 'price_asc' | 'price_desc';

export const ShopPage: React.FC = () => {
  const { language, t, products, categories } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialCat = searchParams.get('category') || 'all';
  const initialQuery = searchParams.get('q') || '';
  const initialSection = (searchParams.get('section') as ProductSection | null) || null;

  const catalogMaxPrice = useMemo(() => {
    const highest = products.reduce((max, p) => Math.max(max, p.price), 0);
    return Math.max(250000, Math.ceil(highest / 5000) * 5000);
  }, [products]);

  const [selectedCategory, setSelectedCategory] = useState<string>(initialCat);
  const [selectedBrand, setSelectedBrand] = useState<string>('all');
  const [maxPrice, setMaxPrice] = useState<number>(catalogMaxPrice);
  const [minRating, setMinRating] = useState<number>(0);
  const [inStockOnly, setInStockOnly] = useState<boolean>(false);
  const [selectedSection, setSelectedSection] = useState<ProductSection | null>(initialSection);
  const [searchQuery, setSearchQuery] = useState<string>(initialQuery);
  const [sortBy, setSortBy] = useState<SortOption>('popular');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    setMaxPrice((prev) => (prev < catalogMaxPrice && prev === 250000 ? catalogMaxPrice : prev));
  }, [catalogMaxPrice]);

  useEffect(() => {
    setSelectedCategory(searchParams.get('category') || 'all');
    setSearchQuery(searchParams.get('q') || '');
    setSelectedSection((searchParams.get('section') as ProductSection | null) || null);
  }, [searchParams]);

  const brands = useMemo(() => {
    return Array.from(new Set(products.map((p) => p.brand))).sort();
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products
      .filter((p) => {
        if (selectedCategory !== 'all' && p.categorySlug !== selectedCategory) return false;
        if (selectedBrand !== 'all' && p.brand !== selectedBrand) return false;
        if (p.price > maxPrice) return false;
        if (p.rating < minRating) return false;
        if (inStockOnly && !p.inStock) return false;
        if (selectedSection && !p.sections.includes(selectedSection)) return false;
        if (q) {
          const cat = categories.find((c) => c.slug === p.categorySlug);
          const match =
            p.name.toLowerCase().includes(q) ||
            p.nameUr.includes(q) ||
            p.brand.toLowerCase().includes(q) ||
            p.shortDescription.toLowerCase().includes(q) ||
            (cat?.name.toLowerCase().includes(q) ?? false);
          if (!match) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'price_asc') return a.price - b.price;
        if (sortBy === 'price_desc') return b.price - a.price;
        if (sortBy === 'newest') return (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0) || b.popularityScore - a.popularityScore;
        return b.popularityScore - a.popularityScore;
      });
  }, [products, categories, selectedCategory, selectedBrand, maxPrice, minRating, inStockOnly, selectedSection, searchQuery, sortBy]);

  const clearAllFilters = () => {
    setSelectedCategory('all');
    setSelectedBrand('all');
    setMaxPrice(catalogMaxPrice);
    setMinRating(0);
    setInStockOnly(false);
    setSelectedSection(null);
    setSearchQuery('');
    setSortBy('popular');
    setSearchParams({});
  };

  const FiltersPanel = (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="font-display font-bold text-base text-[#032C25]">{t('filtersTitle')}</h2>
        <button
          type="button"
          onClick={clearAllFilters}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#064438] hover:text-[#032C25] hover:underline"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{t('clearAllFilters')}</span>
        </button>
      </div>

      {/* Category Filter */}
      <div>
        <label className="block text-xs font-semibold text-[#032C25] mb-2">{t('filterCategory')}</label>
        <div className="space-y-1 max-h-60 overflow-y-auto pe-1">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`w-full text-start px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
              selectedCategory === 'all'
                ? 'bg-[#032C25] text-[#C7FF45]'
                : 'text-[#4E635E] hover:bg-[#F5F7F3] hover:text-[#032C25]'
            }`}
          >
            {t('allCategories')}
          </button>
          {categories.map((cat) => (
            <button
              key={cat.slug}
              type="button"
              onClick={() => setSelectedCategory(cat.slug)}
              className={`w-full text-start px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                selectedCategory === cat.slug
                  ? 'bg-[#032C25] text-[#C7FF45]'
                  : 'text-[#4E635E] hover:bg-[#F5F7F3] hover:text-[#032C25]'
              }`}
            >
              {language === 'ur' ? cat.nameUr : cat.name}
            </button>
          ))}
        </div>
      </div>

      {/* Price Range */}
      <div className="pt-4 border-t border-[#032C25]/10">
        <div className="flex items-center justify-between mb-2">
          <label htmlFor="price-range" className="text-xs font-semibold text-[#032C25]">
            {t('filterPriceRange')}
          </label>
          <span className="text-xs font-bold text-[#064438] tabular-nums">
            {formatPKR(maxPrice, language)}
          </span>
        </div>
        <input
          id="price-range"
          type="range"
          min={3000}
          max={catalogMaxPrice}
          step={1000}
          value={maxPrice}
          onChange={(e) => setMaxPrice(Number(e.target.value))}
          className="w-full accent-[#032C25] cursor-pointer"
        />
      </div>

      {/* Brand Filter */}
      <div className="pt-4 border-t border-[#032C25]/10">
        <label htmlFor="brand-filter" className="block text-xs font-semibold text-[#032C25] mb-2">
          {t('filterBrand')}
        </label>
        <select
          id="brand-filter"
          value={selectedBrand}
          onChange={(e) => setSelectedBrand(e.target.value)}
          className="w-full h-10 px-3 rounded-xl bg-[#F5F7F3] border border-[#032C25]/15 text-xs font-medium text-[#032C25] focus:outline-none focus:border-[#032C25]"
        >
          <option value="all">{t('allBrands')}</option>
          {brands.map((brand) => (
            <option key={brand} value={brand}>
              {brand}
            </option>
          ))}
        </select>
      </div>

      {/* Rating Filter */}
      <div className="pt-4 border-t border-[#032C25]/10">
        <label className="block text-xs font-semibold text-[#032C25] mb-2">{t('filterRating')}</label>
        <div className="flex flex-wrap gap-1.5">
          {[0, 4.5, 4.8].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setMinRating(r)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 border transition-colors ${
                minRating === r
                  ? 'bg-[#032C25] text-[#C7FF45] border-[#032C25]'
                  : 'bg-[#F5F7F3] text-[#032C25] border-[#032C25]/10 hover:border-[#032C25]'
              }`}
            >
              {r === 0 ? (
                t('allRatings')
              ) : (
                <>
                  <Star className="w-3 h-3 fill-[#C7FF45] text-[#064438]" />
                  <span>{r}+</span>
                </>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Availability */}
      <div className="pt-4 border-t border-[#032C25]/10">
        <label className="flex items-center gap-2.5 cursor-pointer text-xs font-semibold text-[#032C25]">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => setInStockOnly(e.target.checked)}
            className="w-4 h-4 rounded accent-[#032C25]"
          />
          <span>{t('inStockOnly')}</span>
        </label>
      </div>
    </div>
  );

  return (
    <div className="bg-[#F5F7F3] min-h-screen">
      {/* Header Banner */}
      <div className="bg-[#032C25] text-white py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="font-display font-bold text-3xl sm:text-4xl">{t('shopTitle')}</h1>
            <p className="text-sm text-white/75 mt-1.5">{t('shopSubtitle')}</p>
          </div>
          <div className="text-xs text-[#D8FF79] font-semibold tabular-nums">
            {categories.length} {t('navCategories')} · {products.length} {t('productsCountLabel')}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {/* Search & Sort Toolbar */}
        <div className="bg-white rounded-2xl p-4 border border-[#032C25]/10 mb-6 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#4E635E] absolute top-1/2 -translate-y-1/2 start-3.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('searchPlaceholder')}
              className="w-full h-11 ps-10 pe-9 rounded-xl bg-[#F5F7F3] border border-[#032C25]/10 text-sm text-[#032C25] focus:outline-none focus:border-[#032C25]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute top-1/2 -translate-y-1/2 end-3 text-[#4E635E] hover:text-[#032C25]"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-3 justify-between md:justify-end">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(true)}
              className="lg:hidden inline-flex items-center gap-2 px-4 h-11 rounded-xl bg-[#F5F7F3] text-xs font-semibold text-[#032C25] border border-[#032C25]/15"
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>{t('filtersTitle')}</span>
            </button>

            <div className="flex items-center gap-2">
              <label htmlFor="sort-select" className="text-xs font-semibold text-[#4E635E] whitespace-nowrap">
                {t('sortBy')}:
              </label>
              <select
                id="sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="h-11 px-3 rounded-xl bg-[#F5F7F3] border border-[#032C25]/10 text-xs font-semibold text-[#032C25] focus:outline-none"
              >
                <option value="popular">{t('sortPopular')}</option>
                <option value="newest">{t('sortNewest')}</option>
                <option value="price_asc">{t('sortPriceAsc')}</option>
                <option value="price_desc">{t('sortPriceDesc')}</option>
              </select>
            </div>
          </div>
        </div>

        {/* Layout Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          {/* Desktop Sidebar Filters */}
          <aside className="hidden lg:block lg:col-span-3 bg-white rounded-2xl p-5 border border-[#032C25]/10 sticky top-20">
            {FiltersPanel}
          </aside>

          {/* Product Grid */}
          <div className="lg:col-span-9 space-y-4">
            <div className="flex items-center justify-between text-xs text-[#4E635E]">
              <span className="tabular-nums">
                {t('showingResults')} <strong className="text-[#032C25]">{filteredProducts.length}</strong>{' '}
                {t('productsCountLabel')}
              </span>
              {selectedSection && (
                <button
                  type="button"
                  onClick={() => setSelectedSection(null)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#064438] hover:underline"
                >
                  <span>{selectedSection.replace('_', ' ')}</span>
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {filteredProducts.length === 0 ? (
              <div className="bg-white rounded-2xl border border-[#032C25]/10 p-12 text-center space-y-4">
                <p className="font-display font-semibold text-base text-[#032C25]">{t('noFilterMatches')}</p>
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#032C25] text-white text-xs font-semibold hover:bg-[#064438]"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{t('clearAllFilters')}</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                {filteredProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Filters Modal */}
      {mobileFiltersOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#032C25]/60 backdrop-blur-sm flex justify-end lg:hidden"
          onClick={() => setMobileFiltersOpen(false)}
        >
          <div
            className="w-full max-w-xs bg-white h-full p-6 overflow-y-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-end mb-2">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="w-9 h-9 rounded-lg border border-[#032C25]/15 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {FiltersPanel}
          </div>
        </div>
      )}
    </div>
  );
};
