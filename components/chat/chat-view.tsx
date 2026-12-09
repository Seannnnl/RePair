"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUp, Camera, HandHeart, Plus, Recycle, Sparkles, Wrench } from "lucide-react";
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
  { fileName: "laptop", emoji: "💻", label: "An old laptop", hint: "Give it away" },
  { fileName: "cracked-phone", emoji: "📱", label: "A phone with a cracked screen", hint: "Repair or re-home" },
  { fileName: "swollen-battery-phone", emoji: "🔋", label: "A phone with a swollen battery", hint: "Safe disposal" },
  { fileName: "rice-cooker", emoji: "🍚", label: "A broken rice cooker", hint: "Recycle it right" },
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
    const sample = SAMPLES.find((x) => x.fileName === fileName);
    void send(
      { type: "photo", imageUrl: null, fileName },
      { id: crypto.randomUUID(), role: "user", text: `${sample ? `${sample.emoji} ` : ""}${label} (sample)` },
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
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col">
      {messages.length > 0 && (
        <div className="flex items-center justify-between px-4 pt-5 md:px-6">
          <p className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
            <span className="size-2 rounded-full bg-primary shadow-[0_0_0_3px] shadow-primary/15" />
            RePair assistant
          </p>
          <Button variant="outline" size="sm" className="rounded-full px-3" onClick={newChat} disabled={!!busy}>
            <Plus /> New chat
          </Button>
        </div>
      )}

      <div className="flex-1 space-y-5 px-4 py-5 md:px-6">
        {messages.length === 0 ? (
          <EmptyState onUpload={() => fileRef.current?.click()} onSample={sendSample} busy={!!busy} />
        ) : (
          messages.map((m) => <Bubble key={m.id} message={m} />)
        )}

        {activeReplies.length > 0 && (
          <div className="flex flex-wrap gap-2 pl-11">
            {activeReplies.map((r) => (
              <button
                key={r.value + r.label}
                type="button"
                onClick={() => sendReply(r)}
                className="cursor-pointer rounded-full border border-accent-foreground/20 bg-accent px-4 py-2 text-sm font-medium text-accent-foreground transition-all hover:-translate-y-px hover:border-accent-foreground/40 hover:shadow-sm focus-visible:ring-4 focus-visible:ring-ring/20 focus-visible:outline-none"
              >
                {r.label}
              </button>
            ))}
          </div>
        )}

        {busy && (
          <div className="flex items-center gap-3">
            <AssistantAvatar />
            <div className="flex items-center gap-3 rounded-2xl rounded-tl-md border bg-card px-4 py-3 shadow-xs">
              <span className="flex gap-1" aria-hidden>
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    className="size-1.5 rounded-full bg-link"
                    style={{ animation: `typing-dot 1.2s ${i * 0.15}s infinite ease-in-out` }}
                  />
                ))}
              </span>
              <span className="text-sm text-muted-foreground">
                {busy === "photo" ? "Looking at your photo…" : "Thinking…"}
              </span>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendText();
        }}
        className="sticky bottom-16 bg-gradient-to-t from-background via-background to-background/0 px-4 pt-4 pb-4 md:bottom-0 md:px-6 md:pb-6"
      >
        <div className="flex items-center gap-1.5 rounded-full border bg-background p-1.5 shadow-lg shadow-foreground/5 transition-shadow focus-within:border-ring/50 focus-within:ring-4 focus-within:ring-ring/10">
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
          variant="ghost"
          size="icon-lg"
          className="rounded-full text-muted-foreground hover:bg-accent hover:text-accent-foreground"
          aria-label="Upload a photo"
          onClick={() => fileRef.current?.click()}
          disabled={!!busy}
        >
          <Camera className="size-5" />
        </Button>
        <Input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={placeholder}
          aria-label="Message"
          className="h-10 border-0 bg-transparent px-1 shadow-none focus-visible:ring-0"
          maxLength={500}
        />
        <Button type="submit" size="icon-lg" className="rounded-full" aria-label="Send" disabled={!!busy || !draft.trim()}>
          <ArrowUp className="size-5" />
        </Button>
        </div>
      </form>
    </div>
  );
}

const ROUTES = [
  { icon: HandHeart, label: "Re-home", text: "Matched with someone who needs it" },
  { icon: Wrench, label: "Repair", text: "Fair prices and shops near you" },
  { icon: Recycle, label: "Recycle", text: "The right bin, the safe way" },
];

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
    <div className="hero-glow -mx-4 -mt-5 flex flex-col items-center px-4 pt-14 pb-6 text-center md:-mx-6 md:pt-20">
      <span className="inline-flex items-center gap-1.5 rounded-full border border-accent-foreground/15 bg-background/80 px-3 py-1 text-xs font-medium text-accent-foreground shadow-xs backdrop-blur">
        <Sparkles className="size-3.5" /> AI-powered device check
      </span>
      <h1 className="mt-5 max-w-xl text-4xl font-semibold tracking-tight text-balance md:text-5xl">
        Give your old tech a{" "}
        <span className="brand-gradient bg-clip-text text-transparent">second life</span>
      </h1>
      <p className="mt-4 max-w-md text-base text-pretty text-muted-foreground md:text-lg">
        Snap a photo of any device. We&apos;ll check it, then help you pass it on, fix it or recycle it.
      </p>
      <Button size="lg" className="mt-8 rounded-full px-7" onClick={onUpload} disabled={busy}>
        <Camera className="size-5" /> Upload a photo
      </Button>

      <div className="mt-12 w-full max-w-2xl">
        <p className="mb-3 text-xs font-medium tracking-wide text-muted-foreground uppercase">Or try a sample</p>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {SAMPLES.map((s) => (
            <button
              key={s.fileName}
              type="button"
              onClick={() => onSample(s.fileName, s.label)}
              disabled={busy}
              className="group flex cursor-pointer flex-col items-start gap-3 rounded-2xl border bg-card p-4 text-left shadow-xs transition-all hover:-translate-y-0.5 hover:border-accent-foreground/25 hover:shadow-md focus-visible:ring-4 focus-visible:ring-ring/20 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50"
            >
              <span className="flex size-10 items-center justify-center rounded-xl bg-muted text-xl transition-colors group-hover:bg-accent">
                {s.emoji}
              </span>
              <span>
                <span className="block text-sm leading-snug font-medium">{s.label}</span>
                <span className="mt-1 block text-xs text-muted-foreground">{s.hint}</span>
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="mt-10 grid w-full max-w-2xl gap-3 text-left sm:grid-cols-3">
        {ROUTES.map(({ icon: Icon, label, text }) => (
          <div key={label} className="flex items-start gap-3 rounded-2xl p-2">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
              <Icon className="size-4" />
            </span>
            <span>
              <span className="block text-sm font-semibold">{label}</span>
              <span className="block text-xs text-muted-foreground">{text}</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function AssistantAvatar() {
  return (
    <span className="brand-gradient flex size-8 shrink-0 items-center justify-center rounded-full text-white shadow-sm" aria-hidden>
      <Sparkles className="size-4" />
    </span>
  );
}

function Bubble({ message }: { message: ChatMessage }) {
  if (message.role === "user") {
    return (
      <div className="flex flex-col items-end gap-1">
        {message.imageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={message.imageUrl} alt="Your photo" className="max-h-64 max-w-[70%] rounded-3xl rounded-br-md border object-cover shadow-sm" />
        )}
        {message.text && (
          <div className="max-w-[80%] rounded-3xl rounded-br-md bg-primary px-4 py-2.5 text-[0.935rem] leading-relaxed text-primary-foreground shadow-sm shadow-primary/20">
            {message.text}
          </div>
        )}
        {!message.imageUrl && !message.text && (
          <div className="rounded-3xl rounded-br-md bg-muted px-4 py-2.5 text-sm text-muted-foreground">📷 Photo</div>
        )}
      </div>
    );
  }
  return (
    <div className="flex gap-3">
      <AssistantAvatar />
      <div className={cn("flex min-w-0 max-w-[85%] flex-1 flex-col items-start gap-2.5")}>
        {message.text && (
          <div className="rounded-3xl rounded-tl-md border bg-card px-4 py-2.5 text-[0.935rem] leading-relaxed shadow-xs">
            <RichText text={message.text} />
          </div>
        )}
        {message.card && <ChatCard card={message.card} />}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Photos: shrink in the browser, then upload to Supabase Storage
// ---------------------------------------------------------------------------

// 1568 px is the largest size Claude looks at without scaling down, so labels,
// logos and hairline cracks stay readable.
async function shrinkImage(file: File, maxSide = 1568): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Couldn't read the photo"))), "image/jpeg", 0.85),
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
