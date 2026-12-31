"use client";

import { useEffect, useState } from "react";
import api, { isUnauthorized } from "@/lib/axios";

export interface User {
  userName: string;
  email: string;
}

type Session =
  | { status: "loading" | "guest" | "offline"; user: null }
  | { status: "user"; user: User };

export function useSession(): Session {
  const [session, setSession] = useState<Session>({
    status: "loading",
    user: null,
  });

  useEffect(() => {
    api
      .get<{ user: User }>("/api/user/check-auth")
      .then(({ data }) => setSession({ status: "user", user: data.user }))
      .catch((error) =>
        setSession({
          status:
            isUnauthorized(error) || error?.response?.status === 404
              ? "guest"
              : "offline",
          user: null,
        }),
      );
  }, []);

  return session;
}
