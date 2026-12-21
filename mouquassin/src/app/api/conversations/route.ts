import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import Message from "@/models/Message";
import Conversation from "@/models/Conversation";
import { requireAdmin, getChatCustomerId, ownsConversationVerified } from "@/lib/api-auth";
import { rateLimiters, getClientIp, getRateLimitHeaders } from "@/lib/rate-limit";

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
    const customerId = searchParams.get("customerId");

    // If conversationId provided, return info for that conversation
    if (conversationId) {
      const adminError = await requireAdmin();
      if (adminError && !await ownsConversationVerified(request, conversationId)) {
        return NextResponse.json({ error: "Authentication required" }, { status: 401 });
      }

      const convRecord = await Conversation.findOne({ conversationId }).lean();
      const latestMessage = await Message.findOne({ conversationId })
        .sort({ createdAt: -1 })
        .lean();

      const unreadCount = await Message.countDocuments({
        conversationId,
        status: "delivered",
        senderId: { $not: /^admin:/ },
      });

      return NextResponse.json({
        conversationId,
        customerName: convRecord?.customerName || "Unknown",
        customerEmail: convRecord?.customerEmail || "",
        latestMessage: latestMessage
          ? {
              id: latestMessage._id.toString(),
              senderId: latestMessage.senderId,
              senderName: latestMessage.senderName,
              content: latestMessage.content,
              createdAt: latestMessage.createdAt,
            }
          : null,
        unreadCount,
      });
    }

    // If customerId provided, return all conversations for this customer
    if (customerId) {
      const cookieCustomerId = getChatCustomerId(request);
      const adminError = await requireAdmin();
      if (adminError && cookieCustomerId !== customerId) {
        return NextResponse.json({ error: "Authentication required" }, { status: 401 });
      }

      const convRecords = await Conversation.find({ customerId })
        .sort({ lastMessageAt: -1 })
        .lean();

      const results = await Promise.all(
        convRecords.map(async (conv) => {
          const latestMessage = await Message.findOne({
            conversationId: conv.conversationId,
          })
            .sort({ createdAt: -1 })
            .lean();

          const unreadCount = await Message.countDocuments({
            conversationId: conv.conversationId,
            status: "delivered",
            senderId: /^admin:/,
          });

          return {
            conversationId: conv.conversationId,
            customerName: conv.customerName,
            customerEmail: conv.customerEmail,
            latestMessage: latestMessage
              ? {
                  id: latestMessage._id.toString(),
                  senderId: latestMessage.senderId,
                  senderName: latestMessage.senderName,
                  content: latestMessage.content,
                  createdAt: latestMessage.createdAt,
                }
              : null,
            unreadCount,
          };
        })
      );

      return NextResponse.json(results);
    }

    // No params: list all conversations (admin only — contains customer PII)
    const adminError = await requireAdmin();
    if (adminError) return adminError;

    const convRecords = await Conversation.find().sort({ lastMessageAt: -1 }).lean();

    const results = await Promise.all(
      convRecords.map(async (conv) => {
        const latestMessage = await Message.findOne({
          conversationId: conv.conversationId,
        })
          .sort({ createdAt: -1 })
          .lean();

        const unreadCount = await Message.countDocuments({
          conversationId: conv.conversationId,
          status: "delivered",
          senderId: { $not: /^admin:/ },
        });

        return {
          conversationId: conv.conversationId,
          customerName: conv.customerName,
          customerEmail: conv.customerEmail,
          latestMessage: latestMessage
            ? {
                id: latestMessage._id.toString(),
                senderId: latestMessage.senderId,
                senderName: latestMessage.senderName,
                content: latestMessage.content,
                createdAt: latestMessage.createdAt,
              }
            : null,
          unreadCount,
        };
      })
    );

    return NextResponse.json(results);
  } catch (error) {
    console.error("Failed to fetch conversations:", error);
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: "Failed to fetch conversations", detail: process.env.NODE_ENV !== "production" ? message : undefined }, { status: 500 });
  }
}
