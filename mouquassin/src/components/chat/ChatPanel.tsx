"use client";

import { Send, ArrowLeft } from "lucide-react";
import { useReducedMotion } from "framer-motion";
import { QUICK_REPLIES } from "@/lib/quick-replies";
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
      <div
        className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center"
        role="alert"
      >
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

      <div className="border-t border-border bg-admin-card px-4 py-3">
        {sendError && (
          <p className="mb-2 text-sm text-burgundy" role="alert">
            {sendError}
          </p>
        )}
        <div className="glass rounded-3xl p-3">
          <div className="mb-3 flex flex-wrap gap-2">
            {QUICK_REPLIES.map((reply) => (
              <button
                key={reply}
                type="button"
                onClick={() => {
                  setInput(reply);
                  inputRef.current?.focus();
                }}
                className="min-h-11 rounded-full border border-white/70 bg-white/50 px-3 py-2 text-xs text-charcoal hover:bg-white/80"
              >
                {reply}
              </button>
            ))}
          </div>
          <div className="flex items-end gap-2">
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Type a message..."
              aria-label="Message"
              rows={1}
              className="max-h-24 min-h-11 flex-1 resize-none rounded-2xl border border-border bg-background/80 px-3 py-2 text-base md:text-sm focus:outline-none focus:ring-2 focus:ring-brass/40"
            />
            <button
              onClick={sendMessage}
              disabled={!input.trim() || sending}
              aria-label="Send message"
              className="press inline-flex min-h-11 min-w-11 items-center justify-center rounded-full bg-burgundy text-cream hover:bg-charcoal disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
