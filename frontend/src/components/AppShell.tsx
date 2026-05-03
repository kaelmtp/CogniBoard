"use client";

import { useEffect, useState, type FormEvent } from "react";
import { KanbanBoard } from "@/components/KanbanBoard";
import { LoginForm } from "@/components/LoginForm";
import {
  createUser,
  getCurrentUser,
  listUsers,
  login as loginRequest,
  logout as logoutRequest,
  type User,
} from "@/lib/auth";

const UserManagementPanel = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [users, setUsers] = useState<User[]>([]);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState<string | null>(null);

  const openPanel = async () => {
    setIsOpen((current) => !current);
    if (isOpen) {
      return;
    }
    try {
      setUsers(await listUsers());
      setError(null);
    } catch {
      setError("Unable to load team.");
    }
  };

  const handleCreateUser = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    try {
      const createdUser = await createUser(username, password, displayName);
      setUsers((currentUsers) => [...currentUsers, createdUser]);
      setUsername("");
      setPassword("");
      setDisplayName("");
      setError(null);
    } catch {
      setError("Unable to create user.");
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={openPanel}
        className="rounded-full border border-[var(--stroke)] bg-white px-4 py-2 text-xs font-semibold uppercase tracking-wide text-[var(--navy-dark)] shadow-[0_10px_24px_rgba(3,33,71,0.12)] transition hover:border-[var(--primary-blue)]"
      >
        Team
      </button>
      {isOpen && (
        <section className="absolute right-0 mt-3 w-[320px] rounded-2xl border border-[var(--stroke)] bg-white p-4 shadow-[var(--shadow)]">
          <h2 className="font-display text-lg font-semibold text-[var(--navy-dark)]">
            Team
          </h2>
          <div className="mt-3 space-y-2">
            {users.map((teamUser) => (
              <div
                key={teamUser.username}
                className="rounded-xl border border-[var(--stroke)] px-3 py-2"
              >
                <p className="text-sm font-semibold text-[var(--navy-dark)]">
                  {teamUser.displayName}
                </p>
                <p className="text-xs text-[var(--gray-text)]">
                  {teamUser.username}
                  {teamUser.isAdmin ? " - Admin" : ""}
                </p>
              </div>
            ))}
          </div>
          <form onSubmit={handleCreateUser} className="mt-4 space-y-3">
            <label className="block">
              <span className="text-xs font-semibold text-[var(--navy-dark)]">
                New username
              </span>
              <input
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                className="mt-1 w-full rounded-xl border border-[var(--stroke)] px-3 py-2 text-sm text-[var(--navy-dark)] outline-none focus:border-[var(--primary-blue)]"
                required
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-[var(--navy-dark)]">
                New password
              </span>
              <input
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                type="password"
                className="mt-1 w-full rounded-xl border border-[var(--stroke)] px-3 py-2 text-sm text-[var(--navy-dark)] outline-none focus:border-[var(--primary-blue)]"
                required
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-[var(--navy-dark)]">
                Display name
              </span>
              <input
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
                className="mt-1 w-full rounded-xl border border-[var(--stroke)] px-3 py-2 text-sm text-[var(--navy-dark)] outline-none focus:border-[var(--primary-blue)]"
                required
              />
            </label>
            {error && (
              <p className="text-sm font-semibold text-[var(--secondary-purple)]">
                {error}
              </p>
            )}
            <button
              type="submit"
              className="w-full rounded-full bg-[var(--secondary-purple)] px-4 py-2 text-xs font-semibold uppercase tracking-wide text-white transition hover:brightness-110"
            >
              Create user
            </button>
          </form>
        </section>
      )}
    </div>
  );
};

export const AppShell = () => {
  const [user, setUser] = useState<User | null>(null);
  const [isCheckingSession, setIsCheckingSession] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isActive = true;

    getCurrentUser()
      .then((currentUser) => {
        if (isActive) {
          setUser(currentUser);
        }
      })
      .catch(() => {
        if (isActive) {
          setUser(null);
        }
      })
      .finally(() => {
        if (isActive) {
          setIsCheckingSession(false);
        }
      });

    return () => {
      isActive = false;
    };
  }, []);

  const handleLogin = async (username: string, password: string) => {
    setIsSubmitting(true);
    setError(null);
    try {
      const nextUser = await loginRequest(username, password);
      setUser(nextUser);
    } catch {
      setError("Invalid username or password.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLogout = async () => {
    await logoutRequest();
    setUser(null);
  };

  if (isCheckingSession) {
    return (
      <main className="flex min-h-screen items-center justify-center px-6 text-sm font-semibold uppercase tracking-[0.2em] text-[var(--gray-text)]">
        Loading
      </main>
    );
  }

  if (!user) {
    return (
      <LoginForm
        error={error}
        isSubmitting={isSubmitting}
        onSubmit={handleLogin}
      />
    );
  }

  return (
    <>
      <div className="fixed right-6 top-6 z-20 flex items-center gap-3">
        <div className="rounded-full border border-[var(--stroke)] bg-white px-4 py-2 text-xs font-semibold text-[var(--gray-text)] shadow-[0_10px_24px_rgba(3,33,71,0.12)]">
          {user.displayName}
        </div>
        <UserManagementPanel />
        <button
          type="button"
          onClick={handleLogout}
          className="rounded-full border border-[var(--stroke)] bg-white px-4 py-2 text-xs font-semibold uppercase tracking-wide text-[var(--navy-dark)] shadow-[0_10px_24px_rgba(3,33,71,0.12)] transition hover:border-[var(--primary-blue)]"
        >
          Log out
        </button>
      </div>
      <KanbanBoard />
    </>
  );
};
