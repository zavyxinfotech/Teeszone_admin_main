"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Eye,
  Filter,
  Image as ImageIcon,
  Layers,
  Loader2,
  RefreshCw,
  Search,
  Sparkles,
  User,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { API_URL, ApiError, mockupsAdminApi } from "@/lib/api";
import type {
  AdminMockupCustomerStat,
  AdminMockupDownloadLog,
  AdminMockupElementLayer,
  AdminMockupRecord,
  AdminMockupsListResponse,
} from "@/lib/types";

function resolveImgSrc(url?: string | null): string | null {
  if (!url) return null;
  if (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("data:")) {
    return url;
  }
  const base = API_URL.replace(/\/api$/, "");
  return `${base}${url.startsWith("/") ? "" : "/"}${url}`;
}

function fmtDateTime(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function describeTipping(tipping?: Record<string, unknown> | null): string {
  if (!tipping) return "None";
  const tipType = tipping.tippingType as string | undefined;
  const tipColor = (tipping.tippingColor as string | undefined) || "";
  const tipColorName = (tipping.tippingColorName as string | undefined) || "";
  if (tipType && tipType !== "none") {
    const label = tipType === "double" ? "Double Tipping" : "Single Tipping";
    const colorPart = tipColorName
      ? `${tipColorName}${tipColor ? ` (${tipColor})` : ""}`
      : tipColor;
    return colorPart ? `${label} · ${colorPart}` : label;
  }
  const parts: string[] = [];
  const collarObj = tipping.collar as Record<string, unknown> | undefined;
  const collar = (tipping.collarType as string) || (collarObj?.type as string) || "none";
  const collarColor =
    (tipping.collarColor as string) || (collarObj?.colorName as string) || (collarObj?.colorHex as string) || "#ffffff";
  const leftObj = tipping.leftSleeve as Record<string, unknown> | undefined;
  const left = (tipping.leftSleeveType as string) || (leftObj?.type as string) || "none";
  const leftColor =
    (tipping.leftSleeveColor as string) || (leftObj?.colorName as string) || (leftObj?.colorHex as string) || "#ffffff";
  const rightObj = tipping.rightSleeve as Record<string, unknown> | undefined;
  const right = (tipping.rightSleeveType as string) || (rightObj?.type as string) || "none";
  const rightColor =
    (tipping.rightSleeveColor as string) || (rightObj?.colorName as string) || (rightObj?.colorHex as string) || "#ffffff";
  if (collar !== "none") {
    parts.push(`${collar === "double" ? "Double" : "Single"} Tipping (${collarColor})`);
  }
  if (left !== "none") {
    parts.push(`Left Sleeve: ${left} (${leftColor})`);
  }
  if (right !== "none") {
    parts.push(`Right Sleeve: ${right} (${rightColor})`);
  }
  return parts.length > 0 ? parts.join(" · ") : "No tipping";
}

function hasActiveTipping(tipping?: Record<string, unknown> | null): boolean {
  if (!tipping) return false;
  const collarObj = tipping.collar as Record<string, unknown> | undefined;
  const leftObj = tipping.leftSleeve as Record<string, unknown> | undefined;
  const rightObj = tipping.rightSleeve as Record<string, unknown> | undefined;
  return Boolean(
    (tipping.tippingType && tipping.tippingType !== "none") ||
      (tipping.collarType && tipping.collarType !== "none") ||
      (collarObj?.type && collarObj.type !== "none") ||
      (tipping.leftSleeveType && tipping.leftSleeveType !== "none") ||
      (leftObj?.type && leftObj.type !== "none") ||
      (tipping.rightSleeveType && tipping.rightSleeveType !== "none") ||
      (rightObj?.type && rightObj.type !== "none")
  );
}

export function MockupManagementView() {
  const [data, setData] = useState<AdminMockupsListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [productSlug, setProductSlug] = useState("all");
  const [customerId, setCustomerId] = useState("all");
  const [status, setStatus] = useState<"all" | "completed" | "pending">("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);

  const [selectedUuid, setSelectedUuid] = useState<string | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailMockup, setDetailMockup] = useState<AdminMockupRecord | null>(null);
  const [downloadLogs, setDownloadLogs] = useState<AdminMockupDownloadLog[]>([]);
  const [downloadingKey, setDownloadingKey] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 280);
    return () => clearTimeout(t);
  }, [search]);

  const loadList = useCallback(async () => {
    setLoading(true);
    try {
      const res = await mockupsAdminApi.list({
        search: debouncedSearch || undefined,
        productSlug: productSlug !== "all" ? productSlug : undefined,
        customerId: customerId !== "all" ? customerId : undefined,
        status,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
        page,
        limit: 20,
      });
      setData(res);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to load mockups");
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, productSlug, customerId, status, dateFrom, dateTo, page]);

  useEffect(() => {
    void loadList();
  }, [loadList]);

  const openDetail = async (draftUuid: string) => {
    setSelectedUuid(draftUuid);
    setDetailLoading(true);
    setDetailMockup(null);
    setDownloadLogs([]);
    try {
      const res = await mockupsAdminApi.get(draftUuid);
      setDetailMockup(res.mockup);
      setDownloadLogs(res.downloadLogs || []);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to load mockup details");
      setSelectedUuid(null);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleDownloadAsset = async (
    mockup: AdminMockupRecord,
    kind: "front" | "back" | "left" | "right" | "combined" | "original" | "cropped" | "bgRemoved",
  ) => {
    const busyId = `${mockup.draftUuid}:${kind}`;
    setDownloadingKey(busyId);
    try {
      await mockupsAdminApi.downloadAsset(
        mockup.draftUuid,
        kind,
        `${mockup.productSlug || "mockup"}-${kind}.png`,
      );
      toast.success(`Downloaded ${kind} asset`);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : `Could not download ${kind} asset`);
    } finally {
      setDownloadingKey(null);
    }
  };

  const resetFilters = () => {
    setSearch("");
    setDebouncedSearch("");
    setProductSlug("all");
    setCustomerId("all");
    setStatus("all");
    setDateFrom("");
    setDateTo("");
    setPage(1);
  };

  const stats = data?.stats;
  const perCustomer = data?.perCustomerCounts || [];
  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.limit)) : 1;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Mockup Management"
        description="Inspect completed and pending customer customizations, uploaded logos, S3 assets, tipping rules, and per-customer activity."
        actions={
          <Button variant="outline" size="sm" onClick={() => void loadList()} disabled={loading}>
            <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        }
      />

      {/* Accurate MySQL Statistics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard label="Total Mockups" value={stats?.totalMockups ?? 0} icon={Layers} />
        <StatCard
          label="Completed"
          value={stats?.completedCount ?? 0}
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard label="Pending / Draft" value={stats?.pendingCount ?? 0} icon={Clock} tone="amber" />
        <StatCard label="Total Downloads" value={stats?.totalDownloads ?? 0} icon={Download} />
        <StatCard label="Active Customers" value={stats?.uniqueCustomers ?? 0} icon={User} />
      </div>

      {/* Per-Customer Mockup Counts */}
      {perCustomer.length > 0 && (
        <div className="rounded-xl border bg-white p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-[#222222]">Mockups Created by Customer</h3>
              <p className="text-xs text-muted-foreground">
                Click any customer pill to filter their mockups below.
              </p>
            </div>
            {customerId !== "all" && (
              <Button variant="ghost" size="sm" onClick={() => { setCustomerId("all"); setPage(1); }}>
                Show All Customers
              </Button>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {perCustomer.slice(0, 18).map((c: AdminMockupCustomerStat) => {
              const active = customerId === c.customerId;
              return (
                <button
                  key={c.customerId}
                  type="button"
                  onClick={() => {
                    setCustomerId(active ? "all" : c.customerId);
                    setPage(1);
                  }}
                  className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs transition ${
                    active
                      ? "border-[#970024] bg-[#970024] text-white"
                      : "border-[#E5E5E5] bg-[#FAFAFA] text-[#222222] hover:border-[#970024]/50"
                  }`}
                >
                  <span className="font-medium">{c.name}</span>
                  {c.email && c.email !== "—" && (
                    <span className={active ? "text-white/80" : "text-muted-foreground"}>
                      ({c.email})
                    </span>
                  )}
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[11px] font-semibold ${
                      active ? "bg-white/20 text-white" : "bg-[#970024]/10 text-[#970024]"
                    }`}
                  >
                    {c.totalCount}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Search & Filters */}
      <div className="rounded-xl border bg-white p-4">
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-6">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search customer name, email, or product..."
              className="pl-9"
            />
          </div>

          <select
            value={productSlug}
            onChange={(e) => {
              setProductSlug(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by product"
            className="h-9 rounded-md border border-input bg-background px-3 text-sm"
          >
            <option value="all">All Products</option>
            {(data?.filterOptions.products || []).map((p) => (
              <option key={p.slug} value={p.slug}>
                {p.name}
              </option>
            ))}
          </select>

          <select
            value={customerId}
            onChange={(e) => {
              setCustomerId(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by customer"
            className="h-9 rounded-md border border-input bg-background px-3 text-sm"
          >
            <option value="all">All Customers</option>
            {(data?.filterOptions.customers || []).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} {c.email !== "—" ? `(${c.email})` : ""}
              </option>
            ))}
          </select>

          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as "all" | "completed" | "pending");
              setPage(1);
            }}
            aria-label="Filter by status"
            className="h-9 rounded-md border border-input bg-background px-3 text-sm"
          >
            <option value="all">All Statuses</option>
            <option value="completed">Completed Mockups</option>
            <option value="pending">Pending / In Progress</option>
          </select>

          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={resetFilters} className="w-full">
              <Filter className="mr-1.5 h-3.5 w-3.5" />
              Clear Filters
            </Button>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
          <div className="flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5" />
            <span>From:</span>
            <Input
              type="date"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setPage(1);
              }}
              className="h-8 w-36 text-xs"
            />
          </div>
          <div className="flex items-center gap-1.5">
            <span>To:</span>
            <Input
              type="date"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                setPage(1);
              }}
              className="h-8 w-36 text-xs"
            />
          </div>
          <span className="ml-auto">
            Showing {data?.items.length ?? 0} of {data?.total ?? 0} matching records
          </span>
        </div>
      </div>

      {/* Results Table */}
      <div className="overflow-hidden rounded-xl border bg-white">
        {loading && !data ? (
          <div className="space-y-3 p-4">
            {Array.from({ length: 6 }).map((_, idx) => (
              <Skeleton key={idx} className="h-16 w-full rounded-lg" />
            ))}
          </div>
        ) : !data || data.items.length === 0 ? (
          <div className="p-12 text-center">
            <ImageIcon className="mx-auto h-10 w-10 text-muted-foreground/50" />
            <p className="mt-3 text-sm font-medium text-[#222222]">No mockup records found</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Customer customizations saved in Custom Apparel Studio will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-left text-sm">
              <thead className="border-b bg-[#FAFAFA] text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium">Preview</th>
                  <th className="px-4 py-3 font-medium">Customer</th>
                  <th className="px-4 py-3 font-medium">Product &amp; Colours</th>
                  <th className="px-4 py-3 font-medium">Layers &amp; Tipping</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Created / Updated</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {data.items.map((item) => {
                  const thumb = resolveImgSrc(
                    item.frontPreviewUrl || item.generatedMockupUrl || item.croppedLogoUrl,
                  );
                  const totalLayers =
                    item.frontElements.length +
                    item.backElements.length +
                    item.leftElements.length +
                    item.rightElements.length;
                  return (
                    <tr key={item.id} className="hover:bg-[#FAFAFA]/80">
                      <td className="px-4 py-3">
                        <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-lg border bg-[#F8F8F8]">
                          {thumb ? (
                            <img
                              src={thumb}
                              alt={item.productName}
                              className="h-full w-full object-contain"
                            />
                          ) : (
                            <ImageIcon className="h-5 w-5 text-muted-foreground" />
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-[#222222]">
                          {item.customer?.name || (item.userId ? "Customer" : "Guest Session")}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {item.customer?.email || "No email"}
                        </div>
                        {(item.customer?.company || item.companyName) && (
                          <div className="text-xs text-[#970024]">
                            {item.customer?.company || item.companyName}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-[#222222]">{item.productName}</div>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                          <span
                            className="inline-block h-3.5 w-3.5 rounded-full border border-black/15"
                            style={{ backgroundColor: item.colorHex || "#1E1E1E" }}
                          />
                          <span>{item.colorName}</span>
                          <span>·</span>
                          <span>{item.printType}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        <div className="font-medium text-[#222222]">{totalLayers} layer(s)</div>
                        <div className="mt-0.5">
                          F:{item.frontElements.length} · B:{item.backElements.length} · L:
                          {item.leftElements.length} · R:{item.rightElements.length}
                        </div>
                        {hasActiveTipping(item.tipping) && (
                          <Badge variant="outline" className="mt-1 text-[10px]">
                            <Sparkles className="mr-1 h-2.5 w-2.5 text-[#970024]" />
                            Tipping Applied
                          </Badge>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {item.isCompleted ? (
                          <Badge className="bg-emerald-600 hover:bg-emerald-600">Completed</Badge>
                        ) : (
                          <Badge variant="secondary">Pending ({item.status})</Badge>
                        )}
                        <div className="mt-1 text-xs text-muted-foreground">
                          {item.downloadCount} download{item.downloadCount === 1 ? "" : "s"}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        <div>Created: {fmtDateTime(item.createdAt)}</div>
                        <div className="mt-0.5">Updated: {fmtDateTime(item.updatedAt)}</div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => void openDetail(item.draftUuid)}
                          >
                            <Eye className="mr-1.5 h-3.5 w-3.5" />
                            Inspect
                          </Button>
                          {(item.generatedMockupUrl || item.frontPreviewUrl) && (
                            <Button
                              size="sm"
                              onClick={() =>
                                void handleDownloadAsset(
                                  item,
                                  item.generatedMockupUrl ? "combined" : "front",
                                )
                              }
                              disabled={Boolean(downloadingKey)}
                            >
                              <Download className="mr-1.5 h-3.5 w-3.5" />
                              Download
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t px-4 py-3 text-xs text-muted-foreground">
            <span>
              Page {page} of {totalPages}
            </span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Inspection Modal */}
      {selectedUuid && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
        >
          <div className="flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b px-5 py-3.5">
              <div>
                <h3 className="text-lg font-semibold text-[#222222]">
                  {detailMockup?.productName || "Mockup Inspection"}
                </h3>
                <p className="text-xs text-muted-foreground">
                  ID: {selectedUuid}
                  {detailMockup?.createdAt ? ` · Created ${fmtDateTime(detailMockup.createdAt)}` : ""}
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => {
                  setSelectedUuid(null);
                  setDetailMockup(null);
                }}
                aria-label="Close modal"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              {detailLoading || !detailMockup ? (
                <div className="flex items-center justify-center py-20 text-sm text-muted-foreground">
                  <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#970024]" />
                  Loading mockup assets and customization details...
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Customer & Product Summary */}
                  <div className="grid gap-4 md:grid-cols-3">
                    <div className="rounded-xl border p-4">
                      <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Customer
                      </h4>
                      <p className="mt-1.5 font-medium text-[#222222]">
                        {detailMockup.customer?.name || "Guest / Unassigned"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {detailMockup.customer?.email || "—"}
                      </p>
                      {detailMockup.customer?.phone && (
                        <p className="text-xs text-muted-foreground">{detailMockup.customer.phone}</p>
                      )}
                      {(detailMockup.customer?.company || detailMockup.companyName) && (
                        <p className="mt-1 text-xs font-medium text-[#970024]">
                          Company: {detailMockup.customer?.company || detailMockup.companyName}
                        </p>
                      )}
                    </div>

                    <div className="rounded-xl border p-4">
                      <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Selected Apparel &amp; Colours
                      </h4>
                      <div className="mt-1.5 flex items-center gap-2">
                        <span
                          className="inline-block h-5 w-5 rounded-full border border-black/15"
                          style={{ backgroundColor: detailMockup.colorHex }}
                        />
                        <span className="font-medium text-[#222222]">{detailMockup.colorName}</span>
                        <span className="text-xs text-muted-foreground">
                          ({detailMockup.colorHex})
                        </span>
                      </div>
                      {Array.isArray(detailMockup.selectedColors) &&
                        detailMockup.selectedColors.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {detailMockup.selectedColors.map((sc, i) => (
                              <Badge key={i} variant="outline" className="gap-1.5 text-xs">
                                <span
                                  className="inline-block h-2.5 w-2.5 rounded-full border"
                                  style={{
                                    backgroundColor: sc.hex || sc.colorHex || "#222222",
                                  }}
                                />
                                {sc.name || sc.colorName}
                              </Badge>
                            ))}
                          </div>
                        )}
                      <p className="mt-2 text-xs text-muted-foreground">
                        Print Method: <span className="font-medium">{detailMockup.printType}</span>
                      </p>
                    </div>

                    <div className="rounded-xl border p-4">
                      <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Tipping &amp; Status
                      </h4>
                      <div className="mt-1.5 flex items-center gap-2">
                        {detailMockup.isCompleted ? (
                          <Badge className="bg-emerald-600">Completed</Badge>
                        ) : (
                          <Badge variant="secondary">Pending ({detailMockup.status})</Badge>
                        )}
                        <span className="text-xs text-muted-foreground">
                          Downloads: {detailMockup.downloadCount}
                        </span>
                      </div>
                      <p className="mt-2 text-xs text-[#222222]">
                        {describeTipping(detailMockup.tipping)}
                      </p>
                    </div>
                  </div>

                  {/* All 4 Mockup Views + Combined */}
                  <div>
                    <h4 className="mb-3 text-sm font-semibold text-[#222222]">
                      Generated Mockup Views
                    </h4>
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                      {(
                        [
                          { key: "front", label: "Front View", url: detailMockup.frontPreviewUrl },
                          { key: "back", label: "Back View", url: detailMockup.backPreviewUrl },
                          { key: "left", label: "Left Hand View", url: detailMockup.leftPreviewUrl },
                          { key: "right", label: "Right Hand View", url: detailMockup.rightPreviewUrl },
                          {
                            key: "combined",
                            label: "Combined Sheet",
                            url: detailMockup.generatedMockupUrl,
                          },
                        ] as const
                      ).map((v) => {
                        const src = resolveImgSrc(v.url);
                        const busy = downloadingKey === `${detailMockup.draftUuid}:${v.key}`;
                        return (
                          <div key={v.key} className="flex flex-col rounded-xl border bg-[#FAFAFA] p-3">
                            <div className="mb-2 flex items-center justify-between text-xs font-medium text-[#222222]">
                              <span>{v.label}</span>
                              {src && (
                                <a
                                  href={src}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-muted-foreground hover:text-[#970024]"
                                  title="Open full image"
                                >
                                  <ExternalLink className="h-3.5 w-3.5" />
                                </a>
                              )}
                            </div>
                            <div className="flex h-44 items-center justify-center overflow-hidden rounded-lg border bg-white">
                              {src ? (
                                <img src={src} alt={v.label} className="h-full w-full object-contain" />
                              ) : (
                                <span className="text-xs text-muted-foreground">Not customized</span>
                              )}
                            </div>
                            <Button
                              size="sm"
                              variant="outline"
                              className="mt-2.5 w-full"
                              disabled={!src || busy}
                              onClick={() => void handleDownloadAsset(detailMockup, v.key)}
                            >
                              {busy ? (
                                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Download className="mr-1.5 h-3.5 w-3.5" />
                              )}
                              Download
                            </Button>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Logos (Original, BG Removed, Final Cropped) */}
                  <div>
                    <h4 className="mb-3 text-sm font-semibold text-[#222222]">
                      Uploaded &amp; Processed Logos
                    </h4>
                    <div className="grid gap-4 sm:grid-cols-3">
                      {(
                        [
                          {
                            key: "original",
                            label: "Original Uploaded Logo",
                            url: detailMockup.originalLogoUrl,
                          },
                          {
                            key: "bgRemoved",
                            label: "Background-Removed Logo",
                            url: detailMockup.bgRemovedLogoUrl,
                          },
                          {
                            key: "cropped",
                            label: "Final Cropped Logo",
                            url: detailMockup.croppedLogoUrl,
                          },
                        ] as const
                      ).map((logo) => {
                        const src = resolveImgSrc(logo.url);
                        const busy = downloadingKey === `${detailMockup.draftUuid}:${logo.key}`;
                        return (
                          <div key={logo.key} className="rounded-xl border bg-[#FAFAFA] p-3">
                            <div className="mb-2 text-xs font-medium text-[#222222]">{logo.label}</div>
                            <div className="flex h-36 items-center justify-center overflow-hidden rounded-lg border bg-[radial-gradient(#e5e7eb_1px,transparent_1px)] [background-size:12px_12px]">
                              {src ? (
                                <img src={src} alt={logo.label} className="h-full w-full object-contain" />
                              ) : (
                                <span className="text-xs text-muted-foreground">None</span>
                              )}
                            </div>
                            <Button
                              size="sm"
                              variant="outline"
                              className="mt-2.5 w-full"
                              disabled={!src || busy}
                              onClick={() => void handleDownloadAsset(detailMockup, logo.key)}
                            >
                              <Download className="mr-1.5 h-3.5 w-3.5" />
                              Download
                            </Button>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Placement & Layer Details */}
                  <div>
                    <h4 className="mb-3 text-sm font-semibold text-[#222222]">
                      Logo Placement, Text, Shapes &amp; Dimensions
                    </h4>
                    <div className="grid gap-4 md:grid-cols-2">
                      {(
                        [
                          { title: "Front View Layers", layers: detailMockup.frontElements },
                          { title: "Back View Layers", layers: detailMockup.backElements },
                          { title: "Left Hand Layers", layers: detailMockup.leftElements },
                          { title: "Right Hand Layers", layers: detailMockup.rightElements },
                        ] as Array<{ title: string; layers: AdminMockupElementLayer[] }>
                      ).map((section) => (
                        <div key={section.title} className="rounded-xl border p-3.5">
                          <h5 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                            {section.title} ({section.layers.length})
                          </h5>
                          {section.layers.length === 0 ? (
                            <p className="mt-2 text-xs text-muted-foreground">No layers placed.</p>
                          ) : (
                            <div className="mt-2 space-y-2">
                              {section.layers.map((layer, idx) => (
                                <div
                                  key={layer.id || idx}
                                  className="rounded-lg bg-[#FAFAFA] px-3 py-2 text-xs"
                                >
                                  <div className="flex items-center justify-between font-medium text-[#222222]">
                                    <span className="capitalize">
                                      {layer.type}
                                      {layer.shapeKind ? ` (${layer.shapeKind})` : ""}
                                      {layer.text ? `: "${layer.text}"` : ""}
                                    </span>
                                    {layer.printType && (
                                      <Badge variant="outline" className="text-[10px]">
                                        {layer.printType}
                                      </Badge>
                                    )}
                                  </div>
                                  <div className="mt-1 text-muted-foreground">
                                    Pos: x={Math.round(layer.x)}%, y={Math.round(layer.y)}% · Size:{" "}
                                    {Math.round(layer.width)}% × {Math.round(layer.height)}% · Rot:{" "}
                                    {Math.round(layer.rotation || 0)}°
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Download Logs */}
                  {downloadLogs.length > 0 && (
                    <div>
                      <h4 className="mb-2 text-sm font-semibold text-[#222222]">
                        Download History ({downloadLogs.length})
                      </h4>
                      <div className="divide-y rounded-xl border text-xs">
                        {downloadLogs.map((log) => (
                          <div key={log.id} className="flex items-center justify-between px-3.5 py-2">
                            <span className="capitalize text-[#222222]">View: {log.viewType}</span>
                            <span className="text-muted-foreground">{fmtDateTime(log.createdAt)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({
  label,
  value,
  icon: Icon,
  tone = "default",
}: {
  label: string;
  value: number;
  icon: typeof Layers;
  tone?: "default" | "emerald" | "amber";
}) {
  const accent =
    tone === "emerald"
      ? "text-emerald-600 bg-emerald-50"
      : tone === "amber"
        ? "text-amber-600 bg-amber-50"
        : "text-[#970024] bg-[#970024]/10";
  return (
    <div className="rounded-xl border bg-white p-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-muted-foreground">{label}</span>
        <span className={`rounded-lg p-1.5 ${accent}`}>
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <div className="mt-2 text-2xl font-bold text-[#222222]">{value}</div>
    </div>
  );
}
