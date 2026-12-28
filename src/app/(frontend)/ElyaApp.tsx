"use client"

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { editMemory, editTask, editVault, CalendarPage, FinancePage, RecordEditor, SchedulePage, dayOf, editEntry, editMoney, peso, totals, type Editing } from "./Records";
import { createEntryAction, logoutAction, quickAddAction, toggleTaskAction } from "./actions";

type IconName = "home" | "journal" | "tasks" | "schedule" | "finance" | "calendar" | "vault" | "scrapbook" | "plus" | "moon" | "check" | "arrow";

function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  const icons: Record<IconName, React.ReactNode> = {
    home: <><path d="m3 11 9-8 9 8" /><path d="M5 10v10h14V10M9 20v-6h6v6" /></>,
    journal: <><path d="M5 3h13a2 2 0 0 1 2 2v16H7a2 2 0 0 1-2-2V3Z" /><path d="M9 8h7M9 12h7" /></>,
    tasks: <><rect x="4" y="4" width="16" height="16" rx="4" /><path d="m8 12 2.5 2.5L16 9" /></>,
    schedule: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    finance: <><path d="M3 7a3 3 0 0 1 3-3h13v16H6a3 3 0 0 1-3-3V7Z" /><path d="M3 8h16M15 13h4" /></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M3 10h18M8 3v4M16 3v4" /></>,
    vault: <><rect x="5" y="10" width="14" height="11" rx="3" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></>,
    scrapbook: <><rect x="3" y="4" width="18" height="16" rx="3" /><circle cx="9" cy="10" r="2" /><path d="m3 17 5-4 4 3 3-2 6 4" /></>,
    plus: <path d="M12 5v14M5 12h14" />,
    moon: <path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5Z" />,
    check: <path d="m5 12 4 4L19 6" />,
    arrow: <><path d="M5 12h14M14 7l5 5-5 5" /></>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icons[name]}</svg>;
}

const navigation: { label: string; icon: IconName }[] = [
  { label: "Home", icon: "home" },
  { label: "Journal", icon: "journal" },
  { label: "Tasks", icon: "tasks" },
  { label: "Schedule", icon: "schedule" },
  { label: "Finance", icon: "finance" },
  { label: "Calendar", icon: "calendar" },
  { label: "Vault", icon: "vault" },
  { label: "Scrapbook", icon: "scrapbook" },
];

const floaters = [
  { id: "dolphins", src: "/elya-assets/dolphins.png", className: "float-dolphins" },
  { id: "hearts", src: "/elya-assets/hearts.png", className: "float-hearts" },
  { id: "bee", src: "/elya-assets/bee.png", className: "float-bee" },
  { id: "butterfly", src: "/elya-assets/butterfly.png", className: "float-butterfly" },
  { id: "cherries", src: "/elya-assets/cherries.png", className: "float-cherries" },
  { id: "jelly", src: "/elya-assets/jellyfish-pink.png", className: "float-jelly" },
  { id: "stars", src: "/elya-assets/stars-blue.png", className: "float-stars" },
  { id: "leaf", src: "/elya-assets/leaf.png", className: "float-leaf" },
];

export type ElyaTask = { id: string; label: string; done: boolean; category: string };
export type ElyaEntry = { id: string; title: string; body: string; entryDate: string };
export type ElyaEvent = { id: string; title: string; startsAt: string; color: string };
export type ElyaTransaction = { id: string; label: string; amount: number; kind: string; category: string; transactionDate: string };
export type ElyaVaultNote = { id: string; title: string; content: string; category: string };
export type ElyaMemory = { id: string; caption: string; doodle: string; photo?: string };

export type ElyaInitialData = {
  tasks: ElyaTask[];
  entries: ElyaEntry[];
  events: ElyaEvent[];
  transactions: ElyaTransaction[];
  vaultNotes: ElyaVaultNote[];
  memories: ElyaMemory[];
};

function FloatingArt() {
  const [offsets, setOffsets] = useState<Record<string, { x: number; y: number }>>({});
  const drag = useRef<{ id: string; x: number; y: number; ox: number; oy: number } | null>(null);

  return <div className="floating-layer" aria-label="Draggable diary doodles">
    {floaters.map((item, index) => {
      const offset = offsets[item.id] ?? { x: 0, y: 0 };
      return <button
        className={`floating-art ${item.className}`}
        key={item.id}
        style={{ translate: `${offset.x}px ${offset.y}px`, "--delay": `${index * -0.8}s` } as React.CSSProperties}
        aria-label={`Move ${item.id} doodle`}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          drag.current = { id: item.id, x: event.clientX, y: event.clientY, ox: offset.x, oy: offset.y };
        }}
        onPointerMove={(event) => {
          if (drag.current?.id !== item.id) return;
          setOffsets((current) => ({
            ...current,
            [item.id]: {
              x: drag.current!.ox + event.clientX - drag.current!.x,
              y: drag.current!.oy + event.clientY - drag.current!.y,
            },
          }));
        }}
        onPointerUp={() => { drag.current = null; }}
      ><Image width={180} height={180} src={item.src} alt="" draggable={false} /></button>;
    })}
  </div>;
}

const TZ = "Asia/Manila";

// The current time, refreshed every 15 seconds (null until the page loads in the browser).
function useNow() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const timer = window.setInterval(() => setNow(new Date()), 15000);
    return () => window.clearInterval(timer);
  }, []);
  return now;
}

const dayKey = (value: Date | string) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(value));
const timeOf = (value: Date | string) => new Date(value).toLocaleTimeString("en-PH", { timeZone: TZ, hour: "numeric", minute: "2-digit" });
const format = (value: Date | null, options: Intl.DateTimeFormatOptions) => value ? new Intl.DateTimeFormat("en-PH", { timeZone: TZ, ...options }).format(value) : "";

// Calendar squares for this month in the Philippines, starting on Monday.
function monthCells(now: Date | null) {
  if (!now) return [];
  const [year, month] = dayKey(now).split("-").map(Number);
  const blanks = (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 6) % 7;
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return Array.from({ length: Math.ceil((blanks + days) / 7) * 7 }, (_, i) => {
    const day = i - blanks + 1;
    return day > 0 && day <= days ? { day, key: `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}` } : null;
  });
}

function CalendarWidget() {
  const now = useNow();
  const today = now ? dayKey(now) : "";
  return <article className="widget calendar-widget">
    <div className="widget-top"><span>Calendar</span><b>{format(now, { month: "long", year: "numeric" })}</b></div>
    <div className="mini-calendar">
      {["M", "T", "W", "T", "F", "S", "S"].map((day, i) => <b key={`${day}${i}`}>{day}</b>)}
      {monthCells(now).map((cell, i) => <i className={cell?.key === today ? "today" : ""} key={i}>{cell?.day}</i>)}
    </div>
  </article>;
}

function ClockWidget() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  return <article className="widget" style={{ background: "var(--butter, #fde8a6)", textAlign: "center" }}>
    <div className="widget-top"><span>Clock</span><b>Philippines</b></div>
    <p style={{ margin: "20px 0 8px", font: '28px "Fraunces", serif', fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>{format(now, { hour: "numeric", minute: "2-digit", second: "2-digit" })}</p>
    <p style={{ margin: 0, fontSize: 11 }}>{format(now, { weekday: "long", month: "long", day: "numeric", year: "numeric" })}</p>
  </article>;
}

// Days in a row with a journal entry, ending today or yesterday (Philippine time).
function streak(entries: { entryDate: string }[]) {
  const days = new Set(entries.map((entry) => dayOf(entry.entryDate)));
  let time = Date.now();
  if (!days.has(dayOf(new Date(time)))) time -= 86400000;
  let count = 0;
  while (days.has(dayOf(new Date(time)))) { count += 1; time -= 86400000; }
  return count;
}

export default function ElyaApp({ initialData, userName }: { initialData: ElyaInitialData; userName: string }) {
  const router = useRouter();
  const [active, setActive] = useState("Home");
  const [tasks, setTasks] = useState(initialData.tasks);
  const [entries, setEntries] = useState(initialData.entries);
  const [events, setEvents] = useState(initialData.events);
  const [transactions, setTransactions] = useState(initialData.transactions);
  const [vaultNotes, setVaultNotes] = useState(initialData.vaultNotes);
  const [memories, setMemories] = useState(initialData.memories);
  const [note, setNote] = useState("");
  const [mood, setMood] = useState(2);
  const [dark, setDark] = useState(false);
  const [toast, setToast] = useState("");
  const [modal, setModal] = useState(false);
  const [quickKind, setQuickKind] = useState("task");
  const [quickText, setQuickText] = useState("");
  const [pending, startTransition] = useTransition();
  const [editing, setEditing] = useState<Editing | null>(null);
  const month = totals(transactions.filter((item) => dayOf(item.transactionDate).slice(0, 7) === dayOf().slice(0, 7)));

  const applySaved = (kind: string, item: any) => {
    const put = <T extends { id: string }>(list: T[], next: T) => [next, ...list.filter((old) => old.id !== next.id)];
    const id = String(item.id);
    if (kind === "entry") setEntries((list) => put(list, { id, title: item.title, body: item.body, entryDate: item.entryDate }).sort((a, b) => b.entryDate.localeCompare(a.entryDate)));
    if (kind === "event") setEvents((list) => put(list, { id, title: item.title, startsAt: item.startsAt, color: item.color || "blue" }).sort((a, b) => a.startsAt.localeCompare(b.startsAt)));
    if (kind === "transaction") setTransactions((list) => put(list, { id, label: item.label, amount: item.amount, kind: item.kind, category: item.category || "Other", transactionDate: item.transactionDate }));
    if (kind === "task") setTasks((list) => list.map((old) => old.id === id ? { ...old, label: item.title, category: item.category } : old));
    if (kind === "vault") setVaultNotes((list) => put(list, { id, title: item.title, content: item.content, category: item.category }));
    if (kind === "memory") setMemories((list) => put(list, { id, caption: item.caption, doodle: item.doodle || "bee", photo: item.photo || "" }));
    setEditing(null);
    notify("Saved.");
  };
  const applyDeleted = (kind: string, id: string) => {
    if (kind === "entry") setEntries((list) => list.filter((item) => item.id !== id));
    if (kind === "event") setEvents((list) => list.filter((item) => item.id !== id));
    if (kind === "transaction") setTransactions((list) => list.filter((item) => item.id !== id));
    if (kind === "task") setTasks((list) => list.filter((item) => item.id !== id));
    if (kind === "vault") setVaultNotes((list) => list.filter((item) => item.id !== id));
    if (kind === "memory") setMemories((list) => list.filter((item) => item.id !== id));
    setEditing(null);
    notify("Deleted.");
  };

  const now = useNow();
  const today = now ? dayKey(now) : "";
  const hour = now ? Number(format(now, { hour: "numeric", hourCycle: "h23" })) : 9;
  const partOfDay = hour >= 5 && hour < 12 ? "morning" : hour >= 12 && hour < 18 ? "afternoon" : "evening";
  const notify = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 2200);
  };

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        openQuickAdd("task");
      }
      if (event.key === "Escape") setModal(false);
    };
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  });

  const toggleTask = (id: string, done: boolean) => {
    setTasks((current) => current.map((task) => task.id === id ? { ...task, done } : task));
    startTransition(async () => {
      const result = await toggleTaskAction(id, done);
      if (!result.ok) {
        setTasks((current) => current.map((task) => task.id === id ? { ...task, done: !done } : task));
        notify(result.error);
      }
    });
  };

  const openQuickAdd = (kind = "task") => {
    setQuickKind(kind);
    setQuickText("");
    setModal(true);
  };

  const addQuickItem = () => startTransition(async () => {
    const result = await quickAddAction(quickKind, quickText);
    if (!result.ok) return notify(result.error);
    const item = result.item!;
    if (quickKind === "task") setTasks((current) => [{ id: String(item.id), label: String(item.title), done: false, category: String(item.category || "personal") }, ...current]);
    if (quickKind === "event") setEvents((current) => [{ id: String(item.id), title: String(item.title), startsAt: String(item.startsAt), color: String(item.color || "blue") }, ...current]);
    if (quickKind === "transaction") setTransactions((current) => [{ id: String(item.id), label: String(item.label), amount: Number(item.amount), kind: String(item.kind), category: String(item.category), transactionDate: String(item.transactionDate) }, ...current]);
    if (quickKind === "vault") setVaultNotes((current) => [{ id: String(item.id), title: String(item.title), content: String(item.content), category: String(item.category) }, ...current]);
    if (quickKind === "memory") setMemories((current) => [{ id: String(item.id), caption: String(item.caption), doodle: String(item.doodle || "bee") }, ...current]);
    setModal(false);
    notify("Added to your Elya.");
  });

  return <div className={dark ? "elya-app dark" : "elya-app"}>
    {editing && <RecordEditor editing={editing} onClose={() => setEditing(null)} onSaved={applySaved} onDeleted={applyDeleted} />}
    <FloatingArt />

    <nav className="main-nav" aria-label="Sections">
      <button className="logo" onClick={() => setActive("Home")}>
        <Image width={180} height={180} src="/elya-assets/bee.png" alt="Elya bee" priority />
        <span><strong>Elya</strong></span>
      </button>
      <div className="nav-links">
        {navigation.map((item) => <button
          className={active === item.label ? "current" : ""}
          onClick={() => setActive(item.label)}
          key={item.label}
        ><Icon name={item.icon} /><span>{item.label}</span></button>)}
      </div>
      <div className="nav-bottom">
        <span><i /> small steps still count</span>
        <div className="nav-actions"><button onClick={() => setDark((value) => !value)} aria-label="Toggle color mode"><Icon name="moon" /></button><button onClick={() => startTransition(async () => { await logoutAction(); router.refresh(); })}>Sign out</button></div>
      </div>
    </nav>

    <div className="page-shell">
      <aside className="context-panel">
        <div>
          <p className="kicker">Personal space</p>
          <h2>Elya</h2>
        </div>
        <div className="context-copy">
          <p className="kicker">{active}</p>
          <p>Your everyday things, kept together in one soft little corner.</p>
        </div>
        <div className="stats">
          <span>Entries <b>{entries.length}</b></span>
          <span>Tasks left <b>{tasks.filter((task) => !task.done).length}</b></span>
          <span>Day streak <b>{streak(entries)}</b></span>
        </div>
        <div className="mini-profile">
          <span>{userName.slice(0, 1).toUpperCase()}</span><div><b>{userName}</b><small>Just for you</small></div>
        </div>
      </aside>

      <main className="content-wrap">
        <header className="toolbar">
          <span />
          <div><button className="quick" onClick={() => openQuickAdd("task")}>Quick add <kbd>⌘ K</kbd></button><button className="round-add" onClick={() => openQuickAdd("task")} aria-label="Quick add task"><Icon name="plus" /></button></div>
        </header>

        {active === "Home" ? <>
        <section className="welcome">
          <p className="kicker">Your day, at a glance</p>
          <h1>Good {partOfDay}, <em>Elya!</em></h1>
          <p>What do you have in mind this {partOfDay}?</p>
          <span className="hand-note">hey, sunshine! <i>↷</i></span>
          <Image width={180} height={180} src="/elya-assets/sun.png" alt="" />
        </section>

        <section className="widgets" aria-label="Dashboard">
          <article className="widget journal-widget">
            <div className="widget-top"><span>Journal</span><b>Today</b></div>
            <h3>One thought<br />at a time.</h3>
            <Image width={180} height={180} src="/elya-assets/tulips.png" alt="" />
            <button onClick={() => setActive("Journal")}>Write an entry <Icon name="arrow" size={15} /></button>
          </article>

          <article className="widget task-widget">
            <div className="widget-top"><span>Tasks</span><b>{tasks.filter((task) => !task.done).length} left</b></div>
            <div className="task-list">
              {tasks.map((task, index) => <button
                className={task.done ? "task done" : "task"}
                key={task.id}
                onClick={() => toggleTask(task.id, !task.done)}
              ><i>{task.done && <Icon name="check" size={13} />}</i><span>{task.label}</span></button>)}
            </div>
            <button className="widget-action" onClick={() => openQuickAdd("task")}><Icon name="plus" size={14} /> Add a little thing</button>
          </article>

          <article className="widget mood-widget">
            <div className="widget-top"><span>Mood</span><b>Today</b></div>
            <Image width={180} height={180} src="/elya-assets/orange-cat.png" alt="" />
            <h3>{["Tender", "A little tired", "Soft & steady", "Bright", "Full of sparkle"][mood]}</h3>
            <div className="mood-dots">{[0, 1, 2, 3, 4].map((item) => <button className={mood === item ? "active" : ""} onClick={() => setMood(item)} aria-label={`Mood ${item + 1}`} key={item} />)}</div>
          </article>

          <CalendarWidget />

          <article className="widget finance-widget">
            <div className="widget-top"><span>Money</span><b>This month</b></div>
            <p className="money">{peso(month.left)}</p>
            <p className="muted">Spent {peso(month.spent)} of {peso(month.income)} income</p>
            <Image width={180} height={180} src="/elya-assets/cherries-stem.png" alt="" />
          </article>

          <ClockWidget />

          <article className="widget note-widget">
            <Image width={180} height={180} src="/elya-assets/whale.png" alt="" />
            <p className="kicker">A note for you</p>
            <blockquote>“{[
              "Your pace is still a good pace.",
              "Small steps still count.",
              "Rest is part of the work.",
              "You don’t have to do it all today.",
              "Be as gentle with yourself as with a friend.",
              "Showing up is enough.",
              "Something good can start small.",
            ][Math.floor(Date.parse(dayOf()) / 86400000) % 7]}”</blockquote>
            <span className="script">keep going, gently</span>
          </article>
        </section>

        <section className="bottom-banner">
          <Image width={180} height={180} src="/elya-assets/clover.png" alt="" />
          <div><p className="kicker">A space for what’s on your mind</p><h2>Keep this <em>moment.</em></h2></div>
          <button onClick={() => setActive("Journal")}>New entry <Icon name="arrow" size={15} /></button>
        </section>
        </> : <>
        <section className="page-heading">
          <div>
            <p className="kicker">{active === "Tasks" ? "Small steps, real progress" : `My ${active}`}</p>
            <h1>{{
              Journal: "A place for your thoughts.",
              Tasks: "One thing at a time.",
              Schedule: "A gentler kind of structure.",
              Finance: "Know where it all goes.",
              Calendar: "Dates worth remembering.",
              Vault: "Safe, sound, and yours.",
              Scrapbook: "Keep the lovely bits.",
            }[active]}</h1>
            <p>{{
              Journal: "Write it down, let it breathe, and keep it close.",
              Tasks: "Your plans do not have to be perfect to move you forward.",
              Schedule: "A clear view of the week, with room left for rest.",
              Finance: "A calm, simple look at your month in pesos.",
              Calendar: "Plans, little milestones, and meaningful days together.",
              Vault: "A private home for the details you need to remember.",
              Scrapbook: "Pin the pictures and moments that made you smile.",
            }[active]}</p>
          </div>
          <Image width={180} height={180} src={{
            Journal: "/elya-assets/tulips.png",
            Tasks: "/elya-assets/turtle.png",
            Schedule: "/elya-assets/spiral.png",
            Finance: "/elya-assets/cherries.png",
            Calendar: "/elya-assets/sun.png",
            Vault: "/elya-assets/clover.png",
            Scrapbook: "/elya-assets/butterfly.png",
          }[active] || "/elya-assets/bee.png"} alt="" />
        </section>

        {active === "Journal" && <section className="journal-page">
        <section className="journal-section" id="journal">
                    <div className="journal-paper">
            <Image width={180} height={180} src="/elya-assets/sun-spiral.png" alt="" />
            <div><p className="kicker">A small check-in</p><h2>What made you feel most like yourself today?</h2></div>
            <textarea maxLength={1500} value={note} onChange={(event) => setNote(event.target.value)} placeholder="Type whatever’s on your mind…" />
            <footer><span>{note.length} / 1500</span><button disabled={pending} onClick={() => startTransition(async () => {
              const result = await createEntryAction(note, mood);
              if (!result.ok) return notify(result.error);
              const item = result.item!;
              setEntries((current) => [{ id: String(item.id), title: String(item.title), body: String(item.body), entryDate: String(item.entryDate) }, ...current]);
              setNote("");
              notify("Your entry is tucked away safely.");
            })}>Keep this moment <Icon name="arrow" size={15} /></button></footer>
          </div>
        </section>
        <button className="add-row" onClick={() => setEditing(editEntry())}>+ New entry with title and date</button>
        <div className="entry-grid">
          {entries.length ? entries.map((entry) => <article key={entry.id}><span>{new Date(entry.entryDate).toLocaleDateString("en", { timeZone: TZ, month: "short", day: "2-digit" })}</span><h3>{entry.title}</h3><p style={{ whiteSpace: "pre-wrap" }}>{entry.body}</p><button className="add-row" onClick={() => setEditing(editEntry(entry))}>Edit or delete</button></article>) : <article><span>Today</span><h3>Your first page is waiting</h3><p>Write whatever is on your mind. There is no wrong place to begin.</p></article>}
        </div>
        </section>}

        {active === "Tasks" && <section className="workspace task-page">
          <article className="workspace-card task-board">
            <div className="workspace-title"><div><p className="kicker">Today</p><h2>Little things to do</h2></div><span>{tasks.filter((task) => task.done).length} of {tasks.length} done</span></div>
            {tasks.map((task) => <button className={task.done ? "big-task done" : "big-task"} key={task.id} onClick={() => toggleTask(task.id, !task.done)}><i>{task.done && <Icon name="check" size={15} />}</i><span>{task.label}<small>{task.category}</small></span></button>)}
            {tasks.map((task) => <button className="add-row" key={`edit-${task.id}`} onClick={() => setEditing(editTask(task))}>Edit “{task.label}”</button>)}
            <button className="add-row" onClick={() => openQuickAdd("task")}><Icon name="plus" size={16} /> Add another little thing</button>
          </article>
          <aside className="workspace-card task-note"><Image width={180} height={180} src="/elya-assets/turtle.png" alt="" /><p className="kicker">Gentle reminder</p><blockquote>Three meaningful things are enough for one day.</blockquote></aside>
        </section>}

        {active === "Schedule" && <SchedulePage events={events} edit={setEditing} />}

        {active === "Finance" && <FinancePage transactions={transactions} edit={setEditing} />}

        {active === "Calendar" && <CalendarPage events={events} edit={setEditing} />}

        {active === "Vault" && <section className="vault-page">
          <div className="vault-lock"><Icon name="vault" size={26} /><div><p className="kicker">Private by design</p><h2>Your details stay close.</h2></div><span>Vault locked</span></div>
          <div className="vault-grid">{(vaultNotes.length ? vaultNotes : [{ id: "empty", title: "Your first safe note", content: "Add something worth keeping close.", category: "Important notes" }]).map((item, index) => <article className={`vault-card ${["butter", "blue", "pink", "green"][index % 4]}`} key={item.id}><Icon name="vault" /><h3>{item.title}</h3><p>{item.category}</p><button onClick={() => notify(item.content)}>Open note <Icon name="arrow" size={14} /></button>{item.id !== "empty" && <button className="add-row" onClick={() => setEditing(editVault(item))}>Edit or delete</button>}</article>)}<button className="scrap-add" onClick={() => openQuickAdd("vault")}><Icon name="plus" /> Add safe note</button></div>
        </section>}

        {active === "Scrapbook" && <section className="scrapbook-page">
          <div className="scrap-note">little things worth keeping</div>
          {memories.map((memory, index) => <article className={`polaroid ${["tilt-left", "tilt-right", "tilt-small"][index % 3]}`} key={memory.id}>{memory.photo ? <img src={memory.photo} alt={memory.caption} /> : <Image width={180} height={180} src={`/elya-assets/${memory.doodle}.png`} alt="" />}<p>{memory.caption}</p><button className="add-row" onClick={() => setEditing(editMemory(memory))}>Edit or delete</button></article>)}
          <button className="scrap-add" onClick={() => setEditing(editMemory())}><Icon name="plus" /> Pin a memory</button>
        </section>}
        </>}

        <footer className="site-footer"><b>Elya</b><span>A small corner of the internet, just for you.</span><span>Made with a little hope.</span></footer>
      </main>
    </div>

    {modal && <div className="modal-backdrop" onMouseDown={() => setModal(false)}>
      <div className="modal" onMouseDown={(event) => event.stopPropagation()}>
        <Image width={180} height={180} src="/elya-assets/bee.png" alt="" /><button className="modal-close" onClick={() => setModal(false)}>×</button>
        <p className="kicker">Quick add</p><h2>What would you like to remember?</h2>
        <select value={quickKind} onChange={(event) => { if (event.target.value === "transaction") { setModal(false); setEditing(editMoney()); } else setQuickKind(event.target.value); }} aria-label="What to add">
          <option value="task">Task</option><option value="event">Event</option><option value="transaction">Expense</option><option value="vault">Vault note</option><option value="memory">Memory</option>
        </select>
        <input autoFocus value={quickText} onChange={(event) => setQuickText(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") addQuickItem(); }} placeholder={quickKind === "transaction" ? "Coffee 180" : "A task, a thought, a tiny reminder…"} />
        <button className="primary" disabled={pending} onClick={addQuickItem}>{pending ? "Adding…" : "Add to Elya"} <Icon name="arrow" size={15} /></button>
      </div>
    </div>}
    <div className={toast ? "toast show" : "toast"} role="status">{toast}</div>
  </div>;
}
