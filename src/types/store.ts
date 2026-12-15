export type Language = 'en' | 'ur';

export type ProductSection =
  | 'featured'
  | 'bestseller'
  | 'new_arrival'
  | 'trending'
  | 'recommended'
  | 'special_offer';

export type SvgProductKind =
  | 'headphones'
  | 'earbuds'
  | 'smartphone'
  | 'laptop'
  | 'tablet'
  | 'smartwatch'
  | 'speaker'
  | 'camera'
  | 'jacket'
  | 'tee'
  | 'kurta'
  | 'sneakers'
  | 'loafers'
  | 'serum'
  | 'fragrance'
  | 'moisturizer'
  | 'kettle'
  | 'espresso'
  | 'lamp'
  | 'bag'
  | 'sunglasses'
  | 'wallet'
  | 'dumbbell'
  | 'bottle'
  | 'mat'
  | 'controller'
  | 'boardgame'
  | 'drone'
  | 'coffee'
  | 'honey'
  | 'sanitizer'
  | 'powerbank'
  | 'charger'
  | 'watch_classic'
  | 'backpack';

export interface ProductReview {
  id: string;
  author: string;
  city: string;
  rating: number;
  date: string;
  comment: string;
  commentUr: string;
}

export interface ProductSpec {
  label: string;
  labelUr: string;
  value: string;
  valueUr: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  nameUr: string;
  brand: string;
  categorySlug: string;
  price: number;
  previousPrice?: number;
  discountPercent?: number;
  rating: number;
  reviewCount: number;
  inStock: boolean;
  stockCount: number;
  isNew?: boolean;
  popularityScore: number;
  sections: ProductSection[];
  shortDescription: string;
  shortDescriptionUr: string;
  description: string;
  descriptionUr: string;
  image?: string;
  galleryUrls?: string[];
  svgKind: SvgProductKind;
  accentHex: string;
  colors?: { name: string; nameUr: string; hex: string }[];
  sizes?: string[];
  specs: ProductSpec[];
  reviews: ProductReview[];
}

export interface Category {
  id?: string;
  slug: string;
  name: string;
  nameUr: string;
  tagline: string;
  taglineUr: string;
  image?: string;
  svgKind: SvgProductKind;
  itemCount: number;
  sortOrder?: number;
}

export interface CartItem {
  productId: string;
  quantity: number;
  selectedColor?: string;
  selectedSize?: string;
}

export interface DemoOrderItem {
  productId: string;
  name: string;
  nameUr: string;
  price: number;
  quantity: number;
  selectedColor?: string;
  selectedSize?: string;
}

export type OrderStatus = 'Confirmed' | 'Preparing' | 'Dispatched' | 'Delivered' | 'Cancelled';
export type PaymentStatus = 'pending' | 'gateway_pending' | 'paid';

export interface DemoOrder {
  id?: string;
  orderNumber: string;
  createdAt: string;
  status: OrderStatus;
  statusUr: string;
  customer: {
    fullName: string;
    phone: string;
    email: string;
    province: string;
    city: string;
    address: string;
    postalCode: string;
  };
  paymentMethod: 'cod' | 'card' | 'jazzcash' | 'easypaisa' | 'bank';
  paymentStatus?: PaymentStatus;
  couponCode?: string | null;
  items: DemoOrderItem[];
  subtotal: number;
  shipping: number;
  discount: number;
  total: number;
}

export interface DemoUser {
  id?: string;
  isLoggedIn: boolean;
  role: 'customer' | 'admin';
  fullName: string;
  email: string;
  phone: string;
  city: string;
  province: string;
  address: string;
  postalCode?: string;
  newsletterSubscribed: boolean;
  createdAt?: string;
}

export interface StoreSettings {
  id: string;
  storeName: string;
  whatsappNumber: string;
  supportEmail: string;
  freeShippingThreshold: number;
  flatShippingFee: number;
  codEnabled: boolean;
  cardGatewayEnabled: boolean;
  announcementEn: string;
  announcementUr: string;
}

export type DbStatus = 'checking' | 'connected' | 'schema_missing' | 'error';

export interface TrackedOrderSummary {
  orderNumber: string;
  createdAt: string;
  status: OrderStatus;
  statusUr: string;
  city: string;
  province: string;
  paymentMethod: 'cod' | 'card';
  total: number;
  items: {
    productName: string;
    productNameUr: string;
    quantity: number;
    unitPrice: number;
  }[];
}
