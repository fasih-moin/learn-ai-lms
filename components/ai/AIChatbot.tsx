"use client";

import { useState } from "react";
import { MessageCircle, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

type ChatMessage = { role: "user" | "assistant"; text: string };

const seed: ChatMessage[] = [
  {
    role: "assistant",
    text: "Hi! I can explain concepts from this lesson or suggest review steps.",
  },
];

export function AIChatbot() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(seed);
  const [draft, setDraft] = useState("");

  function send() {
    const t = draft.trim();
    if (!t) return;
    setDraft("");
    setMessages((m) => [
      ...m,
      { role: "user", text: t },
      {
        role: "assistant",
        text: "This is a UI preview. Connect `/api/ai/*` or your tutor endpoint to stream real replies.",
      },
    ]);
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button
          type="button"
          className="fixed bottom-6 right-6 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-indigo-500 text-white shadow-lg shadow-indigo-900/30 transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 md:bottom-8 md:right-8"
          aria-label="Open AI assistant"
        >
          <MessageCircle className="h-6 w-6" />
        </button>
      </SheetTrigger>
      <SheetContent className="flex h-full max-h-screen flex-col sm:max-w-md">
        <SheetHeader>
          <SheetTitle className="font-jakarta">Lesson assistant</SheetTitle>
          <SheetDescription>
            Ask questions about this lesson. Wire to Claude when you are ready.
          </SheetDescription>
        </SheetHeader>
        <ScrollArea className="mt-4 flex-1 pr-3">
          <div className="space-y-3 pb-4">
            {messages.map((msg, i) => (
              <div
                key={i}
                className={
                  msg.role === "user"
                    ? "ml-8 rounded-card bg-indigo-500 px-3 py-2 text-sm text-white"
                    : "mr-6 rounded-card border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800"
                }
              >
                {msg.text}
              </div>
            ))}
          </div>
        </ScrollArea>
        <div className="mt-4 flex gap-2 border-t border-slate-100 pt-4">
          <Input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Ask about this lesson…"
            className="rounded-button"
            onKeyDown={(e) => {
              if (e.key === "Enter") send();
            }}
          />
          <Button
            type="button"
            className="rounded-button bg-indigo-500 hover:bg-indigo-400"
            onClick={send}
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
