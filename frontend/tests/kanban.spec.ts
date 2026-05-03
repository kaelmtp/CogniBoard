import { expect, type Page, test } from "@playwright/test";
import type { BoardData } from "../src/lib/kanban";

const shouldMockAuth = !process.env.PLAYWRIGHT_BASE_URL;

const defaultBoard = (): BoardData => ({
  columns: [
    { id: "col-backlog", title: "Backlog", cardIds: ["card-1", "card-2"] },
    { id: "col-discovery", title: "Discovery", cardIds: ["card-3"] },
    { id: "col-progress", title: "In Progress", cardIds: ["card-4", "card-5"] },
    { id: "col-review", title: "Review", cardIds: ["card-6"] },
    { id: "col-done", title: "Done", cardIds: ["card-7", "card-8"] },
  ],
  cards: {
    "card-1": {
      id: "card-1",
      title: "Align roadmap themes",
      details: "Draft quarterly themes with impact statements and metrics.",
    },
    "card-2": {
      id: "card-2",
      title: "Gather customer signals",
      details: "Review support tags, sales notes, and churn feedback.",
    },
    "card-3": {
      id: "card-3",
      title: "Prototype analytics view",
      details: "Sketch initial dashboard layout and key drill-downs.",
    },
    "card-4": {
      id: "card-4",
      title: "Refine status language",
      details: "Standardize column labels and tone across the board.",
    },
    "card-5": {
      id: "card-5",
      title: "Design card layout",
      details: "Add hierarchy and spacing for scanning dense lists.",
    },
    "card-6": {
      id: "card-6",
      title: "QA micro-interactions",
      details: "Verify hover, focus, and loading states.",
    },
    "card-7": {
      id: "card-7",
      title: "Ship marketing page",
      details: "Final copy approved and asset pack delivered.",
    },
    "card-8": {
      id: "card-8",
      title: "Close onboarding sprint",
      details: "Document release notes and share internally.",
    },
  },
});

const mockUnauthenticatedSession = async (page: Page) => {
  if (!shouldMockAuth) {
    return;
  }

  await page.route("**/api/auth/me", async (route) => {
    await route.fulfill({ status: 401 });
  });
};

const mockBoardApi = async (page: Page) => {
  if (!shouldMockAuth) {
    return;
  }

  let board = defaultBoard();
  const boardId = 1;
  const boardTitle = "Project Board";
  const boardRecord = () => ({ id: boardId, title: boardTitle, ...board });

  await page.route("**/api/boards", async (route) => {
    if (route.request().method() === "POST") {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(boardRecord()),
      });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify([
        {
          id: boardId,
          title: boardTitle,
          cardCount: Object.keys(board.cards).length,
        },
      ]),
    });
  });

  await page.route("**/api/boards/1", async (route) => {
    if (route.request().method() === "PUT") {
      board = route.request().postDataJSON();
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(board),
      });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(boardRecord()),
    });
  });

  await page.route("**/api/board", async (route) => {
    if (route.request().method() === "PUT") {
      board = route.request().postDataJSON();
    }
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(board),
    });
  });
};

const resetBoard = async (page: Page) => {
  await page.evaluate(async (board) => {
    const boardsResponse = await fetch("/api/boards", {
      credentials: "include",
    });
    if (!boardsResponse.ok) {
      throw new Error("Unable to load boards.");
    }
    const boards = await boardsResponse.json();
    const response = await fetch(`/api/boards/${boards[0].id}`, {
      method: "PUT",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(board),
    });
    if (!response.ok) {
      throw new Error("Unable to reset board.");
    }
  }, defaultBoard());
};

const boardWithAiCard = () => {
  const board = defaultBoard();
  board.columns[0].cardIds.push("card-ai");
  board.cards["card-ai"] = {
    id: "card-ai",
    title: "AI-created card",
    details: "Added from chat.",
  };
  return board;
};

const boardWithMovedCard = () => {
  const board = defaultBoard();
  board.columns[0].cardIds = board.columns[0].cardIds.filter(
    (cardId) => cardId !== "card-1"
  );
  board.columns[4].cardIds.push("card-1");
  return board;
};

const signIn = async (page: Page) => {
  if (shouldMockAuth) {
    let isSignedIn = false;
    await page.route("**/api/auth/me", async (route) => {
      if (!isSignedIn) {
        await route.fulfill({ status: 401 });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          username: "user",
          displayName: "Project Admin",
          isAdmin: true,
        }),
      });
    });
    await page.route("**/api/auth/login", async (route) => {
      isSignedIn = true;
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          username: "user",
          displayName: "Project Admin",
          isAdmin: true,
        }),
      });
    });
    await page.route("**/api/auth/logout", async (route) => {
      isSignedIn = false;
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ status: "ok" }),
      });
    });
  }
  await mockBoardApi(page);

  await page.goto("/");
  await page.getByLabel("Username").fill("user");
  await page.getByLabel("Password").fill("password");
  await page.getByRole("button", { name: /^sign in$/i }).click();
  await expect(page.getByRole("heading", { name: "Kanban Studio" })).toBeVisible();
  await resetBoard(page);
  await page.reload();
  await expect(page.getByRole("heading", { name: "Kanban Studio" })).toBeVisible();
};

test("requires sign in before showing the kanban board", async ({ page }) => {
  await mockUnauthenticatedSession(page);
  await page.goto("/");

  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Kanban Studio" })).toHaveCount(0);
});

test("loads the kanban board after sign in", async ({ page }) => {
  await signIn(page);
  await expect(page.locator('[data-testid^="column-"]')).toHaveCount(5);
});

test("adds a card to a column", async ({ page }) => {
  await signIn(page);
  const firstColumn = page.locator('[data-testid^="column-"]').first();
  await firstColumn.getByRole("button", { name: /add a card/i }).click();
  await firstColumn.getByPlaceholder("Card title").fill("Playwright card");
  await firstColumn.getByPlaceholder("Details").fill("Added via e2e.");
  await firstColumn.getByRole("button", { name: /add card/i }).click();
  await expect(firstColumn.getByLabel("Card title").last()).toHaveValue(
    "Playwright card"
  );
});

test("persists an added card after refresh", async ({ page }) => {
  await signIn(page);
  const firstColumn = page.locator('[data-testid^="column-"]').first();
  await firstColumn.getByRole("button", { name: /add a card/i }).click();
  await firstColumn.getByPlaceholder("Card title").fill("Persistent card");
  await firstColumn.getByPlaceholder("Details").fill("Added before refresh.");
  await firstColumn.getByRole("button", { name: /add card/i }).click();
  await expect(firstColumn.getByLabel("Card title").last()).toHaveValue(
    "Persistent card"
  );

  await page.reload();

  await expect(
    page.getByTestId("column-col-backlog").getByLabel("Card title").last()
  ).toHaveValue("Persistent card");
});

test("persists a renamed column after refresh", async ({ page }) => {
  await signIn(page);
  const firstColumn = page.locator('[data-testid^="column-"]').first();
  await firstColumn.getByLabel("Column title").fill("Ready");
  await expect(firstColumn.getByLabel("Column title")).toHaveValue("Ready");

  await page.reload();

  await expect(page.locator('[data-testid^="column-"]').first().getByLabel("Column title")).toHaveValue(
    "Ready"
  );
});

test("moves a card between columns", async ({ page }) => {
  await signIn(page);
  const card = page.getByTestId("card-card-1");
  const targetColumn = page.getByTestId("column-col-review");
  const cardBox = await card.boundingBox();
  const columnBox = await targetColumn.boundingBox();
  if (!cardBox || !columnBox) {
    throw new Error("Unable to resolve drag coordinates.");
  }

  await page.mouse.move(
    cardBox.x + cardBox.width / 2,
    cardBox.y + cardBox.height / 2
  );
  await page.mouse.down();
  await page.mouse.move(
    columnBox.x + columnBox.width / 2,
    columnBox.y + 120,
    { steps: 12 }
  );
  await page.mouse.up();
  await expect(targetColumn.getByTestId("card-card-1")).toBeVisible();
});

test("shows an AI chat response", async ({ page }) => {
  await signIn(page);
  await page.route("**/api/ai/chat", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        message: "I can help with that.",
        board: null,
        changeSummary: null,
      }),
    });
  });

  await page.getByLabel(/message ai/i).fill("What can you do?");
  await page.getByRole("button", { name: /^send$/i }).click();

  await expect(page.getByText("I can help with that.")).toBeVisible();
});

test("AI chat creates a card and refreshes the board UI", async ({ page }) => {
  await signIn(page);
  await page.route("**/api/ai/chat", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        message: "Created the card.",
        board: boardWithAiCard(),
        changeSummary: "Added AI-created card.",
      }),
    });
  });

  await page.getByLabel(/message ai/i).fill("Create a card");
  await page.getByRole("button", { name: /^send$/i }).click();

  await expect(
    page.locator('input[aria-label="Card title"][value="AI-created card"]')
  ).toBeVisible();
  await expect(page.getByText("Added AI-created card.")).toBeVisible();
});

test("AI chat moves a card and refreshes the board UI", async ({ page }) => {
  await signIn(page);
  await page.route("**/api/ai/chat", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        message: "Moved the card.",
        board: boardWithMovedCard(),
        changeSummary: "Moved card-1 to Done.",
      }),
    });
  });

  await page.getByLabel(/message ai/i).fill("Move card-1 to Done");
  await page.getByRole("button", { name: /^send$/i }).click();

  await expect(page.getByTestId("column-col-done").getByTestId("card-card-1")).toBeVisible();
  await expect(page.getByText("Moved card-1 to Done.")).toBeVisible();
});

test("persists a moved card after refresh", async ({ page }) => {
  await signIn(page);
  const card = page.getByTestId("card-card-1");
  const targetColumn = page.getByTestId("column-col-review");
  const cardBox = await card.boundingBox();
  const columnBox = await targetColumn.boundingBox();
  if (!cardBox || !columnBox) {
    throw new Error("Unable to resolve drag coordinates.");
  }

  await page.mouse.move(
    cardBox.x + cardBox.width / 2,
    cardBox.y + cardBox.height / 2
  );
  await page.mouse.down();
  await page.mouse.move(columnBox.x + columnBox.width / 2, columnBox.y + 120, {
    steps: 12,
  });
  await page.mouse.up();
  await expect(targetColumn.getByTestId("card-card-1")).toBeVisible();

  await page.reload();

  await expect(page.getByTestId("column-col-review").getByTestId("card-card-1")).toBeVisible();
});

test("logs out and returns to sign in", async ({ page }) => {
  await signIn(page);

  await page.getByRole("button", { name: /log out/i }).click();

  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
});
