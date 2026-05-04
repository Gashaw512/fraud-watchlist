"use client"

import { useState } from "react"
import { checkWatchlistValue } from "@/lib/api"
import type { WatchlistEntry } from "@/lib/types"

export default function SearchPage() {
  const [value, setValue] = useState("")
  const [entry, setEntry] = useState<WatchlistEntry | null>(null)
  const [exists, setExists] = useState<boolean | null>(null)
  const [error, setError] = useState("")
  const [searching, setSearching] = useState(false)

  async function onSearch(e: React.FormEvent) {
    e.preventDefault()
    setSearching(true)
    setError("")
    setExists(null)
    setEntry(null)

    try {
      const result = await checkWatchlistValue(value)
      setExists(result.exists)
      setEntry(result.entry)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Search failed")
    } finally {
      setSearching(false)
    }
  }

  return (
    <main className="brand-panel p-5">
      <h2 className="mb-4 text-lg font-semibold text-[#004360]">Search Watchlist</h2>

      <form onSubmit={onSearch} className="mb-4 flex gap-2">
        <input value={value} onChange={(e) => setValue(e.target.value)} placeholder="Enter account number or phone" className="flex-1 rounded border p-2" required />
        <button disabled={searching} className="brand-cta rounded px-4 py-2 font-semibold disabled:opacity-60">
          {searching ? "Checking..." : "Check"}
        </button>
      </form>

      {error && <p className="text-sm text-red-600">{error}</p>}
      {exists === false && <p className="text-sm text-green-700">No match found</p>}

      {exists && entry && (
        <div className="rounded border bg-gray-50 p-3 text-sm">
          <p className="mb-1 text-green-700"><strong>Entity found in watchlist</strong></p>
          <p><strong>ID:</strong> {entry.id}</p>
          <p><strong>Type:</strong> {entry.entity_type}</p>
          <p><strong>Value:</strong> {entry.value}</p>
          <p><strong>Source:</strong> {entry.source.replace("_", " ")}</p>
          <p><strong>Risk:</strong> {entry.risk_level}</p>
          <p><strong>Status:</strong> {entry.status}</p>
          {entry.reason && <p><strong>Reason:</strong> {entry.reason}</p>}
          <p><strong>Created:</strong> {new Date(entry.created_at).toLocaleString()}</p>
        </div>
      )}
    </main>
  )
}
