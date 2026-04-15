import { useState, useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom'
import { supabase } from './lib/supabase'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Projects from './pages/Projects'
import TestCases from './pages/TestCases'
import TestRuns from './pages/TestRuns'
import TestRunDetail from './pages/TestRunDetail'
import ResetPassword from './pages/ResetPassword'
import Navbar from './components/Navbar'

function AppInner() {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      setLoading(false)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      setSession(session)
      if (event === 'PASSWORD_RECOVERY') {
        navigate('/reset-password')
      }
    })

    return () => subscription.unsubscribe()
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-slate-50">
        <div className="flex items-center gap-3 text-slate-500">
          <span className="text-2xl animate-pulse">🧪</span>
          <span className="font-medium">Loading...</span>
        </div>
      </div>
    )
  }

  return (
    <>
      {session && <Navbar session={session} />}
      <div className="min-h-screen bg-slate-50">
        <Routes>
          <Route path="/login" element={!session ? <Login /> : <Navigate to="/" />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/" element={session ? <Dashboard /> : <Login />} />
          <Route path="/projects" element={session ? <Projects /> : <Navigate to="/login" />} />
          <Route path="/projects/:projectId/test-cases" element={session ? <TestCases /> : <Navigate to="/login" />} />
          <Route path="/projects/:projectId/runs" element={session ? <TestRuns /> : <Navigate to="/login" />} />
          <Route path="/projects/:projectId/runs/:runId" element={session ? <TestRunDetail /> : <Navigate to="/login" />} />
        </Routes>
      </div>
    </>
  )
}

function App() {
  return (
    <BrowserRouter>
      <AppInner />
    </BrowserRouter>
  )
}

export default App
