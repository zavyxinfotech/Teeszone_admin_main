// Public shapes are copied VERBATIM from ui/src/lib/types.ts (the API contract).
// Admin-only shapes extend them with what the /admin endpoints add.

export type SegmentSlug = "unisex" | "men" | "women" | "kids" | "shop-more";

export interface Collection {
  slug: string;
  name: string;
  segment: SegmentSlug;
  group: string;
  description: string;
}

export interface Segment {
  slug: SegmentSlug;
  name: string;
  groups: { title: string; collections: string[] }[];
}

export interface ProductColor {
  name: string;
  hex: string;
  image: string;
  backImage?: string;
  leftImage?: string;
  rightImage?: string;
  chestImage?: string;
  detailImage?: string;
  image4?: string;
  image5?: string;
}

export interface ProductColorModel {
  id?: string;
  productId?: string;
  colorName: string;
  colorHex: string;
  frontModelUrl: string;
  backModelUrl: string;
  isActive?: boolean;
}

export interface ProductColorModelInput {
  colorName: string;
  colorHex: string;
  frontModelUrl: string;
  backModelUrl: string;
  isActive?: boolean;
}

export interface CustomizationColorModel {
  id: string;
  colorName: string;
  colorSlug: string;
  colorHex: string;
  modelImageUrl: string;
  modelBackImageUrl?: string | null;
  s3FrontKey?: string | null;
  s3BackKey?: string | null;
  isActive: boolean;
  sortOrder: number;
}

export interface QtyDiscount {
  minQty: number;
  offPct: number;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  sku?: string | null;
  inventory?: number;
  customizable?: boolean;
  collections: string[];
  description: string;
  fit: string;
  fabric: string;
  gsm: number;
  mrp: number;
  price: number;
  colors: ProductColor[];
  sizes: string[];
  qtyDiscounts: QtyDiscount[];
  features: string[];
  isNew?: boolean;
  bestSeller?: boolean;
  megaSale?: boolean;
  ordersDelivered?: number;
  sizeChartImage?: string | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
}

export interface Review {
  stars: number;
  quote: string;
  author: string;
  product: string;
  image?: string;
  customerImage?: string;
  verified?: boolean;
}

export interface Fabric {
  key: string;
  name: string;
  description: string;
  fit: string;
  highlights: string[];
  image: string;
}

export interface Promotion {
  id: string;
  name: string;
  code: string | null;
  type: "PERCENT" | "FLAT";
  value: number;
  scope: "ALL" | "PRODUCTS" | "COLLECTIONS";
  productSlugs: string[];
  collectionSlugs: string[];
  minQty: number | null;
  minOrderValue: number | null;
  startsAt: string | null;
  endsAt: string | null;
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  phone: string;
  role: "CUSTOMER" | "ADMIN";
  hasPassword: boolean;
  googleLinked: boolean;
}

export type AddressType = "HOME" | "WORK" | "OTHER";

export interface Address {
  id: string;
  fullName: string;
  phone: string;
  line1: string;
  line2: string | null;
  city: string;
  state: string;
  pincode: string;
  type: AddressType;
  isDefault: boolean;
}

// ---------- Admin extras ----------

export const VIRTUAL_COLLECTIONS = ["new-arrival", "best-sellers", "mega-sale"] as const;
export const isVirtualCollection = (slug: string) =>
  (VIRTUAL_COLLECTIONS as readonly string[]).includes(slug);

export interface AdminProduct extends Product {
  isActive: boolean;
  sortOrder: number;
}

export interface ProductInput {
  name: string;
  slug: string;
  sku?: string | null;
  inventory?: number;
  customizable?: boolean;
  description: string;
  fit: string;
  fabric: string;
  gsm: number;
  mrp: number;
  price: number;
  sizes: string[];
  features: string[];
  colors: ProductColor[];
  qtyDiscounts: QtyDiscount[];
  collections: string[]; // real collection slugs only
  isNew: boolean;
  bestSeller: boolean;
  megaSale: boolean;
  isActive: boolean;
  sortOrder: number;
  ordersDelivered?: number;
  sizeChartImage?: string | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
}

export interface AdminCollection extends Collection {
  id: string;
  isVirtual: boolean;
  sortOrder: number;
  productCount: number;
}

export interface CollectionInput {
  slug: string;
  name: string;
  description: string;
  segment: string;
  group: string;
  sortOrder: number;
}

export type PromotionStatus = "scheduled" | "live" | "expired" | "inactive";

export interface AdminPromotion extends Promotion {
  isActive: boolean;
  sortOrder: number;
  status: PromotionStatus;
  createdAt: string;
}

export interface PromotionInput {
  name: string;
  code: string | null;
  type: "PERCENT" | "FLAT";
  value: number;
  scope: "ALL" | "PRODUCTS" | "COLLECTIONS";
  productSlugs: string[];
  collectionSlugs: string[];
  minQty: number | null;
  minOrderValue: number | null;
  startsAt: string | null;
  endsAt: string | null;
  isActive: boolean;
  sortOrder: number;
}

export interface AdminFabric extends Fabric {
  id: string;
  sortOrder: number;
}

export interface FabricInput {
  key: string;
  name: string;
  description: string;
  fit: string;
  highlights: string[];
  image: string;
  sortOrder: number;
}

export interface AdminReview extends Review {
  id: string;
  isPublished: boolean;
  sortOrder: number;
}

export interface ReviewInput {
  stars: number;
  quote: string;
  author: string;
  product: string;
  image?: string;
  customerImage?: string;
  verified?: boolean;
  isPublished: boolean;
  sortOrder: number;
}

export type EnquiryStatus = "NEW" | "CONTACTED" | "CLOSED";

export interface Enquiry {
  id: string;
  name: string;
  company: string | null;
  phone: string;
  productId: string | null;
  productName: string | null;
  quantity: string | null;
  message: string | null;
  status: EnquiryStatus;
  createdAt: string;
}

export interface Customer {
  id: string;
  email: string;
  name: string;
  phone: string;
  company?: string;
  role: "CUSTOMER" | "ADMIN";
  hasPassword: boolean;
  googleLinked: boolean;
  addressCount: number;
  createdAt: string;
}

export interface CustomerDetail extends Customer {
  addresses: Address[];
}

export interface CustomerAddressInput {
  id?: string;
  fullName?: string;
  phone?: string;
  line1: string;
  line2?: string | null;
  city: string;
  state: string;
  pincode: string;
  type?: AddressType;
  isDefault?: boolean;
}

export interface CustomerMutationInput {
  name: string;
  email: string;
  phone?: string | null;
  company?: string | null;
  role?: "CUSTOMER" | "ADMIN";
  address?: CustomerAddressInput | null;
}

export interface Subscriber {
  id: string;
  email: string;
  createdAt: string;
}

export interface Paginated<T> {
  items: T[];
  total: number;
}

export interface DashboardStats {
  products: { active: number; inactive: number };
  collections: number;
  promotions: { live: number; total: number };
  enquiries: { new: number; contacted: number; closed: number };
  reviews: { published: number; unpublished: number };
  customers: number;
  subscribers: number;
  recentEnquiries: Enquiry[];
  recentCustomers: { id: string; name: string; email: string; createdAt: string }[];
}

export interface HeroStat {
  end: number;
  suffix: string;
  label: string;
}

export interface HeroContent {
  badge: string;
  title: string;
  description: string;
  heroImage: string;
  bgImageDesktop: string;
  bgImageMobile: string;
  primaryBtnText: string;
  primaryBtnLink: string;
  secondaryBtnText: string;
  secondaryBtnLink: string;
  stats: HeroStat[];
}

export interface ShopByRangeTile {
  title: string;
  href: string;
  image: string;
  buttonText: string;
  sale: boolean;
}

export interface ShopByRangeFeature {
  title: string;
  text: string;
  href: string;
  buttonText: string;
  image: string;
}

export interface ShopByRangeContent {
  title: string;
  feature: ShopByRangeFeature;
  tiles: ShopByRangeTile[];
}

export interface FabricLibraryContent {
  title: string;
  subtitle: string;
}

export interface ProcessStep {
  title: string;
  text: string;
}

export interface ProcessStepsContent {
  title: string;
  subtitle: string;
  steps: ProcessStep[];
}

export interface HomeContent {
  hero: HeroContent;
  shopByRange: ShopByRangeContent;
  fabricLibrary: FabricLibraryContent;
  processSteps: ProcessStepsContent;
}

export interface UserProductLike {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  userPhone: string;
  userCompany: string;
  productSlug: string;
  productName: string;
  createdAt: string;
}

export interface AdminPortfolioClient {
  id: string;
  clientName: string;
  companyName: string;
  businessSector: string;
  category?: string | null;
  description: string;
  imageUrl: string;
  imageUrls?: any;
  productDetails?: string | null;
  displayOrder: number;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface AdminProductionVideo {
  id: string;
  videoTitle: string;
  videoDescription: string;
  category?: string | null;
  videoUrl?: string | null;
  thumbnailUrl: string;
  displayOrder: number;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface AdminLogoColor {
  id: number;
  color_name: string;
  color_code: string;
  display_order: number;
  is_active: boolean;
  is_deleted: boolean;
  created_at: string;
  updated_at: string;
}

export interface LogoColorInput {
  color_name: string;
  color_code: string;
  display_order: number;
  is_active: boolean;
}

export type TshirtViewType = "front" | "back" | "left" | "right";

export interface AdminTshirtColorImage {
  id: number;
  tshirt_color_id: number;
  view_type: TshirtViewType;
  s3_object_key: string;
  image_url: string;
  proxy_url: string;
  image_width: number;
  image_height: number;
  is_active: boolean;
}

export interface AdminTshirtColor {
  id: number;
  color_name: string;
  color_slug: string;
  color_code: string;
  display_order: number;
  is_active: boolean;
  is_deleted: boolean;
  views: Record<TshirtViewType, string | null>;
  view_proxies: Record<TshirtViewType, string | null>;
  images: AdminTshirtColorImage[];
  created_at: string;
  updated_at: string;
}

export interface TshirtColorUpdateInput {
  color_name?: string;
  color_code?: string;
  display_order?: number;
  is_active?: boolean;
}

export type TippingType = "none" | "single" | "double";

export interface AdminTippingGlobalSettings {
  id: number;
  tipping_enabled: boolean;
  single_tipping_enabled: boolean;
  double_tipping_enabled: boolean;
  allow_custom_colors: boolean;
  allow_independent_sleeves: boolean;
  allow_independent_front_back: boolean;
  allow_independent_double_colors: boolean;
  allow_customer_thickness: boolean;
  allow_customer_spacing: boolean;
  default_thickness: number;
  default_spacing: number;
  default_collar_color: string;
  default_left_sleeve_color: string;
  default_right_sleeve_color: string;
  embroidery_enabled?: boolean;
  embroidery_min_qty?: number;
  shared_mockup_config?: AdminSharedMockupConfig;
}

export interface AdminSharedMockupConfig {
  use_shared_model_set: boolean;
  default_color_slug: string;
  front_model_url: string | null;
  front_model_key: string | null;
  back_model_url: string | null;
  back_model_key: string | null;
  left_model_url: string | null;
  left_model_key: string | null;
  right_model_url: string | null;
  right_model_key: string | null;
}

export interface AdminProductMockupOverride {
  use_override: boolean;
  front_model_url: string | null;
  front_model_key: string | null;
  back_model_url: string | null;
  back_model_key: string | null;
  left_model_url: string | null;
  left_model_key: string | null;
  right_model_url: string | null;
  right_model_key: string | null;
}

export type FontCategoryType = "Sans-serif" | "Serif" | "Display" | "Script" | "Monospace";

export interface AdminCustomizationFont {
  id: number;
  font_name: string;
  category: FontCategoryType;
  css_stack: string;
  font_source: "system" | "google" | "custom_url";
  google_family: string | null;
  font_file_url: string | null;
  preview_sample: string;
  display_order: number;
  is_active: boolean;
  is_deleted: boolean;
}

export interface AdminCustomizationFontInput {
  font_name: string;
  category: FontCategoryType;
  css_stack?: string;
  font_source?: "system" | "google" | "custom_url";
  google_family?: string | null;
  font_file_url?: string | null;
  preview_sample?: string;
  display_order?: number;
  is_active?: boolean;
}

export interface AdminTippingColor {
  id: number;
  color_name: string;
  color_code: string;
  allow_collar: boolean;
  allow_sleeve: boolean;
  display_order: number;
  is_active: boolean;
}

export interface AdminTippingColorInput {
  color_name: string;
  color_code: string;
  allow_collar?: boolean;
  allow_sleeve?: boolean;
  display_order?: number;
  is_active?: boolean;
}

export interface ProductLogoConfig {
  logo_enabled: boolean;
  bg_removal_enabled: boolean;
  crop_enabled: boolean;
  allowed_formats: string[];
  max_resolution_px: number;
  max_file_size_mb: number;
  embroidery_enabled: boolean;
  printing_enabled: boolean;
}

export interface AdminProductTippingConfig {
  id?: number;
  product_id: string;
  product_slug?: string;
  product_name?: string;
  tipping_enabled: boolean;
  single_tipping_enabled: boolean;
  double_tipping_enabled: boolean;
  collar_tipping_enabled: boolean;
  collar_tipping_type: TippingType;
  collar_tipping_colour: string;
  collar_stripe_thickness: number;
  collar_stripe_spacing: number;
  left_sleeve_tipping_enabled: boolean;
  left_sleeve_tipping_type: TippingType;
  left_sleeve_tipping_colour: string;
  left_sleeve_stripe_thickness: number;
  left_sleeve_stripe_spacing: number;
  right_sleeve_tipping_enabled: boolean;
  right_sleeve_tipping_type: TippingType;
  right_sleeve_tipping_colour: string;
  right_sleeve_stripe_thickness: number;
  right_sleeve_stripe_spacing: number;
  sync_both_sleeves: boolean;
  sync_front_back: boolean;
  allowed_color_ids?: number[] | null;
  geometry_config?: Record<string, number> | null;
  overlay_assets?: Record<string, string | null> | null;
  logo_config?: ProductLogoConfig | null;
  embroidery_min_qty_override?: number | null;
  mockup_override_config?: AdminProductMockupOverride | null;
  thickness_min?: number;
  thickness_max?: number;
  is_published: boolean;
}

export type CustomizationRequestStatus =
  | "New Request"
  | "Reviewing"
  | "Design in Progress"
  | "Waiting for Customer Approval"
  | "Completed";

export interface AdminCustomizationRequest {
  id: string;
  requestCode: string;
  userId?: string | null;
  productId?: string | null;
  productSlug?: string | null;
  productName: string;
  selectedColors: Array<{ colorName: string; colorHex?: string | null }>;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  instructions: string;
  logoFileName?: string | null;
  logoS3Key?: string | null;
  logoS3Url?: string | null;
  voiceFileName?: string | null;
  voiceS3Key?: string | null;
  voiceS3Url?: string | null;
  voiceMimeType?: string | null;
  voiceSizeBytes?: number | null;
  voiceDurationSec?: number | null;
  voiceTranscript?: string | null;
  status: CustomizationRequestStatus;
  adminNotes?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminCustomizationRequestsResponse {
  items: AdminCustomizationRequest[];
  total: number;
  page: number;
  limit: number;
  statusCounts: Record<string, number>;
}

export interface AdminSidebarMenuItem {
  id: string;
  menuKey: string;
  groupTitle: string;
  label: string;
  href: string;
  iconName: string;
  displayOrder: number;
  isVisible: boolean;
  isDeleted: boolean;
  allowedRoles: string[];
  isDefault: boolean;
  updatedAt?: string;
}

export interface AdminSizePricingRule {
  extraCharge2xl: number;
  extraCharge3xl: number;
  extraChargeSizes: Record<string, number>;
  isActive: boolean;
}

export type CustomerCartStatus =
  | "Active Cart"
  | "Abandoned Cart"
  | "Converted to Order"
  | "Expired";

export interface AdminCustomerCart {
  id: string;
  cartCode: string;
  userId?: string | null;
  customerName?: string | null;
  customerEmail?: string | null;
  customerPhone?: string | null;
  emailOptOut: boolean;
  items: Array<{
    name?: string;
    slug?: string;
    colorName?: string;
    size?: string;
    qty?: number;
    unitPrice?: number;
    lineTotal?: number;
  }>;
  totalQty: number;
  baseSubtotal: number;
  extraSizeCharge: number;
  totalAmount: number;
  status: CustomerCartStatus | string;
  convertedOrderId?: string | null;
  reminderStatus: string;
  reminderSentAt?: string | null;
  reminderError?: string | null;
  lastActivityAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminCustomerCartsResponse {
  items: AdminCustomerCart[];
  total: number;
  page: number;
  limit: number;
  statusCounts: Record<string, number>;
}

export interface AdminMockupElementLayer {
  id: string;
  type: "logo" | "text" | "shape";
  x: number;
  y: number;
  width: number;
  height: number;
  rotation?: number;
  opacity?: number;
  printType?: string;
  text?: string;
  fontFamily?: string;
  color?: string;
  shapeKind?: string;
  imageUrl?: string;
}

export interface AdminMockupRecord {
  id: string;
  draftUuid: string;
  userId?: string | null;
  customer?: {
    id: string;
    name: string;
    email: string;
    phone?: string;
    company?: string;
  } | null;
  productId?: string | null;
  productSlug: string;
  productName: string;
  colorName: string;
  colorHex: string;
  selectedColors?: Array<{ name?: string; colorName?: string; hex?: string; colorHex?: string }> | null;
  printType: string;
  companyName?: string | null;
  customText?: string | null;
  frontPositionPreset?: string | null;
  backPositionPreset?: string | null;
  originalLogoUrl?: string | null;
  bgRemovedLogoUrl?: string | null;
  croppedLogoUrl?: string | null;
  frontPreviewUrl?: string | null;
  backPreviewUrl?: string | null;
  leftPreviewUrl?: string | null;
  rightPreviewUrl?: string | null;
  generatedMockupUrl?: string | null;
  requiredMockupViews?: string[];
  frontElements: AdminMockupElementLayer[];
  backElements: AdminMockupElementLayer[];
  leftElements: AdminMockupElementLayer[];
  rightElements: AdminMockupElementLayer[];
  tipping?: Record<string, unknown> | null;
  tippingGeometry?: Record<string, unknown> | null;
  cropArea?: Record<string, unknown> | null;
  cropDimensions?: Record<string, unknown> | null;
  isCompleted: boolean;
  status: string;
  downloadCount: number;
  lastDownloadedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminMockupsStats {
  totalMockups: number;
  completedCount: number;
  pendingCount: number;
  totalDownloads: number;
  uniqueCustomers: number;
}

export interface AdminMockupCustomerStat {
  customerId: string;
  name: string;
  email: string;
  totalCount: number;
  completedCount: number;
  pendingCount: number;
}

export interface AdminMockupsListResponse {
  stats: AdminMockupsStats;
  perCustomerCounts: AdminMockupCustomerStat[];
  filterOptions: {
    products: Array<{ slug: string; name: string }>;
    customers: Array<{ id: string; name: string; email: string }>;
  };
  items: AdminMockupRecord[];
  total: number;
  page: number;
  limit: number;
}

export interface AdminMockupDownloadLog {
  id: string;
  draftUuid: string;
  userId?: string | null;
  productSlug: string;
  viewType: string;
  mockupUrl?: string | null;
  createdAt: string;
}

export interface AdminWebsiteSettingItem {
  id: string;
  settingKey: string;
  category: "navigation" | "section" | "footer" | "customization" | string;
  label: string;
  description?: string | null;
  isVisible: boolean;
  sortOrder: number;
  configJson: Record<string, unknown>;
  defaultConfigJson?: Record<string, unknown>;
  updatedAt?: string;
}
