import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  CartItem,
  Category,
  DbStatus,
  DemoOrder,
  DemoUser,
  Language,
  OrderStatus,
  PaymentStatus,
  Product,
  StoreSettings,
} from '../types/store';
import { products as fallbackProducts } from '../data/products';
import { categories as fallbackCategories } from '../data/categories';
import { translations } from '../data/translations';
import { supabase } from '../lib/supabase';
import {
  adminDeleteCategory,
  adminDeleteProduct,
  adminUpdateOrderStatus,
  adminUpdateStoreSettings,
  adminUploadProductImage,
  adminUpsertCategory,
  adminUpsertProduct,
  claimFirstAdmin,
  DEFAULT_STORE_SETTINGS,
  fetchCatalogAndSettings,
  fetchCustomerOrders,
  fetchCustomerProfile,
  fetchWishlistIds,
  ORDER_STATUS_UR,
  placeSupabaseOrder,
  setWishlistItemInDb,
  upsertCustomerProfile,
} from '../lib/supabaseService';

interface PlaceOrderPayload {
  customer: {
    fullName: string;
    phone: string;
    email: string;
    province: string;
    city: string;
    address: string;
    postalCode: string;
  };
  paymentMethod: 'cod' | 'card';
  items: {
    productId: string;
    name: string;
    nameUr: string;
    price: number;
    quantity: number;
    selectedColor?: string;
    selectedSize?: string;
  }[];
  couponCode?: string;
}

interface AdminAuthCredentials {
  email: string;
  password: string;
  isDefault: boolean;
}

interface AdminCatalogOverrides {
  upsertedProducts: Record<string, Product>;
  deletedProductIds: string[];
  upsertedCategories: Record<string, Category>;
  deletedCategorySlugs: string[];
  settingsOverride: StoreSettings | null;
  orderStatusOverrides: Record<string, { status: OrderStatus; statusUr: string; paymentStatus: PaymentStatus }>;
}

const EMPTY_OVERRIDES: AdminCatalogOverrides = {
  upsertedProducts: {},
  deletedProductIds: [],
  upsertedCategories: {},
  deletedCategorySlugs: [],
  settingsOverride: null,
  orderStatusOverrides: {},
};

const DEFAULT_ADMIN_AUTH: AdminAuthCredentials = {
  email: 'admin@mikstore.com',
  password: 'admin123',
  isDefault: true,
};

interface StoreContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  t: (key: string) => string;
  isRTL: boolean;

  products: Product[];
  categories: Category[];
  storeSettings: StoreSettings;
  dbStatus: DbStatus;
  refreshCatalog: () => Promise<void>;

  cart: CartItem[];
  addToCart: (productId: string, quantity?: number, color?: string, size?: string) => void;
  removeFromCart: (productId: string, color?: string, size?: string) => void;
  updateCartQuantity: (productId: string, quantity: number, color?: string, size?: string) => void;
  clearCart: () => void;
  directBuyItem: CartItem | null;
  startDirectBuy: (productId: string, quantity?: number, color?: string, size?: string) => void;
  updateDirectBuyQuantity: (quantity: number) => void;
  clearDirectBuy: () => void;
  cartCount: number;
  cartSubtotal: number;
  estimatedShipping: number;
  couponCode: string;
  couponDiscount: number;
  applyCoupon: (code: string) => { ok: boolean; message: string };
  removeCoupon: () => void;
  cartTotal: number;

  wishlist: string[];
  toggleWishlist: (productId: string) => void;
  isWishlisted: (productId: string) => boolean;

  recentSearches: string[];
  addRecentSearch: (term: string) => void;
  clearRecentSearches: () => void;

  orders: DemoOrder[];
  refreshCustomerOrders: () => Promise<void>;
  placeOrder: (payload: PlaceOrderPayload, isDirectBuy?: boolean) => Promise<DemoOrder>;

  user: DemoUser;
  authLoading: boolean;
  updateUser: (patch: Partial<DemoUser>) => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (
    email: string,
    password: string,
    fullName: string
  ) => Promise<{ needsEmailConfirmation: boolean }>;
  resetPasswordEmail: (email: string) => Promise<void>;
  signOutUser: () => Promise<void>;
  claimAdminAccess: () => Promise<void>;

  // Admin portal state & actions
  isAdminAuthenticated: boolean;
  hasSupabaseAdminJwt: boolean;
  adminEmail: string;
  isDefaultAdminCredentials: boolean;
  signInAdmin: (email: string, password: string) => Promise<void>;
  signOutAdmin: () => Promise<void>;
  changeAdminCredentials: (currentPassword: string, newEmail: string, newPassword: string) => Promise<void>;
  adminSaveProduct: (product: Product) => Promise<'cloud' | 'local'>;
  adminRemoveProduct: (productId: string) => Promise<'cloud' | 'local'>;
  adminSaveCategory: (category: Category) => Promise<'cloud' | 'local'>;
  adminRemoveCategory: (slug: string) => Promise<'cloud' | 'local'>;
  adminSaveOrderUpdate: (
    orderNumber: string,
    orderId: string | undefined,
    status: OrderStatus,
    paymentStatus: PaymentStatus
  ) => Promise<'cloud' | 'local'>;
  adminSaveStoreSettings: (settings: StoreSettings) => Promise<'cloud' | 'local'>;
  adminUploadImage: (file: File) => Promise<string>;
  getOrderOverride: (orderNumber: string) => { status: OrderStatus; statusUr: string; paymentStatus: PaymentStatus } | undefined;
  pendingCloudSyncCount: number;
  syncOverridesToCloud: () => Promise<number>;

  cartDrawerOpen: boolean;
  setCartDrawerOpen: (open: boolean) => void;
  quickViewProduct: Product | null;
  setQuickViewProduct: (product: Product | null) => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

const STORAGE_KEYS = {
  LANG: 'mik_store_lang_v1',
  CART: 'mik_store_cart_v1',
  WISHLIST: 'mik_store_wishlist_v1',
  SEARCHES: 'mik_store_searches_v1',
  ORDERS: 'mik_store_orders_v2',
  COUPON: 'mik_store_coupon_v1',
  DIRECT_BUY: 'mik_store_direct_buy_v1',
  ADMIN_AUTH: 'mik_admin_auth_v1',
  ADMIN_SESSION: 'mik_admin_session_v1',
  ADMIN_OVERRIDES: 'mik_store_admin_overrides_v1',
};

const GUEST_USER: DemoUser = {
  isLoggedIn: false,
  role: 'customer',
  fullName: '',
  email: '',
  phone: '',
  city: 'Lahore',
  province: 'Punjab',
  address: '',
  postalCode: '',
  newsletterSubscribed: false,
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

async function fileToCompressedDataUrl(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Only image files (JPG, PNG, WebP) are allowed.');
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('Image size must be 5 MB or less.');
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const result = reader.result as string;
      const img = new Image();
      img.onerror = () => resolve(result);
      img.onload = () => {
        const maxDim = 900;
        const scale = Math.min(1, maxDim / Math.max(img.width || maxDim, img.height || maxDim));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(result);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/webp', 0.82));
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>(() => {
    const saved = readStorage<Language>(STORAGE_KEYS.LANG, 'en');
    return saved === 'ur' ? 'ur' : 'en';
  });

  const [baseProducts, setBaseProducts] = useState<Product[]>(fallbackProducts);
  const [baseCategories, setBaseCategories] = useState<Category[]>(fallbackCategories);
  const [baseStoreSettings, setBaseStoreSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);
  const [dbStatus, setDbStatus] = useState<DbStatus>('checking');

  const [adminCreds, setAdminCreds] = useState<AdminAuthCredentials>(() =>
    readStorage<AdminAuthCredentials>(STORAGE_KEYS.ADMIN_AUTH, DEFAULT_ADMIN_AUTH)
  );
  const [adminSessionActive, setAdminSessionActive] = useState<boolean>(() =>
    readStorage<boolean>(STORAGE_KEYS.ADMIN_SESSION, false)
  );
  const [adminOverrides, setAdminOverrides] = useState<AdminCatalogOverrides>(() =>
    readStorage<AdminCatalogOverrides>(STORAGE_KEYS.ADMIN_OVERRIDES, EMPTY_OVERRIDES)
  );

  const [cart, setCart] = useState<CartItem[]>(() => readStorage<CartItem[]>(STORAGE_KEYS.CART, []));
  const [wishlist, setWishlist] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.WISHLIST, [])
  );
  const [recentSearches, setRecentSearches] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.SEARCHES, ['Headphones', 'Kurta', 'Smartwatch'])
  );
  const [rawOrders, setRawOrders] = useState<DemoOrder[]>(() =>
    readStorage<DemoOrder[]>(STORAGE_KEYS.ORDERS, [])
  );
  const [user, setUser] = useState<DemoUser>(GUEST_USER);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [couponCode, setCouponCode] = useState<string>(() => readStorage<string>(STORAGE_KEYS.COUPON, ''));
  const [directBuyItem, setDirectBuyItem] = useState<CartItem | null>(() =>
    readStorage<CartItem | null>(STORAGE_KEYS.DIRECT_BUY, null)
  );

  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const isRTL = language === 'ur';

  const hasSupabaseAdminJwt = Boolean(user.isLoggedIn && user.role === 'admin' && dbStatus === 'connected');
  const isAdminAuthenticated = adminSessionActive || (user.isLoggedIn && user.role === 'admin');
  const adminEmail = user.isLoggedIn && user.role === 'admin' ? user.email : adminCreds.email;

  // Merge base catalog/settings/orders with any in-app admin overrides
  const products = useMemo(() => {
    const deletedSet = new Set(adminOverrides.deletedProductIds);
    const mergedMap = new Map<string, Product>();
    for (const p of baseProducts) {
      if (!deletedSet.has(p.id)) {
        mergedMap.set(p.id, p);
      }
    }
    for (const [id, ov] of Object.entries(adminOverrides.upsertedProducts)) {
      if (!deletedSet.has(id)) {
        mergedMap.set(id, ov);
      }
    }
    return Array.from(mergedMap.values()).sort((a, b) => b.popularityScore - a.popularityScore);
  }, [baseProducts, adminOverrides]);

  const categories = useMemo(() => {
    const deletedSet = new Set(adminOverrides.deletedCategorySlugs);
    const mergedMap = new Map<string, Category>();
    for (const c of baseCategories) {
      if (!deletedSet.has(c.slug)) {
        mergedMap.set(c.slug, {
          ...c,
          itemCount: products.filter((p) => p.categorySlug === c.slug).length,
        });
      }
    }
    for (const [slug, ov] of Object.entries(adminOverrides.upsertedCategories)) {
      if (!deletedSet.has(slug)) {
        mergedMap.set(slug, {
          ...ov,
          itemCount: products.filter((p) => p.categorySlug === slug).length,
        });
      }
    }
    return Array.from(mergedMap.values()).sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  }, [baseCategories, adminOverrides, products]);

  const storeSettings = useMemo(() => {
    return adminOverrides.settingsOverride ?? baseStoreSettings;
  }, [baseStoreSettings, adminOverrides.settingsOverride]);

  const orders = useMemo(() => {
    return rawOrders.map((o) => {
      const ov = adminOverrides.orderStatusOverrides[o.orderNumber];
      return ov ? { ...o, status: ov.status, statusUr: ov.statusUr, paymentStatus: ov.paymentStatus } : o;
    });
  }, [rawOrders, adminOverrides.orderStatusOverrides]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2800);
  }, []);

  const refreshCatalog = useCallback(async () => {
    try {
      const res = await fetchCatalogAndSettings();
      setDbStatus(res.status);
      if (res.status === 'connected') {
        if (res.categories && res.categories.length > 0) {
          setBaseCategories(res.categories);
        }
        if (res.products && res.products.length > 0) {
          setBaseProducts(res.products);
        }
        if (res.settings) {
          setBaseStoreSettings(res.settings);
        }
      }
    } catch {
      setDbStatus('error');
    }
  }, []);

  const loadAuthenticatedUser = useCallback(async (uid: string, email: string, fallbackName = '') => {
    try {
      const [profile, dbOrders, dbWishlist] = await Promise.all([
        fetchCustomerProfile(uid),
        fetchCustomerOrders(uid),
        fetchWishlistIds(uid),
      ]);

      if (profile) {
        setUser(profile);
      } else {
        setUser({
          ...GUEST_USER,
          id: uid,
          isLoggedIn: true,
          email,
          fullName: fallbackName,
        });
      }
      if (dbOrders.length > 0) {
        setRawOrders(dbOrders);
      }
      if (dbWishlist.length > 0) {
        setWishlist(dbWishlist);
      }
    } catch {
      setUser({
        ...GUEST_USER,
        id: uid,
        isLoggedIn: true,
        email,
        fullName: fallbackName,
      });
    }
  }, []);

  useEffect(() => {
    void refreshCatalog();
  }, [refreshCatalog]);

  useEffect(() => {
    let active = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      const sessionUser = data.session?.user;
      if (sessionUser) {
        void loadAuthenticatedUser(
          sessionUser.id,
          sessionUser.email ?? '',
          (sessionUser.user_metadata?.full_name as string | undefined) ?? ''
        ).finally(() => {
          if (active) setAuthLoading(false);
        });
      } else {
        setUser(GUEST_USER);
        setAuthLoading(false);
      }
    });

    const { data: authSub } = supabase.auth.onAuthStateChange((_event, session) => {
      const sessionUser = session?.user;
      if (sessionUser) {
        void loadAuthenticatedUser(
          sessionUser.id,
          sessionUser.email ?? '',
          (sessionUser.user_metadata?.full_name as string | undefined) ?? ''
        );
      } else {
        setUser(GUEST_USER);
      }
    });

    return () => {
      active = false;
      authSub.subscription.unsubscribe();
    };
  }, [loadAuthenticatedUser]);

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = isRTL ? 'rtl' : 'ltr';
    try {
      localStorage.setItem(STORAGE_KEYS.LANG, JSON.stringify(language));
    } catch {
      // ignore storage quota errors
    }
  }, [language, isRTL]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.CART, JSON.stringify(cart));
    } catch {}
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.WISHLIST, JSON.stringify(wishlist));
    } catch {}
  }, [wishlist]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.SEARCHES, JSON.stringify(recentSearches));
    } catch {}
  }, [recentSearches]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(rawOrders));
    } catch {}
  }, [rawOrders]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.COUPON, JSON.stringify(couponCode));
    } catch {}
  }, [couponCode]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.DIRECT_BUY, JSON.stringify(directBuyItem));
    } catch {}
  }, [directBuyItem]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.ADMIN_AUTH, JSON.stringify(adminCreds));
    } catch {}
  }, [adminCreds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.ADMIN_SESSION, JSON.stringify(adminSessionActive));
    } catch {}
  }, [adminSessionActive]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.ADMIN_OVERRIDES, JSON.stringify(adminOverrides));
    } catch {}
  }, [adminOverrides]);

  const setLanguage = (lang: Language) => setLanguageState(lang);
  const toggleLanguage = () => setLanguageState((prev) => (prev === 'en' ? 'ur' : 'en'));

  const t = (key: string): string => translations[language][key] ?? translations.en[key] ?? key;

  const addToCart = (productId: string, quantity = 1, color?: string, size?: string) => {
    const product = products.find((p) => p.id === productId);
    if (!product || !product.inStock) return;
    const chosenColor = color ?? product.colors?.[0]?.name;
    const chosenSize = size ?? product.sizes?.[0];
    const maxStock = Math.max(1, product.stockCount);

    setCart((prev) => {
      const idx = prev.findIndex(
        (item) =>
          item.productId === productId &&
          item.selectedColor === chosenColor &&
          item.selectedSize === chosenSize
      );
      if (idx > -1) {
        const updated = [...prev];
        updated[idx] = {
          ...updated[idx],
          quantity: Math.min(maxStock, updated[idx].quantity + quantity),
        };
        return updated;
      }
      return [
        ...prev,
        {
          productId,
          quantity: Math.min(maxStock, Math.max(1, quantity)),
          selectedColor: chosenColor,
          selectedSize: chosenSize,
        },
      ];
    });
    showToast(`${language === 'ur' ? product.nameUr : product.name} — ${t('addedToCart')}`);
  };

  const removeFromCart = (productId: string, color?: string, size?: string) => {
    setCart((prev) =>
      prev.filter(
        (item) =>
          !(
            item.productId === productId &&
            item.selectedColor === color &&
            item.selectedSize === size
          )
      )
    );
  };

  const updateCartQuantity = (productId: string, quantity: number, color?: string, size?: string) => {
    if (quantity <= 0) {
      removeFromCart(productId, color, size);
      return;
    }
    const product = products.find((p) => p.id === productId);
    const maxStock = product ? Math.max(1, product.stockCount) : quantity;
    const clampedQty = Math.min(maxStock, quantity);

    setCart((prev) =>
      prev.map((item) =>
        item.productId === productId &&
        item.selectedColor === color &&
        item.selectedSize === size
          ? { ...item, quantity: clampedQty }
          : item
      )
    );
  };

  const clearCart = () => {
    setCart([]);
    setCouponCode('');
  };

  const startDirectBuy = (productId: string, quantity = 1, color?: string, size?: string) => {
    const product = products.find((p) => p.id === productId);
    if (!product || !product.inStock) return;
    const chosenColor = color ?? product.colors?.[0]?.name;
    const chosenSize = size ?? product.sizes?.[0];
    const maxStock = Math.max(1, product.stockCount);
    setDirectBuyItem({
      productId,
      quantity: Math.min(maxStock, Math.max(1, quantity)),
      selectedColor: chosenColor,
      selectedSize: chosenSize,
    });
  };

  const updateDirectBuyQuantity = (quantity: number) => {
    setDirectBuyItem((prev) => {
      if (!prev) return null;
      const product = products.find((p) => p.id === prev.productId);
      const maxStock = product ? Math.max(1, product.stockCount) : quantity;
      return { ...prev, quantity: Math.min(maxStock, Math.max(1, quantity)) };
    });
  };

  const clearDirectBuy = () => setDirectBuyItem(null);

  const cartCount = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart]);

  const cartSubtotal = useMemo(() => {
    return cart.reduce((sum, item) => {
      const prod = products.find((p) => p.id === item.productId);
      return sum + (prod ? prod.price * item.quantity : 0);
    }, 0);
  }, [cart, products]);

  const estimatedShipping = useMemo(() => {
    if (cartSubtotal === 0) return 0;
    return cartSubtotal >= storeSettings.freeShippingThreshold ? 0 : storeSettings.flatShippingFee;
  }, [cartSubtotal, storeSettings.freeShippingThreshold, storeSettings.flatShippingFee]);

  const couponDiscount = useMemo(() => {
    if (!couponCode || cartSubtotal === 0) return 0;
    const norm = couponCode.trim().toUpperCase();
    if (norm === 'MIK10') return Math.round(cartSubtotal * 0.1);
    if (norm === 'EID15') return Math.round(cartSubtotal * 0.15);
    if (norm === 'WELCOME500') return Math.min(500, cartSubtotal);
    return 0;
  }, [couponCode, cartSubtotal]);

  const cartTotal = Math.max(0, cartSubtotal + estimatedShipping - couponDiscount);

  const applyCoupon = (code: string) => {
    const norm = code.trim().toUpperCase();
    if (norm === 'MIK10' || norm === 'EID15' || norm === 'WELCOME500') {
      setCouponCode(norm);
      return { ok: true, message: `${t('couponApplied')}: ${norm}` };
    }
    return { ok: false, message: t('couponInvalid') };
  };

  const removeCoupon = () => setCouponCode('');

  const toggleWishlist = (productId: string) => {
    const exists = wishlist.includes(productId);
    const nextAdd = !exists;
    setWishlist((prev) => (exists ? prev.filter((id) => id !== productId) : [...prev, productId]));
    if (user.isLoggedIn && user.id && dbStatus === 'connected') {
      void setWishlistItemInDb(user.id, productId, nextAdd);
    }
  };

  const isWishlisted = (productId: string) => wishlist.includes(productId);

  const addRecentSearch = (term: string) => {
    const clean = term.trim();
    if (!clean) return;
    setRecentSearches((prev) =>
      [clean, ...prev.filter((item) => item.toLowerCase() !== clean.toLowerCase())].slice(0, 6)
    );
  };

  const clearRecentSearches = () => setRecentSearches([]);

  const refreshCustomerOrders = useCallback(async () => {
    if (user.isLoggedIn && user.id && dbStatus === 'connected') {
      const dbOrders = await fetchCustomerOrders(user.id);
      if (dbOrders.length > 0) {
        setRawOrders(dbOrders);
      }
    }
  }, [user.isLoggedIn, user.id, dbStatus]);

  const placeOrder = async (payload: PlaceOrderPayload, isDirectBuy = false): Promise<DemoOrder> => {
    let savedOrder: DemoOrder;

    if (dbStatus === 'connected') {
      try {
        savedOrder = await placeSupabaseOrder({
          customerName: payload.customer.fullName,
          customerPhone: payload.customer.phone,
          customerEmail: payload.customer.email,
          province: payload.customer.province,
          city: payload.customer.city,
          address: payload.customer.address,
          postalCode: payload.customer.postalCode,
          paymentMethod: payload.paymentMethod,
          couponCode: payload.couponCode,
          items: payload.items,
        });
      } catch (err) {
        // If product was newly created locally in admin override and not yet synced to cloud, record order cleanly
        const msg = err instanceof Error ? err.message : '';
        if (msg.toLowerCase().includes('not found')) {
          const sub = payload.items.reduce((s, it) => s + it.price * it.quantity, 0);
          const ship = sub >= storeSettings.freeShippingThreshold ? 0 : storeSettings.flatShippingFee;
          const normC = (payload.couponCode || '').trim().toUpperCase();
          const disc =
            normC === 'MIK10'
              ? Math.round(sub * 0.1)
              : normC === 'EID15'
              ? Math.round(sub * 0.15)
              : normC === 'WELCOME500'
              ? Math.min(500, sub)
              : 0;
          savedOrder = {
            id: `local-${Date.now().toString(36)}`,
            orderNumber: `MIK-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
            createdAt: new Date().toISOString().slice(0, 10),
            status: 'Confirmed',
            statusUr: ORDER_STATUS_UR.Confirmed,
            customer: payload.customer,
            paymentMethod: payload.paymentMethod,
            paymentStatus: payload.paymentMethod === 'card' ? 'gateway_pending' : 'pending',
            couponCode: payload.couponCode || null,
            items: payload.items,
            subtotal: sub,
            shipping: ship,
            discount: disc,
            total: Math.max(0, sub + ship - disc),
          };
        } else {
          throw err;
        }
      }
    } else {
      throw new Error(
        language === 'ur'
          ? 'اسٹور ڈیٹا بیس سے رابطہ نہیں ہو سکا۔ براہ کرم انٹرنیٹ کنکشن چیک کریں۔'
          : 'Unable to reach store database. Please check your connection and try again.'
      );
    }

    setRawOrders((prev) => [savedOrder, ...prev]);
    if (isDirectBuy) {
      clearDirectBuy();
    } else {
      clearCart();
    }

    void refreshCatalog();
    return savedOrder;
  };

  const updateUser = async (patch: Partial<DemoUser>) => {
    setUser((prev) => ({ ...prev, ...patch }));
    if (user.isLoggedIn && user.id && dbStatus === 'connected') {
      const updated = await upsertCustomerProfile(user.id, user.email, patch);
      if (updated) {
        setUser(updated);
      }
    }
  };

  const signInWithEmail = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new Error(error.message);
    if (data.user) {
      await loadAuthenticatedUser(
        data.user.id,
        data.user.email ?? email,
        (data.user.user_metadata?.full_name as string | undefined) ?? ''
      );
    }
  };

  const signUpWithEmail = async (
    email: string,
    password: string,
    fullName: string
  ): Promise<{ needsEmailConfirmation: boolean }> => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName },
      },
    });
    if (error) throw new Error(error.message);

    const hasSession = Boolean(data.session && data.user);
    if (data.session && data.user) {
      await loadAuthenticatedUser(data.user.id, data.user.email ?? email, fullName);
    }
    return { needsEmailConfirmation: !hasSession };
  };

  const resetPasswordEmail = async (email: string) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/account?tab=auth`,
    });
    if (error) throw new Error(error.message);
  };

  const signOutUser = async () => {
    await supabase.auth.signOut();
    setUser(GUEST_USER);
    setRawOrders(readStorage<DemoOrder[]>(STORAGE_KEYS.ORDERS, []));
  };

  const claimAdminAccess = async () => {
    await claimFirstAdmin();
    if (user.id) {
      await loadAuthenticatedUser(user.id, user.email, user.fullName);
    }
  };

  // ---------------- ADMIN AUTH & OPERATIONS ----------------
  const signInAdmin = async (email: string, password: string) => {
    const normEmail = email.trim().toLowerCase();

    // 1) Try live Supabase Auth sign-in first
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: normEmail,
        password,
      });
      if (!error && data.user) {
        const profile = await fetchCustomerProfile(data.user.id);
        if (!profile || profile.role !== 'admin') {
          try {
            await claimFirstAdmin();
          } catch {
            // Another admin may already exist in DB
          }
        }
        await loadAuthenticatedUser(
          data.user.id,
          data.user.email ?? normEmail,
          (data.user.user_metadata?.full_name as string | undefined) ?? ''
        );
        setAdminSessionActive(true);
        return;
      }
    } catch {
      // Fallback to configured Admin Portal credentials
    }

    // 2) Verify against configured in-app Admin Portal credentials
    if (normEmail === adminCreds.email.trim().toLowerCase() && password === adminCreds.password) {
      setAdminSessionActive(true);
      return;
    }

    throw new Error('Invalid admin email or password.');
  };

  const signOutAdmin = async () => {
    setAdminSessionActive(false);
    if (user.isLoggedIn && user.role === 'admin') {
      await supabase.auth.signOut();
      setUser(GUEST_USER);
    }
  };

  const changeAdminCredentials = async (
    currentPassword: string,
    newEmail: string,
    newPassword: string
  ) => {
    const cleanEmail = newEmail.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      throw new Error('Please enter a valid admin email address.');
    }
    if (currentPassword !== adminCreds.password && !hasSupabaseAdminJwt) {
      throw new Error('Current password is incorrect.');
    }
    if (newPassword && newPassword.length < 6) {
      throw new Error('New password must be at least 6 characters.');
    }

    const updatedPassword = newPassword ? newPassword : adminCreds.password;

    if (hasSupabaseAdminJwt) {
      const updatePayload: { email?: string; password?: string } = {};
      if (cleanEmail !== user.email.toLowerCase()) updatePayload.email = cleanEmail;
      if (newPassword) updatePayload.password = newPassword;
      if (Object.keys(updatePayload).length > 0) {
        const { error } = await supabase.auth.updateUser(updatePayload);
        if (error) throw new Error(error.message);
      }
    }

    setAdminCreds({
      email: cleanEmail,
      password: updatedPassword,
      isDefault: false,
    });
  };

  const adminSaveProduct = async (product: Product): Promise<'cloud' | 'local'> => {
    if (hasSupabaseAdminJwt) {
      await adminUpsertProduct(product);
      setAdminOverrides((prev) => {
        const nextUpserts = { ...prev.upsertedProducts };
        delete nextUpserts[product.id];
        return {
          ...prev,
          upsertedProducts: nextUpserts,
          deletedProductIds: prev.deletedProductIds.filter((id) => id !== product.id),
        };
      });
      await refreshCatalog();
      return 'cloud';
    }

    setAdminOverrides((prev) => ({
      ...prev,
      upsertedProducts: { ...prev.upsertedProducts, [product.id]: product },
      deletedProductIds: prev.deletedProductIds.filter((id) => id !== product.id),
    }));
    return 'local';
  };

  const adminRemoveProduct = async (productId: string): Promise<'cloud' | 'local'> => {
    if (hasSupabaseAdminJwt) {
      await adminDeleteProduct(productId);
      setAdminOverrides((prev) => {
        const nextUpserts = { ...prev.upsertedProducts };
        delete nextUpserts[productId];
        return {
          ...prev,
          upsertedProducts: nextUpserts,
          deletedProductIds: prev.deletedProductIds.filter((id) => id !== productId),
        };
      });
      await refreshCatalog();
      return 'cloud';
    }

    setAdminOverrides((prev) => {
      const nextUpserts = { ...prev.upsertedProducts };
      delete nextUpserts[productId];
      return {
        ...prev,
        upsertedProducts: nextUpserts,
        deletedProductIds: Array.from(new Set([...prev.deletedProductIds, productId])),
      };
    });
    return 'local';
  };

  const adminSaveCategory = async (category: Category): Promise<'cloud' | 'local'> => {
    if (hasSupabaseAdminJwt) {
      await adminUpsertCategory(category);
      setAdminOverrides((prev) => {
        const nextUpserts = { ...prev.upsertedCategories };
        delete nextUpserts[category.slug];
        return {
          ...prev,
          upsertedCategories: nextUpserts,
          deletedCategorySlugs: prev.deletedCategorySlugs.filter((s) => s !== category.slug),
        };
      });
      await refreshCatalog();
      return 'cloud';
    }

    setAdminOverrides((prev) => ({
      ...prev,
      upsertedCategories: { ...prev.upsertedCategories, [category.slug]: category },
      deletedCategorySlugs: prev.deletedCategorySlugs.filter((s) => s !== category.slug),
    }));
    return 'local';
  };

  const adminRemoveCategory = async (slug: string): Promise<'cloud' | 'local'> => {
    const linkedProducts = products.filter((p) => p.categorySlug === slug);
    if (linkedProducts.length > 0) {
      throw new Error(
        `Cannot delete category while ${linkedProducts.length} product(s) are assigned to it. Reassign or delete those products first.`
      );
    }

    if (hasSupabaseAdminJwt) {
      await adminDeleteCategory(slug);
      setAdminOverrides((prev) => {
        const nextUpserts = { ...prev.upsertedCategories };
        delete nextUpserts[slug];
        return {
          ...prev,
          upsertedCategories: nextUpserts,
          deletedCategorySlugs: prev.deletedCategorySlugs.filter((s) => s !== slug),
        };
      });
      await refreshCatalog();
      return 'cloud';
    }

    setAdminOverrides((prev) => {
      const nextUpserts = { ...prev.upsertedCategories };
      delete nextUpserts[slug];
      return {
        ...prev,
        upsertedCategories: nextUpserts,
        deletedCategorySlugs: Array.from(new Set([...prev.deletedCategorySlugs, slug])),
      };
    });
    return 'local';
  };

  const adminSaveOrderUpdate = async (
    orderNumber: string,
    orderId: string | undefined,
    status: OrderStatus,
    paymentStatus: PaymentStatus
  ): Promise<'cloud' | 'local'> => {
    if (hasSupabaseAdminJwt && orderId && !orderId.startsWith('local-')) {
      await adminUpdateOrderStatus(orderId, status, paymentStatus);
      setAdminOverrides((prev) => {
        const next = { ...prev.orderStatusOverrides };
        delete next[orderNumber];
        return { ...prev, orderStatusOverrides: next };
      });
      return 'cloud';
    }

    setAdminOverrides((prev) => ({
      ...prev,
      orderStatusOverrides: {
        ...prev.orderStatusOverrides,
        [orderNumber]: {
          status,
          statusUr: ORDER_STATUS_UR[status],
          paymentStatus,
        },
      },
    }));
    return 'local';
  };

  const adminSaveStoreSettings = async (settings: StoreSettings): Promise<'cloud' | 'local'> => {
    if (hasSupabaseAdminJwt) {
      await adminUpdateStoreSettings(settings);
      setAdminOverrides((prev) => ({ ...prev, settingsOverride: null }));
      await refreshCatalog();
      return 'cloud';
    }

    setAdminOverrides((prev) => ({ ...prev, settingsOverride: settings }));
    return 'local';
  };

  const adminUploadImage = async (file: File): Promise<string> => {
    if (hasSupabaseAdminJwt) {
      return adminUploadProductImage(file);
    }
    return fileToCompressedDataUrl(file);
  };

  const getOrderOverride = useCallback(
    (orderNumber: string) => adminOverrides.orderStatusOverrides[orderNumber],
    [adminOverrides.orderStatusOverrides]
  );

  const pendingCloudSyncCount = useMemo(() => {
    return (
      Object.keys(adminOverrides.upsertedProducts).length +
      adminOverrides.deletedProductIds.length +
      Object.keys(adminOverrides.upsertedCategories).length +
      adminOverrides.deletedCategorySlugs.length +
      (adminOverrides.settingsOverride ? 1 : 0)
    );
  }, [adminOverrides]);

  const syncOverridesToCloud = async (): Promise<number> => {
    if (!hasSupabaseAdminJwt) {
      throw new Error('Verify your cloud admin email session first to sync edits across devices.');
    }
    let count = 0;
    for (const cat of Object.values(adminOverrides.upsertedCategories)) {
      await adminUpsertCategory(cat);
      count++;
    }
    for (const prod of Object.values(adminOverrides.upsertedProducts)) {
      await adminUpsertProduct(prod);
      count++;
    }
    for (const prodId of adminOverrides.deletedProductIds) {
      await adminDeleteProduct(prodId);
      count++;
    }
    for (const slug of adminOverrides.deletedCategorySlugs) {
      await adminDeleteCategory(slug);
      count++;
    }
    if (adminOverrides.settingsOverride) {
      await adminUpdateStoreSettings(adminOverrides.settingsOverride);
      count++;
    }
    setAdminOverrides(EMPTY_OVERRIDES);
    await refreshCatalog();
    return count;
  };

  return (
    <StoreContext.Provider
      value={{
        language,
        setLanguage,
        toggleLanguage,
        t,
        isRTL,
        products,
        categories,
        storeSettings,
        dbStatus,
        refreshCatalog,
        cart,
        addToCart,
        removeFromCart,
        updateCartQuantity,
        clearCart,
        directBuyItem,
        startDirectBuy,
        updateDirectBuyQuantity,
        clearDirectBuy,
        cartCount,
        cartSubtotal,
        estimatedShipping,
        couponCode,
        couponDiscount,
        applyCoupon,
        removeCoupon,
        cartTotal,
        wishlist,
        toggleWishlist,
        isWishlisted,
        recentSearches,
        addRecentSearch,
        clearRecentSearches,
        orders,
        refreshCustomerOrders,
        placeOrder,
        user,
        authLoading,
        updateUser,
        signInWithEmail,
        signUpWithEmail,
        resetPasswordEmail,
        signOutUser,
        claimAdminAccess,
        isAdminAuthenticated,
        hasSupabaseAdminJwt,
        adminEmail,
        isDefaultAdminCredentials: adminCreds.isDefault,
        signInAdmin,
        signOutAdmin,
        changeAdminCredentials,
        adminSaveProduct,
        adminRemoveProduct,
        adminSaveCategory,
        adminRemoveCategory,
        adminSaveOrderUpdate,
        adminSaveStoreSettings,
        adminUploadImage,
        getOrderOverride,
        pendingCloudSyncCount,
        syncOverridesToCloud,
        cartDrawerOpen,
        setCartDrawerOpen,
        quickViewProduct,
        setQuickViewProduct,
        toastMessage,
        showToast,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export const useStore = (): StoreContextValue => {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore must be used within StoreProvider');
  }
  return ctx;
};
