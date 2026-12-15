import { getProductStoragePublicUrl, supabase, SUPABASE_STORAGE_BUCKET } from './supabase';
import {
  Category,
  DbStatus,
  DemoOrder,
  DemoUser,
  OrderStatus,
  PaymentStatus,
  Product,
  ProductSection,
  StoreSettings,
  SvgProductKind,
  TrackedOrderSummary,
} from '../types/store';

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  id: 'default',
  storeName: 'MIK STORE',
  whatsappNumber: '923185333007',
  supportEmail: 'support@mikstore.pk',
  freeShippingThreshold: 10000,
  flatShippingFee: 350,
  codEnabled: true,
  cardGatewayEnabled: true,
  announcementEn: '',
  announcementUr: '',
};

export const ORDER_STATUS_UR: Record<OrderStatus, string> = {
  Confirmed: 'تصدیق شدہ',
  Preparing: 'تیاری کے مراحل میں',
  Dispatched: 'روانہ کر دیا گیا',
  Delivered: 'پہنچا دیا گیا',
  Cancelled: 'منسوخ شدہ',
};

function isSchemaMissingError(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  return (
    err.code === 'PGRST205' ||
    err.code === '42P01' ||
    Boolean(err.message && err.message.includes('schema cache'))
  );
}

/* eslint-disable @typescript-eslint/no-explicit-any */
function mapCategoryRow(row: any): Category {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    nameUr: row.name_ur,
    tagline: row.tagline ?? '',
    taglineUr: row.tagline_ur ?? '',
    image: row.image_url || undefined,
    svgKind: (row.svg_kind || 'laptop') as SvgProductKind,
    itemCount: 0,
    sortOrder: row.sort_order ?? 0,
  };
}

function mapProductRow(row: any): Product {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    nameUr: row.name_ur,
    brand: row.brand,
    categorySlug: row.category_slug,
    price: Number(row.price),
    previousPrice: row.previous_price !== null && row.previous_price !== undefined ? Number(row.previous_price) : undefined,
    discountPercent: row.discount_percent !== null && row.discount_percent !== undefined ? Number(row.discount_percent) : undefined,
    rating: Number(row.rating ?? 4.8),
    reviewCount: Number(row.review_count ?? 0),
    inStock: Boolean(row.in_stock),
    stockCount: Number(row.stock_count ?? 0),
    isNew: Boolean(row.is_new),
    popularityScore: Number(row.popularity_score ?? 80),
    sections: Array.isArray(row.sections) ? (row.sections as ProductSection[]) : [],
    shortDescription: row.short_description ?? '',
    shortDescriptionUr: row.short_description_ur ?? '',
    description: row.description ?? '',
    descriptionUr: row.description_ur ?? '',
    image: row.image_url || undefined,
    galleryUrls: Array.isArray(row.gallery_urls) ? row.gallery_urls : [],
    svgKind: (row.svg_kind || 'headphones') as SvgProductKind,
    accentHex: row.accent_hex || '#064438',
    colors: Array.isArray(row.colors) ? row.colors : [],
    sizes: Array.isArray(row.sizes) ? row.sizes : [],
    specs: Array.isArray(row.specs) ? row.specs : [],
    reviews: Array.isArray(row.reviews) ? row.reviews : [],
  };
}

function mapSettingsRow(row: any): StoreSettings {
  return {
    id: row.id ?? 'default',
    storeName: row.store_name ?? 'MIK STORE',
    whatsappNumber: row.whatsapp_number ?? '923185333007',
    supportEmail: row.support_email ?? 'support@mikstore.pk',
    freeShippingThreshold: Number(row.free_shipping_threshold ?? 10000),
    flatShippingFee: Number(row.flat_shipping_fee ?? 350),
    codEnabled: row.cod_enabled !== false,
    cardGatewayEnabled: row.card_gateway_enabled !== false,
    announcementEn: row.announcement_en ?? '',
    announcementUr: row.announcement_ur ?? '',
  };
}

function mapOrderRow(row: any): DemoOrder {
  const items = Array.isArray(row.order_items)
    ? row.order_items.map((it: any) => ({
        productId: it.product_id ?? '',
        name: it.product_name,
        nameUr: it.product_name_ur ?? it.product_name,
        price: Number(it.unit_price),
        quantity: Number(it.quantity),
        selectedColor: it.selected_color || undefined,
        selectedSize: it.selected_size || undefined,
      }))
    : [];

  return {
    id: row.id,
    orderNumber: row.order_number,
    createdAt: typeof row.created_at === 'string' ? row.created_at.slice(0, 10) : '',
    status: (row.status || 'Confirmed') as OrderStatus,
    statusUr: row.status_ur || ORDER_STATUS_UR[(row.status as OrderStatus) || 'Confirmed'],
    customer: {
      fullName: row.customer_name ?? '',
      phone: row.customer_phone ?? '',
      email: row.customer_email ?? '',
      province: row.province ?? 'Punjab',
      city: row.city ?? '',
      address: row.address ?? '',
      postalCode: row.postal_code ?? '',
    },
    paymentMethod: row.payment_method === 'card' ? 'card' : 'cod',
    paymentStatus: (row.payment_status || 'pending') as PaymentStatus,
    couponCode: row.coupon_code ?? null,
    items,
    subtotal: Number(row.subtotal ?? 0),
    shipping: Number(row.shipping ?? 0),
    discount: Number(row.discount ?? 0),
    total: Number(row.total ?? 0),
  };
}

function mapCustomerRow(row: any): DemoUser {
  return {
    id: row.id,
    isLoggedIn: true,
    role: row.role === 'admin' ? 'admin' : 'customer',
    fullName: row.full_name ?? '',
    email: row.email ?? '',
    phone: row.phone ?? '',
    province: row.province ?? 'Punjab',
    city: row.city ?? '',
    address: row.address ?? '',
    postalCode: row.postal_code ?? '',
    newsletterSubscribed: Boolean(row.newsletter_subscribed),
    createdAt: typeof row.created_at === 'string' ? row.created_at.slice(0, 10) : undefined,
  };
}
/* eslint-enable @typescript-eslint/no-explicit-any */

export async function fetchCatalogAndSettings(): Promise<{
  status: DbStatus;
  categories?: Category[];
  products?: Product[];
  settings?: StoreSettings;
  errorMessage?: string;
}> {
  const [catRes, prodRes, setRes] = await Promise.all([
    supabase.from('categories').select('*').order('sort_order', { ascending: true }),
    supabase.from('products').select('*').order('popularity_score', { ascending: false }),
    supabase.from('store_settings').select('*').eq('id', 'default').maybeSingle(),
  ]);

  if (isSchemaMissingError(catRes.error) || isSchemaMissingError(prodRes.error)) {
    return {
      status: 'schema_missing',
      errorMessage: catRes.error?.message || prodRes.error?.message,
    };
  }

  if (catRes.error || prodRes.error) {
    return {
      status: 'error',
      errorMessage: catRes.error?.message || prodRes.error?.message,
    };
  }

  const mappedProducts = (prodRes.data ?? []).map(mapProductRow);
  const mappedCategories = (catRes.data ?? []).map((row) => {
    const c = mapCategoryRow(row);
    c.itemCount = mappedProducts.filter((p) => p.categorySlug === c.slug).length;
    return c;
  });

  const mappedSettings = setRes.data ? mapSettingsRow(setRes.data) : DEFAULT_STORE_SETTINGS;

  return {
    status: 'connected',
    categories: mappedCategories,
    products: mappedProducts,
    settings: mappedSettings,
  };
}

export async function placeSupabaseOrder(input: {
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  province: string;
  city: string;
  address: string;
  postalCode: string;
  paymentMethod: 'cod' | 'card';
  couponCode?: string;
  items: {
    productId: string;
    name: string;
    nameUr: string;
    price: number;
    quantity: number;
    selectedColor?: string;
    selectedSize?: string;
  }[];
}): Promise<DemoOrder> {
  const rpcItems = input.items.map((item) => ({
    product_id: item.productId,
    quantity: item.quantity,
    selected_color: item.selectedColor ?? null,
    selected_size: item.selectedSize ?? null,
  }));

  const { data, error } = await supabase.rpc('create_mik_order', {
    p_customer_name: input.customerName,
    p_customer_phone: input.customerPhone,
    p_customer_email: input.customerEmail,
    p_province: input.province,
    p_city: input.city,
    p_address: input.address,
    p_postal_code: input.postalCode,
    p_payment_method: input.paymentMethod,
    p_coupon_code: input.couponCode || null,
    p_items: rpcItems,
  });

  if (error) {
    throw new Error(error.message);
  }

  const res = data as {
    id: string;
    order_number: string;
    created_at: string;
    status: OrderStatus;
    status_ur: string;
    payment_method: 'cod' | 'card';
    payment_status: PaymentStatus;
    subtotal: number;
    shipping: number;
    discount: number;
    total: number;
  };

  return {
    id: res.id,
    orderNumber: res.order_number,
    createdAt: res.created_at,
    status: res.status,
    statusUr: res.status_ur,
    paymentMethod: res.payment_method,
    paymentStatus: res.payment_status,
    couponCode: input.couponCode || null,
    customer: {
      fullName: input.customerName,
      phone: input.customerPhone,
      email: input.customerEmail,
      province: input.province,
      city: input.city,
      address: input.address,
      postalCode: input.postalCode,
    },
    items: input.items,
    subtotal: res.subtotal,
    shipping: res.shipping,
    discount: res.discount,
    total: res.total,
  };
}

export async function trackSupabaseOrder(orderNumber: string): Promise<TrackedOrderSummary | null> {
  const clean = orderNumber.trim();
  if (!clean) return null;

  const { data, error } = await supabase.rpc('track_mik_order', {
    p_order_number: clean,
  });

  if (error || !data) return null;

  /* eslint-disable @typescript-eslint/no-explicit-any */
  const row = data as any;
  return {
    orderNumber: row.order_number,
    createdAt: row.created_at,
    status: row.status as OrderStatus,
    statusUr: row.status_ur,
    city: row.city,
    province: row.province,
    paymentMethod: row.payment_method === 'card' ? 'card' : 'cod',
    total: Number(row.total ?? 0),
    items: Array.isArray(row.items)
      ? row.items.map((it: any) => ({
          productName: it.product_name,
          productNameUr: it.product_name_ur ?? it.product_name,
          quantity: Number(it.quantity ?? 1),
          unitPrice: Number(it.unit_price ?? 0),
        }))
      : [],
  };
  /* eslint-enable @typescript-eslint/no-explicit-any */
}

export async function fetchCustomerProfile(uid: string): Promise<DemoUser | null> {
  const { data, error } = await supabase.from('customers').select('*').eq('id', uid).maybeSingle();
  if (error || !data) return null;
  return mapCustomerRow(data);
}

export async function upsertCustomerProfile(
  uid: string,
  email: string,
  patch: Partial<DemoUser>
): Promise<DemoUser | null> {
  const { data: existing } = await supabase.from('customers').select('id').eq('id', uid).maybeSingle();

  if (!existing) {
    const { data, error } = await supabase
      .from('customers')
      .insert({
        id: uid,
        email,
        full_name: patch.fullName ?? '',
        phone: patch.phone ?? '',
        province: patch.province ?? 'Punjab',
        city: patch.city ?? '',
        address: patch.address ?? '',
        postal_code: patch.postalCode ?? '',
        newsletter_subscribed: patch.newsletterSubscribed ?? false,
        role: 'customer',
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return mapCustomerRow(data);
  }

  const updatePayload: Record<string, unknown> = {};
  if (patch.fullName !== undefined) updatePayload.full_name = patch.fullName;
  if (patch.phone !== undefined) updatePayload.phone = patch.phone;
  if (patch.province !== undefined) updatePayload.province = patch.province;
  if (patch.city !== undefined) updatePayload.city = patch.city;
  if (patch.address !== undefined) updatePayload.address = patch.address;
  if (patch.postalCode !== undefined) updatePayload.postal_code = patch.postalCode;
  if (patch.newsletterSubscribed !== undefined)
    updatePayload.newsletter_subscribed = patch.newsletterSubscribed;

  const { data, error } = await supabase
    .from('customers')
    .update(updatePayload)
    .eq('id', uid)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return mapCustomerRow(data);
}

export async function fetchCustomerOrders(uid: string): Promise<DemoOrder[]> {
  const { data, error } = await supabase
    .from('orders')
    .select('*, order_items(*)')
    .eq('customer_id', uid)
    .order('created_at', { ascending: false });

  if (error || !data) return [];
  return data.map(mapOrderRow);
}

export async function fetchWishlistIds(uid: string): Promise<string[]> {
  const { data, error } = await supabase.from('wishlists').select('product_id').eq('user_id', uid);
  if (error || !data) return [];
  return data.map((r) => r.product_id);
}

export async function setWishlistItemInDb(uid: string, productId: string, add: boolean): Promise<void> {
  if (add) {
    await supabase
      .from('wishlists')
      .upsert({ user_id: uid, product_id: productId }, { onConflict: 'user_id,product_id' });
  } else {
    await supabase.from('wishlists').delete().eq('user_id', uid).eq('product_id', productId);
  }
}

export async function claimFirstAdmin(): Promise<boolean> {
  const { data, error } = await supabase.rpc('claim_first_admin');
  if (error) throw new Error(error.message);
  return Boolean(data);
}

// ---------------- ADMIN CRUD ----------------
export async function adminFetchOrders(): Promise<DemoOrder[]> {
  const { data, error } = await supabase
    .from('orders')
    .select('*, order_items(*)')
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []).map(mapOrderRow);
}

export async function adminUpdateOrderStatus(
  orderId: string,
  status: OrderStatus,
  paymentStatus: PaymentStatus
): Promise<void> {
  const { error } = await supabase
    .from('orders')
    .update({
      status,
      status_ur: ORDER_STATUS_UR[status],
      payment_status: paymentStatus,
    })
    .eq('id', orderId);
  if (error) throw new Error(error.message);
}

export async function adminFetchCustomers(): Promise<DemoUser[]> {
  const { data, error } = await supabase
    .from('customers')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []).map(mapCustomerRow);
}

export async function adminUpdateCustomerRole(
  customerId: string,
  role: 'customer' | 'admin'
): Promise<void> {
  const { error } = await supabase.from('customers').update({ role }).eq('id', customerId);
  if (error) throw new Error(error.message);
}

export async function adminUpsertProduct(product: Product): Promise<void> {
  const payload = {
    id: product.id,
    slug: product.slug,
    name: product.name,
    name_ur: product.nameUr,
    brand: product.brand,
    category_slug: product.categorySlug,
    price: product.price,
    previous_price: product.previousPrice ?? null,
    discount_percent: product.discountPercent ?? null,
    rating: product.rating,
    review_count: product.reviewCount,
    in_stock: product.stockCount > 0 && product.inStock,
    stock_count: product.stockCount,
    is_new: Boolean(product.isNew),
    popularity_score: product.popularityScore,
    sections: product.sections,
    short_description: product.shortDescription,
    short_description_ur: product.shortDescriptionUr,
    description: product.description,
    description_ur: product.descriptionUr,
    image_url: product.image || null,
    gallery_urls: product.galleryUrls ?? [],
    svg_kind: product.svgKind,
    accent_hex: product.accentHex,
    colors: product.colors ?? [],
    sizes: product.sizes ?? [],
    specs: product.specs ?? [],
    reviews: product.reviews ?? [],
  };

  const { error } = await supabase.from('products').upsert(payload, { onConflict: 'id' });
  if (error) throw new Error(error.message);
}

export async function adminDeleteProduct(productId: string): Promise<void> {
  const { error } = await supabase.from('products').delete().eq('id', productId);
  if (error) throw new Error(error.message);
}

export async function adminUpsertCategory(category: Category): Promise<void> {
  const payload = {
    slug: category.slug,
    name: category.name,
    name_ur: category.nameUr,
    tagline: category.tagline,
    tagline_ur: category.taglineUr,
    image_url: category.image || null,
    svg_kind: category.svgKind,
    sort_order: category.sortOrder ?? 0,
  };

  const { error } = await supabase.from('categories').upsert(payload, { onConflict: 'slug' });
  if (error) throw new Error(error.message);
}

export async function adminDeleteCategory(slug: string): Promise<void> {
  const { error } = await supabase.from('categories').delete().eq('slug', slug);
  if (error) throw new Error(error.message);
}

export async function adminUpdateStoreSettings(settings: StoreSettings): Promise<void> {
  const { error } = await supabase
    .from('store_settings')
    .upsert(
      {
        id: 'default',
        store_name: settings.storeName,
        whatsapp_number: settings.whatsappNumber,
        support_email: settings.supportEmail,
        free_shipping_threshold: settings.freeShippingThreshold,
        flat_shipping_fee: settings.flatShippingFee,
        cod_enabled: settings.codEnabled,
        card_gateway_enabled: settings.cardGatewayEnabled,
        announcement_en: settings.announcementEn,
        announcement_ur: settings.announcementUr,
      },
      { onConflict: 'id' }
    );
  if (error) throw new Error(error.message);
}

export async function adminUploadProductImage(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Only image files (JPG, PNG, WebP) are allowed.');
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('Image size must be 5 MB or less.');
  }

  const ext = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
  const safeBase = file.name
    .replace(/\.[^/.]+$/, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 40);
  const objectPath = `products/${Date.now()}-${safeBase || 'item'}.${ext}`;

  const { error } = await supabase.storage.from(SUPABASE_STORAGE_BUCKET).upload(objectPath, file, {
    cacheControl: '3600',
    upsert: false,
    contentType: file.type,
  });

  if (error) throw new Error(error.message);
  return getProductStoragePublicUrl(objectPath);
}
