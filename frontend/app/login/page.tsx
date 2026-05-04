"use client"

import { useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { login, saveSession } from "@/lib/api"

export default function LoginPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError("")
    setLoading(true)

    try {
      const result = await login(username, password)
      saveSession(result.access_token, result.role)
      const next = searchParams.get("next") || "/"
      router.replace(next)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed")
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="mx-auto mt-16 max-w-md rounded border bg-white p-6">
      <h2 className="mb-2 text-xl font-semibold">Login</h2>
      <p className="mb-4 text-sm text-gray-600">Sign in to access watchlist features.</p>

      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label className="mb-1 block text-sm">Username</label>
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="w-full rounded border p-2"
            placeholder="admin or analyst"
            required
          />
        </div>

        <div>
          <label className="mb-1 block text-sm">Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded border p-2"
            placeholder="Enter password"
            required
          />
        </div>

        <button disabled={loading} className="rounded bg-blue-600 px-4 py-2 text-white disabled:bg-blue-300">
          {loading ? "Signing in..." : "Login"}
        </button>
      </form>

      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      <div className="mt-4 rounded bg-gray-50 p-3 text-xs text-gray-700">
        <p>Demo users:</p>
        <p>`admin` / `admin123`</p>
        <p>`analyst` / `analyst123`</p>
      </div>
    </main>
  )
}
