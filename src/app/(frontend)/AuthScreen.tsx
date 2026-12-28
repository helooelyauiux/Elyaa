"use client"

import Image from "next/image"
import { useRouter } from "next/navigation"
import { useState, useTransition } from "react"
import { loginAction, registerAction } from "./actions"

export default function AuthScreen() {
  const router = useRouter()
  const [mode, setMode] = useState<"login" | "register">("login")
  const [error, setError] = useState("")
  const [pending, startTransition] = useTransition()

  return (
    <main className="auth-page">
      <div className="auth-doodle auth-one"><Image src="/elya-assets/tulips.png" alt="" width={180} height={180} /></div>
      <div className="auth-doodle auth-two"><Image src="/elya-assets/butterfly.png" alt="" width={130} height={130} /></div>
      <section className="auth-card">
        <Image className="auth-bee" src="/elya-assets/bee.png" alt="Elya bee" width={112} height={112} priority />
        <p className="kicker">Your soft little corner</p>
        <h1>Elya</h1>
        <p>Thoughts, plans, and tiny moments — kept safely together.</p>
        <div className="auth-tabs">
          <button className={mode === "login" ? "active" : ""} onClick={() => { setMode("login"); setError("") }}>Sign in</button>
          <button className={mode === "register" ? "active" : ""} onClick={() => { setMode("register"); setError("") }}>Create account</button>
        </div>
        <form action={(formData) => startTransition(async () => {
          setError("")
          const result = mode === "login" ? await loginAction(formData) : await registerAction(formData)
          if (!result.ok) return setError(result.error)
          router.refresh()
        })}>
          {mode === "register" && <label>Your name<input name="name" autoComplete="name" required minLength={2} /></label>}
          <label>Email<input name="email" type="email" autoComplete="email" required /></label>
          <label>Password<input name="password" type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} required minLength={8} /></label>
          {error && <p className="auth-error" role="alert">{error}</p>}
          <button className="auth-submit" disabled={pending}>{pending ? "Tucking things away…" : mode === "login" ? "Enter Elya" : "Make my space"}</button>
        </form>
        <span className="auth-note">private, personal, yours</span>
      </section>
    </main>
  )
}
