export interface ColorVariant {
  name: string;
  hex: string;
  images: string[];
  sizes: string[];
}

export interface Product {
  _id: string;
  name: string;
  description: string;
  price: number;
  coverImage?: string;
  images: string[];
  sizes: string[];
  colors: ColorVariant[];
  category: string;
  likeCount: number;
  viewCount?: number;
  isArchived?: boolean;
  slug?: string;
  /** Per-size quantities. Absent = inventory not tracked (always available). */
  stock?: Record<string, number>;
  /** Optional 3D craft base. Missing/null = photos only. */
  craftBase?: unknown;
  createdAt?: string;
}

/** Lightweight product shape returned by the shop grid endpoint. */
export interface ShopProduct {
  _id: string;
  name: string;
  price: number;
  coverImage?: string;
  images: string[];
  category: string;
  sizes: string[];
  likeCount: number;
  slug?: string;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export interface ProductsResponse {
  products: ShopProduct[];
  pagination: Pagination;
}

export type OrderStatus =
  | "new"
  | "contacted"
  | "confirmed"
  | "shipped"
  | "cancelled";

export interface OrderItem {
  productId: string;
  name: string;
  price: number;
  qty: number;
  size?: string;
}

export interface Order {
  _id: string;
  customerName: string;
  email?: string;
  phone: string;
  deliveryLocation: { lat: number; lng: number; address: string };
  items: OrderItem[];
  totalPrice: number;
  status: OrderStatus;
  createdAt: string;
}

export const ORDER_STATUSES: OrderStatus[] = [
  "new",
  "contacted",
  "confirmed",
  "shipped",
  "cancelled",
];

export const statusConfig: Record<
  OrderStatus,
  { label: string; color: string; bg: string }
> = {
  new: { label: "New", color: "text-charcoal", bg: "bg-charcoal/[0.06]" },
  contacted: { label: "Contacted", color: "text-brass-ink", bg: "bg-brass/20" },
  confirmed: { label: "Confirmed", color: "text-burgundy", bg: "bg-burgundy/10" },
  shipped: { label: "Shipped", color: "text-cream", bg: "bg-charcoal" },
  cancelled: { label: "Cancelled", color: "text-danger", bg: "bg-danger/10" },
};
