"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import type { ColumnDef } from "@tanstack/react-table";
import { ArrowDown, ArrowUp, Palette, Pencil, Plus, RefreshCw, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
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
  useCreateLogoColor,
  useDeleteLogoColor,
  useLogoColors,
  useToggleLogoColorStatus,
  useUpdateLogoColor,
} from "@/hooks/use-catalog";
import type { AdminLogoColor, LogoColorInput } from "@/lib/types";

const colorFormSchema = z.object({
  color_name: z
    .string()
    .trim()
    .min(1, "Colour name is required")
    .max(100, "Maximum 100 characters"),
  color_code: z
    .string()
    .trim()
    .regex(/^#[0-9A-Fa-f]{6}$/, "Use #RRGGBB format (e.g. #B00020)"),
  display_order: z.coerce.number().int("Must be a whole number").min(0).max(99999),
  is_active: z.boolean(),
});

type ColorFormValues = z.infer<typeof colorFormSchema>;

function LogoColorDialog({
  open,
  onOpenChange,
  editing,
  existingColors,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing: AdminLogoColor | null;
  existingColors: AdminLogoColor[];
}) {
  const create = useCreateLogoColor(() => onOpenChange(false));
  const update = useUpdateLogoColor(() => onOpenChange(false));

  const nextOrder = useMemo(() => {
    if (existingColors.length === 0) return 1;
    return Math.max(...existingColors.map((c) => c.display_order || 0)) + 1;
  }, [existingColors]);

  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    setValue,
    setError,
    formState: { errors },
  } = useForm<ColorFormValues>({
    resolver: zodResolver(colorFormSchema),
    defaultValues: {
      color_name: "",
      color_code: "#B00020",
      display_order: 1,
      is_active: true,
    },
  });

  useEffect(() => {
    if (!open) return;
    reset(
      editing
        ? {
            color_name: editing.color_name,
            color_code: editing.color_code.toUpperCase(),
            display_order: editing.display_order,
            is_active: editing.is_active,
          }
        : {
            color_name: "",
            color_code: "#B00020",
            display_order: nextOrder,
            is_active: true,
          },
    );
  }, [open, editing, nextOrder, reset]);

  const watchedHex = watch("color_code");
  const watchedName = watch("color_name");
  const validPreviewHex = /^#[0-9A-Fa-f]{6}$/.test(watchedHex || "") ? watchedHex : "#E5E7EB";

  const busy = create.isPending || update.isPending;

  const onSubmit = (values: ColorFormValues) => {
    const normalizedName = values.color_name.trim().replace(/\s+/g, " ");
    const normalizedHex = values.color_code.trim().toUpperCase();

    const dupName = existingColors.find(
      (c) =>
        c.id !== editing?.id &&
        c.color_name.toLowerCase() === normalizedName.toLowerCase(),
    );
    if (dupName) {
      setError("color_name", { message: `Colour "${dupName.color_name}" already exists.` });
      return;
    }

    const dupHex = existingColors.find(
      (c) =>
        c.id !== editing?.id &&
        c.color_code.toUpperCase() === normalizedHex,
    );
    if (dupHex) {
      setError("color_code", { message: `${normalizedHex} is already used by "${dupHex.color_name}".` });
      return;
    }

    const payload: LogoColorInput = {
      color_name: normalizedName,
      color_code: normalizedHex,
      display_order: values.display_order,
      is_active: values.is_active,
    };

    if (editing) {
      update.mutate({ id: editing.id, input: payload });
    } else {
      create.mutate(payload);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Logo Colour" : "Add Logo Colour"}</DialogTitle>
            <DialogDescription>
              Configure logo colours available inside the storefront Crop Your Logo customizer.
            </DialogDescription>
          </DialogHeader>

          {/* Live Preview */}
          <div className="flex items-center justify-between rounded-xl border bg-muted/30 p-3.5">
            <div className="flex items-center gap-3">
              <span
                className="h-10 w-10 rounded-full border border-black/15 shadow-xs shrink-0"
                style={{ backgroundColor: validPreviewHex }}
              />
              <div>
                <p className="text-sm font-medium leading-tight">
                  {watchedName?.trim() || "Colour Preview"}
                </p>
                <p className="font-mono text-xs text-muted-foreground">{validPreviewHex.toUpperCase()}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-lg bg-slate-900 px-2.5 py-1.5">
              <span
                className="h-4 w-4 rounded-full border border-white/25"
                style={{ backgroundColor: validPreviewHex }}
              />
              <span className="text-[11px] font-medium text-white">Dark tee</span>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormRow
              label="Colour Name"
              htmlFor="lc-name"
              required
              error={errors.color_name?.message}
              className="sm:col-span-2"
            >
              <Input
                id="lc-name"
                placeholder="e.g. Royal Gold"
                {...register("color_name")}
              />
            </FormRow>

            <FormRow
              label="HEX Code"
              htmlFor="lc-hex"
              required
              error={errors.color_code?.message}
            >
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  aria-label="Pick colour"
                  value={validPreviewHex}
                  onChange={(e) =>
                    setValue("color_code", e.target.value.toUpperCase(), {
                      shouldValidate: true,
                    })
                  }
                  className="h-9 w-11 cursor-pointer rounded-md border bg-transparent p-0.5"
                />
                <Input
                  id="lc-hex"
                  placeholder="#B00020"
                  className="font-mono uppercase"
                  maxLength={7}
                  {...register("color_code", {
                    onChange: (e) => {
                      const val = String(e.target.value || "").toUpperCase();
                      setValue("color_code", val);
                    },
                  })}
                />
              </div>
            </FormRow>

            <FormRow
              label="Display Order"
              htmlFor="lc-order"
              required
              error={errors.display_order?.message}
            >
              <Input
                id="lc-order"
                type="number"
                min={0}
                {...register("display_order", { valueAsNumber: true })}
              />
            </FormRow>

            <div className="sm:col-span-2 flex items-center justify-between rounded-lg border px-3.5 py-2.5">
              <div>
                <p className="text-sm font-medium">Active on Storefront</p>
                <p className="text-xs text-muted-foreground">
                  Only active colours appear in the customer Logo Colour dropdown.
                </p>
              </div>
              <Controller
                control={control}
                name="is_active"
                render={({ field }) => (
                  <Switch
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    aria-label="Active status"
                  />
                )}
              />
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? "Saving…" : editing ? "Save Changes" : "Add Colour"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function LogoColorsManagementView() {
  const { data: colors = [], isLoading, refetch, isFetching } = useLogoColors();
  const updateColor = useUpdateLogoColor();
  const toggleStatus = useToggleLogoColorStatus();
  const removeColor = useDeleteLogoColor();

  const [dialog, setDialog] = useState<{ open: boolean; editing: AdminLogoColor | null }>({
    open: false,
    editing: null,
  });
  const [pendingDelete, setPendingDelete] = useState<AdminLogoColor | null>(null);

  const stats = useMemo(() => {
    const total = colors.length;
    const active = colors.filter((c) => c.is_active).length;
    const inactive = total - active;
    return { total, active, inactive };
  }, [colors]);

  const handleMoveOrder = (row: AdminLogoColor, delta: -1 | 1) => {
    const targetOrder = Math.max(0, (row.display_order || 0) + delta);
    updateColor.mutate({
      id: row.id,
      input: { display_order: targetOrder },
    });
  };

  const columns = useMemo<ColumnDef<AdminLogoColor, unknown>[]>(
    () => [
      {
        id: "swatch",
        header: "Colour",
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex items-center gap-3">
            <span
              className="h-7 w-7 rounded-full border border-black/15 shadow-xs shrink-0"
              style={{ backgroundColor: row.original.color_code }}
              title={`${row.original.color_name} (${row.original.color_code})`}
            />
            <span className="font-medium text-foreground">{row.original.color_name}</span>
          </div>
        ),
      },
      {
        accessorKey: "color_code",
        header: "HEX Code",
        cell: ({ getValue }) => (
          <Badge variant="outline" className="font-mono text-xs uppercase">
            {getValue<string>()}
          </Badge>
        ),
      },
      {
        accessorKey: "display_order",
        header: "Display Order",
        cell: ({ row }) => (
          <div className="flex items-center gap-1.5">
            <span className="w-7 font-mono text-xs text-muted-foreground">
              #{row.original.display_order}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              title="Move earlier"
              disabled={updateColor.isPending || row.original.display_order <= 0}
              onClick={() => handleMoveOrder(row.original, -1)}
            >
              <ArrowUp className="h-3.5 w-3.5" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              title="Move later"
              disabled={updateColor.isPending}
              onClick={() => handleMoveOrder(row.original, 1)}
            >
              <ArrowDown className="h-3.5 w-3.5" />
            </Button>
          </div>
        ),
      },
      {
        accessorKey: "is_active",
        header: "Status",
        cell: ({ row }) => {
          const item = row.original;
          return (
            <div className="flex items-center gap-2.5">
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
                  label: "Edit",
                  icon: <Pencil />,
                  onClick: () => setDialog({ open: true, editing: item }),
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
    [toggleStatus.isPending, updateColor.isPending],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Logo Colour Management"
        description="Manage the dynamic colour palette shown in the customer Crop Your Logo customizer. Changes sync immediately."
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
            <Button onClick={() => setDialog({ open: true, editing: null })}>
              <Plus /> Add Colour
            </Button>
          </div>
        }
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <Card>
          <CardContent className="pt-4 pb-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Total Colours</p>
              <p className="text-2xl font-semibold">{stats.total}</p>
            </div>
            <Palette className="h-5 w-5 text-muted-foreground" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Active (Visible to Customers)</p>
              <p className="text-2xl font-semibold text-emerald-600">{stats.active}</p>
            </div>
            <Badge variant="default">Live</Badge>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Inactive</p>
              <p className="text-2xl font-semibold text-muted-foreground">{stats.inactive}</p>
            </div>
            <Badge variant="secondary">Hidden</Badge>
          </CardContent>
        </Card>
      </div>

      <DataTable
        columns={columns}
        data={colors}
        loading={isLoading}
        searchPlaceholder="Search colour name or HEX code…"
        pageSize={50}
        empty={
          <EmptyState
            icon={Palette}
            title="No logo colours configured"
            description="Add logo colours so customers can recolour their uploaded logos in the Design Studio."
          />
        }
      />

      <LogoColorDialog
        open={dialog.open}
        onOpenChange={(open) => setDialog((prev) => ({ ...prev, open }))}
        editing={dialog.editing}
        existingColors={colors}
      />

      <ConfirmDialog
        open={!!pendingDelete}
        onOpenChange={(open) => !open && setPendingDelete(null)}
        title={`Remove "${pendingDelete?.color_name}" from logo colours?`}
        description="This colour will immediately stop appearing in customer customizers. Historical orders and existing custom logo assets remain safely intact."
        confirmLabel="Remove Colour"
        loading={removeColor.isPending}
        onConfirm={() =>
          pendingDelete &&
          removeColor.mutate(pendingDelete.id, {
            onSuccess: () => setPendingDelete(null),
          })
        }
      />
    </div>
  );
}
