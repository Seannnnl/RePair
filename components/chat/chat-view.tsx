"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, Loader2, Plus, SendHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ChatCard } from "@/components/chat/cards";
import { RichText } from "@/components/chat/rich-text";
import { useCurrentUser } from "@/lib/current-user";
import {
  initialChatState,
  type ChatEvent,
  type ChatMessage,
  type ChatResponse,
  type ChatState,
  type Reply,
} from "@/lib/chat/types";
import { cn } from "@/lib/utils";

// The device chat on the home page (SPEC §4.1). Each turn goes to
// POST /api/chat with the chat state; the reply is AI messages with cards
// and answer buttons. The chat is kept in localStorage per user, so it
// survives a trip to the map or Messages and back.

const SAMPLES = [
  { fileName: "laptop", label: "💻 An old laptop" },
  { fileName: "cracked-phone", label: "📱 A phone with a cracked screen" },
  { fileName: "swollen-battery-phone", label: "🔋 A phone with a swollen battery" },
  { fileName: "rice-cooker", label: "🍚 A broken rice cooker" },
];

interface Saved {
  messages: ChatMessage[];
  state: ChatState;
}

const storageKey = (userId: string) => `repair.chat.${userId}`;

function load(userId: string): Saved {
  try {
    const raw = window.localStorage.getItem(storageKey(userId));
    if (raw) return JSON.parse(raw) as Saved;
  } catch {
    // ignore: start fresh
  }
  return { messages: [], state: initialChatState() };
}

function save(userId: string, data: Saved) {
  try {
    window.localStorage.setItem(storageKey(userId), JSON.stringify(data));
  } catch {
    // storage full or blocked: the chat still works, it just won't be remembered
  }
}

export function ChatView() {
  const { user } = useCurrentUser();
  if (!user) return null;
  return <Chat key={user.id} userId={user.id} />;
}

function Chat({ userId }: { userId: string }) {
  const [{ messages, state }, setChat] = useState<Saved>(() => load(userId));
  const [busy, setBusy] = useState<"photo" | "reply" | null>(null);
  const [draft, setDraft] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => save(userId, { messages, state }), [userId, messages, state]);
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, busy]);

  const last = [...messages].reverse().find((m) => m.role === "assistant");
  const lastIsAssistant = messages.length > 0 && messages[messages.length - 1].role === "assistant";
  const activeReplies = lastIsAssistant && !busy ? (last?.replies ?? []) : [];

  async function send(event: ChatEvent, bubble: ChatMessage) {
    setChat((c) => ({ ...c, messages: [...c.messages, bubble] }));
    setBusy(event.type === "photo" ? "photo" : "reply");
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, state: event.type === "photo" ? null : state, event }),
      });
      const data = (await res.json().catch(() => null)) as (ChatResponse & { error?: string }) | null;
      if (!res.ok || !data?.messages) throw new Error(data?.error ?? "Something went wrong.");
      setChat((c) => ({ messages: [...c.messages, ...data.messages], state: data.state }));
    } catch (err) {
      const text = err instanceof Error ? err.message : "Something went wrong.";
      setChat((c) => ({
        ...c,
        messages: [
          ...c.messages,
          {
            id: crypto.randomUUID(),
            role: "assistant",
            text: `Sorry, I couldn't reply (${text}). Please try again.`,
            replies: last?.replies,
            expectsText: last?.expectsText,
            placeholder: last?.placeholder,
          },
        ],
      }));
    } finally {
      setBusy(null);
    }
  }

  function sendReply(reply: Reply) {
    void send(
      { type: "reply", value: reply.value, label: reply.label },
      { id: crypto.randomUUID(), role: "user", text: reply.label },
    );
  }

  function sendText() {
    const text = draft.trim();
    if (!text || busy) return;
    setDraft("");
    void send({ type: "text", text }, { id: crypto.randomUUID(), role: "user", text });
  }

  function sendSample(fileName: string, label: string) {
    void send(
      { type: "photo", imageUrl: null, fileName },
      { id: crypto.randomUUID(), role: "user", text: `${label} (sample)` },
    );
  }

  async function sendPhoto(file: File) {
    setBusy("photo");
    let imageUrl: string | null = null;
    try {
      const small = await shrinkImage(file);
      imageUrl = await uploadPhoto(small).catch(() => blobToDataUrl(small));
    } catch {
      imageUrl = null;
    }
    setBusy(null);
    void send(
      { type: "photo", imageUrl, fileName: file.name },
      { id: crypto.randomUUID(), role: "user", text: "", imageUrl },
    );
  }

  function newChat() {
    setChat({ messages: [], state: initialChatState() });
    setDraft("");
  }

  const placeholder = lastIsAssistant && last?.expectsText ? (last.placeholder ?? "Type a reply…") : "Type a message…";

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col">
      {messages.length > 0 && (
        <div className="flex justify-end px-4 pt-3">
          <Button variant="outline" size="sm" onClick={newChat} disabled={!!busy}>
            <Plus /> New chat
          </Button>
        </div>
      )}

      <div className="flex-1 space-y-4 px-4 py-4">
        {messages.length === 0 ? (
          <EmptyState onUpload={() => fileRef.current?.click()} onSample={sendSample} busy={!!busy} />
        ) : (
          messages.map((m) => <Bubble key={m.id} message={m} />)
        )}

        {activeReplies.length > 0 && (
          <div className="flex flex-wrap gap-2 pl-1">
            {activeReplies.map((r) => (
              <Button key={r.value + r.label} variant="outline" className="h-auto rounded-full py-1.5" onClick={() => sendReply(r)}>
                {r.label}
              </Button>
            ))}
          </div>
        )}

        {busy && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" />
            {busy === "photo" ? "Looking at your photo…" : "Thinking…"}
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendText();
        }}
        className="sticky bottom-16 flex items-center gap-2 border-t bg-background px-4 py-3 md:bottom-0"
      >
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) void sendPhoto(file);
          }}
        />
        <Button
          type="button"
          variant="outline"
          size="icon-lg"
          aria-label="Upload a photo"
          onClick={() => fileRef.current?.click()}
          disabled={!!busy}
        >
          <Camera />
        </Button>
        <Input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={placeholder}
          className="h-9"
          maxLength={500}
        />
        <Button type="submit" size="icon-lg" aria-label="Send" disabled={!!busy || !draft.trim()}>
          <SendHorizontal />
        </Button>
      </form>
    </div>
  );
}

function EmptyState({
  onUpload,
  onSample,
  busy,
}: {
  onUpload: () => void;
  onSample: (fileName: string, label: string) => void;
  busy: boolean;
}) {
  return (
    <div className="flex flex-col items-center gap-5 py-10 text-center">
      <h1 className="text-3xl font-bold tracking-tight">RePair</h1>
      <p className="max-w-sm text-muted-foreground">
        Got an old device? Snap a photo and we&apos;ll find it a new home.
      </p>
      <Button size="lg" className="h-11 px-5 text-base" onClick={onUpload} disabled={busy}>
        <Camera /> Upload photo
      </Button>
      <div className="space-y-2">
        <p className="text-xs text-muted-foreground">Or try a sample</p>
        <div className="flex flex-wrap justify-center gap-2">
          {SAMPLES.map((s) => (
            <Button
              key={s.fileName}
              variant="outline"
              className="h-auto rounded-full py-1.5"
              onClick={() => onSample(s.fileName, s.label)}
              disabled={busy}
            >
              {s.label}
            </Button>
          ))}
        </div>
      </div>
    </div>
  );
}

function Bubble({ message }: { message: ChatMessage }) {
  if (message.role === "user") {
    return (
      <div className="flex flex-col items-end gap-1">
        {message.imageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={message.imageUrl} alt="Your photo" className="max-h-60 max-w-[75%] rounded-2xl object-cover" />
        )}
        {message.text && (
          <div className="max-w-[80%] rounded-2xl rounded-br-sm bg-primary px-3.5 py-2 text-sm text-primary-foreground">
            {message.text}
          </div>
        )}
        {!message.imageUrl && !message.text && (
          <div className="rounded-2xl bg-muted px-3.5 py-2 text-sm text-muted-foreground">📷 Photo</div>
        )}
      </div>
    );
  }
  return (
    <div className={cn("flex max-w-[90%] flex-col items-start gap-2")}>
      {message.text && (
        <div className="rounded-2xl rounded-bl-sm bg-muted px-3.5 py-2 text-sm">
          <RichText text={message.text} />
        </div>
      )}
      {message.card && <ChatCard card={message.card} />}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Photos: shrink in the browser, then upload to Supabase Storage
// ---------------------------------------------------------------------------

async function shrinkImage(file: File, maxSide = 1024): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Couldn't read the photo"))), "image/jpeg", 0.8),
  );
}

async function uploadPhoto(blob: Blob): Promise<string> {
  const form = new FormData();
  form.append("file", new File([blob], "photo.jpg", { type: "image/jpeg" }));
  const res = await fetch("/api/uploads", { method: "POST", body: form });
  const data = (await res.json().catch(() => null)) as { url?: string } | null;
  if (!res.ok || !data?.url) throw new Error("Upload failed");
  return data.url;
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}
