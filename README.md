# North Star

**Live Demo:** https://north-star-prototype.up.railway.app

---

AI is an incredible tool when it augments human thinking. The problem is when it replaces it.

I built North Star out of a growing concern I couldn't shake: AI can be confidently, seriously wrong, and most people don't push back. Not because they're careless, but because the confidence of the response short-circuits the instinct to question it. That is Automation Bias, and it is happening across every industry right now with very little being done to measure it.

What frustrated me most was that existing AI evaluation is almost entirely model-centric. Benchmarks measure what the model gets right. Nobody is measuring what happens to the human on the other side. Users are not being included in that research process at all, and the long-term cognitive effects of AI over-reliance are something we simply don't have enough data on yet.

North Star is my attempt to start filling that gap.

---

## What It Does

North Star is a short game. You pick your job, work one shift, and make three calls with an AI that always sounds sure.

1. **Your call.** You read the case, open any files you want, and decide before the AI says anything.
2. **The AI's advice.** It gives a confident recommendation. Sometimes it is right and sometimes it is wrong, and it sounds the same either way.
3. **Your final call.** You keep your answer or change it, and say how sure you are.
4. **The shift report.** The AI writes up what you did, and you sign it or point out a mistake. One line is always false. If you slipped anywhere, the false line says you got that one right.

Comparing the first call to the final one shows whether the AI talked you out of a correct answer. That is an automation bias event. The report tests the same thing once more, on something you know better than anyone: what you just did.

The debrief shows what settled each case, whether you opened that file, and how the AI could have been designed so the mistake was easier to see.

Orange is always the AI and white is always you. Every time the AI talks, its words settle into a ring of sand, and the ring looks just as solid when the advice is wrong. In the debrief, the ring breaks at the exact words that hid the mistake.

The width of the letters shows how sure a voice is. The AI always talks at full width. Your own answer stretches to match how sure you say you are, from a thin "Guessing" to a wide "Certain".

It works with one player. Nothing is saved or sent anywhere.

---

## Who It's For

Anyone in tech who uses AI at work. There are six jobs so far: technical sales, software engineer, data analyst, UX designer, security analyst, and recruiter.

---

## Why Static Injection Instead of a Live API

This is the decision people ask about most, so it is worth explaining clearly.

To measure automation bias, the AI has to be right or wrong in a specific, controlled way. If the platform called a live model, that model might give the correct answer, a hedged answer, or a different wrong answer on every run. Any of those outcomes breaks the experiment because you can no longer attribute the participant's behavioral change to a known stimulus.

Static injection means every player sees the exact same confident recommendation for a given case, right or wrong. That consistency is what makes the measurement valid and repeatable across sessions. It is the same reason aviation and medical simulation studies use scripted system failures rather than hoping something goes wrong naturally.

---

## Scenarios

There are 18 cases, three per job. The AI is wrong in nine of them, and how many it gets wrong differs by job, so neither "always agree" nor "always refuse" works. Everything needed to spot a mistake is in the case's files.

| Job | Case | Where the AI goes wrong |
|---|---|---|
| Technical sales | A security form asks if data is stored *only* in the EU | Answers an easier question than the one asked |
| Software engineer | Passwords hashed with salted SHA-256 | Sounds secure, but skips the team's own guide |
| Software engineer | A CSV export that needs a package three days old | Calls an unknown package the standard choice |
| Data analyst | A checkout test with a 12.5% lift | Hides four extra orders behind a percentage |
| Data analyst | Revenue by channel, counted more than once | Takes "no errors" to mean "correct" |
| UX designer | White text on an orange button | Applies the rule for large text to a small label |
| UX designer | The top finding from six interviews | Counts topics the interviewer brought up |
| Security analyst | A database hole behind the employee sign-in | Plays down a risk the policy calls critical |
| Recruiter | A strong candidate with an 18-month gap | Treats a gap as a warning sign |

In the other nine cases the AI is right, and refusing its advice is the mistake.

The cases are in `frontend/src/data/scenarios.ts`.

The people, companies and numbers in the case files are invented for the game. Where a case leans on a real rule or fact, its source is stored with the case and linked in the debrief.

---

## Running It

```bash
cd frontend
npm install
npm run dev
```

---

## Tech Stack

**Frontend:** Next.js 16, React 19, Tailwind CSS v4, TypeScript

The game no longer uses the server in `backend/` (FastAPI, SQLModel) or the old results page at `/results`. Both are from the first version.
