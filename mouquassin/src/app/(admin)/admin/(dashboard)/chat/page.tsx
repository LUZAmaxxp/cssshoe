"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { ConversationList } from "@/components/chat/ConversationList";
import { ChatPanel } from "@/components/chat/ChatPanel";
import { MessageSquare } from "lucide-react";
import { Card } from "@/components/admin/ui/Card";
import { PageHeader } from "@/components/admin/ui/PageHeader";

export default function AdminChatPage() {
  const { data: session } = useSession();
  const [activeConversation, setActiveConversation] = useState<string | null>(null);
  const [isMobileListOpen, setIsMobileListOpen] = useState(true);

  const adminId = session?.user?.id || "";
  const adminName = session?.user?.name || "Admin";
  const mobileThreadOpen = Boolean(activeConversation && !isMobileListOpen);

  useEffect(() => {
    document.body.classList.toggle("chat-thread-open", mobileThreadOpen);
    return () => document.body.classList.remove("chat-thread-open");
  }, [mobileThreadOpen]);

  const handleSelect = (conversationId: string) => {
    setActiveConversation(conversationId);
    setIsMobileListOpen(false);
  };

  return (
    <div>
      <div className={mobileThreadOpen ? "hidden md:block" : ""}>
        <PageHeader title="Messages" subtitle="Conversations with your customers" />
      </div>
      <Card
        className={`admin-rise flex h-[calc(100dvh-13rem)] min-h-[28rem] overflow-hidden p-0 ${
          mobileThreadOpen
            ? "fixed inset-0 z-50 h-dvh min-h-0 rounded-none md:relative md:inset-auto md:z-auto md:h-[calc(100dvh-13rem)] md:min-h-[28rem] md:rounded-admin-card"
            : ""
        }`}
        style={{ animationDelay: "60ms" }}
      >
        <div
          className={`w-full shrink-0 overflow-y-auto border-e border-border md:w-[360px] ${
            mobileThreadOpen ? "hidden md:block" : "block"
          }`}
        >
          <ConversationList activeConversationId={activeConversation} onSelect={handleSelect} />
        </div>

        <div
          className={`min-w-0 flex-1 flex-col ${!activeConversation || isMobileListOpen ? "hidden md:flex" : "flex"}`}
        >
          {activeConversation ? (
            <ChatPanel
              conversationId={activeConversation}
              currentUserId={`admin:${adminId}`}
              currentUserName={adminName}
              onBack={() => {
                setActiveConversation(null);
                setIsMobileListOpen(true);
              }}
            />
          ) : (
            <div className="flex flex-1 items-center justify-center text-admin-muted">
              <div className="text-center">
                <MessageSquare className="mx-auto mb-3 h-12 w-12 opacity-30" aria-hidden="true" />
                <p className="text-sm">Select a conversation to start chatting</p>
              </div>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
