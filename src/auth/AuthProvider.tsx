import type { Session } from '@supabase/supabase-js'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { supabase } from '../lib/supabase'
import { AuthContext, type AuthState } from './context'

function signInErrorMessage(code: string | undefined): string {
  if (code === 'invalid_credentials') return 'Email atau kata sandi salah.'
  if (code === 'email_not_confirmed') {
    return 'Email akun ini belum dikonfirmasi. Konfirmasi dulu di dasbor Supabase.'
  }
  if (code === 'over_request_rate_limit') {
    return 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.'
  }
  return 'Tidak bisa masuk. Periksa koneksi internet lalu coba lagi.'
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (active) setSession(data.session)
      })
      .catch(() => {
        // Sesi tidak bisa dibaca: perlakukan sebagai belum masuk.
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    const { data } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next)
    })

    return () => {
      active = false
      data.subscription.unsubscribe()
    }
  }, [])

  const value = useMemo<AuthState>(
    () => ({
      session,
      loading,
      async signIn(email, password) {
        try {
          const { error } = await supabase.auth.signInWithPassword({ email, password })
          return error ? signInErrorMessage(error.code) : null
        } catch {
          return signInErrorMessage(undefined)
        }
      },
      async signOut() {
        await supabase.auth.signOut()
      },
    }),
    [session, loading],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
