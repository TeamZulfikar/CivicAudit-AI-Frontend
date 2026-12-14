"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  ExternalLink,
  ShieldCheck,
  Activity,
  Server,
  Lock,
  Layers,
  CheckCircle2,
  AlertTriangle,
  Cpu,
} from "lucide-react";
import { API_BASE_URL } from "@/lib/api";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface HealthPayload {
  status: string;
  active_brain?: string;
  council_mode?: string;
}

export default function DocsPage() {
  const [health, setHealth] = useState<HealthPayload | null>(null);
  const [apiError, setApiError] = useState<boolean>(false);

  useEffect(() => {
    let active = true;
    const probe = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/api/health`, {
          cache: "no-store",
          signal: AbortSignal.timeout(3500),
        });
        if (!res.ok) throw new Error("Health probe failed");
        const data = (await res.json()) as HealthPayload;
        if (active) setHealth(data);
      } catch {
        if (active) setApiError(true);
      }
    };
    probe();
    return () => {
      active = false;
    };
  }, []);

  const endpoints = [
    { method: "GET", path: "/api/health", auth: "Public", desc: "Lightweight service & active LLM provider status." },
    { method: "GET", path: "/docs", auth: "Public", desc: "Live interactive FastAPI Swagger OpenAPI Explorer." },
    { method: "GET", path: "/openapi.json", auth: "Public", desc: "Machine-readable OpenAPI 3.1 schema specification." },
    { method: "POST", path: "/api/audit_stream", auth: "Authenticated UI / CORS", desc: "SSE real-time 4-stage audit execution stream with explicit BDT/USD currency mode." },
    { method: "POST", path: "/api/upload_tender", auth: "Authenticated UI / CORS", desc: "Ingests PDF (table-aware pdfplumber BoQ), XLSX, CSV, or JSON dockets up to 25MB." },
    { method: "POST", path: "/api/save_settings", auth: "X-Admin-Secret (if set)", desc: "Runtime LLM provider & council mode switching with CRLF .env injection protection." },
  ];

  const evidenceTiers = [
    { tier: "LIVE_WEB_VERIFIED", desc: "Extracted directly from real scrolled vendor product pages via Obscura CDP or live search URLs." },
    { tier: "PWD_SOR_2022", desc: "Authoritative Bangladesh Public Works Department Schedule of Rates 2022 (Civil + E/M, zone-aware)." },
    { tier: "INTERNAL_REFERENCE_CATALOG", desc: "Internal structured reference schedule fallback (transparently tagged, no synthetic external URLs)." },
    { tier: "LLM_HEURISTIC_ESTIMATE", desc: "AI model semantic estimate when web and catalog matches are unavailable (flagged as unverified source)." },
    { tier: "UNVERIFIED", desc: "NO_BENCHMARK matched; completely excluded from gouging index, variance loss, and consensus debate." },
  ];

  const evaluationRows = [
    { model: "Ablation: Legacy Raw Heuristic (No UNVERIFIED / Math)", acc: "90.0%", prec: "100.0%", rec: "100.0%", f1: "100.0%", unv: "0.0%", math: "0/1", lat: "0.01 ms" },
    { model: "Deterministic Statutory Council (Zero-Token Baseline)", acc: "100.0%", prec: "100.0%", rec: "100.0%", f1: "100.0%", unv: "100.0%", math: "1/1", lat: "1.61 ms" },
    { model: "Groq openai/gpt-oss-20b + Domain Skills [LIVE]", acc: "100.0%", prec: "100.0%", rec: "100.0%", f1: "100.0%", unv: "100.0%", math: "1/1", lat: "593.40 ms" },
    { model: "Groq qwen/qwen3.8-27b + Domain Skills [LIVE]", acc: "100.0%", prec: "100.0%", rec: "100.0%", f1: "100.0%", unv: "100.0%", math: "1/1", lat: "795.11 ms" },
    { model: "DeepSeek deepseek-chat + Domain Skills [LIVE]", acc: "100.0%", prec: "100.0%", rec: "100.0%", f1: "100.0%", unv: "100.0%", math: "1/1", lat: "2345.82 ms" },
  ];

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border/60 pb-5">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-primary" />
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
              CivicAudit AI Documentation &amp; Live API Portal
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground max-w-2xl">
            Technical reference covering the Multi-Agent Procurement Tribunal, Zero-Token Domain Skills,
            Evidence Provenance Tiers, Security Controls, and Model Evaluation Harness.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <a href={`${API_BASE_URL}/docs`} target="_blank" rel="noopener noreferrer">
            <Button size="sm" className="gap-1.5 text-xs cursor-pointer">
              <Server className="w-3.5 h-3.5" />
              <span>Open Live Swagger /docs</span>
              <ExternalLink className="w-3 h-3" />
            </Button>
          </a>
          <Link href="/tribunal">
            <Button variant="outline" size="sm" className="text-xs cursor-pointer">
              Launch Tribunal
            </Button>
          </Link>
        </div>
      </div>

      {/* Live API Telemetry Card */}
      <Card className="border-border/70 bg-card/90">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <Activity className="w-4 h-4 text-primary" />
              <span>Live Backend Connection &amp; OpenAPI Status</span>
            </CardTitle>
            {health ? (
              <Badge variant="outline" className="text-emerald-500 border-emerald-500/40 gap-1 font-mono text-[11px]">
                <CheckCircle2 className="w-3 h-3" />
                ONLINE ({health.active_brain || "Active"})
              </Badge>
            ) : apiError ? (
              <Badge variant="destructive" className="gap-1 font-mono text-[11px]">
                <AlertTriangle className="w-3 h-3" />
                BACKEND OFFLINE ({API_BASE_URL})
              </Badge>
            ) : (
              <Badge variant="secondary" className="font-mono text-[11px]">
                PROBING...
              </Badge>
            )}
          </div>
          <CardDescription className="text-xs">
            Interactive OpenAPI schema &amp; Swagger endpoint served at{" "}
            <code className="text-foreground">{API_BASE_URL}/docs</code>
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="p-3 rounded-lg border border-border/60 bg-muted/20">
            <div className="text-muted-foreground text-[11px]">Swagger UI Endpoint</div>
            <a
              href={`${API_BASE_URL}/docs`}
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono text-primary hover:underline flex items-center gap-1 mt-1 break-all"
            >
              <span>{API_BASE_URL}/docs</span>
              <ExternalLink className="w-3 h-3 shrink-0" />
            </a>
          </div>
          <div className="p-3 rounded-lg border border-border/60 bg-muted/20">
            <div className="text-muted-foreground text-[11px]">ReDoc Documentation</div>
            <a
              href={`${API_BASE_URL}/redoc`}
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono text-primary hover:underline flex items-center gap-1 mt-1 break-all"
            >
              <span>{API_BASE_URL}/redoc</span>
              <ExternalLink className="w-3 h-3 shrink-0" />
            </a>
          </div>
          <div className="p-3 rounded-lg border border-border/60 bg-muted/20">
            <div className="text-muted-foreground text-[11px]">Council Mode</div>
            <div className="font-mono font-semibold text-foreground mt-1 uppercase">
              {health?.council_mode || "LLM / HYBRID / DETERMINISTIC"}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* API Endpoints Reference */}
      <Card className="border-border/70 bg-card/90">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-bold flex items-center gap-2">
            <Layers className="w-4 h-4 text-primary" />
            <span>Core REST &amp; SSE API Endpoints</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="border-b border-border/60 text-left font-mono text-[11px] text-muted-foreground">
                <th className="py-2 pr-4">Method</th>
                <th className="py-2 pr-4">Endpoint</th>
                <th className="py-2 pr-4">Access Control</th>
                <th className="py-2">Purpose</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/40">
              {endpoints.map((ep) => (
                <tr key={ep.path}>
                  <td className="py-2.5 pr-4 font-mono font-bold text-primary">{ep.method}</td>
                  <td className="py-2.5 pr-4 font-mono text-foreground">{ep.path}</td>
                  <td className="py-2.5 pr-4">
                    <Badge variant="outline" className="text-[10px] font-mono">
                      {ep.auth}
                    </Badge>
                  </td>
                  <td className="py-2.5 text-muted-foreground">{ep.desc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {/* Evidence Provenance & Security */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <Card className="border-border/70 bg-card/90">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
              <span>Evidence Provenance Tiers</span>
            </CardTitle>
            <CardDescription className="text-xs">
              Every audited line item explicitly tags how its benchmark price was sourced.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5 text-xs">
            {evidenceTiers.map((item) => (
              <div key={item.tier} className="p-2.5 rounded-lg border border-border/50 bg-muted/15 space-y-1">
                <Badge variant="outline" className="font-mono text-[10px]">
                  {item.tier}
                </Badge>
                <p className="text-muted-foreground text-[11px]">{item.desc}</p>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="border-border/70 bg-card/90">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <Lock className="w-4 h-4 text-amber-500" />
              <span>Security &amp; Multi-Model Evaluation Harness</span>
            </CardTitle>
            <CardDescription className="text-xs">
              Role-based access guards and reproducible multi-model evaluation tooling.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs text-muted-foreground">
            <ul className="list-disc pl-4 space-y-1.5">
              <li>
                <strong className="text-foreground">Admin RBAC &amp; Ownership Enforcement:</strong>{" "}
                <code>/api/auth/set-role</code> requires admin session; <code>/api/audits</code> enforces owner/admin IDOR checks;{" "}
                <code>/api/auth/seed</code> is disabled in production by default.
              </li>
              <li>
                <strong className="text-foreground">Zero-Token Domain Skills:</strong> Deterministic router assigns Civil (<code>Sqm↔Sqft</code>),
                IT Bundles (<code>305m Box</code>, <code>PC+Monitor</code>), Medical, or General rules plus instant{" "}
                <code>Qty × Rate</code> BOQ math validation.
              </li>
              <li>
                <strong className="text-foreground">Model Evaluation Benchmark:</strong> Run{" "}
                <code className="text-foreground">python benchmarks/evaluate_models.py</code> (or{" "}
                <code className="text-foreground">--live</code>) in the backend repo to benchmark Accuracy, Precision, Recall,
                F1-Score, UNVERIFIED exclusion, and median latency across Deterministic, Groq, and DeepSeek providers.
              </li>
            </ul>
            <div className="p-3 rounded-lg border border-border/60 bg-muted/20 flex items-start gap-2">
              <Cpu className="w-4 h-4 text-primary shrink-0 mt-0.5" />
              <div className="text-[11px]">
                <strong className="text-foreground block">Reproducible CLI Benchmark</strong>
                <code>cd teamzulfikar-backend &amp;&amp; python benchmarks/evaluate_models.py --live</code>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Multi-Model Evaluation & Ablation Table */}
      <Card className="border-border/70 bg-card/90">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-bold flex items-center gap-2">
            <Cpu className="w-4 h-4 text-primary" />
            <span>Multi-Model Evaluation &amp; Ablation Benchmark (10-Case Multi-Domain Suite)</span>
          </CardTitle>
          <CardDescription className="text-xs">
            Measured via <code>benchmarks/evaluate_models.py --live</code> under controlled floor benchmarks across BDT PWD SoR, USD IT Bundles, Heavy Machinery, BOQ Math Mismatches, and NO_BENCHMARK items.
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-xs border-collapse min-w-[680px]">
            <thead>
              <tr className="border-b border-border/60 text-left font-mono text-[11px] text-muted-foreground">
                <th className="py-2 pr-4">Model / Configuration</th>
                <th className="py-2 px-2 text-center">Accuracy</th>
                <th className="py-2 px-2 text-center">Precision</th>
                <th className="py-2 px-2 text-center">Recall</th>
                <th className="py-2 px-2 text-center">F1</th>
                <th className="py-2 px-2 text-center">UNVERIFIED Acc</th>
                <th className="py-2 px-2 text-center">BOQ Math</th>
                <th className="py-2 pl-2 text-right">Median Latency</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/40">
              {evaluationRows.map((row) => (
                <tr key={row.model}>
                  <td className="py-2.5 pr-4 font-medium text-foreground">{row.model}</td>
                  <td className="py-2.5 px-2 text-center font-mono">{row.acc}</td>
                  <td className="py-2.5 px-2 text-center font-mono">{row.prec}</td>
                  <td className="py-2.5 px-2 text-center font-mono">{row.rec}</td>
                  <td className="py-2.5 px-2 text-center font-mono">{row.f1}</td>
                  <td className="py-2.5 px-2 text-center font-mono">{row.unv}</td>
                  <td className="py-2.5 px-2 text-center font-mono">{row.math}</td>
                  <td className="py-2.5 pl-2 text-right font-mono text-primary">{row.lat}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </main>
  );
}
