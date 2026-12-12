"use client";

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, CalendarCheck } from "lucide-react";
import { bookingSchema } from "@/lib/validators";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { useApp } from "./providers";

type BookingFormValues = z.infer<typeof bookingSchema>;

const TIME_SLOTS = [
  "9:30 AM – 11:30 AM",
  "11:30 AM – 1:30 PM",
  "2:30 PM – 4:30 PM",
  "4:30 PM – 6:30 PM",
];

export function BookingForm({
  serviceId,
  productId,
  requestType = "service_booking",
  itemName,
  defaultName = "",
  defaultEmail = "",
  defaultPhone = "",
  showQuantity = false,
  submitLabel = "Book this service",
}: {
  serviceId?: string | null;
  productId?: string | null;
  requestType?: "service_booking" | "quote_request" | "product_enquiry";
  itemName: string;
  defaultName?: string;
  defaultEmail?: string;
  defaultPhone?: string;
  showQuantity?: boolean;
  submitLabel?: string;
}) {
  const { toast } = useApp();
  const [confirmation, setConfirmation] = useState<{
    bookingRef: string;
    email: string;
  } | null>(null);
  const [serverError, setServerError] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<BookingFormValues>({
    resolver: zodResolver(bookingSchema),
    defaultValues: {
      serviceId: serviceId ?? null,
      productId: productId ?? null,
      requestType,
      customerName: defaultName,
      email: defaultEmail,
      phone: defaultPhone,
      addressArea: "",
      preferredDate: "",
      timeSlot: TIME_SLOTS[0],
      quantity: 1,
      notes: "",
      website: "",
    },
  });

  const onSubmit = async (values: BookingFormValues) => {
    setServerError("");
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const json = await res.json();
      if (!res.ok) {
        setServerError(json.error || "Could not submit your request. Please check your entries.");
        toast({
          title: "Submission failed",
          description: json.error || "Please review the highlighted fields.",
          variant: "error",
        });
        return;
      }

      setConfirmation({
        bookingRef: json.booking.booking_ref,
        email: values.email,
      });
      toast({
        title: `Request confirmed (${json.booking.booking_ref})`,
        description: "Our Chennai team will reach out shortly.",
        variant: "success",
      });
    } catch {
      setServerError("Connection error. Please try again.");
    }
  };

  if (confirmation) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="rounded-2xl border border-success/30 bg-success/10 p-6 space-y-3"
      >
        <div className="flex items-center gap-2 text-success">
          <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
          <h3 className="font-display text-lg font-bold">
            Request Confirmed — <span className="font-mono">{confirmation.bookingRef}</span>
          </h3>
        </div>
        <p className="text-sm text-foreground">
          Thank you! We logged your request for <strong>{itemName}</strong> and sent a confirmation to{" "}
          <strong>{confirmation.email}</strong> (when email delivery is active). Our Lapzone service desk will call to confirm your slot.
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => {
            setConfirmation(null);
            reset();
          }}
        >
          Submit another request
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      <div className="hidden" aria-hidden="true">
        <label htmlFor="booking-website">Leave empty</label>
        <input id="booking-website" tabIndex={-1} autoComplete="off" {...register("website")} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="booking-name">Full name *</Label>
          <Input id="booking-name" placeholder="e.g. Karthik Sundaram" {...register("customerName")} />
          {errors.customerName && (
            <p role="alert" className="text-xs font-medium text-destructive">
              {errors.customerName.message}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="booking-phone">Phone / WhatsApp *</Label>
          <Input id="booking-phone" type="tel" placeholder="+91 98400 12345" {...register("phone")} />
          {errors.phone && (
            <p role="alert" className="text-xs font-medium text-destructive">
              {errors.phone.message}
            </p>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="booking-email">Email address *</Label>
          <Input id="booking-email" type="email" placeholder="you@example.com" {...register("email")} />
          {errors.email && (
            <p role="alert" className="text-xs font-medium text-destructive">
              {errors.email.message}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="booking-area">Chennai locality / Address *</Label>
          <Input
            id="booking-area"
            placeholder="e.g. Besant Nagar, 4th Main Road"
            {...register("addressArea")}
          />
          {errors.addressArea && (
            <p role="alert" className="text-xs font-medium text-destructive">
              {errors.addressArea.message}
            </p>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="booking-date">Preferred date</Label>
          <Input
            id="booking-date"
            type="date"
            min={new Date().toISOString().slice(0, 10)}
            {...register("preferredDate")}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="booking-slot">Preferred time slot</Label>
          <select
            id="booking-slot"
            {...register("timeSlot")}
            className="flex h-11 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {TIME_SLOTS.map((slot) => (
              <option key={slot} value={slot}>
                {slot}
              </option>
            ))}
          </select>
        </div>
      </div>

      {showQuantity && (
        <div className="space-y-1.5 max-w-[160px]">
          <Label htmlFor="booking-qty">Quantity</Label>
          <Input id="booking-qty" type="number" min={1} max={25} {...register("quantity")} />
        </div>
      )}

      <div className="space-y-1.5">
        <Label htmlFor="booking-notes">Notes (building access, model details, etc.)</Label>
        <Textarea
          id="booking-notes"
          placeholder="Tell us any helpful landmark, appliance brand, or preferred timing."
          {...register("notes")}
        />
      </div>

      {serverError && (
        <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-xs font-medium text-destructive">
          {serverError}
        </p>
      )}

      <Button type="submit" size="lg" disabled={isSubmitting} className="w-full sm:w-auto">
        <CalendarCheck className="h-4 w-4" aria-hidden="true" />
        {isSubmitting ? "Submitting..." : submitLabel}
      </Button>
    </form>
  );
}
