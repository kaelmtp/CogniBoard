"use client";

import { FormEvent, useState } from "react";
import type { AiChatResponse } from "@/lib/aiApi";
import type { BoardData } from "@/lib/kanban";

type ChatEntry = {
  id: string;
  role: "user" | "assistant";
  content: string;
  summary?: string | null;
};

type AiChatSidebarProps = {
  onSendMessage: (message: string) => Promise<AiChatResponse>;
  onBoardUpdate?: (board: BoardData) => void;
};

export const AiChatSidebar = ({
  onSendMessage,
  onBoardUpdate,
}: AiChatSidebarProps) => {
  const [messages, setMessages] = useState<ChatEntry[]>([]);
  const [draft, setDraft] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextMessage = draft.trim();
    if (!nextMessage || isSending) {
      return;
    }

    setDraft("");
    setError(null);
    setIsSending(true);
    const userEntry: ChatEntry = {
      id: `user-${Date.now()}`,
      role: "user",
      content: nextMessage,
    };
    setMessages((current) => [...current, userEntry]);

    try {
      const response = await onSendMessage(nextMessage);
      if (response.board) {
        onBoardUpdate?.(response.board);
      }
      setMessages((current) => [
        ...current,
        {
          id: `assistant-${Date.now()}`,
          role: "assistant",
          content: response.message,
          summary: response.changeSummary,
        },
      ]);
    } catch {
      setError("Unable to reach AI. Try again.");
    } finally {
      setIsSending(false);
    }
  };

  return (
    <aside className="flex min-h-[520px] flex-col rounded-3xl border border-[var(--stroke)] bg-[var(--surface-strong)] p-5 shadow-[var(--shadow)]">
      <div className="border-b border-[var(--stroke)] pb-4">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[var(--gray-text)]">
          AI Assistant
        </p>
        <h2 className="mt-2 font-display text-2xl font-semibold text-[var(--navy-dark)]">
          Board chat
        </h2>
      </div>

      <div
        className="mt-4 flex flex-1 flex-col gap-3 overflow-y-auto pr-1"
        aria-live="polite"
      >
        {messages.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--stroke)] bg-[var(--surface)] p-4 text-sm leading-6 text-[var(--gray-text)]">
            No messages yet.
          </div>
        ) : (
          messages.map((message) => (
            <div
              key={message.id}
              className={
                message.role === "user"
                  ? "ml-6 rounded-2xl bg-[var(--primary-blue)] px-4 py-3 text-sm leading-6 text-white"
                  : "mr-6 rounded-2xl border border-[var(--stroke)] bg-white px-4 py-3 text-sm leading-6 text-[var(--navy-dark)]"
              }
            >
              <p>{message.content}</p>
              {message.summary && (
                <p className="mt-2 border-t border-[var(--stroke)] pt-2 text-xs font-semibold uppercase tracking-wide text-[var(--secondary-purple)]">
                  {message.summary}
                </p>
              )}
            </div>
          ))
        )}
        {isSending && (
          <p className="text-sm font-semibold text-[var(--gray-text)]">
            AI is thinking
          </p>
        )}
        {error && (
          <p className="text-sm font-semibold text-[var(--secondary-purple)]">
            {error}
          </p>
        )}
      </div>

      <form className="mt-4 flex flex-col gap-3" onSubmit={handleSubmit}>
        <label
          htmlFor="ai-message"
          className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--gray-text)]"
        >
          Message AI
        </label>
        <textarea
          id="ai-message"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          rows={3}
          className="min-h-[96px] resize-none rounded-2xl border border-[var(--stroke)] bg-[var(--surface)] px-4 py-3 text-sm leading-6 text-[var(--navy-dark)] outline-none transition focus:border-[var(--primary-blue)]"
          placeholder="Create a launch checklist card"
        />
        <button
          type="submit"
          disabled={isSending || !draft.trim()}
          className="min-h-11 rounded-full bg-[var(--secondary-purple)] px-5 py-3 text-sm font-semibold uppercase tracking-wide text-white transition hover:bg-[var(--navy-dark)] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSending ? "Sending" : "Send"}
        </button>
      </form>
    </aside>
  );
};
