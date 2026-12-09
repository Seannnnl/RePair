"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  CheckCheck,
  CircleCheck,
  HandHeart,
  MapPin,
  MessageCircle,
  PackageOpen,
  Send,
} from "lucide-react";
import { useCurrentUser } from "@/lib/current-user";
import { CATEGORY_LABELS } from "@/lib/contracts";
import {
  hasConfirmed,
  type ChatMessage,
  type ConversationDetails,
  type ConversationSummary,
} from "@/lib/messages";
import { cn } from "@/lib/utils";

async function readJson<T>(response: Response, fallback: string): Promise<T> {
  const data = (await response.json().catch(() => null)) as (T & { error?: string }) | null;
  if (!response.ok || !data) {
    throw new Error(data?.error ?? fallback);
  }
  return data;
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function timeLabel(value: string) {
  return new Intl.DateTimeFormat("en-SG", {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

function dateLabel(value: string) {
  const date = new Date(value);
  const today = new Date();
  if (date.toDateString() === today.toDateString()) return "Today";
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
  return new Intl.DateTimeFormat("en-SG", { day: "numeric", month: "short" }).format(date);
}

function Avatar({ name, small = false }: { name: string; small?: boolean }) {
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full bg-secondary font-semibold text-secondary-foreground",
        small ? "size-10 text-xs" : "size-11 text-sm",
      )}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  );
}

function ConversationList({
  conversations,
  selectedMatchId,
  userId,
  loading,
  error,
}: {
  conversations: ConversationSummary[];
  selectedMatchId?: string;
  userId: string;
  loading: boolean;
  error: string | null;
}) {
  return (
    <aside className={cn(
      "w-full shrink-0 flex-col border-r bg-white md:flex md:w-[340px]",
      selectedMatchId && "hidden",
    )}>
      <div className="border-b px-5 py-5">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">RePair inbox</p>
        <div className="mt-1 flex items-center justify-between">
          <h1 className="text-2xl font-semibold tracking-tight">Messages</h1>
          <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
            {conversations.length} {conversations.length === 1 ? "chat" : "chats"}
          </span>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {loading && conversations.length === 0 && (
          <p className="px-5 py-6 text-sm text-muted-foreground">Loading your conversations…</p>
        )}
        {!loading && error && (
          <p role="alert" className="px-5 py-6 text-sm text-destructive">{error}</p>
        )}
        {!loading && !error && conversations.length === 0 && (
          <div className="px-6 py-12 text-center">
            <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <MessageCircle className="size-5" />
            </span>
            <h2 className="mt-4 font-medium">No conversations yet</h2>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">
              Chats open when a device is matched with a request.
            </p>
          </div>
        )}

        {conversations.map((conversation) => (
          <Link
            key={conversation.id}
            href={`/messages/${conversation.id}`}
            className={cn(
              "flex gap-3 border-b px-4 py-4 transition-colors hover:bg-muted/60",
              selectedMatchId === conversation.id && "bg-accent/70 shadow-[inset_3px_0_0] shadow-link",
            )}
          >
            <Avatar name={conversation.otherUserName} />
            <span className="min-w-0 flex-1">
              <span className="flex items-center justify-between gap-2">
                <span className="truncate text-sm font-semibold">{conversation.otherUserName}</span>
                <time className="shrink-0 text-[11px] text-muted-foreground">
                  {timeLabel(conversation.latestMessageAt)}
                </time>
              </span>
              <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                {conversation.listingTitle}
              </span>
              <span className="mt-1.5 block truncate text-xs text-muted-foreground">
                {conversation.latestSenderId === userId ? "You: " : ""}
                {conversation.latestMessage}
              </span>
            </span>
          </Link>
        ))}
      </div>
      <div className="border-t bg-muted/40 px-5 py-3 text-[11px] text-muted-foreground">
        Messages refresh automatically
      </div>
    </aside>
  );
}

function DeviceCard({ conversation }: { conversation: ConversationSummary }) {
  return (
    <section className="flex gap-3 border-b bg-white px-4 py-3 sm:px-6">
      {conversation.imageUrl ? (
        <Image
          src={conversation.imageUrl}
          alt=""
          width={72}
          height={72}
          unoptimized
          className="size-[72px] shrink-0 rounded-xl bg-muted object-cover"
        />
      ) : (
        <span className="flex size-[72px] shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground">
          <PackageOpen className="size-7" />
        </span>
      )}
      <div className="min-w-0 flex-1 self-center">
        <div className="flex flex-wrap items-center gap-2">
          <p className="truncate text-sm font-semibold">{conversation.listingTitle}</p>
          <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-semibold text-secondary-foreground">
            Grade {conversation.grade}
          </span>
        </div>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {CATEGORY_LABELS[conversation.category]}
          {conversation.listingStatus === "handed_over" ? " · Handed over" : " · Matched"}
        </p>
        <p className="mt-1 flex items-center gap-1 truncate text-xs text-muted-foreground">
          <MapPin className="size-3 shrink-0" />
          <span className="truncate">{conversation.handoverPlace}</span>
          {conversation.availability && <span className="shrink-0">· {conversation.availability}</span>}
        </p>
      </div>
    </section>
  );
}

// C5: "Mark as handed over" (giver) / "Mark as received" (requester).
// When both have tapped, the match is completed: show "Device re-homed!".
function HandoverBar({
  conversation,
  matchId,
  userId,
  onChanged,
}: {
  conversation: ConversationDetails;
  matchId: string;
  userId: string;
  onChanged: () => Promise<void>;
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { role, matchStatus, otherUserName } = conversation;

  if (matchStatus === "completed") {
    return (
      <section className="flex items-center gap-3 border-b bg-secondary/70 px-4 py-3 sm:px-6">
        <span className="text-2xl" aria-hidden="true">🎉</span>
        <div>
          <p className="text-sm font-semibold text-secondary-foreground">Device re-homed!</p>
          <p className="text-xs text-secondary-foreground/80">
            {role === "giver"
              ? `${otherUserName} has your ${conversation.listingTitle}. Thank you for giving it a second life.`
              : `Enjoy your ${conversation.listingTitle}. Thank you for using RePair.`}
          </p>
        </div>
      </section>
    );
  }

  const confirmed = hasConfirmed(role, matchStatus);
  const otherConfirmed = role === "giver" ? matchStatus === "received" : matchStatus === "handed_over";
  const label = role === "giver" ? "Mark as handed over" : "Mark as received";

  async function confirm() {
    if (saving) return;
    setSaving(true);
    setError(null);
    try {
      const response = await fetch(`/api/messages/${encodeURIComponent(matchId)}/complete`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId }),
      });
      await readJson<{ status: string }>(response, "Couldn't update the handover.");
      await onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't update the handover.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="flex flex-wrap items-center gap-3 border-b bg-muted/30 px-4 py-3 sm:px-6">
      <p className="min-w-0 flex-1 text-xs text-muted-foreground">
        {confirmed
          ? role === "giver"
            ? `You marked it as handed over. Waiting for ${otherUserName} to mark it as received.`
            : `You marked it as received. Waiting for ${otherUserName} to mark it as handed over.`
          : otherConfirmed
            ? role === "giver"
              ? `${otherUserName} has marked it as received. Confirm to finish the handover.`
              : `${otherUserName} has marked it as handed over. Confirm once you have it.`
            : role === "giver"
              ? "After you meet, tap here once you've handed the device over."
              : "After you meet, tap here once you've received the device."}
      </p>
      {confirmed ? (
        <span className="flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1.5 text-xs font-medium text-secondary-foreground">
          <CircleCheck className="size-4" />
          {role === "giver" ? "Handed over" : "Received"}
        </span>
      ) : (
        <button
          type="button"
          onClick={confirm}
          disabled={saving}
          className="flex items-center gap-1.5 rounded-full bg-primary shadow-sm shadow-primary/25 px-4 py-2 text-xs font-semibold text-white transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary/40 disabled:shadow-none"
        >
          <HandHeart className="size-4" />
          {saving ? "Saving…" : label}
        </button>
      )}
      {error && (
        <p role="alert" className="w-full text-xs text-destructive">{error}</p>
      )}
    </section>
  );
}

function MessageThread({
  matchId,
  userId,
  onConversationUpdate,
}: {
  matchId: string;
  userId: string;
  onConversationUpdate: (conversation: ConversationDetails) => void;
}) {
  const [conversation, setConversation] = useState<ConversationDetails | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const loadConversation = useCallback(async (cancelled?: () => boolean) => {
    try {
      const response = await fetch(
        `/api/messages/${encodeURIComponent(matchId)}?userId=${encodeURIComponent(userId)}`,
        { cache: "no-store" },
      );
      const data = await readJson<{ conversation: ConversationDetails }>(
        response,
        "Couldn't load this conversation.",
      );
      if (cancelled?.()) return;
      setConversation(data.conversation);
      setError(null);
      onConversationUpdate(data.conversation);
    } catch (err) {
      if (cancelled?.()) return;
      setError(err instanceof Error ? err.message : "Couldn't load this conversation.");
    }
  }, [matchId, onConversationUpdate, userId]);

  useEffect(() => {
    let cancelled = false;
    const fetchConversation = async () => {
      const response = await fetch(
        `/api/messages/${encodeURIComponent(matchId)}?userId=${encodeURIComponent(userId)}`,
        { cache: "no-store" },
      );
      return readJson<{ conversation: ConversationDetails }>(
        response,
        "Couldn't load this conversation.",
      );
    };
    const updateConversation = () => {
      void fetchConversation()
        .then(({ conversation: nextConversation }) => {
          if (cancelled) return;
          setConversation(nextConversation);
          setError(null);
          onConversationUpdate(nextConversation);
        })
        .catch((err: unknown) => {
          if (cancelled) return;
          setError(err instanceof Error ? err.message : "Couldn't load this conversation.");
        });
    };
    updateConversation();
    const timer = window.setInterval(updateConversation, 2000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [matchId, onConversationUpdate, userId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [conversation?.messages.length]);

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = draft.trim();
    if (!content || sending) return;

    setSending(true);
    setError(null);
    try {
      const response = await fetch(`/api/messages/${encodeURIComponent(matchId)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, content }),
      });
      await readJson<{ message: ChatMessage }>(response, "Couldn't send your message.");
      setDraft("");
      await loadConversation();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't send your message.");
    } finally {
      setSending(false);
    }
  }

  if (error && !conversation) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8">
        <p role="alert" className="text-sm text-destructive">{error}</p>
        <Link href="/messages" className="text-sm font-medium text-link hover:underline">
          Back to messages
        </Link>
      </div>
    );
  }
  if (!conversation) {
    return <div className="flex flex-1 items-center justify-center text-sm text-muted-foreground">Loading conversation…</div>;
  }

  return (
    <section className="flex min-h-0 flex-1 flex-col bg-muted/40">
      <header className="flex h-[68px] shrink-0 items-center gap-3 border-b bg-white px-4 sm:px-6">
        <Link
          href="/messages"
          aria-label="Back to messages"
          className="flex size-9 items-center justify-center rounded-full text-muted-foreground hover:bg-muted md:hidden"
        >
          <ArrowLeft className="size-5" />
        </Link>
        <Avatar name={conversation.otherUserName} small />
        <div className="min-w-0">
          <h2 className="truncate text-sm font-semibold">{conversation.otherUserName}</h2>
          <p className="text-xs text-muted-foreground">Matched on RePair</p>
        </div>
        <span className="ml-auto flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <span className="size-1.5 rounded-full bg-primary" />
          Secure handover chat
        </span>
      </header>

      <DeviceCard conversation={conversation} />
      <HandoverBar
        conversation={conversation}
        matchId={matchId}
        userId={userId}
        onChanged={loadConversation}
      />

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5 sm:px-8">
        <div className="mx-auto flex max-w-2xl flex-col gap-2">
          <div className="mb-3 text-center">
            <span className="rounded-full bg-white px-3 py-1 text-[11px] text-muted-foreground shadow-sm">
              Your RePair conversation
            </span>
          </div>
          {conversation.messages.map((message, index) => {
            const label = dateLabel(message.createdAt);
            const showDate =
              index === 0 || label !== dateLabel(conversation.messages[index - 1].createdAt);
            const ownMessage = message.senderId === userId;
            return (
              <div key={message.id}>
                {showDate && (
                  <p className="my-3 text-center text-[11px] font-medium text-muted-foreground">{label}</p>
                )}
                {message.senderId === null ? (
                  <div className="mx-auto my-2 max-w-md rounded-xl border border-border bg-white/80 px-4 py-3 text-center text-xs leading-5 text-muted-foreground">
                    {message.content}
                  </div>
                ) : (
                  <div className={cn("flex", ownMessage ? "justify-end" : "justify-start")}>
                    <div className={cn("max-w-[82%] sm:max-w-[70%]", ownMessage && "items-end")}>
                      {!ownMessage && (
                        <p className="mb-1 ml-1 text-[11px] font-medium text-muted-foreground">
                          {message.senderName ?? conversation.otherUserName}
                        </p>
                      )}
                      <div
                        className={cn(
                          "rounded-3xl px-4 py-2.5 text-sm leading-6 shadow-xs",
                          ownMessage
                            ? "rounded-br-md bg-primary shadow-sm shadow-primary/25 text-white"
                            : "rounded-bl-md border border-border bg-white text-foreground",
                        )}
                      >
                        {message.content}
                      </div>
                      <p className={cn("mt-1 flex items-center gap-1 text-[10px] text-muted-foreground", ownMessage && "justify-end")}>
                        {timeLabel(message.createdAt)}
                        {ownMessage && <CheckCheck className="size-3 text-link" />}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
          <div ref={bottomRef} />
        </div>
      </div>

      <div className="shrink-0 border-t bg-white px-4 py-3 sm:px-6">
        {error && <p role="alert" className="mx-auto mb-2 max-w-2xl text-xs text-destructive">{error}</p>}
        <form onSubmit={sendMessage} className="mx-auto flex max-w-2xl items-end gap-2">
          <label htmlFor="chat-message" className="sr-only">Write a message</label>
          <textarea
            id="chat-message"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                event.currentTarget.form?.requestSubmit();
              }
            }}
            rows={1}
            maxLength={2000}
            placeholder={`Message ${conversation.otherUserName}…`}
            className="max-h-28 min-h-11 flex-1 resize-y rounded-3xl border border-input bg-muted/50 px-4 py-3 text-sm outline-none transition focus:border-ring/60 focus:bg-background focus:ring-4 focus:ring-ring/15"
          />
          <button
            type="submit"
            disabled={!draft.trim() || sending}
            aria-label="Send message"
            className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary shadow-sm shadow-primary/25 text-white transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary/40 disabled:shadow-none"
          >
            <Send className="size-4" />
          </button>
        </form>
        <p className="mx-auto mt-2 max-w-2xl text-[10px] text-muted-foreground">
          Arrange handover in a public place. Press Enter to send · Shift + Enter for a new line.
        </p>
      </div>
    </section>
  );
}

export function MessagesView({ selectedMatchId }: { selectedMatchId?: string }) {
  const { ready, user } = useCurrentUser();
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchConversations = useCallback(async () => {
    if (!user) return [];
    const response = await fetch(`/api/messages?userId=${encodeURIComponent(user.id)}`, {
      cache: "no-store",
    });
    const data = await readJson<{ conversations: ConversationSummary[] }>(
      response,
      "Couldn't load your conversations.",
    );
    return data.conversations;
  }, [user]);

  useEffect(() => {
    if (!ready || !user) return;
    let cancelled = false;
    const handleSuccess = (items: ConversationSummary[]) => {
      if (cancelled) return;
      setConversations(items);
      setError(null);
      setLoading(false);
    };
    const handleError = (err: unknown) => {
      if (cancelled) return;
      setError(err instanceof Error ? err.message : "Couldn't load your conversations.");
      setLoading(false);
    };
    const timer = window.setInterval(() => {
      void fetchConversations().then(handleSuccess).catch(handleError);
    }, 2000);
    void fetchConversations().then(handleSuccess).catch(handleError);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [fetchConversations, ready, user]);

  const handleConversationUpdate = useCallback((conversation: ConversationDetails) => {
    setConversations((current) => {
      const summary: ConversationSummary = {
        id: conversation.id,
        otherUserId: conversation.otherUserId,
        otherUserName: conversation.otherUserName,
        role: conversation.role,
        listingTitle: conversation.listingTitle,
        category: conversation.category,
        grade: conversation.grade,
        imageUrl: conversation.imageUrl,
        handoverPlace: conversation.handoverPlace,
        availability: conversation.availability,
        listingStatus: conversation.listingStatus,
        matchStatus: conversation.matchStatus,
        latestMessage: conversation.latestMessage,
        latestMessageAt: conversation.latestMessageAt,
        latestSenderId: conversation.latestSenderId,
      };
      return [summary, ...current.filter((item) => item.id !== summary.id)];
    });
  }, []);

  if (!ready) return <div className="flex-1" />;
  if (!user) {
    return (
      <div className="flex flex-1 items-center justify-center p-8 text-center text-sm text-muted-foreground">
        Choose a user to view messages.
      </div>
    );
  }

  const selectedConversation = selectedMatchId
    ? conversations.find((conversation) => conversation.id === selectedMatchId)
    : undefined;

  return (
    <div className="flex min-h-[calc(100dvh-7.5rem)] flex-1 justify-center bg-muted/40 p-0 md:px-6 md:py-6">
      <div className="flex min-h-0 w-full max-w-6xl overflow-hidden border-y bg-white shadow-xl shadow-foreground/[0.04] md:rounded-3xl md:border">
        <ConversationList
          conversations={conversations}
          selectedMatchId={selectedMatchId}
          userId={user.id}
          loading={loading}
          error={error}
        />
        {selectedMatchId && user ? (
          <MessageThread
            key={`${selectedMatchId}:${user.id}`}
            matchId={selectedMatchId}
            userId={user.id}
            onConversationUpdate={handleConversationUpdate}
          />
        ) : (
          <div className="hidden flex-1 flex-col items-center justify-center bg-muted/30 p-8 text-center md:flex">
            <span className="flex size-16 items-center justify-center rounded-full bg-accent text-accent-foreground">
              <MessageCircle className="size-7" />
            </span>
            <h2 className="mt-5 text-lg font-semibold">Your conversations</h2>
            <p className="mt-1 max-w-xs text-sm leading-6 text-muted-foreground">
              Choose a chat to coordinate a device handover, or come back when a match is made.
            </p>
          </div>
        )}
        {selectedMatchId && !selectedConversation && !loading && !error && (
          <div className="sr-only" aria-live="polite">Loading selected conversation.</div>
        )}
      </div>
    </div>
  );
}
