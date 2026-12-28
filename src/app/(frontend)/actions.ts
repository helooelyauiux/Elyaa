"use server"

import config from "@payload-config"
import { getPayload } from "payload"
import {
  clearAppSession,
  getCurrentUser,
  setAppSession,
} from "@/lib/app-auth"

type ActionResult = { ok: true; item?: Record<string, unknown> } | { ok: false; error: string }

const clean = (value: FormDataEntryValue | null, max: number) =>
  typeof value === "string" ? value.trim().slice(0, max) : ""

async function payloadForUser() {
  const user = await getCurrentUser()
  if (!user) return null
  return { payload: await getPayload({ config }), user }
}

export async function registerAction(formData: FormData): Promise<ActionResult> {
  const name = clean(formData.get("name"), 60)
  const email = clean(formData.get("email"), 200).toLowerCase()
  const password = clean(formData.get("password"), 200)
  if (name.length < 2) return { ok: false, error: "Please enter your name." }
  if (!email.includes("@")) return { ok: false, error: "Please enter a valid email." }
  if (password.length < 8) return { ok: false, error: "Use at least 8 characters for your password." }

  try {
    const payload = await getPayload({ config })
    await payload.create({
      collection: "users",
      overrideAccess: false,
      data: { name, email, password },
    })
    const login = await payload.login({
      collection: "users",
      data: { email, password },
    })
    if (!login.token || !login.user || login.user.collection !== "users") {
      return { ok: false, error: "Your account was created. Please sign in." }
    }
    await setAppSession(login.token)
    return { ok: true }
  } catch {
    return { ok: false, error: "That email may already be in use. Try signing in." }
  }
}

export async function loginAction(formData: FormData): Promise<ActionResult> {
  const email = clean(formData.get("email"), 200).toLowerCase()
  const password = clean(formData.get("password"), 200)
  try {
    const payload = await getPayload({ config })
    const login = await payload.login({ collection: "users", data: { email, password } })
    if (!login.token || !login.user || login.user.collection !== "users") throw new Error("Invalid login")
    await setAppSession(login.token)
    return { ok: true }
  } catch {
    return { ok: false, error: "The email or password doesn’t match." }
  }
}

export async function logoutAction(): Promise<ActionResult> {
  await clearAppSession()
  return { ok: true }
}

export async function toggleTaskAction(id: string, done: boolean): Promise<ActionResult> {
  const context = await payloadForUser()
  if (!context || !id) return { ok: false, error: "Please sign in again." }
  try {
    const item = await context.payload.update({
      collection: "tasks",
      id,
      data: { done: Boolean(done) },
      user: context.user,
      overrideAccess: false,
      draft: false,
    })
    return { ok: true, item: item as unknown as Record<string, unknown> }
  } catch {
    return { ok: false, error: "That task could not be updated." }
  }
}

export async function createEntryAction(body: string, mood: number): Promise<ActionResult> {
  const context = await payloadForUser()
  const safeBody = body.trim().slice(0, 5000)
  if (!context) return { ok: false, error: "Please sign in again." }
  if (!safeBody) return { ok: false, error: "Write a little something first." }
  try {
    const item = await context.payload.create({
      collection: "journal-entries",
      data: {
        title: safeBody.split(/[.!?\n]/)[0].slice(0, 60) || "A small moment",
        body: safeBody,
        mood: Math.max(0, Math.min(4, Math.round(mood))),
        entryDate: new Date().toISOString(),
        owner: context.user.id,
      },
      user: context.user,
      overrideAccess: false,
      draft: false,
    })
    return { ok: true, item: item as unknown as Record<string, unknown> }
  } catch {
    return { ok: false, error: "Your entry could not be saved." }
  }
}

export async function quickAddAction(kind: string, text: string): Promise<ActionResult> {
  const context = await payloadForUser()
  const value = text.trim().slice(0, 500)
  if (!context) return { ok: false, error: "Please sign in again." }
  if (!value) return { ok: false, error: "Add a few words first." }
  const now = new Date().toISOString()

  try {
    let item: Record<string, unknown>
    if (kind === "transaction") return { ok: false, error: "Use the money form." }
    if (kind === "event") {
      item = await context.payload.create({ collection: "events", data: { title: value, startsAt: now, color: "blue", owner: context.user.id }, user: context.user, overrideAccess: false, draft: false }) as unknown as Record<string, unknown>
    } else if (kind === "vault") {
      item = await context.payload.create({ collection: "vault-notes", data: { title: value.slice(0, 120), content: value, category: "Important notes", owner: context.user.id }, user: context.user, overrideAccess: false, draft: false }) as unknown as Record<string, unknown>
    } else if (kind === "memory") {
      item = await context.payload.create({ collection: "memories", data: { caption: value, doodle: "bee", owner: context.user.id }, user: context.user, overrideAccess: false, draft: false }) as unknown as Record<string, unknown>
    } else {
      item = await context.payload.create({ collection: "tasks", data: { title: value, done: false, category: "personal", owner: context.user.id }, user: context.user, overrideAccess: false, draft: false }) as unknown as Record<string, unknown>
    }
    return { ok: true, item }
  } catch {
    return { ok: false, error: "That could not be added just now." }
  }
}
