import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { Menu, Tag, X } from 'lucide-react'
import { useAuthStore } from '../store/authStore'

export default function Navbar() {
  const { logout, isAuthenticated } = useAuthStore()
  const navigate = useNavigate()
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)

  const handleLogout = () => {
    setMenuOpen(false)
    logout()
    navigate('/login')
  }

  const isTransparentHero = location.pathname === '/'

  return (
    <nav
      className={`sticky top-0 z-40 border-b transition-colors ${
        isTransparentHero ? 'bg-cream/80 backdrop-blur-md border-transparent' : 'bg-cream border-line'
      }`}
    >
      <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 group" onClick={() => setMenuOpen(false)}>
          <span className="w-8 h-8 rounded-xl bg-brand-500 flex items-center justify-center text-white group-hover:bg-brand-600 transition-colors">
            <Tag size={17} strokeWidth={2.5} />
          </span>
          <span className="text-lg font-extrabold tracking-tight text-ink">Dealio</span>
        </Link>

        {/* Desktop nav */}
        <div className="hidden sm:flex gap-2 items-center">
          {isAuthenticated() ? (
            <>
              <Link
                to="/dashboard"
                className="text-ink-soft hover:text-ink text-sm font-medium px-3 py-2 transition-colors"
              >
                Dashboard
              </Link>
              <Link
                to="/settings"
                className="text-ink-soft hover:text-ink text-sm font-medium px-3 py-2 transition-colors"
              >
                Settings
              </Link>
              <button
                onClick={handleLogout}
                className="text-sm font-medium px-4 py-2 rounded-full text-ink-soft hover:bg-cream-dark transition-colors"
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="text-ink-soft hover:text-ink text-sm font-medium px-4 py-2 transition-colors"
              >
                Log in
              </Link>
              <Link
                to="/register"
                className="text-sm font-semibold px-5 py-2.5 rounded-full bg-ink text-cream hover:bg-brand-600 transition-colors"
              >
                Get started
              </Link>
            </>
          )}
        </div>

        {/* Mobile toggle */}
        <button
          onClick={() => setMenuOpen((v) => !v)}
          className="sm:hidden w-9 h-9 flex items-center justify-center rounded-lg text-ink-soft hover:bg-cream-dark transition-colors"
          aria-label="Toggle menu"
        >
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="sm:hidden border-t border-line bg-cream px-6 py-4 flex flex-col gap-1">
          {isAuthenticated() ? (
            <>
              <Link
                to="/dashboard"
                onClick={() => setMenuOpen(false)}
                className="text-ink-soft hover:text-ink text-sm font-medium px-2 py-2.5 transition-colors"
              >
                Dashboard
              </Link>
              <Link
                to="/settings"
                onClick={() => setMenuOpen(false)}
                className="text-ink-soft hover:text-ink text-sm font-medium px-2 py-2.5 transition-colors"
              >
                Settings
              </Link>
              <button
                onClick={handleLogout}
                className="text-left text-sm font-medium px-2 py-2.5 text-ink-soft hover:text-ink transition-colors"
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                onClick={() => setMenuOpen(false)}
                className="text-ink-soft hover:text-ink text-sm font-medium px-2 py-2.5 transition-colors"
              >
                Log in
              </Link>
              <Link
                to="/register"
                onClick={() => setMenuOpen(false)}
                className="text-center text-sm font-semibold px-5 py-3 rounded-full bg-ink text-cream mt-2"
              >
                Get started
              </Link>
            </>
          )}
        </div>
      )}
    </nav>
  )
}
