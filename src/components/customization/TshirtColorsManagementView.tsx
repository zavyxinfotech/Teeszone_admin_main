"use client";

import type { ColumnDef } from "@tanstack/react-table";
import {
  CheckCircle2,
  ImagePlus,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Shirt,
  Trash2,
  Upload,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { DataTable } from "@/components/data-table/DataTable";
import { RowActions } from "@/components/data-table/RowActions";
import { PageHeader } from "@/components/layout/PageHeader";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { EmptyState } from "@/components/shared/EmptyState";
import { FormRow } from "@/components/shared/FormRow";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
  useCreateTshirtColor,
  useDeleteTshirtColor,
  useDeleteTshirtViewImage,
  useReplaceTshirtViewImage,
  useToggleTshirtColorStatus,
  useTshirtColors,
  useUpdateTshirtColor,
} from "@/hooks/use-catalog";
import { API_URL } from "@/lib/api";
import type { AdminTshirtColor, TshirtViewType } from "@/lib/types";

const VIEWS: Array<{ key: TshirtViewType; label: string }> = [
  { key: "front", label: "Front View" },
  { key: "back", label: "Back View" },
  { key: "left", label: "Left Hand" },
  { key: "right", label: "Right Hand" },
];

const API_ORIGIN = API_URL.replace(/\/api\/?$/, "");
const STORE_ORIGIN = process.env.NEXT_PUBLIC_STORE_URL ?? "http://localhost:3000/shop";

function resolvePreviewUrl(url?: string | null, proxy?: string | null): string | null {
  const src = url || proxy;
  if (!src) return null;
  if (src.startsWith("http://") || src.startsWith("https://") || src.startsWith("blob:") || src.startsWith("data:")) {
    return src;
  }
  if (src.startsWith("/api/")) {
    return `${API_ORIGIN}${src}`;
  }
  return `${STORE_ORIGIN.replace(/\/$/, "")}${src.startsWith("/") ? src : `/${src}`}`;
}

function ViewThumbnail({
  src,
  fallbackProxy,
  label,
}: {
  src?: string | null;
  fallbackProxy?: string | null;
  label: string;
}) {
  const [failed, setFailed] = useState(false);
  const [useProxy, setUseProxy] = useState(false);
  const resolved = useProxy
    ? resolvePreviewUrl(fallbackProxy, null)
    : resolvePreviewUrl(src, fallbackProxy);

  if (!resolved || failed) {
    return (
      <div
        title={`${label}: Missing`}
        className="flex h-11 w-11 items-center justify-center rounded-lg border border-dashed border-muted-foreground/35 bg-muted/40 text-[9px] text-muted-foreground"
      >
        Missing
      </div>
    );
  }

  return (
    <div
      title={label}
      className="h-11 w-11 rounded-lg border bg-white p-0.5 flex items-center justify-center overflow-hidden shrink-0"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={resolved}
        alt={label}
        onError={() => {
          if (!useProxy && fallbackProxy) {
            setUseProxy(true);
          } else {
            setFailed(true);
          }
        }}
        className="h-full w-full object-contain"
      />
    </div>
  );
}

function AddTshirtColorDialog({
  open,
  onOpenChange,
  existingColors,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  existingColors: AdminTshirtColor[];
}) {
  const nextOrder = useMemo(() => {
    if (existingColors.length === 0) return 1;
    return Math.max(...existingColors.map((c) => c.display_order || 0)) + 1;
  }, [existingColors]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && (
        <AddTshirtColorForm
          key={`add-${nextOrder}`}
          nextOrder={nextOrder}
          onOpenChange={onOpenChange}
          existingColors={existingColors}
        />
      )}
    </Dialog>
  );
}

function AddTshirtColorForm({
  nextOrder,
  onOpenChange,
  existingColors,
}: {
  nextOrder: number;
  onOpenChange: (open: boolean) => void;
  existingColors: AdminTshirtColor[];
}) {
  const createColor = useCreateTshirtColor(() => onOpenChange(false));

  const [colorName, setColorName] = useState("");
  const [colorCode, setColorCode] = useState("#26282D");
  const [displayOrder, setDisplayOrder] = useState(nextOrder);
  const [isActive, setIsActive] = useState(true);
  const [files, setFiles] = useState<Partial<Record<TshirtViewType, File>>>({});
  const [previews, setPreviews] = useState<Partial<Record<TshirtViewType, string>>>({});

  useEffect(() => {
    return () => {
      Object.values(previews).forEach((url) => {
        if (url?.startsWith("blob:")) URL.revokeObjectURL(url);
      });
    };
  }, [previews]);

  const handleFileSelect = (view: TshirtViewType, file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please select a PNG, JPG, or WebP image file.");
      return;
    }
    const objUrl = URL.createObjectURL(file);
    setFiles((prev) => ({ ...prev, [view]: file }));
    setPreviews((prev) => {
      const old = prev[view];
      if (old?.startsWith("blob:")) URL.revokeObjectURL(old);
      return { ...prev, [view]: objUrl };
    });
  };

  const validHex = /^#[0-9A-Fa-f]{6}$/.test(colorCode.trim());
  const uploadedCount = VIEWS.filter((v) => !!files[v.key]).length;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedName = colorName.trim().replace(/\s+/g, " ");
    const normalizedHex = colorCode.trim().toUpperCase();

    if (!cleanedName) {
      toast.error("Colour name is required.");
      return;
    }
    if (!/^#[0-9A-F]{6}$/.test(normalizedHex)) {
      toast.error("Enter a valid HEX code in #RRGGBB format.");
      return;
    }
    if (existingColors.some((c) => c.color_name.toLowerCase() === cleanedName.toLowerCase())) {
      toast.error(`T-shirt colour "${cleanedName}" already exists.`);
      return;
    }
    if (isActive && uploadedCount < 4) {
      toast.error("Upload all four view images (Front, Back, Left, Right) before activating.");
      return;
    }

    const fd = new FormData();
    fd.append("color_name", cleanedName);
    fd.append("color_code", normalizedHex);
    fd.append("display_order", String(displayOrder));
    fd.append("is_active", String(isActive));
    for (const v of VIEWS) {
      const f = files[v.key];
      if (f) fd.append(v.key, f);
    }

    createColor.mutate(fd);
  };

  return (
      <DialogContent className="sm:max-w-2xl">
        <form onSubmit={handleSubmit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Add T-Shirt Colour</DialogTitle>
            <DialogDescription>
              Upload transparent high-resolution images for Front, Back, Left Side, and Right Side views.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 sm:grid-cols-3">
            <FormRow label="Colour Name" htmlFor="tc-add-name" required>
              <Input
                id="tc-add-name"
                value={colorName}
                onChange={(e) => setColorName(e.target.value)}
                placeholder="e.g. Beige"
              />
            </FormRow>

            <FormRow label="HEX Code" htmlFor="tc-add-hex" required>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  aria-label="Pick colour"
                  value={validHex ? colorCode : "#26282D"}
                  onChange={(e) => setColorCode(e.target.value.toUpperCase())}
                  className="h-9 w-11 cursor-pointer rounded-md border bg-transparent p-0.5"
                />
                <Input
                  id="tc-add-hex"
                  value={colorCode}
                  onChange={(e) => setColorCode(e.target.value.toUpperCase())}
                  maxLength={7}
                  className="font-mono uppercase"
                />
              </div>
            </FormRow>

            <FormRow label="Display Order" htmlFor="tc-add-order">
              <Input
                id="tc-add-order"
                type="number"
                min={0}
                value={displayOrder}
                onChange={(e) => setDisplayOrder(Number(e.target.value) || 0)}
              />
            </FormRow>
          </div>

          <div className="flex items-center justify-between rounded-lg border px-3.5 py-2.5">
            <div>
              <p className="text-sm font-medium">Active on Customizer</p>
              <p className="text-xs text-muted-foreground">
                Requires all 4 view images ({uploadedCount}/4 uploaded). Turn off to save an incomplete draft.
              </p>
            </div>
            <Switch checked={isActive} onCheckedChange={setIsActive} />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {VIEWS.map((v) => {
              const preview = previews[v.key];
              return (
                <label
                  key={v.key}
                  className="flex flex-col items-center justify-between rounded-xl border border-dashed p-3 text-center cursor-pointer hover:border-primary/60 hover:bg-muted/20 transition-colors"
                >
                  <span className="text-xs font-medium mb-2">{v.label}</span>
                  <div className="h-28 w-full rounded-lg bg-muted/30 flex items-center justify-center overflow-hidden mb-2">
                    {preview ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={preview} alt={v.label} className="h-full w-full object-contain" />
                    ) : (
                      <ImagePlus className="h-6 w-6 text-muted-foreground" />
                    )}
                  </div>
                  <span className="text-[11px] text-primary font-medium flex items-center gap-1">
                    <Upload className="h-3 w-3" />
                    {preview ? "Change" : "Upload PNG"}
                  </span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={(e) => handleFileSelect(v.key, e.target.files?.[0])}
                  />
                </label>
              );
            })}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={createColor.isPending}>
              {createColor.isPending ? "Uploading & Saving…" : "Save Colour"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
  );
}

function EditTshirtColorDialog({
  open,
  onOpenChange,
  editing,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing: AdminTshirtColor | null;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && editing && (
        <EditTshirtColorForm
          key={`edit-${editing.id}-${editing.updated_at}`}
          editing={editing}
          onOpenChange={onOpenChange}
        />
      )}
    </Dialog>
  );
}

function EditTshirtColorForm({
  onOpenChange,
  editing,
}: {
  onOpenChange: (open: boolean) => void;
  editing: AdminTshirtColor;
}) {
  const updateColor = useUpdateTshirtColor(() => onOpenChange(false));
  const replaceView = useReplaceTshirtViewImage();
  const deleteView = useDeleteTshirtViewImage();

  const [colorName, setColorName] = useState(editing.color_name);
  const [colorCode, setColorCode] = useState(editing.color_code.toUpperCase());
  const [displayOrder, setDisplayOrder] = useState(editing.display_order);
  const [isActive, setIsActive] = useState(editing.is_active);
  const [replacingView, setReplacingView] = useState<TshirtViewType | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pendingViewUpload, setPendingViewUpload] = useState<TshirtViewType | null>(null);

  const validHex = /^#[0-9A-Fa-f]{6}$/.test(colorCode.trim());

  const handleSaveMeta = (e: React.FormEvent) => {
    e.preventDefault();
    updateColor.mutate({
      id: editing.id,
      input: {
        color_name: colorName.trim(),
        color_code: colorCode.trim().toUpperCase(),
        display_order: displayOrder,
        is_active: isActive,
      },
    });
  };

  const triggerReplace = (view: TshirtViewType) => {
    setPendingViewUpload(view);
    fileInputRef.current?.click();
  };

  const handleFilePicked = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const view = pendingViewUpload;
    e.target.value = "";
    if (!file || !view) return;
    setReplacingView(view);
    try {
      await replaceView.mutateAsync({ id: editing.id, view, file });
    } finally {
      setReplacingView(null);
      setPendingViewUpload(null);
    }
  };

  return (
      <DialogContent className="sm:max-w-2xl">
        <form onSubmit={handleSaveMeta} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Edit T-Shirt Colour — {editing.color_name}</DialogTitle>
            <DialogDescription>
              Update metadata or replace any of the four views stored in S3. Historical order snapshots remain untouched.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 sm:grid-cols-3">
            <FormRow label="Colour Name" htmlFor="tc-edit-name" required>
              <Input
                id="tc-edit-name"
                value={colorName}
                onChange={(e) => setColorName(e.target.value)}
              />
            </FormRow>
            <FormRow label="HEX Code" htmlFor="tc-edit-hex" required>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={validHex ? colorCode : "#26282D"}
                  onChange={(e) => setColorCode(e.target.value.toUpperCase())}
                  className="h-9 w-11 cursor-pointer rounded-md border bg-transparent p-0.5"
                />
                <Input
                  id="tc-edit-hex"
                  value={colorCode}
                  onChange={(e) => setColorCode(e.target.value.toUpperCase())}
                  maxLength={7}
                  className="font-mono uppercase"
                />
              </div>
            </FormRow>
            <FormRow label="Display Order" htmlFor="tc-edit-order">
              <Input
                id="tc-edit-order"
                type="number"
                min={0}
                value={displayOrder}
                onChange={(e) => setDisplayOrder(Number(e.target.value) || 0)}
              />
            </FormRow>
          </div>

          <div className="flex items-center justify-between rounded-lg border px-3.5 py-2.5">
            <div>
              <p className="text-sm font-medium">Active on Storefront</p>
              <p className="text-xs text-muted-foreground">
                Visible in the customer customizer colour selector.
              </p>
            </div>
            <Switch checked={isActive} onCheckedChange={setIsActive} />
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={handleFilePicked}
          />

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {VIEWS.map((v) => {
              const src = resolvePreviewUrl(editing.views[v.key], editing.view_proxies?.[v.key]);
              const isBusy = replacingView === v.key;
              return (
                <div key={v.key} className="rounded-xl border p-2.5 flex flex-col items-center gap-2">
                  <span className="text-xs font-medium">{v.label}</span>
                  <div className="h-28 w-full rounded-lg bg-muted/30 flex items-center justify-center overflow-hidden">
                    {isBusy ? (
                      <Loader2 className="h-6 w-6 animate-spin text-primary" />
                    ) : src ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={src} alt={v.label} className="h-full w-full object-contain" />
                    ) : (
                      <span className="text-[11px] text-muted-foreground">Missing</span>
                    )}
                  </div>
                  <div className="flex items-center gap-1 w-full">
                    <Button
                      type="button"
                      size="xs"
                      variant="outline"
                      className="flex-1"
                      disabled={isBusy}
                      onClick={() => triggerReplace(v.key)}
                    >
                      <Upload className="h-3 w-3 mr-1" />
                      {src ? "Replace" : "Upload"}
                    </Button>
                    {src && (
                      <Button
                        type="button"
                        size="icon-xs"
                        variant="ghost"
                        title={`Delete ${v.label}`}
                        disabled={deleteView.isPending}
                        onClick={() =>
                          deleteView.mutate({ id: editing.id, view: v.key })
                        }
                      >
                        <Trash2 className="h-3 w-3 text-destructive" />
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Close
            </Button>
            <Button type="submit" disabled={updateColor.isPending}>
              {updateColor.isPending ? "Saving…" : "Save Changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
  );
}

export function TshirtColorsManagementView() {
  const { data: colors = [], isLoading, refetch, isFetching } = useTshirtColors();
  const toggleStatus = useToggleTshirtColorStatus();
  const deleteColor = useDeleteTshirtColor();

  const [addOpen, setAddOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [pendingDelete, setPendingDelete] = useState<AdminTshirtColor | null>(null);

  const editingColor = useMemo(
    () => (editingId ? colors.find((c) => c.id === editingId) ?? null : null),
    [colors, editingId],
  );

  const stats = useMemo(() => {
    const total = colors.length;
    const fourViewReady = colors.filter(
      (c) => c.views.front && c.views.back && c.views.left && c.views.right,
    ).length;
    const active = colors.filter((c) => c.is_active).length;
    return { total, fourViewReady, active };
  }, [colors]);

  const columns = useMemo<ColumnDef<AdminTshirtColor, unknown>[]>(
    () => [
      {
        id: "color",
        accessorFn: (c) => `${c.color_name} ${c.color_code}`,
        header: "T-Shirt Colour",
        cell: ({ row }) => (
          <div className="flex items-center gap-3">
            <span
              className="h-7 w-7 rounded-full border border-black/15 shadow-xs shrink-0"
              style={{ backgroundColor: row.original.color_code }}
            />
            <div>
              <p className="font-medium text-foreground">{row.original.color_name}</p>
              <p className="font-mono text-xs text-muted-foreground">{row.original.color_code}</p>
            </div>
          </div>
        ),
      },
      {
        id: "views",
        header: "4-View Garment Previews (Front / Back / Left Hand / Right Hand)",
        enableSorting: false,
        cell: ({ row }) => {
          const item = row.original;
          return (
            <div className="flex items-center gap-2">
              {VIEWS.map((v) => (
                <ViewThumbnail
                  key={`${item.id}-${v.key}-${item.views[v.key] || "none"}`}
                  src={item.views[v.key]}
                  fallbackProxy={item.view_proxies?.[v.key]}
                  label={`${item.color_name} ${v.label}`}
                />
              ))}
            </div>
          );
        },
      },
      {
        accessorKey: "display_order",
        header: "Order",
        cell: ({ getValue }) => (
          <span className="font-mono text-xs text-muted-foreground">#{getValue<number>()}</span>
        ),
      },
      {
        accessorKey: "is_active",
        header: "Status",
        cell: ({ row }) => {
          const item = row.original;
          return (
            <div className="flex items-center gap-2">
              <Switch
                checked={item.is_active}
                disabled={toggleStatus.isPending}
                onCheckedChange={(checked) =>
                  toggleStatus.mutate({ id: item.id, is_active: checked })
                }
                aria-label={`Toggle ${item.color_name}`}
              />
              <Badge variant={item.is_active ? "default" : "secondary"}>
                {item.is_active ? "Active" : "Inactive"}
              </Badge>
            </div>
          );
        },
      },
      {
        id: "actions",
        header: "",
        enableSorting: false,
        cell: ({ row }) => {
          const item = row.original;
          return (
            <RowActions
              actions={[
                {
                  label: "Edit & Views",
                  icon: <Pencil />,
                  onClick: () => setEditingId(item.id),
                },
                {
                  label: "Delete",
                  icon: <Trash2 />,
                  destructive: true,
                  onClick: () => setPendingDelete(item),
                },
              ]}
            />
          );
        },
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [toggleStatus.isPending],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="T-Shirt Colour Management"
        description="Manage T-shirt garment colours and their four views (Front, Back, Left Side, Right Side) stored in AWS S3 and MySQL."
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => void refetch()}
              disabled={isFetching}
            >
              <RefreshCw className={isFetching ? "animate-spin" : ""} /> Refresh
            </Button>
            <Button onClick={() => setAddOpen(true)}>
              <Plus /> Add Colour
            </Button>
          </div>
        }
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <Card>
          <CardContent className="pt-4 pb-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Total T-Shirt Colours</p>
              <p className="text-2xl font-semibold">{stats.total}</p>
            </div>
            <Shirt className="h-5 w-5 text-muted-foreground" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Complete 4-View Models</p>
              <p className="text-2xl font-semibold text-emerald-600">{stats.fourViewReady}</p>
            </div>
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Active on Storefront</p>
              <p className="text-2xl font-semibold">{stats.active}</p>
            </div>
            <Badge variant="default">Live</Badge>
          </CardContent>
        </Card>
      </div>

      <DataTable
        columns={columns}
        data={colors}
        loading={isLoading}
        searchPlaceholder="Search T-shirt colour or HEX…"
        pageSize={50}
        empty={
          <EmptyState
            icon={Shirt}
            title="No T-shirt colours configured"
            description="Add a T-shirt colour and upload Front, Back, Left Side, and Right Side views."
          />
        }
      />

      <AddTshirtColorDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        existingColors={colors}
      />

      <EditTshirtColorDialog
        open={!!editingColor}
        onOpenChange={(open) => !open && setEditingId(null)}
        editing={editingColor}
      />

      <ConfirmDialog
        open={!!pendingDelete}
        onOpenChange={(open) => !open && setPendingDelete(null)}
        title={`Remove "${pendingDelete?.color_name}"?`}
        description="If referenced by existing orders or custom designs, the colour will be soft-deleted and historical snapshots preserved. Otherwise unused S3 assets will be cleaned up."
        confirmLabel="Remove Colour"
        loading={deleteColor.isPending}
        onConfirm={() =>
          pendingDelete &&
          deleteColor.mutate(pendingDelete.id, {
            onSuccess: () => setPendingDelete(null),
          })
        }
      />
    </div>
  );
}
