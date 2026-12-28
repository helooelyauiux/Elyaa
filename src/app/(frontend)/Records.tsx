"use client";

import { useState, useTransition } from "react";
import { deleteRecordAction, saveRecordAction, type RecordKind, type RecordValues } from "./record-actions";
import type { ElyaEntry, ElyaEvent, ElyaTransaction } from "./ElyaApp";

const TZ = "Asia/Manila";
export const dayOf = (value: Date | string = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(value));
const clockOf = (value: string) => new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit" }).format(new Date(value));
const nice = (value: Date | string, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-PH", { timeZone: TZ, ...options }).format(new Date(value));
export const peso = (value: number) => `₱ ${value.toLocaleString("en-PH", { maximumFractionDigits: 2 })}`;

export type Editing = { kind: RecordKind; id: string | null; values: RecordValues };

export const editEntry = (e?: ElyaEntry): Editing => ({ kind: "entry", id: e?.id ?? null, values: { title: e?.title ?? "", date: dayOf(e?.entryDate), body: e?.body ?? "" } });
export const editEvent = (e?: ElyaEvent, date = dayOf()): Editing => ({ kind: "event", id: e?.id ?? null, values: { title: e?.title ?? "", date: e ? dayOf(e.startsAt) : date, time: e ? clockOf(e.startsAt) : "09:00", color: e?.color ?? "blue" } });
export const editMoney = (t?: ElyaTransaction, type = "expense", date = dayOf()): Editing => ({ kind: "transaction", id: t?.id ?? null, values: { type: t?.kind ?? type, label: t?.label ?? "", amount: t ? String(t.amount) : "", category: t?.category ?? "", date: t ? dayOf(t.transactionDate) : date } });

export const editTask = (t: { id: string; label: string; category: string }): Editing => ({ kind: "task", id: t.id, values: { title: t.label, category: t.category } });
export const editVault = (v: { id: string; title: string; content: string; category: string }): Editing => ({ kind: "vault", id: v.id, values: { title: v.title, body: v.content, category: v.category } });
export const editMemory = (m?: { id: string; caption: string; photo?: string }): Editing => ({ kind: "memory", id: m?.id ?? null, values: { title: m?.caption ?? "", photo: m?.photo ?? "" } });

// Shrinks a photo in the browser before saving it with the memory.
async function shrink(file: File) {
  const image = await createImageBitmap(file);
  const scale = Math.min(1, 1000 / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  const context = canvas.getContext("2d")!;
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.8);
}

export function RecordEditor({ editing, onClose, onSaved, onDeleted }: {
  editing: Editing;
  onClose: () => void;
  onSaved: (kind: RecordKind, item: any) => void;
  onDeleted: (kind: RecordKind, id: string) => void;
}) {
  const { kind, id } = editing;
  const [values, setValues] = useState(editing.values);
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();
  const field = (key: string) => ({ value: values[key] ?? "", onChange: (event: { target: { value: string } }) => setValues((current) => ({ ...current, [key]: event.target.value })) });
  const name = kind === "entry" ? "journal entry" : kind === "event" ? "event" : kind === "transaction" ? "money record" : kind === "vault" ? "safe note" : kind;
  const gap = { marginBottom: 8 };

  const save = () => startTransition(async () => {
    const result = await saveRecordAction(kind, id, values);
    if (!result.ok) return setError(result.error);
    onSaved(kind, result.item);
  });
  const remove = () => {
    if (!confirming) return setConfirming(true);
    startTransition(async () => {
      const result = await deleteRecordAction(kind, id!);
      if (!result.ok) return setError(result.error);
      onDeleted(kind, id!);
    });
  };

  return <div className="modal-backdrop" role="dialog" aria-modal="true">
    <div className="modal" style={{ maxHeight: "90vh", overflowY: "auto" }}>
      <button className="modal-close" onClick={onClose} aria-label="Close">×</button>
      <h2>{id ? "Edit" : "Add"} {name}</h2>
      {kind === "transaction" ? <>
        <label>Type<select {...field("type")}><option value="expense">Expense</option><option value="income">Income</option><option value="saving">Saving</option></select></label>
        <label>{values.type === "income" ? "Where it came from" : "What or where"}<input style={gap} maxLength={120} {...field("label")} /></label>
        <label>Amount (₱)<input style={gap} type="number" min="0" step="0.01" {...field("amount")} /></label>
        <label>Category<input style={gap} maxLength={60} placeholder="Food, Transport, Salary…" {...field("category")} /></label>
      </> : <label>Title<input style={gap} maxLength={120} {...field("title")} /></label>}
      {["entry", "event", "transaction"].includes(kind) && <label>Date<input style={gap} type="date" {...field("date")} /></label>}
      {kind === "task" && <label>Category<select {...field("category")}><option value="personal">Personal</option><option value="work">Work</option><option value="home">Home</option></select></label>}
      {kind === "vault" && <label>Category<input style={gap} maxLength={60} {...field("category")} /></label>}
      {kind === "memory" && <label>Photo<input style={gap} type="file" accept="image/*" onChange={async (event) => {
        const file = event.target.files?.[0];
        if (!file) return;
        try { const photo = await shrink(file); setValues((current) => ({ ...current, photo })); setError(""); }
        catch { setError("That file could not be read. Try a JPG or PNG."); }
      }} />{values.photo && <img src={values.photo} alt="Preview" style={{ maxWidth: "100%", maxHeight: 180 }} />}</label>}
      {kind === "event" && <>
        <label>Time<input style={gap} type="time" {...field("time")} /></label>
        <label>Color<select {...field("color")}><option value="blue">Blue</option><option value="peach">Peach</option><option value="green">Green</option><option value="pink">Pink</option></select></label>
      </>}
      {(kind === "entry" || kind === "vault") && <label>{kind === "vault" ? "Note" : "Your words"}<textarea rows={8} maxLength={5000} {...field("body")} style={{ width: "100%", padding: 12, borderRadius: 9, border: "1px solid var(--line)", background: "var(--cream)", color: "var(--ink)" }} /></label>}
      {error && <p style={{ color: "#c0432f" }}>{error}</p>}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 8 }}>
        {id ? <button className="add-row" style={{ color: "#c0432f" }} disabled={pending} onClick={remove}>{confirming ? "Tap again to delete" : "Delete"}</button> : <span />}
        <button className="primary" disabled={pending} onClick={save}>Save</button>
      </div>
    </div>
  </div>;
}

const chip = (color: string) => ({ display: "block", width: "100%", marginTop: 5, padding: "6px 7px", border: 0, borderRadius: 7, textAlign: "left" as const, fontSize: 10, cursor: "pointer", color: "#30372d", background: `var(--${color === "blue" ? "powder" : color === "green" ? "mint" : color})` });

export function SchedulePage({ events, edit }: { events: ElyaEvent[]; edit: (editing: Editing) => void }) {
  const [week, setWeek] = useState(0);
  const noon = new Date(`${dayOf()}T12:00:00+08:00`);
  const monday = noon.getTime() - ((noon.getUTCDay() + 6) % 7) * 86400000 + week * 7 * 86400000;
  const days = Array.from({ length: 7 }, (_, i) => new Date(monday + i * 86400000));

  return <section className="workspace-card">
    <div className="workspace-title">
      <div><p className="kicker">Week of {nice(days[0], { month: "long", day: "numeric", year: "numeric" })}</p><h2>Schedule</h2></div>
      <div style={{ display: "flex", gap: 12 }}><button className="add-row" onClick={() => setWeek(week - 1)}>← Previous</button><button className="add-row" onClick={() => setWeek(0)}>This week</button><button className="add-row" onClick={() => setWeek(week + 1)}>Next →</button></div>
    </div>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(90px, 1fr))", gap: 8, overflowX: "auto", marginTop: 16 }}>
      {days.map((day) => <div key={dayOf(day)} style={{ minHeight: 230, padding: 8, borderRadius: 12, border: dayOf(day) === dayOf() ? "2px solid var(--royal)" : "1px solid var(--line)" }}>
        <b style={{ fontSize: 11 }}>{nice(day, { weekday: "short", day: "numeric" })}</b>
        {events.filter((event) => dayOf(event.startsAt) === dayOf(day)).sort((a, b) => a.startsAt.localeCompare(b.startsAt)).map((event) => <button key={event.id} style={chip(event.color)} onClick={() => edit(editEvent(event))}>{event.title}<br />{nice(event.startsAt, { hour: "numeric", minute: "2-digit" })}</button>)}
        <button className="add-row" onClick={() => edit(editEvent(undefined, dayOf(day)))}>+ Add</button>
      </div>)}
    </div>
  </section>;
}

export function CalendarPage({ events, edit }: { events: ElyaEvent[]; edit: (editing: Editing) => void }) {
  const [shift, setShift] = useState(0);
  const [y, m] = dayOf().split("-").map(Number);
  const first = new Date(Date.UTC(y, m - 1 + shift, 1, 4));
  const month = dayOf(first).slice(0, 7);
  const blanks = (first.getUTCDay() + 6) % 7;
  const total = new Date(Date.UTC(y, m + shift, 0)).getUTCDate();

  return <section className="calendar-page workspace-card">
    <div className="workspace-title">
      <div><p className="kicker">Tap a day to add</p><h2>{nice(first, { month: "long", year: "numeric" })}</h2></div>
      <div style={{ display: "flex", gap: 12 }}><button className="add-row" onClick={() => setShift(shift - 1)}>← Previous</button><button className="add-row" onClick={() => setShift(0)}>Today</button><button className="add-row" onClick={() => setShift(shift + 1)}>Next →</button></div>
    </div>
    <div className="large-calendar">
      {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => <b key={day}>{day}</b>)}
      {Array.from({ length: Math.ceil((blanks + total) / 7) * 7 }, (_, i) => {
        const day = i - blanks + 1;
        if (day < 1 || day > total) return <div key={i} />;
        const key = `${month}-${String(day).padStart(2, "0")}`;
        return <div key={i} className={key === dayOf() ? "today" : ""} style={{ cursor: "pointer" }} onClick={() => edit(editEvent(undefined, key))}>
          <span>{day}</span>
          {events.filter((event) => dayOf(event.startsAt) === key).map((event) => <button key={event.id} style={chip(event.color)} onClick={(click) => { click.stopPropagation(); edit(editEvent(event)); }}>{event.title}</button>)}
        </div>;
      })}
    </div>
  </section>;
}

export const totals = (items: ElyaTransaction[]) => {
  const sum = (kind: string) => items.filter((item) => item.kind === kind).reduce((total, item) => total + item.amount, 0);
  const income = sum("income"), spent = sum("expense"), saved = sum("saving");
  return { income, spent, saved, left: income - spent - saved };
};

export function FinancePage({ transactions, edit }: { transactions: ElyaTransaction[]; edit: (editing: Editing) => void }) {
  const [month, setMonth] = useState(dayOf().slice(0, 7));
  const items = transactions.filter((item) => dayOf(item.transactionDate).startsWith(month)).sort((a, b) => b.transactionDate.localeCompare(a.transactionDate));
  const { income, spent, saved, left } = totals(items);
  const groups: Record<string, number> = {};
  items.filter((item) => item.kind === "expense").forEach((item) => { groups[item.category] = (groups[item.category] || 0) + item.amount; });
  const date = month === dayOf().slice(0, 7) ? dayOf() : `${month}-01`;

  return <section className="finance-page">
    <div style={{ display: "flex", flexWrap: "wrap", gap: 16, alignItems: "center", marginBottom: 12 }}>
      <label>Month <input type="month" value={month} onChange={(event) => event.target.value && setMonth(event.target.value)} /></label>
      <button className="add-row" onClick={() => edit(editMoney(undefined, "income", date))}>+ Add income</button>
      <button className="add-row" onClick={() => edit(editMoney(undefined, "expense", date))}>+ Add expense</button>
      <button className="add-row" onClick={() => edit(editMoney(undefined, "saving", date))}>+ Add saving</button>
    </div>
    <div className="finance-summary">
      <article><p className="kicker">Left</p><strong>{peso(left)}</strong><small>income minus spending and savings</small></article>
      <article><p className="kicker">Spent</p><strong>{peso(spent)}</strong><small>this month</small></article>
      <article><p className="kicker">Income</p><strong>{peso(income)}</strong><small>saved: {peso(saved)}</small></article>
    </div>
    <article className="workspace-card spending-card">
      <h2>Where it went</h2>
      {Object.entries(groups).filter(([, amount]) => amount > 0).map(([label, amount]) => <div className="spend-row" key={label}><span>{label}</span><div><i style={{ width: `${(amount / spent) * 100}%` }} /></div><b>{peso(amount)}</b></div>)}
      {!spent && <p>No spending recorded for this month.</p>}
    </article>
    <article className="workspace-card spending-card">
      <h2>All records</h2>
      {items.map((item) => <button key={item.id} onClick={() => edit(editMoney(item))} style={{ display: "flex", justifyContent: "space-between", gap: 12, width: "100%", padding: "11px 0", border: 0, borderBottom: "1px solid var(--line)", background: "none", color: "inherit", textAlign: "left", cursor: "pointer" }}>
        <span>{nice(item.transactionDate, { month: "short", day: "numeric" })} · {item.label} <small>({item.kind === "saving" ? "Saving" : item.category})</small></span>
        <b>{item.kind === "income" ? "+ " : item.kind === "saving" ? "Saving: " : "− "}{peso(item.amount)} ✎</b>
      </button>)}
      {!items.length && <p>Nothing here yet.</p>}
    </article>
  </section>;
}
