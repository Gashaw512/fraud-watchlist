import Link from "next/link"

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-6xl p-4 md:p-6">
      <header className="mb-6 rounded-xl border border-[#d6e3eb] bg-[#004360] p-5 text-white">
        <h1 className="text-2xl font-semibold tracking-wide">Fraud Watchlist</h1>
        <p className="mt-1 text-sm text-[#d8edf7]">Simple internal tool for account and phone checks</p>
        <nav className="mt-4 flex items-center gap-4 text-sm">
          <Link href="/" className="rounded bg-[#fa9b2f] px-3 py-1 text-[#004360]">Dashboard</Link>
          <Link href="/add-entity" className="rounded bg-white/10 px-3 py-1 hover:bg-white/20">Add Entity</Link>
          <Link href="/search" className="rounded bg-white/10 px-3 py-1 hover:bg-white/20">Search</Link>
        </nav>
      </header>
      {children}
    </div>
  )
}
