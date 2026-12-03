import { useState, type FormEvent } from 'react'
import { Navigate } from 'react-router'
import { useAuth } from '../auth/context'

const fieldClass = 'medan mt-1.5 w-full px-4 py-2.5 text-lg'

export function LoginPage() {
  const { session, loading, signIn } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (!loading && session) return <Navigate to="/" replace />

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setSubmitting(true)
    const message = await signIn(email.trim(), password)
    setSubmitting(false)
    if (message) setError(message)
  }

  return (
    <main className="flex min-h-dvh items-center justify-center p-4">
      <div className="kaca w-full max-w-md overflow-hidden rounded-3xl">
        <div aria-hidden="true" className="garis-neon h-1" />

        <div className="px-7 pt-8 pb-9 sm:px-9">
          <h1 className="teks-neon pb-1 text-6xl leading-none font-extrabold tracking-tighter">
            sanmusic
          </h1>
          <p className="mt-2 text-redup">Koleksi mp3 pribadimu.</p>

          <form onSubmit={handleSubmit} className="mt-9 space-y-6">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-redup">
                Email
              </label>
              <input
                id="email"
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={fieldClass}
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-redup">
                Kata sandi
              </label>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={fieldClass}
              />
            </div>

            {error && (
              <p role="alert" className="text-sm font-medium text-galat">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="tombol-neon w-full rounded-full px-4 py-3 text-lg disabled:cursor-wait disabled:opacity-60"
            >
              {submitting ? 'Sedang masuk…' : 'Masuk'}
            </button>
          </form>
        </div>
      </div>
    </main>
  )
}
