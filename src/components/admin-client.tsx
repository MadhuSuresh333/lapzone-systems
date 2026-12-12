"use client";

import React, { useMemo, useState } from "react";
import {
  Package,
  Wrench,
  Calendar,
  Ticket as TicketIcon,
  MessageSquare,
  Bell,
  BarChart3,
  Download,
  Plus,
  Trash2,
  AlertTriangle,
  Upload,
} from "lucide-react";
import type {
  Booking,
  Category,
  FeedbackItem,
  NotifyRequest,
  Product,
  ServiceItem,
  Ticket,
} from "@/lib/types";
import { formatINR } from "@/lib/site-config";
import { formatDateIndia, slugify } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input, Label, Textarea } from "@/components/ui/input";
import { useApp } from "./providers";

type AdminTab =
  | "analytics"
  | "products"
  | "services"
  | "bookings"
  | "tickets"
  | "feedback"
  | "notify";

export function AdminClient({
  initialProducts,
  categories,
  initialServices,
  initialBookings,
  initialTickets,
  initialFeedback,
  initialNotifyRequests,
}: {
  initialProducts: Product[];
  categories: Category[];
  initialServices: ServiceItem[];
  initialBookings: Booking[];
  initialTickets: Ticket[];
  initialFeedback: FeedbackItem[];
  initialNotifyRequests: NotifyRequest[];
}) {
  const { toast } = useApp();
  const [tab, setTab] = useState<AdminTab>("analytics");
  const [products, setProducts] = useState(initialProducts);
  const [services, setServices] = useState(initialServices);
  const [bookings, setBookings] = useState(initialBookings);
  const [tickets, setTickets] = useState(initialTickets);
  const [feedbackList, setFeedbackList] = useState(initialFeedback);

  // Product Form State
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [pName, setPName] = useState("");
  const [pNameTa, setPNameTa] = useState("");
  const [pSlug, setPSlug] = useState("");
  const [pSku, setPSku] = useState("");
  const [pCategoryId, setPCategoryId] = useState(categories[0]?.id || "");
  const [pPrice, setPPrice] = useState("2499");
  const [pCompare, setPCompare] = useState("");
  const [pStock, setPStock] = useState("10");
  const [pShip, setPShip] = useState("Dispatches within 24–48 hrs across Chennai");
  const [pWarranty, setPWarranty] = useState("1 Year Lapzone Warranty");
  const [pShort, setPShort] = useState("");
  const [pDesc, setPDesc] = useState("");
  const [pImageUrl, setPImageUrl] = useState("");
  const [pSpecsJson, setPSpecsJson] = useState('{"Material":"Stainless Steel"}');
  const [pFeatured, setPFeatured] = useState(false);
  const [pSaving, setPSaving] = useState(false);

  // Service Form State
  const [editingServiceId, setEditingServiceId] = useState<string | null>(null);
  const [sName, setSName] = useState("");
  const [sNameTa, setSNameTa] = useState("");
  const [sSlug, setSSlug] = useState("");
  const [sSummary, setSSummary] = useState("");
  const [sDesc, setSDesc] = useState("");
  const [sPrice, setSPrice] = useState("499");
  const [sDuration, setSDuration] = useState("60–90 mins");
  const [sArea, setSArea] = useState("Greater Chennai");
  const [sIncluded, setSIncluded] = useState("Inspection\nStandard fitting\n30-day warranty");
  const [sSaving, setSSaving] = useState(false);

  // Ticket reply state
  const [activeReplyTicketId, setActiveReplyTicketId] = useState<string | null>(null);
  const [adminReplyText, setAdminReplyText] = useState("");

  // Analytics derived metrics
  const analytics = useMemo(() => {
    const ticketCounts = {
      received: tickets.filter((t) => t.status === "received").length,
      in_progress: tickets.filter((t) => t.status === "in_progress").length,
      resolved: tickets.filter((t) => t.status === "resolved").length,
    };
    const lowStock = products.filter((p) => p.stock <= p.low_stock_threshold);
    const topViewed = [...products].sort((a, b) => b.view_count - a.view_count).slice(0, 5);

    const weekBuckets = new Map<string, number>();
    const now = Date.now();
    for (let w = 3; w >= 0; w--) {
      weekBuckets.set(w === 0 ? "This week" : `${w}w ago`, 0);
    }
    bookings.forEach((b) => {
      const ageDays = Math.floor((now - new Date(b.created_at).getTime()) / (1000 * 60 * 60 * 24));
      const weekIdx = Math.min(3, Math.max(0, Math.floor(ageDays / 7)));
      const label = weekIdx === 0 ? "This week" : `${weekIdx}w ago`;
      weekBuckets.set(label, (weekBuckets.get(label) || 0) + 1);
    });

    return {
      ticketCounts,
      lowStock,
      topViewed,
      weeklyBookings: Array.from(weekBuckets.entries()),
    };
  }, [tickets, products, bookings]);

  const handleUploadProductImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
    const json = await res.json();
    if (!res.ok) {
      toast({ title: "Image upload failed", description: json.error, variant: "error" });
    } else {
      setPImageUrl(json.url);
      toast({ title: "Product image uploaded", variant: "success" });
    }
  };

  const resetProductForm = () => {
    setEditingProductId(null);
    setPName("");
    setPNameTa("");
    setPSlug("");
    setPSku("");
    setPPrice("2499");
    setPCompare("");
    setPStock("10");
    setPShort("");
    setPDesc("");
    setPImageUrl("");
    setPSpecsJson('{"Material":"Stainless Steel"}');
    setPFeatured(false);
  };

  const loadProductForEdit = (p: Product) => {
    setEditingProductId(p.id);
    setPName(p.name);
    setPNameTa(p.name_ta || "");
    setPSlug(p.slug);
    setPSku(p.sku);
    setPCategoryId(p.category_id || "");
    setPPrice(String(p.price_inr));
    setPCompare(p.compare_at_inr ? String(p.compare_at_inr) : "");
    setPStock(String(p.stock));
    setPShip(p.ship_estimate);
    setPWarranty(p.warranty || "");
    setPShort(p.short_description);
    setPDesc(p.description);
    setPImageUrl(p.product_images?.[0]?.url || "");
    setPSpecsJson(JSON.stringify(p.specs ?? {}, null, 2));
    setPFeatured(p.featured);
  };

  const saveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setPSaving(true);
    try {
      const method = editingProductId ? "PATCH" : "POST";
      const res = await fetch("/api/admin/products", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(editingProductId ? { id: editingProductId } : {}),
          categoryId: pCategoryId || null,
          sku: pSku,
          name: pName,
          nameTa: pNameTa,
          slug: pSlug || slugify(pName),
          shortDescription: pShort,
          description: pDesc,
          priceInr: Number(pPrice),
          compareAtInr: pCompare ? Number(pCompare) : null,
          stock: Number(pStock),
          lowStockThreshold: 5,
          shipEstimate: pShip,
          warranty: pWarranty,
          featured: pFeatured,
          isActive: true,
          specsJson: pSpecsJson,
          imageUrl: pImageUrl,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: "Save failed", description: json.error, variant: "error" });
        return;
      }
      if (editingProductId) {
        setProducts((prev) =>
          prev.map((item) => (item.id === editingProductId ? { ...item, ...json.product } : item))
        );
      } else {
        setProducts((prev) => [json.product, ...prev]);
      }
      toast({
        title: editingProductId ? "Product updated" : "Product created",
        description:
          json.notified > 0
            ? `Triggered ${json.notified} back-in-stock alert(s)!`
            : undefined,
        variant: "success",
      });
      resetProductForm();
    } finally {
      setPSaving(false);
    }
  };

  const quickUpdateStock = async (productId: string, nextStock: number) => {
    const res = await fetch("/api/admin/products", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        quickStockUpdate: true,
        id: productId,
        stock: Math.max(0, nextStock),
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast({ title: "Stock update failed", description: json.error, variant: "error" });
      return;
    }
    setProducts((prev) =>
      prev.map((p) => (p.id === productId ? { ...p, stock: json.product.stock } : p))
    );
    toast({
      title: `Stock updated to ${json.product.stock}`,
      description:
        json.notified > 0
          ? `Sent back-in-stock notification to ${json.notified} subscriber(s).`
          : undefined,
      variant: "success",
    });
  };

  const deleteProduct = async (id: string) => {
    const res = await fetch(`/api/admin/products?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setProducts((prev) => prev.filter((p) => p.id !== id));
      toast({ title: "Product deleted", variant: "info" });
    }
  };

  const saveService = async (e: React.FormEvent) => {
    e.preventDefault();
    setSSaving(true);
    try {
      const method = editingServiceId ? "PATCH" : "POST";
      const res = await fetch("/api/admin/services", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(editingServiceId ? { id: editingServiceId } : {}),
          name: sName,
          nameTa: sNameTa,
          slug: sSlug || slugify(sName),
          summary: sSummary,
          description: sDesc,
          startingPriceInr: Number(sPrice),
          durationLabel: sDuration,
          serviceArea: sArea,
          includedItemsText: sIncluded,
          featured: true,
          isActive: true,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: "Service save failed", description: json.error, variant: "error" });
        return;
      }
      if (editingServiceId) {
        setServices((prev) => prev.map((s) => (s.id === editingServiceId ? json.service : s)));
      } else {
        setServices((prev) => [json.service, ...prev]);
      }
      setEditingServiceId(null);
      setSName("");
      setSNameTa("");
      setSSlug("");
      setSSummary("");
      setSDesc("");
      toast({ title: "Service saved", variant: "success" });
    } finally {
      setSSaving(false);
    }
  };

  const deleteService = async (id: string) => {
    const res = await fetch(`/api/admin/services?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setServices((prev) => prev.filter((s) => s.id !== id));
      toast({ title: "Service deleted", variant: "info" });
    }
  };

  const updateBookingStatus = async (id: string, status: Booking["status"]) => {
    const res = await fetch("/api/admin/bookings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    const json = await res.json();
    if (res.ok) {
      setBookings((prev) => prev.map((b) => (b.id === id ? { ...b, status: json.booking.status } : b)));
      toast({ title: `Booking marked ${status}`, variant: "success" });
    }
  };

  const updateTicket = async (
    id: string,
    patch: { status?: Ticket["status"]; assignedTo?: string }
  ) => {
    const res = await fetch("/api/admin/tickets", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...patch }),
    });
    const json = await res.json();
    if (res.ok) {
      setTickets((prev) => prev.map((t) => (t.id === id ? json.ticket : t)));
      toast({ title: "Ticket updated", variant: "success" });
    }
  };

  const sendAdminTicketReply = async (ticketId: string) => {
    if (!adminReplyText.trim()) return;
    const res = await fetch("/api/admin/tickets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ticketId,
        message: adminReplyText.trim(),
        status: "in_progress",
      }),
    });
    if (res.ok) {
      setTickets((prev) =>
        prev.map((t) => (t.id === ticketId ? { ...t, status: "in_progress" } : t))
      );
      setAdminReplyText("");
      setActiveReplyTicketId(null);
      toast({ title: "Reply sent & ticket marked In progress", variant: "success" });
    }
  };

  const moderateFeedback = async (id: string, status: "approved" | "rejected" | "pending") => {
    const res = await fetch("/api/admin/feedback", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      setFeedbackList((prev) => prev.map((f) => (f.id === id ? { ...f, status } : f)));
      toast({ title: `Feedback ${status}`, variant: "success" });
    }
  };

  const navTabs: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: "analytics", label: "Overview", icon: BarChart3 },
    { id: "products", label: `Products (${products.length})`, icon: Package },
    { id: "services", label: `Services (${services.length})`, icon: Wrench },
    { id: "bookings", label: `Bookings (${bookings.length})`, icon: Calendar },
    { id: "tickets", label: `Tickets (${tickets.length})`, icon: TicketIcon },
    { id: "feedback", label: `Feedback (${feedbackList.length})`, icon: MessageSquare },
    { id: "notify", label: `Notify-me (${initialNotifyRequests.length})`, icon: Bell },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b pb-6">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-primary">
            Admin Workspace
          </span>
          <h1 className="font-display text-3xl font-bold sm:text-4xl">
            Operations &amp; Catalogue Dashboard
          </h1>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm">
            <a href="/api/admin/export?type=tickets">
              <Download className="h-4 w-4" aria-hidden="true" />
              Export Tickets CSV
            </a>
          </Button>
          <Button asChild variant="outline" size="sm">
            <a href="/api/admin/export?type=bookings">
              <Download className="h-4 w-4" aria-hidden="true" />
              Export Bookings CSV
            </a>
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-6 flex flex-wrap gap-2" role="tablist">
        {navTabs.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                active ? "bg-primary text-primary-foreground" : "border bg-card hover:bg-muted"
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* ANALYTICS OVERVIEW */}
      {tab === "analytics" && (
        <div className="mt-8 space-y-8">
          {/* Low stock alert banner */}
          {analytics.lowStock.length > 0 && (
            <div className="rounded-2xl border border-warning/40 bg-warning/10 p-5">
              <div className="flex items-center gap-2 font-semibold text-warning">
                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
                <span>Low-stock &amp; Out-of-stock Alerts ({analytics.lowStock.length})</span>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {analytics.lowStock.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setTab("products");
                      loadProductForEdit(p);
                    }}
                    className="rounded-xl border bg-card px-3 py-1.5 text-xs font-medium hover:border-primary"
                  >
                    {p.name}: <strong>{p.stock}</strong> left
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="grid gap-6 md:grid-cols-3">
            {/* Tickets by status */}
            <div className="rounded-2xl border bg-card p-6 shadow-soft">
              <h2 className="font-display text-lg font-bold">Tickets by Status</h2>
              <dl className="mt-4 space-y-2.5 text-sm">
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Received</dt>
                  <dd className="font-mono font-bold">{analytics.ticketCounts.received}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">In progress</dt>
                  <dd className="font-mono font-bold">{analytics.ticketCounts.in_progress}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Resolved</dt>
                  <dd className="font-mono font-bold text-success">{analytics.ticketCounts.resolved}</dd>
                </div>
              </dl>
            </div>

            {/* Bookings per week */}
            <div className="rounded-2xl border bg-card p-6 shadow-soft">
              <h2 className="font-display text-lg font-bold">Bookings per Week</h2>
              <div className="mt-4 space-y-2.5 text-sm">
                {analytics.weeklyBookings.map(([label, count]) => (
                  <div key={label} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">{label}</span>
                      <span className="font-mono font-bold">{count}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-primary"
                        style={{ width: `${Math.min(100, count * 20)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Top viewed products */}
            <div className="rounded-2xl border bg-card p-6 shadow-soft">
              <h2 className="font-display text-lg font-bold">Top Viewed Products</h2>
              <ul className="mt-4 space-y-2.5 text-sm">
                {analytics.topViewed.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-2">
                    <span className="truncate text-muted-foreground">{p.name}</span>
                    <span className="font-mono text-xs font-bold">{p.view_count} views</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* PRODUCTS MANAGER */}
      {tab === "products" && (
        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          <form
            onSubmit={saveProduct}
            className="space-y-4 rounded-2xl border bg-card p-6 shadow-soft lg:col-span-5"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold">
                {editingProductId ? "Edit Product" : "Add New Product"}
              </h2>
              {editingProductId && (
                <Button type="button" variant="ghost" size="sm" onClick={resetProductForm}>
                  Cancel edit
                </Button>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="ap-name">Name *</Label>
                <Input id="ap-name" required value={pName} onChange={(e) => setPName(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="ap-sku">SKU *</Label>
                <Input id="ap-sku" required value={pSku} onChange={(e) => setPSku(e.target.value)} />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="ap-name-ta">Tamil name</Label>
                <Input id="ap-name-ta" value={pNameTa} onChange={(e) => setPNameTa(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="ap-cat">Category</Label>
                <select
                  id="ap-cat"
                  value={pCategoryId}
                  onChange={(e) => setPCategoryId(e.target.value)}
                  className="flex h-11 w-full rounded-xl border border-input bg-background px-3 text-sm"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1">
                <Label htmlFor="ap-price">Price (₹) *</Label>
                <Input id="ap-price" type="number" required value={pPrice} onChange={(e) => setPPrice(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="ap-compare">MRP (₹)</Label>
                <Input id="ap-compare" type="number" value={pCompare} onChange={(e) => setPCompare(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="ap-stock">Stock *</Label>
                <Input id="ap-stock" type="number" required value={pStock} onChange={(e) => setPStock(e.target.value)} />
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="ap-short">Short summary *</Label>
              <Input id="ap-short" required value={pShort} onChange={(e) => setPShort(e.target.value)} />
            </div>

            <div className="space-y-1">
              <Label htmlFor="ap-desc">Full description *</Label>
              <Textarea id="ap-desc" required value={pDesc} onChange={(e) => setPDesc(e.target.value)} />
            </div>

            <div className="space-y-1">
              <Label htmlFor="ap-img">Image URL or Upload</Label>
              <div className="flex gap-2">
                <Input id="ap-img" value={pImageUrl} onChange={(e) => setPImageUrl(e.target.value)} placeholder="https://..." />
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border bg-background px-3 text-xs font-semibold hover:bg-muted">
                  <Upload className="h-4 w-4" aria-hidden="true" />
                  <span>Upload</span>
                  <input type="file" accept="image/*" className="sr-only" onChange={handleUploadProductImage} />
                </label>
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="ap-specs">Specs JSON</Label>
              <Textarea id="ap-specs" value={pSpecsJson} onChange={(e) => setPSpecsJson(e.target.value)} className="font-mono text-xs" />
            </div>

            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={pFeatured} onChange={(e) => setPFeatured(e.target.checked)} />
              <span>Featured on Home page</span>
            </label>

            <Button type="submit" disabled={pSaving} className="w-full">
              <Plus className="h-4 w-4" aria-hidden="true" />
              {pSaving ? "Saving..." : editingProductId ? "Update product" : "Create product"}
            </Button>
          </form>

          <div className="space-y-3 lg:col-span-7">
            {products.map((p) => (
              <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-card p-4">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{p.name}</p>
                  <p className="font-mono text-xs text-muted-foreground">
                    {p.sku} • {formatINR(p.price_inr)} • {p.view_count} views
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="sr-only" htmlFor={`stock-${p.id}`}>
                    Stock for {p.name}
                  </label>
                  <input
                    id={`stock-${p.id}`}
                    type="number"
                    min={0}
                    defaultValue={p.stock}
                    onBlur={(e) => {
                      const val = Number(e.target.value);
                      if (!Number.isNaN(val) && val !== p.stock) {
                        quickUpdateStock(p.id, val);
                      }
                    }}
                    className="h-9 w-20 rounded-lg border bg-background px-2 font-mono text-xs"
                  />
                  <Button type="button" variant="outline" size="sm" onClick={() => loadProductForEdit(p)}>
                    Edit
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Delete ${p.name}`}
                    onClick={() => deleteProduct(p.id)}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SERVICES MANAGER */}
      {tab === "services" && (
        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          <form onSubmit={saveService} className="space-y-4 rounded-2xl border bg-card p-6 shadow-soft lg:col-span-5">
            <h2 className="font-display text-xl font-bold">
              {editingServiceId ? "Edit Service" : "Add New Service"}
            </h2>
            <div className="space-y-1">
              <Label htmlFor="as-name">Service name *</Label>
              <Input id="as-name" required value={sName} onChange={(e) => setSName(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="as-ta">Tamil title</Label>
              <Input id="as-ta" value={sNameTa} onChange={(e) => setSNameTa(e.target.value)} />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="as-price">Starting price (₹) *</Label>
                <Input id="as-price" type="number" required value={sPrice} onChange={(e) => setSPrice(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="as-dur">Duration *</Label>
                <Input id="as-dur" required value={sDuration} onChange={(e) => setSDuration(e.target.value)} />
              </div>
            </div>
            <div className="space-y-1">
              <Label htmlFor="as-area">Service area *</Label>
              <Input id="as-area" required value={sArea} onChange={(e) => setSArea(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="as-summary">Short summary *</Label>
              <Input id="as-summary" required value={sSummary} onChange={(e) => setSSummary(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="as-desc">Full description *</Label>
              <Textarea id="as-desc" required value={sDesc} onChange={(e) => setSDesc(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="as-inc">What is included (one per line)</Label>
              <Textarea id="as-inc" value={sIncluded} onChange={(e) => setSIncluded(e.target.value)} />
            </div>
            <Button type="submit" disabled={sSaving} className="w-full">
              {sSaving ? "Saving..." : editingServiceId ? "Update service" : "Create service"}
            </Button>
          </form>

          <div className="space-y-3 lg:col-span-7">
            {services.map((s) => (
              <div key={s.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-card p-4">
                <div>
                  <p className="font-semibold">{s.name}</p>
                  <p className="text-xs text-muted-foreground">
                    From {formatINR(s.starting_price_inr)} • {s.duration_label}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setEditingServiceId(s.id);
                      setSName(s.name);
                      setSNameTa(s.name_ta || "");
                      setSSlug(s.slug);
                      setSSummary(s.summary);
                      setSDesc(s.description);
                      setSPrice(String(s.starting_price_inr));
                      setSDuration(s.duration_label);
                      setSArea(s.service_area);
                      setSIncluded((s.included_items || []).join("\n"));
                    }}
                  >
                    Edit
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Delete ${s.name}`}
                    onClick={() => deleteService(s.id)}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* BOOKINGS MANAGER */}
      {tab === "bookings" && (
        <div className="mt-8 space-y-3">
          {bookings.map((b) => (
            <div key={b.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border bg-card p-5">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm font-bold">{b.booking_ref}</span>
                  <Badge variant={b.status === "completed" ? "success" : "warning"}>{b.status}</Badge>
                  <span className="text-xs capitalize text-muted-foreground">
                    {b.request_type.replace("_", " ")}
                  </span>
                </div>
                <p className="mt-1 font-semibold">
                  {b.customer_name} • {b.phone} • {b.email}
                </p>
                <p className="text-xs text-muted-foreground">
                  {b.services?.name || b.products?.name || "General"} — {b.address_area}{" "}
                  {b.preferred_date ? `(${b.preferred_date} ${b.time_slot || ""})` : ""}
                </p>
              </div>
              <select
                aria-label={`Status for ${b.booking_ref}`}
                value={b.status}
                onChange={(e) => updateBookingStatus(b.id, e.target.value as Booking["status"])}
                className="h-10 rounded-xl border bg-background px-3 text-xs font-semibold"
              >
                <option value="pending">Pending</option>
                <option value="confirmed">Confirmed</option>
                <option value="scheduled">Scheduled</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          ))}
        </div>
      )}

      {/* TICKETS MANAGER */}
      {tab === "tickets" && (
        <div className="mt-8 space-y-4">
          {tickets.map((tk) => (
            <div key={tk.id} className="rounded-2xl border bg-card p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-bold">{tk.ticket_ref}</span>
                    <Badge
                      variant={
                        tk.status === "resolved"
                          ? "success"
                          : tk.status === "in_progress"
                          ? "default"
                          : "warning"
                      }
                    >
                      {tk.status.replace("_", " ")}
                    </Badge>
                    <span className="text-xs capitalize text-muted-foreground">
                      {tk.ticket_type.replace("_", " ")}
                    </span>
                  </div>
                  <h3 className="mt-1 font-semibold">{tk.subject}</h3>
                  <p className="text-xs text-muted-foreground">
                    {tk.customer_name} ({tk.customer_email}) • {formatDateIndia(tk.created_at)}
                  </p>
                  <p className="mt-2 text-sm text-muted-foreground">{tk.details}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label={`Status for ${tk.ticket_ref}`}
                    value={tk.status}
                    onChange={(e) =>
                      updateTicket(tk.id, { status: e.target.value as Ticket["status"] })
                    }
                    className="h-9 rounded-xl border bg-background px-2.5 text-xs font-semibold"
                  >
                    <option value="received">Received</option>
                    <option value="in_progress">In progress</option>
                    <option value="resolved">Resolved</option>
                  </select>
                  <Input
                    aria-label={`Assign ${tk.ticket_ref}`}
                    placeholder="Assignee"
                    defaultValue={tk.assigned_to || ""}
                    onBlur={(e) => updateTicket(tk.id, { assignedTo: e.target.value })}
                    className="h-9 w-36 text-xs"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setActiveReplyTicketId((curr) => (curr === tk.id ? null : tk.id))
                    }
                  >
                    Reply
                  </Button>
                </div>
              </div>

              {activeReplyTicketId === tk.id && (
                <div className="flex gap-2 border-t pt-3">
                  <Input
                    placeholder="Write support reply..."
                    value={adminReplyText}
                    onChange={(e) => setAdminReplyText(e.target.value)}
                  />
                  <Button type="button" size="sm" onClick={() => sendAdminTicketReply(tk.id)}>
                    Send reply
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* FEEDBACK MODERATION */}
      {tab === "feedback" && (
        <div className="mt-8 space-y-3">
          {feedbackList.map((fb) => (
            <div key={fb.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border bg-card p-5">
              <div className="max-w-2xl">
                <div className="flex items-center gap-2">
                  <span className="font-semibold">{fb.author_name}</span>
                  <span className="text-xs text-muted-foreground">
                    ({fb.rating}/5 ★ • {fb.topic})
                  </span>
                  <Badge
                    variant={
                      fb.status === "approved"
                        ? "success"
                        : fb.status === "rejected"
                        ? "destructive"
                        : "warning"
                    }
                  >
                    {fb.status}
                  </Badge>
                </div>
                <p className="mt-1 text-sm text-muted-foreground">{fb.comments}</p>
              </div>
              <div className="flex gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => moderateFeedback(fb.id, "approved")}
                >
                  Approve
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="text-destructive"
                  onClick={() => moderateFeedback(fb.id, "rejected")}
                >
                  Reject
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* NOTIFY-ME REQUESTS */}
      {tab === "notify" && (
        <div className="mt-8 overflow-x-auto rounded-2xl border bg-card">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-muted/50 text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Customer Email</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Requested</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {initialNotifyRequests.map((n) => (
                <tr key={n.id}>
                  <td className="px-4 py-3 font-medium">{n.products?.name || n.product_id}</td>
                  <td className="px-4 py-3">{n.email}</td>
                  <td className="px-4 py-3">
                    <Badge variant={n.status === "sent" ? "success" : "warning"}>{n.status}</Badge>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">
                    {formatDateIndia(n.created_at)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
