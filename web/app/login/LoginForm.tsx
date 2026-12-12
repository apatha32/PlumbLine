'use client'

import { useActionState } from 'react'
import { sendLink, type LoginState } from './actions'

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(sendLink, { status: 'idle' })
  if (state.status === 'sent')
    return (
      <p role="status" className="rounded-lg border border-border bg-surface px-4 py-3 text-sm">
        If that email belongs to a member, a sign-in link is on its way. It works once and expires in an hour.
      </p>
    )
  return (
    <form action={action} className="space-y-3">
      <label className="block">
        <span className="text-sm font-medium">Email</span>
        <input
          name="email"
          type="email"
          required
          autoComplete="email"
          defaultValue={state.email}
          className="mt-1 h-10 w-full rounded-md border border-border bg-surface px-3"
          aria-describedby={state.status === 'error' ? 'login-error' : undefined}
        />
      </label>
      {state.status === 'error' && (
        <p id="login-error" role="alert" className="text-sm text-accent-fg">
          {state.message}
        </p>
      )}
      <button type="submit" disabled={pending} className="h-10 w-full rounded-md bg-accent font-medium text-ink disabled:opacity-60">
        {pending ? 'Sending…' : 'Email me a sign-in link'}
      </button>
    </form>
  )
}
