import crypto from "node:crypto";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { admin } from "better-auth/plugins";
import { nextCookies } from "better-auth/next-js";
import { prisma } from "@/lib/prisma";

const fallbackSecret = crypto.randomBytes(32).toString("hex");
if (process.env.NODE_ENV === "production" && !process.env.BETTER_AUTH_SECRET) {
  console.warn(
    "[Security] BETTER_AUTH_SECRET is not configured; using ephemeral runtime secret (sessions will reset across serverless instances)."
  );
}

const stripSlash = (u?: string) => (u ? u.trim().replace(/\/+$/, "") : "");

const resolvedBaseURL =
  stripSlash(process.env.BETTER_AUTH_URL) ||
  stripSlash(process.env.NEXT_PUBLIC_APP_URL) ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${stripSlash(process.env.VERCEL_PROJECT_PRODUCTION_URL)}`
    : process.env.VERCEL_URL
    ? `https://${stripSlash(process.env.VERCEL_URL)}`
    : "http://localhost:3000");

const trustedOrigins = Array.from(
  new Set(
    [
      resolvedBaseURL,
      stripSlash(process.env.BETTER_AUTH_URL),
      stripSlash(process.env.NEXT_PUBLIC_APP_URL),
      process.env.VERCEL_PROJECT_PRODUCTION_URL
        ? `https://${stripSlash(process.env.VERCEL_PROJECT_PRODUCTION_URL)}`
        : "",
      process.env.VERCEL_URL ? `https://${stripSlash(process.env.VERCEL_URL)}` : "",
      "https://civic-audit.vercel.app",
      "http://localhost:3000",
      "http://127.0.0.1:3000",
    ].filter(Boolean)
  )
);

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  emailAndPassword: {
    enabled: true,
  },
  plugins: [
    admin({
      defaultRole: "user",
      adminRoles: ["admin"],
    }),
    nextCookies(),
  ],
  user: {
    additionalFields: {
      role: {
        type: "string",
        defaultValue: "user",
        required: false,
      },
    },
  },
  secret: process.env.BETTER_AUTH_SECRET || fallbackSecret,
  baseURL: resolvedBaseURL,
  trustedOrigins,
});
