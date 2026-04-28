"use client";

import { useEffect, useState } from "react";
import { KanbanBoard } from "@/components/KanbanBoard";
import { LoginForm } from "@/components/LoginForm";
import {
  getCurrentUser,
  login as loginRequest,
  logout as logoutRequest,
  type User,
} from "@/lib/auth";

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
      <div className="fixed right-6 top-6 z-20">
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
