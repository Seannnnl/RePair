"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { HandHeart, Map as MapIcon, MessagesSquare, Sparkles, type LucideIcon } from "lucide-react";
import { Logo } from "@/components/logo";
import { NamePrompt } from "@/components/name-prompt";
import { setCurrentUser, useCurrentUser } from "@/lib/current-user";
import { DEMO_USERS, isDemoUser } from "@/lib/demo-users";
import { cn } from "@/lib/utils";

// App shell: Chat · Map · Requests as a bottom tab bar on
// mobile and links in the top bar on desktop, plus a Messages icon and the
// "Switch user" menu in the header.

const TABS: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/", label: "Chat", icon: Sparkles },
  { href: "/map", label: "Map", icon: MapIcon },
  { href: "/requests", label: "Requests", icon: HandHeart },
];

const NEW_USER = "__new__";

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { ready, user } = useCurrentUser();
  const [addingUser, setAddingUser] = useState(false);

  // First server render: we don't know the user yet, so show an empty page.
  if (!ready) return <div className="flex-1" />;

  // First visit: ask for a name before anything else.
  if (!user) return <NamePrompt />;

  function handleSwitch(value: string) {
    if (value === NEW_USER) {
      setAddingUser(true);
      return;
    }
    const demo = DEMO_USERS.find((u) => u.id === value);
    if (demo) setCurrentUser({ id: demo.id, name: demo.name });
  }

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-border/70 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4 md:px-6">
          <Link href="/" aria-label="RePair home">
            <Logo />
          </Link>

          {/* Desktop: tabs in the top bar */}
          <nav className="hidden items-center gap-1 rounded-full bg-muted/70 p-1 md:flex">
            {TABS.map((tab) => (
              <Link
                key={tab.href}
                href={tab.href}
                className={cn(
                  "rounded-full px-4 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground",
                  isActive(pathname, tab.href) && "bg-background text-accent-foreground shadow-sm",
                )}
              >
                {tab.label}
              </Link>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-2">
            <Link
              href="/messages"
              aria-label="Messages"
              className={cn(
                "flex size-10 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground",
                isActive(pathname, "/messages") && "bg-accent text-accent-foreground",
              )}
            >
              <MessagesSquare className="size-5" />
            </Link>

            <label htmlFor="switch-user" className="sr-only">
              Switch user
            </label>
            <select
              id="switch-user"
              value={user.id}
              onChange={(e) => handleSwitch(e.target.value)}
              className="h-10 max-w-44 cursor-pointer rounded-full border bg-background pr-8 pl-4 text-sm font-medium shadow-xs transition-colors outline-none hover:border-accent-foreground/25 focus-visible:ring-4 focus-visible:ring-ring/15"
            >
              {DEMO_USERS.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.role})
                </option>
              ))}
              {!isDemoUser(user.id) && <option value={user.id}>{user.name}</option>}
              <option value={NEW_USER}>+ New user…</option>
            </select>
          </div>
        </div>
      </header>

      <main className="flex flex-1 flex-col pb-16 md:pb-0">
        {addingUser ? <NamePrompt onClose={() => setAddingUser(false)} /> : children}
      </main>

      {/* Mobile: bottom tab bar */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border/70 bg-background/85 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden">
        <div className="grid h-16 grid-cols-3">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={cn(
                  "group flex flex-col items-center justify-center gap-1 text-[11px] font-medium text-muted-foreground transition-colors",
                  isActive(pathname, tab.href) && "text-accent-foreground",
                )}
              >
                <span
                  className={cn(
                    "flex h-7 w-12 items-center justify-center rounded-full transition-colors",
                    isActive(pathname, tab.href) && "bg-accent",
                  )}
                >
                  <Icon className="size-5" />
                </span>
                {tab.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}