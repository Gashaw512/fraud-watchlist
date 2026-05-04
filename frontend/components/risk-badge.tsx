import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import type { RiskLevel, EntityStatus } from "@/lib/types"

interface RiskBadgeProps {
  level: RiskLevel
  className?: string
}

export function RiskBadge({ level, className }: RiskBadgeProps) {
  const styles = {
    Low: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400 hover:bg-emerald-100",
    Medium: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400 hover:bg-amber-100",
    High: "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400 hover:bg-orange-100",
    Critical: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400 hover:bg-red-100",
  }

  return (
    <Badge variant="secondary" className={cn(styles[level], className)}>
      {level}
    </Badge>
  )
}

interface StatusBadgeProps {
  status: EntityStatus
  className?: string
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const styles = {
    Active: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400 hover:bg-emerald-100",
    Inactive: "bg-gray-100 text-gray-800 dark:bg-gray-800/50 dark:text-gray-400 hover:bg-gray-100",
    "Under Review": "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400 hover:bg-blue-100",
    Cleared: "bg-teal-100 text-teal-800 dark:bg-teal-900/30 dark:text-teal-400 hover:bg-teal-100",
  }

  return (
    <Badge variant="secondary" className={cn(styles[status], className)}>
      {status}
    </Badge>
  )
}

interface SourceBadgeProps {
  source: string
  className?: string
}

export function SourceBadge({ source, className }: SourceBadgeProps) {
  const styles: Record<string, string> = {
    Internal: "bg-slate-100 text-slate-800 dark:bg-slate-800/50 dark:text-slate-300",
    OFAC: "bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-400",
    "UN Sanctions": "bg-blue-50 text-blue-700 dark:bg-blue-900/20 dark:text-blue-400",
    "EU Sanctions": "bg-indigo-50 text-indigo-700 dark:bg-indigo-900/20 dark:text-indigo-400",
    PEP: "bg-purple-50 text-purple-700 dark:bg-purple-900/20 dark:text-purple-400",
    "Adverse Media": "bg-orange-50 text-orange-700 dark:bg-orange-900/20 dark:text-orange-400",
    "Law Enforcement": "bg-rose-50 text-rose-700 dark:bg-rose-900/20 dark:text-rose-400",
  }

  return (
    <Badge 
      variant="secondary" 
      className={cn(
        styles[source] || "bg-gray-100 text-gray-800",
        "hover:opacity-90",
        className
      )}
    >
      {source}
    </Badge>
  )
}
