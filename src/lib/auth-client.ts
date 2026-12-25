import { createAuthClient } from "better-auth/react";
import { adminClient } from "better-auth/client/plugins";

const resolvedClientBaseURL =
  typeof window !== "undefined"
    ? window.location.origin
    : (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/+$/, "");

export const authClient = createAuthClient({
  baseURL: resolvedClientBaseURL,
  plugins: [adminClient()],
});

export const { useSession, signIn, signUp, signOut } = authClient;
