"use client";

import { useState } from "react";
import { Send } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";

type Thread = {
  id: string;
  author: string;
  initials: string;
  time: string;
  body: string;
};

const initialThreads: Thread[] = [
  {
    id: "1",
    author: "Jamie",
    initials: "JM",
    time: "2h ago",
    body: "Could we get a worked example of attention masks for padding tokens?",
  },
  {
    id: "2",
    author: "Instructor",
    initials: "PS",
    time: "1h ago",
    body: "Yes — I will attach a short notebook to the resources tab after this week’s live session.",
  },
];

export function DiscussionThread() {
  const [items, setItems] = useState<Thread[]>(initialThreads);
  const [draft, setDraft] = useState("");

  function post() {
    const body = draft.trim();
    if (!body) return;
    setItems((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        author: "You",
        initials: "YO",
        time: "Just now",
        body,
      },
    ]);
    setDraft("");
  }

  return (
    <div className="space-y-4">
      <ScrollArea className="h-[min(360px,50vh)] rounded-card border border-slate-800 bg-navy-900/40 p-4">
        <div className="space-y-4 pr-3">
          {items.map((t) => (
            <div key={t.id} className="flex gap-3">
              <Avatar className="h-9 w-9 border border-slate-700">
                <AvatarFallback className="bg-indigo-600 text-xs text-white">
                  {t.initials}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline gap-2">
                  <span className="text-sm font-semibold text-slate-100">
                    {t.author}
                  </span>
                  <span className="text-xs text-slate-500">{t.time}</span>
                </div>
                <p className="mt-1 text-sm leading-relaxed text-slate-300">{t.body}</p>
              </div>
            </div>
          ))}
        </div>
      </ScrollArea>
      <Separator className="bg-slate-800" />
      <div className="flex gap-2">
        <Input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Add to the discussion…"
          className="rounded-button border-slate-700 bg-navy-900 text-slate-100 placeholder:text-slate-500"
          onKeyDown={(e) => {
            if (e.key === "Enter") post();
          }}
        />
        <Button
          type="button"
          onClick={post}
          className="rounded-button bg-indigo-500 hover:bg-indigo-400"
        >
          <Send className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
