export function getWhatsAppNumber(): string {
  const raw = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "212631604905";
  return raw.replace(/[^\d]/g, "");
}

export function buildOrderConfirmationMessage(input: {
  orderId: string;
  customerName: string;
  phone?: string;
  items: Array<{ name: string; qty: number; size?: string; price: number }>;
  totalPrice: number;
  deliveryAddress?: string;
}): string {
  const shortId = input.orderId.slice(-6).toUpperCase();
  const lines = input.items.map((item) => {
    const size = item.size ? ` (${item.size})` : "";
    return `- ${item.name}${size} x${item.qty} - ${item.price * item.qty} DH`;
  });

  return [
    `Salam, I would like to confirm my Lyzane order.`,
    ``,
    `Order: #${shortId}`,
    `Name: ${input.customerName}`,
    input.phone ? `Phone: ${input.phone}` : null,
    input.deliveryAddress ? `Address: ${input.deliveryAddress}` : null,
    ``,
    `Items:`,
    ...lines,
    ``,
    `Total: ${input.totalPrice} DH`,
  ]
    .filter((line): line is string => line !== null)
    .join("\n");
}

export function buildWhatsAppOrderUrl(input: {
  orderId: string;
  customerName: string;
  phone?: string;
  items: Array<{ name: string; qty: number; size?: string; price: number }>;
  totalPrice: number;
  deliveryAddress?: string;
}): string {
  const number = getWhatsAppNumber();
  const text = buildOrderConfirmationMessage(input);
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}
