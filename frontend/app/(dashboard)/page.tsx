"use client"

import { useEffect, useMemo, useState } from "react"
import { canEditWatchlist, listAuditLogs, listWatchlist, updateWatchlistStatus } from "@/lib/api"
import type { AuditLogEntry, Source, WatchlistEntry } from "@/lib/types"

type GroupKey = "case_investigation" | "internal" | "external"

function getPriority(entity: WatchlistEntry): "CRITICAL" | "HIGH" | "MEDIUM" | "LOW" {
  if (entity.status === "active" && entity.risk_level === "high") return "CRITICAL"
  if (entity.source === "case_investigation" && entity.status !== "cleared") return "HIGH"
  if (entity.status === "under_review") return "HIGH"
  if (entity.risk_level === "medium") return "MEDIUM"
  return "LOW"
}

function getRecommendation(entity: WatchlistEntry): "Monitor" | "Escalate" | "Clear" | "Investigate" {
  const priority = getPriority(entity)
  if (entity.status === "cleared") return "Clear"
  if (priority === "CRITICAL") return "Escalate"
  if (priority === "HIGH") return "Investigate"
  return "Monitor"
}

function getGroup(source: Source): GroupKey {
  if (source === "case_investigation") return "case_investigation"
  if (source === "external" || source === "ofac") return "external"
  return "internal"
}

export default function DashboardPage() {
  const [items, setItems] = useState<WatchlistEntry[]>([])
  const [logs, setLogs] = useState<AuditLogEntry[]>([])
  const [selected, setSelected] = useState<WatchlistEntry | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [canEdit, setCanEdit] = useState(false)
  const [collapsed, setCollapsed] = useState<Record<GroupKey, boolean>>({
    case_investigation: false,
    internal: false,
    external: false,
  })

  async function loadItems() {
    setLoading(true)
    setError("")
    try {
      const [data, auditData] = await Promise.all([listWatchlist(), listAuditLogs()])
      setItems(data)
      setLogs(auditData)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    setCanEdit(canEditWatchlist())
    void loadItems()
  }, [])

  async function updateStatus(id: number, status: "under_review" | "cleared") {
    if (!canEdit) {
      setError("Only admin can update entities")
      return
    }
    try {
      await updateWatchlistStatus(id, status)
      await loadItems()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed")
    }
  }

  const totalEntities = items.length
  const activeEntities = items.filter((item) => item.status === "active").length
  const highRiskEntities = items.filter((item) => item.risk_level === "high").length
  const clearedEntities = items.filter((item) => item.status === "cleared").length

  const grouped = useMemo(() => {
    return {
      case_investigation: items.filter((i) => getGroup(i.source) === "case_investigation"),
      internal: items.filter((i) => getGroup(i.source) === "internal"),
      external: items.filter((i) => getGroup(i.source) === "external"),
    }
  }, [items])

  return (
    <main className="brand-panel p-5">
      <section className="mb-4 rounded-lg border border-[#ffd7ab] bg-[#fff4e8] p-3 text-sm">
        <h3 className="font-semibold text-[#004360]">Demo Flow</h3>
        <p className="text-[#004360]">Step 1: Add entity</p>
        <p className="text-[#004360]">Step 2: Search entity</p>
        <p className="text-[#004360]">Step 3: View result (found / not found)</p>
      </section>

      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-[#004360]">Fraud Decision-Support Dashboard</h2>
        <button onClick={loadItems} className="rounded border border-[#004360] px-3 py-1 text-sm text-[#004360]">Refresh</button>
      </div>

      {loading && <p className="text-sm text-gray-600">Loading entries...</p>}
      {error && <p className="mb-3 text-sm text-red-600">{error}</p>}

      {!loading && (
        <section className="mb-4 grid gap-3 md:grid-cols-4">
          <MetricCard title="Total Entities" value={totalEntities} />
          <MetricCard title="Active Entities" value={activeEntities} />
          <MetricCard title="High Risk Entities" value={highRiskEntities} />
          <MetricCard title="Cleared Entities" value={clearedEntities} />
        </section>
      )}

      <section className="space-y-4">
        <GroupSection
          title="Case Investigation"
          keyName="case_investigation"
          rows={grouped.case_investigation}
          collapsed={collapsed.case_investigation}
          onToggle={() => setCollapsed((v) => ({ ...v, case_investigation: !v.case_investigation }))}
          canEdit={canEdit}
          onUnderReview={(id) => updateStatus(id, "under_review")}
          onCleared={(id) => updateStatus(id, "cleared")}
          onSelect={setSelected}
        />
        <GroupSection
          title="Internal"
          keyName="internal"
          rows={grouped.internal}
          collapsed={collapsed.internal}
          onToggle={() => setCollapsed((v) => ({ ...v, internal: !v.internal }))}
          canEdit={canEdit}
          onUnderReview={(id) => updateStatus(id, "under_review")}
          onCleared={(id) => updateStatus(id, "cleared")}
          onSelect={setSelected}
        />
        <GroupSection
          title="External"
          keyName="external"
          rows={grouped.external}
          collapsed={collapsed.external}
          onToggle={() => setCollapsed((v) => ({ ...v, external: !v.external }))}
          canEdit={canEdit}
          onUnderReview={(id) => updateStatus(id, "under_review")}
          onCleared={(id) => updateStatus(id, "cleared")}
          onSelect={setSelected}
        />
      </section>

      <section className="mt-6 rounded-lg border border-[#d6e3eb] bg-white p-4">
        <h3 className="mb-3 text-base font-semibold text-[#004360]">Recent Activity</h3>
        {logs.length === 0 ? (
          <p className="text-sm text-gray-600">No activity yet.</p>
        ) : (
          <ul className="space-y-2 text-sm">
            {logs.slice(0, 10).map((log, idx) => (
              <li key={`${log.timestamp}-${idx}`} className="rounded border border-[#e4edf2] bg-[#f9fbfd] p-2">
                <span className="font-medium text-[#004360]">{log.action_type}</span>
                <span className="mx-2 text-gray-400">|</span>
                <span className="text-[#5e6e78]">Entity: {log.entity_value}</span>
                <span className="mx-2 text-gray-400">|</span>
                <span className="text-[#5e6e78]">Time: {new Date(log.timestamp).toLocaleString()}</span>
                <span className="mx-2 text-gray-400">|</span>
                <span className="text-[#5e6e78]">User: system</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {selected && (
        <section className="mt-6 rounded-lg border border-[#d6e3eb] bg-white p-4">
          <h3 className="mb-3 text-base font-semibold text-[#004360]">Entity Drilldown</h3>
          <p><strong>ID:</strong> {selected.id}</p>
          <p><strong>Type:</strong> {selected.entity_type}</p>
          <p><strong>Value:</strong> {selected.value}</p>
          <p><strong>Source:</strong> {selected.source.replace("_", " ")}</p>
          <p><strong>Status:</strong> {selected.status}</p>
          <p><strong>Risk:</strong> {selected.risk_level}</p>
          <p><strong>Priority:</strong> {getPriority(selected)}</p>
          <p><strong>Recommendation:</strong> {getRecommendation(selected)}</p>
          <p><strong>Risk Reason:</strong> {selected.reason || "No reason provided"}</p>
          <p><strong>Status History:</strong> Not available in current backend schema</p>
        </section>
      )}
    </main>
  )
}

function GroupSection({
  title,
  rows,
  collapsed,
  onToggle,
  canEdit,
  onUnderReview,
  onCleared,
  onSelect,
}: {
  title: string
  keyName: string
  rows: WatchlistEntry[]
  collapsed: boolean
  onToggle: () => void
  canEdit: boolean
  onUnderReview: (id: number) => void
  onCleared: (id: number) => void
  onSelect: (row: WatchlistEntry) => void
}) {
  return (
    <div className="rounded-lg border border-[#d6e3eb] bg-white">
      <button onClick={onToggle} className="flex w-full items-center justify-between px-4 py-3 text-left">
        <span className="font-semibold text-[#004360]">{title}</span>
        <span className="text-sm text-[#5e6e78]">{rows.length} entities {collapsed ? "[+]" : "[-]"}</span>
      </button>
      {!collapsed && rows.length > 0 && (
        <div className="overflow-x-auto border-t border-[#e4edf2]">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="bg-[#f4f8fb] text-left text-[#004360]">
                <th className="p-2">Type</th>
                <th className="p-2">Value</th>
                <th className="p-2">Risk</th>
                <th className="p-2">Status</th>
                <th className="p-2">Priority</th>
                <th className="p-2">Recommendation</th>
                <th className="p-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((item) => (
                <tr key={item.id} className="cursor-pointer border-t border-[#e4edf2]" onClick={() => onSelect(item)}>
                  <td className="p-2">{item.entity_type}</td>
                  <td className="p-2">{item.value}</td>
                  <td className="p-2">{item.risk_level}</td>
                  <td className="p-2">{item.status}</td>
                  <td className="p-2">{getPriority(item)}</td>
                  <td className="p-2">{getRecommendation(item)}</td>
                  <td className="p-2 space-x-2" onClick={(e) => e.stopPropagation()}>
                    <button onClick={() => onUnderReview(item.id)} className="rounded border px-2 py-1 text-xs disabled:opacity-50" disabled={!canEdit || item.status === "under_review"}>Under Review</button>
                    <button onClick={() => onCleared(item.id)} className="rounded border px-2 py-1 text-xs disabled:opacity-50" disabled={!canEdit || item.status === "cleared"}>Clear</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {!collapsed && rows.length === 0 && <p className="px-4 pb-3 text-sm text-gray-600">No entities in this group.</p>}
    </div>
  )
}

function MetricCard({ title, value }: { title: string; value: number }) {
  return (
    <div className="rounded-lg border border-[#d6e3eb] bg-white p-3">
      <p className="text-xs text-[#5e6e78]">{title}</p>
      <p className="text-2xl font-semibold text-[#004360]">{value}</p>
    </div>
  )
}
