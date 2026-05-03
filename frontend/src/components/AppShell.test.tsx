import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AppShell } from "@/components/AppShell";

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

const emptyResponse = (status: number) => new Response(null, { status });

const userResponse = () =>
  jsonResponse({
    username: "user",
    displayName: "Project Admin",
    isAdmin: true,
  });

const boardSummariesResponse = () =>
  jsonResponse([{ id: 1, title: "Project Board", cardCount: 0 }]);

const boardResponse = () =>
  jsonResponse({
    id: 1,
    title: "Project Board",
    columns: [{ id: "col-test", title: "Test", cardIds: [] }],
    cards: {},
  });

describe("AppShell", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("shows the login screen when the user is not signed in", async () => {
    vi.spyOn(global, "fetch").mockResolvedValue(emptyResponse(401));

    render(<AppShell />);

    expect(await screen.findByRole("heading", { name: /sign in/i })).toBeVisible();
    expect(screen.queryByRole("heading", { name: "Kanban Studio" })).not.toBeInTheDocument();
  });

  it("signs in with valid credentials and shows the kanban board", async () => {
    const fetchMock = vi
      .spyOn(global, "fetch")
      .mockResolvedValueOnce(emptyResponse(401))
      .mockResolvedValueOnce(userResponse())
      .mockResolvedValueOnce(boardSummariesResponse())
      .mockResolvedValueOnce(boardResponse());

    render(<AppShell />);

    await userEvent.type(await screen.findByLabelText(/username/i), "user");
    await userEvent.type(screen.getByLabelText(/password/i), "password");
    await userEvent.click(screen.getByRole("button", { name: /sign in/i }));

    expect(await screen.findByRole("heading", { name: "Kanban Studio" })).toBeVisible();
    expect(screen.getByRole("button", { name: /log out/i })).toBeVisible();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/auth/login",
      expect.objectContaining({
        method: "POST",
        credentials: "include",
      })
    );
  });

  it("opens team management and creates a new user", async () => {
    const fetchMock = vi
      .spyOn(global, "fetch")
      .mockResolvedValueOnce(userResponse())
      .mockResolvedValueOnce(boardSummariesResponse())
      .mockResolvedValueOnce(boardResponse())
      .mockResolvedValueOnce(
        jsonResponse([
          {
            username: "user",
            displayName: "Project Admin",
            isAdmin: true,
          },
        ])
      )
      .mockResolvedValueOnce(
        jsonResponse({
          username: "ada",
          displayName: "Ada Lovelace",
          isAdmin: false,
        })
      );

    render(<AppShell />);

    await screen.findByRole("heading", { name: "Kanban Studio" });
    await userEvent.click(screen.getByRole("button", { name: /team/i }));
    await userEvent.type(await screen.findByLabelText("New username"), "ada");
    await userEvent.type(screen.getByLabelText("New password"), "lovelace");
    await userEvent.type(screen.getByLabelText("Display name"), "Ada Lovelace");
    await userEvent.click(screen.getByRole("button", { name: /create user/i }));

    expect(await screen.findByText("Ada Lovelace")).toBeVisible();
    expect(fetchMock).toHaveBeenLastCalledWith(
      "/api/users",
      expect.objectContaining({
        method: "POST",
        credentials: "include",
        body: JSON.stringify({
          username: "ada",
          password: "lovelace",
          displayName: "Ada Lovelace",
        }),
      })
    );
  });

  it("shows an error for invalid credentials", async () => {
    vi.spyOn(global, "fetch")
      .mockResolvedValueOnce(emptyResponse(401))
      .mockResolvedValueOnce(emptyResponse(401));

    render(<AppShell />);

    await userEvent.type(await screen.findByLabelText(/username/i), "user");
    await userEvent.type(screen.getByLabelText(/password/i), "wrong");
    await userEvent.click(screen.getByRole("button", { name: /sign in/i }));

    expect(await screen.findByText(/invalid username or password/i)).toBeVisible();
    expect(screen.queryByRole("heading", { name: "Kanban Studio" })).not.toBeInTheDocument();
  });

  it("logs out and returns to the login screen", async () => {
    vi.spyOn(global, "fetch")
      .mockResolvedValueOnce(userResponse())
      .mockResolvedValueOnce(boardSummariesResponse())
      .mockResolvedValueOnce(boardResponse())
      .mockResolvedValueOnce(jsonResponse({ status: "ok" }));

    render(<AppShell />);

    await screen.findByRole("heading", { name: "Kanban Studio" });
    await userEvent.click(screen.getByRole("button", { name: /log out/i }));

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: /sign in/i })).toBeVisible();
    });
  });
});
