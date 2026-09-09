'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { TextField } from '@/components/ui/Field'
import { Button } from '@/components/ui/Button'
import { createSupabaseBrowserClient } from '@/lib/supabase/client'

type Phase = 'verifying' | 'ready' | 'invalid' | 'done'

export function ResetPasswordForm() {
  const searchParams = useSearchParams()
  const tokenHash = searchParams.get('token_hash')

  const [supabase] = useState(() => createSupabaseBrowserClient())
  const [phase, setPhase] = useState<Phase>('verifying')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!tokenHash) {
      setPhase('invalid')
      return
    }
    supabase.auth
      .verifyOtp({ type: 'recovery', token_hash: tokenHash })
      .then(({ error: verifyError }) => {
        setPhase(verifyError ? 'invalid' : 'ready')
      })
  }, [supabase, tokenHash])

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    if (password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }
    if (password !== confirm) {
      setError('Passwords do not match.')
      return
    }
    setSaving(true)
    const { error: updateError } = await supabase.auth.updateUser({ password })
    setSaving(false)
    if (updateError) {
      setError(updateError.message)
      return
    }
    setPhase('done')
    setTimeout(() => window.location.assign('/dashboard'), 1600)
  }

  if (phase === 'verifying') {
    return (
      <div className="rounded-2xl border border-hairline bg-surface p-9 text-center text-ink-soft">
        Checking your reset link…
      </div>
    )
  }

  if (phase === 'invalid') {
    return (
      <div className="rounded-2xl border border-hairline bg-surface p-9 text-center">
        <p className="text-ink">This reset link is invalid or has expired.</p>
        <p className="mt-2 text-sm text-ink-soft">
          Reset links last one hour. Request a new one from the sign-in page.
        </p>
        <Button href="/login" withArrow className="mt-6">
          Back to sign in
        </Button>
      </div>
    )
  }

  if (phase === 'done') {
    return (
      <div className="rounded-2xl border border-gold/30 bg-gold/[0.06] p-9 text-center">
        <p className="font-display text-2xl text-ink">Password updated.</p>
        <p className="mt-2 text-sm text-ink-soft">Taking you to your dashboard…</p>
      </div>
    )
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-hairline bg-surface p-7 sm:p-9"
    >
      <div className="space-y-5">
        <TextField
          label="New password"
          name="password"
          type="password"
          required
          placeholder="••••••••"
          value={password}
          onChange={setPassword}
          autoComplete="new-password"
        />
        <TextField
          label="Confirm new password"
          name="confirm"
          type="password"
          required
          placeholder="••••••••"
          value={confirm}
          onChange={setConfirm}
          autoComplete="new-password"
        />
      </div>

      <div className="mt-7">
        <Button type="submit" magnetic={false} withArrow disabled={saving} className="w-full">
          {saving ? 'Saving…' : 'Set new password'}
        </Button>
      </div>

      {error && (
        <p
          role="alert"
          className="mt-4 rounded-lg border border-red-500/30 bg-red-500/[0.07] px-3.5 py-2.5 text-xs leading-relaxed text-red-200"
        >
          {error}
        </p>
      )}
    </form>
  )
}
