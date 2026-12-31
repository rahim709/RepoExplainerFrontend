import axios from "axios";
import { LiveError } from "./live";

// Same-origin: next.config.ts forwards /api to the backend (BACKEND_URL).
const api = axios.create({
  headers: { "Content-Type": "application/json" },
});

export const errorMessage = (error: unknown, fallback: string): string => {
  if (error instanceof LiveError) return error.message;
  // fetch() reports a lost connection as a TypeError.
  if (error instanceof TypeError)
    return "Can't reach the server. Check your connection.";
  if (!axios.isAxiosError(error)) return fallback;
  if (!error.response) return "Can't reach the server. Check your connection.";
  const message = error.response.data?.message;
  return typeof message === "string" ? message : fallback;
};

export const isUnauthorized = (error: unknown) =>
  (axios.isAxiosError(error) && error.response?.status === 401) ||
  (error instanceof LiveError && error.status === 401);

export default api;
