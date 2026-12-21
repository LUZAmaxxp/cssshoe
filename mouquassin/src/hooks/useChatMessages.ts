"use client";

import { useState, useEffect, useRef, useCallback } from "react";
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
  scrollBehavior?: ScrollBehavior;
}

export function useChatMessages({
  conversationId,
  currentUserId,
  currentUserName,
  scrollBehavior = "smooth",
}: Options) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(Boolean(conversationId));
  const [sending, setSending] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [sendError, setSendError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const retryLoad = useCallback(() => {
    setLoading(true);
    setLoadError(null);
    setLoadAttempt((attempt) => attempt + 1);
  }, []);

  // Reset messages/loading when the conversation changes (adjust state during render)
  const [prevConversationId, setPrevConversationId] = useState(conversationId);
  if (conversationId !== prevConversationId) {
    setPrevConversationId(conversationId);
    setMessages([]);
    setLoading(Boolean(conversationId));
    setLoadError(null);
    setSendError(null);
  }

  const { on, connectionState } = useSocket(conversationId);

  // Fetch latest 25 messages when a conversation becomes available
  useEffect(() => {
    if (!conversationId) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/messages?conversationId=${conversationId}`);
        if (!res.ok) throw new Error(`Request failed: ${res.status}`);
        const raw = (await res.json()) as Array<ChatMessage & { _id?: string }>;
        if (!Array.isArray(raw)) throw new Error("Invalid messages response");
        if (cancelled) return;
        const data: ChatMessage[] = raw.map((m) => ({ ...m, id: m.id || m._id || "" }));
        setMessages(data);
        const unread = data.filter(
          (m) => m.id && m.status === "delivered" && m.senderId !== currentUserId
        );
        if (unread.length > 0) {
          void Promise.all(
            unread.map((m) => fetch(`/api/messages/${m.id}/read`, { method: "PATCH" }))
          );
          setMessages((prev) =>
            prev.map((m) =>
              m.status === "delivered" && m.senderId !== currentUserId
                ? { ...m, status: "read" as const }
                : m
            )
          );
        }
      } catch {
        if (!cancelled) setLoadError("Failed to load messages");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [conversationId, currentUserId, loadAttempt]);

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: scrollBehavior });
  }, [messages, scrollBehavior]);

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

      if (msg.senderId !== currentUserId) {
        void fetch(`/api/messages/${msg.id}/read`, { method: "PATCH" });
      }
    });

    return () => unsub();
  }, [on, conversationId, currentUserId]);

  useEffect(() => {
    if (!conversationId) return;
    const unsub = on("message_read", (data) => {
      const read = data as { messageId?: string; conversationId?: string };
      if (read.conversationId !== conversationId || !read.messageId) return;
      setMessages((prev) =>
        prev.map((m) => (m.id === read.messageId ? { ...m, status: "read" as const } : m))
      );
    });
    return () => unsub();
  }, [on, conversationId]);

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
        setMessages((prev) => (prev.some((m) => m.id === saved.id) ? prev : [...prev, saved]));
        setSendError(null);
      } else {
        throw new Error(`Request failed: ${res.status}`);
      }
    } catch {
      setSendError("Failed to send message. Please try again.");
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
    loadError,
    sendError,
    retryLoad,
    input,
    setInput,
    sendMessage,
    handleKeyDown,
    messagesEndRef,
    inputRef,
    connectionState,
  };
}
