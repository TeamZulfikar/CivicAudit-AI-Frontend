"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Cpu,
  Database,
  FileCheck2,
  FileSearch,
  GitBranch,
  Layers,
  Scale,
  Server,
  ShieldAlert,
  ShieldCheck,
  Terminal,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { API_BASE_URL } from "@/lib/api";

interface BackendHealth {
  status: string;
  version?: string;
  engine?: string;
}

const PIPELINE_STAGES = [
  {
    step: "01",
    slug: "upload",
    title: "Upload & Intake",
    module: "web_server.py (/api/audit_stream, /api/upload_tender)",
    detail:
      "Accepts preloaded sample dockets (JSON/CSV), pasted plain-text BoQs, or base64-encoded PDF, CSV, XLSX, XLS, TXT, and JSON documents alongside the explicit currency mode (USD or BDT).",
  },
  {
    step: "02",
    slug: "parse",
    title: "Table-Aware Parse",
    module: "FileExtractor · ProcurementParserTool · boq_parser.py",
    detail:
      "Extracts embedded PDF tables (pdfplumber/pypdf) and spreadsheets (openpyxl/pandas), joins wrapped continuation lines, normalizes Bengali digits (০–৯ to 0–9), and filters summary/subtotal/VAT/AIT/N.B. footer rows.",
  },
  {
    step: "03",
    slug: "spec normalisation",
    title: "Spec Normalisation & Domain Routing",
    module: "spec_normalizer.py · domain_skills.py",
    detail:
      "Canonicalizes synonymous units (sft -> sqft, cum, nos/pcs, kg, m), expands spelled-out numbers and Bengali unit tokens, extracts typed specs (CPU, RAM, SSD, rebar dia, pipe size), and classifies domains without LLM calls.",
  },
  {
    step: "04",
    slug: "SoR matching",
    title: "Statutory SoR Matching",
    module: "MarketVerifierTool._match_pwd_sor · engine_sor/sor_matcher.py",
    detail:
      "Scores token overlap (with double weight on numerical specs like 125 mm or 1:4) against the bundled PWD Schedule of Rates 2022 JSON and converts compatible units (sqm <-> sqft, cum <-> cft, kg <-> tonne, m <-> rft); incompatible units are skipped rather than force-compared.",
  },
  {
    step: "05",
    slug: "market fallback",
    title: "Hybrid Web Market Discovery & Deep Page Extraction",
    module: "MarketVerifierTool.query_benchmark · _search_obscura · _enrich_snippets_http",
    detail:
      "When no high-confidence statutory SoR match fits, uses Serper URL discovery (localized gl=bd for BDT) to feed Obscura Deep Browser and parallel HTTP JSON-LD extraction on top retail product pages, filtering used/EMI/kit noise and cross-checking high-stakes single-source anomalies.",
  },
  {
    step: "06",
    slug: "deterministic verdict",
    title: "Arithmetic & Deterministic Verdict",
    module: "check_boq_arithmetic · AnomalyEngineTool.evaluate_item",
    detail:
      "Verifies Qty x Quoted Unit Rate = Quoted Total. If NO_BENCHMARK is returned (confidence 0.0), items bypass the AI council cleanly as UNVERIFIED. Otherwise, deterministic baseline consensus is computed (Floor * 1.22 statutory allowance) against +30% Warning and +75% Critical thresholds.",
  },
  {
    step: "07",
    slug: "Scout/Advocate/Auditor council",
    title: "Scout / Advocate / Auditor Council",
    module: "MultiAgentPriceCouncil · system_prompts.py",
    detail:
      "In llm mode (or only on flagged items in hybrid mode), Agent Scout verifies the 1-unit market floor, Agent Advocate defends statutory overheads (+20–25% VAT, AIT, freight, profit, or SLA margins), and the Chief Forensic Auditor outputs a bounded JSON ruling and consensus rate.",
  },
  {
    step: "08",
    slug: "evidence dossier",
    title: "Evidence Dossier Compilation",
    module: "DossierGeneratorTool.compile_dossier · render_markdown",
    detail:
      "Assembles line-by-line verdicts, evidence tiers (PWD_SOR_2022, LIVE_WEB_VERIFIED, INTERNAL_REFERENCE_CATALOG, or UNVERIFIED), net overcharge exposure (excluding UNVERIFIED lines), and a SHA-256 verifiable Markdown forensic dossier saved to the audit ledger.",
  },
];

const GUARDRAILS = [
  {
    title: "Unit Checks & Conversion Gates",
    badge: "UNIT INTEGRITY",
    icon: Layers,
    summary:
      "Prevents cross-unit hallucinations (e.g., piece vs. box, 1 m vs. 305 m cable spool, or Sqm vs. Sqft).",
    points: [
      "domain_skills.normalize_unit and sor_matcher canonicalize metric and imperial units and convert compatible families (cum <-> cft, sqm <-> sqft, kg <-> tonne, metre <-> rft) before comparing prices.",
      "Candidate SoR matches with non-convertible units are skipped rather than force-compared.",
      "All Scout, Advocate, and Chief Auditor prompts lock evaluation strictly to 1 unit of the active item (unit_verified) rather than total line quantity or whole-lot assemblies.",
    ],
  },
  {
    title: "Currency Checks & Explicit Mode",
    badge: "BDT / USD ISOLATION",
    icon: Scale,
    summary:
      "Stops raw Taka numbers from being scored against USD market schedules or vice versa.",
    points: [
      "The Tribunal UI passes an explicit currency selection (BDT ৳ or USD $) on every audit run instead of relying solely on noisy symbol heuristics.",
      "Configurable FX conversion (FX_BDT_PER_USD, default 124.75) translates USD benchmarks when auditing BDT tenders and PWD SoR BDT ceilings when currency is normalized.",
      "Chief Forensic Auditor prompts require consensus_price strictly in the active tender currency.",
    ],
  },
  {
    title: "Multi-Source Corroboration, Spread & Criminal Gate",
    badge: ">= 2 SOURCES · SPREAD CHECK",
    icon: ShieldCheck,
    summary:
      "Bounds LLM price estimates, flags cross-site disagreement (> 2.2x), and calibrates Section 409/420 legal notices.",
    points: [
      "MultiAgentPriceCouncil._parse_auditor_decision clamps any model consensus_price to [Floor * 0.90, Floor * 1.50] at temperature=0.0, while _is_price_sane enforces tier-aware lower/upper bounds.",
      "Single-source web anomalies (>30% overcharge) automatically trigger one alternate verification probe; independent listing disagreement > 2.2x lowers confidence and adds an explicit Market Spread Warning.",
      "Section 409/420 notices require CRITICAL_RED_FLAG (>100%), material exposure, and either authoritative PWD_SOR_2022 or >=2 agreeing non-high-spread live web sources (never internal fallback catalogs).",
    ],
  },
  {
    title: "UNVERIFIED / NO_BENCHMARK Handling",
    badge: "ZERO FABRICATION",
    icon: ShieldAlert,
    summary:
      "Unknown or proprietary items without evidence are marked UNVERIFIED for human review instead of guessing a price.",
    points: [
      "When SoR matching, local benchmarks, and web searches yield no valid price, MarketVerifierTool returns NO_BENCHMARK (fair_market_price = 0.0, confidence = 0.0).",
      "AuditorOrchestrator skips LLM council deliberation on NO_BENCHMARK items so the model never invents a synthetic consensus ceiling.",
      "AnomalyEngineTool labels those lines UNVERIFIED (rendered in dossiers as UNVERIFIED) and excludes them from critical gouging counts and inflated overcharge totals.",
    ],
  },
];

const TOKEN_OPTIMISATIONS = [
  {
    name: "Deterministic Domain Routing",
    tag: "0 LLM TOKENS",
    description:
      "domain_skills.classify_domain and normalize_unit route each line item into civil_works, it_electronics, hvac_electrical, furniture_office, medical_machinery, or general_goods in pure Python using regex/keyword rules. Instead of sending one huge generic prompt with every rule, only the matching compact skill brief is injected.",
  },
  {
    name: "Micro-Batching (>50 Items)",
    tag: "BATCH_SIZE = 20",
    description:
      "When a tender exceeds 50 line items (or COUNCIL_BATCH_SIZE > 1), ConsensusCouncil.deliberate_batch groups lines into chunks of up to 20 items sharing one batch domain preamble rather than issuing 3 separate conversational turns per single item.",
  },
  {
    name: "Deterministic & Hybrid Execution Modes",
    tag: "COUNCIL_MODE",
    description:
      "COUNCIL_MODE=deterministic evaluates arithmetic checks, statutory floor +22% consensus allowance (Floor * 1.22), and +30% / +75% risk thresholds mathematically using 0 council LLM tokens. COUNCIL_MODE=hybrid runs deterministic pricing on compliant items and reserves LLM tribunal debate only for flagged anomalies.",
  },
];

const LIMITATIONS = [
  {
    title: "No OCR on Image-Only Scanned PDFs",
    detail:
      "file_extractor detects image-only PDFs lacking an embedded text layer and fails cleanly with SCANNED_PDF_REQUIRES_OCR (HTTP 422 on /api/upload_tender) because Tesseract/Vision OCR is not bundled in requirements.txt. Run external OCR before uploading image scans.",
  },
  {
    title: "Abnormally Low Bids Remain NORMAL Status",
    detail:
      "Items quoted <= -50% below benchmark remain NORMAL risk tier (zero false criticals) rather than triggering a separate risk enum, while appending an explicit low-bid notice to audit_notes and remedial actions for spec/front-loading review.",
  },
  {
    title: "Statutory SoR Baseline Is 2022 PWD Rates",
    detail:
      "Bundled offline statutory civil rates come from PWD Schedule of Rates 2022 JSON (dhaka default zone). Post-2022 commodity inflation must be bridged by live web fallback or explicit zone/FX calibration.",
  },
  {
    title: "Obscura Browser Requires External Daemon",
    detail:
      "Live interactive browser pricing queries an external Obscura CDP server on localhost port 9222. When Obscura is not running, the backend falls back automatically to HTTP search APIs (Serper / DuckDuckGo / Tavily) and the offline benchmark index.",
  },
  {
    title: "Report Formats, Multi-Bidder & Manual Overrides",
    detail:
      "Dossiers currently export as Markdown (.md) and persist run records in PostgreSQL (AuditRun). Native PDF/XLSX dossier export, side-by-side multi-bidder cartel comparison across competing vendor submissions, and manual UI unit-price overrides are not implemented yet.",
  },
];

const API_ENDPOINTS = [
  { method: "GET", path: "/api/health", desc: "Service health status and active engine version" },
  { method: "GET", path: "/api/settings", desc: "Current LLM provider, active council mode, and configured key availability" },
  { method: "POST", path: "/api/save_settings", desc: "Update provider / council mode (enforces X-Admin-Secret when ADMIN_API_SECRET is set)" },
  { method: "POST", path: "/api/test_ai", desc: "Live connectivity check against the configured LLM backend" },
  { method: "GET", path: "/api/audit", desc: "Run synchronous audit on a bundled sample tender JSON/CSV" },
  { method: "POST", path: "/api/audit_custom", desc: "Audit raw pasted plain-text BoQ lines" },
  { method: "POST", path: "/api/upload_tender", desc: "Upload base64-encoded PDF, XLSX, CSV, TXT, or JSON tender document" },
  { method: "POST", path: "/api/audit_stream", desc: "Server-Sent Events (SSE) endpoint streaming live pipeline logs and final dossier" },
];

export default function DocsPage() {
  const [health, setHealth] = useState<BackendHealth | null>(null);
  const [healthError, setHealthError] = useState(false);

  useEffect(() => {
    let active = true;
    fetch(`${API_BASE_URL}/api/health`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(`HTTP ${res.status}`))))
      .then((data: BackendHealth) => {
        if (active) setHealth(data);
      })
      .catch(() => {
        if (active) setHealthError(true);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <main className="max-w-7xl w-full mx-auto px-3 sm:px-6 py-6 sm:py-8 space-y-8 font-sans">
      {/* Header / Overview Banner */}
      <section className="relative isolate rounded-[4px] border border-[#d1d5db] dark:border-white/15 bg-card/60 backdrop-blur-md p-6 sm:p-8 shadow-sm">
        <span aria-hidden="true" className="absolute size-[5px] bg-[#19c7e8] -top-[3px] -left-[3px]" />
        <span aria-hidden="true" className="absolute size-[5px] bg-[#19c7e8] -top-[3px] -right-[3px]" />
        <span aria-hidden="true" className="absolute size-[5px] bg-[#19c7e8] -bottom-[3px] -left-[3px]" />
        <span aria-hidden="true" className="absolute size-[5px] bg-[#19c7e8] -bottom-[3px] -right-[3px]" />

        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-3 max-w-3xl">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-[3px] border border-[#19c7e8]/30 bg-[#19c7e8]/10 font-mono text-[11px] text-[#19c7e8]">
              <BookOpen className="w-3.5 h-3.5" />
              <span>CIVICAUDIT AI · PUBLIC DOCUMENTATION (/docs)</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              System Architecture, Guardrails &amp; Operator Reference
            </h1>
            <p className="text-sm text-muted-foreground leading-relaxed">
              CivicAudit AI is an open public-procurement forensic auditing engine built to inspect Bills of
              Quantities (BoQs) against statutory schedules and live market benchmarks, verify arithmetic consistency,
              deliberate edge cases through a bounded three-agent tribunal (Scout, Advocate, Chief Auditor), and emit
              SHA-256 verifiable Markdown evidence dossiers.
            </p>
            <div className="pt-1 flex flex-wrap items-center gap-3">
              <Link href="/tribunal">
                <Button className="rounded-[3px] border border-[#d1d5db] dark:border-white/20 bg-[#19c7e8] text-black hover:opacity-90 font-mono text-xs font-semibold px-5 py-2 cursor-pointer gap-2">
                  <span>Open Tribunal Workspace</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Button>
              </Link>
              <Link href="/">
                <Button
                  variant="outline"
                  className="rounded-[3px] border-[#d1d5db] dark:border-white/20 font-mono text-xs px-4 py-2 cursor-pointer"
                >
                  <span>Back to Overview</span>
                </Button>
              </Link>
            </div>
          </div>

          {/* Live API Status Tile */}
          <div className="shrink-0 w-full lg:w-80 rounded-[4px] border border-[#d1d5db] dark:border-white/10 bg-background/70 p-4 space-y-3 font-mono text-xs">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground flex items-center gap-1.5">
                <Server className="w-3.5 h-3.5 text-[#19c7e8]" />
                Backend API Target
              </span>
              {health ? (
                <span className="inline-flex items-center gap-1 text-emerald-500">
                  <Activity className="w-3 h-3" /> ONLINE
                </span>
              ) : healthError ? (
                <span className="text-amber-500">OFFLINE / STANDBY</span>
              ) : (
                <span className="text-muted-foreground">CHECKING...</span>
              )}
            </div>
            <div className="text-[11px] break-all text-foreground/90 bg-muted/40 px-2.5 py-1.5 rounded-[3px] border border-[#d1d5db]/60 dark:border-white/10">
              {API_BASE_URL}
            </div>
            {health?.version && (
              <div className="text-[11px] text-muted-foreground">
                Version: <span className="text-foreground">{health.version}</span>
              </div>
            )}
            <div className="flex items-center gap-3 pt-1 text-[11px]">
              <a
                href={`${API_BASE_URL}/docs`}
                target="_blank"
                rel="noreferrer"
                className="text-[#19c7e8] hover:underline"
              >
                FastAPI Swagger (/docs)
              </a>
              <span className="text-muted-foreground">·</span>
              <a
                href={`${API_BASE_URL}/redoc`}
                target="_blank"
                rel="noreferrer"
                className="text-[#19c7e8] hover:underline"
              >
                ReDoc
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* How to Use CivicAudit */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Terminal className="w-4 h-4 text-[#19c7e8]" />
          <h2 className="text-lg font-semibold tracking-tight text-foreground">
            What It Does &amp; How to Run an Audit
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[
            {
              num: "Step 1",
              title: "Select Currency & Input",
              body: "In /tribunal, pick USD ($) or BDT (৳) to match your BoQ, then choose a bundled sample docket, paste raw lines, or upload a PDF, XLSX, CSV, TXT, or JSON file.",
            },
            {
              num: "Step 2",
              title: "Pick Council Mode",
              body: "Use deterministic for zero-token statutory formula evaluation, hybrid to reserve LLM deliberation for anomalies, or llm for full Scout/Advocate/Auditor debate.",
            },
            {
              num: "Step 3",
              title: "Stream Live Verification",
              body: "The backend streams each line over SSE (/api/audit_stream): unit normalization, PWD SoR 2022 matching or live web price lookup, arithmetic verification, and tribunal consensus.",
            },
            {
              num: "Step 4",
              title: "Review Findings & Dossier",
              body: "Inspect flagged WARNING (>+30%) and CRITICAL (>+75%) items alongside UNVERIFIED items, review source URLs/SoR codes, and download the SHA-256 signed Markdown dossier.",
            },
          ].map((step) => (
            <div
              key={step.num}
              className="p-4 rounded-[4px] border border-[#d1d5db] dark:border-white/10 bg-card/60 space-y-2"
            >
              <div className="font-mono text-[11px] font-semibold text-[#19c7e8] uppercase">
                {step.num}
              </div>
              <h3 className="text-sm font-semibold text-foreground">{step.title}</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">{step.body}</p>
            </div>
          ))}
        </div>
      </section>

      <div aria-hidden="true" className="h-5 w-full border-y border-[#d1d5db] dark:border-white/10 hatched-divider" />

      {/* 8-Stage End-to-End Data Flow */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="flex items-center gap-2">
            <GitBranch className="w-4 h-4 text-[#19c7e8]" />
            <h2 className="text-lg font-semibold tracking-tight text-foreground">
              8-Stage Forensic Data Flow
            </h2>
          </div>
          <p className="font-mono text-[11px] text-muted-foreground">
            upload &rarr; parse &rarr; spec normalisation &rarr; SoR matching &rarr; market fallback &rarr; deterministic verdict &rarr; council &rarr; evidence dossier
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {PIPELINE_STAGES.map((stage) => (
            <div
              key={stage.step}
              className="p-4 rounded-[4px] border border-[#d1d5db] dark:border-white/10 bg-card/60 flex flex-col justify-between space-y-3"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-[3px] bg-[#19c7e8]/15 text-[#19c7e8] border border-[#19c7e8]/30">
                    {stage.step} · {stage.slug}
                  </span>
                </div>
                <h3 className="text-sm font-semibold text-foreground">{stage.title}</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">{stage.detail}</p>
              </div>
              <div className="pt-2 border-t border-[#d1d5db]/60 dark:border-white/10 font-mono text-[10px] text-muted-foreground break-words">
                {stage.module}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Forensic Guardrails */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-500" />
          <h2 className="text-lg font-semibold tracking-tight text-foreground">
            Forensic Guardrails
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {GUARDRAILS.map((g) => {
            const Icon = g.icon;
            return (
              <div
                key={g.title}
                className="p-5 rounded-[4px] border border-[#d1d5db] dark:border-white/10 bg-card/60 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-[3px] bg-[#19c7e8]/10 border border-[#19c7e8]/30 flex items-center justify-center text-[#19c7e8] shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-foreground">{g.title}</h3>
                      <p className="text-xs text-muted-foreground">{g.summary}</p>
                    </div>
                  </div>
                  <span className="font-mono text-[10px] px-2 py-0.5 rounded-[3px] border border-[#d1d5db] dark:border-white/15 bg-muted/50 text-foreground shrink-0">
                    {g.badge}
                  </span>
                </div>
                <ul className="space-y-1.5 text-xs text-muted-foreground list-disc pl-5 leading-relaxed">
                  {g.points.map((pt, idx) => (
                    <li key={idx}>{pt}</li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </section>

      {/* Token Optimisation */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Zap className="w-4 h-4 text-[#19c7e8]" />
          <h2 className="text-lg font-semibold tracking-tight text-foreground">
            Token Optimisation &amp; Cost Control
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {TOKEN_OPTIMISATIONS.map((opt) => (
            <div
              key={opt.name}
              className="p-5 rounded-[4px] border border-[#d1d5db] dark:border-white/10 bg-card/60 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-foreground">{opt.name}</h3>
                <span className="font-mono text-[10px] px-2 py-0.5 rounded-[3px] bg-[#19c7e8]/15 text-[#19c7e8] border border-[#19c7e8]/30 shrink-0">
                  {opt.tag}
                </span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">{opt.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Known Limitations (Stated Honestly) */}
      <section className="rounded-[4px] border border-amber-500/30 bg-amber-500/5 p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2 text-amber-500">
          <AlertTriangle className="w-4 h-4" />
          <h2 className="text-lg font-semibold tracking-tight text-foreground">
            Known Limitations (Stated Honestly)
          </h2>
        </div>
        <p className="text-xs text-muted-foreground">
          The following capabilities are either partially implemented or intentionally unimplemented in the current
          codebase and should be understood before relying on automated verdicts:
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {LIMITATIONS.map((lim) => (
            <div
              key={lim.title}
              className="p-4 rounded-[4px] border border-[#d1d5db] dark:border-white/10 bg-background/70 space-y-1.5"
            >
              <h3 className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <FileSearch className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span>{lim.title}</span>
              </h3>
              <p className="text-xs text-muted-foreground leading-relaxed">{lim.detail}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Backend Endpoint Reference */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Cpu className="w-4 h-4 text-[#19c7e8]" />
          <h2 className="text-lg font-semibold tracking-tight text-foreground">
            Backend HTTP &amp; Streaming Endpoints
          </h2>
        </div>
        <div className="rounded-[4px] border border-[#d1d5db] dark:border-white/10 bg-card/60 overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#d1d5db] dark:border-white/10 bg-muted/40 font-mono text-[11px] text-muted-foreground">
                <th className="py-2.5 px-4">Method</th>
                <th className="py-2.5 px-4">Endpoint</th>
                <th className="py-2.5 px-4">Purpose</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#d1d5db]/60 dark:divide-white/10">
              {API_ENDPOINTS.map((ep) => (
                <tr key={ep.path} className="hover:bg-muted/20">
                  <td className="py-2.5 px-4 font-mono font-semibold text-[#19c7e8]">{ep.method}</td>
                  <td className="py-2.5 px-4 font-mono text-foreground">{ep.path}</td>
                  <td className="py-2.5 px-4 text-muted-foreground">{ep.desc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#d1d5db] dark:border-white/10 text-xs text-muted-foreground font-mono">
        <span className="flex items-center gap-1.5">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
          Public route · No sign-in required for /docs
        </span>
        <span className="flex items-center gap-1.5">
          <FileCheck2 className="w-3.5 h-3.5 text-[#19c7e8]" />
          <Database className="w-3.5 h-3.5 text-[#19c7e8]" />
          CivicAudit AI Forensic Documentation
        </span>
      </div>
    </main>
  );
}
