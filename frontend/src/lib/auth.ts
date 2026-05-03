export type User = {
  username: string;
  displayName: string;
  isAdmin: boolean;
};

const requestJson = async <T>(path: string, init?: RequestInit): Promise<T> => {
  const response = await fetch(path, {
    ...init,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });

  if (!response.ok) {
    throw new Error("Request failed");
  }

  return response.json() as Promise<T>;
};

export const getCurrentUser = () => requestJson<User>("/api/auth/me");

export const login = (username: string, password: string) =>
  requestJson<User>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ username, password }),
  });

export const logout = () =>
  requestJson<{ status: string }>("/api/auth/logout", {
    method: "POST",
  });

export const listUsers = () => requestJson<User[]>("/api/users");

export const createUser = (
  username: string,
  password: string,
  displayName: string
) =>
  requestJson<User>("/api/users", {
    method: "POST",
    body: JSON.stringify({ username, password, displayName }),
  });
