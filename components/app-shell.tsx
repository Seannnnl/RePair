"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { HandHeart, Map as MapIcon, MessagesSquare, Sparkles, type LucideIcon } from "lucide-react";
import { NamePrompt } from "@/components/name-prompt";
import { setCurrentUser, useCurrentUser } from "@/lib/current-user";
import { DEMO_USERS, isDemoUser } from "@/lib/demo-users";
import { cn } from "@/lib/utils";

// App shell (task 0.4, SPEC §4): Chat · Map · Requests as a bottom tab bar on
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
      <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-5xl items-center gap-4 px-4">
          <Link href="/" className="text-lg font-bold tracking-tight">
            RePair
          </Link>

          {/* Desktop: tabs in the top bar */}
          <nav className="hidden items-center gap-1 md:flex">
            {TABS.map((tab) => (
              <Link
                key={tab.href}
                href={tab.href}
                className={cn(
                  "rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground hover:text-foreground",
                  isActive(pathname, tab.href) && "bg-muted text-foreground",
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
                "rounded-md p-2 text-muted-foreground hover:text-foreground",
                isActive(pathname, "/messages") && "bg-muted text-foreground",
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
              className="h-9 max-w-40 rounded-md border bg-background px-2 text-sm"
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
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t bg-background md:hidden">
        <div className="grid h-16 grid-cols-3">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={cn(
                  "flex flex-col items-center justify-center gap-1 text-xs text-muted-foreground",
                  isActive(pathname, tab.href) && "font-medium text-foreground",
                )}
              >
                <Icon className="size-5" />
                {tab.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}