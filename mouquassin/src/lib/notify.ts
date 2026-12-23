interface OrderItem {
  name: string;
  price: number;
  qty: number;
  size?: string;
}

const NTFY_URLS = ["https://ntfy.sh", "https://ntfy.liamcycle.com"];

function sanitize(value: string) {
  return value.replace(/[\r\n]+/g, " ").trim();
}

async function postNtfy(input: {
  title: string;
  message: string;
  tags?: string;
  priority?: string;
  click?: string;
  topic?: string;
}) {
  const topic = (input.topic || process.env.NTFY_TOPIC || "").trim();
  if (!topic) {
    // Never fall back to a guessable public topic � that would leak PII.
    console.error("NTFY_TOPIC is not set; skipping push notification");
    return;
  }

  const configured = process.env.NTFY_URL?.trim();
  const bases = configured ? [configured.replace(/\/+$/, "")] : NTFY_URLS;

  for (const baseUrl of bases) {
    try {
      const clean = (v: string) => v.replace(/[\r\n]+/g, " ").trim();
      const headers: Record<string, string> = {
        Title: clean(input.title),
        Priority: clean(input.priority ?? "high"),
        Tags: clean(input.tags ?? ""),
      };
      if (input.click) headers["Click"] = clean(input.click);
      const token = process.env.NTFY_TOKEN?.trim();
      if (token) headers["Authorization"] = `Bearer ${token}`;

      const response = await fetch(`${baseUrl}/${encodeURIComponent(topic)}`, {
        method: "POST",
        headers,
        body: input.message,
      });

      if (response.ok) {
        console.log(`ntfy notification sent via ${baseUrl}`);
        return;
      }

      console.error(`ntfy failed via ${baseUrl}:`, response.status);
    } catch (error) {
      console.error(`ntfy error via ${baseUrl}:`, error);
    }
  }

  console.error("All ntfy notification attempts failed");
}

export async function sendNtfyMessage(input: { title: string; message: string; tags?: string; priority?: string; click?: string; topic?: string; }) {
  await postNtfy(input);
}

export async function sendOrderNotification(order: {
  _id: string;
  customerName: string;
  phone: string;
  items: OrderItem[];
  totalPrice: number;
  deliveryLocation?: { address?: string };
}) {
  const customerName = sanitize(order.customerName);
  const phone = sanitize(order.phone);

  const itemLines = order.items
    .map(
      (item) =>
        `- ${sanitize(item.name)}${item.size ? ` (${sanitize(item.size)})` : ""} x${item.qty} � $${item.price * item.qty}`
    )
    .join("\n");

  const address = sanitize(order.deliveryLocation?.address || "Not provided");

  const message =
    `New Order � Lyzane\n` +
    `\n` +
    `Customer: ${customerName}\n` +
    `Phone: ${phone}\n` +
    `Address: ${address}\n` +
    `\n` +
    `${itemLines}\n` +
    `\n` +
    `Total: $${order.totalPrice}\n` +
    `ID: ${order._id}`;

  await postNtfy({
    title: `Lyzane order - ${order.totalPrice}`,
    priority: "high",
    tags: "shopping_cart",
    topic: process.env.NTFY_ORDER_TOPIC?.trim() || process.env.NTFY_TOPIC,
    message,
  });
}

export async function sendChatNotification(input: {
  conversationId: string;
  senderName: string;
  content: string;
}) {
  const senderName = sanitize(input.senderName || "Customer");
  const content = input.content.trim().slice(0, 1000);
  const adminChatUrl = process.env.NEXTAUTH_URL
    ? `${process.env.NEXTAUTH_URL.replace(/\/+$/, "")}/admin/chat?conversation=${encodeURIComponent(input.conversationId)}`
    : undefined;

  await postNtfy({
    title: `Lyzane message - ${senderName}`,
    priority: "high",
    tags: "speech_balloon",
    click: adminChatUrl,
    topic: process.env.NTFY_CHAT_TOPIC?.trim() || process.env.NTFY_TOPIC,
    message: content || "(empty message)",
  });
}
