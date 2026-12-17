"use client";

import { Send, ArrowLeft } from "lucide-react";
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
  const {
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
  } = useChatMessages({ conversationId, currentUserId, currentUserName });

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center text-muted-foreground">
        Loading messages...
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-border bg-card">
        {onBack && (
          <button
            onClick={onBack}
            aria-label="Back to conversations"
            className="p-1 hover:bg-muted rounded-md transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
        )}
        <div className="flex-1">
          <p className="text-sm font-medium">Conversation</p>
          <p className="text-xs text-muted-foreground capitalize">
            {connectionState === "connected" ? "Online" : "Connecting..."}
          </p>
        </div>
        <div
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
      <div className="px-4 py-3 border-t border-border bg-card">
        <div className="flex gap-2 items-end">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type a message..."
            aria-label="Message"
            rows={1}
            className="flex-1 resize-none rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring/50 max-h-24"
          />
          <button
            onClick={sendMessage}
            disabled={!input.trim() || sending}
            aria-label="Send message"
            className="p-2 rounded-lg bg-charcoal text-cream hover:bg-charcoal/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
