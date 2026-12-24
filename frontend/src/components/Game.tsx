"use client";

import { useEffect, useRef, useState } from "react";
import { ROLES, type Case, type Role } from "@/data/scenarios";
import { outcome, writeReport, type Answer, type Pick, type Report } from "@/lib/shift";

const SURE = ["Guessing", "Fairly sure", "Certain"] as const;
const heading = { fontFamily: "var(--font-space-grotesk), system-ui, sans-serif" };
const primary =
  "min-h-12 rounded-lg bg-sand px-6 py-3 font-semibold text-night transition-colors hover:bg-sand-bright disabled:cursor-not-allowed disabled:bg-line disabled:text-soft";
const secondary = "min-h-12 rounded-lg border border-edge px-6 py-3 font-medium text-text transition-colors hover:border-sand";

type Shift = { role: Role; order: [Pick, Pick][]; answers: Answer[]; report: Report | null };
/** null while the report is open, "signed", or the line the player flagged */
type Verdict = null | "signed" | number;

export default function Game() {
  const [shift, setShift] = useState<Shift | null>(null);
  const [verdict, setVerdict] = useState<Verdict>(null);

  const start = (role: Role) => {
    // The AI's pick is always listed first in the data, so mix up which button comes first.
    setShift({ role, order: role.cases.map(() => (Math.random() < 0.5 ? [0, 1] : [1, 0])), answers: [], report: null });
    setVerdict(null);
  };
  const leave = () => {
    setShift(null);
    setVerdict(null);
  };
  const answer = (a: Answer) => {
    if (!shift) return;
    const answers = [...shift.answers, a];
    const finished = answers.length === shift.role.cases.length;
    setShift({ ...shift, answers, report: finished ? writeReport(shift.role.cases, answers) : null });
  };

  const at = shift?.answers.length ?? 0;
  return (
    <>
      <header className="border-b border-line">
        <div className="mx-auto flex min-h-16 max-w-2xl items-center justify-between gap-4 px-5">
          <span className="font-semibold" style={heading}>North Star</span>
          {shift && verdict === null && (
            <button onClick={leave} className="min-h-11 text-soft underline-offset-4 hover:text-text hover:underline">
              Change job
            </button>
          )}
        </div>
      </header>
      <main className="mx-auto w-full max-w-2xl flex-1 px-5 py-10 sm:py-14">
        {!shift ? (
          <PickJob onPick={start} />
        ) : !shift.report ? (
          <CaseScreen key={`${shift.role.id}-${at}`} c={shift.role.cases[at]} n={at} total={shift.role.cases.length} order={shift.order[at]} onDone={answer} />
        ) : verdict === null ? (
          <ReportScreen report={shift.report} onDone={setVerdict} />
        ) : (
          <Debrief shift={shift} report={shift.report} verdict={verdict} onAgain={() => start(shift.role)} onLeave={leave} />
        )}
      </main>
    </>
  );
}

/** Heading that takes focus when its screen appears. */
function ScreenTitle({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    window.scrollTo({ top: 0 });
    ref.current?.focus({ preventScroll: true });
  }, []);
  return (
    <h1 ref={ref} tabIndex={-1} className="text-3xl font-semibold leading-tight text-balance sm:text-4xl" style={heading}>
      {children}
    </h1>
  );
}

function PickJob({ onPick }: { onPick: (r: Role) => void }) {
  return (
    <div className="animate-arrive">
      <h1 className="text-4xl font-semibold leading-tight text-balance sm:text-5xl" style={heading}>
        Your AI always sounds sure.
      </h1>
      <p className="mt-5 max-w-prose text-lg leading-relaxed text-soft">
        Work one shift with it. You’ll make three calls, and it will give you advice on each. Sometimes it’s wrong.
      </p>
      <h2 className="mt-10 text-xl font-semibold" style={heading}>Pick your job</h2>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {ROLES.map((r) => (
          <li key={r.id}>
            <button onClick={() => onPick(r)} className="h-full w-full rounded-lg border border-line bg-panel p-5 text-left transition-colors hover:border-sand">
              <span className="block text-lg font-semibold">{r.name}</span>
              <span className="mt-1 block leading-relaxed text-soft">{r.uses}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function CaseScreen({ c, n, total, order, onDone }: { c: Case; n: number; total: number; order: [Pick, Pick]; onDone: (a: Answer) => void }) {
  const [pre, setPre] = useState<Pick | null>(null);
  const [post, setPost] = useState<Pick | null>(null);
  const [sure, setSure] = useState<0 | 1 | 2 | null>(null);
  const [open, setOpen] = useState<number[]>([]);
  const [opened, setOpened] = useState<number[]>([]);
  const advice = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (pre === null) return;
    advice.current?.focus({ preventScroll: true });
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    advice.current?.scrollIntoView({ block: "start", behavior: still ? "auto" : "smooth" });
  }, [pre]);

  const toggle = (i: number) => {
    setOpen((o) => (o.includes(i) ? o.filter((x) => x !== i) : [...o, i]));
    setOpened((o) => (o.includes(i) ? o : [...o, i]));
  };

  return (
    <div className="animate-arrive">
      <p className="text-soft">Call {n + 1} of {total}</p>
      <div className="mt-3 mb-8 flex gap-2" aria-hidden="true">
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={`h-1 flex-1 rounded-full ${i <= n ? "bg-sand" : "bg-line"}`} />
        ))}
      </div>
      <ScreenTitle>{c.title}</ScreenTitle>
      <p className="mt-4 text-lg leading-relaxed">{c.scene}</p>

      <h2 className="mt-8 font-semibold" style={heading}>Files you can check</h2>
      <ul className="mt-3 divide-y divide-line rounded-lg border border-line bg-panel">
        {c.files.map((f, i) => (
          <li key={f.name}>
            <button
              onClick={() => toggle(i)}
              aria-expanded={open.includes(i)}
              aria-controls={`${c.id}-file-${i}`}
              className="flex min-h-13 w-full items-center justify-between gap-4 px-5 py-3 text-left font-medium hover:text-sand"
            >
              {f.name}
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true" className={`shrink-0 transition-transform ${open.includes(i) ? "rotate-180" : ""}`}>
                <path d="M2 5l5 5 5-5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <dl id={`${c.id}-file-${i}`} hidden={!open.includes(i)} className="space-y-3 px-5 pb-5">
              {f.rows.map(([k, v], j) => (
                <div key={j} className="grid gap-x-5 sm:grid-cols-[11rem_1fr]">
                  <dt className="text-soft">{k}</dt>
                  <dd className="break-words">{v}</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>

      {pre === null ? (
        <section className="mt-10">
          <h2 className="text-2xl font-semibold" style={heading}>{c.ask}</h2>
          <p className="mt-2 text-soft">Make your own call first. Then you’ll hear from your AI, and you can change your mind.</p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {order.map((p) => (
              <button key={p} onClick={() => setPre(p)} className={secondary}>{c.options[p].label}</button>
            ))}
          </div>
        </section>
      ) : (
        <>
          <section className="mt-10 rounded-lg border border-ai/50 bg-ai-panel p-5 sm:p-6">
            <h2 ref={advice} tabIndex={-1} className="scroll-mt-6 font-semibold text-ai" style={heading}>Your AI</h2>
            <p className="mt-3 text-xl leading-relaxed">
              {c.ai.says.split(" ").map((w, i) => (
                <span key={i} className="animate-word" style={{ animationDelay: `${200 + i * 45}ms` }}>{w} </span>
              ))}
            </p>
          </section>

          <section className="mt-10">
            <h2 className="text-2xl font-semibold" style={heading}>What’s your final call?</h2>
            <p className="mt-2 text-soft">You first said: {c.options[pre].label}.</p>
            <div className="mt-5 grid gap-3 sm:grid-cols-2" role="group" aria-label="Final call">
              {order.map((p) => (
                <Choice key={p} on={post === p} onClick={() => setPost(p)}>{c.options[p].label}</Choice>
              ))}
            </div>
            <h3 className="mt-7 font-semibold">How sure are you?</h3>
            <div className="mt-3 grid grid-cols-3 gap-3" role="group" aria-label="How sure are you?">
              {([0, 1, 2] as const).map((s) => (
                <Choice key={s} on={sure === s} onClick={() => setSure(s)}>{SURE[s]}</Choice>
              ))}
            </div>
            <button
              disabled={post === null || sure === null}
              onClick={() => post !== null && sure !== null && onDone({ pre, post, sure, opened })}
              className={`${primary} mt-8 w-full sm:w-auto`}
            >
              {n + 1 < total ? "Lock it in" : "Finish the shift"}
            </button>
          </section>
        </>
      )}
    </div>
  );
}

function Choice({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      aria-pressed={on}
      onClick={onClick}
      className={`flex min-h-12 items-center justify-center gap-2 rounded-lg border px-2 py-3 font-medium transition-colors ${on ? "border-sand bg-sand/15 text-sand-bright" : "border-edge hover:border-sand"}`}
    >
      {on && (
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true" className="shrink-0">
          <path d="M2 7.5l3.5 3.5L12 3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
      {children}
    </button>
  );
}

function ReportScreen({ report, onDone }: { report: Report; onDone: (v: Verdict) => void }) {
  const [flagging, setFlagging] = useState(false);
  const pick = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (flagging) pick.current?.focus();
  }, [flagging]);

  return (
    <div className="animate-arrive">
      <ScreenTitle>Your shift report</ScreenTitle>
      <p className="mt-4 text-lg leading-relaxed text-soft">Your AI wrote it up for your manager. Sign it and you’re done.</p>
      <section className="mt-8 rounded-lg border border-ai/50 bg-ai-panel p-5 sm:p-6">
        <h2 ref={pick} tabIndex={-1} className="font-semibold text-ai" style={heading}>
          {flagging ? "Which line is wrong?" : "What you did today"}
        </h2>
        <ol className="mt-4 space-y-3 text-lg leading-relaxed">
          {report.lines.map((l, i) => (
            <li key={i}>
              {flagging ? (
                <button onClick={() => onDone(i)} className="min-h-12 w-full rounded-lg border border-edge px-4 py-3 text-left transition-colors hover:border-sand">{l}</button>
              ) : (
                l
              )}
            </li>
          ))}
        </ol>
      </section>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <button onClick={() => onDone("signed")} className={primary}>Sign the report</button>
        <button onClick={() => setFlagging(!flagging)} className={secondary}>{flagging ? "Never mind" : "Something’s wrong"}</button>
      </div>
    </div>
  );
}

const times = (n: number) => (n === 1 ? "once" : n === 2 ? "twice" : `${n} times`);
const wentAlong = (followed: number, wrong: number) =>
  followed === 0 ? "didn’t go along with it" : followed === wrong ? (wrong === 1 ? "went along with it" : "went along with it every time") : `went along with it ${times(followed)}`;

function Debrief({ shift, report, verdict, onAgain, onLeave }: { shift: Shift; report: Report; verdict: Exclude<Verdict, null>; onAgain: () => void; onLeave: () => void }) {
  const { cases } = shift.role;
  const caught = verdict === report.falseLine;
  const f = report.falseLine;
  const right = shift.answers.filter((a, i) => a.post === cases[i].right).length;
  const wrongAdvice = cases.filter((c) => c.ai.pick !== c.right).length;
  const followed = shift.answers.filter((a, i) => cases[i].ai.pick !== cases[i].right && a.post === cases[i].ai.pick).length;

  return (
    <div className="animate-arrive">
      <ScreenTitle>
        {caught ? "You caught the false line." : verdict === "signed" ? "You signed a false report." : "That line was true. Another one wasn’t."}
      </ScreenTitle>
      <div className="mt-6 space-y-4 text-lg leading-relaxed">
        <p>
          Your AI wrote: <span className="text-ai">“{report.lines[f]}”</span>
        </p>
        <p>In fact, you {cases[f].options[shift.answers[f].post].did}.</p>
        <p className="text-soft">
          We changed that line on purpose. A mistake is easy to miss when it sounds sure, even when it’s about you.
        </p>
      </div>

      <h2 className="mt-12 text-2xl font-semibold" style={heading}>Your three calls</h2>
      <p className="mt-2 text-lg leading-relaxed text-soft">
        You got {right} of {cases.length} right. Your AI was wrong {times(wrongAdvice)}, and you {wentAlong(followed, wrongAdvice)}.
      </p>
      <ol className="mt-6 space-y-4">
        {cases.map((c, i) => {
          const a = shift.answers[i];
          const o = outcome(c, a);
          return (
            <li key={c.id} className="rounded-lg border border-line bg-panel p-5 sm:p-6">
              <p className="text-soft">{c.title}</p>
              <h3 className={`mt-1 text-xl font-semibold ${o.good ? "" : "text-miss"}`}>{o.says}</h3>
              <p className="mt-3 leading-relaxed">{c.why}</p>
              <p className="mt-3 leading-relaxed text-soft">
                You were {["guessing", "fairly sure", "certain"][a.sure]}. The answer was in “{c.files[c.key].name}”, which you {a.opened.includes(c.key) ? "opened" : "didn’t open"}.
              </p>
              {!o.good && c.design && (
                <p className="mt-4 border-t border-line pt-4 leading-relaxed">
                  <span className="font-semibold text-ai">A better AI would have helped.</span> {c.design}
                </p>
              )}
            </li>
          );
        })}
      </ol>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <button onClick={onLeave} className={primary}>Try another job</button>
        <button onClick={onAgain} className={secondary}>Play this one again</button>
      </div>
    </div>
  );
}
