"use client";

import React, { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Search,
  Phone,
  CheckCircle2,
  Send,
  Upload,
  Ticket as TicketIcon,
  ChevronDown,
} from "lucide-react";
import { ticketSchema } from "@/lib/validators";
import type { FaqItem, Ticket, TicketMessage } from "@/lib/types";
import { SITE_CONFIG } from "@/lib/site-config";
import { formatDateIndia } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input, Label, Textarea } from "@/components/ui/input";
import { useApp } from "./providers";

type TicketFormValues = z.infer<typeof ticketSchema>;

const STATUS_BADGE: Record<Ticket["status"], { label: string; variant: "warning" | "default" | "success" }> = {
  received: { label: "Received", variant: "warning" },
  in_progress: { label: "In progress", variant: "default" },
  resolved: { label: "Resolved", variant: "success" },
};

export function SupportClient({
  faqs,
  defaultName = "",
  defaultEmail = "",
  defaultPhone = "",
  initialRef = "",
}: {
  faqs: FaqItem[];
  defaultName?: string;
  defaultEmail?: string;
  defaultPhone?: string;
  initialRef?: string;
}) {
  const { lang, t, toast } = useApp();
  const [faqQuery, setFaqQuery] = useState("");
  const [openFaqId, setOpenFaqId] = useState<string | null>(faqs[0]?.id ?? null);
  const [createdTicket, setCreatedTicket] = useState<Ticket | null>(null);
  const [uploading, setUploading] = useState(false);

  // Lookup state
  const [lookupRef, setLookupRef] = useState(initialRef);
  const [lookupEmail, setLookupEmail] = useState(defaultEmail);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [trackedTicket, setTrackedTicket] = useState<Ticket | null>(null);
  const [trackedMessages, setTrackedMessages] = useState<TicketMessage[]>([]);
  const [replyText, setReplyText] = useState("");
  const [replySending, setReplySending] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<TicketFormValues>({
    resolver: zodResolver(ticketSchema),
    defaultValues: {
      customerName: defaultName,
      customerEmail: defaultEmail,
      customerPhone: defaultPhone,
      ticketType: "query",
      relatedRef: "",
      subject: "",
      details: "",
      attachmentUrl: "",
      website: "",
    },
  });

  const attachmentUrl = watch("attachmentUrl");

  const filteredFaqs = useMemo(() => {
    const q = faqQuery.trim().toLowerCase();
    if (!q) return faqs;
    return faqs.filter(
      (f) =>
        f.question.toLowerCase().includes(q) ||
        f.answer.toLowerCase().includes(q) ||
        f.category.toLowerCase().includes(q)
    );
  }, [faqs, faqQuery]);

  const handleAttachmentUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("bucket", "ticket-attachments");
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: "Attachment failed", description: json.error, variant: "error" });
      } else {
        setValue("attachmentUrl", json.url);
        toast({ title: "Attachment uploaded", variant: "success" });
      }
    } catch {
      toast({ title: "Upload error", variant: "error" });
    } finally {
      setUploading(false);
    }
  };

  const onSubmitTicket = async (values: TicketFormValues) => {
    try {
      const res = await fetch("/api/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: "Could not submit ticket", description: json.error, variant: "error" });
        return;
      }
      setCreatedTicket(json.ticket);
      setLookupRef(json.ticket.ticket_ref);
      setLookupEmail(values.customerEmail);
      toast({
        title: `Ticket ${json.ticket.ticket_ref} created`,
        description: "Save this reference to track updates.",
        variant: "success",
      });
    } catch {
      toast({ title: "Network error", variant: "error" });
    }
  };

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLookupLoading(true);
    try {
      const params = new URLSearchParams({ ref: lookupRef.trim() });
      if (lookupEmail.trim()) params.set("email", lookupEmail.trim());
      const res = await fetch(`/api/tickets?${params.toString()}`);
      const json = await res.json();
      if (!res.ok) {
        setTrackedTicket(null);
        setTrackedMessages([]);
        toast({ title: "Ticket not found", description: json.error, variant: "error" });
      } else {
        setTrackedTicket(json.ticket);
        setTrackedMessages(json.messages ?? []);
      }
    } catch {
      toast({ title: "Lookup failed", variant: "error" });
    } finally {
      setLookupLoading(false);
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trackedTicket || !replyText.trim()) return;
    setReplySending(true);
    try {
      const res = await fetch("/api/tickets/reply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ticketRef: trackedTicket.ticket_ref,
          customerEmail: lookupEmail || trackedTicket.customer_email,
          message: replyText.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: "Reply failed", description: json.error, variant: "error" });
      } else {
        setTrackedMessages((prev) => [...prev, json.message]);
        setReplyText("");
        toast({ title: "Reply sent", variant: "success" });
      }
    } catch {
      toast({ title: "Network error", variant: "error" });
    } finally {
      setReplySending(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="flex flex-col justify-between gap-4 border-b pb-6 md:flex-row md:items-end">
        <div className="max-w-2xl">
          <h1 className="font-display text-3xl font-bold sm:text-4xl">{t.support.title}</h1>
          <p className="mt-2 text-sm text-muted-foreground sm:text-base">{t.support.subtitle}</p>
        </div>
        <Button asChild size="lg" variant="outline">
          <a href={SITE_CONFIG.phoneHref}>
            <Phone className="h-4 w-4 text-primary" aria-hidden="true" />
            {t.support.callSupport}: {SITE_CONFIG.phoneDisplay}
          </a>
        </Button>
      </div>

      {/* Searchable FAQ Section (Deflect common questions) */}
      <section className="mt-8 rounded-3xl border bg-card p-6 shadow-soft">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-xl font-bold">{t.support.faqTitle}</h2>
            <p className="text-xs text-muted-foreground">
              Quick answers on Chennai delivery, warranty, cancellations &amp; servicing.
            </p>
          </div>
          <div className="relative w-full sm:w-72">
            <label htmlFor="faq-search" className="sr-only">
              Search FAQs
            </label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id="faq-search"
              type="search"
              placeholder="Search FAQs..."
              value={faqQuery}
              onChange={(e) => setFaqQuery(e.target.value)}
              className="pl-9"
            />
          </div>
        </div>

        <div className="mt-5 divide-y">
          {filteredFaqs.length === 0 ? (
            <p className="py-4 text-sm text-muted-foreground">
              No FAQs matched “{faqQuery}”. Raise a ticket below and we will help right away.
            </p>
          ) : (
            filteredFaqs.map((faq) => {
              const isOpen = openFaqId === faq.id;
              const qText = lang === "ta" && faq.question_ta ? faq.question_ta : faq.question;
              const aText = lang === "ta" && faq.answer_ta ? faq.answer_ta : faq.answer;
              return (
                <div key={faq.id} className="py-3">
                  <button
                    type="button"
                    onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-3 py-1 text-left font-medium hover:text-primary"
                  >
                    <span className="text-sm sm:text-base">{qText}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 transition-transform ${isOpen ? "rotate-180" : ""}`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{aText}</p>
                  )}
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* Main Grid: Submit Ticket + Track Ticket */}
      <div className="mt-10 grid gap-8 lg:grid-cols-12">
        {/* Submit Ticket Form */}
        <section className="lg:col-span-7">
          <div className="rounded-3xl border bg-card p-6 shadow-soft sm:p-8">
            <h2 className="font-display text-2xl font-bold">{t.support.formTitle}</h2>

            {createdTicket ? (
              <div role="status" aria-live="polite" className="mt-5 space-y-4 rounded-2xl border border-success/30 bg-success/10 p-5">
                <div className="flex items-center gap-2 text-success">
                  <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                  <h3 className="font-display text-lg font-bold">
                    Ticket Logged — <span className="font-mono">{createdTicket.ticket_ref}</span>
                  </h3>
                </div>
                <p className="text-sm">
                  We have recorded your ticket under reference <strong>{createdTicket.ticket_ref}</strong> and sent a confirmation to{" "}
                  <strong>{createdTicket.customer_email}</strong>. You can track status or add replies on the right.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setCreatedTicket(null);
                    reset();
                  }}
                >
                  Raise another ticket
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit(onSubmitTicket)} noValidate className="mt-5 space-y-4">
                <div className="hidden" aria-hidden="true">
                  <label htmlFor="ticket-website">Website</label>
                  <input id="ticket-website" tabIndex={-1} autoComplete="off" {...register("website")} />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="t-name">Your name *</Label>
                    <Input id="t-name" placeholder="e.g. Balaji V." {...register("customerName")} />
                    {errors.customerName && (
                      <p role="alert" className="text-xs text-destructive">
                        {errors.customerName.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="t-email">Email address *</Label>
                    <Input id="t-email" type="email" placeholder="you@example.com" {...register("customerEmail")} />
                    {errors.customerEmail && (
                      <p role="alert" className="text-xs text-destructive">
                        {errors.customerEmail.message}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="t-type">Ticket type *</Label>
                    <select
                      id="t-type"
                      {...register("ticketType")}
                      className="flex h-11 w-full rounded-xl border border-input bg-background px-3 text-sm"
                    >
                      <option value="query">General Query</option>
                      <option value="complaint">Complaint</option>
                      <option value="order_issue">Order Issue</option>
                      <option value="return_refund">Return or Refund</option>
                      <option value="service_issue">Service Issue</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="t-ref">Related Booking / Order Ref (optional)</Label>
                    <Input id="t-ref" placeholder="e.g. BK-20001" {...register("relatedRef")} />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="t-phone">Phone (optional)</Label>
                    <Input id="t-phone" type="tel" placeholder="+91 98400 12345" {...register("customerPhone")} />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="t-attach">Optional attachment (photo/PDF)</Label>
                    <label className="flex h-11 cursor-pointer items-center gap-2 rounded-xl border border-input bg-background px-3 text-xs font-semibold hover:bg-muted">
                      <Upload className="h-4 w-4" aria-hidden="true" />
                      <span>
                        {uploading ? "Uploading..." : attachmentUrl ? "File attached" : "Choose file"}
                      </span>
                      <input
                        id="t-attach"
                        type="file"
                        accept="image/*,application/pdf"
                        className="sr-only"
                        onChange={handleAttachmentUpload}
                      />
                    </label>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="t-subject">Subject *</Label>
                  <Input
                    id="t-subject"
                    placeholder="Brief summary of your query or issue"
                    {...register("subject")}
                  />
                  {errors.subject && (
                    <p role="alert" className="text-xs text-destructive">
                      {errors.subject.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="t-details">Details *</Label>
                  <Textarea
                    id="t-details"
                    placeholder="Describe the issue, product/service name, and how we can resolve it."
                    {...register("details")}
                  />
                  {errors.details && (
                    <p role="alert" className="text-xs text-destructive">
                      {errors.details.message}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap gap-3 pt-1">
                  <Button type="submit" size="lg" disabled={isSubmitting || uploading}>
                    {isSubmitting ? "Submitting..." : t.support.submitCta}
                  </Button>
                  <Button asChild variant="outline" size="lg">
                    <a href={SITE_CONFIG.phoneHref}>
                      <Phone className="h-4 w-4" aria-hidden="true" />
                      {t.support.callSupport}
                    </a>
                  </Button>
                </div>
              </form>
            )}
          </div>
        </section>

        {/* Track Ticket & Thread */}
        <section className="lg:col-span-5">
          <div className="rounded-3xl border bg-card p-6 shadow-soft">
            <div className="flex items-center gap-2">
              <TicketIcon className="h-5 w-5 text-primary" aria-hidden="true" />
              <h2 className="font-display text-2xl font-bold">{t.support.trackTitle}</h2>
            </div>

            <form onSubmit={handleLookup} className="mt-4 space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="track-ref">Ticket reference *</Label>
                <Input
                  id="track-ref"
                  required
                  placeholder="HC-10001"
                  value={lookupRef}
                  onChange={(e) => setLookupRef(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="track-email">Email used on ticket</Label>
                <Input
                  id="track-email"
                  type="email"
                  placeholder="you@example.com"
                  value={lookupEmail}
                  onChange={(e) => setLookupEmail(e.target.value)}
                />
              </div>
              <Button type="submit" className="w-full" disabled={lookupLoading}>
                {lookupLoading ? "Checking..." : "Check ticket status"}
              </Button>
            </form>

            {trackedTicket && (
              <div className="mt-6 space-y-4 border-t pt-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-sm font-bold">{trackedTicket.ticket_ref}</span>
                  <Badge variant={STATUS_BADGE[trackedTicket.status].variant}>
                    {STATUS_BADGE[trackedTicket.status].label}
                  </Badge>
                </div>
                <div>
                  <h3 className="font-semibold">{trackedTicket.subject}</h3>
                  <p className="text-xs text-muted-foreground">
                    Opened {formatDateIndia(trackedTicket.created_at)}
                    {trackedTicket.assigned_to ? ` • Assigned to ${trackedTicket.assigned_to}` : ""}
                  </p>
                </div>

                {/* Thread */}
                <div className="max-h-72 space-y-2.5 overflow-y-auto rounded-2xl bg-muted/50 p-3">
                  {trackedMessages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`rounded-xl p-3 text-xs ${
                        msg.sender_role === "admin"
                          ? "border border-primary/20 bg-card"
                          : "bg-secondary"
                      }`}
                    >
                      <div className="flex items-center justify-between font-semibold">
                        <span>
                          {msg.sender_name} {msg.sender_role === "admin" ? "(Support)" : ""}
                        </span>
                        <span className="text-[10px] font-normal text-muted-foreground">
                          {formatDateIndia(msg.created_at)}
                        </span>
                      </div>
                      <p className="mt-1 whitespace-pre-line text-foreground">{msg.message}</p>
                    </div>
                  ))}
                </div>

                <form onSubmit={handleSendReply} className="flex gap-2">
                  <label htmlFor="ticket-reply" className="sr-only">
                    Reply to ticket
                  </label>
                  <Input
                    id="ticket-reply"
                    placeholder="Add a follow-up message..."
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                  />
                  <Button type="submit" size="icon" disabled={replySending} aria-label="Send reply">
                    <Send className="h-4 w-4" />
                  </Button>
                </form>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
