import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import Message from "@/models/Message";
import { ablyPublish } from "@/lib/ably-server";
import { requireAdmin, ownsConversationVerified } from "@/lib/api-auth";
import { rateLimiters, getClientIp, getRateLimitHeaders } from "@/lib/rate-limit";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const ip = getClientIp(request);
  const rl = await rateLimiters.api(ip);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429, headers: getRateLimitHeaders(rl, 60) });
  }
  try {
    await connectToDatabase();
    const { id } = await params;
    if (!/^[0-9a-fA-F]{24}$/.test(id)) {
      return NextResponse.json({ error: "Message not found" }, { status: 404 });
    }

    const existing = await Message.findById(id).lean();
    if (!existing) {
      return NextResponse.json({ error: "Message not found" }, { status: 404 });
    }

    // Admins can mark any message read; customers only messages in their conversation
    const adminError = await requireAdmin();
    if (adminError && !await ownsConversationVerified(request, existing.conversationId)) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    const message = await Message.findByIdAndUpdate(
      id,
      { status: "read" },
      { new: true }
    );

    if (!message) {
      return NextResponse.json(
        { error: "Message not found" },
        { status: 404 }
      );
    }

    // Notify sender that message was read
    void ablyPublish(`conversation:${message.conversationId}`, "message_read", {
      messageId: message._id.toString(),
      conversationId: message.conversationId,
      readAt: new Date().toISOString(),
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to mark message as read:", error);
    return NextResponse.json(
      { error: "Failed to mark message as read" },
      { status: 500 }
    );
  }
}
