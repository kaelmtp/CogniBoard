"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  closestCorners,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { AiChatSidebar } from "@/components/AiChatSidebar";
import { KanbanColumn } from "@/components/KanbanColumn";
import { KanbanCardPreview } from "@/components/KanbanCardPreview";
import { sendAiChatMessage } from "@/lib/aiApi";
import {
  createBoard,
  getBoardById,
  listBoards,
  updateBoardById,
  type BoardSummary,
} from "@/lib/boardApi";
import { createId, moveCard, type BoardData } from "@/lib/kanban";

export const KanbanBoard = () => {
  const [board, setBoard] = useState<BoardData | null>(null);
  const [boards, setBoards] = useState<BoardSummary[]>([]);
  const [selectedBoardId, setSelectedBoardId] = useState<number | null>(null);
  const [newBoardTitle, setNewBoardTitle] = useState("");
  const [activeCardId, setActiveCardId] = useState<string | null>(null);
  const [isLoadingBoard, setIsLoadingBoard] = useState(true);
  const [isCreatingBoard, setIsCreatingBoard] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    })
  );

  useEffect(() => {
    let isActive = true;

    listBoards()
      .then(async (loadedBoards) => {
        const firstBoard = loadedBoards[0];
        if (!firstBoard) {
          throw new Error("No boards available");
        }
        const loadedBoard = await getBoardById(firstBoard.id);
        if (isActive) {
          setBoards(loadedBoards);
          setSelectedBoardId(firstBoard.id);
          setBoard(loadedBoard);
          setLoadError(null);
        }
      })
      .catch(() => {
        if (isActive) {
          setLoadError("Unable to load board.");
        }
      })
      .finally(() => {
        if (isActive) {
          setIsLoadingBoard(false);
        }
      });

    return () => {
      isActive = false;
    };
  }, []);

  const cardsById = useMemo(() => board?.cards ?? {}, [board?.cards]);

  const commitBoard = (updater: (currentBoard: BoardData) => BoardData) => {
    setBoard((currentBoard) => {
      if (!currentBoard) {
        return currentBoard;
      }

      const nextBoard = updater(currentBoard);
      setSaveError(null);
      if (selectedBoardId) {
        void updateBoardById(selectedBoardId, nextBoard).catch(() => {
          setSaveError("Unable to save board.");
        });
      }
      return nextBoard;
    });
  };

  const handleSelectBoard = async (boardId: number) => {
    setIsLoadingBoard(true);
    try {
      const loadedBoard = await getBoardById(boardId);
      setSelectedBoardId(boardId);
      setBoard(loadedBoard);
      setLoadError(null);
    } catch {
      setLoadError("Unable to load board.");
    } finally {
      setIsLoadingBoard(false);
    }
  };

  const handleCreateBoard = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const title = newBoardTitle.trim();
    if (!title) {
      return;
    }
    setIsCreatingBoard(true);
    try {
      const createdBoard = await createBoard(title);
      setBoards((currentBoards) => [
        ...currentBoards,
        {
          id: createdBoard.id,
          title: createdBoard.title,
          cardCount: Object.keys(createdBoard.cards).length,
        },
      ]);
      setSelectedBoardId(createdBoard.id);
      setBoard(createdBoard);
      setNewBoardTitle("");
      setLoadError(null);
    } catch {
      setSaveError("Unable to create board.");
    } finally {
      setIsCreatingBoard(false);
    }
  };

  const handleDragStart = (event: DragStartEvent) => {
    setActiveCardId(event.active.id as string);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveCardId(null);

    if (!over || active.id === over.id) {
      return;
    }

    commitBoard((prev) => ({
      ...prev,
      columns: moveCard(prev.columns, active.id as string, over.id as string),
    }));
  };

  const handleRenameColumn = (columnId: string, title: string) => {
    commitBoard((prev) => ({
      ...prev,
      columns: prev.columns.map((column) =>
        column.id === columnId ? { ...column, title } : column
      ),
    }));
  };

  const handleAddCard = (columnId: string, title: string, details: string) => {
    const id = createId("card");
    commitBoard((prev) => ({
      ...prev,
      cards: {
        ...prev.cards,
        [id]: { id, title, details: details || "No details yet." },
      },
      columns: prev.columns.map((column) =>
        column.id === columnId
          ? { ...column, cardIds: [...column.cardIds, id] }
          : column
      ),
    }));
  };

  const handleDeleteCard = (columnId: string, cardId: string) => {
    commitBoard((prev) => {
      return {
        ...prev,
        cards: Object.fromEntries(
          Object.entries(prev.cards).filter(([id]) => id !== cardId)
        ),
        columns: prev.columns.map((column) =>
          column.id === columnId
            ? {
                ...column,
                cardIds: column.cardIds.filter((id) => id !== cardId),
              }
            : column
        ),
      };
    });
  };

  const handleEditCard = (
    cardId: string,
    updates: { title?: string; details?: string }
  ) => {
    commitBoard((prev) => ({
      ...prev,
      cards: {
        ...prev.cards,
        [cardId]: {
          ...prev.cards[cardId],
          ...updates,
        },
      },
    }));
  };

  const activeCard = activeCardId ? cardsById[activeCardId] : null;

  if (isLoadingBoard) {
    return (
      <main className="flex min-h-screen items-center justify-center px-6 text-sm font-semibold uppercase tracking-[0.2em] text-[var(--gray-text)]">
        Loading board
      </main>
    );
  }

  if (loadError || !board) {
    return (
      <main className="flex min-h-screen items-center justify-center px-6 text-sm font-semibold uppercase tracking-[0.2em] text-[var(--gray-text)]">
        {loadError ?? "Unable to load board."}
      </main>
    );
  }

  return (
    <div className="relative overflow-hidden bg-[var(--background)]">
      <main className="relative mx-auto flex min-h-screen max-w-[1500px] flex-col gap-10 px-6 pb-16 pt-12">
        <header className="flex flex-col gap-6 rounded-3xl border border-[var(--stroke)] bg-white p-8 shadow-[var(--shadow)]">
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.35em] text-[var(--gray-text)]">
                Multi-board Kanban
              </p>
              <h1 className="mt-3 font-display text-4xl font-semibold text-[var(--navy-dark)]">
                Kanban Studio
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-6 text-[var(--gray-text)]">
                Manage separate project boards, keep team access local, and use AI
                to update the selected board without leaving the workflow.
              </p>
            </div>
            <div className="rounded-2xl border border-[var(--stroke)] bg-[var(--surface)] px-5 py-4">
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[var(--gray-text)]">
                Focus
              </p>
              <p className="mt-2 text-lg font-semibold text-[var(--primary-blue)]">
                {boards.length} boards. {board.columns.length} columns selected.
              </p>
            </div>
          </div>
          <div className="grid gap-3 lg:grid-cols-[minmax(220px,320px)_minmax(280px,420px)]">
            <label className="block">
              <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--gray-text)]">
                Board
              </span>
              <select
                aria-label="Project board"
                value={selectedBoardId ?? ""}
                onChange={(event) => void handleSelectBoard(Number(event.target.value))}
                className="mt-2 w-full rounded-xl border border-[var(--stroke)] bg-white px-4 py-3 text-sm font-semibold text-[var(--navy-dark)] outline-none transition focus:border-[var(--primary-blue)]"
              >
                {boards.map((boardSummary) => (
                  <option key={boardSummary.id} value={boardSummary.id}>
                    {boardSummary.title}
                  </option>
                ))}
              </select>
            </label>
            <form
              onSubmit={handleCreateBoard}
              className="flex flex-col gap-2 sm:flex-row sm:items-end"
            >
              <label className="block flex-1">
                <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--gray-text)]">
                  New board
                </span>
                <input
                  value={newBoardTitle}
                  onChange={(event) => setNewBoardTitle(event.target.value)}
                  placeholder="New board name"
                  className="mt-2 w-full rounded-xl border border-[var(--stroke)] px-4 py-3 text-sm text-[var(--navy-dark)] outline-none transition focus:border-[var(--primary-blue)]"
                />
              </label>
              <button
                type="submit"
                disabled={isCreatingBoard}
                className="rounded-full bg-[var(--secondary-purple)] px-5 py-3 text-xs font-semibold uppercase tracking-wide text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isCreatingBoard ? "Creating" : "Create board"}
              </button>
            </form>
          </div>
          {saveError && (
            <p className="text-sm font-semibold text-[var(--secondary-purple)]">
              {saveError}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-4">
            {board.columns.map((column) => (
              <div
                key={column.id}
                className="flex items-center gap-2 rounded-full border border-[var(--stroke)] px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-[var(--navy-dark)]"
              >
                <span className="h-2 w-2 rounded-full bg-[var(--accent-yellow)]" />
                {column.title}
              </div>
            ))}
          </div>
        </header>

        <div className="grid gap-6 2xl:grid-cols-[minmax(0,1fr)_360px]">
          <DndContext
            sensors={sensors}
            collisionDetection={closestCorners}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
          >
            <section className="grid gap-6 md:grid-cols-2 xl:grid-cols-5">
              {board.columns.map((column) => (
                <KanbanColumn
                  key={column.id}
                  column={column}
                  cards={column.cardIds.map((cardId) => board.cards[cardId])}
                  onRename={handleRenameColumn}
                  onAddCard={handleAddCard}
                  onDeleteCard={handleDeleteCard}
                  onEditCard={handleEditCard}
                />
              ))}
            </section>
            <DragOverlay>
              {activeCard ? (
                <div className="w-[260px]">
                  <KanbanCardPreview card={activeCard} />
                </div>
              ) : null}
            </DragOverlay>
          </DndContext>
          <AiChatSidebar
            onSendMessage={(message) => sendAiChatMessage(message, selectedBoardId)}
            onBoardUpdate={setBoard}
          />
        </div>
      </main>
    </div>
  );
};
