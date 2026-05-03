import type { BoardData } from "@/lib/kanban";

export type AiChatResponse = {
  message: string;
  board: BoardData | null;
  changeSummary: string | null;
};

export const sendAiChatMessage = async (
  message: string,
  boardId?: number | null
): Promise<AiChatResponse> => {
  const response = await fetch("/api/ai/chat", {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(boardId ? { message, boardId } : { message }),
  });

  if (!response.ok) {
    throw new Error("AI request failed");
  }

  return response.json() as Promise<AiChatResponse>;
};
