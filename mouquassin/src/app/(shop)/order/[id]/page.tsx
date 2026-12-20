import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle } from "lucide-react";
import { connectToDatabase } from "@/lib/db";
import Order from "@/models/Order";
import { statusConfig, type OrderStatus } from "@/lib/types";
import { getServerT, getServerLocale } from "@/i18n/server";
import { PurchaseTracker } from "@/components/analytics/PurchaseTracker";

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
  deliveryAddress: string;
  items: { productId?: string; name: string; price: number; qty: number; size?: string }[];
  totalPrice: number;
  createdAt: Date;
}

/** Guest order lookup: only non-contact fields (no email/phone) are exposed. */
async function fetchPublicOrder(id: string): Promise<PublicOrder | null> {
  if (!/^[0-9a-fA-F]{24}$/.test(id)) return null;

  await connectToDatabase();
  const order = await Order.findById(id)
    .select("_id status customerName deliveryLocation.address items totalPrice createdAt")
    .lean();
  if (!order) return null;

  const o = order as unknown as {
    _id: { toString(): string };
    status: OrderStatus;
    customerName: string;
    deliveryLocation?: { address?: string };
    items: { productId?: string; name: string; price: number; qty: number; size?: string }[];
    totalPrice: number;
    createdAt: Date;
  };

  return {
    _id: o._id.toString(),
    status: o.status,
    customerName: o.customerName,
    deliveryAddress: o.deliveryLocation?.address ?? "",
    items: o.items,
    totalPrice: o.totalPrice,
    createdAt: o.createdAt,
  };
}

export default async function OrderPage({ params }: OrderPageProps) {
  const { id } = await params;
  const order = await fetchPublicOrder(id);
  if (!order) notFound();

  const t = await getServerT();
  const locale = await getServerLocale();
  const cfg = statusConfig[order.status];
  const shortId = order._id.slice(-8).toUpperCase();
  const placedOn = new Date(order.createdAt).toLocaleDateString(locale, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const whatsappNumber = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "212631604905";

  return (
    <main className="container mx-auto px-4 py-6 pt-20 md:py-8 md:pt-24 max-w-2xl min-h-[70vh]">
      <PurchaseTracker
        orderId={order._id}
        value={order.totalPrice}
        contentIds={order.items
          .map((item) => item.productId)
          .filter((id): id is string => Boolean(id))}
        numItems={order.items.reduce((sum, item) => sum + item.qty, 0)}
      />
      <div className="text-center mb-8">
        <CheckCircle className="w-12 h-12 md:w-16 md:h-16 text-green-600 mx-auto mb-4" />
        <h1 className="text-2xl md:text-3xl font-heading text-charcoal mb-3">
          {t("order.thankYou")}
        </h1>
        <p className="text-muted-foreground max-w-md mx-auto">
          {t("order.thankYouMessage")}
        </p>
      </div>

      <div className="border border-border rounded-lg overflow-hidden mb-8">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 bg-muted/40 border-b border-border">
          <div>
            <p className="text-xs uppercase tracking-wider text-muted-foreground">
              {t("order.orderNo")}
            </p>
            <p className="text-sm font-medium">{shortId}</p>
          </div>
          <span className={`text-xs px-3 py-1 rounded-full ${cfg.bg} ${cfg.color}`}>
            {t(`order.status.${order.status}`)}
          </span>
        </div>

        <div className="px-5 py-4 space-y-3 text-sm">
          {order.items.map((item, i) => (
            <div key={i} className="flex justify-between gap-4">
              <span>
                {item.name}
                {item.size ? ` (${item.size})` : ""} × {item.qty}
              </span>
              <span className="text-muted-foreground">{item.price * item.qty} DH</span>
            </div>
          ))}
          <div className="flex justify-between border-t pt-3 font-medium">
            <span>{t("checkout.total")}</span>
            <span>{order.totalPrice} DH</span>
          </div>
        </div>

        <div className="px-5 py-4 border-t border-border text-sm text-muted-foreground space-y-1">
          <p>
            {t("order.placedOn")}: {placedOn}
          </p>
          <p>
            {t("order.deliveryTo")}: {order.customerName}
            {order.deliveryAddress ? ` — ${order.deliveryAddress}` : ""}
          </p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 justify-center">
        <a
          href={`https://wa.me/${whatsappNumber}`}
          target="_blank"
          rel="noopener noreferrer"
          className="bg-green-600 text-white px-8 py-3 text-sm tracking-widest uppercase hover:bg-green-700 transition-colors text-center"
        >
          {t("checkout.contactWhatsApp")}
        </a>
        <Link
          href="/shop"
          className="bg-charcoal text-cream px-8 py-3 text-sm tracking-widest uppercase hover:bg-brass hover:text-charcoal transition-colors text-center"
        >
          {t("checkout.continueShopping")}
        </Link>
      </div>
    </main>
  );
}
