import { useState } from 'react'
import { supabase } from '../lib/supabase'

const FEATURES = [
  {
    icon: '🗂️',
    title: 'Organize by Project',
    desc: 'Group test cases by feature, module, or release — keep everything structured and easy to find.',
  },
  {
    icon: '✅',
    title: 'Track Every Result',
    desc: 'Mark tests as Pass, Fail, Blocked or Not Run. Know exactly where your quality stands at any moment.',
  },
  {
    icon: '🚀',
    title: 'Run Per Sprint',
    desc: 'Create test runs for each release or sprint. Track execution progress separately from your master test suite.',
  },
  {
    icon: '📊',
    title: 'Visual Reports',
    desc: 'Dashboard with donut charts per project and exportable CSV reports — ready to share with your team.',
  },
  {
    icon: '🏷️',
    title: 'Tags & Filters',
    desc: 'Add tags like smoke, regression, or API. Filter and sort by priority, status, or tag in one click.',
  },
  {
    icon: '👥',
    title: 'Team Collaboration',
    desc: 'Invite teammates by email to collaborate on a project. Everyone stays in sync.',
  },
]

const STATS = [
  { value: '100%', label: 'Free to use' },
  { value: '4', label: 'Status levels' },
  { value: '6', label: 'Core features' },
  { value: '∞', label: 'Test cases' },
]

// ── Auth Modal ────────────────────────────────────────────────────────────────
function AuthModal({ defaultSignUp, onClose }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isSignUp, setIsSignUp] = useState(defaultSignUp)
  const [isForgotPassword, setIsForgotPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const switchTab = (signUp) => { setIsSignUp(signUp); setIsForgotPassword(false); setError(''); setMessage('') }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    setMessage('')
    if (isForgotPassword) {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${import.meta.env.VITE_SITE_URL || window.location.origin}/reset-password`
      })
      if (error) setError(error.message)
      else setMessage('Password reset link sent! Check your email.')
    } else if (isSignUp) {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: import.meta.env.VITE_SITE_URL
        }
      })
      if (error) setError(error.message)
      else if (data?.user?.identities?.length === 0) setError('An account with this email already exists. Please sign in instead.')
      else setMessage('Check your email to confirm your account!')
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) setError(error.message)
    }
    setLoading(false)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-60 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md relative">
        {/* Close */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 text-xl leading-none"
        >
          &times;
        </button>

        <div className="p-8">
          {/* Brand */}
          <div className="flex items-center gap-2 mb-6">
            <span className="text-2xl">🧪</span>
            <span className="font-bold text-gray-800 text-lg">QAPilot</span>
          </div>

          {isForgotPassword ? (
            <>
              <button
                onClick={() => { setIsForgotPassword(false); setError(''); setMessage('') }}
                className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-800 mb-5 transition-colors"
              >
                ← Back to Sign In
              </button>
              <h2 className="text-lg font-bold text-gray-800 mb-1">Reset your password</h2>
              <p className="text-sm text-gray-500 mb-5">Enter your email and we'll send you a reset link.</p>
            </>
          ) : (
            /* Tab toggle */
            <div className="flex bg-gray-100 rounded-xl p-1 mb-6">
              <button
                onClick={() => switchTab(false)}
                className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all ${!isSignUp ? 'bg-white text-blue-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
              >
                Sign In
              </button>
              <button
                onClick={() => switchTab(true)}
                className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all ${isSignUp ? 'bg-white text-blue-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
              >
                Sign Up
              </button>
            </div>
          )}

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4 text-sm">{error}</div>
          )}
          {message && (
            <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg mb-4 text-sm">{message}</div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Email address</label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                autoFocus
                className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-gray-50 placeholder-gray-400"
                placeholder="you@example.com"
              />
            </div>
            {!isForgotPassword && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-sm font-medium text-gray-700">Password</label>
                  {!isSignUp && (
                    <button
                      type="button"
                      onClick={() => { setIsForgotPassword(true); setError(''); setMessage('') }}
                      className="text-xs text-blue-600 hover:text-blue-800 transition-colors"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <input
                  type="password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                  minLength={6}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-gray-50 placeholder-gray-400"
                  placeholder="••••••••"
                />
                {isSignUp && <p className="text-xs text-gray-400 mt-1">Minimum 6 characters</p>}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2.5 rounded-xl font-semibold text-sm disabled:opacity-50 transition-colors shadow-sm"
            >
              {loading ? 'Please wait...' : isForgotPassword ? 'Send Reset Link' : isSignUp ? 'Create Account' : 'Sign In'}
            </button>
          </form>

          {!isForgotPassword && (
            <p className="text-center text-xs text-gray-400 mt-5">
              By continuing, you agree to use this tool responsibly.
            </p>
          )}
        </div>
      </div>
    </div>
  )
}

// ── Landing Page ──────────────────────────────────────────────────────────────
export default function Login() {
  const [authMode, setAuthMode] = useState(null) // null | 'signin' | 'signup'

  const openSignIn = () => setAuthMode('signin')
  const openSignUp = () => setAuthMode('signup')
  const closeAuth = () => setAuthMode(null)

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* ── Navbar ─────────────────────────────────────────────────────── */}
      <nav className="sticky top-0 z-40 bg-white border-b border-gray-100 shadow-sm">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-2xl">🧪</span>
            <span className="font-bold text-gray-900 text-lg">QAPilot</span>
          </div>
          <div className="flex items-center gap-3">
            <a href="#features" className="text-gray-500 hover:text-gray-800 text-sm hidden sm:block transition-colors">
              Features
            </a>
            <a href="#about" className="text-gray-500 hover:text-gray-800 text-sm hidden sm:block transition-colors">
              About
            </a>
            <button
              onClick={openSignIn}
              className="text-gray-700 hover:text-blue-600 text-sm font-medium transition-colors"
            >
              Sign In
            </button>
            <button
              onClick={openSignUp}
              className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-5 py-2 rounded-xl transition-colors shadow-sm"
            >
              Get Started
            </button>
          </div>
        </div>
      </nav>

      {/* ── Hero ───────────────────────────────────────────────────────── */}
      <section className="bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 text-white">
        <div className="max-w-5xl mx-auto px-6 py-24 text-center">
          <div className="inline-flex items-center gap-2 bg-white bg-opacity-15 border border-white border-opacity-25 rounded-full px-4 py-1.5 text-sm font-medium mb-8">
            <span className="w-2 h-2 bg-green-400 rounded-full"></span>
            Built for QA Engineers
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold leading-tight tracking-tight mb-6">
            Manage Your Test Cases<br />
            <span className="text-blue-200">With Confidence</span>
          </h1>

          <p className="text-blue-100 text-lg sm:text-xl max-w-2xl mx-auto leading-relaxed mb-10">
            Write, organize, and execute test cases — track every result, run tests per sprint,
            and generate reports your team will actually read.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button
              onClick={openSignUp}
              className="bg-white text-blue-700 font-bold px-8 py-3.5 rounded-xl hover:bg-blue-50 transition-colors shadow-lg text-base"
            >
              Start for Free
            </button>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-16 max-w-2xl mx-auto">
            {STATS.map(s => (
              <div key={s.label} className="bg-white bg-opacity-10 border border-white border-opacity-20 rounded-xl py-4 px-2">
                <p className="text-2xl font-extrabold">{s.value}</p>
                <p className="text-blue-200 text-xs mt-0.5">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Features ───────────────────────────────────────────────────── */}
      <section id="features" className="py-20 bg-gray-50">
        <div className="max-w-5xl mx-auto px-6">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900">Everything a QA team needs</h2>
            <p className="text-gray-500 mt-3 text-base max-w-xl mx-auto">
              From writing your first test case to shipping a release — all in one place.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map(f => (
              <div
                key={f.title}
                className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all"
              >
                <div className="text-4xl mb-4">{f.icon}</div>
                <h3 className="font-semibold text-gray-900 text-base mb-2">{f.title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── How It Works ───────────────────────────────────────────────── */}
      <section className="py-20 bg-white">
        <div className="max-w-4xl mx-auto px-6">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900">Get up and running in minutes</h2>
          </div>
          <div className="grid sm:grid-cols-3 gap-8 text-center">
            {[
              { step: '01', title: 'Create a project', desc: 'Add a project for each feature, module, or product area you want to test.' },
              { step: '02', title: 'Write test cases', desc: 'Add titles, steps, expected results, priority, and tags to each test case.' },
              { step: '03', title: 'Execute & report', desc: 'Run tests per sprint, mark results, and view live charts on your dashboard.' },
            ].map(item => (
              <div key={item.step} className="flex flex-col items-center">
                <div className="w-12 h-12 rounded-full bg-blue-600 text-white font-bold text-sm flex items-center justify-center mb-4 shadow">
                  {item.step}
                </div>
                <h3 className="font-semibold text-gray-900 mb-2">{item.title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── About ──────────────────────────────────────────────────────── */}
      <section id="about" className="py-20 bg-gray-50">
        <div className="max-w-4xl mx-auto px-6">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-10 flex flex-col md:flex-row gap-10 items-start">
            <div className="flex-1">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">About this tool</h2>
              <p className="text-gray-500 text-sm leading-relaxed mb-4">
                QAPilot was built to solve a real problem: QA engineers juggling test cases
                in spreadsheets, losing track of results, and spending more time managing files than testing.
              </p>
              <p className="text-gray-500 text-sm leading-relaxed mb-4">
                This tool gives you a clean, fast, and purpose-built workspace — whether you're a solo tester
                or part of a team. No bloat, no steep learning curve.
              </p>
              <p className="text-gray-500 text-sm leading-relaxed">
                Built with modern tools so it's fast, reliable, and easy to extend.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── CTA Banner ─────────────────────────────────────────────────── */}
      <section className="bg-gradient-to-r from-blue-600 to-indigo-700 py-16">
        <div className="max-w-3xl mx-auto px-6 text-center">
          <h2 className="text-3xl font-bold text-white mb-4">Ready to level up your QA process?</h2>
          <p className="text-blue-100 mb-8 text-base">
            Sign up for free and start managing your test cases today.
          </p>
          <button
            onClick={openSignUp}
            className="bg-white text-blue-700 font-bold px-10 py-3.5 rounded-xl hover:bg-blue-50 transition-colors shadow-lg text-base"
          >
            Get Started — It's Free
          </button>
        </div>
      </section>

      {/* ── Footer ─────────────────────────────────────────────────────── */}
      <footer className="bg-gray-900 text-gray-400 py-8">
        <div className="max-w-6xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xl">🧪</span>
            <span className="text-white font-semibold text-sm">QAPilot</span>
          </div>
          <p className="text-xs">Built for QA engineers. Free to use.</p>
          <div className="flex gap-4 text-xs">
            <button onClick={openSignUp} className="hover:text-white transition-colors">Sign Up</button>
          </div>
        </div>
      </footer>

      {/* ── Auth Modal ─────────────────────────────────────────────────── */}
      {authMode && (
        <AuthModal
          defaultSignUp={authMode === 'signup'}
          onClose={closeAuth}
        />
      )}
    </div>
  )
}
