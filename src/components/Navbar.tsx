import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Clock,
  Globe,
  Heart,
  Menu,
  Search,
  ShieldCheck,
  ShoppingBag,
  User,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatPKR } from '../data/products';
import { ProductVisual } from './ProductVisual';

export const Navbar: React.FC = () => {
  const {
    language,
    toggleLanguage,
    t,
    products,
    categories,
    storeSettings,
    user,
    isAdminAuthenticated,
    cartCount,
    wishlist,
    setCartDrawerOpen,
    recentSearches,
    addRecentSearch,
    clearRecentSearches,
  } = useStore();

  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setMobileOpen(false);
    setSearchOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (searchOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 60);
    }
  }, [searchOpen]);

  const navItems = [
    { label: t('navHome'), to: '/' },
    { label: t('navShop'), to: '/shop' },
    { label: t('navNewArrivals'), to: '/shop?section=new_arrival' },
    { label: t('navCategories'), to: '/categories' },
    { label: t('navCollections'), to: '/collections' },
    { label: t('navAbout'), to: '/about' },
    { label: t('navContact'), to: '/contact' },
  ];

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return products
      .filter((p) => {
        const cat = categories.find((c) => c.slug === p.categorySlug);
        return (
          p.name.toLowerCase().includes(q) ||
          p.nameUr.includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.categorySlug.toLowerCase().includes(q) ||
          (cat?.name.toLowerCase().includes(q) ?? false) ||
          (cat?.nameUr.includes(q) ?? false)
        );
      })
      .slice(0, 6);
  }, [query, products, categories]);

  const relatedSuggestions = useMemo(() => {
    return products.filter((p) => p.sections.includes('trending')).slice(0, 4);
  }, [products]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    addRecentSearch(query.trim());
    setSearchOpen(false);
    navigate(`/shop?q=${encodeURIComponent(query.trim())}`);
  };

  const announcementText = (
    language === 'ur' ? storeSettings.announcementUr : storeSettings.announcementEn
  ).trim();

  return (
    <>
      {announcementText && (
        <div className="bg-[#C7FF45] text-[#032C25] text-xs font-bold text-center py-2 px-4">
          {announcementText}
        </div>
      )}
      <header className="sticky top-0 z-40 h-16 bg-[#032C25]/95 backdrop-blur-md border-b border-white/10 text-white">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4 lg:gap-8">
          {/* Zone 1: Brand Wordmark */}
          <Link
            to="/"
            className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C7FF45] rounded-md"
          >
            <span className="w-8 h-8 rounded-lg bg-[#C7FF45] text-[#032C25] font-display font-extrabold text-sm flex items-center justify-center tracking-tight">
              M
            </span>
            <span className="font-display font-bold text-lg tracking-tight text-white">
              {storeSettings.storeName || t('brandName')}
            </span>
          </Link>

          {/* Zone 2: Concise Single-Line Navigation */}
          <nav className="hidden lg:flex items-center gap-5 xl:gap-6 text-sm font-medium text-white/85">
            {navItems.map((item) => {
              const active =
                item.to === '/'
                  ? location.pathname === '/'
                  : location.pathname + location.search === item.to ||
                    (item.to === '/shop' && location.pathname === '/shop' && !location.search);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`whitespace-nowrap shrink-0 py-1 transition-colors border-b-2 ${
                    active
                      ? 'text-[#C7FF45] border-[#C7FF45]'
                      : 'border-transparent hover:text-white hover:border-white/40'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Zone 3: Functional Store Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              aria-label="Search"
              className="w-10 h-10 rounded-xl flex items-center justify-center text-white/90 hover:bg-white/10 hover:text-[#C7FF45] transition-colors"
            >
              <Search className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={toggleLanguage}
              aria-label="Switch Language"
              className="h-10 px-2.5 rounded-xl flex items-center gap-1.5 text-xs font-semibold text-white/90 hover:bg-white/10 hover:text-[#C7FF45] transition-colors whitespace-nowrap shrink-0 border border-white/15"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{language === 'en' ? 'اردو' : 'EN'}</span>
            </button>

            <Link
              to="/account?tab=wishlist"
              aria-label={t('wishlistTitle')}
              className="hidden sm:flex relative w-10 h-10 rounded-xl items-center justify-center text-white/90 hover:bg-white/10 hover:text-[#C7FF45] transition-colors"
            >
              <Heart className="w-4 h-4" />
              {wishlist.length > 0 && (
                <span className="absolute top-1.5 end-1.5 min-w-[16px] h-4 px-1 rounded-full bg-white text-[#032C25] text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {wishlist.length}
                </span>
              )}
            </Link>

            <Link
              to="/account"
              aria-label={t('accountTitle')}
              className="hidden sm:flex w-10 h-10 rounded-xl items-center justify-center text-white/90 hover:bg-white/10 hover:text-[#C7FF45] transition-colors"
            >
              <User className="w-4 h-4" />
            </Link>

            {(isAdminAuthenticated || user.role === 'admin') && (
              <Link
                to="/admin"
                aria-label="Admin Dashboard"
                className="hidden sm:inline-flex h-10 px-3 rounded-xl border border-[#C7FF45]/40 text-[#C7FF45] text-xs font-semibold items-center gap-1.5 hover:bg-[#C7FF45]/10 transition-colors whitespace-nowrap shrink-0"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Admin</span>
              </Link>
            )}

            <button
              type="button"
              onClick={() => setCartDrawerOpen(true)}
              aria-label={t('cartTitle')}
              className="h-10 px-3 rounded-xl bg-[#C7FF45] text-[#032C25] font-semibold text-xs inline-flex items-center gap-2 hover:bg-[#D8FF79] transition-colors whitespace-nowrap shrink-0"
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="tabular-nums font-bold">{cartCount}</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Menu"
              className="lg:hidden w-10 h-10 rounded-xl flex items-center justify-center text-white hover:bg-white/10 transition-colors"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Live Search Dropdown */}
        <AnimatePresence>
          {searchOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.16 }}
              className="absolute inset-x-0 top-16 bg-white text-[#032C25] border-b border-[#032C25]/15 shadow-2xl z-40"
            >
              <div className="max-w-4xl mx-auto px-4 sm:px-6 py-5">
                <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-[#4E635E] absolute top-1/2 -translate-y-1/2 start-3.5" />
                    <input
                      ref={searchInputRef}
                      type="text"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder={t('searchPlaceholder')}
                      className="w-full h-11 ps-10 pe-4 rounded-xl bg-[#F5F7F3] border border-[#032C25]/15 text-sm text-[#032C25] placeholder:text-[#4E635E] focus:outline-none focus:border-[#032C25]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="h-11 px-5 rounded-xl bg-[#032C25] text-white text-sm font-semibold hover:bg-[#064438] transition-colors whitespace-nowrap"
                  >
                    {t('navShop')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSearchOpen(false)}
                    aria-label="Close search"
                    className="w-11 h-11 rounded-xl border border-[#032C25]/15 flex items-center justify-center text-[#032C25] hover:bg-[#F5F7F3]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </form>

                {/* Recent Searches */}
                {recentSearches.length > 0 && !query.trim() && (
                  <div className="mt-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold text-[#4E635E] flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5" />
                        {t('searchRecent')}
                      </span>
                      <button
                        type="button"
                        onClick={clearRecentSearches}
                        className="text-xs text-[#064438] hover:underline"
                      >
                        {t('searchClear')}
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {recentSearches.map((term) => (
                        <button
                          key={term}
                          type="button"
                          onClick={() => setQuery(term)}
                          className="px-3 py-1.5 rounded-lg bg-[#F5F7F3] text-xs font-medium text-[#032C25] hover:bg-[#C7FF45] transition-colors"
                        >
                          {term}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Search Results or Related Suggestions */}
                <div className="mt-5">
                  {query.trim() ? (
                    searchResults.length > 0 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {searchResults.map((p) => (
                          <Link
                            key={p.id}
                            to={`/product/${p.slug}`}
                            onClick={() => {
                              addRecentSearch(query);
                              setSearchOpen(false);
                            }}
                            className="flex items-center gap-3 p-2.5 rounded-xl border border-[#032C25]/10 hover:bg-[#F5F7F3] transition-colors"
                          >
                            <div className="w-16 h-12 rounded-lg overflow-hidden bg-[#F5F7F3] shrink-0">
                              <ProductVisual
                                image={p.image}
                                svgKind={p.svgKind}
                                accentHex={p.accentHex}
                                alt={language === 'ur' ? p.nameUr : p.name}
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="text-sm font-semibold text-[#032C25] truncate">
                                {language === 'ur' ? p.nameUr : p.name}
                              </div>
                              <div className="text-xs text-[#4E635E] tabular-nums">
                                {p.brand} · {formatPKR(p.price, language)}
                              </div>
                            </div>
                          </Link>
                        ))}
                      </div>
                    ) : (
                      <div className="py-4 text-center">
                        <p className="text-sm font-medium text-[#032C25] mb-3">{t('searchNoResults')}</p>
                        <p className="text-xs text-[#4E635E] mb-3">{t('searchSuggestions')}</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-start">
                          {relatedSuggestions.slice(0, 2).map((p) => (
                            <Link
                              key={p.id}
                              to={`/product/${p.slug}`}
                              onClick={() => setSearchOpen(false)}
                              className="flex items-center gap-3 p-2.5 rounded-xl border border-[#032C25]/10 hover:bg-[#F5F7F3]"
                            >
                              <div className="w-14 h-12 rounded-lg overflow-hidden bg-[#F5F7F3] shrink-0">
                                <ProductVisual
                                  image={p.image}
                                  svgKind={p.svgKind}
                                  accentHex={p.accentHex}
                                  alt={language === 'ur' ? p.nameUr : p.name}
                                />
                              </div>
                              <div className="min-w-0">
                                <div className="text-sm font-semibold text-[#032C25] truncate">
                                  {language === 'ur' ? p.nameUr : p.name}
                                </div>
                                <div className="text-xs text-[#4E635E] tabular-nums">
                                  {formatPKR(p.price, language)}
                                </div>
                              </div>
                            </Link>
                          ))}
                        </div>
                      </div>
                    )
                  ) : (
                    <div>
                      <div className="text-xs font-semibold text-[#4E635E] mb-2">{t('searchSuggestions')}</div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {relatedSuggestions.map((p) => (
                          <Link
                            key={p.id}
                            to={`/product/${p.slug}`}
                            onClick={() => setSearchOpen(false)}
                            className="flex items-center justify-between p-2.5 rounded-xl bg-[#F5F7F3]/70 hover:bg-[#F5F7F3] transition-colors"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-12 h-10 rounded-lg overflow-hidden bg-white shrink-0">
                                <ProductVisual
                                  image={p.image}
                                  svgKind={p.svgKind}
                                  accentHex={p.accentHex}
                                  alt={language === 'ur' ? p.nameUr : p.name}
                                />
                              </div>
                              <div className="min-w-0">
                                <div className="text-xs font-semibold text-[#032C25] truncate">
                                  {language === 'ur' ? p.nameUr : p.name}
                                </div>
                                <div className="text-[11px] text-[#4E635E] tabular-nums">
                                  {formatPKR(p.price, language)}
                                </div>
                              </div>
                            </div>
                            <ArrowRight className="w-3.5 h-3.5 text-[#064438] shrink-0 rtl:rotate-180" />
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Mobile Animated Drawer Menu */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.2 }}
              className="lg:hidden absolute inset-x-0 top-16 bg-[#032C25] border-b border-white/15 shadow-2xl px-4 py-5 space-y-4 z-40"
            >
              <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t('searchPlaceholder')}
                  className="flex-1 h-11 px-3.5 rounded-xl bg-[#064438] border border-white/15 text-sm text-white placeholder:text-white/60 focus:outline-none focus:border-[#C7FF45]"
                />
                <button
                  type="submit"
                  className="h-11 px-4 rounded-xl bg-[#C7FF45] text-[#032C25] font-semibold text-sm"
                >
                  <Search className="w-4 h-4" />
                </button>
              </form>

              <div className="grid grid-cols-1 gap-1">
                {navItems.map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    className="px-3 py-2.5 rounded-xl text-sm font-medium text-white/90 hover:bg-[#064438] hover:text-[#C7FF45] transition-colors"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>

              <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-3">
                <Link
                  to="/account?tab=wishlist"
                  className="flex-1 py-2.5 px-3 rounded-xl bg-[#064438] text-white text-xs font-semibold flex items-center justify-center gap-2"
                >
                  <Heart className="w-4 h-4 text-[#C7FF45]" />
                  <span>{t('wishlistTitle')} ({wishlist.length})</span>
                </Link>
                <Link
                  to="/account"
                  className="flex-1 py-2.5 px-3 rounded-xl bg-[#064438] text-white text-xs font-semibold flex items-center justify-center gap-2"
                >
                  <User className="w-4 h-4 text-[#C7FF45]" />
                  <span>{t('accountTitle')}</span>
                </Link>
              </div>
              {(isAdminAuthenticated || user.role === 'admin') && (
                <Link
                  to="/admin"
                  className="w-full py-2.5 px-3 rounded-xl border border-[#C7FF45]/40 text-[#C7FF45] text-xs font-semibold flex items-center justify-center gap-2"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>{language === 'ur' ? 'ایڈمن ڈیش بورڈ' : 'Admin Dashboard'}</span>
                </Link>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </header>
    </>
  );
};
