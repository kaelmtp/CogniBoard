import { sendAiChatMessage } from "@/lib/aiApi";
import type { BoardData } from "@/lib/kanban";

const testBoard: BoardData = {
  columns: [{ id: "col-test", title: "Test", cardIds: ["card-test"] }],
  cards: {
    "card-test": {
      id: "card-test",
      title: "AI card",
      details: "Created by AI.",
    },
  },
};

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

describe("AI API client", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("sends chat messages with session credentials", async () => {
    const fetchMock = vi.spyOn(global, "fetch").mockResolvedValue(
      jsonResponse({
        message: "Created the card.",
        board: testBoard,
        changeSummary: "Added AI card.",
      })
    );

    await expect(sendAiChatMessage("Create a card", 7)).resolves.toEqual({
      message: "Created the card.",
      board: testBoard,
      changeSummary: "Added AI card.",
    });
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/ai/chat",
      expect.objectContaining({
        method: "POST",
        credentials: "include",
        body: JSON.stringify({ message: "Create a card", boardId: 7 }),
      })
    );
  });

  it("throws when the chat request fails", async () => {
    vi.spyOn(global, "fetch").mockResolvedValue(new Response(null, { status: 502 }));

    await expect(sendAiChatMessage("Create a card")).rejects.toThrow(
      "AI request failed"
    );
  });
});
