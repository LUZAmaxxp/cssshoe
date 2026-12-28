import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connectToDatabase } from "@/lib/db";
import Order from "@/models/Order";
import { getServerT, getServerLocale } from "@/i18n/server";
import { PurchaseTracker } from "@/components/analytics/PurchaseTracker";
import { OrderConfirmation } from "@/components/shop/OrderConfirmation";
import type { OrderStatus } from "@/lib/types";

interface OrderPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getServerT();
  return { title: t("order.title") };
}

interface PublicOrder {
  _id: string;
  status: OrderStatus;
  customerName: string;
  phone: string;
  deliveryAddress: string;
  items: {
    productId?: string;
    name: string;
    price: number;
    qty: number;
    size?: string;
    image?: string;
  }[];
  totalPrice: number;
  createdAt: Date;
}

async function fetchPublicOrder(id: string): Promise<PublicOrder | null> {
  if (!/^[0-9a-fA-F]{24}$/.test(id)) return null;

  await connectToDatabase();
  const order = await Order.findById(id)
    .select("_id status customerName deliveryLocation items totalPrice createdAt")
    .lean();

  if (!order) return null;

  return {
    _id: String(order._id),
    status: order.status as OrderStatus,
    customerName: order.customerName,
    phone: order.phone || "",
    deliveryAddress: order.deliveryLocation?.address ?? "",
    items: (order.items || []).map(
      (item: {
        productId?: unknown;
        name: string;
        price: number;
        qty: number;
        size?: string;
        image?: string;
      }) => ({
        productId: item.productId ? String(item.productId) : undefined,
        name: item.name,
        price: item.price,
        qty: item.qty,
        size: item.size,
        image: item.image || undefined,
      })
    ),
    totalPrice: order.totalPrice,
    createdAt: order.createdAt,
  };
}

export default async function OrderPage({ params }: OrderPageProps) {
  const { id } = await params;
  const order = await fetchPublicOrder(id);

  if (!order) {
    notFound();
  }

  const locale = await getServerLocale();

  return (
    <>
      <PurchaseTracker
        orderId={order._id}
        value={order.totalPrice}
        contentIds={order.items.map((item) => item.productId || item.name)}
        numItems={order.items.reduce((sum, item) => sum + item.qty, 0)}
      />
      <OrderConfirmation
        locale={locale}
        order={{
          _id: order._id,
          status: order.status,
          customerName: order.customerName,
          phone: order.phone,
          deliveryAddress: order.deliveryAddress,
          items: order.items,
          totalPrice: order.totalPrice,
          createdAt: new Date(order.createdAt).toISOString(),
        }}
      />
    </>
  );
}
