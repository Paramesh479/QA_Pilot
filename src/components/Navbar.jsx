import { Link, useLocation, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'

export default function Navbar({ session }) {
  const navigate = useNavigate()
  const location = useLocation()

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    navigate('/login')
  }

  const isActive = (path) =>
    path === '/' ? location.pathname === '/' : location.pathname.startsWith(path)

  const initials = session.user.email?.substring(0, 2).toUpperCase()

  return (
    <nav className="sticky top-0 z-30 bg-white border-b border-slate-200 shadow-sm">
      <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
        {/* Left: logo + links */}
        <div className="flex items-center gap-6">
          <Link to="/" className="flex items-center gap-2 shrink-0">
            <span className="text-xl">🧪</span>
            <span className="font-bold text-slate-900 text-base tracking-tight">QAPilot</span>
          </Link>

          <div className="flex items-center gap-1">
            <Link
              to="/"
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                isActive('/')
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'
              }`}
            >
              Dashboard
            </Link>
            <Link
              to="/projects"
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                isActive('/projects')
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'
              }`}
            >
              Projects
            </Link>
          </div>
        </div>

        {/* Right: user + sign out */}
        <div className="flex items-center gap-3">
          <span className="text-slate-400 text-sm hidden sm:block truncate max-w-[200px]">
            {session.user.email}
          </span>
          <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center text-xs font-bold shrink-0">
            {initials}
          </div>
          <button
            onClick={handleSignOut}
            className="text-sm text-slate-500 hover:text-red-500 transition-colors px-3 py-1.5 rounded-lg hover:bg-red-50 font-medium"
          >
            Sign Out
          </button>
        </div>
      </div>
    </nav>
  )
}
