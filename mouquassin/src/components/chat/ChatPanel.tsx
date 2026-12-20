"use client";

import { Send, ArrowLeft } from "lucide-react";
import { useReducedMotion } from "framer-motion";
import { useChatMessages } from "@/hooks/useChatMessages";
import { MessageList } from "./MessageList";

interface ChatPanelProps {
  conversationId: string;
  currentUserId: string;
  currentUserName: string;
  onBack?: () => void;
}

export function ChatPanel({
  conversationId,
  currentUserId,
  currentUserName,
  onBack,
}: ChatPanelProps) {
  const reducedMotion = useReducedMotion() ?? false;
  const {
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
  } = useChatMessages({
    conversationId,
    currentUserId,
    currentUserName,
    scrollBehavior: reducedMotion ? "instant" : "smooth",
  });

  if (loading) {
    return (
      <div className="flex-1 space-y-3 p-4" role="status" aria-label="Loading messages">
        {[0, 1, 2, 3].map((item) => (
          <div
            key={item}
            className={`h-12 max-w-[75%] rounded-2xl bg-muted animate-pulse ${
              item % 2 === 0 ? "ms-auto" : ""
            }`}
          />
        ))}
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center" role="alert">
        <p className="text-sm text-admin-muted">{loadError}</p>
        <button
          type="button"
          onClick={retryLoad}
          className="min-h-11 rounded-full bg-charcoal px-5 text-sm text-cream transition-colors hover:bg-charcoal/85"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-border bg-admin-card">
        {onBack && (
          <button
            onClick={onBack}
            aria-label="Back to conversations"
            className="min-h-11 min-w-11 inline-flex items-center justify-center hover:bg-muted rounded-full transition-colors"
          >
            <ArrowLeft className="w-5 h-5 rtl:rotate-180" aria-hidden="true" />
          </button>
        )}
        <div className="flex-1">
          <p className="text-sm font-medium">Conversation</p>
          <p className="text-xs text-muted-foreground capitalize">
            {connectionState === "connected" ? "Online" : "Connecting..."}
          </p>
        </div>
        <div
          aria-hidden="true"
          className={`w-2 h-2 rounded-full ${
            connectionState === "connected" ? "bg-green-500" : "bg-yellow-500"
          }`}
        />
      </div>

      {/* Messages */}
      <MessageList
        messages={messages}
        currentUserId={currentUserId}
        emptyText="No messages yet. Start the conversation!"
        endRef={messagesEndRef}
      />

      {/* Input */}
      <div className="px-4 py-3 border-t border-border bg-admin-card">
        {sendError && (
          <p className="mb-2 text-sm text-burgundy" role="alert">
            {sendError}
          </p>
        )}
        <div className="flex gap-2 items-end">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type a message..."
            aria-label="Message"
            rows={1}
            className="flex-1 resize-none rounded-xl border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brass/40 max-h-24"
          />
          <button
            onClick={sendMessage}
            disabled={!input.trim() || sending}
            aria-label="Send message"
            className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-full bg-charcoal text-cream hover:bg-charcoal/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
