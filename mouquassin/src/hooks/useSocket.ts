"use client";

import { useEffect, useRef, useCallback, useState } from "react";
import * as Ably from "ably";

interface MessageEvent {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  content: string;
  createdAt: string;
}

interface ReadEvent {
  messageId: string;
  conversationId: string;
  readAt: string;
}

type EventCallback = (data: Record<string, unknown>) => void;

function subscribeToChannel(
  channel: Ably.RealtimeChannel,
  eventName: string,
  callback: EventCallback,
  isTearingDown: () => boolean
) {
  const listener = (msg: Ably.InboundMessage) =>
    callback(msg.data as Record<string, unknown>);

  void channel.subscribe(eventName, listener).catch((error: unknown) => {
    if (
      isTearingDown() &&
      (channel.state === "detaching" || channel.state === "detached")
    ) {
      return;
    }

    console.error(`Failed to subscribe to Ably channel "${channel.name}"`, error);
  });

  return listener;
}

export function useSocket(conversationId: string | null) {
  const ablyRef = useRef<Ably.Realtime | null>(null);
  const channelRef = useRef<Ably.RealtimeChannel | null>(null);
  const [connectionState, setConnectionState] = useState<string>("disconnected");
  const listenersRef = useRef<Map<string, Set<EventCallback>>>(new Map());
  const tearingDownChannelsRef = useRef(new WeakSet<Ably.RealtimeChannel>());

  useEffect(() => {
    if (!conversationId) return;

    const ably = new Ably.Realtime({
      authUrl: `/api/auth/ably-token?conversationId=${conversationId}`,
      authMethod: "GET",
      clientId: `client:${conversationId}`,
    });

    ablyRef.current = ably;

    const onConnected = () => setConnectionState("connected");
    const onDisconnected = () => setConnectionState("disconnected");
    const onFailed = () => setConnectionState("failed");
    ably.connection.on("connected", onConnected);
    ably.connection.on("disconnected", onDisconnected);
    ably.connection.on("failed", onFailed);

    const channel = ably.channels.get(`conversation:${conversationId}`);
    channelRef.current = channel;
    let isTearingDown = false;
    const tearingDownChannels = tearingDownChannelsRef.current;

    // Re-register existing listeners on new channel
    listenersRef.current.forEach((callbacks, eventName) => {
      callbacks.forEach((cb) => {
        subscribeToChannel(channel, eventName, cb, () => isTearingDown);
      });
    });

    return () => {
      isTearingDown = true;
      tearingDownChannels.add(channel);
      ably.connection.off("connected", onConnected);
      ably.connection.off("disconnected", onDisconnected);
      ably.connection.off("failed", onFailed);

      // Only detach if channel is attached or attaching
      if (channel.state === "attached" || channel.state === "attaching") {
        void channel.detach().catch((error: unknown) => {
          if (channel.state === "detached") return;
          console.error(`Failed to detach Ably channel "${channel.name}"`, error);
        });
      }
      ably.close();
      ablyRef.current = null;
      channelRef.current = null;
      setConnectionState("disconnected");
    };
  }, [conversationId]);

  const on = useCallback(
    (eventName: string, callback: EventCallback) => {
      if (!channelRef.current) return () => {};

      const channel = channelRef.current;

      // Track listener for re-registration
      if (!listenersRef.current.has(eventName)) {
        listenersRef.current.set(eventName, new Set());
      }
      listenersRef.current.get(eventName)!.add(callback);

      const listener = subscribeToChannel(
        channel,
        eventName,
        callback,
        () => tearingDownChannelsRef.current.has(channel)
      );

      return () => {
        channel.unsubscribe(eventName, listener);
        listenersRef.current.get(eventName)?.delete(callback);
      };
    },
    [],
  );

  const emit = useCallback(
    (eventName: string, data: Record<string, unknown>) => {
      if (!channelRef.current) return;
      channelRef.current.publish(eventName, data);
    },
    []
  );

  return { on, emit, connectionState };
}

export type { MessageEvent, ReadEvent };
