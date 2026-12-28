import "server-only"

import config from "@payload-config"
import { cookies } from "next/headers"
import { getPayload, JWTAuthentication } from "payload"
import type { User } from "@/payload-types"

export type AppUser = User

export async function getCurrentUser(): Promise<AppUser | null> {
  const token = (await cookies()).get("app-session")?.value
  if (!token) return null

  const payload = await getPayload({ config })
  const authHeaders = new Headers({ Authorization: `JWT ${token}` })
  const auth = await payload.auth({ headers: authHeaders })
  const fallback = auth.user
    ? auth
    : await JWTAuthentication({
        headers: authHeaders,
        payload,
        strategyName: "local-jwt",
      })
  const { user } = fallback

  if (!user || user.collection !== "users") return null
  return user as AppUser
}

export async function setAppSession(token: string) {
  const cookieStore = await cookies()
  cookieStore.set("app-session", token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  })
}

export async function clearAppSession() {
  const cookieStore = await cookies()
  cookieStore.delete("app-session")
}
