// Single API client for the admin. Every response arrives in the backend
// envelope { data, message, success, code }; request() unwraps .data and
// throws ApiError with the backend's message/description on failure.
// The bearer token is registered once by AuthProvider (setAuthToken).

import type {
  AdminCollection,
  AdminCustomizationFont,
  AdminCustomizationFontInput,
  AdminFabric,
  AdminLogoColor,
  AdminProduct,
  AdminProductTippingConfig,
  AdminPromotion,
  AdminReview,
  AdminTippingColor,
  AdminTippingColorInput,
  AdminTippingGlobalSettings,
  AdminTshirtColor,
  AdminTshirtColorImage,
  AuthUser,
  Collection,
  CollectionInput,
  Customer,
  CustomerDetail,
  DashboardStats,
  Enquiry,
  EnquiryStatus,
  CustomizationColorModel,
  FabricInput,
  HomeContent,
  LogoColorInput,
  TshirtColorUpdateInput,
  TshirtViewType,
  Paginated,
  ProductColorModel,
  ProductColorModelInput,
  ProductInput,
  PromotionInput,
  ReviewInput,
  Segment,
  Subscriber,
  UserProductLike,
} from "@/lib/types";

export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4010/api").replace(/\/$/, "");

let authToken: string | null = null;
export const setAuthToken = (token: string | null) => {
  authToken = token;
};

export class ApiError extends Error {
  status: number;
  description?: string;
  constructor(message: string, status: number, description?: string) {
    super(message);
    this.status = status;
    this.description = description;
  }
}

export interface ApiResult<T> {
  data: T;
  message: string;
}

async function requestFull<T>(
  path: string,
  opts: { method?: string; body?: unknown; token?: string | null; formData?: FormData } = {},
): Promise<ApiResult<T>> {
  const token = opts.token === undefined ? authToken : opts.token;
  const bodyContent =
    opts.formData ??
    (opts.body !== undefined
      ? typeof opts.body === "string"
        ? opts.body
        : JSON.stringify(opts.body)
      : undefined);

  const res = await fetch(`${API_URL}${path}`, {
    method: opts.method ?? "GET",
    headers: {
      ...(opts.body !== undefined ? { "content-type": "application/json" } : {}),
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: bodyContent,
  });
  const json = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiError(json?.message ?? `Request failed (${res.status})`, res.status, json?.description);
  }
  return { data: json.data as T, message: json?.message ?? "" };
}

async function request<T>(path: string, opts?: Parameters<typeof requestFull>[1]): Promise<T> {
  return (await requestFull<T>(path, opts)).data;
}

const qs = (params: Record<string, string | number | undefined>) => {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== "") sp.set(k, String(v));
  }
  const s = sp.toString();
  return s ? `?${s}` : "";
};

// ---------- Auth ----------

export interface AuthSession {
  token: string;
  user: AuthUser;
}

export const authApi = {
  login: (input: { email: string; password: string }) =>
    request<AuthSession>("/auth/login", { method: "POST", body: input, token: null }),
  me: (token: string) => request<AuthUser>("/auth/me", { token }),
};

// ---------- Dashboard ----------

export const dashboardApi = {
  stats: () => request<DashboardStats>("/dashboard/stats"),
};

// ---------- Catalog ----------

export const productsApi = {
  adminList: () => request<AdminProduct[]>("/products/admin/list"),
  get: (id: string) => request<AdminProduct>(`/products/admin/${id}`),
  create: (input: ProductInput) => requestFull<AdminProduct>("/products/", { method: "POST", body: input }),
  update: (id: string, input: ProductInput) =>
    requestFull<AdminProduct>(`/products/${id}`, { method: "PUT", body: input }),
  updateSizeChart: (id: string, sizeChartImage: string | null) =>
    requestFull<AdminProduct>(`/products/admin/${id}/size-chart`, { method: "PUT", body: { sizeChartImage } }),
  getColorModels: (slug: string) => request<ProductColorModel[]>(`/products/${slug}/3d-models`),
  saveColorModel: (slug: string, body: ProductColorModelInput) =>
    requestFull<ProductColorModel>(`/products/${slug}/3d-models`, { method: "POST", body }),
  remove: (id: string) => requestFull<{ deleted: boolean }>(`/products/${id}`, { method: "DELETE" }),
};

export const customization3DApi = {
  listActive: () => request<CustomizationColorModel[]>("/customization/3d-models"),
  adminList: () => request<CustomizationColorModel[]>("/customization/admin/3d-models"),
  adminUpsert: (data: Partial<CustomizationColorModel>) =>
    requestFull<CustomizationColorModel>("/customization/admin/3d-models", { method: "POST", body: data }),
  adminDelete: (id: string) =>
    requestFull<{ deleted: boolean }>(`/customization/admin/3d-models/${id}`, { method: "DELETE" }),
  adminUpload: (file: File, colorSlug: string, view: "front" | "back") => {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("colorSlug", colorSlug);
    fd.append("view", view);
    return requestFull<{ url: string; s3Key: string }>("/customization/admin/upload-3d-model", {
      method: "POST",
      formData: fd,
    });
  },
};

export const tshirtColorsApi = {
  adminList: () => request<AdminTshirtColor[]>("/admin/tshirt-colors"),
  create: (formData: FormData) =>
    requestFull<AdminTshirtColor>("/admin/tshirt-colors", { method: "POST", formData }),
  update: (id: number, input: TshirtColorUpdateInput) =>
    requestFull<AdminTshirtColor>(`/admin/tshirt-colors/${id}`, { method: "PUT", body: input }),
  toggleStatus: (id: number, is_active: boolean) =>
    requestFull<AdminTshirtColor>(`/admin/tshirt-colors/${id}/status`, {
      method: "PATCH",
      body: { is_active },
    }),
  remove: (id: number) =>
    requestFull<{
      id: number;
      is_deleted: boolean;
      is_active: boolean;
      preservedForOrders: boolean;
    }>(`/admin/tshirt-colors/${id}`, { method: "DELETE" }),
  replaceViewImage: (id: number, view: TshirtViewType, file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    return requestFull<AdminTshirtColorImage>(`/admin/tshirt-colors/${id}/images/${view}`, {
      method: "PUT",
      formData: fd,
    });
  },
  deleteViewImage: (id: number, view: TshirtViewType) =>
    requestFull<{ deleted: boolean }>(`/admin/tshirt-colors/${id}/images/${view}`, {
      method: "DELETE",
    }),
};

export const logoColorsApi = {
  adminList: () => request<AdminLogoColor[]>("/admin/logo-colors"),
  create: (input: LogoColorInput) =>
    requestFull<AdminLogoColor>("/admin/logo-colors", { method: "POST", body: input }),
  update: (id: number, input: Partial<LogoColorInput>) =>
    requestFull<AdminLogoColor>(`/admin/logo-colors/${id}`, { method: "PUT", body: input }),
  toggleStatus: (id: number, is_active: boolean) =>
    requestFull<AdminLogoColor>(`/admin/logo-colors/${id}/status`, {
      method: "PATCH",
      body: { is_active },
    }),
  remove: (id: number) =>
    requestFull<{ id: number; is_deleted: boolean; is_active: boolean }>(
      `/admin/logo-colors/${id}`,
      { method: "DELETE" },
    ),
};

export const tippingAdminApi = {
  getGlobal: () => request<AdminTippingGlobalSettings>("/admin/tipping/settings"),
  updateGlobal: (input: Partial<AdminTippingGlobalSettings>) =>
    requestFull<AdminTippingGlobalSettings>("/admin/tipping/settings", {
      method: "PUT",
      body: input,
    }),
  listColors: (includeDeleted = false) =>
    request<AdminTippingColor[]>(
      `/admin/tipping/colors${includeDeleted ? "?includeDeleted=true" : ""}`,
    ),
  createColor: (input: AdminTippingColorInput) =>
    requestFull<AdminTippingColor>("/admin/tipping/colors", {
      method: "POST",
      body: input,
    }),
  updateColor: (id: number, input: Partial<AdminTippingColorInput>) =>
    requestFull<AdminTippingColor>(`/admin/tipping/colors/${id}`, {
      method: "PUT",
      body: input,
    }),
  toggleColorStatus: (id: number, is_active: boolean) =>
    requestFull<AdminTippingColor>(`/admin/tipping/colors/${id}/status`, {
      method: "PATCH",
      body: { is_active },
    }),
  removeColor: (id: number) =>
    requestFull<{ id: number; is_deleted: boolean; is_active: boolean }>(
      `/admin/tipping/colors/${id}`,
      { method: "DELETE" },
    ),
  listProducts: () => request<AdminProductTippingConfig[]>("/admin/tipping/products"),
  upsertProduct: (productId: string, input: Partial<AdminProductTippingConfig>) =>
    requestFull<AdminProductTippingConfig>(
      `/admin/tipping/products/${encodeURIComponent(productId)}`,
      { method: "PUT", body: input },
    ),
  uploadProductAsset: (
    productId: string,
    assetType:
      | "front_mockup"
      | "back_mockup"
      | "front_collar_mask"
      | "back_collar_mask"
      | "left_sleeve_mask"
      | "right_sleeve_mask",
    file: File,
  ) => {
    const fd = new FormData();
    fd.append("assetType", assetType);
    fd.append("file", file);
    return requestFull<AdminProductTippingConfig>(
      `/admin/tipping/products/${encodeURIComponent(productId)}/assets`,
      { method: "POST", formData: fd },
    );
  },
  applyGlobalEmbroideryAll: () =>
    requestFull<{ updatedCount: number }>("/admin/tipping/embroidery/apply-global", {
      method: "POST",
      body: {},
    }),
  uploadMockupModelAsset: (
    scope: string,
    viewType: TshirtViewType,
    file: File,
  ) => {
    const fd = new FormData();
    fd.append("viewType", viewType);
    fd.append("file", file);
    return requestFull<{ url: string; s3Key: string }>(
      `/admin/tipping/mockup-models/${encodeURIComponent(scope)}`,
      { method: "POST", formData: fd },
    );
  },
};

export const customizationFontsApi = {
  adminList: () => request<AdminCustomizationFont[]>("/admin/customization-fonts"),
  create: (input: AdminCustomizationFontInput) =>
    requestFull<AdminCustomizationFont>("/admin/customization-fonts", {
      method: "POST",
      body: input,
    }),
  update: (id: number, input: Partial<AdminCustomizationFontInput>) =>
    requestFull<AdminCustomizationFont>(`/admin/customization-fonts/${id}`, {
      method: "PUT",
      body: input,
    }),
  toggleStatus: (id: number, is_active: boolean) =>
    requestFull<AdminCustomizationFont>(`/admin/customization-fonts/${id}/status`, {
      method: "PATCH",
      body: { is_active },
    }),
  remove: (id: number) =>
    requestFull<{ id: number; deleted: boolean }>(`/admin/customization-fonts/${id}`, {
      method: "DELETE",
    }),
};

export const collectionsApi = {
  adminList: () => request<AdminCollection[]>("/collections/admin/list"),
  list: () => request<Collection[]>("/collections/"),
  navigation: () => request<{ segments: Segment[]; collections: Collection[] }>("/navigation/"),
  create: (input: CollectionInput) =>
    requestFull<Collection>("/collections/", { method: "POST", body: input }),
  update: (id: string, input: CollectionInput) =>
    requestFull<Collection>(`/collections/${id}`, { method: "PUT", body: input }),
  remove: (id: string) => requestFull<{ deleted: boolean }>(`/collections/${id}`, { method: "DELETE" }),
};

export const promotionsApi = {
  adminList: () => request<AdminPromotion[]>("/promotions/admin/list"),
  get: (id: string) => request<AdminPromotion>(`/promotions/admin/${id}`),
  create: (input: PromotionInput) =>
    requestFull<AdminPromotion>("/promotions/", { method: "POST", body: input }),
  update: (id: string, input: PromotionInput) =>
    requestFull<AdminPromotion>(`/promotions/${id}`, { method: "PUT", body: input }),
  remove: (id: string) => requestFull<{ deleted: boolean }>(`/promotions/${id}`, { method: "DELETE" }),
};

export const fabricsApi = {
  adminList: () => request<AdminFabric[]>("/fabrics/admin/list"),
  create: (input: FabricInput) => requestFull<AdminFabric>("/fabrics/", { method: "POST", body: input }),
  update: (id: string, input: FabricInput) =>
    requestFull<AdminFabric>(`/fabrics/${id}`, { method: "PUT", body: input }),
  remove: (id: string) => requestFull<{ deleted: boolean }>(`/fabrics/${id}`, { method: "DELETE" }),
};

export const reviewsApi = {
  adminList: () => request<AdminReview[]>("/reviews/admin/list"),
  create: (input: ReviewInput) => requestFull<AdminReview>("/reviews/", { method: "POST", body: input }),
  update: (id: string, input: ReviewInput) =>
    requestFull<AdminReview>(`/reviews/${id}`, { method: "PUT", body: input }),
  remove: (id: string) => requestFull<{ deleted: boolean }>(`/reviews/${id}`, { method: "DELETE" }),
};

export const homeContentApi = {
  get: () => request<HomeContent>("/home-content"),
  update: (input: HomeContent) =>
    requestFull<HomeContent>("/home-content", { method: "PUT", body: input }),
};

export const likesApi = {
  adminList: () => request<UserProductLike[]>("/likes/admin/list"),
};

// ---------- Leads & people ----------

export const enquiriesApi = {
  list: (params: { status?: EnquiryStatus; page: number; limit: number }) =>
    request<Paginated<Enquiry>>(`/enquiries/${qs(params)}`),
  updateStatus: (id: string, status: EnquiryStatus) =>
    requestFull<Enquiry>(`/enquiries/${id}`, { method: "PATCH", body: { status } }),
};

export const customersApi = {
  list: (params: { q?: string; role?: "CUSTOMER" | "ADMIN"; page: number; limit: number }) =>
    request<Paginated<Customer>>(`/customers/${qs(params)}`),
  get: (id: string) => request<CustomerDetail>(`/customers/${id}`),
};

export const newsletterApi = {
  list: (params: { page: number; limit: number }) =>
    request<Paginated<Subscriber>>(`/newsletter/${qs(params)}`),
};

// ---------- Upload (503 until S3 is configured) ----------

export const uploadApi = {
  image: (file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    return request<{ url: string }>("/upload/image", { method: "POST", formData: fd });
  },
};

// ---------- Customer Activities ----------

export interface CustomerActivityItem {
  id: string;
  userId?: string | null;
  userName?: string | null;
  userEmail?: string | null;
  activityType: string;
  productId?: string | null;
  productName?: string | null;
  orderId?: string | null;
  status: string;
  details?: any;
  ipAddress?: string | null;
  createdAt: string;
}

export const activityApi = {
  list: (params: {
    search?: string;
    activityType?: string;
    productId?: string;
    startDate?: string;
    endDate?: string;
    limit?: number;
    offset?: number;
  }) =>
    request<{
      items: CustomerActivityItem[];
      total: number;
      typeSummary: Record<string, number>;
    }>(`/activity${qs(params as any)}`),
};

// ---------- Customer Orders ----------

export interface AdminOrder {
  id: string;
  orderNumber: string;
  userId?: string | null;
  userName?: string | null;
  userEmail?: string | null;
  userPhone?: string | null;
  razorpayOrderId?: string | null;
  razorpayPaymentId?: string | null;
  amount: number;
  currency: string;
  status: "Order Placed" | "Processing" | "Dispatched" | string;
  paymentStatus?: string;
  items: any[];
  shippingAddress?: any;
  trackingId?: string | null;
  courierName?: string | null;
  statusUpdatedAt?: string | null;
  reviewStatus?: "Review Requested" | "Review Pending" | "Review Acknowledged" | string;
  internalRating?: number | null;
  reviewDismissedAt?: string | null;
  socialDismissed?: boolean;
  createdAt: string;
  updatedAt: string;
}

export const ordersApi = {
  list: (params: { search?: string; status?: string; limit?: number; offset?: number }) =>
    request<{ orders: AdminOrder[]; total: number }>(`/orders/admin${qs(params as any)}`),
  updateStatus: (
    id: string,
    payload: {
      status: "Order Placed" | "Processing" | "Dispatched";
      trackingId?: string;
      courierName?: string;
    }
  ) =>
    request<{ order: AdminOrder }>(`/orders/admin/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
};

// ---------- Client Portfolio ----------

export interface PortfolioClientInput {
  clientName: string;
  companyName: string;
  businessSector: string;
  category?: string;
  description: string;
  imageUrl: string;
  imageUrls?: any;
  productDetails?: string;
  displayOrder?: number;
  isActive?: boolean;
}

export const portfolioApi = {
  list: () =>
    request<{ items: any[]; total: number }>("/portfolio/admin"),
  create: (body: PortfolioClientInput) =>
    request<any>("/portfolio/admin", {
      method: "POST",
      body,
    }),
  update: (id: string, body: Partial<PortfolioClientInput>) =>
    request<any>(`/portfolio/admin/${id}`, {
      method: "PATCH",
      body,
    }),
  delete: (id: string) =>
    request<{ success: boolean; id: string }>(`/portfolio/admin/${id}`, {
      method: "DELETE",
    }),
  uploadImage: async (file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    return request<{ url: string }>("/upload/image", {
      method: "POST",
      formData: fd,
    });
  },
};

// ---------- Production Videos ----------

export interface ProductionVideoInput {
  videoTitle: string;
  videoDescription: string;
  category?: string;
  videoUrl?: string;
  thumbnailUrl: string;
  displayOrder?: number;
  isActive?: boolean;
}

export const videosApi = {
  list: () =>
    request<{ items: any[]; total: number }>("/videos/admin"),
  create: (body: ProductionVideoInput) =>
    request<any>("/videos/admin", {
      method: "POST",
      body,
    }),
  update: (id: string, body: Partial<ProductionVideoInput>) =>
    request<any>(`/videos/admin/${id}`, {
      method: "PATCH",
      body,
    }),
  delete: (id: string) =>
    request<{ success: boolean; id: string }>(`/videos/admin/${id}`, {
      method: "DELETE",
    }),
  uploadVideo: async (file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    return request<{ url: string }>("/upload/video", {
      method: "POST",
      formData: fd,
    });
  },
  uploadThumbnail: async (file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    return request<{ url: string }>("/upload/image", {
      method: "POST",
      formData: fd,
    });
  },
};


