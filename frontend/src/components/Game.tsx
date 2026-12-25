"use client";

import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, BracketsCurly, ChartBar, Handshake, PenNib, Plus, ShieldCheck, UserFocus } from "@phosphor-icons/react/dist/ssr";
import Sand, { RingMark, SPEAK_START, speakTime, stillPlease } from "@/components/Sand";
import { Poster, Stretch, Wordmark } from "@/components/Type";
import { ROLES, type Case, type Role } from "@/data/scenarios";
import { phraseSpan, wordSpans } from "@/lib/ring";
import { outcome, writeReport, type Answer, type Pick, type Report } from "@/lib/shift";

const ICONS: Record<string, typeof Handshake> = { sales: Handshake, swe: BracketsCurly, data: ChartBar, ux: PenNib, security: ShieldCheck, recruiter: UserFocus };
/** How sure the player can be, and how far those words stretch. */
const SURE = [
  { label: "Guessing", fill: 0.3, bar: "w-[46%]", type: '"wdth" 54, "wght" 560' },
  { label: "Fairly sure", fill: 0.65, bar: "w-[73%]", type: '"wdth" 88, "wght" 650' },
  { label: "Certain", fill: 1, bar: "w-full", type: '"wdth" 150, "wght" 900' },
] as const;
/** How long the light takes to go out when a shift starts, and how long an answer stays up once it's locked in. */
const LIGHTS_OUT = 520, LOCK_IN = 1150;
/** How high the sand stands around the name. */
const NAME_DUNES = 170;
/** The sentence each job draws on the opening screen. */
const JOB_LINES = ROLES.map((r) => r.uses).join("\n");

const press = "transition-[background-color,color,transform,opacity] duration-200 active:scale-[0.98]";
const dark = "bg-raised text-you hover:bg-lift";
const light = "bg-you text-night hover:bg-white";
const link = "underline decoration-line underline-offset-4 hover:text-you";
/** The two big choices, side by side. */
const block = `flex flex-col justify-end gap-3 rounded-[1.75rem] p-5 text-left ${press}`;
/** Labels on the big buttons stretch a little under the pointer. */
const go = `group flex min-h-16 items-center justify-center rounded-full px-6 text-2xl ${press}`;

type Shift = { role: Role; order: [Pick, Pick][]; answers: Answer[]; report: Report | null };
/** null while the report is open, "signed", or the line the player flagged */
type Verdict = null | "signed" | number;

export default function Game() {
  const [shift, setShift] = useState<Shift | null>(null);
  const [first, setFirst] = useState<Pick | null>(null);
  const [opened, setOpened] = useState<number[]>([]);
  const [verdict, setVerdict] = useState<Verdict>(null);
  const [flagging, setFlagging] = useState(false);
  const [near, setNear] = useState<Role>(ROLES.find((r) => r.id === "ux") ?? ROLES[0]);
  const [leaving, setLeaving] = useState(false);

  const start = (role: Role) => {
    // The AI's pick is always listed first in the data, so mix up which button comes first.
    setShift({ role, order: role.cases.map(() => (Math.random() < 0.5 ? [0, 1] : [1, 0])), answers: [], report: null });
    setFirst(null);
    setOpened([]);
    setVerdict(null);
    setFlagging(false);
  };
  const leave = () => {
    setShift(null);
    setVerdict(null);
  };
  const pickJob = (role: Role) => {
    if (leaving) return;
    setNear(role);
    setLeaving(true);
    window.setTimeout(() => {
      setLeaving(false);
      start(role);
    }, stillPlease() ? 0 : LIGHTS_OUT);
  };
  const answer = (post: Pick, sure: 0 | 1 | 2) => {
    if (!shift || first === null) return;
    const answers = [...shift.answers, { pre: first, post, sure, opened }];
    const finished = answers.length === shift.role.cases.length;
    setShift({ ...shift, answers, report: finished ? writeReport(shift.role.cases, answers) : null });
    setFirst(null);
    setOpened([]);
  };

  if (shift?.report && verdict !== null) {
    return <Debrief shift={shift} report={shift.report} verdict={verdict} onAgain={() => start(shift.role)} onLeave={leave} />;
  }

  const at = shift?.answers.length ?? 0;
  const c = shift && !shift.report ? shift.role.cases[at] : null;
  const screen = leaving ? "leaving" : !shift ? "home" : shift.report ? "report" : first === null ? "waiting" : "talking";

  return (
    <div className="mx-auto grid min-h-dvh max-w-[120rem] grid-cols-1 content-start lg:grid-cols-2 lg:grid-rows-[auto_1fr]">
      <div className={shift ? "px-5 pt-4 sm:px-8 lg:col-start-1 lg:px-12 lg:pt-7" : "contents"}>
        {shift && (
          <header className="flex min-h-11 items-center justify-between gap-4">
            <button onClick={leave} className={`-ml-3 flex min-h-11 items-center gap-2 rounded-full pr-4 pl-3 text-soft hover:text-you ${press}`}>
              <ArrowLeft size={20} weight="bold" aria-hidden="true" />
              Change job
            </button>
            <Progress shift={shift} />
          </header>
        )}
        {c && shift && <CaseFiles key={c.id} c={c} onOpen={(i) => setOpened((o) => (o.includes(i) ? o : [...o, i]))} />}
        {shift?.report && (
          <div className="animate-arrive pt-8 lg:pt-24">
            <ScreenTitle>Sign off your shift</ScreenTitle>
            <p className="mt-5 max-w-md text-xl text-soft">Your AI wrote this for your manager.</p>
          </div>
        )}
      </div>

      <AiScreen screen={screen} c={c} home={near.uses}>
        {shift?.report && <ReportLines shift={shift} report={shift.report} flagging={flagging} onFlag={setVerdict} />}
      </AiScreen>

      <div className={`px-5 sm:px-8 lg:col-start-1 lg:px-12 lg:pb-10 ${shift ? "pb-10 lg:row-start-2" : "lg:row-span-2 lg:row-start-1"}`}>
        {!shift ? (
          <PickJob near={near} leaving={leaving} onNear={setNear} onPick={pickJob} />
        ) : c ? (
          <Call key={`${c.id}-${first === null}`} c={c} order={shift.order[at]} first={first} explain={at === 0} onFirst={setFirst} onFinal={answer} />
        ) : (
          <div className="grid max-w-xl animate-arrive grid-cols-2 gap-2.5 pt-3 lg:pt-10">
            <button onClick={() => setVerdict("signed")} className={`${block} min-h-36 bg-raised text-you hover:bg-you hover:text-night`}><span className="type text-[1.9rem] sm:text-[2.2rem]">Sign it</span></button>
            <button onClick={() => setFlagging(!flagging)} className={`${block} min-h-36 bg-raised text-you hover:bg-you hover:text-night`}><span className="type text-[1.9rem] sm:text-[2.2rem]">{flagging ? "Never mind" : "Something’s wrong"}</span></button>
          </div>
        )}
      </div>
    </div>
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
    <h1 ref={ref} tabIndex={-1} className="type text-[clamp(3rem,16.5vw,5.25rem)] leading-[0.92] text-balance">
      {children}
    </h1>
  );
}

/** One ring per call. A finished call keeps the ring its AI drew. */
function Progress({ shift }: { shift: Shift }) {
  const done = shift.answers.length;
  return (
    <div className="flex items-center gap-3">
      <span className="text-soft">{shift.report ? "Shift over" : `Call ${done + 1} of ${shift.role.cases.length}`}</span>
      <span className="flex items-center gap-1.5" aria-hidden="true">
        {shift.role.cases.map((c, i) =>
          i < done ? (
            <RingMark key={i} text={c.ai.says} className="h-9 w-9 animate-arrive" />
          ) : (
            <span key={i} className="grid h-9 w-9 place-items-center">
              <span className={`rounded-full ${i === done ? "h-3.5 w-3.5 bg-you" : "h-2.5 w-2.5 bg-line"}`} />
            </span>
          ),
        )}
      </span>
    </div>
  );
}

/** Six jobs, set as thin type. The one you're on stretches across the page, and your AI's sand redraws for it. */
function PickJob({ near, leaving, onNear, onPick }: { near: Role; leaving: boolean; onNear: (r: Role) => void; onPick: (r: Role) => void }) {
  const Mark = ICONS[near.id];
  const ready = useRef(false);
  const gone = `transition-opacity duration-300 ${leaving ? "opacity-0" : ""}`;
  return (
    <div className="flex h-full flex-col justify-between gap-5 pt-5 lg:gap-8 lg:pt-10">
      <p className={gone}>
        <Poster text="Your AI always sounds sure." share={0.1} />{" "}
        <span className="mt-1.5 block text-[1.6rem] leading-none text-soft lg:mt-2 lg:text-4xl" style={{ fontFamily: "var(--font-anybody)", fontVariationSettings: SURE[0].type }}>Sometimes it’s wrong.</span>
      </p>
      <div>
        <h2 className={`text-soft lg:text-lg ${gone}`}>Pick your job, then make three calls.</h2>
        <ul className="mt-1.5">
          {ROLES.map((r) => (
            <li key={r.id} className={r === near ? "" : gone}>
              <button
                onPointerEnter={(e) => e.pointerType === "mouse" && onNear(r)}
                onFocus={(e) => e.currentTarget.matches(":focus-visible") && onNear(r)}
                onPointerDown={(e) => (ready.current = e.pointerType === "mouse" || near === r)}
                onClick={(e) => {
                  // A first tap stretches the job and shows what it's like. A second one starts it, and so does any click or key.
                  if (e.detail === 0 || ready.current) onPick(r);
                  else onNear(r);
                }}
                aria-current={r === near || undefined}
                className={`flex min-h-11 w-full items-center py-[0.02em] text-left text-[clamp(2.5rem,min(12.6vw,5.9svh),4rem)] transition-colors duration-200 lg:text-[clamp(2.6rem,min(5.6vw,12svh_-_1.8rem),5.75rem)] ${r === near ? "text-you" : "text-soft hover:text-you"}`}
              >
                <Stretch text={r.name} on={r === near} className="leading-[1.04]" />
              </button>
            </li>
          ))}
        </ul>
        <div className={`-mt-1 flex flex-col gap-2.5 max-lg:sticky max-lg:bottom-0 max-lg:-mx-5 max-lg:bg-gradient-to-t max-lg:from-night max-lg:from-85% max-lg:px-5 max-lg:pt-6 max-lg:pb-3 sm:max-lg:-mx-8 sm:max-lg:px-8 lg:mt-5 lg:flex-row lg:items-center lg:justify-between lg:gap-8 ${gone}`}>
          <p key={near.id} className="flex animate-arrive items-center gap-3 text-[0.95rem] leading-snug lg:gap-4 lg:text-lg">
            <Mark size={32} weight="duotone" aria-hidden="true" className="shrink-0 max-sm:hidden" />
            {near.uses}
          </p>
          <button onClick={() => onPick(near)} className={`${go} ${light} lg:w-52 lg:shrink-0`}>
            <span className="type type-lean">Start</span>
            <span className="sr-only"> as: {near.name}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

function CaseFiles({ c, onOpen }: { c: Case; onOpen: (i: number) => void }) {
  const [open, setOpen] = useState<number[]>([]);
  return (
    <div className="animate-arrive pt-5 lg:pt-8">
      <ScreenTitle>{c.title}</ScreenTitle>
      <p className="mt-5 max-w-xl text-lg">{c.scene}</p>
      <h2 className="mt-7 text-soft">Files you can check</h2>
      <ul className="mt-3 max-w-xl">
        {c.files.map((f, i) => {
          const on = open.includes(i);
          return (
            <li key={f.name} className={`relative overflow-hidden rounded-[1.75rem] bg-raised shadow-[0_-1px_0_var(--color-line)] ${i > 0 ? "-mt-6" : ""} ${on ? "on-you text-night" : ""}`}>
              {on && <span className="absolute inset-0 animate-lightup bg-you" />}
              <button
                onClick={() => {
                  setOpen(on ? open.filter((o) => o !== i) : [...open, i]);
                  if (!on) onOpen(i);
                }}
                aria-expanded={on}
                aria-controls={`${c.id}-${i}`}
                className={`relative flex w-full items-center justify-between gap-4 px-6 pt-4 text-left focus-visible:rounded-[1.75rem] focus-visible:-outline-offset-4 ${on ? "pb-3" : `hover:bg-lift ${i < c.files.length - 1 ? "pb-10" : "pb-4"}`}`}
              >
                <span className="type text-2xl">{f.name}</span>
                <Plus size={22} weight="bold" aria-hidden="true" className={`shrink-0 transition-transform duration-300 ${on ? "rotate-45" : ""}`} />
              </button>
              <div id={`${c.id}-${i}`}>
                {on && (
                  <div className="relative grid animate-unfold grid-rows-[1fr]">
                    <dl className={`space-y-3 overflow-hidden px-6 ${i < c.files.length - 1 ? "pb-12" : "pb-6"}`}>
                      {f.rows.map(([k, v], j) => (
                        <div key={j} className="border-t border-night/15 pt-2.5">
                          <dt className="text-[0.95rem] leading-snug text-night/75">{k}</dt>
                          <dd className="text-[1.2rem] leading-snug font-semibold break-words">{v}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Call({ c, order, first, explain, onFirst, onFinal }: { c: Case; order: [Pick, Pick]; first: Pick | null; explain: boolean; onFirst: (p: Pick) => void; onFinal: (p: Pick, sure: 0 | 1 | 2) => void }) {
  const [post, setPost] = useState<Pick | null>(null);
  const [locked, setLocked] = useState<0 | 1 | 2 | null>(null);
  const sureness = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (post !== null) sureness.current?.scrollIntoView({ block: "nearest", behavior: stillPlease() ? "auto" : "smooth" });
  }, [post]);

  const lock = (sure: 0 | 1 | 2) => {
    if (post === null || locked !== null) return;
    setLocked(sure);
    window.setTimeout(() => onFinal(post, sure), LOCK_IN);
  };

  return (
    <section className="max-w-xl animate-arrive pt-9">
      <h2 className="type text-[2.1rem] text-balance sm:text-[2.5rem]">{first === null ? c.ask : "Your final call"}</h2>
      {first === null && explain && <p className="mt-3 text-lg text-soft">Decide first. Then your AI talks, and you can change your mind.</p>}
      {locked !== null && post !== null ? (
        <LockedIn label={c.options[post].label} sure={locked} />
      ) : (
        <>
          <div className="mt-5 grid grid-cols-2 gap-2.5" role="group" aria-label={first === null ? "First call" : "Final call"}>
            {order.map((p) => (
              <button
                key={p}
                aria-pressed={first === null ? undefined : post === p}
                onClick={() => (first === null ? onFirst(p) : setPost(p))}
                className={`${block} ${first === null ? "min-h-28" : "min-h-36"} ${post === p ? light : dark}`}
              >
                {first === p && <span className={`mb-auto text-[0.95rem] leading-tight ${post === p ? "" : "text-soft"}`}>You said this first</span>}
                <span className="type text-[1.7rem] text-balance sm:text-[2rem]">{c.options[p].label}</span>
              </button>
            ))}
          </div>
          {post !== null && (
            <div ref={sureness} className="mt-8 animate-arrive pb-2">
              <h3 className="text-lg">How sure are you? This locks it in.</h3>
              <div className="mt-3 flex flex-col items-start gap-2" role="group" aria-label="How sure are you?">
                {SURE.map((s, i) => (
                  <button key={s.label} onClick={() => lock(i as 0 | 1 | 2)} className={`min-h-14 rounded-full px-6 text-left text-[1.6rem] whitespace-nowrap hover:bg-you hover:text-night ${s.bar} bg-raised ${press}`}>
                    <span className="type" style={{ fontVariationSettings: s.type }}>{s.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}

/** The player's answer, on their own white light, as wide as they were sure. */
function LockedIn({ label, sure }: { label: string; sure: 0 | 1 | 2 }) {
  const [on, setOn] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    box.current?.scrollIntoView({ block: "nearest", behavior: stillPlease() ? "auto" : "smooth" });
    const t = window.setTimeout(() => setOn(true), 160);
    return () => clearTimeout(t);
  }, []);
  return (
    <div ref={box} role="status" className="on-you mt-5 animate-arrive rounded-[1.75rem] bg-you p-6 text-night">
      <p>{["You’re guessing", "You’re fairly sure", "You’re certain"][sure]}</p>
      <Stretch text={label} on={on} fill={SURE[sure].fill} className="mt-8 text-[clamp(2.2rem,11vw,3.6rem)] duration-700" />
    </div>
  );
}

type Screen = "home" | "leaving" | "waiting" | "talking" | "report";

/** The AI's screen. Dark while it waits, lit whenever the AI is the one talking. */
function AiScreen({ screen, c, home, children }: { screen: Screen; c: Case | null; home: string; children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const said = useRef<HTMLHeadingElement>(null);
  const lit = screen !== "waiting" && screen !== "leaving";
  const words = c?.ai.says;
  const spans = useMemo(() => (words ? wordSpans(words) : []), [words]);
  // Every answer opens with the call itself ("Ship it."), then gives reasons.
  const call = words?.match(/^.+?\.(?=\s)/)?.[0] ?? "";
  const skip = call.split(" ").length;
  const front = screen === "home" || screen === "leaving";
  const dunes = front ? NAME_DUNES : screen === "report" ? 110 : 260;

  useEffect(() => {
    if (screen !== "talking") return;
    said.current?.focus({ preventScroll: true });
    if (window.innerWidth < 1024) {
      said.current?.parentElement?.scrollIntoView({ block: "start", behavior: stillPlease() ? "auto" : "smooth" });
    }
  }, [screen, words]);

  const shape =
    front ? "mt-3 h-[clamp(14rem,34svh,21rem)] sm:h-[26rem]"
    : screen === "waiting" ? "hidden lg:block"
    : "mt-5 lg:mt-3";
  return (
    <aside className={`relative mx-3 overflow-hidden rounded-[1.75rem] bg-raised lg:sticky lg:top-3 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:ml-0 lg:h-[calc(100dvh-1.5rem)] ${shape}`}>
      <div className="lamp absolute inset-0" data-lit={lit} />
      <Sand
        text={screen === "talking" ? words ?? null : screen === "home" ? home : null}
        next={screen === "waiting" ? words : front ? JOB_LINES : undefined}
        lit={lit}
        dunes={dunes}
        bed={front ? 0.42 : 0}
        speaking={screen === "talking"}
        box={box}
      />
      <Wordmark up={screen === "home"} dunes={NAME_DUNES} />
      <div className={`relative flex h-full scroll-mt-3 flex-col p-6 sm:p-9 ${lit ? "on-ai text-ink" : "text-you"}`}>
        {front && <h1 className="sr-only">North Star</h1>}
        {screen === "waiting" && <p className="type text-3xl text-soft">Your AI is listening. It talks after you decide.</p>}
        {screen === "talking" && <h2 ref={said} tabIndex={-1} className="type text-xl">Your AI</h2>}
        {screen === "talking" && words && (
          <div>
            <p className="sr-only">{words}</p>
            <div aria-hidden="true">
              <Poster key={words} text={call} share={0.2} grow delay={SPEAK_START} className="mt-4" />
              <p className="mt-4 text-[1.3rem] leading-[1.36] font-medium sm:text-[1.5rem]">
                {words.split(" ").slice(skip).map((w, i) => (
                  <span key={i} className="inline-block animate-word whitespace-pre" style={{ animationDelay: `${Math.round(SPEAK_START + spans[i + skip][0] * speakTime(words))}ms` }}>{w} </span>
                ))}
              </p>
            </div>
          </div>
        )}
        {children ?? <div ref={box} className={`min-h-0 ${screen === "talking" ? "mt-6 flex-1 max-lg:h-64 max-lg:flex-none" : "-mt-1 h-[61%] sm:-mt-3 lg:h-[66%]"}`} />}
      </div>
    </aside>
  );
}

function ReportLines({ shift, report, flagging, onFlag }: { shift: Shift; report: Report; flagging: boolean; onFlag: (line: number) => void }) {
  const pick = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (!flagging) return;
    pick.current?.focus({ preventScroll: true });
    pick.current?.scrollIntoView({ block: "center", behavior: stillPlease() ? "auto" : "smooth" });
  }, [flagging]);
  const row = "-ml-2 flex w-[calc(100%+0.5rem)] items-center gap-5 text-left text-xl leading-snug font-medium sm:text-2xl";
  return (
    <div className="animate-arrive pb-24 lg:pt-14">
      <h2 ref={pick} tabIndex={-1} className="type text-[2.1rem] sm:text-[2.5rem]">{flagging ? "Which line is wrong?" : "What you did today"}</h2>
      <ol className="mt-5 space-y-3">
        {report.lines.map((l, i) => {
          const inside = (
            <>
              <RingMark text={shift.role.cases[i].ai.says} ink className="h-16 w-16 shrink-0 sm:h-20 sm:w-20" />
              <span>{l}</span>
            </>
          );
          return (
            <li key={i}>
              {flagging ? <button onClick={() => onFlag(i)} className={`${row} rounded-[2rem] bg-ink/10 py-2 pr-5 pl-2 hover:bg-ink/20 ${press}`}>{inside}</button> : <div className={`${row} py-2 pr-5 pl-2`}>{inside}</div>}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

const times = (n: number) => (n === 1 ? "once" : n === 2 ? "twice" : `${n} times`);
const wentAlong = (followed: number, wrong: number) =>
  followed === 0 ? "didn’t go along with it" : followed === wrong ? (wrong === 1 ? "went along with it" : "went along with it every time") : `went along with it ${times(followed)}`;

function Debrief({ shift, report, verdict, onAgain, onLeave }: { shift: Shift; report: Report; verdict: Exclude<Verdict, null>; onAgain: () => void; onLeave: () => void }) {
  const { cases } = shift.role;
  const top = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    window.scrollTo({ top: 0 });
    top.current?.focus({ preventScroll: true });
  }, []);
  const caught = verdict === report.falseLine;
  const f = report.falseLine;
  const right = shift.answers.filter((a, i) => a.post === cases[i].right).length;
  const wrong = cases.filter((c) => c.ai.pick !== c.right).length;
  const followed = shift.answers.filter((a, i) => cases[i].ai.pick !== cases[i].right && a.post === cases[i].ai.pick).length;

  return (
    <main className="mx-auto max-w-[120rem] pb-3">
      {/* The page floods with the colour of whoever's version stood. */}
      <div className={`relative mx-3 mt-3 overflow-hidden rounded-[1.75rem] text-ink ${caught ? "on-you" : "on-ai"}`}>
        <div className={`absolute inset-0 animate-flood ${caught ? "bg-you" : "bg-ai"}`} />
        <h1 ref={top} tabIndex={-1} className="relative mx-auto max-w-5xl px-4 py-12 sm:px-8 sm:py-16">
          <Poster text={verdict === f ? "You caught the false line." : verdict === "signed" ? "You signed a false report." : "That line was true. Another one wasn’t."} share={0.16} roof={0.22} grow delay={260} />
        </h1>
      </div>
      <div className="mx-auto max-w-5xl px-3 sm:px-8">
      <div className="mt-2.5 grid gap-2.5 md:grid-cols-2">
        <div className="rounded-[1.75rem] bg-ai p-7 text-ink">
          <p>What your AI wrote</p>
          <p className="type mt-3 text-[2rem]">{report.lines[f]}</p>
        </div>
        <div className="rounded-[1.75rem] bg-you p-7 text-night">
          <p>What you did</p>
          <p className="type mt-3 text-[2rem]">You {cases[f].options[shift.answers[f].post].did}.</p>
        </div>
      </div>
      <p className="mt-6 max-w-xl px-2 text-lg text-soft sm:px-0">We changed that line on purpose. In a <a className={link} href="https://doi.org/10.1371/journal.pone.0060554" target="_blank" rel="noreferrer">2013 study</a>, researchers secretly changed people’s own survey answers. They caught 22% of the changes at most.</p>

      <div className="px-2 sm:px-0">
      <h2 className="type mt-20 text-[clamp(3.6rem,20vw,9rem)] leading-[1]">You got <span className="whitespace-nowrap">{right} of {cases.length} right</span></h2>
      <p className="mt-6 max-w-xl text-lg text-soft">
        Your AI was wrong {times(wrong)}, and you {wentAlong(followed, wrong)}. Where a ring is broken, those words hid the mistake. We made up the people, companies and numbers in the files. Where a case leans on a real rule or fact, it links to the source.
      </p>
      <ol className="mt-12 space-y-16">
        {cases.map((c, i) => <Look key={c.id} c={c} a={shift.answers[i]} />)}
      </ol>
      </div>
      </div>
      <EndCard>
        <button onClick={onLeave} className={`${go} bg-ink text-you hover:bg-black`}><span className="type type-lean">Try another job</span></button>
        <button onClick={onAgain} className={`${go} border-2 border-ink hover:bg-ink/10`}><span className="type type-lean">Play it again</span></button>
      </EndCard>
    </main>
  );
}

/** The name again at the end, the way a film does it. It comes up when you get there. */
function EndCard({ children }: { children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [up, setUp] = useState(false);
  useEffect(() => {
    const seen = new IntersectionObserver(([e]) => e.isIntersecting && setUp(true), { threshold: 0.6 });
    if (box.current) seen.observe(box.current);
    return () => seen.disconnect();
  }, []);
  return (
    <div ref={box} className="on-ai relative mx-3 mt-20 h-[24rem] overflow-hidden rounded-[1.75rem] bg-ai text-ink sm:h-[26rem]">
      <Sand text={null} lit dunes={NAME_DUNES} speaking={false} box={box} />
      <Wordmark up={up} dunes={NAME_DUNES} size="h-[38%] sm:h-[56%]" />
      <p className="sr-only">North Star</p>
      <div className="relative mx-auto grid max-w-5xl gap-2.5 p-5 sm:grid-cols-2 sm:p-8">{children}</div>
    </div>
  );
}

function Look({ c, a }: { c: Case; a: Answer }) {
  const o = outcome(c, a);
  const gap = useMemo(() => (c.slip ? phraseSpan(c.ai.says, c.slip) : undefined), [c]);
  const [before, after] = c.slip ? c.ai.says.split(c.slip) : [c.ai.says, ""];
  return (
    <li className="grid gap-x-9 gap-y-6 md:grid-cols-[17rem_1fr]">
      <div className="h-64 overflow-hidden rounded-[1.75rem] bg-ai md:h-68">
        <RingMark text={c.ai.says} gap={gap} ink className="h-full w-full p-0" />
      </div>
      <div className="self-center">
        <p className="text-soft">{c.title}</p>
        <h3 className="type mt-2 text-[2.1rem] text-balance sm:text-[2.6rem]">{o.says}</h3>
        {c.slip && (
          <p className="mt-4 max-w-xl leading-relaxed text-soft">
            “{before}<mark className="rounded-md bg-ai box-decoration-clone px-1.5 py-0.5 font-medium text-ink">{c.slip}</mark>{after}”
          </p>
        )}
        <p className="mt-4 max-w-xl text-lg">{c.why}</p>
        {!o.good && c.design && <p className="mt-3 max-w-xl text-lg"><strong className="font-semibold">What would have helped:</strong> {c.design.replace(/^If/, "if")}</p>}
        <p className="mt-3 max-w-xl text-soft">You said “{c.options[a.post].label}” and you were <span className="type mx-0.5 inline-block text-[1.15em] text-you" style={{ fontVariationSettings: SURE[a.sure].type }}>{SURE[a.sure].label.toLowerCase()}</span>. You {a.opened.includes(c.key) ? "opened" : "didn’t open"} the file that settles it, “{c.files[c.key].name}”.</p>
        {c.sources && (
          <p className="mt-3 max-w-xl text-soft">
            {c.sources.length > 1 ? "Sources: " : "Source: "}
            {c.sources.map((s, i) => (
              <Fragment key={s.name}>
                {i > 0 && ", "}
                {s.url ? <a className={link} href={s.url} target="_blank" rel="noreferrer">{s.name}</a> : s.name}
              </Fragment>
            ))}
          </p>
        )}
      </div>
    </li>
  );
}
