"use client";

import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import { MessageSquare, Send, X, Minus } from "lucide-react";
import { useChatMessages } from "@/hooks/useChatMessages";
import { MessageList } from "./MessageList";

interface ConversationInfo {
  conversationId: string;
  customerName: string;
  latestMessage: {
    id: string;
    senderId: string;
    senderName: string;
    content: string;
    createdAt: string;
  } | null;
  unreadCount: number;
}

function getCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

function setCookie(name: string, value: string, days: number = 365) {
  if (typeof document === "undefined") return;
  const expires = new Date(Date.now() + days * 864e5).toUTCString();
  document.cookie = `${name}=${encodeURIComponent(value)}; expires=${expires}; path=/; SameSite=Lax`;
}

function getSavedName(): string {
  return getCookie("chat_customer_name") || "";
}

function saveName(name: string) {
  setCookie("chat_customer_name", name);
}

function getConversationId(customerId: string): string {
  return `conv_${customerId}`;
}

export function CustomerChat() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [customerId, setCustomerId] = useState<string | null>(null);
  const [customerName, setCustomerName] = useState(() => getSavedName());
  const [nameSet, setNameSet] = useState(() => getSavedName() !== "");
  const [existingConversations, setExistingConversations] = useState<ConversationInfo[]>([]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/chat/session", { credentials: "include" });
        if (!res.ok) return;
        const data = (await res.json()) as { customerId?: string };
        if (
          !cancelled &&
          typeof data.customerId === "string" &&
          data.customerId.startsWith("cust_")
        ) {
          setCustomerId(data.customerId);
        }
      } catch (err) {
        console.error("Failed to initialize chat session:", err);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const conversationId = customerId ? getConversationId(customerId) : null;
  const {
    messages,
    sending,
    input,
    setInput,
    sendMessage,
    handleKeyDown,
    messagesEndRef,
    inputRef,
    connectionState,
  } = useChatMessages({
    conversationId: isOpen && nameSet ? conversationId : null,
    currentUserId: customerId ?? "",
    currentUserName: customerName,
  });

  useEffect(() => {
    if (!isOpen || !customerId) return;
    const id = customerId;
    let cancelled = false;
    async function loadConversations() {
      try {
        const res = await fetch(`/api/conversations?customerId=${encodeURIComponent(id)}`, {
          credentials: "include",
        });
        if (res.ok && !cancelled) {
          const data: ConversationInfo[] = await res.json();
          setExistingConversations(data);
        }
      } catch (err) {
        console.error("Failed to load conversations:", err);
      }
    }
    loadConversations();
    return () => {
      cancelled = true;
    };
  }, [isOpen, customerId]);

  const handleSetName = () => {
    if (customerName.trim()) {
      saveName(customerName.trim());
      setNameSet(true);
    }
  };

  // The customer widget (chat bubble + WhatsApp) belongs to the storefront
  // only ??" never inside the admin app.
  if (pathname?.startsWith("/admin")) {
    return null;
  }

  // Floating chat + WhatsApp buttons
  if (!isOpen) {
    return (
      <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-3">
        <a
          data-float="whatsapp"
          href={`https://wa.me/${process.env.NEXT_PUBLIC_WHATSAPP_NUMBER}`}
          target="_blank"
          rel="noopener noreferrer"
          className="p-3 bg-[#25D366] text-white rounded-full shadow-lg hover:bg-[#20ba5a] transition-colors flex items-center justify-center"
          aria-label="Chat on WhatsApp"
        >
          <svg className="w-6 h-6" viewBox="0 0 24 24" fill="currentColor">
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
          </svg>
        </a>
        <button
          data-float="chat"
          onClick={() => setIsOpen(true)}
          aria-label="Open chat"
          className="p-3 bg-charcoal text-cream rounded-full shadow-lg hover:bg-charcoal/90 transition-colors flex items-center justify-center"
        >
          <MessageSquare className="w-6 h-6" />
        </button>
      </div>
    );
  }

  // Name input screen (only show if no saved name)
  if (!nameSet) {
    return (
      <div className="fixed bottom-6 right-6 z-50 w-80 bg-card border border-border rounded-xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 bg-charcoal text-cream">
          <h3 className="text-sm font-medium">Chat with us</h3>
          <button
            onClick={() => setIsOpen(false)}
            aria-label="Close chat"
            className="p-1 hover:bg-cream/10 rounded-md transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-4 space-y-3">
          {existingConversations.length > 0 && (
            <div className="bg-muted/50 rounded-lg p-3 mb-2">
              <p className="text-xs text-muted-foreground mb-1">
                Welcome back! You have {existingConversations.length} previous conversation
                {existingConversations.length > 1 ? "s" : ""}.
              </p>
            </div>
          )}
          <p className="text-sm text-muted-foreground">
            Enter your name to start chatting with our team.
          </p>
          <input
            type="text"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSetName()}
            placeholder="Your name"
            aria-label="Your name"
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-base md:text-sm focus:outline-none focus:ring-2 focus:ring-ring/50"
            autoFocus
          />
          <button
            onClick={handleSetName}
            disabled={!customerName.trim() || !customerId}
            className="w-full py-2 bg-charcoal text-cream rounded-lg text-sm font-medium hover:bg-charcoal/90 disabled:opacity-50 transition-colors"
          >
            Start Chat
          </button>
        </div>
      </div>
    );
  }

  // Chat window
  return (
    <div className="fixed bottom-6 right-6 z-50 w-80 h-[450px] bg-card border border-border rounded-xl shadow-2xl flex flex-col overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 bg-charcoal text-cream">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-medium">Chat with us</h3>
          <div
            className={`w-2 h-2 rounded-full ${connectionState === "connected" ? "bg-burgundy" : "bg-brass/80"}`}
          />
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setIsMinimized(!isMinimized)}
            aria-label={isMinimized ? "Expand chat" : "Minimize chat"}
            className="p-1 hover:bg-cream/10 rounded-md transition-colors"
          >
            <Minus className="w-4 h-4" />
          </button>
          <button
            onClick={() => setIsOpen(false)}
            aria-label="Close chat"
            className="p-1 hover:bg-cream/10 rounded-md transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {!isMinimized && (
        <>
          <MessageList
            messages={messages}
            currentUserId={customerId ?? ""}
            emptyText="Send a message and we'll get back to you!"
            endRef={messagesEndRef}
            emptyClassName="text-xs py-8"
            bubbleMaxWidth="max-w-[80%]"
          />

          <div className="px-3 py-2 border-t border-border">
            <div className="flex gap-2 items-end">
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Type a message..."
                aria-label="Message"
                rows={1}
                className="flex-1 resize-none rounded-lg border border-border bg-background px-3 py-1.5 text-base md:text-sm focus:outline-none focus:ring-2 focus:ring-ring/50 max-h-20"
              />
              <button
                onClick={sendMessage}
                disabled={!input.trim() || sending || !customerId}
                aria-label="Send message"
                className="p-2 rounded-lg bg-charcoal text-cream hover:bg-charcoal/90 disabled:opacity-50 transition-colors"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
