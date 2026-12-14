import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST() {
  try {
    // Block unguarded demo seeding in production unless explicitly enabled
    if (process.env.NODE_ENV === "production" && process.env.ENABLE_DEMO_SEED !== "true") {
      return NextResponse.json(
        { success: false, error: "Demo account seeding is disabled in production." },
        { status: 403 }
      );
    }

    const session = await auth.api.getSession({
      headers: await headers(),
    });
    const callerRole = (session?.user as { role?: string } | undefined)?.role;
    const existingAdminCount = await prisma.user.count({ where: { role: "admin" } });
    if (existingAdminCount > 0 && callerRole !== "admin") {
      return NextResponse.json(
        { success: false, error: "Forbidden. Admin privileges required once users exist." },
        { status: 403 }
      );
    }

    const adminPassword = process.env.SEED_ADMIN_PASSWORD || "Admin123!@#";
    const userPassword = process.env.SEED_USER_PASSWORD || "User123!@#";

    const demoAccounts = [
      {
        email: "admin@civicaudit.local",
        password: adminPassword,
        name: "Chief Integrity Officer",
        role: "admin",
      },
      {
        email: "user@civicaudit.local",
        password: userPassword,
        name: "Public Auditor Analyst",
        role: "user",
      },
    ];

    const results = [];

    for (const acc of demoAccounts) {
      const existingUser = await prisma.user.findUnique({
        where: { email: acc.email },
      });

      if (!existingUser) {
        try {
          const created = await auth.api.signUpEmail({
            body: {
              email: acc.email,
              password: acc.password,
              name: acc.name,
            },
          });
          if (created && created.user) {
            await prisma.user.update({
              where: { id: created.user.id },
              data: { role: acc.role, emailVerified: true },
            });
          }
          results.push({ email: acc.email, status: "created", role: acc.role });
        } catch {
          results.push({ email: acc.email, status: "error" });
        }
      } else {
        results.push({ email: acc.email, status: "already_exists", role: existingUser.role });
      }
    }

    return NextResponse.json({
      success: true,
      message: "Demo seed initialization checked cleanly",
      accounts: results,
    });
  } catch {
    return NextResponse.json(
      { success: false, error: "Failed to seed accounts" },
      { status: 500 }
    );
  }
}
