import Link from 'next/link'
import { LoginForm } from './LoginForm'

export const metadata = { title: 'Sign in' }

export default function LoginPage() {
  return (
    <div className="mx-auto max-w-sm py-10">
      <h1 className="text-2xl font-semibold tracking-tight">Sign in</h1>
      <p className="mt-2 text-sm leading-relaxed text-fg-mute">
        For project members. Signing in adds synthetic data and the private model-health figures. Everyone else can use
        the{' '}
        <Link href="/" className="underline decoration-border-strong underline-offset-4 hover:decoration-accent">
          public demo
        </Link>{' '}
        without an account.
      </p>
      <div className="mt-6">
        <LoginForm />
      </div>
    </div>
  )
}
