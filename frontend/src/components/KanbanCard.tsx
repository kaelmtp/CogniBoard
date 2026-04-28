import { useLayoutEffect, useRef } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import clsx from "clsx";
import type { Card } from "@/lib/kanban";

type KanbanCardProps = {
  card: Card;
  onEdit: (cardId: string, updates: { title?: string; details?: string }) => void;
  onDelete: (cardId: string) => void;
};

export const KanbanCard = ({ card, onEdit, onDelete }: KanbanCardProps) => {
  const detailsRef = useRef<HTMLTextAreaElement>(null);
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: card.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  useLayoutEffect(() => {
    const detailsInput = detailsRef.current;
    if (!detailsInput) {
      return;
    }

    detailsInput.style.height = "auto";
    detailsInput.style.height = `${detailsInput.scrollHeight}px`;
    detailsInput.style.overflowY = "hidden";
  }, [card.details]);

  return (
    <article
      ref={setNodeRef}
      style={style}
      className={clsx(
        "rounded-2xl border border-transparent bg-white px-4 py-4 shadow-[0_12px_24px_rgba(3,33,71,0.08)]",
        "transition-all duration-150",
        isDragging && "opacity-60 shadow-[0_18px_32px_rgba(3,33,71,0.16)]"
      )}
      {...attributes}
      {...listeners}
      data-testid={`card-${card.id}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <input
            value={card.title}
            onChange={(event) => onEdit(card.id, { title: event.target.value })}
            aria-label="Card title"
            className="w-full bg-transparent font-display text-base font-semibold text-[var(--navy-dark)] outline-none"
          />
          <textarea
            ref={detailsRef}
            value={card.details}
            onChange={(event) => onEdit(card.id, { details: event.target.value })}
            aria-label="Card details"
            rows={1}
            className="mt-2 w-full resize-none overflow-hidden bg-transparent text-sm leading-6 text-[var(--gray-text)] outline-none"
          />
        </div>
        <button
          type="button"
          onClick={() => onDelete(card.id)}
          className="rounded-full border border-transparent px-2 py-1 text-xs font-semibold text-[var(--gray-text)] transition hover:border-[var(--stroke)] hover:text-[var(--navy-dark)]"
          aria-label={`Delete ${card.title}`}
        >
          Remove
        </button>
      </div>
    </article>
  );
};
