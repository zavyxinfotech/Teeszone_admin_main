"use client";

import {
  Check,
  ImagePlus,
  Loader2,
  Pencil,
  Plus,
  Save,
  Sliders,
  Sparkles,
  Trash2,
  Type as TypeIcon,
} from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/PageHeader";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { FormRow } from "@/components/shared/FormRow";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  useApplyGlobalEmbroideryAll,
  useCreateCustomizationFont,
  useCreateTippingColor,
  useCustomizationFonts,
  useDeleteCustomizationFont,
  useDeleteTippingColor,
  useProducts,
  useTippingColors,
  useTippingGlobal,
  useTippingProducts,
  useToggleCustomizationFontStatus,
  useToggleTippingColorStatus,
  useTshirtColors,
  useUpdateTippingColor,
  useUpdateTippingGlobal,
  useUploadMockupModelAsset,
  useUploadTippingAsset,
  useUpsertTippingProduct,
} from "@/hooks/use-catalog";
import { API_URL } from "@/lib/api";
import type {
  AdminCustomizationFont,
  AdminCustomizationFontInput,
  AdminProductMockupOverride,
  AdminProductTippingConfig,
  AdminSharedMockupConfig,
  AdminTippingColor,
  AdminTippingGlobalSettings,
  FontCategoryType,
  ProductLogoConfig,
  TippingType,
  TshirtViewType,
} from "@/lib/types";

const API_ORIGIN = API_URL.replace(/\/api\/?$/, "");
const STORE_ORIGIN = process.env.NEXT_PUBLIC_STORE_URL ?? "http://localhost:3000/shop";

function resolveAssetUrl(url?: string | null): string | null {
  if (!url) return null;
  if (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("data:") || url.startsWith("blob:")) {
    return url;
  }
  if (url.startsWith("/api/")) return `${API_ORIGIN}${url}`;
  return `${STORE_ORIGIN.replace(/\/$/, "")}${url.startsWith("/") ? url : `/${url}`}`;
}

interface PreviewState {
  collarType: TippingType;
  collarColor: string;
  leftType: TippingType;
  leftColor: string;
  rightType: TippingType;
  rightColor: string;
  thickness: number;
  spacing: number;
  geometry: {
    collarOffsetX: number;
    collarOffsetY: number;
    collarScale: number;
    leftSleeveOffsetX: number;
    leftSleeveOffsetY: number;
    rightSleeveOffsetX: number;
    rightSleeveOffsetY: number;
    sleeveScale: number;
  };
}

function buildAdminPreviewPaths(view: TshirtViewType, p: PreviewState): string {
  const gap = (t: number, s: number) => Math.max(4, Math.min(18, s + t * 0.6));
  const strokePair = (outer: string, inner: string, type: TippingType, color: string, t: number) => {
    if (type === "none") return "";
    const safeColor = /^#[0-9A-Fa-f]{6}$/.test(color) ? color : "#FFFFFF";
    const w = Math.max(1.5, Math.min(12, t));
    if (type === "single") {
      return `<path d="${outer}" fill="none" stroke="${safeColor}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="0.93" />`;
    }
    return `<path d="${outer}" fill="none" stroke="${safeColor}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="0.93" /><path d="${inner}" fill="none" stroke="${safeColor}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="0.93" />`;
  };

  const g = p.geometry;
  const tf = (ox: number, oy: number, sc: number, px: number, py: number) =>
    ox || oy || sc !== 1
      ? `transform="translate(${ox}, ${oy}) translate(${px}, ${py}) scale(${sc}) translate(${-px}, ${-py})"`
      : "";

  const cGap = gap(p.thickness, p.spacing);
  const sGap = gap(p.thickness, p.spacing);

  if (view === "front") {
    const collar =
      p.collarType !== "none"
        ? `<g ${tf(g.collarOffsetX, g.collarOffsetY, g.collarScale, 500, 100)} clip-path="url(#adm-clip-front-collar)">` +
          strokePair(
            "M 398,32 Q 380,75 403,159 Q 449,142 491,126",
            `M ${398 + cGap * 0.65},${32 + cGap * 0.55} Q ${380 + cGap * 0.85},76 ${404 + cGap * 0.45},${159 - cGap * 0.92} Q 449,${142 - cGap * 0.82} ${490 - cGap * 0.25},${126 - cGap * 0.72}`,
            p.collarType,
            p.collarColor,
            p.thickness
          ) +
          strokePair(
            "M 599,32 Q 619,75 597,159 Q 551,142 509,126",
            `M ${599 - cGap * 0.65},${32 + cGap * 0.55} Q ${619 - cGap * 0.85},76 ${596 - cGap * 0.45},${159 - cGap * 0.92} Q 551,${142 - cGap * 0.82} ${510 + cGap * 0.25},${126 - cGap * 0.72}`,
            p.collarType,
            p.collarColor,
            p.thickness
          ) +
          `</g>`
        : "";
    const rightS =
      p.rightType !== "none"
        ? `<g ${tf(g.rightSleeveOffsetX, g.rightSleeveOffsetY, g.sleeveScale, 175, 425)}>` +
          strokePair("M 92,414 Q 165,431 240,427", `M 95,${414 - sGap} Q 165,${431 - sGap} 241,${427 - sGap}`, p.rightType, p.rightColor, p.thickness) +
          `</g>`
        : "";
    const leftS =
      p.leftType !== "none"
        ? `<g ${tf(g.leftSleeveOffsetX, g.leftSleeveOffsetY, g.sleeveScale, 825, 425)}>` +
          strokePair("M 908,414 Q 835,431 760,427", `M 905,${414 - sGap} Q 835,${431 - sGap} 759,${427 - sGap}`, p.leftType, p.leftColor, p.thickness) +
          `</g>`
        : "";
    return collar + rightS + leftS;
  }

  if (view === "back") {
    const collar =
      p.collarType !== "none"
        ? `<g ${tf(g.collarOffsetX, g.collarOffsetY, g.collarScale, 500, 60)}>` +
          strokePair("M 374,56 Q 500,46 626,57", `M 377,${56 - cGap} Q 500,${46 - cGap} 623,${57 - cGap}`, p.collarType, p.collarColor, p.thickness) +
          `</g>`
        : "";
    const leftS =
      p.leftType !== "none"
        ? `<g ${tf(g.leftSleeveOffsetX, g.leftSleeveOffsetY, g.sleeveScale, 175, 425)}>` +
          strokePair("M 98,415 Q 170,432 243,428", `M 101,${415 - sGap} Q 170,${432 - sGap} 244,${428 - sGap}`, p.leftType, p.leftColor, p.thickness) +
          `</g>`
        : "";
    const rightS =
      p.rightType !== "none"
        ? `<g ${tf(g.rightSleeveOffsetX, g.rightSleeveOffsetY, g.sleeveScale, 825, 425)}>` +
          strokePair("M 902,415 Q 830,432 757,428", `M 899,${415 - sGap} Q 830,${432 - sGap} 756,${428 - sGap}`, p.rightType, p.rightColor, p.thickness) +
          `</g>`
        : "";
    return collar + leftS + rightS;
  }

  if (view === "left") {
    const collar =
      p.collarType !== "none"
        ? `<g ${tf(g.collarOffsetX, g.collarOffsetY, g.collarScale, 495, 105)}>` +
          strokePair(
            "M 575,55 Q 492,102 411,158",
            `M ${575 - cGap * 0.45},${55 - cGap * 0.85} Q ${492 - cGap * 0.45},${102 - cGap * 0.85} ${411 - cGap * 0.45},${158 - cGap * 0.85}`,
            p.collarType,
            p.collarColor,
            p.thickness
          ) +
          `</g>`
        : "";
    const sleeve =
      p.leftType !== "none"
        ? `<g ${tf(g.leftSleeveOffsetX, g.leftSleeveOffsetY, g.sleeveScale, 550, 420)}>` +
          strokePair("M 476,422 Q 554,412 632,424", `M 477,${422 - sGap} Q 554,${412 - sGap} 631,${424 - sGap}`, p.leftType, p.leftColor, p.thickness) +
          `</g>`
        : "";
    return collar + sleeve;
  }

  const collar =
    p.collarType !== "none"
      ? `<g ${tf(g.collarOffsetX, g.collarOffsetY, g.collarScale, 505, 105)}>` +
        strokePair(
          "M 418,52 Q 505,100 584,155",
          `M ${418 + cGap * 0.45},${52 - cGap * 0.85} Q ${505 + cGap * 0.45},${100 - cGap * 0.85} ${584 + cGap * 0.45},${155 - cGap * 0.85}`,
          p.collarType,
          p.collarColor,
          p.thickness
        ) +
        `</g>`
      : "";
  const sleeve =
    p.rightType !== "none"
      ? `<g ${tf(g.rightSleeveOffsetX, g.rightSleeveOffsetY, g.sleeveScale, 446, 420)}>` +
        strokePair("M 368,424 Q 446,412 524,422", `M 369,${424 - sGap} Q 446,${412 - sGap} 523,${422 - sGap}`, p.rightType, p.rightColor, p.thickness) +
        `</g>`
      : "";
  return collar + sleeve;
}

function GlobalSettingsForm({
  initial,
  onSave,
  saving,
  onApplyGlobalEmbroideryAll,
  applyingAll,
}: {
  initial: AdminTippingGlobalSettings;
  onSave: (v: Partial<AdminTippingGlobalSettings>) => Promise<void>;
  saving: boolean;
  onApplyGlobalEmbroideryAll: () => Promise<void>;
  applyingAll: boolean;
}) {
  const [form, setForm] = useState<AdminTippingGlobalSettings>(initial);

  const toggleRows: Array<{
    key: keyof AdminTippingGlobalSettings;
    label: string;
    desc: string;
  }> = [
    {
      key: "tipping_enabled",
      label: "Enable Tipping Customization Globally",
      desc: "Master switch controlling tipping visibility across all products.",
    },
    {
      key: "single_tipping_enabled",
      label: "Allow Single Stripe Tipping",
      desc: "Allow customers to select single stripe collar/cuff tipping.",
    },
    {
      key: "double_tipping_enabled",
      label: "Allow Double Stripe Tipping",
      desc: "Allow customers to select parallel double stripe tipping.",
    },
    {
      key: "allow_custom_colors",
      label: "Allow Custom Customer Colour Picker",
      desc: "Display a custom HEX picker alongside your curated swatches.",
    },
    {
      key: "allow_independent_sleeves",
      label: "Independent Left & Right Sleeve Customization",
      desc: "Customers can pick distinct colours/styles for Left vs Right sleeve.",
    },
    {
      key: "allow_independent_front_back",
      label: "Independent Front & Back Tipping",
      desc: "Allow unchecking 'Apply Same Style to Front & Back'.",
    },
    {
      key: "allow_independent_double_colors",
      label: "Distinct Secondary Colour for Double Stripes",
      desc: "Allow choosing a different colour for the inner stripe in double tipping.",
    },
    {
      key: "allow_customer_thickness",
      label: "Customer Stripe Thickness Control",
      desc: "Allow customers to adjust stripe thickness (2–9px) in Studio.",
    },
    {
      key: "allow_customer_spacing",
      label: "Customer Double-Stripe Spacing Control",
      desc: "Allow customers to adjust parallel spacing in Double Tipping.",
    },
  ];

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-base">Global Tipping Controls</CardTitle>
        <Button
          onClick={() => void onSave(form)}
          disabled={saving}
          className="bg-[#80011F] hover:bg-[#660118] text-white"
        >
          {saving ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Save className="mr-1.5 h-4 w-4" />}
          Save Global Rules
        </Button>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Global Embroidery Quantity Threshold */}
        <div className="rounded-lg border border-rose-200 bg-rose-50/40 p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-sm font-semibold">Global Embroidery Eligibility Rule</p>
              <p className="text-xs text-muted-foreground">
                Customers see &amp; can select Embroidery ONLY when selected quantity exceeds the threshold (qty &gt; threshold).
              </p>
            </div>
            <Switch
              checked={form.embroidery_enabled ?? true}
              onCheckedChange={(checked) =>
                setForm((prev) => ({ ...prev, embroidery_enabled: checked }))
              }
            />
          </div>
          <div className="flex flex-wrap items-end gap-3">
            <div className="w-56">
              <FormRow label="Global Min Quantity Threshold (pcs)">
                <Input
                  type="number"
                  min={0}
                  max={100000}
                  value={form.embroidery_min_qty ?? 100}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      embroidery_min_qty: Math.max(0, Number(e.target.value) || 0),
                    }))
                  }
                />
              </FormRow>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={applyingAll}
              onClick={() => void onApplyGlobalEmbroideryAll()}
            >
              {applyingAll ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : null}
              Apply Global Threshold to All Products
            </Button>
          </div>
        </div>

        {toggleRows.map((row) => (
          <div
            key={row.key}
            className="flex items-center justify-between rounded-lg border px-3.5 py-2.5"
          >
            <div className="pr-4">
              <p className="text-sm font-medium">{row.label}</p>
              <p className="text-xs text-muted-foreground">{row.desc}</p>
            </div>
            <Switch
              checked={Boolean(form[row.key])}
              onCheckedChange={(checked) =>
                setForm((prev) => ({ ...prev, [row.key]: checked }))
              }
            />
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

function DefaultsForm({
  initial,
  onSave,
  saving,
}: {
  initial: AdminTippingGlobalSettings;
  onSave: (v: Partial<AdminTippingGlobalSettings>) => Promise<void>;
  saving: boolean;
}) {
  const [thickness, setThickness] = useState(initial.default_thickness);
  const [spacing, setSpacing] = useState(initial.default_spacing);
  const [collarHex, setCollarHex] = useState(initial.default_collar_color);
  const [leftHex, setLeftHex] = useState(initial.default_left_sleeve_color);
  const [rightHex, setRightHex] = useState(initial.default_right_sleeve_color);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-base">Default Collar &amp; Sleeve Configuration</CardTitle>
        <Button
          onClick={() =>
            void onSave({
              default_thickness: Number(thickness),
              default_spacing: Number(spacing),
              default_collar_color: collarHex.toUpperCase(),
              default_left_sleeve_color: leftHex.toUpperCase(),
              default_right_sleeve_color: rightHex.toUpperCase(),
            })
          }
          disabled={saving}
          className="bg-[#80011F] hover:bg-[#660118] text-white"
        >
          {saving ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Save className="mr-1.5 h-4 w-4" />}
          Save Defaults
        </Button>
      </CardHeader>
      <CardContent className="grid gap-4 sm:grid-cols-2">
        <FormRow label="Default Stripe Thickness (px)">
          <Input
            type="number"
            min={1}
            max={12}
            step={0.5}
            value={thickness}
            onChange={(e) => setThickness(Number(e.target.value))}
          />
        </FormRow>
        <FormRow label="Default Double-Stripe Spacing (px)">
          <Input
            type="number"
            min={2}
            max={24}
            step={1}
            value={spacing}
            onChange={(e) => setSpacing(Number(e.target.value))}
          />
        </FormRow>
        <FormRow label="Default Collar Tipping HEX">
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={collarHex}
              onChange={(e) => setCollarHex(e.target.value.toUpperCase())}
              className="h-9 w-12 rounded border cursor-pointer"
            />
            <Input
              value={collarHex}
              onChange={(e) => setCollarHex(e.target.value)}
            />
          </div>
        </FormRow>
        <FormRow label="Default Left Sleeve HEX">
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={leftHex}
              onChange={(e) => setLeftHex(e.target.value.toUpperCase())}
              className="h-9 w-12 rounded border cursor-pointer"
            />
            <Input
              value={leftHex}
              onChange={(e) => setLeftHex(e.target.value)}
            />
          </div>
        </FormRow>
        <FormRow label="Default Right Sleeve HEX">
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={rightHex}
              onChange={(e) => setRightHex(e.target.value.toUpperCase())}
              className="h-9 w-12 rounded border cursor-pointer"
            />
            <Input
              value={rightHex}
              onChange={(e) => setRightHex(e.target.value)}
            />
          </div>
        </FormRow>
      </CardContent>
    </Card>
  );
}

function ColorDialogForm({
  editing,
  open,
  onClose,
  onSubmit,
  saving,
}: {
  editing: AdminTippingColor | null;
  open: boolean;
  onClose: () => void;
  onSubmit: (val: {
    color_name: string;
    color_code: string;
    allow_collar: boolean;
    allow_sleeve: boolean;
    display_order: number;
    is_active: boolean;
  }) => Promise<void>;
  saving: boolean;
}) {
  const [name, setName] = useState(editing?.color_name || "");
  const [hex, setHex] = useState(editing?.color_code || "#FFFFFF");
  const [allowCollar, setAllowCollar] = useState(editing?.allow_collar ?? true);
  const [allowSleeve, setAllowSleeve] = useState(editing?.allow_sleeve ?? true);
  const [order, setOrder] = useState(editing?.display_order ?? 10);
  const [active, setActive] = useState(editing?.is_active ?? true);

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-[440px]">
        <DialogHeader>
          <DialogTitle>{editing ? "Edit Tipping Colour" : "Add Tipping Colour"}</DialogTitle>
          <DialogDescription>
            Configure tipping yarn colours available to customers for collar and sleeves.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3 py-2">
          <FormRow label="Colour Name">
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Burgundy" />
          </FormRow>
          <FormRow label="HEX Colour Code">
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={/^#[0-9A-Fa-f]{6}$/.test(hex) ? hex : "#FFFFFF"}
                onChange={(e) => setHex(e.target.value.toUpperCase())}
                className="h-9 w-12 rounded border cursor-pointer"
              />
              <Input value={hex} onChange={(e) => setHex(e.target.value.toUpperCase())} />
            </div>
          </FormRow>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex items-center justify-between rounded border px-3 py-2">
              <span className="text-xs font-medium">Allow on Collar</span>
              <Switch checked={allowCollar} onCheckedChange={setAllowCollar} />
            </div>
            <div className="flex items-center justify-between rounded border px-3 py-2">
              <span className="text-xs font-medium">Allow on Sleeves</span>
              <Switch checked={allowSleeve} onCheckedChange={setAllowSleeve} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <FormRow label="Display Order">
              <Input
                type="number"
                min={0}
                value={order}
                onChange={(e) => setOrder(Number(e.target.value))}
              />
            </FormRow>
            <div className="flex items-center justify-between rounded border px-3 py-2 mt-5">
              <span className="text-xs font-medium">Active</span>
              <Switch checked={active} onCheckedChange={setActive} />
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            disabled={saving || !name.trim() || !/^#[0-9A-Fa-f]{6}$/.test(hex)}
            onClick={() =>
              void onSubmit({
                color_name: name.trim(),
                color_code: hex.toUpperCase(),
                allow_collar: allowCollar,
                allow_sleeve: allowSleeve,
                display_order: order,
                is_active: active,
              })
            }
            className="bg-[#80011F] hover:bg-[#660118] text-white"
          >
            {saving && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
            {editing ? "Save Changes" : "Create Colour"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ProductTippingEditor({
  productId,
  existingConfig,
  globalEmbroideryMinQty,
  colors,
  onSave,
  onUploadAsset,
  onUploadModelOverride,
  saving,
  uploadingAsset,
  onPreviewUpdate,
}: {
  productId: string;
  existingConfig?: AdminProductTippingConfig;
  globalEmbroideryMinQty: number;
  colors: AdminTippingColor[];
  onSave: (input: Partial<AdminProductTippingConfig>) => Promise<void>;
  onUploadAsset: (
    assetType:
      | "front_mockup"
      | "back_mockup"
      | "front_collar_mask"
      | "back_collar_mask"
      | "left_sleeve_mask"
      | "right_sleeve_mask",
    file: File
  ) => Promise<void>;
  onUploadModelOverride: (viewType: TshirtViewType, file: File) => Promise<void>;
  saving: boolean;
  uploadingAsset: boolean;
  onPreviewUpdate: (p: Partial<PreviewState>) => void;
}) {
  const [form, setForm] = useState<Partial<AdminProductTippingConfig>>(() => ({
    tipping_enabled: existingConfig?.tipping_enabled ?? true,
    single_tipping_enabled: existingConfig?.single_tipping_enabled ?? true,
    double_tipping_enabled: existingConfig?.double_tipping_enabled ?? true,
    collar_tipping_enabled: existingConfig?.collar_tipping_enabled ?? true,
    collar_tipping_type: existingConfig?.collar_tipping_type ?? "none",
    collar_tipping_colour: existingConfig?.collar_tipping_colour ?? "#FFFFFF",
    collar_stripe_thickness: existingConfig?.collar_stripe_thickness ?? 4,
    collar_stripe_spacing: existingConfig?.collar_stripe_spacing ?? 8,
    left_sleeve_tipping_enabled: existingConfig?.left_sleeve_tipping_enabled ?? true,
    left_sleeve_tipping_type: existingConfig?.left_sleeve_tipping_type ?? "none",
    left_sleeve_tipping_colour: existingConfig?.left_sleeve_tipping_colour ?? "#FFFFFF",
    right_sleeve_tipping_enabled: existingConfig?.right_sleeve_tipping_enabled ?? true,
    right_sleeve_tipping_type: existingConfig?.right_sleeve_tipping_type ?? "none",
    right_sleeve_tipping_colour: existingConfig?.right_sleeve_tipping_colour ?? "#FFFFFF",
    sync_both_sleeves: existingConfig?.sync_both_sleeves ?? false,
    sync_front_back: existingConfig?.sync_front_back ?? true,
    allowed_color_ids: existingConfig?.allowed_color_ids ?? null,
    embroidery_min_qty_override: existingConfig?.embroidery_min_qty_override ?? null,
    mockup_override_config: existingConfig?.mockup_override_config ?? {
      use_override: false,
      front_model_url: null,
      front_model_key: null,
      back_model_url: null,
      back_model_key: null,
      left_model_url: null,
      left_model_key: null,
      right_model_url: null,
      right_model_key: null,
    },
    thickness_min: existingConfig?.thickness_min ?? 2,
    thickness_max: existingConfig?.thickness_max ?? 9,
    logo_config: {
      logo_enabled: existingConfig?.logo_config?.logo_enabled ?? true,
      bg_removal_enabled: existingConfig?.logo_config?.bg_removal_enabled ?? true,
      crop_enabled: existingConfig?.logo_config?.crop_enabled ?? true,
      allowed_formats: existingConfig?.logo_config?.allowed_formats ?? ["PNG", "JPG", "JPEG", "WEBP", "SVG"],
      max_resolution_px: existingConfig?.logo_config?.max_resolution_px ?? 8000,
      max_file_size_mb: existingConfig?.logo_config?.max_file_size_mb ?? 25,
      embroidery_enabled: existingConfig?.logo_config?.embroidery_enabled ?? true,
      printing_enabled: existingConfig?.logo_config?.printing_enabled ?? true,
    },
    is_published: existingConfig?.is_published ?? true,
    geometry_config: existingConfig?.geometry_config ?? {
      collarOffsetX: 0,
      collarOffsetY: 0,
      collarScale: 1,
      leftSleeveOffsetX: 0,
      leftSleeveOffsetY: 0,
      rightSleeveOffsetX: 0,
      rightSleeveOffsetY: 0,
      sleeveScale: 1,
    },
  }));

  const geom = (form.geometry_config || {}) as Record<string, number>;
  const updateGeom = (key: string, val: number) => {
    const nextGeom = { ...geom, [key]: val };
    setForm((prev) => ({ ...prev, geometry_config: nextGeom }));
    onPreviewUpdate({
      geometry: {
        collarOffsetX: nextGeom.collarOffsetX || 0,
        collarOffsetY: nextGeom.collarOffsetY || 0,
        collarScale: nextGeom.collarScale || 1,
        leftSleeveOffsetX: nextGeom.leftSleeveOffsetX || 0,
        leftSleeveOffsetY: nextGeom.leftSleeveOffsetY || 0,
        rightSleeveOffsetX: nextGeom.rightSleeveOffsetX || 0,
        rightSleeveOffsetY: nextGeom.rightSleeveOffsetY || 0,
        sleeveScale: nextGeom.sleeveScale || 1,
      },
    });
  };

  const assets = existingConfig?.overlay_assets || {};
  const assetSlots: Array<{
    key:
      | "front_mockup"
      | "back_mockup"
      | "front_collar_mask"
      | "back_collar_mask"
      | "left_sleeve_mask"
      | "right_sleeve_mask";
    urlField: string;
    label: string;
  }> = [
    { key: "front_mockup", urlField: "frontMockupUrl", label: "Front Mockup Base" },
    { key: "back_mockup", urlField: "backMockupUrl", label: "Back Mockup Base" },
    { key: "front_collar_mask", urlField: "frontCollarMaskUrl", label: "Front Collar Overlay" },
    { key: "back_collar_mask", urlField: "backCollarMaskUrl", label: "Back Collar Overlay" },
    { key: "left_sleeve_mask", urlField: "leftSleeveMaskUrl", label: "Left Sleeve Overlay" },
    { key: "right_sleeve_mask", urlField: "rightSleeveMaskUrl", label: "Right Sleeve Overlay" },
  ];

  const allowedSet = new Set(form.allowed_color_ids || []);
  const logoCfg: ProductLogoConfig = form.logo_config || {
    logo_enabled: true,
    bg_removal_enabled: true,
    crop_enabled: true,
    allowed_formats: ["PNG", "JPG", "JPEG", "WEBP", "SVG"],
    max_resolution_px: 8000,
    max_file_size_mb: 25,
    embroidery_enabled: true,
    printing_enabled: true,
  };
  const updateLogoCfg = (patch: Partial<ProductLogoConfig>) =>
    setForm((p) => ({ ...p, logo_config: { ...logoCfg, ...patch } }));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/20 p-3">
        <div className="flex flex-wrap items-center gap-4">
          <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
            <Switch
              checked={Boolean(form.tipping_enabled)}
              onCheckedChange={(v) => setForm((p) => ({ ...p, tipping_enabled: v }))}
            />
            Product Tipping Enabled
          </label>
          <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
            <Switch
              checked={Boolean(form.single_tipping_enabled)}
              onCheckedChange={(v) => setForm((p) => ({ ...p, single_tipping_enabled: v }))}
            />
            Single
          </label>
          <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
            <Switch
              checked={Boolean(form.double_tipping_enabled)}
              onCheckedChange={(v) => setForm((p) => ({ ...p, double_tipping_enabled: v }))}
            />
            Double
          </label>
          <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
            <Switch
              checked={Boolean(form.is_published)}
              onCheckedChange={(v) => setForm((p) => ({ ...p, is_published: v }))}
            />
            Published
          </label>
        </div>

        <Button
          onClick={() => void onSave(form)}
          disabled={saving || !productId}
          className="bg-[#80011F] hover:bg-[#660118] text-white"
        >
          {saving ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Save className="mr-1.5 h-4 w-4" />}
          Save Product Config
        </Button>
      </div>

      {/* Area Availability & Defaults */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-lg border p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold">Collar Area</span>
            <Switch
              checked={Boolean(form.collar_tipping_enabled)}
              onCheckedChange={(v) => setForm((p) => ({ ...p, collar_tipping_enabled: v }))}
            />
          </div>
          <select
            value={form.collar_tipping_type || "none"}
            onChange={(e) => {
              const t = e.target.value as TippingType;
              setForm((p) => ({ ...p, collar_tipping_type: t }));
              onPreviewUpdate({ collarType: t });
            }}
            className="w-full rounded border px-2 py-1 text-xs"
          >
            <option value="none">Default: No Tipping</option>
            <option value="single">Default: Single</option>
            <option value="double">Default: Double</option>
          </select>
          <Input
            type="color"
            value={form.collar_tipping_colour || "#FFFFFF"}
            onChange={(e) => {
              const c = e.target.value.toUpperCase();
              setForm((p) => ({ ...p, collar_tipping_colour: c }));
              onPreviewUpdate({ collarColor: c });
            }}
            className="h-8 w-full cursor-pointer"
          />
        </div>

        <div className="rounded-lg border p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold">Left Sleeve Area</span>
            <Switch
              checked={Boolean(form.left_sleeve_tipping_enabled)}
              onCheckedChange={(v) => setForm((p) => ({ ...p, left_sleeve_tipping_enabled: v }))}
            />
          </div>
          <select
            value={form.left_sleeve_tipping_type || "none"}
            onChange={(e) => {
              const t = e.target.value as TippingType;
              setForm((p) => ({ ...p, left_sleeve_tipping_type: t }));
              onPreviewUpdate({ leftType: t });
            }}
            className="w-full rounded border px-2 py-1 text-xs"
          >
            <option value="none">Default: No Tipping</option>
            <option value="single">Default: Single</option>
            <option value="double">Default: Double</option>
          </select>
          <Input
            type="color"
            value={form.left_sleeve_tipping_colour || "#FFFFFF"}
            onChange={(e) => {
              const c = e.target.value.toUpperCase();
              setForm((p) => ({ ...p, left_sleeve_tipping_colour: c }));
              onPreviewUpdate({ leftColor: c });
            }}
            className="h-8 w-full cursor-pointer"
          />
        </div>

        <div className="rounded-lg border p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold">Right Sleeve Area</span>
            <Switch
              checked={Boolean(form.right_sleeve_tipping_enabled)}
              onCheckedChange={(v) => setForm((p) => ({ ...p, right_sleeve_tipping_enabled: v }))}
            />
          </div>
          <select
            value={form.right_sleeve_tipping_type || "none"}
            onChange={(e) => {
              const t = e.target.value as TippingType;
              setForm((p) => ({ ...p, right_sleeve_tipping_type: t }));
              onPreviewUpdate({ rightType: t });
            }}
            className="w-full rounded border px-2 py-1 text-xs"
          >
            <option value="none">Default: No Tipping</option>
            <option value="single">Default: Single</option>
            <option value="double">Default: Double</option>
          </select>
          <Input
            type="color"
            value={form.right_sleeve_tipping_colour || "#FFFFFF"}
            onChange={(e) => {
              const c = e.target.value.toUpperCase();
              setForm((p) => ({ ...p, right_sleeve_tipping_colour: c }));
              onPreviewUpdate({ rightColor: c });
            }}
            className="h-8 w-full cursor-pointer"
          />
        </div>
      </div>

      {/* Allowed Colour Restriction */}
      <div className="rounded-lg border p-3 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold">
            Product Allowed Colours ({form.allowed_color_ids ? `${form.allowed_color_ids.length} selected` : "All Active Colours"})
          </span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setForm((p) => ({ ...p, allowed_color_ids: null }))}
            className="h-7 text-xs"
          >
            Allow All Active
          </Button>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {colors.map((c) => {
            const checked = !form.allowed_color_ids || allowedSet.has(c.id);
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  const baseIds = form.allowed_color_ids || colors.map((x) => x.id);
                  const nextIds = baseIds.includes(c.id)
                    ? baseIds.filter((id) => id !== c.id)
                    : [...baseIds, c.id];
                  setForm((p) => ({ ...p, allowed_color_ids: nextIds }));
                }}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs cursor-pointer ${
                  checked ? "border-[#80011F] bg-rose-50 text-[#80011F]" : "border-border opacity-60"
                }`}
              >
                <span
                  className="h-3 w-3 rounded-full border border-black/15"
                  style={{ backgroundColor: c.color_code }}
                />
                {c.color_name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Geometry Positioning Offsets */}
      <div className="rounded-lg border p-3 space-y-2">
        <span className="text-xs font-semibold block">Garment Geometry Calibration (1000×1000 space)</span>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <FormRow label={`Collar X (${geom.collarOffsetX || 0})`}>
            <Input
              type="range"
              min={-40}
              max={40}
              value={geom.collarOffsetX || 0}
              onChange={(e) => updateGeom("collarOffsetX", Number(e.target.value))}
            />
          </FormRow>
          <FormRow label={`Collar Y (${geom.collarOffsetY || 0})`}>
            <Input
              type="range"
              min={-40}
              max={40}
              value={geom.collarOffsetY || 0}
              onChange={(e) => updateGeom("collarOffsetY", Number(e.target.value))}
            />
          </FormRow>
          <FormRow label={`Left Cuff Y (${geom.leftSleeveOffsetY || 0})`}>
            <Input
              type="range"
              min={-40}
              max={40}
              value={geom.leftSleeveOffsetY || 0}
              onChange={(e) => updateGeom("leftSleeveOffsetY", Number(e.target.value))}
            />
          </FormRow>
          <FormRow label={`Right Cuff Y (${geom.rightSleeveOffsetY || 0})`}>
            <Input
              type="range"
              min={-40}
              max={40}
              value={geom.rightSleeveOffsetY || 0}
              onChange={(e) => updateGeom("rightSleeveOffsetY", Number(e.target.value))}
            />
          </FormRow>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t text-xs">
          <FormRow label="Sync Sleeves">
            <Switch
              checked={Boolean(form.sync_both_sleeves)}
              onCheckedChange={(v) => setForm((p) => ({ ...p, sync_both_sleeves: v }))}
            />
          </FormRow>
          <FormRow label="Sync Front & Back">
            <Switch
              checked={Boolean(form.sync_front_back)}
              onCheckedChange={(v) => setForm((p) => ({ ...p, sync_front_back: v }))}
            />
          </FormRow>
          <FormRow label="Min Thickness (px)">
            <Input
              type="number"
              min={1}
              max={8}
              step={0.5}
              value={form.thickness_min ?? 2}
              onChange={(e) => setForm((p) => ({ ...p, thickness_min: Number(e.target.value) || 2 }))}
            />
          </FormRow>
          <FormRow label="Max Thickness (px)">
            <Input
              type="number"
              min={2}
              max={12}
              step={0.5}
              value={form.thickness_max ?? 9}
              onChange={(e) => setForm((p) => ({ ...p, thickness_max: Number(e.target.value) || 9 }))}
            />
          </FormRow>
        </div>
      </div>

      {/* Logo Settings & Print Types (Embroidery / Printing) */}
      <div className="rounded-lg border p-3 space-y-3">
        <span className="text-xs font-semibold block">Logo Upload, Background Removal &amp; Print Types</span>
        <div className="flex flex-wrap gap-4 text-xs">
          <label className="flex items-center gap-2 cursor-pointer">
            <Switch
              checked={logoCfg.logo_enabled}
              onCheckedChange={(v) => updateLogoCfg({ logo_enabled: v })}
            />
            Logo Upload Enabled
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <Switch
              checked={logoCfg.bg_removal_enabled}
              onCheckedChange={(v) => updateLogoCfg({ bg_removal_enabled: v })}
            />
            Background Removal Enabled
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <Switch
              checked={logoCfg.crop_enabled}
              onCheckedChange={(v) => updateLogoCfg({ crop_enabled: v })}
            />
            Logo Crop Enabled
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <Switch
              checked={logoCfg.embroidery_enabled}
              onCheckedChange={(v) => updateLogoCfg({ embroidery_enabled: v })}
            />
            Print Type: Embroidery
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <Switch
              checked={logoCfg.printing_enabled}
              onCheckedChange={(v) => updateLogoCfg({ printing_enabled: v })}
            />
            Print Type: Printing
          </label>
        </div>
        <div className="grid gap-3 sm:grid-cols-3 text-xs pt-2 border-t">
          <FormRow label="Supported Formats">
            <div className="flex flex-wrap gap-1.5 pt-1">
              {["PNG", "JPG", "JPEG", "WEBP", "SVG"].map((fmt) => {
                const active = logoCfg.allowed_formats.includes(fmt);
                return (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => {
                      const next = active
                        ? logoCfg.allowed_formats.filter((x) => x !== fmt)
                        : [...logoCfg.allowed_formats, fmt];
                      if (next.length > 0) updateLogoCfg({ allowed_formats: next });
                    }}
                    className={`rounded border px-2 py-0.5 text-[11px] font-medium cursor-pointer ${
                      active ? "border-[#80011F] bg-rose-50 text-[#80011F]" : "border-border opacity-60"
                    }`}
                  >
                    {fmt}
                  </button>
                );
              })}
            </div>
          </FormRow>
          <FormRow label="Max Image Resolution (px)">
            <Input
              type="number"
              min={512}
              max={12000}
              value={logoCfg.max_resolution_px}
              onChange={(e) =>
                updateLogoCfg({ max_resolution_px: Math.max(512, Number(e.target.value) || 8000) })
              }
            />
          </FormRow>
          <FormRow label="Max File Size (MB)">
            <Input
              type="number"
              min={1}
              max={50}
              value={logoCfg.max_file_size_mb}
              onChange={(e) =>
                updateLogoCfg({ max_file_size_mb: Math.max(1, Number(e.target.value) || 25) })
              }
            />
          </FormRow>
        </div>

        {/* Product Embroidery Quantity Override */}
        <div className="pt-2 border-t flex flex-wrap items-end gap-3 text-xs">
          <div className="w-64">
            <FormRow label={`Embroidery Qty Threshold Override (Global: ${globalEmbroideryMinQty})`}>
              <Input
                type="number"
                min={0}
                max={100000}
                placeholder={`Inheriting global (${globalEmbroideryMinQty} pcs)`}
                value={
                  form.embroidery_min_qty_override !== null &&
                  form.embroidery_min_qty_override !== undefined
                    ? String(form.embroidery_min_qty_override)
                    : ""
                }
                onChange={(e) => {
                  const raw = e.target.value.trim();
                  setForm((p) => ({
                    ...p,
                    embroidery_min_qty_override: raw === "" ? null : Math.max(0, Number(raw) || 0),
                  }));
                }}
              />
            </FormRow>
          </div>
          {form.embroidery_min_qty_override !== null && form.embroidery_min_qty_override !== undefined && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setForm((p) => ({ ...p, embroidery_min_qty_override: null }))}
              className="h-8 text-xs"
            >
              Reset to Global
            </Button>
          )}
        </div>
      </div>

      {/* Product-Level Model Mockup Override (Optional; defaults to Shared AeroSoft Model Set) */}
      <div className="rounded-lg border p-3 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <span className="text-xs font-semibold block">Custom Model Mockup Override</span>
            <p className="text-[11px] text-muted-foreground">
              Leave disabled to use the Shared AeroSoft Model Set automatically in the customization editor.
            </p>
          </div>
          <Switch
            checked={Boolean(form.mockup_override_config?.use_override)}
            onCheckedChange={(v) =>
              setForm((p) => ({
                ...p,
                mockup_override_config: {
                  ...(p.mockup_override_config || {
                    use_override: false,
                    front_model_url: null,
                    front_model_key: null,
                    back_model_url: null,
                    back_model_key: null,
                    left_model_url: null,
                    left_model_key: null,
                    right_model_url: null,
                    right_model_key: null,
                  }),
                  use_override: v,
                },
              }))
            }
          />
        </div>
        {form.mockup_override_config?.use_override && (
          <div className="grid gap-2 sm:grid-cols-4">
            {(["front", "back", "left", "right"] as TshirtViewType[]).map((v) => {
              const overrideCfg = (form.mockup_override_config || {}) as AdminProductMockupOverride;
              const fieldName = `${v}_model_url` as keyof AdminProductMockupOverride;
              const url = resolveAssetUrl((overrideCfg[fieldName] as string | null) || null);
              return (
                <div key={`ov-${v}`} className="rounded border p-2 flex flex-col gap-1.5 text-xs">
                  <span className="font-medium capitalize">{v} Model</span>
                  {url && (
                    <div className="h-16 rounded border bg-muted/20 flex items-center justify-center overflow-hidden">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={url} alt={v} className="max-h-full max-w-full object-contain" />
                    </div>
                  )}
                  <label className="inline-flex items-center justify-center gap-1 rounded border px-2 py-1 text-[11px] cursor-pointer hover:bg-muted/40">
                    <ImagePlus className="h-3 w-3" />
                    <span>Upload</span>
                    <input
                      type="file"
                      accept="image/png,image/webp,image/jpeg"
                      className="sr-only"
                      disabled={uploadingAsset}
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void onUploadModelOverride(v, f);
                        e.target.value = "";
                      }}
                    />
                  </label>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* S3 Overlay & Mask Assets */}
      <div className="rounded-lg border p-3 space-y-2">
        <span className="text-xs font-semibold block">Optional S3 Mask &amp; Mockup Assets</span>
        <div className="grid gap-2.5 sm:grid-cols-3">
          {assetSlots.map((slot) => {
            const url = resolveAssetUrl((assets as Record<string, string | null>)[slot.urlField]);
            return (
              <div key={slot.key} className="rounded border p-2 flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium truncate">{slot.label}</span>
                  {url ? (
                    <Badge variant="outline" className="text-[10px] text-emerald-700 border-emerald-300">
                      S3 Uploaded
                    </Badge>
                  ) : (
                    <span className="text-[10px] text-muted-foreground">SVG Default</span>
                  )}
                </div>
                {url && (
                  <div className="h-16 rounded border bg-muted/20 flex items-center justify-center overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={url} alt={slot.label} className="max-h-full max-w-full object-contain" />
                  </div>
                )}
                <label className="inline-flex items-center justify-center gap-1.5 rounded border px-2 py-1 text-xs cursor-pointer hover:bg-muted/40">
                  <ImagePlus className="h-3.5 w-3.5" />
                  <span>{uploadingAsset ? "Uploading..." : "Upload PNG"}</span>
                  <input
                    type="file"
                    accept="image/png,image/webp,image/jpeg,image/svg+xml"
                    className="sr-only"
                    disabled={uploadingAsset}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void onUploadAsset(slot.key, f);
                      e.target.value = "";
                    }}
                  />
                </label>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function SharedModelsPanel({
  initial,
  tshirtColors,
  saving,
  uploading,
  onSave,
  onUpload,
}: {
  initial: AdminSharedMockupConfig;
  tshirtColors: Array<{ color_name: string; color_slug: string }>;
  saving: boolean;
  uploading: boolean;
  onSave: (cfg: AdminSharedMockupConfig) => Promise<void>;
  onUpload: (viewType: TshirtViewType, file: File) => Promise<void>;
}) {
  const [cfg, setCfg] = useState<AdminSharedMockupConfig>(initial);

  return (
    <Card>
      <CardHeader className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <CardTitle className="text-base">Shared AeroSoft Customization Model Set</CardTitle>
          <p className="text-xs text-muted-foreground mt-0.5">
            Applies the same AeroSoft model images inside the customization editor across all customizable products without altering product listing/detail galleries.
          </p>
        </div>
        <Button
          onClick={() => void onSave(cfg)}
          disabled={saving}
          className="bg-[#80011F] hover:bg-[#660118] text-white"
        >
          {saving ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Save className="mr-1.5 h-4 w-4" />}
          Save Shared Models
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between rounded-lg border px-3.5 py-2.5">
          <div>
            <p className="text-sm font-medium">Use Shared AeroSoft Model Set for All Customizable Products</p>
            <p className="text-xs text-muted-foreground">
              Men&apos;s, Women&apos;s, Kids&apos;, Hoodies, PrimoKnit, EcoBlend, AeroPiq, and AeroSoft share this studio model set.
            </p>
          </div>
          <Switch
            checked={cfg.use_shared_model_set}
            onCheckedChange={(v) => setCfg((p) => ({ ...p, use_shared_model_set: v }))}
          />
        </div>

        <FormRow label="Default Fallback Model Colour Slug">
          <select
            value={cfg.default_color_slug || "black"}
            onChange={(e) => setCfg((p) => ({ ...p, default_color_slug: e.target.value }))}
            className="w-full sm:w-64 rounded-md border px-3 py-1.5 text-sm bg-background"
          >
            {(tshirtColors.length > 0
              ? tshirtColors
              : [
                  { color_name: "Black", color_slug: "black" },
                  { color_name: "Aluminium", color_slug: "aluminium" },
                  { color_name: "Arrow Red", color_slug: "arrow-red" },
                  { color_name: "Beige", color_slug: "beige" },
                ]
            ).map((c) => (
              <option key={c.color_slug} value={c.color_slug}>
                {c.color_name} ({c.color_slug})
              </option>
            ))}
          </select>
        </FormRow>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {(["front", "back", "left", "right"] as TshirtViewType[]).map((v) => {
            const urlKey = `${v}_model_url` as keyof AdminSharedMockupConfig;
            const rawUrl = (cfg[urlKey] as string | null) || "";
            const previewUrl = resolveAssetUrl(rawUrl);
            return (
              <div key={v} className="rounded-lg border p-3 space-y-2 text-xs">
                <span className="font-semibold capitalize block">{v} Model View</span>
                <div className="h-28 rounded border bg-muted/20 flex items-center justify-center overflow-hidden">
                  {previewUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={previewUrl} alt={`Shared ${v}`} className="max-h-full max-w-full object-contain" />
                  ) : (
                    <span className="text-[11px] text-muted-foreground">No image</span>
                  )}
                </div>
                <Input
                  value={rawUrl}
                  onChange={(e) => setCfg((p) => ({ ...p, [urlKey]: e.target.value || null }))}
                  placeholder={`/customization/tshirts/black/${v}.png`}
                  className="h-7 text-[11px]"
                />
                <label className="inline-flex w-full items-center justify-center gap-1.5 rounded border px-2 py-1 text-xs cursor-pointer hover:bg-muted/40">
                  <ImagePlus className="h-3.5 w-3.5" />
                  <span>{uploading ? "Uploading..." : "Upload to S3"}</span>
                  <input
                    type="file"
                    accept="image/png,image/webp,image/jpeg"
                    className="sr-only"
                    disabled={uploading}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void onUpload(v, f);
                      e.target.value = "";
                    }}
                  />
                </label>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

export function TippingManagementView() {
  const { data: globalSettings, isLoading: loadingGlobal } = useTippingGlobal();
  const { data: colors = [], isLoading: loadingColors } = useTippingColors();
  const { data: productConfigs = [] } = useTippingProducts();
  const { data: products = [] } = useProducts();
  const { data: tshirtColors = [] } = useTshirtColors();
  const { data: customFonts = [], isLoading: loadingFonts } = useCustomizationFonts();

  const updateGlobal = useUpdateTippingGlobal();
  const createColor = useCreateTippingColor();
  const updateColor = useUpdateTippingColor();
  const toggleColorStatus = useToggleTippingColorStatus();
  const deleteColor = useDeleteTippingColor();
  const upsertProduct = useUpsertTippingProduct();
  const uploadAsset = useUploadTippingAsset();
  const applyGlobalEmbroidery = useApplyGlobalEmbroideryAll();
  const uploadMockupModel = useUploadMockupModelAsset();
  const createFont = useCreateCustomizationFont();
  const toggleFontStatus = useToggleCustomizationFontStatus();
  const deleteFont = useDeleteCustomizationFont();

  const [tab, setTab] = useState<"global" | "colors" | "defaults" | "products" | "models" | "fonts">(() => {
    if (typeof window !== "undefined" && new URLSearchParams(window.location.search).get("product")) {
      return "products";
    }
    return "global";
  });
  const [fontSearch, setFontSearch] = useState("");
  const [fontCatFilter, setFontCatFilter] = useState<string>("All");
  const [newFont, setNewFont] = useState<AdminCustomizationFontInput>({
    font_name: "",
    category: "Sans-serif",
    font_source: "google",
    google_family: "",
    font_file_url: "",
    display_order: 100,
    is_active: true,
  });
  const [selectedProductId, setSelectedProductId] = useState<string>(() => {
    if (typeof window !== "undefined") {
      return new URLSearchParams(window.location.search).get("product") || "";
    }
    return "";
  });
  const [previewView, setPreviewView] = useState<TshirtViewType>("front");
  const [previewColorSlug, setPreviewColorSlug] = useState<string>("black");
  const [previewState, setPreviewState] = useState<PreviewState>({
    collarType: "double",
    collarColor: "#FFFFFF",
    leftType: "single",
    leftColor: "#E31E24",
    rightType: "double",
    rightColor: "#FFFFFF",
    thickness: 4,
    spacing: 8,
    geometry: {
      collarOffsetX: 0,
      collarOffsetY: 0,
      collarScale: 1,
      leftSleeveOffsetX: 0,
      leftSleeveOffsetY: 0,
      rightSleeveOffsetX: 0,
      rightSleeveOffsetY: 0,
      sleeveScale: 1,
    },
  });

  const [colorDialogOpen, setColorDialogOpen] = useState(false);
  const [editingColor, setEditingColor] = useState<AdminTippingColor | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminTippingColor | null>(null);

  const effectiveProductId = selectedProductId || products[0]?.id || "";
  const existingProductConfig = useMemo(
    () => productConfigs.find((c) => c.product_id === effectiveProductId),
    [productConfigs, effectiveProductId]
  );

  const previewGarmentSrc = useMemo(() => {
    const matched = tshirtColors.find((tc) => tc.color_slug === previewColorSlug);
    const dynamicUrl = matched?.views?.[previewView] || matched?.view_proxies?.[previewView];
    if (dynamicUrl) return resolveAssetUrl(dynamicUrl) || "";
    return `${STORE_ORIGIN.replace(/\/$/, "")}/customization/tshirts/${previewColorSlug}/${previewView}.png`;
  }, [tshirtColors, previewColorSlug, previewView]);

  const previewInnerSvg = useMemo(
    () => buildAdminPreviewPaths(previewView, previewState),
    [previewView, previewState]
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tipping Management"
        description="Configure collar and sleeve tipping rules, stripe colours, S3 masks, and live product geometry."
        actions={
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="gap-1.5">
              <Sliders className="h-3.5 w-3.5 text-[#80011F]" />
              {colors.filter((c) => c.is_active).length} Active Colours
            </Badge>
          </div>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        {/* Left: Tabs & Configuration Panels */}
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5 border-b pb-3">
            {(
              [
                { id: "global", label: "Global & Embroidery Rules" },
                { id: "colors", label: "Tipping Colours" },
                { id: "defaults", label: "Collar & Sleeve Defaults" },
                { id: "products", label: "Product Overrides & Crop" },
                { id: "models", label: "Shared AeroSoft Models" },
                { id: "fonts", label: `Font Library (${customFonts.filter((f) => f.is_active).length})` },
              ] as const
            ).map((t) => (
              <Button
                key={t.id}
                variant={tab === t.id ? "default" : "outline"}
                size="sm"
                onClick={() => setTab(t.id)}
                className={tab === t.id ? "bg-[#80011F] text-white hover:bg-[#660118]" : ""}
              >
                {t.label}
              </Button>
            ))}
          </div>

          {tab === "global" && globalSettings && (
            <GlobalSettingsForm
              key={`global-${JSON.stringify(globalSettings)}`}
              initial={globalSettings}
              saving={updateGlobal.isPending}
              applyingAll={applyGlobalEmbroidery.isPending}
              onApplyGlobalEmbroideryAll={async () => {
                const r = await applyGlobalEmbroidery.mutateAsync();
                toast.success(`Global embroidery threshold applied (${r.data?.updatedCount ?? 0} product overrides cleared).`);
              }}
              onSave={async (v) => {
                await updateGlobal.mutateAsync(v);
                toast.success("Global rules saved.");
              }}
            />
          )}
          {tab === "global" && loadingGlobal && (
            <Card>
              <CardContent className="p-8 flex justify-center">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </CardContent>
            </Card>
          )}

          {tab === "defaults" && globalSettings && (
            <DefaultsForm
              key={`defaults-${JSON.stringify(globalSettings)}`}
              initial={globalSettings}
              saving={updateGlobal.isPending}
              onSave={async (v) => {
                await updateGlobal.mutateAsync(v);
                toast.success("Default collar & sleeve settings saved.");
              }}
            />
          )}

          {tab === "colors" && (
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-base">Tipping Colour Library</CardTitle>
                <Button
                  size="sm"
                  onClick={() => {
                    setEditingColor(null);
                    setColorDialogOpen(true);
                  }}
                  className="bg-[#80011F] hover:bg-[#660118] text-white"
                >
                  <Plus className="mr-1.5 h-4 w-4" />
                  Add Colour
                </Button>
              </CardHeader>
              <CardContent>
                {loadingColors ? (
                  <div className="p-8 flex justify-center">
                    <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                  </div>
                ) : (
                  <div className="divide-y rounded-lg border">
                    {colors.map((c) => (
                      <div key={c.id} className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5">
                        <div className="flex items-center gap-3">
                          <span
                            className="h-7 w-7 rounded-full border border-black/15 shrink-0"
                            style={{ backgroundColor: c.color_code }}
                          />
                          <div>
                            <p className="text-sm font-medium">{c.color_name}</p>
                            <p className="text-xs font-mono text-muted-foreground">{c.color_code} · Order #{c.display_order}</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <div className="flex gap-1.5 text-[10px]">
                            {c.allow_collar && <Badge variant="outline">Collar</Badge>}
                            {c.allow_sleeve && <Badge variant="outline">Sleeves</Badge>}
                          </div>
                          <Switch
                            checked={c.is_active}
                            onCheckedChange={(next) =>
                              void toggleColorStatus
                                .mutateAsync({ id: c.id, is_active: next })
                                .then(() => toast.success(`${c.color_name} status updated`))
                            }
                          />
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => {
                              setEditingColor(c);
                              setColorDialogOpen(true);
                            }}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="text-destructive"
                            onClick={() => setDeleteTarget(c)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {tab === "products" && (
            <Card>
              <CardHeader className="space-y-3">
                <CardTitle className="text-base">Product-Specific Tipping &amp; Mask Assets</CardTitle>
                <div className="flex items-center gap-3">
                  <span className="text-xs font-medium text-muted-foreground shrink-0">Select Product:</span>
                  <select
                    value={effectiveProductId}
                    onChange={(e) => setSelectedProductId(e.target.value)}
                    className="flex-1 rounded-md border px-3 py-1.5 text-sm bg-background"
                  >
                    {products.map((prod) => (
                      <option key={prod.id} value={prod.id}>
                        {prod.name} ({prod.slug})
                      </option>
                    ))}
                  </select>
                </div>
              </CardHeader>
              <CardContent>
                {effectiveProductId ? (
                  <ProductTippingEditor
                    key={`${effectiveProductId}-${existingProductConfig?.id ?? "new"}`}
                    productId={effectiveProductId}
                    existingConfig={existingProductConfig}
                    globalEmbroideryMinQty={globalSettings?.embroidery_min_qty ?? 100}
                    colors={colors.filter((c) => c.is_active)}
                    saving={upsertProduct.isPending}
                    uploadingAsset={uploadAsset.isPending || uploadMockupModel.isPending}
                    onSave={async (input) => {
                      await upsertProduct.mutateAsync({ productId: effectiveProductId, input });
                      toast.success("Product configuration saved.");
                    }}
                    onUploadAsset={async (assetType, file) => {
                      await uploadAsset.mutateAsync({
                        productId: effectiveProductId,
                        assetType,
                        file,
                      });
                      toast.success("Tipping mask asset uploaded to S3.");
                    }}
                    onUploadModelOverride={async (viewType, file) => {
                      await uploadMockupModel.mutateAsync({
                        scope: effectiveProductId,
                        viewType,
                        file,
                      });
                      toast.success(`Product ${viewType} model uploaded to S3.`);
                    }}
                    onPreviewUpdate={(patch) =>
                      setPreviewState((prev) => ({ ...prev, ...patch }))
                    }
                  />
                ) : (
                  <p className="text-xs text-muted-foreground">No products found.</p>
                )}
              </CardContent>
            </Card>
          )}

          {tab === "models" && globalSettings && (
            <SharedModelsPanel
              key={`shared-models-${JSON.stringify(globalSettings.shared_mockup_config || {})}`}
              initial={globalSettings.shared_mockup_config || {
                use_shared_model_set: true,
                default_color_slug: "black",
                front_model_url: "/customization/tshirts/black/front.png",
                front_model_key: null,
                back_model_url: "/customization/tshirts/black/back.png",
                back_model_key: null,
                left_model_url: "/customization/tshirts/black/left.png",
                left_model_key: null,
                right_model_url: "/customization/tshirts/black/right.png",
                right_model_key: null,
              }}
              tshirtColors={tshirtColors}
              saving={updateGlobal.isPending}
              uploading={uploadMockupModel.isPending}
              onSave={async (cfg) => {
                await updateGlobal.mutateAsync({ shared_mockup_config: cfg });
                toast.success("Shared AeroSoft model settings saved.");
              }}
              onUpload={async (viewType, file) => {
                await uploadMockupModel.mutateAsync({ scope: "global", viewType, file });
                toast.success(`Shared ${viewType} model image uploaded to S3.`);
              }}
            />
          )}

          {tab === "fonts" && (
            <Card>
              <CardHeader className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <TypeIcon className="h-4 w-4 text-[#80011F]" />
                  Customization Font Library ({customFonts.length})
                </CardTitle>
                <div className="flex flex-wrap items-center gap-2">
                  <Input
                    value={fontSearch}
                    onChange={(e) => setFontSearch(e.target.value)}
                    placeholder="Search font name..."
                    className="h-8 w-44 text-xs"
                  />
                  <select
                    value={fontCatFilter}
                    onChange={(e) => setFontCatFilter(e.target.value)}
                    className="h-8 rounded-md border px-2 text-xs bg-background"
                  >
                    {["All", "Sans-serif", "Serif", "Display", "Script", "Monospace"].map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="rounded-lg border p-3 bg-muted/20 space-y-2">
                  <span className="text-xs font-semibold block">Add Font Family</span>
                  <div className="grid gap-2 sm:grid-cols-5">
                    <Input
                      placeholder="Font Name (e.g. Bebas Neue)"
                      value={newFont.font_name}
                      onChange={(e) => setNewFont((p) => ({ ...p, font_name: e.target.value }))}
                      className="h-8 text-xs"
                    />
                    <select
                      value={newFont.category}
                      onChange={(e) => setNewFont((p) => ({ ...p, category: e.target.value as FontCategoryType }))}
                      className="h-8 rounded-md border px-2 text-xs bg-background"
                    >
                      {(["Sans-serif", "Serif", "Display", "Script", "Monospace"] as FontCategoryType[]).map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                    <Input
                      placeholder="Google Family (optional)"
                      value={newFont.google_family || ""}
                      onChange={(e) => setNewFont((p) => ({ ...p, google_family: e.target.value }))}
                      className="h-8 text-xs"
                    />
                    <Input
                      placeholder="Custom Font URL (optional)"
                      value={newFont.font_file_url || ""}
                      onChange={(e) => setNewFont((p) => ({ ...p, font_file_url: e.target.value }))}
                      className="h-8 text-xs"
                    />
                    <Button
                      size="sm"
                      disabled={createFont.isPending || !newFont.font_name.trim()}
                      onClick={async () => {
                        await createFont.mutateAsync({
                          ...newFont,
                          font_source: newFont.font_file_url ? "custom_url" : "google",
                        });
                        setNewFont((p) => ({ ...p, font_name: "", google_family: "", font_file_url: "" }));
                        toast.success("Font family added.");
                      }}
                      className="h-8 bg-[#80011F] hover:bg-[#660118] text-white"
                    >
                      <Plus className="mr-1 h-3.5 w-3.5" />
                      Add Font
                    </Button>
                  </div>
                </div>

                {loadingFonts ? (
                  <div className="p-6 flex justify-center">
                    <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                  </div>
                ) : (
                  <div className="divide-y rounded-lg border max-h-[420px] overflow-y-auto">
                    {customFonts
                      .filter(
                        (f: AdminCustomizationFont) =>
                          (fontCatFilter === "All" || f.category === fontCatFilter) &&
                          (!fontSearch.trim() || f.font_name.toLowerCase().includes(fontSearch.toLowerCase()))
                      )
                      .map((f: AdminCustomizationFont) => (
                        <div key={f.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="font-semibold truncate">{f.font_name}</span>
                            <Badge variant="outline" className="text-[10px]">{f.category}</Badge>
                            <span className="text-muted-foreground hidden sm:inline">{f.font_source}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Switch
                              checked={f.is_active}
                              onCheckedChange={async (checked) => {
                                await toggleFontStatus.mutateAsync({ id: f.id, is_active: checked });
                                toast.success(`${f.font_name} ${checked ? "enabled" : "disabled"}.`);
                              }}
                            />
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={async () => {
                                await deleteFont.mutateAsync(f.id);
                                toast.success(`${f.font_name} removed.`);
                              }}
                              className="h-7 w-7 text-destructive"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right: Sticky Live Admin Preview Simulator */}
        <Card className="h-fit lg:sticky lg:top-6">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-[#80011F]" />
              Live Tipping Preview
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {/* Garment Color + View Selector */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex gap-1.5">
                {["black", "aluminium", "arrow-red", "beige"].map((slug) => (
                  <button
                    key={slug}
                    type="button"
                    onClick={() => setPreviewColorSlug(slug)}
                    className={`rounded-full px-2 py-0.5 text-[10px] border capitalize cursor-pointer ${
                      previewColorSlug === slug ? "bg-[#80011F] text-white border-[#80011F]" : ""
                    }`}
                  >
                    {slug.replace("-", " ")}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-4 gap-1 rounded-lg bg-muted p-1">
              {(["front", "back", "left", "right"] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setPreviewView(v)}
                  className={`rounded py-1 text-[11px] font-medium capitalize cursor-pointer ${
                    previewView === v ? "bg-background shadow-2xs text-[#80011F]" : "text-muted-foreground"
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>

            {/* Garment + Contoured Tipping SVG Container */}
            <div className="relative aspect-square w-full rounded-xl border bg-[#FAF5F6] flex items-center justify-center overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewGarmentSrc}
                alt={`Preview ${previewView}`}
                className="h-full w-full object-contain pointer-events-none select-none"
              />
              <svg
                viewBox="0 0 1000 1000"
                className="pointer-events-none select-none absolute inset-0 h-full w-full"
                style={{
                  WebkitMaskImage: `url("${previewGarmentSrc}")`,
                  maskImage: `url("${previewGarmentSrc}")`,
                  WebkitMaskSize: "contain",
                  maskSize: "contain",
                  WebkitMaskPosition: "center",
                  maskPosition: "center",
                  WebkitMaskRepeat: "no-repeat",
                  maskRepeat: "no-repeat",
                }}
                dangerouslySetInnerHTML={{
                  __html: `<defs><clipPath id="adm-clip-front-collar"><path d="M 395,20 L 605,20 L 640,85 L 602,182 L 500,136 L 398,182 L 360,85 Z"/></clipPath></defs>${previewInnerSvg}`,
                }}
              />
            </div>

            {/* Interactive Quick Simulator Controls */}
            <div className="space-y-2 text-xs pt-1 border-t">
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium">Collar:</span>
                <div className="flex items-center gap-1">
                  {(["none", "single", "double"] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setPreviewState((p) => ({ ...p, collarType: t }))}
                      className={`rounded px-2 py-0.5 border capitalize cursor-pointer ${
                        previewState.collarType === t ? "bg-[#80011F] text-white border-[#80011F]" : ""
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                  <input
                    type="color"
                    value={previewState.collarColor}
                    onChange={(e) => setPreviewState((p) => ({ ...p, collarColor: e.target.value.toUpperCase() }))}
                    className="h-6 w-6 rounded border cursor-pointer"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="font-medium">Left Cuff:</span>
                <div className="flex items-center gap-1">
                  {(["none", "single", "double"] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setPreviewState((p) => ({ ...p, leftType: t }))}
                      className={`rounded px-2 py-0.5 border capitalize cursor-pointer ${
                        previewState.leftType === t ? "bg-[#80011F] text-white border-[#80011F]" : ""
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                  <input
                    type="color"
                    value={previewState.leftColor}
                    onChange={(e) => setPreviewState((p) => ({ ...p, leftColor: e.target.value.toUpperCase() }))}
                    className="h-6 w-6 rounded border cursor-pointer"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="font-medium">Right Cuff:</span>
                <div className="flex items-center gap-1">
                  {(["none", "single", "double"] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setPreviewState((p) => ({ ...p, rightType: t }))}
                      className={`rounded px-2 py-0.5 border capitalize cursor-pointer ${
                        previewState.rightType === t ? "bg-[#80011F] text-white border-[#80011F]" : ""
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                  <input
                    type="color"
                    value={previewState.rightColor}
                    onChange={(e) => setPreviewState((p) => ({ ...p, rightColor: e.target.value.toUpperCase() }))}
                    className="h-6 w-6 rounded border cursor-pointer"
                  />
                </div>
              </div>

              {colors.length > 0 && (
                <div className="pt-1 flex flex-wrap gap-1">
                  {colors.filter((c) => c.is_active).map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      title={`Apply ${c.color_name} to collar preview`}
                      onClick={() => setPreviewState((p) => ({ ...p, collarColor: c.color_code }))}
                      className="h-5 w-5 rounded-full border border-black/20 flex items-center justify-center cursor-pointer"
                      style={{ backgroundColor: c.color_code }}
                    >
                      {previewState.collarColor.toUpperCase() === c.color_code.toUpperCase() && (
                        <Check size={9} className={c.color_code === "#FFFFFF" ? "text-black" : "text-white"} />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {colorDialogOpen && (
        <ColorDialogForm
          key={editingColor ? `edit-${editingColor.id}` : "new-color"}
          editing={editingColor}
          open={colorDialogOpen}
          onClose={() => setColorDialogOpen(false)}
          saving={createColor.isPending || updateColor.isPending}
          onSubmit={async (val) => {
            if (editingColor) {
              await updateColor.mutateAsync({ id: editingColor.id, input: val });
              toast.success("Tipping colour updated.");
            } else {
              await createColor.mutateAsync(val);
              toast.success("Tipping colour created.");
            }
            setColorDialogOpen(false);
          }}
        />
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title="Delete Tipping Colour"
        description={`Remove "${deleteTarget?.color_name}" from customer tipping options? Existing historical orders remain unchanged.`}
        confirmLabel="Remove"
        onConfirm={async () => {
          if (!deleteTarget) return;
          await deleteColor.mutateAsync(deleteTarget.id);
          toast.success("Tipping colour removed.");
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}
