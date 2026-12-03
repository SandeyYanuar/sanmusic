import { Navigate, Outlet } from 'react-router'
import { useAuth } from './context'

export function RequireAuth() {
  const { session, loading } = useAuth()

  if (loading) {
    return (
      <p role="status" className="p-8 text-redup">
        Memeriksa sesi…
      </p>
    )
  }

  return session ? <Outlet /> : <Navigate to="/masuk" replace />
}
