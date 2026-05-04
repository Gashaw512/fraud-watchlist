import type { Metadata } from "next"
import "./globals.css"

export const metadata: Metadata = {
  title: "Fraud Watchlist",
  description: "Simple internal fraud watchlist tool",
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
