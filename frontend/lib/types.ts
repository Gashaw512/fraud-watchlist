export type EntityType = "account" | "phone"
export type RiskLevel = "high" | "medium" | "low"
export type Status = "active" | "under_review" | "cleared"
export type Source = "internal" | "ofac" | "case_investigation" | "external"
export type UserRole = "admin" | "analyst"

export interface WatchlistEntry {
  id: number
  entity_type: EntityType
  value: string
  reason: string | null
  source: Source
  risk_level: RiskLevel
  status: Status
  created_at: string
}

export interface CreateWatchlistEntry {
  entity_type: EntityType
  value: string
  reason?: string
  case_id?: string
  source: Source
  risk_level: RiskLevel
  status?: Status
}

export interface LoginResponse {
  access_token: string
  token_type: "bearer"
  role: UserRole
}

export interface AuditLogEntry {
  action_type: "CREATE" | "UPDATE" | "SEARCH"
  entity_value: string
  timestamp: string
}
