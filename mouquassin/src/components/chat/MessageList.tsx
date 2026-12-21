"use client";

import type { RefObject } from "react";
import type { ChatMessage } from "@/hooks/useChatMessages";

interface MessageListProps {
  messages: ChatMessage[];
  currentUserId: string;
  emptyText: string;
  endRef: RefObject<HTMLDivElement | null>;
  emptyClassName?: string;
  bubbleMaxWidth?: string;
}

function formatTime(dateStr: string) {
  const d = new Date(dateStr);
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function MessageList({
  messages,
  currentUserId,
  emptyText,
  endRef,
  emptyClassName = "text-sm py-8",
  bubbleMaxWidth = "max-w-[80%]",
}: MessageListProps) {
  const lastOwnId = [...messages].reverse().find((m) => m.senderId === currentUserId)?.id;

  return (
    <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
      {messages.length === 0 && (
        <p className={`text-center text-muted-foreground ${emptyClassName}`}>{emptyText}</p>
      )}
      {messages.map((msg) => {
        const isOwn = msg.senderId === currentUserId;
        const msgKey = msg.id || `${msg.senderId}-${msg.createdAt}`;
        return (
          <div key={msgKey} className={`flex ${isOwn ? "justify-end" : "justify-start"}`}>
            <div
              className={`${bubbleMaxWidth} rounded-2xl px-3 py-2 ${
                isOwn ? "bg-charcoal text-cream" : "bg-muted text-foreground"
              }`}
            >
              {!isOwn && (
                <p className="mb-0.5 text-[10px] font-medium text-brass-dark">{msg.senderName}</p>
              )}
              <p className="whitespace-pre-wrap break-words text-sm">{msg.content}</p>
              <div
                className={`mt-1 flex items-center gap-2 text-[10px] ${
                  isOwn ? "justify-end text-cream/60" : "text-muted-foreground"
                }`}
              >
                <span>{formatTime(msg.createdAt)}</span>
                {isOwn && msg.id === lastOwnId && (
                  <span>{msg.status === "read" ? "Seen" : "Delivered"}</span>
                )}
              </div>
            </div>
          </div>
        );
      })}
      <div ref={endRef} />
    </div>
  );
}
