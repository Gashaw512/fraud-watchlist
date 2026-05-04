import type { AuditLogEntry, CreateWatchlistEntry, LoginResponse, Status, WatchlistEntry } from "./types"

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000"
const TOKEN_KEY = "fw_access_token"
const ROLE_KEY = "fw_user_role"
const REQUEST_TIMEOUT_MS = 10000

type ApiResponse<T> = { success: boolean; message: string; data: T }

function getToken(): string | null {
  if (typeof window === "undefined") return null
  return localStorage.getItem(TOKEN_KEY)
}

export function saveSession(token: string, role: string) {
  if (typeof window === "undefined") return
  localStorage.setItem(TOKEN_KEY, token)
  localStorage.setItem(ROLE_KEY, role)
}

export function clearSession() {
  if (typeof window === "undefined") return
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(ROLE_KEY)
}

export function isAuthenticated(): boolean {
  return !!getToken()
}

export function getCurrentRole(): string | null {
  if (typeof window === "undefined") return null
  return localStorage.getItem(ROLE_KEY)
}

export function canEditWatchlist(): boolean {
  return getCurrentRole() === "admin"
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const token = getToken()
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)

  let response: Response
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options?.headers || {}),
      },
      cache: "no-store",
      signal: controller.signal,
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new Error("Request timed out. Check backend/API connectivity.")
    }
    throw new Error("Unable to reach backend API")
  } finally {
    clearTimeout(timeoutId)
  }

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ message: "Request failed" }))
    const message = errorData.message || errorData.detail || "Request failed"
    if (response.status === 401) {
      clearSession()
    }
    throw new Error(message)
  }

  const body = (await response.json()) as ApiResponse<T>
  if (!body.success) {
    throw new Error(body.message || "Request failed")
  }
  return body.data
}

export function login(username: string, password: string): Promise<LoginResponse> {
  return request<LoginResponse>("/login", {
    method: "POST",
    body: JSON.stringify({ username, password }),
  })
}

export function listWatchlist(): Promise<WatchlistEntry[]> {
  return request<WatchlistEntry[]>("/watchlist")
}

export function addWatchlistEntry(payload: CreateWatchlistEntry): Promise<WatchlistEntry> {
  return request<WatchlistEntry>("/watchlist", {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export function checkWatchlistValue(value: string): Promise<{ exists: boolean; entry: WatchlistEntry | null }> {
  return request<{ exists: boolean; entry: WatchlistEntry | null }>(`/watchlist/${encodeURIComponent(value)}`)
}

export function updateWatchlistStatus(entryId: number, status: Status): Promise<WatchlistEntry> {
  return request<WatchlistEntry>(`/watchlist/${entryId}`, {
    method: "PUT",
    body: JSON.stringify({ status }),
  })
}

export function listAuditLogs(): Promise<AuditLogEntry[]> {
  return request<AuditLogEntry[]>("/audit-logs")
}
