import { getBoard, updateBoard } from "@/lib/boardApi";
import type { BoardData } from "@/lib/kanban";

const testBoard: BoardData = {
  columns: [{ id: "col-test", title: "Test", cardIds: ["card-test"] }],
  cards: {
    "card-test": {
      id: "card-test",
      title: "API card",
      details: "Loaded from API.",
    },
  },
};

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

describe("board API client", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("loads the current board with session credentials", async () => {
    const fetchMock = vi
      .spyOn(global, "fetch")
      .mockResolvedValue(jsonResponse(testBoard));

    await expect(getBoard()).resolves.toEqual(testBoard);
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/board",
      expect.objectContaining({ credentials: "include" })
    );
  });

  it("replaces the current board with session credentials", async () => {
    const fetchMock = vi
      .spyOn(global, "fetch")
      .mockResolvedValue(jsonResponse(testBoard));

    await expect(updateBoard(testBoard)).resolves.toEqual(testBoard);
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/board",
      expect.objectContaining({
        method: "PUT",
        credentials: "include",
        body: JSON.stringify(testBoard),
      })
    );
  });

  it("throws when a board request fails", async () => {
    vi.spyOn(global, "fetch").mockResolvedValue(new Response(null, { status: 500 }));

    await expect(getBoard()).rejects.toThrow("Request failed");
  });
});
