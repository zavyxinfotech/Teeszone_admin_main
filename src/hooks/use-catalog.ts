"use client";

import { useQuery } from "@tanstack/react-query";
import { collectionsApi, customization3DApi, customizationFontsApi, fabricsApi, homeContentApi, likesApi, logoColorsApi, productsApi, reviewsApi, tippingAdminApi, tshirtColorsApi } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { AdminCustomizationFontInput, AdminProductTippingConfig, AdminTippingColorInput, AdminTippingGlobalSettings, CollectionInput, CustomizationColorModel, FabricInput, HomeContent, LogoColorInput, ProductColorModelInput, ProductInput, ReviewInput, TshirtColorUpdateInput, TshirtViewType } from "@/lib/types";
import { useApiMutation } from "./use-api-mutation";

export const keys = {
  products: ["products"] as const,
  product: (id: string) => ["products", id] as const,
  collections: ["collections"] as const,
  navigation: ["navigation"] as const,
  logoColors: ["logo-colors"] as const,
  tshirtColors: ["tshirt-colors"] as const,
  tippingGlobal: ["tipping-global"] as const,
  tippingColors: ["tipping-colors"] as const,
  tippingProducts: ["tipping-products"] as const,
  customizationFonts: ["customization-fonts"] as const,
  fabrics: ["fabrics"] as const,
  reviews: ["reviews"] as const,
  homeContent: ["home-content"] as const,
  likes: ["likes"] as const,
  promotions: ["promotions"] as const,
  promotion: (id: string) => ["promotions", id] as const,
  enquiries: ["enquiries"] as const,
  customers: ["customers"] as const,
  newsletter: ["newsletter"] as const,
  dashboard: ["dashboard"] as const,
};

// Queries only run once the admin session is in place.
export function useEnabled() {
  const { token } = useAuth();
  return !!token;
}

// ---------- Products ----------
export function useProducts() {
  const enabled = useEnabled();
  return useQuery({ queryKey: keys.products, queryFn: productsApi.adminList, enabled });
}
export function useProduct(id: string | undefined) {
  const enabled = useEnabled();
  return useQuery({
    queryKey: keys.product(id ?? ""),
    queryFn: () => productsApi.get(id!),
    enabled: enabled && !!id,
  });
}
export const useCreateProduct = (onSuccess?: (id: string) => void) =>
  useApiMutation((input: ProductInput) => productsApi.create(input), {
    invalidate: [keys.products, keys.collections, keys.dashboard],
    onSuccess: (p) => onSuccess?.(p.id),
  });
export const useUpdateProduct = (onSuccess?: () => void) =>
  useApiMutation(({ id, input }: { id: string; input: ProductInput }) => productsApi.update(id, input), {
    invalidate: [keys.products, keys.collections, keys.dashboard],
    invalidateFor: ({ id }) => [keys.product(id)],
    onSuccess: () => onSuccess?.(),
  });
export const useDeleteProduct = () =>
  useApiMutation((id: string) => productsApi.remove(id), {
    invalidate: [keys.products, keys.collections, keys.dashboard],
  });

export function useProductColorModels(slug: string | undefined) {
  const enabled = useEnabled();
  return useQuery({
    queryKey: ["product-color-models", slug ?? ""],
    queryFn: () => productsApi.getColorModels(slug!),
    enabled: enabled && !!slug,
  });
}

export const useSaveProductColorModel = (slug: string) =>
  useApiMutation((body: ProductColorModelInput) => productsApi.saveColorModel(slug, body), {
    invalidate: [["product-color-models", slug]],
  });

// ---------- Customization 3D Models ----------
export function useCustomization3DModels() {
  const enabled = useEnabled();
  return useQuery({
    queryKey: ["customization-3d-models"],
    queryFn: customization3DApi.adminList,
    enabled,
  });
}

export const useUpsertCustomization3DModel = () =>
  useApiMutation((data: Partial<CustomizationColorModel>) => customization3DApi.adminUpsert(data), {
    invalidate: [["customization-3d-models"]],
  });

export const useDeleteCustomization3DModel = () =>
  useApiMutation((id: string) => customization3DApi.adminDelete(id), {
    invalidate: [["customization-3d-models"]],
  });

// ---------- Logo Colours ----------
export function useLogoColors() {
  const enabled = useEnabled();
  return useQuery({
    queryKey: keys.logoColors,
    queryFn: logoColorsApi.adminList,
    enabled,
  });
}

export const useCreateLogoColor = (onSuccess?: () => void) =>
  useApiMutation((input: LogoColorInput) => logoColorsApi.create(input), {
    invalidate: [keys.logoColors],
    onSuccess: () => onSuccess?.(),
  });

export const useUpdateLogoColor = (onSuccess?: () => void) =>
  useApiMutation(
    ({ id, input }: { id: number; input: Partial<LogoColorInput> }) =>
      logoColorsApi.update(id, input),
    {
      invalidate: [keys.logoColors],
      onSuccess: () => onSuccess?.(),
    },
  );

export const useToggleLogoColorStatus = () =>
  useApiMutation(
    ({ id, is_active }: { id: number; is_active: boolean }) =>
      logoColorsApi.toggleStatus(id, is_active),
    {
      invalidate: [keys.logoColors],
    },
  );

export const useDeleteLogoColor = () =>
  useApiMutation((id: number) => logoColorsApi.remove(id), {
    invalidate: [keys.logoColors],
  });

// ---------- T-Shirt Colours (4-View Garment Models) ----------
export function useTshirtColors() {
  const enabled = useEnabled();
  return useQuery({
    queryKey: keys.tshirtColors,
    queryFn: tshirtColorsApi.adminList,
    enabled,
  });
}

export const useCreateTshirtColor = (onSuccess?: () => void) =>
  useApiMutation((formData: FormData) => tshirtColorsApi.create(formData), {
    invalidate: [keys.tshirtColors],
    onSuccess: () => onSuccess?.(),
  });

export const useUpdateTshirtColor = (onSuccess?: () => void) =>
  useApiMutation(
    ({ id, input }: { id: number; input: TshirtColorUpdateInput }) =>
      tshirtColorsApi.update(id, input),
    {
      invalidate: [keys.tshirtColors],
      onSuccess: () => onSuccess?.(),
    },
  );

export const useToggleTshirtColorStatus = () =>
  useApiMutation(
    ({ id, is_active }: { id: number; is_active: boolean }) =>
      tshirtColorsApi.toggleStatus(id, is_active),
    {
      invalidate: [keys.tshirtColors],
    },
  );

export const useDeleteTshirtColor = () =>
  useApiMutation((id: number) => tshirtColorsApi.remove(id), {
    invalidate: [keys.tshirtColors],
  });

export const useReplaceTshirtViewImage = () =>
  useApiMutation(
    ({ id, view, file }: { id: number; view: TshirtViewType; file: File }) =>
      tshirtColorsApi.replaceViewImage(id, view, file),
    {
      invalidate: [keys.tshirtColors],
    },
  );

export const useDeleteTshirtViewImage = () =>
  useApiMutation(
    ({ id, view }: { id: number; view: TshirtViewType }) =>
      tshirtColorsApi.deleteViewImage(id, view),
    {
      invalidate: [keys.tshirtColors],
    },
  );

// ---------- Collections ----------
export function useCollections() {
  const enabled = useEnabled();
  return useQuery({ queryKey: keys.collections, queryFn: collectionsApi.adminList, enabled });
}
export function useNavigation() {
  const enabled = useEnabled();
  return useQuery({ queryKey: keys.navigation, queryFn: collectionsApi.navigation, enabled });
}
export const useCreateCollection = (onSuccess?: () => void) =>
  useApiMutation((input: CollectionInput) => collectionsApi.create(input), {
    invalidate: [keys.collections, keys.navigation, keys.dashboard],
    onSuccess: () => onSuccess?.(),
  });
export const useUpdateCollection = (onSuccess?: () => void) =>
  useApiMutation(({ id, input }: { id: string; input: CollectionInput }) => collectionsApi.update(id, input), {
    invalidate: [keys.collections, keys.navigation, keys.products],
    onSuccess: () => onSuccess?.(),
  });
export const useDeleteCollection = () =>
  useApiMutation((id: string) => collectionsApi.remove(id), {
    invalidate: [keys.collections, keys.navigation, keys.products, keys.dashboard],
  });

// ---------- Fabrics ----------
export function useFabrics() {
  const enabled = useEnabled();
  return useQuery({ queryKey: keys.fabrics, queryFn: fabricsApi.adminList, enabled });
}
export const useCreateFabric = (onSuccess?: () => void) =>
  useApiMutation((input: FabricInput) => fabricsApi.create(input), {
    invalidate: [keys.fabrics],
    onSuccess: () => onSuccess?.(),
  });
export const useUpdateFabric = (onSuccess?: () => void) =>
  useApiMutation(({ id, input }: { id: string; input: FabricInput }) => fabricsApi.update(id, input), {
    invalidate: [keys.fabrics],
    onSuccess: () => onSuccess?.(),
  });
export const useDeleteFabric = () =>
  useApiMutation((id: string) => fabricsApi.remove(id), { invalidate: [keys.fabrics] });

// ---------- Reviews ----------
export function useReviews() {
  const enabled = useEnabled();
  return useQuery({ queryKey: keys.reviews, queryFn: reviewsApi.adminList, enabled });
}
export const useCreateReview = (onSuccess?: () => void) =>
  useApiMutation((input: ReviewInput) => reviewsApi.create(input), {
    invalidate: [keys.reviews, keys.dashboard],
    onSuccess: () => onSuccess?.(),
  });
export const useUpdateReview = (onSuccess?: () => void) =>
  useApiMutation(({ id, input }: { id: string; input: ReviewInput }) => reviewsApi.update(id, input), {
    invalidate: [keys.reviews, keys.dashboard],
    onSuccess: () => onSuccess?.(),
  });
export const useDeleteReview = () =>
  useApiMutation((id: string) => reviewsApi.remove(id), { invalidate: [keys.reviews, keys.dashboard] });

// ---------- Home Content ----------
export function useHomeContent() {
  const enabled = useEnabled();
  return useQuery({ queryKey: keys.homeContent, queryFn: homeContentApi.get, enabled });
}

export const useUpdateHomeContent = (onSuccess?: () => void) =>
  useApiMutation((input: HomeContent) => homeContentApi.update(input), {
    invalidate: [keys.homeContent],
    onSuccess: () => onSuccess?.(),
  });

// ---------- Product Likes ----------
export function useLikes() {
  const enabled = useEnabled();
  return useQuery({ queryKey: keys.likes, queryFn: likesApi.adminList, enabled });
}

// ---------- Tipping Management ----------
export function useTippingGlobal() {
  const enabled = useEnabled();
  return useQuery({ queryKey: keys.tippingGlobal, queryFn: tippingAdminApi.getGlobal, enabled });
}
export const useUpdateTippingGlobal = () =>
  useApiMutation((input: Partial<AdminTippingGlobalSettings>) => tippingAdminApi.updateGlobal(input), {
    invalidate: [keys.tippingGlobal],
  });

export function useTippingColors() {
  const enabled = useEnabled();
  return useQuery({ queryKey: keys.tippingColors, queryFn: () => tippingAdminApi.listColors(false), enabled });
}
export const useCreateTippingColor = (onSuccess?: () => void) =>
  useApiMutation((input: AdminTippingColorInput) => tippingAdminApi.createColor(input), {
    invalidate: [keys.tippingColors],
    onSuccess: () => onSuccess?.(),
  });
export const useUpdateTippingColor = (onSuccess?: () => void) =>
  useApiMutation(
    ({ id, input }: { id: number; input: Partial<AdminTippingColorInput> }) =>
      tippingAdminApi.updateColor(id, input),
    { invalidate: [keys.tippingColors], onSuccess: () => onSuccess?.() },
  );
export const useToggleTippingColorStatus = () =>
  useApiMutation(
    ({ id, is_active }: { id: number; is_active: boolean }) =>
      tippingAdminApi.toggleColorStatus(id, is_active),
    { invalidate: [keys.tippingColors] },
  );
export const useDeleteTippingColor = () =>
  useApiMutation((id: number) => tippingAdminApi.removeColor(id), {
    invalidate: [keys.tippingColors],
  });

export function useTippingProducts() {
  const enabled = useEnabled();
  return useQuery({ queryKey: keys.tippingProducts, queryFn: tippingAdminApi.listProducts, enabled });
}
export const useUpsertTippingProduct = () =>
  useApiMutation(
    ({ productId, input }: { productId: string; input: Partial<AdminProductTippingConfig> }) =>
      tippingAdminApi.upsertProduct(productId, input),
    { invalidate: [keys.tippingProducts] },
  );
export const useUploadTippingAsset = () =>
  useApiMutation(
    ({
      productId,
      assetType,
      file,
    }: {
      productId: string;
      assetType:
        | "front_mockup"
        | "back_mockup"
        | "front_collar_mask"
        | "back_collar_mask"
        | "left_sleeve_mask"
        | "right_sleeve_mask";
      file: File;
    }) => tippingAdminApi.uploadProductAsset(productId, assetType, file),
    { invalidate: [keys.tippingProducts] },
  );

export const useApplyGlobalEmbroideryAll = () =>
  useApiMutation(() => tippingAdminApi.applyGlobalEmbroideryAll(), {
    invalidate: [keys.tippingProducts, keys.tippingGlobal],
  });

export const useUploadMockupModelAsset = () =>
  useApiMutation(
    ({ scope, viewType, file }: { scope: string; viewType: TshirtViewType; file: File }) =>
      tippingAdminApi.uploadMockupModelAsset(scope, viewType, file),
    { invalidate: [keys.tippingGlobal, keys.tippingProducts] },
  );

// ---------- Customization Fonts ----------
export function useCustomizationFonts() {
  const enabled = useEnabled();
  return useQuery({
    queryKey: keys.customizationFonts,
    queryFn: customizationFontsApi.adminList,
    enabled,
  });
}

export const useCreateCustomizationFont = (onSuccess?: () => void) =>
  useApiMutation((input: AdminCustomizationFontInput) => customizationFontsApi.create(input), {
    invalidate: [keys.customizationFonts],
    onSuccess: () => onSuccess?.(),
  });

export const useToggleCustomizationFontStatus = () =>
  useApiMutation(
    ({ id, is_active }: { id: number; is_active: boolean }) =>
      customizationFontsApi.toggleStatus(id, is_active),
    { invalidate: [keys.customizationFonts] },
  );

export const useDeleteCustomizationFont = () =>
  useApiMutation((id: number) => customizationFontsApi.remove(id), {
    invalidate: [keys.customizationFonts],
  });
