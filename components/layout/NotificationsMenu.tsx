"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Bell } from "lucide-react";
import { nextApi } from "@/lib/api";
import { timeAgo } from "@/lib/format";
import type { Notification } from "@/lib/types";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type Payload = { notifications: Notification[]; unreadCount: number };

const POLL_MS = 60_000;

export function NotificationsMenu() {
  const [items, setItems] = useState<Notification[]>([]);
  const [unread, setUnread] = useState(0);
  const [loaded, setLoaded] = useState(false);

  const load = useCallback(async () => {
    try {
      const { data } = await nextApi.get<Payload>("/api/lms/notifications");
      setItems(data.notifications);
      setUnread(data.unreadCount);
    } catch {
      // Keep whatever we last showed; the bell is not worth an error banner.
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    void load();
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") void load();
    }, POLL_MS);
    return () => window.clearInterval(id);
  }, [load]);

  async function markAllRead() {
    if (unread === 0) return;
    setUnread(0);
    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
    try {
      await nextApi.post("/api/lms/notifications/read", {});
    } catch {
      void load();
    }
  }

  return (
    <DropdownMenu
      onOpenChange={(open) => {
        // Mark read when the menu closes, so unread dots are visible while open.
        if (!open) void markAllRead();
      }}
    >
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="h-5 w-5 text-slate-600" />
          {unread > 0 ? (
            <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-indigo-500 px-1 text-[10px] font-semibold text-white">
              {unread > 9 ? "9+" : unread}
            </span>
          ) : null}
          <span className="sr-only">
            Notifications{unread > 0 ? ` (${unread} unread)` : ""}
          </span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="max-h-[70vh] w-80 overflow-y-auto">
        <DropdownMenuLabel>Notifications</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {items.length === 0 ? (
          <p className="px-2 py-6 text-center text-sm text-slate-500">
            {loaded ? "You're all caught up." : "Loading…"}
          </p>
        ) : (
          items.map((n) => {
            const body = (
              <>
                <span className="flex items-start gap-2 text-sm text-navy-900">
                  {!n.isRead ? (
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-indigo-500" />
                  ) : null}
                  {n.message}
                </span>
                <span className="text-xs text-slate-500">{timeAgo(n.createdAt)}</span>
              </>
            );
            const className =
              "flex flex-col items-start gap-1 whitespace-normal py-3";
            return n.link ? (
              <DropdownMenuItem key={n.id} asChild className={`${className} cursor-pointer`}>
                <Link href={n.link}>{body}</Link>
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem key={n.id} className={`${className} cursor-default`}>
                {body}
              </DropdownMenuItem>
            );
          })
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
