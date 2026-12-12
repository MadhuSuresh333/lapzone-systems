import { z } from "zod";

const phoneRegex = /^[+]?[\d\s-]{8,16}$/;

export const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Please enter your full name").max(80),
  phone: z
    .string()
    .trim()
    .regex(phoneRegex, "Please enter a valid phone number")
    .optional()
    .or(z.literal("")),
  email: z.string().trim().email("Please enter a valid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(72, "Password is too long"),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address"),
});

export const bookingSchema = z.object({
  serviceId: z.string().uuid().optional().nullable(),
  productId: z.string().uuid().optional().nullable(),
  requestType: z
    .enum(["service_booking", "quote_request", "product_enquiry"])
    .default("service_booking"),
  customerName: z.string().trim().min(2, "Please enter your name").max(100),
  phone: z.string().trim().regex(phoneRegex, "Enter a valid 10-digit mobile or landline number"),
  email: z.string().trim().email("Enter a valid email address for confirmation"),
  addressArea: z.string().trim().min(3, "Enter your locality / address in Chennai").max(220),
  preferredDate: z.string().trim().optional().or(z.literal("")),
  timeSlot: z.string().trim().optional().or(z.literal("")),
  quantity: z.coerce.number().int().min(1).max(25).default(1),
  notes: z.string().trim().max(1000).optional().or(z.literal("")),
  website: z.string().max(0, "Spam detected").optional().or(z.literal("")),
});

export const ticketSchema = z.object({
  customerName: z.string().trim().min(2, "Please enter your name").max(100),
  customerEmail: z.string().trim().email("Enter a valid email address"),
  customerPhone: z
    .string()
    .trim()
    .regex(phoneRegex, "Enter a valid phone number")
    .optional()
    .or(z.literal("")),
  ticketType: z.enum(["query", "complaint", "order_issue", "return_refund", "service_issue"]),
  relatedRef: z.string().trim().max(40).optional().or(z.literal("")),
  subject: z.string().trim().min(4, "Subject must be at least 4 characters").max(140),
  details: z.string().trim().min(10, "Please share at least 10 characters of detail").max(3000),
  attachmentUrl: z.string().trim().url().optional().or(z.literal("")),
  website: z.string().max(0, "Spam detected").optional().or(z.literal("")),
});

export const ticketReplySchema = z.object({
  ticketRef: z.string().trim().min(3),
  customerEmail: z.string().trim().email().optional().or(z.literal("")),
  message: z.string().trim().min(2, "Please write a message").max(2000),
});

export const ticketLookupSchema = z.object({
  ticketRef: z.string().trim().min(3, "Enter your ticket reference (e.g. HC-10001)"),
  email: z.string().trim().email("Enter the email used on the ticket"),
});

export const feedbackSchema = z.object({
  authorName: z.string().trim().min(2, "Please enter your name").max(80),
  authorCity: z.string().trim().max(80).optional().or(z.literal("")),
  rating: z.coerce.number().int().min(1).max(5),
  topic: z.enum(["general", "product", "service"]),
  productId: z.string().uuid().optional().nullable(),
  serviceId: z.string().uuid().optional().nullable(),
  comments: z.string().trim().min(10, "Please write at least 10 characters").max(1500),
  email: z.string().trim().email("Enter a valid email").optional().or(z.literal("")),
  photoUrl: z.string().trim().url().optional().or(z.literal("")),
  website: z.string().max(0, "Spam detected").optional().or(z.literal("")),
});

export const reviewSchema = z.object({
  productId: z.string().uuid(),
  authorName: z.string().trim().min(2, "Name is required").max(80),
  rating: z.coerce.number().int().min(1).max(5),
  title: z.string().trim().max(100).optional().or(z.literal("")),
  comment: z.string().trim().min(8, "Please write a helpful review").max(1200),
});

export const notifySchema = z.object({
  productId: z.string().uuid(),
  email: z.string().trim().email("Enter a valid email address"),
  website: z.string().max(0, "Spam detected").optional().or(z.literal("")),
});

export const profileSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required").max(100),
  phone: z
    .string()
    .trim()
    .regex(phoneRegex, "Enter a valid phone number")
    .optional()
    .or(z.literal("")),
  cityArea: z.string().trim().max(140).optional().or(z.literal("")),
  notifyEmail: z.boolean(),
  notifyBackInStock: z.boolean(),
  notifyServiceUpdates: z.boolean(),
  preferredLang: z.enum(["en", "ta"]),
});

export const productAdminSchema = z.object({
  id: z.string().uuid().optional(),
  categoryId: z.string().uuid().nullable().optional(),
  sku: z.string().trim().min(2).max(40),
  name: z.string().trim().min(2).max(160),
  nameTa: z.string().trim().max(160).optional().or(z.literal("")),
  slug: z.string().trim().min(2).max(160),
  shortDescription: z.string().trim().min(5).max(300),
  description: z.string().trim().min(10).max(5000),
  priceInr: z.coerce.number().int().min(0),
  compareAtInr: z.coerce.number().int().min(0).nullable().optional(),
  stock: z.coerce.number().int().min(0),
  lowStockThreshold: z.coerce.number().int().min(0).default(5),
  shipEstimate: z.string().trim().min(2).max(160),
  warranty: z.string().trim().max(120).optional().or(z.literal("")),
  featured: z.boolean().default(false),
  isActive: z.boolean().default(true),
  specsJson: z.string().optional().default("{}"),
  imageUrl: z.string().trim().url().optional().or(z.literal("")),
});

export const serviceAdminSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(2).max(160),
  nameTa: z.string().trim().max(160).optional().or(z.literal("")),
  slug: z.string().trim().min(2).max(160),
  summary: z.string().trim().min(5).max(320),
  description: z.string().trim().min(10).max(5000),
  startingPriceInr: z.coerce.number().int().min(0),
  durationLabel: z.string().trim().min(2).max(80),
  serviceArea: z.string().trim().min(2).max(200),
  imageUrl: z.string().trim().url().optional().or(z.literal("")),
  includedItemsText: z.string().optional().default(""),
  featured: z.boolean().default(false),
  isActive: z.boolean().default(true),
});
