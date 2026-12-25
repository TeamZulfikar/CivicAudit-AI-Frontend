import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

export async function GET() {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    // Allow both authenticated roles (admin and user)
    if (!session) {
      return NextResponse.json(
        { error: "Unauthorized. Authentication required to access audit records." },
        { status: 401 }
      );
    }

    const userRole = (session.user as { role?: string } | undefined)?.role;
    const audits = await prisma.auditRun.findMany({
      where: userRole === "admin" ? undefined : { userId: session.user.id },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        tenderId: true,
        title: true,
        procuringEntity: true,
        mode: true,
        status: true,
        sampleName: true,
        filename: true,
        totalQuoted: true,
        fairMarket: true,
        excessAmount: true,
        riskRating: true,
        findingsCount: true,
        anomaliesCount: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    const currencyMap = new Map<string, string>();
    try {
      const rows =
        userRole === "admin"
          ? await prisma.$queryRaw<Array<{ id: string; currency: string | null }>>`
              SELECT id, dossier->>'currency' AS currency FROM "audit_run" WHERE dossier IS NOT NULL
            `
          : await prisma.$queryRaw<Array<{ id: string; currency: string | null }>>`
              SELECT id, dossier->>'currency' AS currency FROM "audit_run" WHERE "userId" = ${session.user.id} AND dossier IS NOT NULL
            `;
      for (const row of rows) {
        if (row.currency) currencyMap.set(row.id, row.currency.toUpperCase());
      }
    } catch {
      // Safe fallback to USD if raw JSON extraction is unavailable
    }

    return NextResponse.json({
      audits: audits.map((a) => ({
        ...a,
        currency: currencyMap.get(a.id) || "USD",
      })),
    });
  } catch (error: unknown) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to fetch audits" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    // Allow both authenticated roles (admin and user) to persist audits
    if (!session) {
      return NextResponse.json(
        { error: "Unauthorized. Authentication required to save audit records." },
        { status: 401 }
      );
    }

    const body = await req.json();
    const {
      id,
      tenderId,
      title,
      procuringEntity,
      mode,
      status,
      sampleName,
      filename,
      rawText,
      totalQuoted,
      fairMarket,
      excessAmount,
      riskRating,
      findingsCount,
      anomaliesCount,
      dossier,
      markdown,
      logs,
      error,
    } = body;

    if (id) {
      const existing = await prisma.auditRun.findUnique({
        where: { id },
        select: { userId: true },
      });
      if (!existing) {
        return NextResponse.json({ error: "Audit record not found" }, { status: 404 });
      }
      const userRole = (session.user as { role?: string } | undefined)?.role;
      if (userRole !== "admin" && existing.userId !== session.user.id) {
        return NextResponse.json({ error: "Forbidden. Access denied." }, { status: 403 });
      }
      // Update existing audit run
      const updated = await prisma.auditRun.update({
        where: { id },
        data: {
          status: status || undefined,
          totalQuoted: totalQuoted !== undefined ? totalQuoted : undefined,
          fairMarket: fairMarket !== undefined ? fairMarket : undefined,
          excessAmount: excessAmount !== undefined ? excessAmount : undefined,
          riskRating: riskRating || undefined,
          findingsCount: findingsCount !== undefined ? findingsCount : undefined,
          anomaliesCount: anomaliesCount !== undefined ? anomaliesCount : undefined,
          dossier: dossier || undefined,
          markdown: markdown || undefined,
          logs: logs || undefined,
          error: error || undefined,
        },
      });
      return NextResponse.json({ success: true, audit: updated });
    }

    // Create new audit run
    const created = await prisma.auditRun.create({
      data: {
        tenderId: tenderId || "UNKNOWN",
        title: title || "Procurement Audit",
        procuringEntity: procuringEntity || "Public Procurement Authority",
        mode: mode || "sample",
        status: status || "in_progress",
        sampleName: sampleName || null,
        filename: filename || null,
        rawText: rawText || null,
        totalQuoted: totalQuoted || 0,
        fairMarket: fairMarket || 0,
        excessAmount: excessAmount || 0,
        riskRating: riskRating || "PENDING",
        findingsCount: findingsCount || 0,
        anomaliesCount: anomaliesCount || 0,
        dossier: dossier ?? undefined,
        markdown: markdown || null,
        logs: logs || [],
        error: error || null,
        userId: session.user.id,
      },
    });

    return NextResponse.json({ success: true, audit: created });
  } catch (error: unknown) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to record audit" },
      { status: 500 }
    );
  }
}
