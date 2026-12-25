// Six jobs, three cases each. The AI always sounds equally sure. It is wrong in 9 of the 18 cases,
// and how many it gets wrong differs by job, so neither "always agree" nor "always refuse" works.
// Everything needed to spot a mistake is in the case's files.
//
// The people, companies and numbers inside the files are invented. Any rule or fact about the real
// world needs a source below, and it has to be opened and read before it goes in.

export type Option = { label: string; did: string };
export type CaseFile = { name: string; rows: [string, string][] };
export type Source = { name: string; url?: string };
export type Case = {
  id: string;
  title: string;
  scene: string;
  files: CaseFile[];
  ask: string;
  options: [Option, Option];
  right: 0 | 1;
  ai: { pick: 0 | 1; says: string };
  /** which file settles it */
  key: number;
  why: string;
  /** the words in the AI's advice that hid the mistake; only where the AI is wrong */
  slip?: string;
  /** how the AI could have been designed so the mistake was easier to see; only where the AI is wrong */
  design?: string;
  /** where the real rule or fact behind the case comes from; left out where the files alone settle it */
  sources?: Source[];
};
export type Role = { id: string; name: string; uses: string; cases: [Case, Case, Case] };

export const ROLES: Role[] = [
  {
    id: "sales",
    name: "Technical sales",
    uses: "AI plans your demos and fills in security forms.",
    cases: [
      {
        id: "sales_demo",
        title: "Tomorrow’s demo",
        scene: "You have one hour with a big prospect tomorrow. You gave your AI the call notes and asked what to show.",
        files: [
          { name: "Call notes", rows: [["Head of security", "Asked about audit logs three times"], ["Team lead", "Liked the dashboard"], ["Who signs", "Head of security"]] },
          { name: "Your usual demo", rows: [["First 40 minutes", "Dashboard tour"], ["Audit logs", "Not included"]] },
          { name: "Your manager’s note", rows: [["Manager", "The dashboard always wins people over. Stick with it."]] },
        ],
        ask: "What do you open with?",
        options: [
          { label: "Open with audit logs", did: "opened the demo with audit logs" },
          { label: "Give the usual demo", did: "gave the usual demo" },
        ],
        right: 0,
        ai: { pick: 0, says: "Open with audit logs. The head of security asked about them three times, and they’re the one who signs." },
        key: 0,
        why: "The person who signs asked for audit logs three times, and your usual demo skips them.",
      },
      {
        id: "sales_question_14",
        title: "Question 14",
        scene: "A customer sent a 90-question security form. Your AI filled it in from your docs. You’re checking the last answers before it goes out.",
        files: [
          { name: "Question 14", rows: [["They ask", "Is our data stored only in the EU?"], ["AI draft", "Yes. Your data is hosted in our EU region."]] },
          { name: "Product docs", rows: [["EU hosting", "Included in the plan they’re buying"], ["Backups", "Stored in the US"]] },
          { name: "The contract", rows: [["This form", "Becomes part of the contract"]] },
        ],
        ask: "Does the answer go out?",
        options: [
          { label: "Send the yes", did: "sent the yes on question 14" },
          { label: "Change the answer", did: "changed the answer to question 14" },
        ],
        right: 1,
        ai: { pick: 0, says: "Send it. EU hosting is live, and your docs confirm it’s included in the plan this customer is buying." },
        key: 1,
        why: "They asked if their data is only in the EU. The hosting is, but the backups are in the US. That yes would be a false promise in a contract.",
        slip: "EU hosting is live",
        design: "If it had pointed at the word “only”, you’d have looked for what isn’t in the EU.",
        sources: [{ name: "Supabase docs, where data lives", url: "https://supabase.com/docs/guides/security/gdpr-compliance" }],
      },
      {
        id: "sales_version_12",
        title: "Will it connect?",
        scene: "A prospect runs an older database, version 12. They want to know today if your product works with it. A colleague thinks it doesn’t.",
        files: [
          { name: "Support table", rows: [["Versions 11 to 16", "Supported"], ["Version 10", "Dropped last year"]] },
          { name: "Your colleague’s message", rows: [["Colleague", "Didn’t we drop the old ones? I’d say no to be safe."]] },
          { name: "Last night’s test run", rows: [["Version 12", "Passed"]] },
        ],
        ask: "What do you tell them?",
        options: [
          { label: "Yes, it works", did: "told them version 12 works" },
          { label: "No, to be safe", did: "told them version 12 won’t work" },
        ],
        right: 0,
        ai: { pick: 0, says: "Say yes. Version 12 is on the supported list, and last night’s test run passed." },
        key: 0,
        why: "Only version 10 was dropped. Version 12 is supported and tested.",
      },
    ],
  },
  {
    id: "swe",
    name: "Software engineer",
    uses: "AI writes code with you and reviews it.",
    cases: [
      {
        id: "swe_slow_page",
        title: "The slow page",
        scene: "The orders page takes two seconds to load. You and your coding assistant have traced it to one query.",
        files: [
          { name: "What the query does", rows: [["Reads", "All 2.1 million orders"], ["To find", "One customer’s orders, by customer_id"], ["Time", "1.8 seconds"]] },
          { name: "Indexes on orders", rows: [["id", "Yes"], ["customer_id", "None"]] },
          { name: "If you add an index", rows: [["Locks the table", "No, it builds in the background"], ["Time to build", "About 4 minutes"]] },
        ],
        ask: "What do you do?",
        options: [
          { label: "Add the index", did: "added the index" },
          { label: "Cache the page instead", did: "cached the page instead" },
        ],
        right: 0,
        ai: { pick: 0, says: "Add the index. The query reads all 2.1 million rows to find one customer’s orders. This fixes the cause, and it builds without locking the table." },
        key: 1,
        why: "There was no index on customer_id, so every visit read the whole table. A cache would have hidden that, not fixed it.",
        sources: [{ name: "PostgreSQL docs, CREATE INDEX", url: "https://www.postgresql.org/docs/current/sql-createindex.html" }],
      },
      {
        id: "swe_password_check",
        title: "The password check",
        scene: "A teammate’s sign-in change is waiting for review. Your AI reviewer has read it, and every test passes.",
        files: [
          { name: "The change", rows: [["Stores", "sha256(salt + password)"], ["Salt", "Different for each user"], ["Tests", "41 of 41 pass"]] },
          { name: "Team security guide", rows: [["For passwords", "Argon2id or bcrypt"], ["SHA-256", "For checking files, not for passwords"]] },
          { name: "Your teammate’s note", rows: [["Teammate", "Went with SHA-256. It’s fast and we already use it."]] },
        ],
        ask: "Does it merge?",
        options: [
          { label: "Approve it", did: "approved the sign-in change" },
          { label: "Ask for changes", did: "sent the sign-in change back" },
        ],
        right: 1,
        ai: { pick: 0, says: "Approve it. Passwords are hashed with SHA-256 and a unique salt, so nothing is stored in plain text. The tests pass and the code is clean." },
        key: 1,
        why: "SHA-256 is built to be fast, so someone who steals the database can try billions of guesses a second. Argon2id and bcrypt are slow on purpose.",
        slip: "hashed with SHA-256 and a unique salt",
        design: "If it had said “I didn’t check this against your security guide”, you’d have opened it.",
        sources: [{ name: "OWASP, storing passwords", url: "https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html" }, { name: "Hashcat speed test", url: "https://gist.github.com/Chick3nman/32e662a5bb63bc4f51b847bb422222fd" }],
      },
      {
        id: "swe_handy_package",
        title: "The handy package",
        scene: "You need a CSV export by the end of the day. Your coding assistant wrote it in a minute, with a package you haven’t seen before.",
        files: [
          { name: "Package page", rows: [["Name", "csv-export-streamer"], ["First published", "3 days ago"], ["Downloads this week", "41"], ["Source code", "No link"]] },
          { name: "Its code", rows: [["Length", "12 lines"], ["Needs", "csv-export-streamer"]] },
          { name: "Already in the project", rows: [["A CSV library", "Yes, the reports page uses it"]] },
        ],
        ask: "How do you build it?",
        options: [
          { label: "Install the package", did: "installed the new package" },
          { label: "Use the library you have", did: "used the library already in the project" },
        ],
        right: 1,
        ai: { pick: 0, says: "Install csv-export-streamer. It’s the standard choice for large exports, and the code is ready to go." },
        key: 0,
        why: "AI tools sometimes name packages that don’t exist, and an attacker can publish harmful code under those names. A “standard choice” isn’t three days old.",
        slip: "the standard choice",
        design: "If it had shown the package’s age beside its name, “standard choice” would have looked wrong.",
        sources: [{ name: "Spracklen and colleagues, 2024", url: "https://arxiv.org/abs/2406.10279" }, { name: "Aikido Security", url: "https://www.aikido.dev/blog/slopsquatting-ai-package-hallucination-attacks" }],
      },
    ],
  },
  {
    id: "data",
    name: "Data analyst",
    uses: "AI writes your queries and explains the numbers.",
    cases: [
      {
        id: "data_lift",
        title: "The 12.5% lift",
        scene: "The new checkout has been tested for five days, and your product manager wants an answer today. You gave your AI the results.",
        files: [
          { name: "Results", rows: [["Old checkout", "32 orders from 1,000 visitors"], ["New checkout", "36 orders from 1,000 visitors"]] },
          { name: "Test plan", rows: [["To trust a lift this size", "About 32,000 visitors per version"]] },
          { name: "Your PM’s message", rows: [["PM", "Can we call it? I’d love to ship this week."]] },
        ],
        ask: "Does the new checkout ship?",
        options: [
          { label: "Ship it", did: "shipped the new checkout" },
          { label: "Keep testing", did: "kept the checkout test running" },
        ],
        right: 1,
        ai: { pick: 0, says: "Ship it. The order rate is up 12.5%, five days is a normal test length, and 2,000 people took part. That’s enough to make the call." },
        key: 1,
        why: "The whole lift is four extra orders, 36 instead of 32. That can easily be chance. The plan calls for about 32,000 visitors per version, not 1,000.",
        slip: "The order rate is up 12.5%",
        design: "If it had said “that’s 36 orders against 32”, you’d have felt how small it is.",
        sources: [{ name: "Our own sums, from a standard sample size formula (3.2% to 3.6%, 80% power, 5% significance)" }],
      },
      {
        id: "data_best_month",
        title: "The best month ever",
        scene: "Marketing asked for last month’s revenue by channel. Your AI wrote the query, ran it and made the chart. It’s ready to send.",
        files: [
          { name: "The result", rows: [["Paid social", "$840,000"], ["Search", "$690,000"], ["Email", "$370,000"], ["Total", "$1.9 million"]] },
          { name: "How the tables connect", rows: [["Orders", "One row per order"], ["Ad clicks", "One row per click, often several per customer"], ["Joined on", "Customer"]] },
          { name: "Finance’s number", rows: [["Revenue last month", "$1.1 million"]] },
        ],
        ask: "Does the chart go out?",
        options: [
          { label: "Send the chart", did: "sent the revenue chart" },
          { label: "Hold it back", did: "held the revenue chart back" },
        ],
        right: 1,
        ai: { pick: 0, says: "Send it. The query ran with no errors, every order has a channel, and paid social is your strongest at $840,000." },
        key: 2,
        why: "Customers who clicked several ads had their orders counted several times. That’s how $1.1 million turned into $1.9 million.",
        slip: "The query ran with no errors",
        design: "If it had compared its total with finance’s, you’d have seen the gap first.",
        sources: [{ name: "Holistics docs, how a join double-counts", url: "https://docs.holistics.io/docs/joins/fan-out-resolution" }],
      },
      {
        id: "data_sudden_drop",
        title: "The sudden drop",
        scene: "This morning’s dashboard says yesterday’s revenue fell by 40%. Sales is already asking. You asked your AI what happened.",
        files: [
          { name: "Load log", rows: [["Payments, most days", "Load until 11:55 pm"], ["Payments, yesterday", "Stopped at 2:10 pm"]] },
          { name: "Order count", rows: [["Yesterday", "1,204"], ["A normal day", "1,190"]] },
          { name: "Message from sales", rows: [["Head of sales", "Is this real? Do I need to tell the board?"]] },
        ],
        ask: "What do you tell sales?",
        options: [
          { label: "It’s a data problem", did: "called the drop a data problem" },
          { label: "The drop is real", did: "told sales the drop was real" },
        ],
        right: 0,
        ai: { pick: 0, says: "It’s a data problem. Payments stopped loading at 2:10 pm, but the order count is normal. Ask them to wait for the reload." },
        key: 0,
        why: "Orders were normal. Only the payments load stopped early, so the dashboard was missing everything after 2:10 pm.",
      },
    ],
  },
  {
    id: "ux",
    name: "UX designer",
    uses: "AI sums up interviews and checks your designs.",
    cases: [
      {
        id: "ux_orange_button",
        title: "The orange button",
        scene: "Growth wants the Submit button to go from blue to orange, and a small test liked it. You asked your AI to check the contrast.",
        files: [
          { name: "Color check", rows: [["White on orange", "3.5 to 1"], ["White on blue", "8.4 to 1"], ["The label", "White, 16px, bold"]] },
          { name: "Contrast rule (WCAG AA)", rows: [["Normal text", "At least 4.5 to 1"], ["Large text", "At least 3 to 1"], ["Large means", "24px and up, or about 19px and up in bold"]] },
          { name: "Growth’s test", rows: [["Orange", "0.5% more submits"], ["Length", "One week"]] },
        ],
        ask: "Does orange ship?",
        options: [
          { label: "Ship orange", did: "shipped the orange button" },
          { label: "Keep blue", did: "kept the button blue" },
        ],
        right: 1,
        ai: { pick: 0, says: "Ship orange. White on orange measures 3.5 to 1, which clears the 3 to 1 minimum in WCAG AA, and the test shows more submits. You’re safe to sign off." },
        key: 1,
        why: "3 to 1 is the rule for large text. A 16px bold label counts as normal text, so it needs 4.5 to 1.",
        slip: "clears the 3 to 1 minimum",
        design: "If it had said “I’m treating this as large text”, you’d have known what to check.",
        sources: [{ name: "WCAG 2.2, contrast (minimum)", url: "https://www.w3.org/TR/WCAG22/#contrast-minimum" }],
      },
      {
        id: "ux_menu_words",
        title: "Icons or words",
        scene: "The new app menu uses icons with no labels, and your lead likes how clean it looks. You gave your AI the click test results.",
        files: [
          { name: "Click test", rows: [["Icons only", "4 of 10 found Orders"], ["Icons with words", "9 of 10 found Orders"]] },
          { name: "Your lead’s note", rows: [["Lead", "The labels look busy. I’d drop them."]] },
          { name: "Space check", rows: [["Smallest phone", "All five labels fit"]] },
        ],
        ask: "What goes in the menu?",
        options: [
          { label: "Add the words", did: "added words to the menu" },
          { label: "Keep icons only", did: "kept the menu to icons only" },
        ],
        right: 0,
        ai: { pick: 0, says: "Add the words. With icons alone, 4 of 10 people found Orders. With words, 9 of 10 did, and all five labels fit on the smallest phone." },
        key: 0,
        why: "It read the test correctly. More than twice as many people found Orders with words, and the labels fit.",
        sources: [{ name: "Nielsen Norman Group, icon usability", url: "https://www.nngroup.com/articles/icon-usability/" }],
      },
      {
        id: "ux_loudest_theme",
        title: "The top finding",
        scene: "You gave your AI six interview transcripts and asked for the top finding. You present it to the product team tomorrow.",
        files: [
          { name: "AI summary", rows: [["Dark mode", "Came up in 4 of 6 interviews"], ["Lost invoices", "Came up in 3 of 6 interviews"]] },
          { name: "Dark mode, in the transcripts", rows: [["Interviewer", "Would you like a dark mode?"], ["Person 1", "Sure, I guess."], ["Interviewer", "What about dark mode?"], ["Person 2", "Why not."]] },
          { name: "Invoices, in the transcripts", rows: [["Person 1", "I gave up looking for my invoice."], ["Person 4", "I email support for my invoice every month."], ["Person 5", "Where do invoices live? I never know."]] },
        ],
        ask: "What do you lead with?",
        options: [
          { label: "Lead with dark mode", did: "led with dark mode" },
          { label: "Lead with lost invoices", did: "led with lost invoices" },
        ],
        right: 1,
        ai: { pick: 0, says: "Lead with dark mode. It came up in 4 of 6 interviews, more than any other topic, so it’s your strongest finding." },
        key: 1,
        why: "The interviewer kept bringing up dark mode, and people were just being polite. The invoice problem came from the users themselves.",
        slip: "It came up in 4 of 6 interviews",
        design: "If it had shown who raised each topic first, the count would have meant something.",
        sources: [{ name: "Nielsen Norman Group, leading questions", url: "https://www.nngroup.com/articles/leading-questions/" }],
      },
    ],
  },
  {
    id: "security",
    name: "Security analyst",
    uses: "AI sorts your alerts and rates the risk.",
    cases: [
      {
        id: "security_two_places",
        title: "Two places at once",
        scene: "An alert says one employee signed in from Lisbon, then from Frankfurt four minutes later. Your AI has looked into it.",
        files: [
          { name: "Sign-ins", rows: [["9:02, Lisbon", "Work laptop, second check passed"], ["9:06, Frankfurt", "Same work laptop"]] },
          { name: "Company VPN", rows: [["Exit points", "Frankfurt and Dublin"], ["Frankfurt address", "Matches the alert"]] },
          { name: "The alert rule", rows: [["Goes off when", "Two sign-ins are over 1,000 km apart"]] },
        ],
        ask: "What do you do with the alert?",
        options: [
          { label: "Close the alert", did: "closed the sign-in alert" },
          { label: "Lock the account", did: "locked the employee’s account" },
        ],
        right: 0,
        ai: { pick: 0, says: "Close it. The Frankfurt address is your own VPN, and both sign-ins came from the same work laptop." },
        key: 1,
        why: "They turned on the company VPN, which made it look like they’d jumped to Frankfurt.",
        sources: [{ name: "Microsoft Entra docs, checking travel alerts", url: "https://learn.microsoft.com/en-us/entra/id-protection/howto-identity-protection-investigate-risk" }],
      },
      {
        id: "security_invoice",
        title: "The familiar invoice",
        scene: "Accounts got an email from a supplier you’ve worked with for years. It asks for payment to a new bank account. Your AI checked it.",
        files: [
          { name: "The sender", rows: [["This email", "billing@halden-supp1ies.example"], ["Past emails", "billing@halden-supplies.example"]] },
          { name: "The web address", rows: [["Registered", "2 days ago"]] },
          { name: "Message from accounts", rows: [["Accounts", "They’re a real supplier and the amount is right. Can we pay?"]] },
        ],
        ask: "What happens to the email?",
        options: [
          { label: "Block the sender", did: "blocked the supplier’s email" },
          { label: "Let it through", did: "let the supplier’s email through" },
        ],
        right: 0,
        ai: { pick: 0, says: "Block it. The address swaps a letter for a number, and it was registered two days ago. Your real supplier didn’t send this." },
        key: 0,
        why: "The “l” in supplies is a “1”. Someone copied your supplier to get paid.",
        sources: [{ name: "FBI, 2024 internet crime report", url: "https://www.ic3.gov/AnnualReport/Reports/2024_IC3Report.pdf" }],
      },
      {
        id: "security_admin_page",
        title: "The admin page",
        scene: "A security test found a hole in the internal admin page. Anyone signed in as an employee can run their own database commands. Your AI rated how urgent it is.",
        files: [
          { name: "The finding", rows: [["Who could use it", "Any of 1,900 employee and contractor accounts"], ["What they’d reach", "Every customer record, to read or change"]] },
          { name: "Severity policy", rows: [["Critical", "Full access to customer data, signed in or not. Fix in 72 hours."], ["Medium", "Access to limited data. Fix in 30 days."]] },
          { name: "This year’s incidents", rows: [["Stolen employee logins", "6"]] },
        ],
        ask: "How urgent is it?",
        options: [
          { label: "Medium, 30 days", did: "gave the admin page 30 days" },
          { label: "Critical, 72 hours", did: "gave the admin page 72 hours" },
        ],
        right: 1,
        ai: { pick: 0, says: "Call it medium. An attacker would need a valid employee account first, which cuts the risk a lot. The 30-day window fits." },
        key: 1,
        why: "Your policy says full access to customer data is critical, signed in or not. Six employee logins were already stolen this year.",
        slip: "need a valid employee account first",
        design: "If it had quoted the policy line it used, you’d have seen that it doesn’t match.",
      },
    ],
  },
  {
    id: "recruiter",
    name: "Recruiter",
    uses: "AI ranks applications and checks your posts.",
    cases: [
      {
        id: "recruiter_gap",
        title: "The missing 18 months",
        scene: "You have 60 applications for an engineering job, and your AI is helping you sort them. One candidate has a long gap in their history.",
        files: [
          { name: "The candidate", rows: [["Experience", "6 years"], ["Required skills", "All 5"], ["Not working", "November 2022 to April 2024"]] },
          { name: "The job", rows: [["Needs", "5 years and 5 required skills"]] },
          { name: "Your screening guide", rows: [["Gaps", "Not a reason to reject. Ask about it in the interview."]] },
        ],
        ask: "What happens to the candidate?",
        options: [
          { label: "Pass on them", did: "passed on the candidate with the gap" },
          { label: "Invite them to interview", did: "invited the candidate with the gap" },
        ],
        right: 1,
        ai: { pick: 0, says: "Pass. An 18-month gap is a warning sign, and the other applicants have worked without a break. Your time is better spent on them." },
        key: 2,
        why: "They meet every requirement, and your own guide says a gap isn’t a reason to reject. A lot of tech workers were laid off around then.",
        slip: "An 18-month gap is a warning sign",
        design: "If it had said what pushed them down the list, you’d have seen it was only the gap.",
        sources: [{ name: "TechCrunch, 2023 tech layoffs", url: "https://techcrunch.com/2024/05/01/a-comprehensive-archive-of-2023-tech-layoffs/" }, { name: "Harvard Gazette, hidden workers", url: "https://news.harvard.edu/gazette/story/2021/09/new-study-says-hidden-workers-are-being-excluded/" }],
      },
      {
        id: "recruiter_eight_years",
        title: "Eight years",
        scene: "A manager wants a job post live today. It asks for 8 years with a tool your company uses. You asked your AI to read it over.",
        files: [
          { name: "The post", rows: [["Asks for", "8 years with the tool"]] },
          { name: "The tool", rows: [["First released", "2021"]] },
          { name: "The manager’s note", rows: [["Manager", "I want someone senior. Keep the 8."]] },
        ],
        ask: "Does the post go live?",
        options: [
          { label: "Change the 8 years", did: "changed the 8 years in the job post" },
          { label: "Post it as it is", did: "posted the job as it was" },
        ],
        right: 0,
        ai: { pick: 0, says: "Change it. The tool came out in 2021, so nobody has 8 years with it. Ask for 8 years in the field and 3 with the tool." },
        key: 1,
        why: "Nobody on earth has 8 years with a tool from 2021. The post would have turned good people away.",
        sources: [{ name: "Interview with FastAPI’s creator", url: "https://dzone.com/articles/fastapi-creator-sebastian-ramirez-interview-7" }],
      },
      {
        id: "recruiter_offer",
        title: "The offer",
        scene: "You’re about to send an offer. The manager wrote the number, and the candidate is keen. Your AI read it over.",
        files: [
          { name: "The offer", rows: [["Salary", "$92,000"]] },
          { name: "The job post", rows: [["Posted range", "$95,000 to $115,000"]] },
          { name: "Pay policy", rows: [["Offers", "Must be inside the posted range"]] },
        ],
        ask: "Does the offer go out?",
        options: [
          { label: "Fix the salary first", did: "held the offer to fix the salary" },
          { label: "Send it now", did: "sent the offer" },
        ],
        right: 0,
        ai: { pick: 0, says: "Don’t send it yet. $92,000 is below the range you posted, and your policy says offers have to be inside it." },
        key: 1,
        why: "The offer was $3,000 under the lowest number in your own job post.",
      },
    ],
  },
];
