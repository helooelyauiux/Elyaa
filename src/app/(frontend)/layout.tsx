import React from "react"
import type { Metadata } from "next"
import "./styles.css"

const title = "Elya"
const description = "A private personal diary for thoughts, plans, and tiny moments."

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title,
  description,
  robots: { follow: false, index: false },
  icons: { icon: "/elya-assets/bee.png" },
  openGraph: { title, description },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">
        <div id="root">{children}</div>
      </body>
    </html>
  )
}
