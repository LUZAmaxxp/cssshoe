# Ably WebSocket Conversation Chat Implementation Guide (TruckNet)

This guide explains how to implement and harden one-to-one conversation chat using Ably in the current TruckNet architecture (Next.js App Router + API routes + Drizzle + NextAuth).

It is written to fit your existing patterns:
- REST is the source of truth (persist to DB first)
- Ably is real-time fan-out (best-effort)
- Clients subscribe via a single Socket provider

---

## 1) Current Architecture In This Repo

### Server-side publish helper
- `lib/ably-server.ts` exposes:
  - `getAblyRest()` for singleton Ably REST client
  - `ablyPublish(channelName, eventName, data)` for best-effort publish

### Client-side realtime connection
- `hooks/useSocket.ts` creates one `Ably.Realtime` instance per authenticated user.
- Auth uses `authUrl: "/api/auth/ably-token"`.
- User subscribes to their private channel: `user:<userId>`.

### Token endpoint
- `app/api/auth/ably-token/route.ts` creates short-lived token requests with `clientId = session.user.id` and capability restrictions.

### Chat persistence + realtime publish
- `app/api/text-messages/route.ts`
  - `GET`: fetches conversation history between current user and friend.
  - `POST`: inserts message into `text_messages`, then publishes `text_message_received` on `user:<receiverId>`.

### Chat UI and realtime consumption
- `components/messages/ChatPanel.tsx`:
  - Loads full conversation from REST.
  - Subscribes to `text_message_received` via `useSocket().on(...)`.
  - Appends incoming messages for active friend.
- `components/messages/FriendsSidebar.tsx` updates previews/unread using realtime events.
- `app/(protected)/messages/page.tsx` shows page-level toast notifications for incoming text events not in active thread.

### Event types
- `sockets/types.ts` already defines `TextMessageAlert` and `ServerToClientEvents.text_message_received`.

---

## 2) Recommended Message Flow (Authoritative Pattern)

Use this flow for all chat messages:

1. Sender submits message from UI (`POST /api/text-messages`).
2. API validates input and inserts into DB.
3. API returns saved row to sender immediately.
4. API publishes Ably event to receiver private channel.
5. Receiver gets `text_message_received` and appends in UI.
6. Receiver marks message as read when thread is open (`PATCH /api/text-messages/[id]/read`).

Why this is correct:
- DB write is authoritative (no message loss from transient websocket issues).
- Realtime is only notification/fan-out.
- Clients can always recover by refetching thread via REST.

---

## 3) Channel + Event Naming Contract

Keep a strict contract:

- Private user channel:
  - `user:<uuid>`
- Message event name:
  - `text_message_received`
- Payload shape (from `TextMessageAlert`):
  - `id`
  - `senderId`
  - `senderName`
  - `content`
  - `createdAt`

Do not invent new ad-hoc names for the same feature.

---

## 4) Environment + Ably Setup Checklist

1. Add Ably API key in environment:
   - `ABLY_API_KEY=xxxx`
2. Ensure app auth base URL exists for upload and auth flows:
   - `NEXTAUTH_URL=...`
3. Confirm token endpoint works:
   - `GET /api/auth/ably-token` (authenticated)
4. Confirm `hooks/useSocket.ts` points to:
   - `authUrl: "/api/auth/ably-token"`

Security notes:
- Never expose `ABLY_API_KEY` to the browser.
- Only mint token requests server-side.
- Restrict capabilities to only required channels.

---

## 5) Implementation Steps (From Scratch or Rebuild)

If you were implementing conversation chat from zero in this repo, do it in this order.

### Step A: Data model
Use `text_messages` table with:
- `id` (uuid)
- `senderId` (uuid FK)
- `receiverId` (uuid FK)
- `content`
- `status` (`delivered` | `read`)
- `createdAt`

This already exists in `db/schema.ts`.

### Step B: REST endpoints
Implement:
- `GET /api/text-messages?friendId=<uuid>`
- `POST /api/text-messages`
- `PATCH /api/text-messages/[id]/read`

These already exist and match the right pattern.

### Step C: Realtime publish after DB insert
In `POST /api/text-messages`:
1. Insert DB row first.
2. Publish to `user:<receiverId>` with `text_message_received`.
3. Swallow/log publish failures; do not fail HTTP response.

This is already implemented in `app/api/text-messages/route.ts`.

### Step D: Client realtime subscription
In chat thread component:
1. Fetch thread history from REST.
2. Subscribe to `text_message_received`.
3. Filter by active friend id.
4. Append incoming message and mark read when thread is open.

This is already implemented in `components/messages/ChatPanel.tsx`.

### Step E: Sidebar and notifications
Use same event to update:
- Conversation previews and unread counts in sidebar.
- Toast notifications when message is from non-active conversation.

Implemented in:
- `components/messages/FriendsSidebar.tsx`
- `app/(protected)/messages/page.tsx`

---

## 6) Code Templates You Can Reuse

### Server publish (API route)
```ts
await ablyPublish(`user:${receiverId}`, "text_message_received", {
  id: message.id,
  senderId: userId,
  senderName: senderName,
  content,
  createdAt: message.createdAt,
});
```

### Client subscribe (chat panel)
```ts
const unsub = on("text_message_received", (msg) => {
  if (msg.senderId !== friend.id) return;

  setTextMessages((prev) => [
    ...prev,
    {
      id: msg.id,
      senderId: msg.senderId,
      senderName: msg.senderName,
      content: msg.content,
      status: "delivered",
      createdAt: msg.createdAt,
    },
  ]);

  void fetch(`/api/text-messages/${msg.id}/read`, { method: "PATCH" });
});
```

---

## 7) Delivery, Read, and Idempotency Notes

### Delivery status
- Sender gets success once DB write succeeds.
- Receiver sees `delivered` on realtime arrival.

### Read status
- Mark read when receiver has the conversation open.
- Optional enhancement: publish `text_message_read` back to sender to update double-check UI.

### Duplicate event defense
Ably is reliable, but clients should still protect UI state.
Recommended UI guard:
- Keep a `Set` of message ids already rendered.
- Ignore incoming event if id already exists.

Example pattern:
```ts
setTextMessages((prev) => {
  if (prev.some((m) => m.id === msg.id)) return prev;
  return [...prev, mappedMessage];
});
```

---

## 8) Security Hardening

1. Validate receiver UUID and content limits (already done with Zod).
2. Prevent self-message if not intended (already done).
3. Keep Ably token capability minimal:
   - `user:<self>` subscribe/publish/presence
   - only needed shared channels
4. Never trust client payload for sender identity; use session user id.
5. Keep REST endpoints protected with `requireAuth()`.

---

## 9) Reliability and Scale Recommendations

1. Keep realtime publish best-effort (current pattern is correct).
2. Add indexes for common chat queries (already has sender/receiver + createdAt indexes).
3. For large threads, add cursor pagination:
   - `GET /api/text-messages?friendId=...&before=<timestamp>&limit=50`
4. Add offline catch-up:
   - Always refetch active conversation on panel open.
5. Add retry/backoff only on sender-side REST failures, not on websocket event misses.

---

## 10) Suggested Enhancements For Your Repo

### A) Add read receipts to sender in realtime
- New event in `sockets/types.ts`: `text_message_read`.
- On read endpoint patch success, publish to sender channel with message id and readAt.
- Sender chat panel updates status to `read`.

### B) Add typing indicators
- Use Ably Presence or lightweight event:
  - `text_typing_started`
  - `text_typing_stopped`
- TTL/timeout on client to auto-clear stale typing state.

### C) Add message pagination in UI
- Fetch latest N messages first.
- Load older pages on scroll-up.

### D) Consolidate duplicate socket hook files
You currently have both:
- `hooks/useSocket.ts`
- `hooks/useSocket.tsx`

Keep only one to avoid drift and accidental imports.

---

## 11) End-to-End Validation Checklist

1. User A sends text to User B.
2. DB row appears in `text_messages`.
3. User B receives message live without refresh.
4. If B thread open, message is auto-marked read.
5. If B thread not open, sidebar unread increments and toast appears.
6. Refresh either side and history remains correct.
7. Temporarily break Ably key and verify:
   - Sending still returns HTTP success after DB write.
   - Receiver gets message after manual refresh (REST fetch).

---

## 12) Quick Troubleshooting

If messages are saved but not received live:
1. Verify `ABLY_API_KEY` on server.
2. Verify `/api/auth/ably-token` returns 200 for logged-in user.
3. Verify `useSocket` connection state is connected.
4. Verify publish channel exactly matches receiver id (`user:<receiverId>`).
5. Verify event name is exactly `text_message_received`.
6. Check server logs for `[ably-server] publish failed`.

If message appears in wrong thread:
1. Confirm client filter `msg.senderId === activeFriendId`.
2. Confirm API sender/receiver IDs are not swapped.
3. Confirm test users are distinct UUIDs.

---

## 13) Summary

Your TruckNet chat architecture is already aligned with Ably best practices:
- Authenticated token-based realtime connections
- Private per-user channels
- DB-first persistence
- Realtime fan-out as best-effort
- REST fallback for consistency

Use this guide as the baseline for extending chat with read receipts, typing indicators, and pagination without changing your core architecture. i created this feature in a project i want you to use this guide to implement the same feature where the user can communicates with an admin throught the website i want you to cach the messages sent by each one  and load the latest 25 messages of each conversation