import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AiChatSidebar } from "@/components/AiChatSidebar";
import type { BoardData } from "@/lib/kanban";

const aiBoard: BoardData = {
  columns: [{ id: "col-test", title: "Test", cardIds: ["card-ai"] }],
  cards: {
    "card-ai": {
      id: "card-ai",
      title: "AI-created card",
      details: "Added from chat.",
    },
  },
};

describe("AiChatSidebar", () => {
  it("sends a message and displays the assistant response", async () => {
    const onSendMessage = vi.fn().mockResolvedValue({
      message: "Created the card.",
      board: null,
      changeSummary: null,
    });

    render(<AiChatSidebar onSendMessage={onSendMessage} />);

    await userEvent.type(
      screen.getByLabelText(/message ai/i),
      "Create a release card"
    );
    await userEvent.click(screen.getByRole("button", { name: /send/i }));

    expect(onSendMessage).toHaveBeenCalledWith("Create a release card");
    expect(await screen.findByText("Created the card.")).toBeVisible();
  });

  it("applies returned board updates", async () => {
    const onBoardUpdate = vi.fn();
    const onSendMessage = vi.fn().mockResolvedValue({
      message: "Created the card.",
      board: aiBoard,
      changeSummary: "Added AI-created card.",
    });

    render(
      <AiChatSidebar
        onSendMessage={onSendMessage}
        onBoardUpdate={onBoardUpdate}
      />
    );

    await userEvent.type(screen.getByLabelText(/message ai/i), "Create a card");
    await userEvent.click(screen.getByRole("button", { name: /send/i }));

    expect(await screen.findByText("Added AI-created card.")).toBeVisible();
    expect(onBoardUpdate).toHaveBeenCalledWith(aiBoard);
  });

  it("shows an error when sending fails", async () => {
    const onSendMessage = vi.fn().mockRejectedValue(new Error("failed"));

    render(<AiChatSidebar onSendMessage={onSendMessage} />);

    await userEvent.type(screen.getByLabelText(/message ai/i), "Create a card");
    await userEvent.click(screen.getByRole("button", { name: /send/i }));

    expect(await screen.findByText(/unable to reach ai/i)).toBeVisible();
  });
});
