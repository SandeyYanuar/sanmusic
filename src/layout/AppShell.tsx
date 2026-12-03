import { NavLink, Outlet } from 'react-router'
import { useAuth } from '../auth/context'
import { PlayerBar } from '../player/PlayerBar'

function navClass({ isActive }: { isActive: boolean }) {
  return [
    'block rounded-xl px-4 py-2.5 font-medium',
    isActive
      ? 'bg-white/12 text-teks shadow-[inset_3px_0_0_var(--color-hijau),0_0_22px_rgb(43_255_136/0.22)]'
      : 'text-redup hover:bg-white/8 hover:text-teks',
  ].join(' ')
}

export function AppShell() {
  const { session, signOut } = useAuth()

  return (
    <div className="mx-auto flex min-h-dvh max-w-7xl flex-col gap-3 p-3 md:gap-4 md:p-4">
      <header className="kaca flex items-center justify-between gap-4 rounded-2xl px-5 py-3">
        <span className="teks-neon text-2xl leading-none font-extrabold tracking-tighter">
          sanmusic
        </span>
        <div className="flex min-w-0 items-center gap-3 text-sm">
          <span className="truncate text-redup">{session?.user.email}</span>
          <button
            type="button"
            onClick={() => void signOut()}
            className="shrink-0 rounded-full border border-white/20 px-4 py-1.5 font-medium hover:border-limau hover:shadow-[0_0_18px_rgb(182_255_60/0.45)]"
          >
            Keluar
          </button>
        </div>
      </header>

      <div className="flex flex-1 flex-col gap-3 md:flex-row md:gap-4">
        <nav
          aria-label="Menu utama"
          className="kaca flex gap-1 rounded-2xl p-2 md:w-56 md:shrink-0 md:flex-col md:self-start md:p-3"
        >
          <NavLink to="/" end className={navClass}>
            Koleksi
          </NavLink>
          <NavLink to="/unggah" className={navClass}>
            Unggah
          </NavLink>
        </nav>

        <main className="min-w-0 flex-1 px-1 py-2 md:px-2">
          <Outlet />
        </main>
      </div>

      <PlayerBar />
    </div>
  )
}
