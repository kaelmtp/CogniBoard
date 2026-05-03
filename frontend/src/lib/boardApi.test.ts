import {
  createBoard,
  getBoard,
  getBoardById,
  listBoards,
  updateBoard,
  updateBoardById,
} from "@/lib/boardApi";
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

  it("lists available boards with session credentials", async () => {
    const fetchMock = vi.spyOn(global, "fetch").mockResolvedValue(
      jsonResponse([{ id: 1, title: "Project Board", cardCount: 1 }])
    );

    await expect(listBoards()).resolves.toEqual([
      { id: 1, title: "Project Board", cardCount: 1 },
    ]);
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/boards",
      expect.objectContaining({ credentials: "include" })
    );
  });

  it("creates a named board", async () => {
    const createdBoard = { id: 2, title: "Launch", ...testBoard };
    const fetchMock = vi
      .spyOn(global, "fetch")
      .mockResolvedValue(jsonResponse(createdBoard));

    await expect(createBoard("Launch")).resolves.toEqual(createdBoard);
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/boards",
      expect.objectContaining({
        method: "POST",
        credentials: "include",
        body: JSON.stringify({ title: "Launch" }),
      })
    );
  });

  it("loads and updates a selected board by id", async () => {
    const selectedBoard = { id: 3, title: "Selected", ...testBoard };
    const fetchMock = vi.spyOn(global, "fetch").mockImplementation(() =>
      Promise.resolve(jsonResponse(selectedBoard))
    );

    await expect(getBoardById(3)).resolves.toEqual(selectedBoard);
    await expect(updateBoardById(3, testBoard)).resolves.toEqual(selectedBoard);
    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      "/api/boards/3",
      expect.objectContaining({ credentials: "include" })
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      "/api/boards/3",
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
