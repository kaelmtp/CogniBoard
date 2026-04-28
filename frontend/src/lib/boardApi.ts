import type { BoardData } from "@/lib/kanban";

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
