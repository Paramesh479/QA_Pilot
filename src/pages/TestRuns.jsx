import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'

export default function TestRuns() {
  const { projectId } = useParams()
  const [project, setProject] = useState(null)
  const [runs, setRuns] = useState([])
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [showModal, setShowModal] = useState(false)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [error, setError] = useState('')

  useEffect(() => { fetchProject(); fetchRuns() }, [projectId])

  const fetchProject = async () => {
    const { data } = await supabase.from('projects').select('*').eq('id', projectId).single()
    setProject(data)
  }

  const fetchRuns = async () => {
    const { data } = await supabase
      .from('test_runs')
      .select('*, test_run_results(status)')
      .eq('project_id', projectId)
      .order('created_at', { ascending: false })
    setRuns(data || [])
    setLoading(false)
  }

  const handleCreate = async (e) => {
    e.preventDefault()
    setCreating(true)
    setError('')
    const { data: { user } } = await supabase.auth.getUser()

    const { data: run, error: runError } = await supabase
      .from('test_runs')
      .insert({ name, description, project_id: projectId, user_id: user.id })
      .select()
      .single()

    if (runError) { setError(runError.message); setCreating(false); return }

    const { data: testCases } = await supabase.from('test_cases').select('id').eq('project_id', projectId)

    if (testCases && testCases.length > 0) {
      await supabase.from('test_run_results').insert(
        testCases.map(tc => ({ test_run_id: run.id, test_case_id: tc.id, status: 'Not Run', notes: '', user_id: user.id }))
      )
    }

    setName(''); setDescription(''); setShowModal(false); setCreating(false); fetchRuns()
  }

  const handleDelete = async (id) => {
    if (!confirm('Delete this test run and all its results?')) return
    await supabase.from('test_runs').delete().eq('id', id)
    fetchRuns()
  }

  const getRunStats = (run) => {
    const results = run.test_run_results || []
    const total = results.length
    const pass = results.filter(r => r.status === 'Pass').length
    const fail = results.filter(r => r.status === 'Fail').length
    const blocked = results.filter(r => r.status === 'Blocked').length
    const notRun = results.filter(r => r.status === 'Not Run').length
    const passPercent = total > 0 ? Math.round((pass / total) * 100) : 0
    return { total, pass, fail, blocked, notRun, passPercent }
  }

  const getStatusColor = (s) => {
    if (s.passPercent === 100 && s.total > 0) return 'bg-emerald-50 border-emerald-200 text-emerald-700'
    if (s.fail > 0) return 'bg-red-50 border-red-200 text-red-700'
    if (s.notRun === s.total) return 'bg-slate-50 border-slate-200 text-slate-500'
    return 'bg-blue-50 border-blue-200 text-blue-700'
  }

  const getStatusLabel = (s) => {
    if (s.passPercent === 100 && s.total > 0) return 'Completed'
    if (s.notRun === s.total) return 'Not Started'
    if (s.fail > 0) return 'Has Failures'
    return 'In Progress'
  }

  return (
    <div className="max-w-6xl mx-auto px-6 py-8">
      {/* Breadcrumb */}
      <div className="flex items-center gap-1.5 text-sm mb-6">
        <Link to="/projects" className="text-slate-400 hover:text-blue-600 transition-colors">Projects</Link>
        <span className="text-slate-300">/</span>
        <Link to={`/projects/${projectId}/test-cases`} className="text-slate-400 hover:text-blue-600 transition-colors">
          {project?.name || '...'}
        </Link>
        <span className="text-slate-300">/</span>
        <span className="text-slate-700 font-medium">Test Runs</span>
      </div>

      {/* Page Header */}
      <div className="flex items-start justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Test Runs</h1>
          <p className="text-slate-500 text-sm mt-1">Track results per release or sprint</p>
        </div>
        <button
          onClick={() => { setShowModal(true); setError('') }}
          className="bg-violet-600 hover:bg-violet-700 text-white px-4 py-2 rounded-xl text-sm font-semibold transition-colors shadow-sm"
        >
          + New Test Run
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20 text-slate-400">
          <span className="animate-pulse">Loading runs...</span>
        </div>
      ) : runs.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-16 text-center">
          <div className="w-14 h-14 bg-violet-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <span className="text-3xl">🚀</span>
          </div>
          <h3 className="font-semibold text-slate-700">No test runs yet</h3>
          <p className="text-slate-400 text-sm mt-1 mb-5">Create a run to start tracking results for a release or sprint</p>
          <button
            onClick={() => setShowModal(true)}
            className="bg-violet-600 text-white px-5 py-2 rounded-xl text-sm font-semibold hover:bg-violet-700 transition-colors"
          >
            + New Test Run
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {runs.map(run => {
            const s = getRunStats(run)
            const passPercent = s.total > 0 ? Math.round((s.pass / s.total) * 100) : 0
            const failPercent = s.total > 0 ? Math.round((s.fail / s.total) * 100) : 0
            const blockedPercent = s.total > 0 ? Math.round((s.blocked / s.total) * 100) : 0
            const notRunPercent = s.total > 0 ? 100 - passPercent - failPercent - blockedPercent : 100
            const statusColor = getStatusColor(s)
            const statusLabel = getStatusLabel(s)

            return (
              <div key={run.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all p-6">
                <div className="flex items-start gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 flex-wrap mb-1">
                      <h3 className="font-bold text-slate-900 text-base">{run.name}</h3>
                      <span className={`text-xs px-2.5 py-1 rounded-full font-medium border ${statusColor}`}>
                        {statusLabel}
                      </span>
                    </div>
                    {run.description && <p className="text-slate-500 text-sm mb-1">{run.description}</p>}
                    <p className="text-xs text-slate-400">{new Date(run.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}</p>

                    {/* Progress */}
                    <div className="mt-4">
                      <div className="flex justify-between mb-2">
                        <span className="text-xs text-slate-500">{s.total} test cases</span>
                        <span className="text-xs font-semibold text-emerald-600">{s.passPercent}% passed</span>
                      </div>
                      <div className="w-full h-2.5 rounded-full bg-slate-100 flex overflow-hidden">
                        <div className="bg-emerald-500 h-full transition-all" style={{ width: `${passPercent}%` }} />
                        <div className="bg-red-500 h-full transition-all" style={{ width: `${failPercent}%` }} />
                        <div className="bg-amber-400 h-full transition-all" style={{ width: `${blockedPercent}%` }} />
                        <div className="bg-slate-200 h-full transition-all" style={{ width: `${notRunPercent}%` }} />
                      </div>
                      <div className="flex gap-4 mt-2">
                        <span className="text-xs text-emerald-600 font-medium">{s.pass} Pass</span>
                        <span className="text-xs text-red-500 font-medium">{s.fail} Fail</span>
                        <span className="text-xs text-amber-500 font-medium">{s.blocked} Blocked</span>
                        <span className="text-xs text-slate-400">{s.notRun} Not Run</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 items-end shrink-0">
                    <Link
                      to={`/projects/${projectId}/runs/${run.id}`}
                      className="bg-violet-600 hover:bg-violet-700 text-white px-4 py-2 rounded-xl text-sm font-semibold transition-colors shadow-sm"
                    >
                      Open Run
                    </Link>
                    <button
                      onClick={() => handleDelete(run.id)}
                      className="text-slate-400 hover:text-red-500 text-xs font-medium transition-colors px-2 py-1 rounded-lg hover:bg-red-50"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
            <div className="px-6 py-5 border-b border-slate-100">
              <h2 className="text-lg font-bold text-slate-900">New Test Run</h2>
              <p className="text-slate-500 text-sm mt-0.5">All current test cases in this project will be included</p>
            </div>
            <div className="px-6 py-5">
              {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl mb-4 text-sm">{error}</div>}
              <form onSubmit={handleCreate} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Run Name *</label>
                  <input
                    value={name}
                    onChange={e => setName(e.target.value)}
                    required
                    autoFocus
                    className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent transition-colors"
                    placeholder="e.g. Sprint 5 Release, v2.1 Regression"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Description</label>
                  <textarea
                    value={description}
                    onChange={e => setDescription(e.target.value)}
                    rows={2}
                    className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent transition-colors resize-none"
                    placeholder="Optional description..."
                  />
                </div>
                <div className="flex gap-3 justify-end pt-1">
                  <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 text-slate-500 hover:text-slate-800 text-sm font-medium rounded-xl hover:bg-slate-100 transition-colors">
                    Cancel
                  </button>
                  <button type="submit" disabled={creating} className="bg-violet-600 text-white px-5 py-2 rounded-xl hover:bg-violet-700 text-sm font-semibold disabled:opacity-50 transition-colors">
                    {creating ? 'Creating...' : 'Create Run'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
