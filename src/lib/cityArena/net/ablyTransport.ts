/**
 * The production {@link RealtimeTransport}, on Ably (spec §6.2).
 *
 * Deliberately thin: it translates Ably's shapes into the interface and does nothing else. No game
 * logic, no retry policy of its own — Ably already reconnects, and anything cleverer here would be
 * logic the in-memory transport does not have, which is exactly the divergence the seam exists to
 * prevent.
 */

import * as Ably from "ably";
import * as Sentry from "@sentry/nextjs";
import { isBenignConnectionClosedNoise } from "@/lib/benignConnectionClosedErrors";
import { RealtimeTokenResponseSchema } from "../../schemas/arena";
import type { ArenaRoomTicket } from "./roomProtocol";
import type {
  ConnectionState,
  PresenceData,
  PresenceEvent,
  PresenceMember,
  RealtimeTransport,
  TransportChannel,
  TransportIdentity,
  TransportMessage,
} from "./transport";

/** Where the browser fetches its short-lived token request (spec §6.2). */
const DEFAULT_AUTH_URL = "/api/arena/realtime-token";

/** How the arena is configured against Ably. */
export type AblyTransportOptions = {
  /** The token endpoint; the default is the app's own route. */
  authUrl?: string;
};

/** Ably states the arena does not distinguish, mapped onto the four the UI knows. */
function toConnectionState(state: Ably.ConnectionState): ConnectionState {
  if (state === "connected") return "connected";
  if (state === "failed") return "failed";
  if (state === "suspended" || state === "closed" || state === "closing")
    return "suspended";
  return "connecting";
}

/** An Ably presence message as the arena's {@link PresenceMember}. */
function toMember(message: Ably.PresenceMessage): PresenceMember {
  return {
    clientId: message.clientId,
    data: message.data as PresenceData,
    timestamp: message.timestamp,
  };
}

/** An Ably presence action as the arena's three. */
function toPresenceAction(
  action: Ably.PresenceAction,
): PresenceEvent["action"] {
  if (action === "leave" || action === "absent") return "leave";
  if (action === "update") return "update";
  return "enter";
}

/**
 * Ably's code for "this channel is in the wrong state for that", which both `presence.leave()` and
 * `detach()` throw.
 */
const WRONG_CHANNEL_STATE = 90001;

/**
 * The channel states in which this client holds neither a presence membership nor an attachment,
 * so leaving and detaching have already happened.
 *
 * `suspended` is deliberately not one of them: Ably re-enters a suspended channel's members when it
 * re-attaches, so a leave that failed there did not take effect and has to be reported.
 */
const ALREADY_GONE: readonly Ably.ChannelState[] = [
  "initialized",
  "detached",
  "failed",
];

/**
 * Runs one teardown step, treating a channel that is already gone as the step having succeeded —
 * the player is out either way, which is the whole point of tearing down. This is contract parity
 * rather than cleverness: the in-memory transport's `leave()` already returns quietly for a member
 * who is not in the set, and Ably throwing instead was the divergence between the two.
 *
 * The state is re-read after a throw rather than only checked before the call, because Ably encodes
 * the presence message before it looks at the state: a channel that was attached when teardown
 * started can be detached or failed by the time the leave is attempted, which is exactly what
 * closing the tab mid-reconnect does. Genuine failures still throw.
 */
async function tolerateGone(
  channel: Ably.RealtimeChannel,
  step: () => Promise<void>,
): Promise<void> {
  if (ALREADY_GONE.includes(channel.state)) return;
  try {
    await step();
  } catch (error: unknown) {
    const code = (error as Partial<Ably.ErrorInfo> | null)?.code;
    if (code !== WRONG_CHANNEL_STATE || !ALREADY_GONE.includes(channel.state))
      throw error;
  }
}

/** Wraps one Ably channel in the arena's interface. */
function wrapChannel(channel: Ably.RealtimeChannel): TransportChannel {
  let reported = false;
  const report = (error: unknown): void => {
    if (reported || isBenignConnectionClosedNoise(error)) return;
    reported = true;
    Sentry.captureException(error, {
      tags: { area: "arena", kind: "channel-subscribe" },
    });
  };
  return {
    async publish(name: string, data: unknown): Promise<void> {
      await channel.publish(name, data);
    },
    subscribe(
      name: string,
      handler: (message: TransportMessage) => void,
    ): () => void {
      const listener = (message: Ably.InboundMessage): void => {
        handler({
          clientId: message.clientId ?? "",
          data: message.data,
          timestamp: message.timestamp ?? 0,
        });
      };
      void Promise.resolve(channel.subscribe(name, listener)).catch(report);
      return () => {
        channel.unsubscribe(name, listener);
      };
    },
    presence: {
      async enter(data: PresenceData): Promise<void> {
        await channel.presence.enter(data);
      },
      async update(data: PresenceData): Promise<void> {
        await channel.presence.update(data);
      },
      async leave(): Promise<void> {
        await tolerateGone(channel, () => channel.presence.leave());
      },
      async get(): Promise<PresenceMember[]> {
        const members = await channel.presence.get();
        return members
          .map(toMember)
          .sort((first, second) => first.timestamp - second.timestamp);
      },
      subscribe(handler: (event: PresenceEvent) => void): () => void {
        const listener = (message: Ably.PresenceMessage): void => {
          handler({
            action: toPresenceAction(message.action),
            member: toMember(message),
          });
        };
        void Promise.resolve(channel.presence.subscribe(listener)).catch(
          report,
        );
        return () => {
          channel.presence.unsubscribe(listener);
        };
      },
    },
    async detach(): Promise<void> {
      await tolerateGone(channel, () => channel.detach());
    },
  };
}

/** What Ably hands the auth callback to report a token or a failure. */
type AuthResult = (
  error: Ably.ErrorInfo | string | null,
  tokenRequestOrDetails: Ably.TokenRequest | null,
) => void;

/**
 * Fetches a token request from the app's own endpoint, so the API key stays on the server.
 *
 * The same response carries the player's display name (spec §6.2), which `onName` keeps: asking
 * the server again just for a name the browser already has would be a second round trip for
 * nothing.
 */
function tokenCallback(
  authUrl: string,
  onName: (name: string) => void,
  onTicket: (ticket: ArenaRoomTicket) => void,
): (params: Ably.TokenParams, callback: AuthResult) => void {
  return async (_params: Ably.TokenParams, callback: AuthResult) => {
    try {
      const response = await fetch(authUrl, {
        credentials: "same-origin",
        cache: "no-store",
      });
      if (response.status === 401 || response.status === 403) {
        callback("Je verbinding is verlopen, open het potje opnieuw", null);
        return;
      }
      if (!response.ok)
        throw new Error(`realtime-token responded ${response.status}`);
      const body = RealtimeTokenResponseSchema.parse(await response.json());
      onName(body.displayName);
      onTicket(body.ticket);
      callback(null, body.tokenRequest);
    } catch (error: unknown) {
      Sentry.captureException(error, {
        tags: { area: "arena", kind: "realtime-auth" },
      });
      callback(error instanceof Error ? error.message : String(error), null);
    }
  };
}

/**
 * Connects the arena to Ably.
 *
 * @param options - Where to fetch tokens from; the default is this app's own route.
 * @returns A transport over a real Ably connection.
 */
export function createAblyTransport(
  options: AblyTransportOptions = {},
): RealtimeTransport {
  let displayName = "";
  let authorizedTicket: ArenaRoomTicket | undefined;
  const client = new Ably.Realtime({
    authCallback: tokenCallback(
      options.authUrl ?? DEFAULT_AUTH_URL,
      (name) => {
        displayName = name;
      },
      (ticket) => {
        authorizedTicket = ticket;
      },
    ),
  });
  const channels = new Map<string, TransportChannel>();

  return {
    async connect(): Promise<TransportIdentity> {
      if (client.connection.state !== "connected") {
        let timeout: ReturnType<typeof setTimeout> | undefined;
        let fail: (() => void) | undefined;
        try {
          await Promise.race([
            client.connection.once("connected"),
            new Promise<never>((_, reject) => {
              fail = () =>
                reject(new Error("De spelverbinding kon niet worden geopend"));
              client.connection.on("failed", fail);
              timeout = setTimeout(fail, 15_000);
              if (
                client.connection.state === "failed" ||
                client.connection.state === "closed"
              )
                fail();
            }),
          ]);
        } finally {
          clearTimeout(timeout);
          if (fail) client.connection.off("failed", fail);
        }
      }
      const serverTimeMs = await client.time();
      return {
        clientId: client.auth.clientId ?? "",
        displayName,
        serverTimeOffsetMs: serverTimeMs - Date.now(),
      };
    },
    async refreshAuth(): Promise<ArenaRoomTicket | undefined> {
      await client.auth.authorize();
      return authorizedTicket;
    },
    channel(name: string): TransportChannel {
      const existing = channels.get(name);
      if (existing) return existing;
      const created = wrapChannel(client.channels.get(name));
      channels.set(name, created);
      return created;
    },
    onConnectionState(handler: (state: ConnectionState) => void): () => void {
      const listener = (change: Ably.ConnectionStateChange): void => {
        handler(toConnectionState(change.current));
      };
      client.connection.on(listener);
      return () => {
        client.connection.off(listener);
      };
    },
    close(): void {
      client.close();
      channels.clear();
    },
  };
}
