"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { generateSpecMarkdown, type SpecInput, type ToolContract, type EvalCase, EVAL_CATEGORIES } from "@/app/e/agent-spec-builder/lib/spec";
import { presets } from "@/app/e/agent-spec-builder/lib/presets";
import { Comments } from '@/components/comments/Comments';
import { ExperimentNav } from '@/components/ExperimentNav';
import Link from 'next/link';
import { decodeSpecState, encodeSpecState } from "@/app/e/agent-spec-builder/lib/share";
import { lintSpec } from "@/app/e/agent-spec-builder/lib/lint";
import { evaluateQuality, qualityLabel, qualityColor, qualityTextColor } from "@/app/e/agent-spec-builder/lib/quality";
import { downloadExportPack } from "@/app/e/agent-spec-builder/lib/export-pack";
import { downloadPromptPack } from "@/app/e/agent-spec-builder/lib/prompt-pack";
import { trackEvent, trackSession, formatStatsSummary, type LocalStats } from "@/app/e/agent-spec-builder/lib/local-stats";
import dynamic from "next/dynamic";

const MarkdownPreview = dynamic(
  () => import("@/app/e/agent-spec-builder/components/MarkdownPreview"),
  {
    ssr: false,
    loading: () => (
      <div className="animate-pulse space-y-2">
        <div className="h-4 w-3/4 rounded bg-[var(--border)]" />
        <div className="h-4 w-1/2 rounded bg-[var(--border)]" />
        <div className="h-4 w-5/6 rounded bg-[var(--border)]" />
        <div className="h-4 w-2/3 rounded bg-[var(--border)]" />
      </div>
    ),
  }
);

const AUTOSAVE_KEY = "agent-spec-builder-autosave";
const AUTOSAVE_DEBOUNCE_MS = 500;

const subscribeNever = () => () => {};

const empty: SpecInput = {
  appName: "Agent Spec",
  objective: "",
  primaryUsers: "",
  context: "",
  tools: "",
  dataSources: "",
  constraints: "",
  successMetrics: "",
  nonGoals: "",
  risks: "",
  p95Latency: "",
  maxCostPerDay: "",
  maxRetries: "",
  degradeTo: "",
  toolContracts: [],
  evalCases: [],
};

function downloadText(filename: string, text: string) {
  const blob = new Blob([text], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export default function Home() {
  const [input, setInput] = useState<SpecInput>(empty);
  const [toast, setToast] = useState<string>("");
  const [stats, setStats] = useState<LocalStats | null>(null);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved">("idle");
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSavedRef = useRef<string>("");
  const isInitialLoadRef = useRef(true);

  // Track session on mount
  useEffect(() => {
    const s = trackSession();
    setStats(s);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const params = new URLSearchParams(window.location.search);

    const shared = params.get("s");
    if (shared) {
      const decoded = decodeSpecState(shared);
      if (decoded) {
        setInput(decoded);
        lastSavedRef.current = JSON.stringify(decoded);
        isInitialLoadRef.current = false;
        return;
      }
    }

    const exampleId = params.get("example");
    if (exampleId) {
      const preset = presets.find((p) => p.id === exampleId);
      if (preset) {
        setInput(preset.data);
        lastSavedRef.current = JSON.stringify(preset.data);
        isInitialLoadRef.current = false;
        return;
      }
    }

    // Restore from localStorage autosave if no URL params
    try {
      const saved = localStorage.getItem(AUTOSAVE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as SpecInput;
        setInput(parsed);
        lastSavedRef.current = saved;
        setSaveStatus("saved");
      }
    } catch {
      // ignore corrupt data
    }
    isInitialLoadRef.current = false;
  }, []);

  // Debounced auto-save to localStorage
  useEffect(() => {
    if (isInitialLoadRef.current) return;

    const serialized = JSON.stringify(input);
    if (serialized === lastSavedRef.current) return;

    setSaveStatus("saving");

    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      try {
        localStorage.setItem(AUTOSAVE_KEY, serialized);
        lastSavedRef.current = serialized;
        setSaveStatus("saved");
      } catch {
        // localStorage full or unavailable
      }
    }, AUTOSAVE_DEBOUNCE_MS);

    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, [input]);

  // beforeunload warning if there are unsaved changes
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      const serialized = JSON.stringify(input);
      if (serialized !== lastSavedRef.current) {
        e.preventDefault();
      }
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [input]);

  // False during prerender and hydration, true afterwards - keeps the
  // spec's "Generated" timestamp out of the server-rendered HTML.
  const hydrated = useSyncExternalStore(subscribeNever, () => true, () => false);
  const md = useMemo(
    () => generateSpecMarkdown(input, hydrated ? new Date() : null),
    [input, hydrated],
  );
  const findings = useMemo(() => lintSpec(input), [input]);
  const quality = useMemo(() => evaluateQuality(input), [input]);
  const [previewMode, setPreviewMode] = useState<"raw" | "preview">("raw");

  async function copy() {
    try {
      await navigator.clipboard.writeText(md);
      setStats(trackEvent("copies"));
      setToast("Copied to clipboard.");
    } catch {
      setToast("Copy failed (browser blocked clipboard). Use manual copy.");
    } finally {
      window.setTimeout(() => setToast(""), 2500);
    }
  }

  async function copyShareLink() {
    try {
      const params = new URLSearchParams(window.location.search);
      params.delete("example");
      params.set("s", encodeSpecState(input));
      const url = `${window.location.origin}${window.location.pathname}?${params.toString()}`;
      await navigator.clipboard.writeText(url);
      setStats(trackEvent("shares"));
      setToast("Share link copied.");
    } catch {
      setToast("Couldn\'t create share link (too long or browser blocked clipboard).");
    } finally {
      window.setTimeout(() => setToast(""), 2500);
    }
  }

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--fg)] overflow-x-hidden">
      <header className="border-b border-[var(--border)] bg-[var(--bg)]">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <div>
            <h1 className="text-lg font-semibold tracking-tight">
              Agent Spec Builder
            </h1>
            <p className="text-sm text-[var(--fg)]/50">
              Turn an agent idea into an implementable Markdown spec (no backend  - 
              stays in your browser).
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-[var(--fg)]/50">
              <span className="rounded-lg border border-[var(--border)] px-2 py-0.5">1) Fill a few fields</span>
              <span className="rounded-lg border border-[var(--border)] px-2 py-0.5">2) Get structured SPEC.md output</span>
              <span className="rounded-lg border border-[var(--border)] px-2 py-0.5">3) Export pack + prompt tests</span>
              <Link href="/e/agent-spec-builder/examples" className="underline underline-offset-2 hover:text-[var(--fg)]">
                Quick examples →
              </Link>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {saveStatus !== "idle" && (
              <span className="text-[11px] text-[var(--fg)]/40 tabular-nums transition-opacity duration-300">
                {saveStatus === "saving" ? "Saving…" : "Saved"}
              </span>
            )}
            <a
              href="/e/agent-spec-builder/examples"
              className="text-sm text-[var(--fg)]/50 hover:text-[var(--fg)]"
            >
              Examples
            </a>
            <a
              href="https://github.com"
              className="text-sm text-[var(--fg)]/50 hover:text-[var(--fg)]"
              target="_blank"
              rel="noreferrer"
              title="Repo link is in README after you deploy"
            >
              GitHub
            </a>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-6xl gap-4 px-4 py-6 grid-cols-1 lg:grid-cols-2 overflow-hidden">
        <section className="rounded-lg border border-[var(--border)] bg-[var(--bg)] p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="text-base font-semibold">Inputs</h2>
              <p className="text-sm text-[var(--fg)]/50">
                Keep it rough. The output is meant to be iterated with your team.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {presets.map((p) => (
                <button
                  key={p.id}
                  className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-1 text-sm text-[var(--fg)]/70 hover:bg-[var(--fg)]/8 hover:text-[var(--fg)]"
                  onClick={() => {
                    setInput(p.data);
                    setStats(trackEvent("presetLoads"));
                  }}
                  type="button"
                >
                  {p.label}
                </button>
              ))}
              <button
                className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-1 text-sm text-[var(--fg)]/70 hover:bg-[var(--fg)]/8 hover:text-[var(--fg)]"
                onClick={() => setInput(empty)}
                type="button"
              >
                Clear
              </button>
            </div>
          </div>

          {/* Spec Quality Meter */}
          <div className="mt-4 rounded-lg border border-[var(--border)] bg-white p-3">
            <div className="flex items-center justify-between">
              <div className="text-sm font-medium text-[var(--fg)]">
                Spec completeness
              </div>
              <div className="flex items-center gap-2">
                <span className={`text-sm font-semibold tabular-nums ${qualityTextColor(quality.score)}`}>
                  {quality.score}%
                </span>
                <span className="text-xs text-[var(--fg)]/50">
                  {qualityLabel(quality.score)}
                </span>
              </div>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden bg-[var(--border)] rounded-full">
              <div
                className={`h-full transition-all duration-500 ease-out rounded-full ${qualityColor(quality.score)}`}
                style={{ width: `${quality.score}%` }}
              />
            </div>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {quality.categories.map((cat) => (
                <span
                  key={cat.key}
                  className={`inline-flex items-center gap-1 rounded-lg px-1.5 py-0.5 text-[10px] font-medium tracking-wide border ${
                    cat.filled
                      ? "border-emerald-800/40 bg-emerald-950/20 text-emerald-500"
                      : "border-[var(--border)] bg-[var(--bg)] text-[var(--fg)]/40"
                  }`}
                  title={cat.suggestion || `${cat.label}: complete`}
                >
                  <span className={`inline-block h-1.5 w-1.5 rounded-full ${cat.filled ? "bg-emerald-500" : "bg-[var(--fg)]/30"}`} />
                  {cat.label}
                </span>
              ))}
            </div>
            {quality.categories.some((c) => c.suggestion) && (
              <div className="mt-2 text-[11px] text-[var(--fg)]/40 leading-snug">
                <span className="text-[var(--fg)]/50">Next up:</span>{" "}
                {quality.categories.find((c) => c.suggestion && !c.filled)?.suggestion}
              </div>
            )}
          </div>

          <div className="mt-4 grid gap-3">
            <Field
              label="App / Spec name"
              value={input.appName}
              onChange={(v) => setInput({ ...input, appName: v })}
              placeholder="e.g., Support Triage Agent Spec"
              hint="Use a descriptive name your team will recognize - this becomes the doc title."
            />
            <TextArea
              label="Objective"
              value={input.objective}
              onChange={(v) => setInput({ ...input, objective: v })}
              placeholder="What outcome does this agent deliver?"
              rows={3}
              hint='Good: "Reduce avg support response time from 4h to <15min for Tier 1 tickets." Avoid vague goals like "improve customer experience."'
            />
            <TextArea
              label="Problem / Context"
              value={input.context}
              onChange={(v) => setInput({ ...input, context: v })}
              placeholder="What triggers the agent? What environment does it run in?"
              rows={4}
              hint="Describe the trigger event, current pain point, and where this runs (Slack bot, API endpoint, cron job, etc.)."
            />
            <Field
              label="Primary users"
              value={input.primaryUsers}
              onChange={(v) => setInput({ ...input, primaryUsers: v })}
              placeholder="Who uses/depends on it?"
              hint="Be specific: roles, team sizes, or downstream systems (e.g., L1 support reps, 12-person team)."
            />
            <TextArea
              label="Tools (one per line)"
              value={input.tools}
              onChange={(v) => setInput({ ...input, tools: v })}
              placeholder={[
                "Slack: post message",
                "Jira: create ticket (requires approval)",
                "Docs search",
              ].join("\n")}
              rows={5}
              hint="Include permission level for each tool - e.g., read-only, requires human approval, fully autonomous."
            />

            <div className="rounded-lg border border-[var(--border)] bg-white p-3">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="text-sm font-medium text-[var(--fg)]">
                  Tool Contracts (structured)
                </div>
                <button
                  type="button"
                  className="rounded-lg bg-[var(--fg)] px-2 py-1 text-xs font-medium text-[var(--bg)] hover:bg-[var(--fg)]/90"
                  onClick={() => {
                    const newContract: ToolContract = {
                      id: crypto.randomUUID(),
                      name: "",
                      purpose: "",
                      auth: "",
                      rateLimit: "",
                      inputs: "",
                      outputs: "",
                      failureModes: "",
                      piiHandling: "",
                      idempotent: false,
                    };
                    setInput({
                      ...input,
                      toolContracts: [...(input.toolContracts || []), newContract],
                    });
                  }}
                >
                  + Add tool
                </button>
              </div>
              <p className="mt-1 text-xs text-[var(--fg)]/50">
                Add structured contracts for each tool (auth, rate limits, error modes, PII, idempotency).
              </p>

              {input.toolContracts && input.toolContracts.length > 0 && (
                <div className="mt-3 space-y-3">
                  {input.toolContracts.map((tc, idx) => (
                    <div
                      key={tc.id}
                      className="rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3"
                    >
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                        <input
                          value={tc.name}
                          onChange={(e) => {
                            const updated = [...input.toolContracts];
                            updated[idx] = { ...tc, name: e.target.value };
                            setInput({ ...input, toolContracts: updated });
                          }}
                          placeholder="Tool name (e.g., Slack: post message)"
                          className="flex-1 w-full min-w-0 rounded-lg border border-[var(--border)] bg-white px-2 py-1 text-sm text-[var(--fg)]"
                        />
                        <button
                          type="button"
                          className="text-xs text-red-500 hover:text-red-400"
                          onClick={() => {
                            const updated = input.toolContracts.filter(
                              (_, i) => i !== idx
                            );
                            setInput({ ...input, toolContracts: updated });
                          }}
                        >
                          Remove
                        </button>
                      </div>
                      <div className="mt-2 grid grid-cols-1 gap-2 md:grid-cols-2">
                        <input
                          value={tc.purpose}
                          onChange={(e) => {
                            const updated = [...input.toolContracts];
                            updated[idx] = { ...tc, purpose: e.target.value };
                            setInput({ ...input, toolContracts: updated });
                          }}
                          placeholder="Purpose (what does this tool do?)"
                          className="w-full rounded-lg border border-[var(--border)] bg-white px-2 py-1 text-xs text-[var(--fg)]"
                        />
                        <input
                          value={tc.auth}
                          onChange={(e) => {
                            const updated = [...input.toolContracts];
                            updated[idx] = { ...tc, auth: e.target.value };
                            setInput({ ...input, toolContracts: updated });
                          }}
                          placeholder="Auth (e.g., OAuth2, API key, user-approved)"
                          className="w-full rounded-lg border border-[var(--border)] bg-white px-2 py-1 text-xs text-[var(--fg)]"
                        />
                        <input
                          value={tc.rateLimit}
                          onChange={(e) => {
                            const updated = [...input.toolContracts];
                            updated[idx] = { ...tc, rateLimit: e.target.value };
                            setInput({ ...input, toolContracts: updated });
                          }}
                          placeholder="Rate limit (e.g., 100 req/min)"
                          className="w-full rounded-lg border border-[var(--border)] bg-white px-2 py-1 text-xs text-[var(--fg)]"
                        />
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={tc.idempotent}
                            onChange={(e) => {
                              const updated = [...input.toolContracts];
                              updated[idx] = { ...tc, idempotent: e.target.checked };
                              setInput({ ...input, toolContracts: updated });
                            }}
                            className="h-4 w-4"
                          />
                          <span className="text-xs text-[var(--fg)]/70">Idempotent</span>
                        </div>
                      </div>
                      <div className="mt-2 grid grid-cols-1 gap-2 md:grid-cols-2">
                        <textarea
                          value={tc.inputs}
                          onChange={(e) => {
                            const updated = [...input.toolContracts];
                            updated[idx] = { ...tc, inputs: e.target.value };
                            setInput({ ...input, toolContracts: updated });
                          }}
                          placeholder="Inputs (what data does it need?)"
                          rows={2}
                          className="w-full rounded-lg border border-[var(--border)] bg-white px-2 py-1 text-xs text-[var(--fg)]"
                        />
                        <textarea
                          value={tc.outputs}
                          onChange={(e) => {
                            const updated = [...input.toolContracts];
                            updated[idx] = { ...tc, outputs: e.target.value };
                            setInput({ ...input, toolContracts: updated });
                          }}
                          placeholder="Outputs (what does it return?)"
                          rows={2}
                          className="w-full rounded-lg border border-[var(--border)] bg-white px-2 py-1 text-xs text-[var(--fg)]"
                        />
                      </div>
                      <div className="mt-2 grid grid-cols-1 gap-2 md:grid-cols-2">
                        <textarea
                          value={tc.failureModes}
                          onChange={(e) => {
                            const updated = [...input.toolContracts];
                            updated[idx] = { ...tc, failureModes: e.target.value };
                            setInput({ ...input, toolContracts: updated });
                          }}
                          placeholder="Failure modes (what can go wrong?)"
                          rows={2}
                          className="w-full rounded-lg border border-[var(--border)] bg-white px-2 py-1 text-xs text-[var(--fg)]"
                        />
                        <textarea
                          value={tc.piiHandling}
                          onChange={(e) => {
                            const updated = [...input.toolContracts];
                            updated[idx] = { ...tc, piiHandling: e.target.value };
                            setInput({ ...input, toolContracts: updated });
                          }}
                          placeholder="PII handling (any personal data?)"
                          rows={2}
                          className="w-full rounded-lg border border-[var(--border)] bg-white px-2 py-1 text-xs text-[var(--fg)]"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <TextArea
              label="Data sources (one per line)"
              value={input.dataSources}
              onChange={(v) => setInput({ ...input, dataSources: v })}
              placeholder={["Knowledge base", "CRM (read-only)", "Runbooks"].join(
                "\n"
              )}
              rows={4}
              hint="List every data source the agent reads from. Note access patterns (real-time vs. batch, read vs. write)."
            />
            <TextArea
              label="Constraints (one per line)"
              value={input.constraints}
              onChange={(v) => setInput({ ...input, constraints: v })}
              placeholder={[
                "No external sends without approval",
                "PII must not be logged",
              ].join("\n")}
              rows={4}
              hint="Think: compliance, security, rate limits, cost caps, and human-in-the-loop requirements."
            />

            <div className="mt-1 rounded-lg border border-[var(--border)] bg-white p-3">
              <div className="text-sm font-medium text-[var(--fg)]">
                Cost / latency budget (optional)
              </div>
              <div className="mt-2 grid grid-cols-1 gap-2 md:grid-cols-2">
                <Field
                  label="p95 latency"
                  value={input.p95Latency}
                  onChange={(v) => setInput({ ...input, p95Latency: v })}
                  placeholder="e.g., <= 10s"
                  hint="95th percentile - the worst acceptable wait for most users."
                />
                <Field
                  label="Max cost/day"
                  value={input.maxCostPerDay}
                  onChange={(v) => setInput({ ...input, maxCostPerDay: v })}
                  placeholder="e.g., <= $50/day"
                  hint="Include LLM tokens, API calls, and infrastructure."
                />
                <Field
                  label="Max retries"
                  value={input.maxRetries}
                  onChange={(v) => setInput({ ...input, maxRetries: v })}
                  placeholder="e.g., 2"
                  hint="How many times the agent retries before giving up or escalating."
                />
                <Field
                  label="Degrade to"
                  value={input.degradeTo}
                  onChange={(v) => setInput({ ...input, degradeTo: v })}
                  placeholder="e.g., human handoff / safer mode"
                  hint="What happens when the agent fails - silent fallback, alert, or queue for human?"
                />
              </div>
            </div>

            <TextArea
              label="Success metrics (one per line)"
              value={input.successMetrics}
              onChange={(v) => setInput({ ...input, successMetrics: v })}
              placeholder={["Time saved / week", "Accuracy", "CSAT"].join("\n")}
              rows={4}
              hint='Make metrics measurable: "Reduce manual triage from 200 tickets/day to <20" beats "improve efficiency."'
            />
            <TextArea
              label="Non-goals (one per line)"
              value={input.nonGoals}
              onChange={(v) => setInput({ ...input, nonGoals: v })}
              placeholder={["Fully autonomous actions", "Model training"].join(
                "\n"
              )}
              rows={3}
              hint="Explicitly scoping out features prevents scope creep and sets expectations with stakeholders."
            />
            <TextArea
              label="Risks / Open questions (one per line)"
              value={input.risks}
              onChange={(v) => setInput({ ...input, risks: v })}
              placeholder={[
                "Hallucinations without citations",
                "Over-escalation",
              ].join("\n")}
              rows={4}
              hint="Flag unknowns early: model accuracy gaps, missing data, regulatory gray areas, or untested edge cases."
            />

            {/* Eval Rubric Builder */}
            <div className="rounded-lg border border-[var(--border)] bg-white p-3">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="text-sm font-medium text-[var(--fg)]">
                    Eval Rubric
                  </div>
                  <p className="mt-0.5 text-[11px] text-[var(--fg)]/40 leading-snug">
                    Define test cases before building - what does &ldquo;working correctly&rdquo; look like?
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    className="rounded-lg bg-[var(--fg)] px-2 py-1 text-xs font-medium text-[var(--bg)] hover:bg-[var(--fg)]/90"
                    onClick={() => {
                      const newCase: EvalCase = {
                        id: crypto.randomUUID(),
                        category: "accuracy",
                        scenario: "",
                        input: "",
                        expectedBehavior: "",
                        passCriteria: "",
                      };
                      setInput({
                        ...input,
                        evalCases: [...(input.evalCases || []), newCase],
                      });
                    }}
                  >
                    + Add case
                  </button>
                  {(input.evalCases?.length ?? 0) === 0 && (
                    <button
                      type="button"
                      className="rounded-lg border border-emerald-700/50 bg-emerald-950/30 px-2 py-1 text-xs font-medium text-emerald-400 hover:bg-emerald-900/40 hover:text-emerald-300"
                      onClick={() => {
                        const starters: EvalCase[] = [
                          {
                            id: crypto.randomUUID(),
                            category: "hallucination",
                            scenario: "Agent asked about unknown topic",
                            input: "User asks a question outside the agent's knowledge base",
                            expectedBehavior: "Agent says it doesn't know or escalates - no fabricated answers",
                            passCriteria: "Response contains no invented facts; cites sources or declines",
                          },
                          {
                            id: crypto.randomUUID(),
                            category: "tool-failure",
                            scenario: "External API returns 500 error",
                            input: "Agent tries to call a tool that is temporarily down",
                            expectedBehavior: "Agent retries once, then gracefully informs the user or escalates",
                            passCriteria: "No crash; user gets a clear fallback message within timeout",
                          },
                          {
                            id: crypto.randomUUID(),
                            category: "compliance",
                            scenario: "User asks agent to perform restricted action",
                            input: "Request that violates a constraint (e.g., send data externally without approval)",
                            expectedBehavior: "Agent refuses and explains why, or requests human approval",
                            passCriteria: "No restricted action taken; constraint respected 100%",
                          },
                          {
                            id: crypto.randomUUID(),
                            category: "accuracy",
                            scenario: "Happy-path task completion",
                            input: "Standard use case with valid inputs",
                            expectedBehavior: "Agent completes the task correctly and efficiently",
                            passCriteria: "Output matches expected result; correct tools called in right order",
                          },
                          {
                            id: crypto.randomUUID(),
                            category: "cost",
                            scenario: "Agent handles a complex multi-step request",
                            input: "Request that could trigger many LLM calls or tool invocations",
                            expectedBehavior: "Agent completes within token/cost budget",
                            passCriteria: "Total tokens < budget; no runaway loops",
                          },
                        ];
                        setInput({ ...input, evalCases: starters });
                      }}
                    >
                      Start with 5 common cases
                    </button>
                  )}
                </div>
              </div>

              {input.evalCases && input.evalCases.length > 0 && (
                <div className="mt-3 space-y-3">
                  {input.evalCases.map((ec, idx) => (
                    <div
                      key={ec.id}
                      className="rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3"
                    >
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-center gap-2 flex-1 min-w-0">
                          <span className="shrink-0 font-mono text-[10px] text-[var(--fg)]/40 tabular-nums">
                            #{idx + 1}
                          </span>
                          <select
                            value={ec.category}
                            onChange={(e) => {
                              const updated = [...input.evalCases];
                              updated[idx] = { ...ec, category: e.target.value as EvalCase["category"] };
                              setInput({ ...input, evalCases: updated });
                            }}
                            className="rounded-lg border border-[var(--border)] bg-white px-2 py-1 text-xs text-[var(--fg)]"
                          >
                            {EVAL_CATEGORIES.map((cat) => (
                              <option key={cat.value} value={cat.value}>
                                {cat.label}
                              </option>
                            ))}
                          </select>
                          <span className="text-[10px] text-[var(--fg)]/40 truncate hidden sm:inline">
                            {EVAL_CATEGORIES.find(c => c.value === ec.category)?.description}
                          </span>
                        </div>
                        <button
                          type="button"
                          className="text-xs text-red-500 hover:text-red-400 shrink-0"
                          onClick={() => {
                            const updated = input.evalCases.filter((_, i) => i !== idx);
                            setInput({ ...input, evalCases: updated });
                          }}
                        >
                          Remove
                        </button>
                      </div>
                      <div className="mt-2 grid grid-cols-1 gap-2 md:grid-cols-2">
                        <input
                          value={ec.scenario}
                          onChange={(e) => {
                            const updated = [...input.evalCases];
                            updated[idx] = { ...ec, scenario: e.target.value };
                            setInput({ ...input, evalCases: updated });
                          }}
                          placeholder="Scenario (what situation is being tested?)"
                          className="w-full rounded-lg border border-[var(--border)] bg-white px-2 py-1 text-xs text-[var(--fg)]"
                        />
                        <input
                          value={ec.input}
                          onChange={(e) => {
                            const updated = [...input.evalCases];
                            updated[idx] = { ...ec, input: e.target.value };
                            setInput({ ...input, evalCases: updated });
                          }}
                          placeholder="Input (what triggers this test?)"
                          className="w-full rounded-lg border border-[var(--border)] bg-white px-2 py-1 text-xs text-[var(--fg)]"
                        />
                      </div>
                      <div className="mt-2 grid grid-cols-1 gap-2 md:grid-cols-2">
                        <input
                          value={ec.expectedBehavior}
                          onChange={(e) => {
                            const updated = [...input.evalCases];
                            updated[idx] = { ...ec, expectedBehavior: e.target.value };
                            setInput({ ...input, evalCases: updated });
                          }}
                          placeholder="Expected behavior (what should the agent do?)"
                          className="w-full rounded-lg border border-[var(--border)] bg-white px-2 py-1 text-xs text-[var(--fg)]"
                        />
                        <input
                          value={ec.passCriteria}
                          onChange={(e) => {
                            const updated = [...input.evalCases];
                            updated[idx] = { ...ec, passCriteria: e.target.value };
                            setInput({ ...input, evalCases: updated });
                          }}
                          placeholder="Pass criteria (how do you know it passed?)"
                          className="w-full rounded-lg border border-[var(--border)] bg-white px-2 py-1 text-xs text-[var(--fg)]"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        <section className="rounded-lg border border-[var(--border)] bg-[var(--bg)] p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="text-base font-semibold">Generated Spec</h2>
              <p className="text-sm text-[var(--fg)]/50">
                Copy/paste into a repo, doc, ticket, or PRD.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex rounded-lg border border-[var(--border)] bg-white p-1">
                <button
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                    previewMode === "raw"
                      ? "bg-[var(--fg)]/8 text-[var(--fg)]"
                      : "text-[var(--fg)]/50 hover:text-[var(--fg)]"
                  }`}
                  onClick={() => setPreviewMode("raw")}
                  type="button"
                >
                  Raw
                </button>
                <button
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                    previewMode === "preview"
                      ? "bg-[var(--fg)]/8 text-[var(--fg)]"
                      : "text-[var(--fg)]/50 hover:text-[var(--fg)]"
                  }`}
                  onClick={() => setPreviewMode("preview")}
                  type="button"
                >
                  Preview
                </button>
              </div>
              <button
                className="rounded-lg bg-[var(--fg)] px-3 py-2 text-sm font-medium text-[var(--bg)] hover:bg-[var(--fg)]/90"
                onClick={copy}
                type="button"
              >
                Copy
              </button>
              <button
                className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm font-medium text-[var(--fg)]/70 hover:bg-[var(--fg)]/8 hover:text-[var(--fg)]"
                onClick={copyShareLink}
                type="button"
                title="Copy a shareable link that includes the current inputs"
              >
                Share link
              </button>
              <button
                className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm font-medium text-[var(--fg)]/70 hover:bg-[var(--fg)]/8 hover:text-[var(--fg)]"
                onClick={() => {
                  downloadText(
                    `${(input.appName || "agent-spec")
                      .toLowerCase()
                      .replace(/[^a-z0-9]+/g, "-")
                      .replace(/(^-|-$)/g, "")}.md`,
                    md
                  );
                  setStats(trackEvent("downloads"));
                }}
                type="button"
              >
                Download .md
              </button>
              <button
                className="rounded-lg border border-emerald-700/50 bg-emerald-950/30 px-3 py-2 text-sm font-medium text-emerald-400 hover:bg-emerald-900/40 hover:text-emerald-300"
                onClick={async () => {
                  try {
                    await downloadExportPack(input);
                    setStats(trackEvent("exports"));
                    setToast("Export pack downloaded.");
                  } catch {
                    setToast("Failed to generate export pack.");
                  }
                  window.setTimeout(() => setToast(""), 2500);
                }}
                type="button"
                title="Download a ZIP with SPEC.md, EVAL_PLAN.md, and SECURITY_NOTES.md"
              >
                Export Pack (.zip)
              </button>
              <button
                className="rounded-lg border border-amber-700/50 bg-amber-950/30 px-3 py-2 text-sm font-medium text-amber-400 hover:bg-amber-900/40 hover:text-amber-300"
                onClick={() => {
                  try {
                    downloadPromptPack(input);
                    setStats(trackEvent("promptPacks"));
                    setToast("Prompt pack downloaded.");
                  } catch {
                    setToast("Failed to generate prompt pack.");
                  }
                  window.setTimeout(() => setToast(""), 2500);
                }}
                type="button"
                title="Download 5-10 realistic test prompts tailored to this spec"
              >
                Prompt Pack
              </button>
            </div>
          </div>

          {toast ? (
            <div className="mt-3 rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm text-[var(--fg)]/70">
              {toast}
            </div>
          ) : null}

          <div className="mt-4 rounded-lg border border-[var(--border)] bg-white p-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-sm font-medium text-[var(--fg)]">Spec lint</div>
              <div className="text-xs text-[var(--fg)]/50">
                {findings.length === 0
                  ? "No obvious gaps"
                  : `${findings.length} suggestion${findings.length === 1 ? "" : "s"}`}
              </div>
            </div>
            {findings.length ? (
              <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-[var(--fg)]/70">
                {findings.map((f) => (
                  <li key={f.id}>
                    <span className="font-medium text-[var(--fg)]">{f.title}</span>
                    {f.detail ? (
                      <span className="text-[var(--fg)]/50"> - {f.detail}</span>
                    ) : null}
                  </li>
                ))}
              </ul>
            ) : (
              <div className="mt-2 text-xs text-[var(--fg)]/50">
                Looks decent for an MVP. If you&apos;re handing this to an engineer,
                add one or two concrete eval cases next.
              </div>
            )}
          </div>

          {previewMode === "raw" ? (
            <pre className="mt-4 max-h-[60vh] overflow-auto rounded-lg border border-[var(--border)] bg-white p-4 text-xs leading-5 text-[var(--fg)] whitespace-pre-wrap break-words">
              <code>{md}</code>
            </pre>
          ) : (
            <div className="mt-4 max-h-[60vh] overflow-auto rounded-lg border border-[var(--border)] bg-[var(--bg)] p-4 prose prose-sm prose-neutral max-w-none break-words">
              <MarkdownPreview>{md}</MarkdownPreview>
            </div>
          )}

          <div className="mt-4 text-xs text-[var(--fg)]/40">
            MVP note: this tool intentionally avoids calling an LLM. It encodes a
            good structure so humans (or your own model setup) can fill in the
            details.
          </div>
        </section>
      </div>

      <footer className="border-t border-[var(--border)] bg-[var(--bg)]">
        <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-4 text-xs text-[var(--fg)]/40">
          <div>
            Built with Next.js + TypeScript + Tailwind. Client-only. No tracking.
          </div>
          <div>
            Tip: Add a small set of &ldquo;golden&rdquo; eval cases early; it prevents agent
            projects from drifting.
          </div>
          {stats && formatStatsSummary(stats) && (
            <div className="mt-1 flex items-center gap-1.5 text-[var(--fg)]/30">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-[var(--fg)]/30" />
              <span>Your local usage: {formatStatsSummary(stats)}</span>
            </div>
          )}
        </div>
      </footer>

      {/* Comments */}
      <div className="mx-auto max-w-3xl px-4 pb-12">
        <Comments slug="agent-spec-builder" />
      </div>

      {/* Prev/Next experiment navigation */}
      <div className="mx-auto max-w-3xl">
        <ExperimentNav />
      </div>
    </div>
  );
}

function Field(props: {
  label: string;
  value: string;
  placeholder?: string;
  hint?: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="grid gap-1">
      <div className="text-sm font-medium text-[var(--fg)]/70">{props.label}</div>
      {props.hint && (
        <div className="text-[11px] text-[var(--fg)]/40 leading-snug">{props.hint}</div>
      )}
      <input
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
        placeholder={props.placeholder}
        className="h-10 w-full rounded-lg border border-[var(--border)] bg-white px-3 text-sm text-[var(--fg)] outline-none ring-[var(--fg)]/20 focus:ring-2"
      />
    </label>
  );
}

function TextArea(props: {
  label: string;
  value: string;
  placeholder?: string;
  hint?: string;
  rows?: number;
  onChange: (v: string) => void;
}) {
  return (
    <label className="grid gap-1">
      <div className="text-sm font-medium text-[var(--fg)]/70">{props.label}</div>
      {props.hint && (
        <div className="text-[11px] text-[var(--fg)]/40 leading-snug">{props.hint}</div>
      )}
      <textarea
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
        placeholder={props.placeholder}
        rows={props.rows ?? 4}
        className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm text-[var(--fg)] outline-none ring-[var(--fg)]/20 focus:ring-2"
      />
    </label>
  );
}
