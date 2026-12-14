import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const ALLOWED_ROLES = new Set(["user", "admin"]);

export async function POST(req: Request) {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });
    const callerRole = (session?.user as { role?: string } | undefined)?.role;
    if (!session || callerRole !== "admin") {
      return NextResponse.json(
        { error: "Forbidden. Administrative privileges required." },
        { status: 403 }
      );
    }

    const { email, role } = await req.json();
    const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
    const cleanRole = typeof role === "string" ? role.trim().toLowerCase() : "";
    if (!cleanEmail || !ALLOWED_ROLES.has(cleanRole)) {
      return NextResponse.json(
        { error: "Valid email and allowed role ('user' | 'admin') are required" },
        { status: 400 }
      );
    }

    const updated = await prisma.user.update({
      where: { email: cleanEmail },
      data: { role: cleanRole },
      select: { id: true, email: true, name: true, role: true },
    });

    return NextResponse.json({ success: true, user: updated });
  } catch {
    return NextResponse.json({ error: "Failed to update role" }, { status: 500 });
  }
}
