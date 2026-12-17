"use client";

import { useState, useEffect, useRef } from "react";
import { useSocket, type MessageEvent } from "@/hooks/useSocket";

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  content: string;
  status: "delivered" | "read";
  createdAt: string;
}

interface Options {
  /** Pass null to disable fetching and the socket connection. */
  conversationId: string | null;
  currentUserId: string;
  currentUserName: string;
}

export function useChatMessages({
  conversationId,
  currentUserId,
  currentUserName,
}: Options) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(Boolean(conversationId));
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Reset messages/loading when the conversation changes (adjust state during render)
  const [prevConversationId, setPrevConversationId] = useState(conversationId);
  if (conversationId !== prevConversationId) {
    setPrevConversationId(conversationId);
    setMessages([]);
    setLoading(Boolean(conversationId));
  }

  const { on, connectionState } = useSocket(conversationId);

  // Fetch latest 25 messages when a conversation becomes available
  useEffect(() => {
    if (!conversationId) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(
          `/api/messages?conversationId=${conversationId}`
        );
        if (cancelled) return;
        if (res.ok) {
          const data: ChatMessage[] = await res.json();
          setMessages(data);
        }
      } catch (err) {
        if (!cancelled) console.error("Failed to fetch messages:", err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [conversationId]);

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Listen for incoming messages
  useEffect(() => {
    if (!conversationId) return;
    const unsub = on("message_received", (data) => {
      const msg = data as unknown as MessageEvent;
      if (msg.conversationId !== conversationId) return;

      setMessages((prev) => {
        if (prev.some((m) => m.id === msg.id)) return prev;
        return [
          ...prev,
          {
            id: msg.id,
            senderId: msg.senderId,
            senderName: msg.senderName,
            content: msg.content,
            status: "delivered" as const,
            createdAt: msg.createdAt,
          },
        ];
      });

      // Auto-mark as read if we're the receiver
      if (msg.senderId !== currentUserId) {
        void fetch(`/api/messages/${msg.id}/read`, { method: "PATCH" });
      }
    });

    return () => unsub();
  }, [on, conversationId, currentUserId]);

  const sendMessage = async () => {
    if (!input.trim() || sending || !conversationId) return;

    const content = input.trim();
    setInput("");
    setSending(true);

    try {
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId,
          senderId: currentUserId,
          senderName: currentUserName,
          content,
        }),
      });

      if (res.ok) {
        const saved: ChatMessage = await res.json();
        setMessages((prev) =>
          prev.some((m) => m.id === saved.id) ? prev : [...prev, saved]
        );
      }
    } catch (err) {
      console.error("Failed to send message:", err);
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void sendMessage();
    }
  };

  return {
    messages,
    loading,
    sending,
    input,
    setInput,
    sendMessage,
    handleKeyDown,
    messagesEndRef,
    inputRef,
    connectionState,
  };
}
