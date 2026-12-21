import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import Message from "@/models/Message";
import Conversation from "@/models/Conversation";
import { sendMessageSchema } from "@/lib/validations/message";
import { ablyPublish } from "@/lib/ably-server";
import { rateLimiters, getClientIp, getRateLimitHeaders } from "@/lib/rate-limit";
import { requireAdmin, getChatCustomerId, ownsConversationVerified } from "@/lib/api-auth";
import { sendChatNotification } from "@/lib/notify";

const PAGE_SIZE = 25;

export async function GET(request: NextRequest) {
  const ip = getClientIp(request);
  const rl = await rateLimiters.api(ip);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429, headers: getRateLimitHeaders(rl, 60) });
  }
  try {
    await connectToDatabase();
    const { searchParams } = new URL(request.url);
    const conversationId = searchParams.get("conversationId");
    const before = searchParams.get("before");

    if (!conversationId) {
      return NextResponse.json(
        { error: "conversationId query parameter is required" },
        { status: 400 }
      );
    }

    // Admins can read any conversation; customers only their own
    const adminError = await requireAdmin();
    if (adminError && !await ownsConversationVerified(request, conversationId)) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    const query: Record<string, unknown> = { conversationId };
    if (before) {
      query.createdAt = { $lt: new Date(before) };
    }

    const messages = await Message.find(query)
      .sort({ createdAt: -1 })
      .limit(PAGE_SIZE)
      .lean();

    return NextResponse.json(
      messages.reverse().map((message) => ({
        id: message._id.toString(),
        conversationId: message.conversationId,
        senderId: message.senderId,
        senderName: message.senderName,
        content: message.content,
        status: message.status,
        createdAt: message.createdAt,
      }))
    );
  } catch (error) {
    console.error("Failed to fetch messages:", error);
    return NextResponse.json(
      { error: "Failed to fetch messages" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const rl = await rateLimiters.api(ip);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429, headers: getRateLimitHeaders(rl, 60) });
  }
  try {
    await connectToDatabase();
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
    }

    const parsed = sendMessageSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid message data", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { conversationId, senderId, senderName, content } = parsed.data;

    const isCustomer = senderId.startsWith("cust_");

    if (isCustomer) {
      // Customer may only post as themselves, into their own conversation
      const customerId = getChatCustomerId(request);
      if (!customerId || customerId !== senderId) {
        return NextResponse.json(
          { error: "Authentication required" },
          { status: 401 }
        );
      }
      if (!await ownsConversationVerified(request, conversationId)) {
        return NextResponse.json(
          { error: "Cannot post to this conversation" },
          { status: 403 }
        );
      }

      // Upsert conversation record for customers
      await Conversation.findOneAndUpdate(
        { conversationId },
        {
          conversationId,
          customerId: senderId,
          customerName: senderName,
          lastMessageAt: new Date(),
        },
        { upsert: true, new: true }
      );
    } else {
      // Admin senders require a real session
      const adminError = await requireAdmin();
      if (adminError) return adminError;
    }

    const message = await Message.create({
      conversationId,
      senderId,
      senderName,
      content,
      status: "delivered",
    });

    // Best-effort Ably publish (do not fail HTTP on publish error)
    void ablyPublish(`conversation:${conversationId}`, "message_received", {
      id: message._id.toString(),
      conversationId,
      senderId,
      senderName,
      content,
      createdAt: message.createdAt,
    });

    // Best-effort phone notification for admin when a customer sends a message.
    if (isCustomer) {
      void sendChatNotification({ conversationId, senderName, content }).catch((err) => {
        console.error("Failed to send chat ntfy notification:", err);
      });
    }

    return NextResponse.json(
      {
        id: message._id.toString(),
        conversationId,
        senderId,
        senderName,
        content,
        status: message.status,
        createdAt: message.createdAt,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Failed to send message:", error);
    return NextResponse.json(
      { error: "Failed to send message" },
      { status: 500 }
    );
  }
}
