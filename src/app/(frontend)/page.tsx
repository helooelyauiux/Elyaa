import config from "@payload-config"
import { getPayload } from "payload"
import AuthScreen from "./AuthScreen"
import ElyaApp, { type ElyaInitialData } from "./ElyaApp"
import { getCurrentUser } from "@/lib/app-auth"

export default async function HomePage() {
  const user = await getCurrentUser()
  if (!user) return <AuthScreen />

  const payload = await getPayload({ config })
  const common = { overrideAccess: false as const, user, limit: 1000 }
  const [tasks, entries, events, transactions, vaultNotes, memories] = await Promise.all([
    payload.find({ collection: "tasks", ...common, sort: "-createdAt" }),
    payload.find({ collection: "journal-entries", ...common, sort: "-entryDate" }),
    payload.find({ collection: "events", ...common, sort: "startsAt" }),
    payload.find({ collection: "transactions", ...common, sort: "-transactionDate" }),
    payload.find({ collection: "vault-notes", ...common, sort: "-createdAt" }),
    payload.find({ collection: "memories", ...common, sort: "-createdAt" }),
  ])

  const initialData: ElyaInitialData = {
    tasks: tasks.docs.map((item) => ({ id: String(item.id), label: item.title, done: Boolean(item.done), category: item.category || "personal" })),
    entries: entries.docs.map((item) => ({ id: String(item.id), title: item.title, body: item.body, entryDate: item.entryDate })),
    events: events.docs.map((item) => ({ id: String(item.id), title: item.title, startsAt: item.startsAt, color: item.color || "blue" })),
    transactions: transactions.docs.map((item) => ({ id: String(item.id), label: item.label, amount: item.amount, kind: item.kind, category: item.category || "Other", transactionDate: item.transactionDate })),
    vaultNotes: vaultNotes.docs.map((item) => ({ id: String(item.id), title: item.title, content: item.content, category: item.category || "Important notes" })),
    memories: memories.docs.map((item) => ({ id: String(item.id), caption: item.caption, photo: item.photo || "", doodle: item.doodle || "bee" })),
  }

  return <ElyaApp initialData={initialData} userName={user.name || "Elya"} />
}
