import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Cloud,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  FolderKanban,
  ImagePlus,
  KeyRound,
  LayoutDashboard,
  Loader2,
  LogOut,
  MessageCircle,
  Package,
  Plus,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatPKR } from '../data/products';
import {
  adminFetchCustomers,
  adminFetchOrders,
  adminUpdateCustomerRole,
} from '../lib/supabaseService';
import {
  Category,
  DemoOrder,
  DemoUser,
  OrderStatus,
  PaymentStatus,
  Product,
  ProductSection,
  StoreSettings,
  SvgProductKind,
} from '../types/store';
import { ProductVisual } from '../components/ProductVisual';

type AdminTab = 'overview' | 'products' | 'categories' | 'orders' | 'customers' | 'settings';

const ALL_SECTIONS: { id: ProductSection; label: string }[] = [
  { id: 'featured', label: 'Featured' },
  { id: 'bestseller', label: 'Best Seller' },
  { id: 'new_arrival', label: 'New Arrival' },
  { id: 'trending', label: 'Trending' },
  { id: 'recommended', label: 'Recommended' },
  { id: 'special_offer', label: 'Special Offer' },
];

const SVG_KINDS: SvgProductKind[] = [
  'headphones',
  'earbuds',
  'smartphone',
  'laptop',
  'tablet',
  'smartwatch',
  'speaker',
  'camera',
  'jacket',
  'tee',
  'kurta',
  'sneakers',
  'loafers',
  'serum',
  'fragrance',
  'moisturizer',
  'kettle',
  'espresso',
  'lamp',
  'bag',
  'sunglasses',
  'wallet',
  'dumbbell',
  'bottle',
  'mat',
  'controller',
  'boardgame',
  'drone',
  'coffee',
  'honey',
  'sanitizer',
  'powerbank',
  'charger',
  'watch_classic',
  'backpack',
];

const ORDER_STATUSES: OrderStatus[] = [
  'Confirmed',
  'Preparing',
  'Dispatched',
  'Delivered',
  'Cancelled',
];

const PAYMENT_STATUSES: PaymentStatus[] = ['pending', 'gateway_pending', 'paid'];

function slugify(val: string): string {
  return val
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function formatWaNumber(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) return `92${digits.slice(1)}`;
  if (digits.startsWith('92')) return digits;
  return digits;
}

const STATUS_BADGE_CLASSES: Record<OrderStatus, string> = {
  Confirmed: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Preparing: 'bg-amber-50 text-amber-800 border-amber-200',
  Dispatched: 'bg-sky-50 text-sky-800 border-sky-200',
  Delivered: 'bg-[#032C25] text-[#C7FF45] border-[#032C25]',
  Cancelled: 'bg-red-50 text-red-700 border-red-200',
};

export const AdminPage: React.FC = () => {
  const {
    language,
    products,
    categories,
    storeSettings,
    orders: contextOrders,
    refreshCatalog,
    user,
    isAdminAuthenticated,
    hasSupabaseAdminJwt,
    adminEmail,
    isDefaultAdminCredentials,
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
    signInWithEmail,
    signUpWithEmail,
    claimAdminAccess,
    pendingCloudSyncCount,
    syncOverridesToCloud,
    showToast,
  } = useStore();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [cloudOrders, setCloudOrders] = useState<DemoOrder[]>([]);
  const [cloudCustomers, setCloudCustomers] = useState<DemoUser[]>([]);
  const [loadingAdminData, setLoadingAdminData] = useState(false);
  const [adminError, setAdminError] = useState<string | null>(null);

  // Admin Login Form
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Products Tab
  const [prodSearch, setProdSearch] = useState('');
  const [prodCatFilter, setProdCatFilter] = useState('all');
  const [prodStockFilter, setProdStockFilter] = useState<'all' | 'in_stock' | 'low_stock' | 'out_of_stock'>('all');
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [sizesInput, setSizesInput] = useState('');
  const [savingProduct, setSavingProduct] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [confirmDeleteProdId, setConfirmDeleteProdId] = useState<string | null>(null);

  // Categories Tab
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [savingCategory, setSavingCategory] = useState(false);
  const [uploadingCatImage, setUploadingCatImage] = useState(false);
  const [confirmDeleteCatSlug, setConfirmDeleteCatSlug] = useState<string | null>(null);

  // Orders Tab
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('all');
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);

  // Settings Tab — Store Settings
  const [settingsForm, setSettingsForm] = useState<StoreSettings>(storeSettings);
  const [savingSettings, setSavingSettings] = useState(false);

  // Settings Tab — Change Admin Credentials
  const [credCurrentPassword, setCredCurrentPassword] = useState('');
  const [credNewEmail, setCredNewEmail] = useState(adminEmail);
  const [credNewPassword, setCredNewPassword] = useState('');
  const [credConfirmPassword, setCredConfirmPassword] = useState('');
  const [showCredPasswords, setShowCredPasswords] = useState(false);
  const [savingCredentials, setSavingCredentials] = useState(false);
  const [credFeedback, setCredFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Settings Tab — Optional Multi-Device Cloud Sync
  const [cloudEmail, setCloudEmail] = useState('');
  const [cloudPassword, setCloudPassword] = useState('');
  const [cloudMode, setCloudMode] = useState<'signin' | 'signup'>('signup');
  const [cloudBusy, setCloudBusy] = useState(false);
  const [cloudFeedback, setCloudFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    setSettingsForm(storeSettings);
  }, [storeSettings]);

  useEffect(() => {
    setCredNewEmail(adminEmail);
  }, [adminEmail]);

  const loadAdminRecords = useCallback(async () => {
    if (!hasSupabaseAdminJwt) return;
    setLoadingAdminData(true);
    setAdminError(null);
    try {
      const [allOrders, allCustomers] = await Promise.all([
        adminFetchOrders(),
        adminFetchCustomers(),
      ]);
      setCloudOrders(allOrders);
      setCloudCustomers(allCustomers);
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Unable to load store records.');
    } finally {
      setLoadingAdminData(false);
    }
  }, [hasSupabaseAdminJwt]);

  useEffect(() => {
    void loadAdminRecords();
  }, [loadAdminRecords]);

  // Merge cloud orders and local/session orders cleanly without duplicates
  const orders = useMemo(() => {
    const map = new Map<string, DemoOrder>();
    for (const o of contextOrders) {
      map.set(o.orderNumber, o);
    }
    for (const o of cloudOrders) {
      map.set(o.orderNumber, o);
    }
    return Array.from(map.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [contextOrders, cloudOrders]);

  // Combine registered cloud customers with order-derived customer summaries
  const customerRows = useMemo(() => {
    const orderStatsByEmailOrPhone = new Map<
      string,
      { count: number; spent: number; lastCity: string; lastProvince: string; name: string; phone: string; email: string }
    >();
    for (const ord of orders) {
      const key = (ord.customer.email || ord.customer.phone || ord.customer.fullName).trim().toLowerCase();
      if (!key) continue;
      const existing = orderStatsByEmailOrPhone.get(key) ?? {
        count: 0,
        spent: 0,
        lastCity: ord.customer.city,
        lastProvince: ord.customer.province,
        name: ord.customer.fullName,
        phone: ord.customer.phone,
        email: ord.customer.email,
      };
      existing.count += 1;
      if (ord.status !== 'Cancelled') existing.spent += ord.total;
      orderStatsByEmailOrPhone.set(key, existing);
    }

    if (cloudCustomers.length > 0) {
      return cloudCustomers.map((c) => {
        const key = (c.email || c.phone || c.fullName).trim().toLowerCase();
        const stats = orderStatsByEmailOrPhone.get(key);
        return {
          ...c,
          orderCount: stats?.count ?? 0,
          totalSpent: stats?.spent ?? 0,
        };
      });
    }

    return Array.from(orderStatsByEmailOrPhone.entries()).map(([key, st]) => ({
      id: key,
      isLoggedIn: false,
      role: 'customer' as const,
      fullName: st.name,
      email: st.email || 'Guest Checkout',
      phone: st.phone,
      city: st.lastCity,
      province: st.lastProvince,
      address: '',
      newsletterSubscribed: false,
      orderCount: st.count,
      totalSpent: st.spent,
    }));
  }, [cloudCustomers, orders]);

  const metrics = useMemo(() => {
    const totalRevenue = orders
      .filter((o) => o.status !== 'Cancelled')
      .reduce((sum, o) => sum + o.total, 0);
    const lowStockCount = products.filter((p) => p.stockCount <= 10).length;
    const pendingOrdersCount = orders.filter((o) => o.status === 'Confirmed' || o.status === 'Preparing').length;
    return {
      totalRevenue,
      ordersCount: orders.length,
      pendingOrdersCount,
      productsCount: products.length,
      lowStockCount,
      customersCount: customerRows.length,
    };
  }, [orders, products, customerRows]);

  const filteredProducts = useMemo(() => {
    const q = prodSearch.trim().toLowerCase();
    return products.filter((p) => {
      if (prodCatFilter !== 'all' && p.categorySlug !== prodCatFilter) return false;
      if (prodStockFilter === 'in_stock' && (!p.inStock || p.stockCount <= 0)) return false;
      if (prodStockFilter === 'low_stock' && (p.stockCount <= 0 || p.stockCount > 10)) return false;
      if (prodStockFilter === 'out_of_stock' && (p.inStock && p.stockCount > 0)) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.nameUr.includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q)
      );
    });
  }, [products, prodSearch, prodCatFilter, prodStockFilter]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      if (orderStatusFilter !== 'all' && o.status !== orderStatusFilter) return false;
      if (!q) return true;
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.customer.fullName.toLowerCase().includes(q) ||
        o.customer.phone.toLowerCase().includes(q) ||
        o.customer.city.toLowerCase().includes(q)
      );
    });
  }, [orders, orderSearch, orderStatusFilter]);

  const openEditProductModal = (prod: Product) => {
    setEditingProduct({
      ...prod,
      galleryUrls: prod.galleryUrls ? [...prod.galleryUrls] : [],
      colors: prod.colors ? prod.colors.map((c) => ({ ...c })) : [],
      sizes: prod.sizes ? [...prod.sizes] : [],
      specs: prod.specs ? prod.specs.map((s) => ({ ...s })) : [],
    });
    setSizesInput((prod.sizes ?? []).join(', '));
  };

  const openNewProductModal = () => {
    const draft: Product = {
      id: `mik-${Date.now().toString(36)}`,
      slug: '',
      name: '',
      nameUr: '',
      brand: 'MIK Studio',
      categorySlug: categories[0]?.slug || 'electronics',
      price: 5000,
      previousPrice: undefined,
      discountPercent: undefined,
      rating: 4.8,
      reviewCount: 0,
      inStock: true,
      stockCount: 25,
      isNew: true,
      popularityScore: 85,
      sections: ['new_arrival'],
      shortDescription: '',
      shortDescriptionUr: '',
      description: '',
      descriptionUr: '',
      image: '',
      galleryUrls: [],
      svgKind: 'headphones',
      accentHex: '#064438',
      colors: [],
      sizes: [],
      specs: [],
      reviews: [],
    };
    setEditingProduct(draft);
    setSizesInput('');
  };

  const handleProductImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    asGalleryExtra = false
  ) => {
    const file = e.target.files?.[0];
    if (!file || !editingProduct) return;
    setUploadingImage(true);
    try {
      const publicUrl = await adminUploadImage(file);
      if (asGalleryExtra) {
        setEditingProduct({
          ...editingProduct,
          galleryUrls: [...(editingProduct.galleryUrls ?? []), publicUrl],
        });
      } else {
        setEditingProduct({ ...editingProduct, image: publicUrl });
      }
      showToast('Product image added.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleCategoryImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editingCategory) return;
    setUploadingCatImage(true);
    try {
      const publicUrl = await adminUploadImage(file);
      setEditingCategory({ ...editingCategory, image: publicUrl });
      showToast('Category image updated.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploadingCatImage(false);
      e.target.value = '';
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    setSavingProduct(true);
    try {
      const computedSlug = editingProduct.slug.trim() || slugify(editingProduct.name);
      const parsedSizes = sizesInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const cleanSpecs = (editingProduct.specs ?? []).filter((s) => s.label.trim() && s.value.trim());
      const cleanColors = (editingProduct.colors ?? []).filter((c) => c.name.trim());
      const productToSave: Product = {
        ...editingProduct,
        slug: computedSlug,
        nameUr: editingProduct.nameUr.trim() || editingProduct.name,
        shortDescriptionUr:
          editingProduct.shortDescriptionUr.trim() || editingProduct.shortDescription,
        description:
          editingProduct.description.trim() || editingProduct.shortDescription,
        descriptionUr:
          editingProduct.descriptionUr.trim() ||
          editingProduct.shortDescriptionUr.trim() ||
          editingProduct.description.trim() ||
          editingProduct.shortDescription,
        sizes: parsedSizes,
        specs: cleanSpecs.map((s) => ({
          ...s,
          labelUr: s.labelUr.trim() || s.label,
          valueUr: s.valueUr.trim() || s.value,
        })),
        colors: cleanColors.map((c) => ({
          ...c,
          nameUr: c.nameUr.trim() || c.name,
        })),
      };
      await adminSaveProduct(productToSave);
      setEditingProduct(null);
      showToast('Product saved successfully.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save product.');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    try {
      await adminRemoveProduct(id);
      setConfirmDeleteProdId(null);
      showToast('Product deleted.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete product.');
    }
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCategory) return;
    setSavingCategory(true);
    try {
      const slug = editingCategory.slug.trim() || slugify(editingCategory.name);
      await adminSaveCategory({
        ...editingCategory,
        slug,
        nameUr: editingCategory.nameUr.trim() || editingCategory.name,
        taglineUr: editingCategory.taglineUr.trim() || editingCategory.tagline,
      });
      setEditingCategory(null);
      showToast('Category saved successfully.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save category.');
    } finally {
      setSavingCategory(false);
    }
  };

  const handleDeleteCategory = async (slug: string) => {
    try {
      await adminRemoveCategory(slug);
      setConfirmDeleteCatSlug(null);
      showToast('Category deleted.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete category.');
    }
  };

  const AdminHeader = (
    <div className="bg-[#032C25] text-white py-6 sm:py-8 border-b border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-[#C7FF45] text-[#032C25] font-display font-extrabold text-lg flex items-center justify-center shrink-0">
            M
          </div>
          <div>
            <div className="text-[11px] font-semibold text-[#C7FF45] uppercase tracking-wider">
              {storeSettings.storeName || 'MIK STORE'} · Admin Console
            </div>
            <h1 className="font-display font-bold text-xl sm:text-2xl">
              {isAdminAuthenticated ? `Store Management` : 'Admin Portal Login'}
            </h1>
            {isAdminAuthenticated && (
              <p className="text-xs text-white/70 mt-0.5">Signed in as {adminEmail}</p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isAdminAuthenticated && (
            <button
              type="button"
              onClick={() => {
                void refreshCatalog();
                void loadAdminRecords();
                showToast('Store data refreshed.');
              }}
              className="h-10 px-3.5 rounded-xl border border-white/20 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-white/10 transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Refresh</span>
            </button>
          )}
          <Link
            to="/shop"
            className="h-10 px-4 rounded-xl bg-[#C7FF45] text-[#032C25] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#D8FF79] transition-colors"
          >
            <span>View Store</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
          {isAdminAuthenticated && (
            <button
              type="button"
              onClick={() => {
                void signOutAdmin();
                showToast('Signed out of Admin Console.');
              }}
              className="h-10 px-3.5 rounded-xl border border-white/20 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-red-500/20 hover:border-red-400/40 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );

  // ADMIN LOGIN SCREEN
  if (!isAdminAuthenticated) {
    return (
      <div className="bg-[#F5F7F3] min-h-screen pb-20">
        {AdminHeader}
        <div className="max-w-md mx-auto px-4 py-12">
          <div className="bg-white rounded-3xl p-7 sm:p-8 border border-[#032C25]/10 shadow-sm space-y-6">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-2xl bg-[#032C25] text-[#C7FF45] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display font-bold text-xl text-[#032C25]">Admin Sign In</h2>
                <p className="text-xs text-[#4E635E] mt-1">
                  Enter your store administrator credentials to manage products, orders, categories, and settings.
                </p>
              </div>
            </div>

            {isDefaultAdminCredentials && (
              <div className="p-4 rounded-2xl bg-[#F5F7F3] border border-[#032C25]/15 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wide text-[#064438]">
                    Default Admin Login
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setLoginEmail('admin@mikstore.com');
                      setLoginPassword('admin123');
                      setLoginError(null);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-[#032C25] text-[#C7FF45] text-[11px] font-bold hover:bg-[#064438]"
                  >
                    Fill Credentials
                  </button>
                </div>
                <div className="text-xs text-[#032C25] space-y-0.5 font-mono">
                  <div>Email: admin@mikstore.com</div>
                  <div>Password: admin123</div>
                </div>
                <p className="text-[11px] text-[#4E635E]">
                  You can update this email and password anytime inside Admin Settings.
                </p>
              </div>
            )}

            {loginError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{loginError}</span>
              </div>
            )}

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setLoginError(null);
                setLoginBusy(true);
                try {
                  await signInAdmin(loginEmail, loginPassword);
                  showToast('Welcome to MIK STORE Admin Console.');
                } catch (err) {
                  setLoginError(err instanceof Error ? err.message : 'Sign in failed.');
                } finally {
                  setLoginBusy(false);
                }
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-xs font-semibold text-[#032C25] mb-1.5">Admin Email</label>
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="admin@mikstore.com"
                  className="w-full h-11 px-3.5 rounded-xl bg-[#F5F7F3] border border-[#032C25]/15 text-sm text-[#032C25] focus:outline-none focus:border-[#032C25]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#032C25] mb-1.5">Password</label>
                <div className="relative">
                  <input
                    type={showLoginPassword ? 'text' : 'password'}
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full h-11 ps-3.5 pe-11 rounded-xl bg-[#F5F7F3] border border-[#032C25]/15 text-sm text-[#032C25] focus:outline-none focus:border-[#032C25]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword((v) => !v)}
                    aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                    className="absolute top-1/2 -translate-y-1/2 end-3 text-[#4E635E] hover:text-[#032C25]"
                  >
                    {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loginBusy}
                className="w-full h-11 rounded-xl bg-[#C7FF45] text-[#032C25] font-display font-bold text-sm hover:bg-[#D8FF79] transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {loginBusy && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Sign In to Admin Panel</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  const tabs: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }>; badge?: number }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'products', label: 'Products', icon: Package, badge: products.length },
    { id: 'categories', label: 'Categories', icon: FolderKanban, badge: categories.length },
    { id: 'orders', label: 'Orders', icon: ShoppingBag, badge: orders.length },
    { id: 'customers', label: 'Customers', icon: Users, badge: customerRows.length },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <div className="bg-[#F5F7F3] min-h-screen pb-20">
      {AdminHeader}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* Responsive Tab Navigation */}
        <div className="bg-white rounded-2xl p-2 border border-[#032C25]/10 flex overflow-x-auto gap-1.5">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#032C25] text-[#C7FF45]'
                    : 'text-[#4E635E] hover:bg-[#F5F7F3] hover:text-[#032C25]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
                {tab.badge !== undefined && (
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold tabular-nums ${
                      active ? 'bg-[#C7FF45]/20 text-[#C7FF45]' : 'bg-[#F5F7F3] text-[#032C25]'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {adminError && (
          <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{adminError}</span>
          </div>
        )}

        {/* 1. OVERVIEW TAB */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white rounded-2xl p-5 border border-[#032C25]/10">
                <div className="text-xs text-[#4E635E]">Net Order Revenue</div>
                <div className="font-display font-extrabold text-xl sm:text-2xl text-[#032C25] mt-1 tabular-nums">
                  {formatPKR(metrics.totalRevenue, language)}
                </div>
                <div className="text-[11px] text-[#064438] mt-1">Excluding cancelled orders</div>
              </div>

              <div className="bg-white rounded-2xl p-5 border border-[#032C25]/10">
                <div className="text-xs text-[#4E635E]">Orders</div>
                <div className="font-display font-extrabold text-xl sm:text-2xl text-[#032C25] mt-1 tabular-nums">
                  {loadingAdminData ? '...' : metrics.ordersCount}
                </div>
                <div className="text-[11px] text-[#4E635E] mt-1 tabular-nums">
                  {metrics.pendingOrdersCount} active to process
                </div>
              </div>

              <div className="bg-white rounded-2xl p-5 border border-[#032C25]/10">
                <div className="text-xs text-[#4E635E]">Catalog Products</div>
                <div className="font-display font-extrabold text-xl sm:text-2xl text-[#032C25] mt-1 tabular-nums">
                  {metrics.productsCount}
                </div>
                <div className="text-[11px] text-amber-700 font-semibold mt-1 tabular-nums">
                  {metrics.lowStockCount} low stock items
                </div>
              </div>

              <div className="bg-white rounded-2xl p-5 border border-[#032C25]/10">
                <div className="text-xs text-[#4E635E]">Customers</div>
                <div className="font-display font-extrabold text-xl sm:text-2xl text-[#032C25] mt-1 tabular-nums">
                  {loadingAdminData ? '...' : metrics.customersCount}
                </div>
                <div className="text-[11px] text-[#4E635E] mt-1">{categories.length} departments</div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-2xl p-6 border border-[#032C25]/10 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display font-bold text-base text-[#032C25]">Recent Customer Orders</h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('orders')}
                    className="text-xs font-semibold text-[#064438] hover:underline"
                  >
                    Manage All Orders
                  </button>
                </div>
                {orders.length === 0 ? (
                  <p className="text-xs text-[#4E635E] py-4">
                    No orders received yet. New customer orders appear here automatically.
                  </p>
                ) : (
                  <div className="divide-y divide-[#032C25]/10">
                    {orders.slice(0, 6).map((ord) => (
                      <div key={ord.orderNumber} className="py-3 flex items-center justify-between gap-3 text-xs">
                        <div className="min-w-0">
                          <div className="font-mono font-bold text-[#032C25]">{ord.orderNumber}</div>
                          <div className="text-[#4E635E] truncate">
                            {ord.customer.fullName} · {ord.customer.city}
                          </div>
                        </div>
                        <div className="text-end shrink-0 flex items-center gap-3">
                          <div>
                            <div className="font-bold text-[#032C25] tabular-nums">
                              {formatPKR(ord.total, language)}
                            </div>
                            <span
                              className={`inline-block mt-0.5 px-2 py-0.5 rounded border text-[10px] font-bold ${
                                STATUS_BADGE_CLASSES[ord.status]
                              }`}
                            >
                              {ord.status}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setExpandedOrderId(ord.id || ord.orderNumber);
                              setActiveTab('orders');
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-[#F5F7F3] text-[#032C25] font-semibold hover:bg-[#C7FF45]"
                          >
                            View
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-white rounded-2xl p-6 border border-[#032C25]/10 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display font-bold text-base text-[#032C25]">Low Stock Inventory Alerts</h2>
                  <button
                    type="button"
                    onClick={() => {
                      setProdStockFilter('low_stock');
                      setActiveTab('products');
                    }}
                    className="text-xs font-semibold text-[#064438] hover:underline"
                  >
                    Filter Low Stock
                  </button>
                </div>
                {products.filter((p) => p.stockCount <= 10).length === 0 ? (
                  <p className="text-xs text-[#4E635E] py-4">All products are well stocked.</p>
                ) : (
                  <div className="divide-y divide-[#032C25]/10">
                    {products
                      .filter((p) => p.stockCount <= 10)
                      .slice(0, 6)
                      .map((p) => (
                        <div key={p.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                          <span className="font-semibold text-[#032C25] truncate">{p.name}</span>
                          <div className="flex items-center gap-2.5 shrink-0">
                            <span
                              className={`font-bold tabular-nums ${
                                p.stockCount === 0 ? 'text-red-600' : 'text-amber-700'
                              }`}
                            >
                              {p.stockCount} left
                            </span>
                            <button
                              type="button"
                              onClick={() => openEditProductModal(p)}
                              className="px-2.5 py-1 rounded-lg border border-[#032C25]/15 text-[#032C25] font-semibold hover:bg-[#032C25] hover:text-[#C7FF45]"
                            >
                              Restock
                            </button>
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* 2. PRODUCTS TAB */}
        {activeTab === 'products' && (
          <div className="bg-white rounded-3xl p-5 sm:p-6 border border-[#032C25]/10 space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5 flex-1">
                <div className="relative flex-1 min-w-[200px] max-w-sm">
                  <Search className="w-4 h-4 text-[#4E635E] absolute top-1/2 -translate-y-1/2 start-3" />
                  <input
                    type="text"
                    value={prodSearch}
                    onChange={(e) => setProdSearch(e.target.value)}
                    placeholder="Search products, brands, or slug..."
                    className="w-full h-10 ps-9 pe-3 rounded-xl bg-[#F5F7F3] border border-[#032C25]/15 text-xs"
                  />
                </div>
                <select
                  value={prodCatFilter}
                  onChange={(e) => setProdCatFilter(e.target.value)}
                  className="h-10 px-3 rounded-xl bg-[#F5F7F3] border border-[#032C25]/15 text-xs font-medium"
                >
                  <option value="all">All Categories</option>
                  {categories.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <select
                  value={prodStockFilter}
                  onChange={(e) =>
                    setProdStockFilter(
                      e.target.value as 'all' | 'in_stock' | 'low_stock' | 'out_of_stock'
                    )
                  }
                  className="h-10 px-3 rounded-xl bg-[#F5F7F3] border border-[#032C25]/15 text-xs font-medium"
                >
                  <option value="all">All Stock Levels</option>
                  <option value="in_stock">In Stock</option>
                  <option value="low_stock">Low Stock (1-10)</option>
                  <option value="out_of_stock">Out of Stock</option>
                </select>
              </div>

              <button
                type="button"
                onClick={openNewProductModal}
                className="h-10 px-4 rounded-xl bg-[#C7FF45] text-[#032C25] font-display font-bold text-xs inline-flex items-center justify-center gap-1.5 hover:bg-[#D8FF79] shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Add Product</span>
              </button>
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-start text-xs">
                <thead>
                  <tr className="border-b border-[#032C25]/10 text-[#4E635E]">
                    <th className="py-3 pe-4 text-start font-semibold">Product</th>
                    <th className="py-3 px-3 text-start font-semibold">Category</th>
                    <th className="py-3 px-3 text-end font-semibold">Price (PKR)</th>
                    <th className="py-3 px-3 text-end font-semibold">Stock</th>
                    <th className="py-3 ps-3 text-end font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#032C25]/10">
                  {filteredProducts.map((prod) => (
                    <tr key={prod.id} className="hover:bg-[#F5F7F3]/60">
                      <td className="py-3 pe-4">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-10 rounded-lg overflow-hidden bg-[#F5F7F3] shrink-0">
                            <ProductVisual
                              image={prod.image}
                              svgKind={prod.svgKind}
                              accentHex={prod.accentHex}
                              alt={prod.name}
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="font-semibold text-[#032C25] truncate max-w-[260px]">
                              {prod.name}
                            </div>
                            <div className="text-[11px] text-[#4E635E]">{prod.brand}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-[#4E635E]">{prod.categorySlug}</td>
                      <td className="py-3 px-3 text-end font-bold tabular-nums text-[#032C25]">
                        {formatPKR(prod.price, 'en')}
                      </td>
                      <td className="py-3 px-3 text-end tabular-nums">
                        <span
                          className={`font-semibold ${
                            !prod.inStock || prod.stockCount === 0
                              ? 'text-red-600'
                              : prod.stockCount <= 10
                              ? 'text-amber-700'
                              : 'text-[#064438]'
                          }`}
                        >
                          {prod.stockCount}
                        </span>
                      </td>
                      <td className="py-3 ps-3 text-end">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditProductModal(prod)}
                            className="p-2 rounded-lg border border-[#032C25]/15 text-[#032C25] hover:bg-[#032C25] hover:text-[#C7FF45]"
                            aria-label="Edit product"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          {confirmDeleteProdId === prod.id ? (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => void handleDeleteProduct(prod.id)}
                                className="px-2 py-1 rounded bg-red-600 text-white text-[11px] font-bold"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteProdId(null)}
                                className="px-2 py-1 rounded bg-[#F5F7F3] text-[#032C25] text-[11px]"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteProdId(prod.id)}
                              className="p-2 rounded-lg border border-red-200 text-red-600 hover:bg-red-50"
                              aria-label="Delete product"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden space-y-3">
              {filteredProducts.map((prod) => (
                <div
                  key={prod.id}
                  className="p-4 rounded-2xl bg-[#F5F7F3] border border-[#032C25]/10 space-y-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-16 h-14 rounded-xl overflow-hidden bg-white shrink-0">
                      <ProductVisual
                        image={prod.image}
                        svgKind={prod.svgKind}
                        accentHex={prod.accentHex}
                        alt={prod.name}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-sm text-[#032C25] truncate">{prod.name}</div>
                      <div className="text-xs text-[#4E635E]">
                        {prod.brand} · {prod.categorySlug}
                      </div>
                      <div className="flex items-center gap-3 mt-1 text-xs">
                        <span className="font-bold text-[#032C25] tabular-nums">
                          {formatPKR(prod.price, 'en')}
                        </span>
                        <span
                          className={`font-semibold tabular-nums ${
                            prod.stockCount === 0
                              ? 'text-red-600'
                              : prod.stockCount <= 10
                              ? 'text-amber-700'
                              : 'text-[#064438]'
                          }`}
                        >
                          Stock: {prod.stockCount}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#032C25]/10">
                    <button
                      type="button"
                      onClick={() => openEditProductModal(prod)}
                      className="px-3.5 py-2 rounded-xl bg-white border border-[#032C25]/15 text-xs font-semibold text-[#032C25] inline-flex items-center gap-1.5"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                    {confirmDeleteProdId === prod.id ? (
                      <div className="inline-flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => void handleDeleteProduct(prod.id)}
                          className="px-3 py-2 rounded-xl bg-red-600 text-white text-xs font-bold"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteProdId(null)}
                          className="px-3 py-2 rounded-xl bg-white text-xs"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteProdId(prod.id)}
                        className="px-3.5 py-2 rounded-xl border border-red-200 bg-white text-xs font-semibold text-red-600 inline-flex items-center gap-1.5"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {filteredProducts.length === 0 && (
              <p className="text-center text-sm text-[#4E635E] py-8">
                No products match your search or filter criteria.
              </p>
            )}
          </div>
        )}

        {/* 3. CATEGORIES TAB */}
        {activeTab === 'categories' && (
          <div className="bg-white rounded-3xl p-5 sm:p-6 border border-[#032C25]/10 space-y-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display font-bold text-lg text-[#032C25]">Store Categories</h2>
              <button
                type="button"
                onClick={() =>
                  setEditingCategory({
                    slug: '',
                    name: '',
                    nameUr: '',
                    tagline: '',
                    taglineUr: '',
                    image: '',
                    svgKind: 'laptop',
                    itemCount: 0,
                    sortOrder: categories.length + 1,
                  })
                }
                className="h-10 px-4 rounded-xl bg-[#C7FF45] text-[#032C25] font-display font-bold text-xs inline-flex items-center gap-1.5 hover:bg-[#D8FF79]"
              >
                <Plus className="w-4 h-4" />
                <span>Add Category</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {categories.map((cat) => (
                <div
                  key={cat.slug}
                  className="p-4 rounded-2xl bg-[#F5F7F3] border border-[#032C25]/10 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-16 h-14 rounded-xl overflow-hidden bg-white shrink-0">
                      <ProductVisual
                        image={cat.image}
                        svgKind={cat.svgKind}
                        accentHex="#064438"
                        alt={cat.name}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between text-[11px] text-[#4E635E]">
                        <span className="font-mono truncate">{cat.slug}</span>
                        <span className="tabular-nums font-semibold shrink-0 ms-2">
                          {products.filter((p) => p.categorySlug === cat.slug).length} items
                        </span>
                      </div>
                      <h3 className="font-display font-bold text-base text-[#032C25] mt-0.5 truncate">
                        {cat.name}
                      </h3>
                      <p className="text-xs text-[#4E635E] mt-0.5 line-clamp-2">{cat.tagline}</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#032C25]/10">
                    <button
                      type="button"
                      onClick={() => setEditingCategory({ ...cat })}
                      className="px-3 py-1.5 rounded-lg bg-white border border-[#032C25]/15 text-xs font-semibold text-[#032C25]"
                    >
                      Edit
                    </button>
                    {confirmDeleteCatSlug === cat.slug ? (
                      <div className="inline-flex gap-1">
                        <button
                          type="button"
                          onClick={() => void handleDeleteCategory(cat.slug)}
                          className="px-2.5 py-1.5 rounded-lg bg-red-600 text-white text-xs font-bold"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteCatSlug(null)}
                          className="px-2.5 py-1.5 rounded-lg bg-white text-xs"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteCatSlug(cat.slug)}
                        className="px-3 py-1.5 rounded-lg border border-red-200 bg-white text-xs font-semibold text-red-600"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 4. ORDERS TAB */}
        {activeTab === 'orders' && (
          <div className="bg-white rounded-3xl p-5 sm:p-6 border border-[#032C25]/10 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="font-display font-bold text-lg text-[#032C25]">Customer Orders</h2>
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative flex-1 min-w-[190px]">
                  <Search className="w-4 h-4 text-[#4E635E] absolute top-1/2 -translate-y-1/2 start-3" />
                  <input
                    type="text"
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder="Order #, name, phone, city..."
                    className="w-full h-10 ps-9 pe-3 rounded-xl bg-[#F5F7F3] border border-[#032C25]/15 text-xs"
                  />
                </div>
                <select
                  value={orderStatusFilter}
                  onChange={(e) => setOrderStatusFilter(e.target.value)}
                  className="h-10 px-3 rounded-xl bg-[#F5F7F3] border border-[#032C25]/15 text-xs font-semibold"
                >
                  <option value="all">All Statuses</option>
                  {ORDER_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {filteredOrders.length === 0 ? (
              <p className="text-sm text-[#4E635E] py-6 text-center">No matching orders found.</p>
            ) : (
              <div className="space-y-3">
                {filteredOrders.map((ord) => {
                  const keyId = ord.id || ord.orderNumber;
                  const expanded = expandedOrderId === keyId;
                  const customerWa = formatWaNumber(ord.customer.phone);
                  const customerWaHref = customerWa
                    ? `https://wa.me/${customerWa}?text=${encodeURIComponent(
                        `Assalam-o-Alaikum ${ord.customer.fullName}, regarding your MIK STORE order ${ord.orderNumber} (Total: PKR ${ord.total.toLocaleString('en-PK')}).`
                      )}`
                    : null;

                  return (
                    <div
                      key={keyId}
                      className="p-4 rounded-2xl bg-[#F5F7F3] border border-[#032C25]/10 space-y-3"
                    >
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono font-bold text-sm text-[#032C25]">
                              {ord.orderNumber}
                            </span>
                            <span className="text-xs text-[#4E635E]">· {ord.createdAt}</span>
                            <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-white text-[#032C25] border border-[#032C25]/10">
                              {ord.paymentMethod === 'card' ? 'Card' : 'COD'}
                            </span>
                            <span
                              className={`text-[11px] font-bold px-2 py-0.5 rounded border ${
                                STATUS_BADGE_CLASSES[ord.status]
                              }`}
                            >
                              {ord.status}
                            </span>
                          </div>
                          <div className="text-xs text-[#4E635E]">
                            {ord.customer.fullName} · {ord.customer.phone} · {ord.customer.city},{' '}
                            {ord.customer.province}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-sm text-[#032C25] tabular-nums me-2">
                            {formatPKR(ord.total, 'en')}
                          </span>
                          <select
                            aria-label="Order status"
                            value={ord.status}
                            onChange={async (e) => {
                              const nextStatus = e.target.value as OrderStatus;
                              try {
                                await adminSaveOrderUpdate(
                                  ord.orderNumber,
                                  ord.id,
                                  nextStatus,
                                  ord.paymentStatus || 'pending'
                                );
                                await loadAdminRecords();
                                showToast(`Order ${ord.orderNumber} updated to ${nextStatus}.`);
                              } catch (err) {
                                showToast(err instanceof Error ? err.message : 'Update failed.');
                              }
                            }}
                            className="h-9 px-2.5 rounded-lg bg-white border border-[#032C25]/15 text-xs font-semibold"
                          >
                            {ORDER_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>

                          <select
                            aria-label="Payment status"
                            value={ord.paymentStatus || 'pending'}
                            onChange={async (e) => {
                              const nextPay = e.target.value as PaymentStatus;
                              try {
                                await adminSaveOrderUpdate(
                                  ord.orderNumber,
                                  ord.id,
                                  ord.status,
                                  nextPay
                                );
                                await loadAdminRecords();
                                showToast('Payment status updated.');
                              } catch (err) {
                                showToast(err instanceof Error ? err.message : 'Update failed.');
                              }
                            }}
                            className="h-9 px-2.5 rounded-lg bg-white border border-[#032C25]/15 text-xs font-semibold"
                          >
                            {PAYMENT_STATUSES.map((ps) => (
                              <option key={ps} value={ps}>
                                {ps}
                              </option>
                            ))}
                          </select>

                          {customerWaHref && (
                            <a
                              href={customerWaHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="h-9 px-3 rounded-lg bg-[#25D366] text-[#032C25] text-xs font-bold inline-flex items-center gap-1.5"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                              <span className="hidden sm:inline">WhatsApp</span>
                            </a>
                          )}

                          <button
                            type="button"
                            onClick={() => setExpandedOrderId(expanded ? null : keyId)}
                            className="h-9 px-3 rounded-lg bg-[#032C25] text-[#C7FF45] text-xs font-semibold"
                          >
                            {expanded ? 'Hide' : 'Details'}
                          </button>
                        </div>
                      </div>

                      {expanded && (
                        <div className="pt-3 border-t border-[#032C25]/10 text-xs space-y-2.5">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[#4E635E]">
                            <div>
                              <strong>Address:</strong> {ord.customer.address}{' '}
                              {ord.customer.postalCode ? `(${ord.customer.postalCode})` : ''}
                            </div>
                            {ord.customer.email && (
                              <div>
                                <strong>Email:</strong> {ord.customer.email}
                              </div>
                            )}
                          </div>
                          <div className="bg-white rounded-xl p-3 space-y-1.5 border border-[#032C25]/10">
                            {ord.items.map((it, idx) => (
                              <div key={`${it.productId}-${idx}`} className="flex justify-between gap-3">
                                <span>
                                  {it.name} × {it.quantity}{' '}
                                  {(it.selectedColor || it.selectedSize) &&
                                    `(${[it.selectedColor, it.selectedSize].filter(Boolean).join(', ')})`}
                                </span>
                                <span className="font-semibold tabular-nums shrink-0">
                                  {formatPKR(it.price * it.quantity, 'en')}
                                </span>
                              </div>
                            ))}
                            <div className="pt-2 border-t border-[#032C25]/10 flex flex-wrap justify-between gap-3 text-[#4E635E]">
                              <span>
                                Subtotal: {formatPKR(ord.subtotal, 'en')} · Shipping:{' '}
                                {ord.shipping === 0 ? 'Free' : formatPKR(ord.shipping, 'en')}
                                {ord.discount > 0 ? ` · Discount: -${formatPKR(ord.discount, 'en')}` : ''}
                              </span>
                              <span className="font-bold text-[#032C25]">
                                Total: {formatPKR(ord.total, 'en')}
                              </span>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* 5. CUSTOMERS TAB */}
        {activeTab === 'customers' && (
          <div className="bg-white rounded-3xl p-5 sm:p-6 border border-[#032C25]/10 space-y-4">
            <h2 className="font-display font-bold text-lg text-[#032C25]">Customers</h2>
            {customerRows.length === 0 ? (
              <p className="text-sm text-[#4E635E] py-6 text-center">
                No customer records yet. Customers appear here when they register or place orders.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-[#032C25]/10 text-[#4E635E]">
                      <th className="py-3 text-start font-semibold">Name</th>
                      <th className="py-3 text-start font-semibold">Email / Phone</th>
                      <th className="py-3 text-start font-semibold">City</th>
                      <th className="py-3 text-end font-semibold">Orders</th>
                      <th className="py-3 text-end font-semibold">Total Spent</th>
                      {hasSupabaseAdminJwt && <th className="py-3 text-end font-semibold">Role</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#032C25]/10">
                    {customerRows.map((c) => (
                      <tr key={c.id || c.email}>
                        <td className="py-3 font-semibold text-[#032C25]">{c.fullName || '—'}</td>
                        <td className="py-3 text-[#4E635E]">
                          <div>{c.email}</div>
                          {c.phone && <div className="tabular-nums">{c.phone}</div>}
                        </td>
                        <td className="py-3 text-[#4E635E]">
                          {c.city || '—'}
                          {c.province ? `, ${c.province}` : ''}
                        </td>
                        <td className="py-3 text-end font-semibold tabular-nums">{c.orderCount}</td>
                        <td className="py-3 text-end font-bold text-[#032C25] tabular-nums">
                          {formatPKR(c.totalSpent, 'en')}
                        </td>
                        {hasSupabaseAdminJwt && (
                          <td className="py-3 text-end">
                            <select
                              value={c.role}
                              disabled={c.id === user.id}
                              onChange={async (e) => {
                                if (!c.id) return;
                                try {
                                  await adminUpdateCustomerRole(
                                    c.id,
                                    e.target.value as 'customer' | 'admin'
                                  );
                                  await loadAdminRecords();
                                  showToast('Customer role updated.');
                                } catch (err) {
                                  showToast(err instanceof Error ? err.message : 'Role update failed.');
                                }
                              }}
                              className="h-8 px-2 rounded-lg bg-[#F5F7F3] border border-[#032C25]/15 text-xs font-semibold"
                            >
                              <option value="customer">customer</option>
                              <option value="admin">admin</option>
                            </select>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* 6. SETTINGS TAB */}
        {activeTab === 'settings' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Storefront Settings Form */}
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setSavingSettings(true);
                try {
                  await adminSaveStoreSettings(settingsForm);
                  showToast('Store settings saved.');
                } catch (err) {
                  showToast(err instanceof Error ? err.message : 'Unable to save settings.');
                } finally {
                  setSavingSettings(false);
                }
              }}
              className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-8 border border-[#032C25]/10 space-y-5"
            >
              <h2 className="font-display font-bold text-lg text-[#032C25]">Storefront & Checkout Settings</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#032C25] mb-1">Store Name</label>
                  <input
                    type="text"
                    value={settingsForm.storeName}
                    onChange={(e) => setSettingsForm({ ...settingsForm, storeName: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl bg-[#F5F7F3] border border-[#032C25]/15 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#032C25] mb-1">
                    WhatsApp Number (923...)
                  </label>
                  <input
                    type="text"
                    value={settingsForm.whatsappNumber}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, whatsappNumber: e.target.value })
                    }
                    className="w-full h-10 px-3 rounded-xl bg-[#F5F7F3] border border-[#032C25]/15 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#032C25] mb-1">Support Email</label>
                  <input
                    type="email"
                    value={settingsForm.supportEmail}
                    onChange={(e) => setSettingsForm({ ...settingsForm, supportEmail: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl bg-[#F5F7F3] border border-[#032C25]/15 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#032C25] mb-1">
                    Free Shipping Threshold (PKR)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={settingsForm.freeShippingThreshold}
                    onChange={(e) =>
                      setSettingsForm({
                        ...settingsForm,
                        freeShippingThreshold: Number(e.target.value),
                      })
                    }
                    className="w-full h-10 px-3 rounded-xl bg-[#F5F7F3] border border-[#032C25]/15 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#032C25] mb-1">
                    Flat Shipping Fee (PKR)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={settingsForm.flatShippingFee}
                    onChange={(e) =>
                      setSettingsForm({
                        ...settingsForm,
                        flatShippingFee: Number(e.target.value),
                      })
                    }
                    className="w-full h-10 px-3 rounded-xl bg-[#F5F7F3] border border-[#032C25]/15 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#032C25] mb-1">
                    Top Announcement Bar (English, optional)
                  </label>
                  <input
                    type="text"
                    value={settingsForm.announcementEn}
                    placeholder="e.g. Free delivery on orders above PKR 10,000"
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, announcementEn: e.target.value })
                    }
                    className="w-full h-10 px-3 rounded-xl bg-[#F5F7F3] border border-[#032C25]/15 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#032C25] mb-1">
                    Top Announcement Bar (Urdu, optional)
                  </label>
                  <input
                    type="text"
                    value={settingsForm.announcementUr}
                    placeholder="مثلاً 10,000 روپے سے زائد آرڈر پر مفت ترسیل"
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, announcementUr: e.target.value })
                    }
                    className="w-full h-10 px-3 rounded-xl bg-[#F5F7F3] border border-[#032C25]/15 text-xs"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-6 pt-1">
                <label className="flex items-center gap-2 text-xs font-semibold text-[#032C25]">
                  <input
                    type="checkbox"
                    checked={settingsForm.codEnabled}
                    onChange={(e) => setSettingsForm({ ...settingsForm, codEnabled: e.target.checked })}
                    className="w-4 h-4 accent-[#032C25]"
                  />
                  <span>Enable Cash on Delivery (COD)</span>
                </label>
                <label className="flex items-center gap-2 text-xs font-semibold text-[#032C25]">
                  <input
                    type="checkbox"
                    checked={settingsForm.cardGatewayEnabled}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, cardGatewayEnabled: e.target.checked })
                    }
                    className="w-4 h-4 accent-[#032C25]"
                  />
                  <span>Enable Online Card Payment Option</span>
                </label>
              </div>

              <button
                type="submit"
                disabled={savingSettings}
                className="px-6 py-3 rounded-xl bg-[#C7FF45] text-[#032C25] font-display font-bold text-sm hover:bg-[#D8FF79] inline-flex items-center gap-2"
              >
                {savingSettings ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-4 h-4" />
                )}
                <span>Save Store Settings</span>
              </button>
            </form>

            {/* Right Column: Admin Login Credentials + Cloud Sync */}
            <div className="lg:col-span-5 space-y-6">
              {/* Change Admin Email & Password */}
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setCredFeedback(null);
                  if (credNewPassword && credNewPassword !== credConfirmPassword) {
                    setCredFeedback({ type: 'err', text: 'New passwords do not match.' });
                    return;
                  }
                  setSavingCredentials(true);
                  try {
                    await changeAdminCredentials(
                      credCurrentPassword,
                      credNewEmail,
                      credNewPassword
                    );
                    setCredCurrentPassword('');
                    setCredNewPassword('');
                    setCredConfirmPassword('');
                    setCredFeedback({
                      type: 'ok',
                      text: 'Admin email & password updated successfully.',
                    });
                    showToast('Admin credentials updated.');
                  } catch (err) {
                    setCredFeedback({
                      type: 'err',
                      text: err instanceof Error ? err.message : 'Unable to update credentials.',
                    });
                  } finally {
                    setSavingCredentials(false);
                  }
                }}
                className="bg-white rounded-3xl p-6 sm:p-7 border border-[#032C25]/10 space-y-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-[#032C25] text-[#C7FF45] flex items-center justify-center">
                      <KeyRound className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="font-display font-bold text-base text-[#032C25]">
                        Change Admin Email & Password
                      </h3>
                      <p className="text-[11px] text-[#4E635E]">
                        Update your Admin Portal sign-in details
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowCredPasswords((v) => !v)}
                    className="text-xs font-semibold text-[#064438] hover:underline"
                  >
                    {showCredPasswords ? 'Hide' : 'Show'}
                  </button>
                </div>

                {credFeedback && (
                  <div
                    className={`p-3 rounded-xl text-xs border ${
                      credFeedback.type === 'ok'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                        : 'bg-red-50 border-red-200 text-red-800'
                    }`}
                  >
                    {credFeedback.text}
                  </div>
                )}

                <div className="space-y-3 text-xs">
                  <div>
                    <label className="block font-semibold text-[#032C25] mb-1">
                      Current Password *
                    </label>
                    <input
                      type={showCredPasswords ? 'text' : 'password'}
                      required={!hasSupabaseAdminJwt}
                      value={credCurrentPassword}
                      onChange={(e) => setCredCurrentPassword(e.target.value)}
                      placeholder="Enter current password"
                      className="w-full h-10 px-3 rounded-xl bg-[#F5F7F3] border border-[#032C25]/15 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#032C25] mb-1">
                      Admin Email *
                    </label>
                    <input
                      type="email"
                      required
                      value={credNewEmail}
                      onChange={(e) => setCredNewEmail(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl bg-[#F5F7F3] border border-[#032C25]/15 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#032C25] mb-1">
                      New Password (min 6 characters)
                    </label>
                    <input
                      type={showCredPasswords ? 'text' : 'password'}
                      minLength={6}
                      value={credNewPassword}
                      onChange={(e) => setCredNewPassword(e.target.value)}
                      placeholder="Leave blank to keep current password"
                      className="w-full h-10 px-3 rounded-xl bg-[#F5F7F3] border border-[#032C25]/15 text-sm"
                    />
                  </div>
                  {credNewPassword && (
                    <div>
                      <label className="block font-semibold text-[#032C25] mb-1">
                        Confirm New Password *
                      </label>
                      <input
                        type={showCredPasswords ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={credConfirmPassword}
                        onChange={(e) => setCredConfirmPassword(e.target.value)}
                        placeholder="Re-enter new password"
                        className="w-full h-10 px-3 rounded-xl bg-[#F5F7F3] border border-[#032C25]/15 text-sm"
                      />
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={savingCredentials}
                  className="w-full h-10 rounded-xl bg-[#032C25] text-[#C7FF45] font-display font-bold text-xs inline-flex items-center justify-center gap-2 hover:bg-[#064438]"
                >
                  {savingCredentials && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Update Email & Password</span>
                </button>
              </form>

              {/* Multi-Device Cloud Sync */}
              <div className="bg-white rounded-3xl p-6 border border-[#032C25]/10 space-y-4">
                <div className="flex items-start gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#F5F7F3] text-[#064438] flex items-center justify-center shrink-0">
                    <Cloud className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-display font-bold text-sm text-[#032C25]">
                      Cloud Store Sync
                    </h3>
                    <p className="text-[11px] text-[#4E635E] mt-0.5 leading-relaxed">
                      {hasSupabaseAdminJwt
                        ? `Connected as verified cloud owner (${user.email}). All edits sync live across every device.`
                        : 'Link a real verified email address here to sync your Admin catalog edits across all customer devices.'}
                    </p>
                  </div>
                </div>

                {hasSupabaseAdminJwt ? (
                  pendingCloudSyncCount > 0 ? (
                    <button
                      type="button"
                      disabled={cloudBusy}
                      onClick={async () => {
                        setCloudBusy(true);
                        try {
                          const synced = await syncOverridesToCloud();
                          showToast(`Synced ${synced} pending update(s) to cloud.`);
                        } catch (err) {
                          showToast(err instanceof Error ? err.message : 'Sync failed.');
                        } finally {
                          setCloudBusy(false);
                        }
                      }}
                      className="w-full h-10 rounded-xl bg-[#C7FF45] text-[#032C25] font-bold text-xs inline-flex items-center justify-center gap-2"
                    >
                      {cloudBusy && <Loader2 className="w-4 h-4 animate-spin" />}
                      <span>Push {pendingCloudSyncCount} Pending Edits to Cloud</span>
                    </button>
                  ) : (
                    <div className="text-xs font-semibold text-[#064438] flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>All store changes are synced with cloud database.</span>
                    </div>
                  )
                ) : (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      setCloudFeedback(null);
                      setCloudBusy(true);
                      try {
                        if (cloudMode === 'signup') {
                          const res = await signUpWithEmail(cloudEmail.trim(), cloudPassword, 'Store Owner');
                          if (res.needsEmailConfirmation) {
                            setCloudFeedback({
                              type: 'ok',
                              text: 'Verification email sent! Click the link in your inbox, then sign in here.',
                            });
                            setCloudMode('signin');
                          } else {
                            try {
                              await claimAdminAccess();
                            } catch {
                              // ignore if already claimed
                            }
                            setCloudFeedback({ type: 'ok', text: 'Cloud owner session connected.' });
                          }
                        } else {
                          await signInWithEmail(cloudEmail.trim(), cloudPassword);
                          try {
                            await claimAdminAccess();
                          } catch {
                            // ignore
                          }
                          setCloudFeedback({ type: 'ok', text: 'Cloud owner session connected.' });
                        }
                      } catch (err) {
                        setCloudFeedback({
                          type: 'err',
                          text: err instanceof Error ? err.message : 'Cloud link failed.',
                        });
                      } finally {
                        setCloudBusy(false);
                      }
                    }}
                    className="space-y-3 text-xs"
                  >
                    <div className="flex gap-1.5 p-1 bg-[#F5F7F3] rounded-xl">
                      <button
                        type="button"
                        onClick={() => setCloudMode('signup')}
                        className={`flex-1 py-1.5 rounded-lg font-semibold ${
                          cloudMode === 'signup' ? 'bg-[#032C25] text-[#C7FF45]' : 'text-[#4E635E]'
                        }`}
                      >
                        Register Owner Email
                      </button>
                      <button
                        type="button"
                        onClick={() => setCloudMode('signin')}
                        className={`flex-1 py-1.5 rounded-lg font-semibold ${
                          cloudMode === 'signin' ? 'bg-[#032C25] text-[#C7FF45]' : 'text-[#4E635E]'
                        }`}
                      >
                        Sign In Owner
                      </button>
                    </div>

                    {cloudFeedback && (
                      <div
                        className={`p-2.5 rounded-xl border ${
                          cloudFeedback.type === 'ok'
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                            : 'bg-red-50 border-red-200 text-red-800'
                        }`}
                      >
                        {cloudFeedback.text}
                      </div>
                    )}

                    <input
                      type="email"
                      required
                      value={cloudEmail}
                      onChange={(e) => setCloudEmail(e.target.value)}
                      placeholder="owner@gmail.com"
                      className="w-full h-10 px-3 rounded-xl bg-[#F5F7F3] border border-[#032C25]/15"
                    />
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={cloudPassword}
                      onChange={(e) => setCloudPassword(e.target.value)}
                      placeholder="Password (min 6 chars)"
                      className="w-full h-10 px-3 rounded-xl bg-[#F5F7F3] border border-[#032C25]/15"
                    />
                    <button
                      type="submit"
                      disabled={cloudBusy}
                      className="w-full h-10 rounded-xl border border-[#032C25] text-[#032C25] font-bold hover:bg-[#032C25] hover:text-[#C7FF45] transition-colors inline-flex items-center justify-center gap-2"
                    >
                      {cloudBusy && <Loader2 className="w-4 h-4 animate-spin" />}
                      <span>{cloudMode === 'signup' ? 'Verify Owner Email' : 'Connect Cloud Sync'}</span>
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* PRODUCT EDIT / ADD MODAL */}
      {editingProduct && (
        <div
          className="fixed inset-0 z-50 bg-[#032C25]/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setEditingProduct(null)}
        >
          <form
            onSubmit={handleSaveProduct}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 space-y-5 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#032C25]/10 pb-3">
              <h3 className="font-display font-bold text-lg text-[#032C25]">
                {products.some((p) => p.id === editingProduct.id) ? 'Edit Product' : 'Add New Product'}
              </h3>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="w-9 h-9 rounded-lg border border-[#032C25]/15 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-semibold text-[#032C25] mb-1">Product Name (English) *</label>
                <input
                  type="text"
                  required
                  value={editingProduct.name}
                  onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                  className="w-full h-10 px-3 rounded-xl bg-[#F5F7F3] border border-[#032C25]/15"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#032C25] mb-1">Product Name (Urdu)</label>
                <input
                  type="text"
                  value={editingProduct.nameUr}
                  onChange={(e) => setEditingProduct({ ...editingProduct, nameUr: e.target.value })}
                  className="w-full h-10 px-3 rounded-xl bg-[#F5F7F3] border border-[#032C25]/15"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#032C25] mb-1">Brand *</label>
                <input
                  type="text"
                  required
                  value={editingProduct.brand}
                  onChange={(e) => setEditingProduct({ ...editingProduct, brand: e.target.value })}
                  className="w-full h-10 px-3 rounded-xl bg-[#F5F7F3] border border-[#032C25]/15"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#032C25] mb-1">Category *</label>
                <select
                  value={editingProduct.categorySlug}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, categorySlug: e.target.value })
                  }
                  className="w-full h-10 px-3 rounded-xl bg-[#F5F7F3] border border-[#032C25]/15"
                >
                  {categories.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-[#032C25] mb-1">Price (PKR) *</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={editingProduct.price}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, price: Number(e.target.value) })
                  }
                  className="w-full h-10 px-3 rounded-xl bg-[#F5F7F3] border border-[#032C25]/15"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#032C25] mb-1">Stock Count *</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={editingProduct.stockCount}
                  onChange={(e) => {
                    const qty = Number(e.target.value);
                    setEditingProduct({
                      ...editingProduct,
                      stockCount: qty,
                      inStock: qty > 0,
                    });
                  }}
                  className="w-full h-10 px-3 rounded-xl bg-[#F5F7F3] border border-[#032C25]/15"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#032C25] mb-1">
                  Previous Price (Optional)
                </label>
                <input
                  type="number"
                  min={0}
                  value={editingProduct.previousPrice ?? ''}
                  onChange={(e) =>
                    setEditingProduct({
                      ...editingProduct,
                      previousPrice: e.target.value ? Number(e.target.value) : undefined,
                    })
                  }
                  className="w-full h-10 px-3 rounded-xl bg-[#F5F7F3] border border-[#032C25]/15"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#032C25] mb-1">
                  Discount % (Optional)
                </label>
                <input
                  type="number"
                  min={0}
                  max={95}
                  value={editingProduct.discountPercent ?? ''}
                  onChange={(e) =>
                    setEditingProduct({
                      ...editingProduct,
                      discountPercent: e.target.value ? Number(e.target.value) : undefined,
                    })
                  }
                  className="w-full h-10 px-3 rounded-xl bg-[#F5F7F3] border border-[#032C25]/15"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#032C25] mb-1">Slug (URL)</label>
                <input
                  type="text"
                  value={editingProduct.slug}
                  placeholder="auto-generated-from-name"
                  onChange={(e) => setEditingProduct({ ...editingProduct, slug: e.target.value })}
                  className="w-full h-10 px-3 rounded-xl bg-[#F5F7F3] border border-[#032C25]/15 font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#032C25] mb-1">Fallback Visual Icon</label>
                <select
                  value={editingProduct.svgKind}
                  onChange={(e) =>
                    setEditingProduct({
                      ...editingProduct,
                      svgKind: e.target.value as SvgProductKind,
                    })
                  }
                  className="w-full h-10 px-3 rounded-xl bg-[#F5F7F3] border border-[#032C25]/15"
                >
                  {SVG_KINDS.map((k) => (
                    <option key={k} value={k}>
                      {k}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Product Image Upload & Live Preview */}
            <div className="p-4 rounded-2xl bg-[#F5F7F3] border border-[#032C25]/10 space-y-3 text-xs">
              <div className="font-semibold text-[#032C25]">Product Images & Preview</div>
              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                <div className="w-24 h-20 rounded-xl overflow-hidden bg-white border border-[#032C25]/10 shrink-0">
                  <ProductVisual
                    image={editingProduct.image}
                    svgKind={editingProduct.svgKind}
                    accentHex={editingProduct.accentHex}
                    alt={editingProduct.name || 'Preview'}
                  />
                </div>
                <div className="flex-1 space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <label className="cursor-pointer px-4 py-2 rounded-xl bg-[#032C25] text-[#C7FF45] font-bold inline-flex items-center gap-2 hover:bg-[#064438]">
                      {uploadingImage ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <ImagePlus className="w-4 h-4" />
                      )}
                      <span>Upload Primary Image</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => void handleProductImageUpload(e, false)}
                        className="hidden"
                      />
                    </label>

                    <label className="cursor-pointer px-4 py-2 rounded-xl border border-[#032C25]/20 bg-white text-[#032C25] font-semibold inline-flex items-center gap-2">
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Gallery Image</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => void handleProductImageUpload(e, true)}
                        className="hidden"
                      />
                    </label>
                  </div>

                  <input
                    type="text"
                    value={editingProduct.image || ''}
                    placeholder="Paste primary image URL (https://...)"
                    onChange={(e) => setEditingProduct({ ...editingProduct, image: e.target.value })}
                    className="w-full h-9 px-3 rounded-lg bg-white border border-[#032C25]/15 font-mono"
                  />
                </div>
              </div>

              {(editingProduct.galleryUrls ?? []).length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {(editingProduct.galleryUrls ?? []).map((url, idx) => (
                    <div
                      key={`${url}-${idx}`}
                      className="relative w-16 h-14 rounded-lg overflow-hidden border border-[#032C25]/15 bg-white"
                    >
                      <img src={url} alt="" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() =>
                          setEditingProduct({
                            ...editingProduct,
                            galleryUrls: (editingProduct.galleryUrls ?? []).filter((_, i) => i !== idx),
                          })
                        }
                        aria-label="Remove gallery image"
                        className="absolute top-0.5 end-0.5 w-5 h-5 rounded-full bg-red-600 text-white flex items-center justify-center"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-2 text-xs">
              <div className="font-semibold text-[#032C25]">Storefront Collections</div>
              <div className="flex flex-wrap gap-3">
                {ALL_SECTIONS.map((sec) => {
                  const checked = editingProduct.sections.includes(sec.id);
                  return (
                    <label key={sec.id} className="inline-flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => {
                          const next = e.target.checked
                            ? [...editingProduct.sections, sec.id]
                            : editingProduct.sections.filter((s) => s !== sec.id);
                          setEditingProduct({ ...editingProduct, sections: next });
                        }}
                        className="accent-[#032C25]"
                      />
                      <span>{sec.label}</span>
                    </label>
                  );
                })}
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={Boolean(editingProduct.isNew)}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, isNew: e.target.checked })
                    }
                    className="accent-[#032C25]"
                  />
                  <span>Mark as New Badge</span>
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-semibold text-[#032C25] mb-1">Short Summary (EN)</label>
                <textarea
                  rows={2}
                  value={editingProduct.shortDescription}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, shortDescription: e.target.value })
                  }
                  className="w-full p-3 rounded-xl bg-[#F5F7F3] border border-[#032C25]/15"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#032C25] mb-1">Short Summary (UR)</label>
                <textarea
                  rows={2}
                  value={editingProduct.shortDescriptionUr}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, shortDescriptionUr: e.target.value })
                  }
                  className="w-full p-3 rounded-xl bg-[#F5F7F3] border border-[#032C25]/15"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#032C25] mb-1">Full Description (EN)</label>
                <textarea
                  rows={3}
                  value={editingProduct.description}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, description: e.target.value })
                  }
                  className="w-full p-3 rounded-xl bg-[#F5F7F3] border border-[#032C25]/15"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#032C25] mb-1">Full Description (UR)</label>
                <textarea
                  rows={3}
                  value={editingProduct.descriptionUr}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, descriptionUr: e.target.value })
                  }
                  className="w-full p-3 rounded-xl bg-[#F5F7F3] border border-[#032C25]/15"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-semibold text-[#032C25] mb-1">
                  Sizes (comma-separated, optional)
                </label>
                <input
                  type="text"
                  value={sizesInput}
                  onChange={(e) => setSizesInput(e.target.value)}
                  placeholder="e.g. S, M, L, XL"
                  className="w-full h-10 px-3 rounded-xl bg-[#F5F7F3] border border-[#032C25]/15"
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="font-semibold text-[#032C25]">Color Variants</span>
                  <button
                    type="button"
                    onClick={() =>
                      setEditingProduct({
                        ...editingProduct,
                        colors: [
                          ...(editingProduct.colors ?? []),
                          { name: 'Black', nameUr: 'سیاہ', hex: '#111827' },
                        ],
                      })
                    }
                    className="text-[11px] font-bold text-[#064438] hover:underline"
                  >
                    + Add Color
                  </button>
                </div>
                <div className="space-y-1.5">
                  {(editingProduct.colors ?? []).map((col, idx) => (
                    <div key={idx} className="flex items-center gap-1.5">
                      <input
                        type="color"
                        value={col.hex}
                        onChange={(e) => {
                          const next = [...(editingProduct.colors ?? [])];
                          next[idx] = { ...next[idx], hex: e.target.value };
                          setEditingProduct({ ...editingProduct, colors: next });
                        }}
                        className="w-8 h-8 rounded border border-[#032C25]/15 p-0.5 bg-white"
                      />
                      <input
                        type="text"
                        value={col.name}
                        onChange={(e) => {
                          const next = [...(editingProduct.colors ?? [])];
                          next[idx] = { ...next[idx], name: e.target.value };
                          setEditingProduct({ ...editingProduct, colors: next });
                        }}
                        placeholder="Color name"
                        className="flex-1 h-8 px-2.5 rounded-lg bg-[#F5F7F3] border border-[#032C25]/15"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setEditingProduct({
                            ...editingProduct,
                            colors: (editingProduct.colors ?? []).filter((_, i) => i !== idx),
                          })
                        }
                        className="p-1.5 text-red-600"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2 border-t border-[#032C25]/10">
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="px-5 py-2.5 rounded-xl border border-[#032C25]/15 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingProduct}
                className="px-6 py-2.5 rounded-xl bg-[#C7FF45] text-[#032C25] font-display font-bold text-xs inline-flex items-center gap-2 hover:bg-[#D8FF79]"
              >
                {savingProduct && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Save Product</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* CATEGORY EDIT / ADD MODAL */}
      {editingCategory && (
        <div
          className="fixed inset-0 z-50 bg-[#032C25]/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setEditingCategory(null)}
        >
          <form
            onSubmit={handleSaveCategory}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-2xl text-xs"
          >
            <div className="flex items-center justify-between border-b border-[#032C25]/10 pb-3">
              <h3 className="font-display font-bold text-base text-[#032C25]">
                {categories.some((c) => c.slug === editingCategory.slug)
                  ? 'Edit Category'
                  : 'Add Category'}
              </h3>
              <button
                type="button"
                onClick={() => setEditingCategory(null)}
                className="w-8 h-8 rounded-lg border border-[#032C25]/15 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-[#032C25] mb-1">Name (English) *</label>
                <input
                  type="text"
                  required
                  value={editingCategory.name}
                  onChange={(e) => setEditingCategory({ ...editingCategory, name: e.target.value })}
                  className="w-full h-10 px-3 rounded-xl bg-[#F5F7F3] border border-[#032C25]/15"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#032C25] mb-1">Name (Urdu)</label>
                <input
                  type="text"
                  value={editingCategory.nameUr}
                  onChange={(e) => setEditingCategory({ ...editingCategory, nameUr: e.target.value })}
                  className="w-full h-10 px-3 rounded-xl bg-[#F5F7F3] border border-[#032C25]/15"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#032C25] mb-1">Slug *</label>
                <input
                  type="text"
                  required
                  value={editingCategory.slug}
                  onChange={(e) => setEditingCategory({ ...editingCategory, slug: e.target.value })}
                  placeholder="e.g. home-office"
                  className="w-full h-10 px-3 rounded-xl bg-[#F5F7F3] border border-[#032C25]/15 font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#032C25] mb-1">Fallback Icon</label>
                <select
                  value={editingCategory.svgKind}
                  onChange={(e) =>
                    setEditingCategory({
                      ...editingCategory,
                      svgKind: e.target.value as SvgProductKind,
                    })
                  }
                  className="w-full h-10 px-3 rounded-xl bg-[#F5F7F3] border border-[#032C25]/15"
                >
                  {SVG_KINDS.map((k) => (
                    <option key={k} value={k}>
                      {k}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block font-semibold text-[#032C25] mb-1">Tagline (EN)</label>
              <input
                type="text"
                value={editingCategory.tagline}
                onChange={(e) => setEditingCategory({ ...editingCategory, tagline: e.target.value })}
                className="w-full h-10 px-3 rounded-xl bg-[#F5F7F3] border border-[#032C25]/15"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#032C25] mb-1">Tagline (UR)</label>
              <input
                type="text"
                value={editingCategory.taglineUr}
                onChange={(e) =>
                  setEditingCategory({ ...editingCategory, taglineUr: e.target.value })
                }
                className="w-full h-10 px-3 rounded-xl bg-[#F5F7F3] border border-[#032C25]/15"
              />
            </div>

            <div className="p-3.5 rounded-2xl bg-[#F5F7F3] border border-[#032C25]/10 space-y-2.5">
              <div className="font-semibold text-[#032C25]">Category Image</div>
              <div className="flex items-center gap-3">
                <div className="w-16 h-12 rounded-lg overflow-hidden bg-white shrink-0">
                  <ProductVisual
                    image={editingCategory.image}
                    svgKind={editingCategory.svgKind}
                    accentHex="#064438"
                    alt={editingCategory.name || 'Category'}
                  />
                </div>
                <label className="cursor-pointer px-3.5 py-2 rounded-xl bg-[#032C25] text-[#C7FF45] font-bold inline-flex items-center gap-1.5">
                  {uploadingCatImage ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <ImagePlus className="w-3.5 h-3.5" />
                  )}
                  <span>Upload Image</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => void handleCategoryImageUpload(e)}
                    className="hidden"
                  />
                </label>
              </div>
              <input
                type="text"
                value={editingCategory.image || ''}
                onChange={(e) => setEditingCategory({ ...editingCategory, image: e.target.value })}
                placeholder="Paste image URL (https://...)"
                className="w-full h-9 px-3 rounded-lg bg-white border border-[#032C25]/15 font-mono"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingCategory(null)}
                className="px-4 py-2 rounded-xl border border-[#032C25]/15 font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingCategory}
                className="px-5 py-2 rounded-xl bg-[#C7FF45] text-[#032C25] font-bold inline-flex items-center gap-1.5"
              >
                {savingCategory && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Save Category</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
