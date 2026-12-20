"use client";

import { useState, useEffect, useRef } from "react";
import { MessageSquare, RefreshCw } from "lucide-react";
import { staggerDelay } from "@/components/admin/animation";

interface Conversation {
  conversationId: string;
  customerName: string;
  customerEmail: string;
  latestMessage: {
    id: string;
    senderId: string;
    senderName: string;
    content: string;
    createdAt: string;
  };
  unreadCount: number;
}

interface ConversationListProps {
  activeConversationId: string | null;
  onSelect: (conversationId: string) => void;
}

export function ConversationList({
  activeConversationId,
  onSelect,
}: ConversationListProps) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const cancelledRef = useRef(false);

  useEffect(() => {
    cancelledRef.current = false;
    async function load() {
      try {
        const res = await fetch("/api/conversations");
        if (!res.ok) throw new Error(`Request failed: ${res.status}`);
        const data: Conversation[] = await res.json();
        if (!Array.isArray(data)) throw new Error("Invalid conversations response");
        if (!cancelledRef.current) {
          setConversations(data);
          setError(null);
        }
      } catch {
        if (!cancelledRef.current) setError("Failed to load conversations");
      } finally {
        if (!cancelledRef.current) setLoading(false);
      }
    }
    load();
    const interval = setInterval(load, 15000);
    return () => {
      cancelledRef.current = true;
      clearInterval(interval);
    };
  }, []);

  const handleRefresh = async () => {
    setError(null);
    try {
      const res = await fetch("/api/conversations");
      if (!res.ok) throw new Error(`Request failed: ${res.status}`);
      const data: Conversation[] = await res.json();
      if (!Array.isArray(data)) throw new Error("Invalid conversations response");
      setConversations(data);
    } catch {
      setError("Failed to refresh conversations");
    }
  };

  const formatTime = (dateStr: string) => {
    const d = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffMins = Math.floor(diffMs / 60000);

    if (diffMins < 1) return "now";
    if (diffMins < 60) return `${diffMins}m`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h`;
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays}d`;
  };

  if (loading) {
    return (
      <div className="space-y-3 p-4" role="status" aria-label="Loading conversations">
        {[0, 1, 2, 3].map((item) => <div key={item} className="h-14 rounded-xl bg-muted animate-pulse" />)}
      </div>
    );
  }

  if (error && conversations.length === 0) {
    return (
      <div className="p-4 text-center" role="alert">
        <p className="text-sm text-admin-muted">{error}</p>
        <button type="button" onClick={handleRefresh} className="mt-3 min-h-11 rounded-full bg-charcoal px-4 text-sm text-cream">
          Retry
        </button>
      </div>
    );
  }

  if (conversations.length === 0) {
    return (
      <div className="p-4 text-center text-muted-foreground text-sm">
        <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-50" />
        No conversations yet
      </div>
    );
  }

  return (
    <div className="flex flex-col">
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <h3 className="text-sm font-medium">Conversations</h3>
        <button
          type="button"
          onClick={handleRefresh}
          aria-label="Refresh conversations"
          className="min-h-11 min-w-11 inline-flex items-center justify-center hover:bg-muted rounded-full transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
      {error && <p className="px-4 py-2 text-xs text-burgundy" role="alert">{error}</p>}
      <div className="overflow-y-auto">
        {conversations.map((conv, index) => {
          const isActive = conv.conversationId === activeConversationId;
          return (
            <button
              type="button"
              key={conv.conversationId}
              onClick={() => onSelect(conv.conversationId)}
              style={staggerDelay(index, 35)}
              className={`admin-rise w-full min-h-16 text-start px-4 py-3 border-b border-border transition-[background-color,transform] duration-300 ease-out hover:translate-x-0.5 ${
                isActive ? "bg-muted" : ""
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm font-medium truncate">
                  {conv.customerName}
                </span>
                <span className="text-[10px] text-muted-foreground ms-2 shrink-0">
                  {formatTime(conv.latestMessage.createdAt)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <p className="text-xs text-muted-foreground truncate">
                  {conv.latestMessage.senderId.startsWith("admin:")
                    ? "You: "
                    : ""}
                  {conv.latestMessage.content}
                </p>
                {conv.unreadCount > 0 && (
                  <span className="ms-2 shrink-0 bg-burgundy text-cream text-[10px] font-medium px-1.5 py-0.5 rounded-full">
                    {conv.unreadCount}
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
