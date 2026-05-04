"use client"

import { useEffect, useState } from "react"
import { addWatchlistEntry, canEditWatchlist } from "@/lib/api"
import type { EntityType, RiskLevel, Source, Status } from "@/lib/types"

export default function AddEntityPage() {
  const [entityType, setEntityType] = useState<EntityType>("account")
  const [value, setValue] = useState("")
  const [source, setSource] = useState<Source>("internal")
  const [riskLevel, setRiskLevel] = useState<RiskLevel>("medium")
  const [status, setStatus] = useState<Status>("active")
  const [caseId, setCaseId] = useState("")
  const [reason, setReason] = useState("")
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [canEdit, setCanEdit] = useState(false)
  const [roleReady, setRoleReady] = useState(false)

  useEffect(() => {
    setCanEdit(canEditWatchlist())
    setRoleReady(true)
  }, [])

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setMessage("")
    setError("")

    if (!value.trim()) {
      setError("Value is required")
      return
    }

    if (!canEdit) {
      setError("Only admin can add entities")
      return
    }

    setSubmitting(true)
    try {
      const entry = await addWatchlistEntry({
        entity_type: entityType,
        value: value.trim(),
        reason,
        case_id: caseId.trim() || undefined,
        source,
        risk_level: riskLevel,
        status,
      })
      setMessage(`Added entry #${entry.id}`)
      setValue("")
      setSource("internal")
      setRiskLevel("medium")
      setStatus("active")
      setEntityType("account")
      setCaseId("")
      setReason("")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add entry")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="brand-panel p-5">
      <h2 className="mb-4 text-lg font-semibold text-[#004360]">Add Entity</h2>

      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label className="mb-1 block text-sm">Entity Type</label>
          <select value={entityType} onChange={(e) => setEntityType(e.target.value as EntityType)} className="w-full rounded border p-2">
            <option value="account">Account</option>
            <option value="phone">Phone</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-sm">Value</label>
          <input value={value} onChange={(e) => setValue(e.target.value)} placeholder="Account number or phone number" className="w-full rounded border p-2" required />
        </div>

        <div>
          <label className="mb-1 block text-sm">Status</label>
          <select value={status} onChange={(e) => setStatus(e.target.value as Status)} className="w-full rounded border p-2">
            <option value="active">Active</option>
            <option value="under_review">Under Review</option>
            <option value="cleared">Cleared</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-sm">Case ID (Optional)</label>
          <input value={caseId} onChange={(e) => setCaseId(e.target.value)} placeholder="e.g. CLR5-2026-00021" className="w-full rounded border p-2" />
        </div>

        <div>
          <label className="mb-1 block text-sm">Source</label>
          <select value={source} onChange={(e) => setSource(e.target.value as Source)} className="w-full rounded border p-2">
            <option value="internal">Internal (Call Center / Email / Analyst)</option>
            <option value="case_investigation">Case Investigation</option>
            <option value="external">External Alert</option>
            <option value="ofac">OFAC</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-sm">Risk Level</label>
          <select value={riskLevel} onChange={(e) => setRiskLevel(e.target.value as RiskLevel)} className="w-full rounded border p-2">
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-sm">Reason</label>
          <textarea value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Why is this entity suspicious?" className="w-full rounded border p-2" rows={3} />
        </div>

        <button disabled={submitting || !canEdit} className="brand-cta rounded px-4 py-2 font-semibold disabled:opacity-60">
          {submitting ? "Saving..." : "Add to Watchlist"}
        </button>
      </form>

      {roleReady && !canEdit && <p className="mt-3 text-sm text-amber-700">Analyst role is view/search only. Login as admin for create/update.</p>}
      {message && <p className="mt-3 text-sm text-green-700">Entity added successfully</p>}
      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
    </main>
  )
}
