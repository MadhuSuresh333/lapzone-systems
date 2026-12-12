export type UserRole = "customer" | "admin";

export interface Profile {
  id: string;
  full_name: string | null;
  phone: string | null;
  city_area: string | null;
  role: UserRole;
  notify_email: boolean;
  notify_back_in_stock: boolean;
  notify_service_updates: boolean;
  preferred_lang: "en" | "ta";
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  name: string;
  name_ta: string | null;
  slug: string;
  description: string | null;
  sort_order: number;
}

export interface ProductImage {
  id: string;
  product_id: string;
  url: string;
  alt_text: string;
  sort_order: number;
  is_primary: boolean;
}

export interface Product {
  id: string;
  category_id: string | null;
  sku: string;
  name: string;
  name_ta: string | null;
  slug: string;
  short_description: string;
  description: string;
  price_inr: number;
  compare_at_inr: number | null;
  stock: number;
  low_stock_threshold: number;
  ship_estimate: string;
  specs: Record<string, string>;
  warranty: string | null;
  featured: boolean;
  is_active: boolean;
  view_count: number;
  created_at: string;
  updated_at: string;
  categories?: Category | null;
  product_images?: ProductImage[];
}

export interface ServiceFaqItem {
  q: string;
  a: string;
}

export interface ServiceItem {
  id: string;
  name: string;
  name_ta: string | null;
  slug: string;
  summary: string;
  description: string;
  starting_price_inr: number;
  duration_label: string;
  service_area: string;
  image_url: string | null;
  included_items: string[];
  service_faqs: ServiceFaqItem[];
  featured: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Review {
  id: string;
  product_id: string;
  user_id: string | null;
  author_name: string;
  rating: number;
  title: string | null;
  comment: string;
  is_verified_purchase: boolean;
  is_approved: boolean;
  created_at: string;
}

export interface Booking {
  id: string;
  booking_ref: string;
  service_id: string | null;
  product_id: string | null;
  user_id: string | null;
  request_type: "service_booking" | "quote_request" | "product_enquiry";
  customer_name: string;
  phone: string;
  email: string;
  address_area: string;
  preferred_date: string | null;
  time_slot: string | null;
  quantity: number;
  notes: string | null;
  status: "pending" | "confirmed" | "scheduled" | "completed" | "cancelled";
  admin_notes: string | null;
  created_at: string;
  services?: { name: string; slug: string } | null;
  products?: { name: string; slug: string } | null;
}

export interface Ticket {
  id: string;
  ticket_ref: string;
  user_id: string | null;
  customer_name: string;
  customer_email: string;
  customer_phone: string | null;
  ticket_type: "query" | "complaint" | "order_issue" | "return_refund" | "service_issue";
  related_ref: string | null;
  subject: string;
  details: string;
  attachment_url: string | null;
  status: "received" | "in_progress" | "resolved";
  assigned_to: string | null;
  created_at: string;
  updated_at: string;
}

export interface TicketMessage {
  id: string;
  ticket_id: string;
  sender_id: string | null;
  sender_role: "customer" | "admin";
  sender_name: string;
  message: string;
  created_at: string;
}

export interface FeedbackItem {
  id: string;
  user_id?: string | null;
  author_name: string;
  author_city: string | null;
  rating: number;
  topic: "general" | "product" | "service";
  product_id: string | null;
  service_id: string | null;
  comments: string;
  photo_url: string | null;
  status?: "pending" | "approved" | "rejected";
  created_at: string;
}

export interface FaqItem {
  id: string;
  category: string;
  question: string;
  question_ta: string | null;
  answer: string;
  answer_ta: string | null;
  sort_order: number;
  is_active: boolean;
}

export interface NotifyRequest {
  id: string;
  product_id: string;
  email: string;
  status: "pending" | "sent" | "cancelled";
  notified_at: string | null;
  created_at: string;
  products?: { name: string; slug: string; stock: number } | null;
}
