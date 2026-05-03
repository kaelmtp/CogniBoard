import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { KanbanBoard } from "@/components/KanbanBoard";
import type { BoardData } from "@/lib/kanban";

const apiBoard: BoardData = {
  columns: [
    { id: "col-api", title: "API Backlog", cardIds: ["card-api"] },
    { id: "col-empty", title: "Empty", cardIds: [] },
  ],
  cards: {
    "card-api": {
      id: "card-api",
      title: "Loaded card",
      details: "Loaded from backend.",
    },
  },
};

const selectedBoard = {
  id: 1,
  title: "API Board",
  ...apiBoard,
};

const alternateBoard = {
  id: 2,
  title: "Roadmap",
  columns: [{ id: "col-roadmap", title: "Roadmap", cardIds: ["card-roadmap"] }],
  cards: {
    "card-roadmap": {
      id: "card-roadmap",
      title: "Roadmap card",
      details: "Loaded after board switch.",
    },
  },
};

const boardSummaries = [
  { id: 1, title: "API Board", cardCount: 1 },
  { id: 2, title: "Roadmap", cardCount: 1 },
];

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

describe("KanbanBoard", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("shows loading state while loading the board", () => {
    vi.spyOn(global, "fetch").mockReturnValue(new Promise<Response>(() => {}));

    render(<KanbanBoard />);

    expect(screen.getByText(/loading board/i)).toBeVisible();
  });

  it("renders board data loaded from the API", async () => {
    vi.spyOn(global, "fetch")
      .mockResolvedValueOnce(jsonResponse(boardSummaries))
      .mockResolvedValueOnce(jsonResponse(selectedBoard));

    render(<KanbanBoard />);

    expect(await screen.findByDisplayValue("Loaded card")).toBeVisible();
    expect(screen.getAllByTestId(/column-/i)).toHaveLength(2);
    expect(screen.queryByText("Align roadmap themes")).not.toBeInTheDocument();
  });

  it("shows an error state when the board fails to load", async () => {
    vi.spyOn(global, "fetch").mockResolvedValue(new Response(null, { status: 500 }));

    render(<KanbanBoard />);

    expect(await screen.findByText(/unable to load board/i)).toBeVisible();
  });

  it("renames a column", async () => {
    vi.spyOn(global, "fetch")
      .mockResolvedValueOnce(jsonResponse(boardSummaries))
      .mockResolvedValueOnce(jsonResponse(selectedBoard))
      .mockResolvedValue(jsonResponse(apiBoard));

    render(<KanbanBoard />);
    const column = await screen.findByTestId("column-col-api");
    const input = within(column).getByLabelText("Column title");
    await userEvent.clear(input);
    await userEvent.type(input, "New Name");
    expect(input).toHaveValue("New Name");
  });

  it("adds and removes a card", async () => {
    vi.spyOn(global, "fetch")
      .mockResolvedValueOnce(jsonResponse(boardSummaries))
      .mockResolvedValueOnce(jsonResponse(selectedBoard))
      .mockResolvedValue(jsonResponse(apiBoard));

    render(<KanbanBoard />);
    const column = await screen.findByTestId("column-col-api");
    const addButton = within(column).getByRole("button", {
      name: /add a card/i,
    });
    await userEvent.click(addButton);

    const titleInput = within(column).getByPlaceholderText(/card title/i);
    await userEvent.type(titleInput, "New card");
    const detailsInput = within(column).getByPlaceholderText(/details/i);
    await userEvent.type(detailsInput, "Notes");

    await userEvent.click(within(column).getByRole("button", { name: /add card/i }));

    expect(within(column).getByDisplayValue("New card")).toBeInTheDocument();

    const deleteButton = within(column).getByRole("button", {
      name: /delete new card/i,
    });
    await userEvent.click(deleteButton);

    expect(within(column).queryByText("New card")).not.toBeInTheDocument();
  });

  it("saves board changes after a column rename", async () => {
    const fetchMock = vi
      .spyOn(global, "fetch")
      .mockResolvedValueOnce(jsonResponse(boardSummaries))
      .mockResolvedValueOnce(jsonResponse(selectedBoard))
      .mockResolvedValue(jsonResponse(apiBoard));

    render(<KanbanBoard />);

    const input = within(await screen.findByTestId("column-col-api")).getByLabelText(
      "Column title"
    );
    await userEvent.clear(input);
    await userEvent.type(input, "Saved Name");

    await vi.waitFor(() => {
      const lastCall = fetchMock.mock.calls.at(-1);
      expect(lastCall?.[0]).toBe("/api/boards/1");
      expect(lastCall?.[1]).toEqual(expect.objectContaining({ method: "PUT" }));
      expect(JSON.parse(lastCall?.[1]?.body as string).columns[0].title).toBe(
        "Saved Name"
      );
    });
  });

  it("edits a card and saves the updated board", async () => {
    const fetchMock = vi
      .spyOn(global, "fetch")
      .mockResolvedValueOnce(jsonResponse(boardSummaries))
      .mockResolvedValueOnce(jsonResponse(selectedBoard))
      .mockResolvedValue(jsonResponse(apiBoard));

    render(<KanbanBoard />);

    const card = await screen.findByTestId("card-card-api");
    const titleInput = within(card).getByLabelText("Card title");
    await userEvent.clear(titleInput);
    await userEvent.type(titleInput, "Edited card");

    await vi.waitFor(() => {
      const lastCall = fetchMock.mock.calls.at(-1);
      expect(lastCall?.[1]).toEqual(expect.objectContaining({ method: "PUT" }));
      expect(JSON.parse(lastCall?.[1]?.body as string).cards["card-api"].title).toBe(
        "Edited card"
      );
    });
  });

  it("shows AI responses and applies returned board updates", async () => {
    const aiBoard: BoardData = {
      columns: [
        {
          id: "col-api",
          title: "API Backlog",
          cardIds: ["card-api", "card-ai"],
        },
        { id: "col-empty", title: "Empty", cardIds: [] },
      ],
      cards: {
        ...apiBoard.cards,
        "card-ai": {
          id: "card-ai",
          title: "AI-created card",
          details: "Added from chat.",
        },
      },
    };
    vi.spyOn(global, "fetch")
      .mockResolvedValueOnce(jsonResponse(boardSummaries))
      .mockResolvedValueOnce(jsonResponse(selectedBoard))
      .mockResolvedValueOnce(
        jsonResponse({
          message: "Created the card.",
          board: aiBoard,
          changeSummary: "Added AI-created card.",
        })
      );

    render(<KanbanBoard />);

    await userEvent.type(
      await screen.findByLabelText(/message ai/i),
      "Create a card"
    );
    await userEvent.click(screen.getByRole("button", { name: /send/i }));

    expect(await screen.findByText("Created the card.")).toBeVisible();
    expect(await screen.findByDisplayValue("AI-created card")).toBeVisible();
  });

  it("switches between multiple boards", async () => {
    const fetchMock = vi
      .spyOn(global, "fetch")
      .mockResolvedValueOnce(jsonResponse(boardSummaries))
      .mockResolvedValueOnce(jsonResponse(selectedBoard))
      .mockResolvedValueOnce(jsonResponse(alternateBoard));

    render(<KanbanBoard />);

    await screen.findByDisplayValue("Loaded card");
    await userEvent.selectOptions(screen.getByLabelText("Project board"), "2");

    expect(await screen.findByDisplayValue("Roadmap card")).toBeVisible();
    expect(fetchMock).toHaveBeenLastCalledWith(
      "/api/boards/2",
      expect.objectContaining({ credentials: "include" })
    );
  });

  it("creates a board and selects it", async () => {
    const createdBoard = {
      id: 3,
      title: "Client Delivery",
      columns: [{ id: "col-client", title: "Client", cardIds: [] }],
      cards: {},
    };
    vi.spyOn(global, "fetch")
      .mockResolvedValueOnce(jsonResponse(boardSummaries))
      .mockResolvedValueOnce(jsonResponse(selectedBoard))
      .mockResolvedValueOnce(jsonResponse(createdBoard));

    render(<KanbanBoard />);

    await userEvent.type(
      await screen.findByPlaceholderText("New board name"),
      "Client Delivery"
    );
    await userEvent.click(screen.getByRole("button", { name: /create board/i }));

    expect(await screen.findByDisplayValue("Client")).toBeVisible();
    expect(screen.getByLabelText("Project board")).toHaveValue("3");
  });

  it("expands card details instead of showing an inner scrollbar", async () => {
    vi.spyOn(HTMLTextAreaElement.prototype, "scrollHeight", "get").mockReturnValue(
      96
    );
    vi.spyOn(global, "fetch")
      .mockResolvedValueOnce(jsonResponse(boardSummaries))
      .mockResolvedValueOnce(
        jsonResponse({
          ...selectedBoard,
          cards: {
            "card-api": {
              ...apiBoard.cards["card-api"],
              details:
                "This is a longer card description that needs more than three lines in the card.",
            },
          },
        })
      );

    render(<KanbanBoard />);

    const detailsInput = await screen.findByLabelText("Card details");
    expect(detailsInput).toHaveStyle({ height: "96px", overflowY: "hidden" });
  });
});
