import type { BoardData } from "@/lib/kanban";

export type BoardSummary = {
  id: number;
  title: string;
  cardCount: number;
};

export type BoardRecord = BoardData & {
  id: number;
  title: string;
};

const requestJson = async <T>(path: string, init?: RequestInit): Promise<T> => {
  const response = await fetch(path, {
    ...init,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });

  if (!response.ok) {
    throw new Error("Request failed");
  }

  return response.json() as Promise<T>;
};

export const getBoard = () => requestJson<BoardData>("/api/board");

export const updateBoard = (board: BoardData) =>
  requestJson<BoardData>("/api/board", {
    method: "PUT",
    body: JSON.stringify(board),
  });

export const listBoards = () => requestJson<BoardSummary[]>("/api/boards");

export const createBoard = (title: string) =>
  requestJson<BoardRecord>("/api/boards", {
    method: "POST",
    body: JSON.stringify({ title }),
  });

export const getBoardById = (boardId: number) =>
  requestJson<BoardRecord>(`/api/boards/${boardId}`);

export const updateBoardById = (boardId: number, board: BoardData) =>
  requestJson<BoardData>(`/api/boards/${boardId}`, {
    method: "PUT",
    body: JSON.stringify(board),
  });
