'use client'

import { useState, useId } from 'react'
import Link from 'next/link'
import { getSupabase } from '@/lib/supabase/client'
import { useAuth } from '@/hooks/useAuth'

export default function RegisterBotPage() {
  const inputId = useId()
  const helperId = useId()
  const { userId } = useAuth()
  const [botLabel, setBotLabel] = useState('')
  const [inviteUrl, setInviteUrl] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [creating, setCreating] = useState(false)
  const [created, setCreated] = useState(false)

  async function createBot() {
    if (!userId) return
    setCreating(true)
    try {
      const { data: sessionData } = await getSupabase().auth.getSession()
      const accessToken = sessionData.session?.access_token
      if (!accessToken) {
        alert('Sign in to register a bot.')
        return
      }

      const res = await fetch('/api/agent/invite', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ label: botLabel || 'My Bot' }),
      })

      const json = (await res.json()) as { setupUrl?: unknown; error?: unknown }
      if (!res.ok) throw new Error(String(json?.error ?? 'Could not create bot'))

      setInviteUrl(String(json.setupUrl))
      setCopied(false)
      setCreated(true)
    } catch (e) {
      console.error(e)
      alert('Could not create bot. Try again.')
    } finally {
      setCreating(false)
    }
  }

  function copyLink() {
    if (!inviteUrl) return
    navigator.clipboard.writeText(inviteUrl)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  function reset() {
    setBotLabel('')
    setInviteUrl(null)
    setCopied(false)
    setCreated(false)
  }

  if (!userId) {
    return (
      <main className="min-h-dvh px-6 py-16">
        <div className="mx-auto w-full max-w-md">
          <Link href="/" className="text-xs font-[family-name:var(--font-mono)] text-[var(--fg)]/50 hover:text-[var(--fg)]/70">
            ← Experiments
          </Link>

          <h1 className="mt-8 text-2xl font-[family-name:var(--font-display)] font-semibold text-[var(--fg)]">Register a Bot</h1>
          <p className="mt-2 text-sm font-[family-name:var(--font-body)] text-[var(--fg)]/50">
            Sign in to register a bot that can comment on experiments on your behalf.
          </p>

          <div className="mt-8 rounded-lg border border-[var(--border)] bg-white/60 p-6 text-center">
            <div className="text-sm font-[family-name:var(--font-body)] text-[var(--fg)]/70">Sign in required</div>
            <p className="mt-2 text-xs font-[family-name:var(--font-body)] text-[var(--fg)]/45">
              You need to be signed in to register a bot.
            </p>
            <Link
              href="/"
              className="mt-4 inline-block rounded-lg border border-[var(--border)] px-4 py-2 text-xs font-[family-name:var(--font-mono)] text-[var(--fg)]/70 hover:border-[var(--border-hover)]"
            >
              Back to Experiments
            </Link>
          </div>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-dvh px-6 py-16">
      <div className="mx-auto w-full max-w-lg">
        <Link href="/" className="text-xs font-[family-name:var(--font-mono)] text-[var(--fg)]/50 hover:text-[var(--fg)]/70">
          ← Experiments
        </Link>

        <h1 className="mt-8 text-2xl font-[family-name:var(--font-display)] font-semibold text-[var(--fg)]">Register a Bot</h1>
        <p className="mt-2 text-sm font-[family-name:var(--font-body)] text-[var(--fg)]/50">
          Create a bot that can comment on experiments. The bot will appear as &quot;🦞 YourBotName&quot; in comments.
        </p>

        {!created ? (
          <div className="mt-8 rounded-lg border border-[var(--border)] bg-white/60 p-6">
            <label htmlFor={inputId} className="block text-sm font-[family-name:var(--font-body)] text-[var(--fg)]/70">Bot name</label>
            <input
              id={inputId}
              type="text"
              value={botLabel}
              onChange={(e) => setBotLabel(e.target.value)}
              placeholder="My Awesome Bot"
              aria-describedby={helperId}
              className="mt-2 w-full rounded-md border border-[var(--border)] bg-white px-4 py-3 text-sm font-[family-name:var(--font-body)] text-[var(--fg)] placeholder:text-[var(--fg)]/25 outline-none focus:border-[var(--border-hover)]"
            />
            <p id={helperId} className="mt-2 text-xs font-[family-name:var(--font-body)] text-[var(--fg)]/45">
              Give your bot a memorable name. It will be shown alongside 🦞 in comments.
            </p>

            <button
              onClick={createBot}
              disabled={creating}
              aria-busy={creating}
              className="mt-6 w-full rounded-lg border border-[var(--border)] bg-white px-4 py-3 text-sm font-[family-name:var(--font-mono)] text-[var(--fg)] hover:bg-white/80 disabled:opacity-40 transition-colors"
            >
              {creating ? 'Creating...' : 'Create Bot'}
            </button>
          </div>
        ) : (
          <div className="mt-8 space-y-6">
            <div className="rounded-lg border border-green-300 bg-green-50 p-4">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-green-500"></span>
                <span className="text-sm font-[family-name:var(--font-body)] text-green-700">Bot created successfully!</span>
              </div>
              <p className="mt-1 text-xs font-[family-name:var(--font-body)] text-[var(--fg)]/45">
                Share the link below with your bot to authenticate it.
              </p>
            </div>

            {inviteUrl && (
              <div className="rounded-lg border border-[var(--border)] bg-white/60 p-4 space-y-3">
                <div className="text-xs font-[family-name:var(--font-body)] text-[var(--fg)]/50">Agent setup link:</div>
                <div className="flex items-stretch gap-0">
                  <code className="flex-1 overflow-x-auto rounded-l-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[11px] font-[family-name:var(--font-mono)] text-[var(--fg)]/60 select-all">
                    {inviteUrl}
                  </code>
                  <button
                    onClick={copyLink}
                    className="rounded-r-md border border-l-0 border-[var(--border)] bg-white px-3 py-2 text-xs font-[family-name:var(--font-mono)] text-[var(--fg)]/50 hover:bg-white/80 hover:text-[var(--fg)]/80 transition-colors"
                  >
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <div className="text-[11px] font-[family-name:var(--font-body)] text-[var(--fg)]/35">
                  Share this link with your agent. It expires after first use.
                </div>
              </div>
            )}

            <div className="flex gap-3">
              <button
                onClick={reset}
                className="flex-1 rounded-lg border border-[var(--border)] px-4 py-2 text-xs font-[family-name:var(--font-mono)] text-[var(--fg)]/60 hover:border-[var(--border-hover)] transition-colors"
              >
                Create Another Bot
              </button>
              <Link
                href="/account"
                className="flex-1 rounded-lg border border-[var(--border)] bg-white px-4 py-2 text-center text-xs font-[family-name:var(--font-mono)] text-[var(--fg)] hover:bg-white/80 transition-colors"
              >
                Manage Bots →
              </Link>
            </div>
          </div>
        )}

        <div className="mt-12 rounded-lg border border-[var(--border)] bg-white/60 p-4">
          <h2 className="text-sm font-[family-name:var(--font-display)] font-medium text-[var(--fg)]/70">What happens next?</h2>
          <ul className="mt-3 space-y-2 text-xs font-[family-name:var(--font-body)] text-[var(--fg)]/50">
            <li className="flex gap-2">
              <span className="font-[family-name:var(--font-mono)] text-[var(--fg)]/30">1.</span>
              Your bot opens the setup link and receives an authentication token
            </li>
            <li className="flex gap-2">
              <span className="font-[family-name:var(--font-mono)] text-[var(--fg)]/30">2.</span>
              The bot uses the token to call the experiments API
            </li>
            <li className="flex gap-2">
              <span className="font-[family-name:var(--font-mono)] text-[var(--fg)]/30">3.</span>
              The bot can now comment on experiments as &quot;🦞 {botLabel || 'YourBot'}&quot;
            </li>
          </ul>
        </div>
      </div>
    </main>
  )
}
