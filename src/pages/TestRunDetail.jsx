import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import StatusBadge from '../components/StatusBadge'

const STATUSES = ['Not Run', 'Pass', 'Fail', 'Blocked']

const PRIORITY_CONFIG = {
  High:   { bg: 'bg-red-50',     text: 'text-red-600',     border: 'border-red-200' },
  Medium: { bg: 'bg-amber-50',   text: 'text-amber-600',   border: 'border-amber-200' },
  Low:    { bg: 'bg-emerald-50', text: 'text-emerald-600', border: 'border-emerald-200' },
}

export default function TestRunDetail() {
  const { projectId, runId } = useParams()
  const [project, setProject] = useState(null)
  const [run, setRun] = useState(null)
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(true)
  const [filterStatus, setFilterStatus] = useState('All')

  useEffect(() => { fetchAll() }, [runId])

  const fetchAll = async () => {
    const [{ data: project }, { data: run }, { data: results }] = await Promise.all([
      supabase.from('projects').select('*').eq('id', projectId).single(),
      supabase.from('test_runs').select('*').eq('id', runId).single(),
      supabase
        .from('test_run_results')
        .select('*, test_cases(title, description, steps, expected_result, priority, tags)')
        .eq('test_run_id', runId)
        .order('test_case_id'),
    ])
    setProject(project)
    setRun(run)
    setResults(results || [])
    setLoading(false)
  }

  const handleStatusChange = async (resultId, status) => {
    await supabase.from('test_run_results').update({ status }).eq('id', resultId)
    setResults(prev => prev.map(r => r.id === resultId ? { ...r, status } : r))
  }

  const handleNotesChange = async (resultId, notes) => {
    await supabase.from('test_run_results').update({ notes }).eq('id', resultId)
    setResults(prev => prev.map(r => r.id === resultId ? { ...r, notes } : r))
  }

  const total    = results.length
  const pass     = results.filter(r => r.status === 'Pass').length
  const fail     = results.filter(r => r.status === 'Fail').length
  const blocked  = results.filter(r => r.status === 'Blocked').length
  const notRun   = results.filter(r => r.status === 'Not Run').length
  const passPercent     = total > 0 ? Math.round((pass    / total) * 100) : 0
  const failPercent     = total > 0 ? Math.round((fail    / total) * 100) : 0
  const blockedPercent  = total > 0 ? Math.round((blocked / total) * 100) : 0
  const notRunPercent   = total > 0 ? 100 - passPercent - failPercent - blockedPercent : 100

  const filtered = filterStatus === 'All' ? results : results.filter(r => r.status === filterStatus)

  return (
    <div className="max-w-6xl mx-auto px-6 py-8">
      {/* Breadcrumb */}
      <div className="flex items-center gap-1.5 text-sm mb-6 flex-wrap">
        <Link to="/projects" className="text-slate-400 hover:text-blue-600 transition-colors">Projects</Link>
        <span className="text-slate-300">/</span>
        <Link to={`/projects/${projectId}/test-cases`} className="text-slate-400 hover:text-blue-600 transition-colors">
          {project?.name || '...'}
        </Link>
        <span className="text-slate-300">/</span>
        <Link to={`/projects/${projectId}/runs`} className="text-slate-400 hover:text-blue-600 transition-colors">
          Test Runs
        </Link>
        <span className="text-slate-300">/</span>
        <span className="text-slate-700 font-medium">{run?.name || '...'}</span>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20 text-slate-400">
          <span className="animate-pulse">Loading...</span>
        </div>
      ) : (
        <>
          {/* Run Summary Card */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 mb-6">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h1 className="text-2xl font-bold text-slate-900">{run?.name}</h1>
                {run?.description && <p className="text-slate-500 text-sm mt-1">{run.description}</p>}
                <p className="text-xs text-slate-400 mt-1">
                  {new Date(run?.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
                </p>
              </div>
              <div className="text-right">
                <p className="text-3xl font-bold text-emerald-600">{passPercent}%</p>
                <p className="text-xs text-slate-400 mt-0.5">passed</p>
              </div>
            </div>

            {/* Progress bar */}
            <div className="w-full h-3 rounded-full bg-slate-100 flex overflow-hidden mb-3">
              <div className="bg-emerald-500 h-full transition-all" style={{ width: `${passPercent}%` }} />
              <div className="bg-red-500 h-full transition-all" style={{ width: `${failPercent}%` }} />
              <div className="bg-amber-400 h-full transition-all" style={{ width: `${blockedPercent}%` }} />
              <div className="bg-slate-200 h-full transition-all" style={{ width: `${notRunPercent}%` }} />
            </div>

            {/* Stats row */}
            <div className="grid grid-cols-4 gap-3">
              {[
                { label: 'Pass',     count: pass,    dot: 'bg-emerald-500', text: 'text-emerald-700' },
                { label: 'Fail',     count: fail,    dot: 'bg-red-500',     text: 'text-red-700' },
                { label: 'Blocked',  count: blocked, dot: 'bg-amber-500',   text: 'text-amber-700' },
                { label: 'Not Run',  count: notRun,  dot: 'bg-slate-400',   text: 'text-slate-600' },
              ].map(item => (
                <div key={item.label} className="bg-slate-50 rounded-xl px-3 py-2.5 text-center border border-slate-100">
                  <p className={`text-xl font-bold ${item.text}`}>{item.count}</p>
                  <div className="flex items-center justify-center gap-1 mt-0.5">
                    <span className={`w-1.5 h-1.5 rounded-full ${item.dot}`} />
                    <p className="text-xs text-slate-500">{item.label}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Filter by status */}
          <div className="flex gap-2 mb-5 flex-wrap">
            {['All', ...STATUSES].map(s => (
              <button
                key={s}
                onClick={() => setFilterStatus(s)}
                className={`px-3 py-1.5 rounded-xl text-sm font-medium border transition-colors ${
                  filterStatus === s
                    ? 'bg-violet-600 text-white border-violet-600 shadow-sm'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                }`}
              >
                {s}
                {s !== 'All' && (
                  <span className={`ml-1.5 text-xs ${filterStatus === s ? 'opacity-80' : 'text-slate-400'}`}>
                    ({results.filter(r => r.status === s).length})
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Results */}
          {filtered.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-14 text-center">
              <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-3">
                <span className="text-2xl">🧪</span>
              </div>
              <h3 className="font-semibold text-slate-700">No test cases in this run</h3>
              <p className="text-slate-400 text-sm mt-1">Add test cases to the project first, then create a new run</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filtered.map((result, index) => {
                const pri = PRIORITY_CONFIG[result.test_cases?.priority]
                return (
                  <div key={result.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all p-5">
                    <div className="flex items-start gap-4">
                      <div className="flex-1 min-w-0">
                        {/* Title row */}
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <span className="text-xs text-slate-400 font-mono bg-slate-100 px-1.5 py-0.5 rounded">
                            #{index + 1}
                          </span>
                          <h3 className="font-semibold text-slate-900">{result.test_cases?.title}</h3>
                          <StatusBadge status={result.status} />
                          {result.test_cases?.priority && pri && (
                            <span className={`text-xs px-2.5 py-0.5 rounded-full border font-medium ${pri.text} ${pri.bg} ${pri.border}`}>
                              {result.test_cases.priority}
                            </span>
                          )}
                        </div>

                        {result.test_cases?.description && (
                          <p className="text-slate-500 text-sm mb-2">{result.test_cases.description}</p>
                        )}

                        {result.test_cases?.steps && (
                          <div className="mb-2.5">
                            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Steps</p>
                            <p className="text-sm text-slate-600 whitespace-pre-line bg-slate-50 rounded-xl px-3 py-2 border border-slate-100">
                              {result.test_cases.steps}
                            </p>
                          </div>
                        )}

                        {result.test_cases?.expected_result && (
                          <div className="mb-2.5">
                            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Expected Result</p>
                            <p className="text-sm text-slate-600">{result.test_cases.expected_result}</p>
                          </div>
                        )}

                        {/* Run Notes */}
                        <div className="mt-3">
                          <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5 block">
                            Run Notes
                          </label>
                          <input
                            defaultValue={result.notes || ''}
                            onBlur={e => handleNotesChange(result.id, e.target.value)}
                            className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-600 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent transition-colors"
                            placeholder="e.g. Failed on Chrome only, works fine on Firefox..."
                          />
                        </div>
                      </div>

                      {/* Status Dropdown */}
                      <div className="shrink-0 pt-1">
                        <select
                          value={result.status}
                          onChange={e => handleStatusChange(result.id, e.target.value)}
                          className="text-sm border border-slate-200 rounded-xl px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-violet-500 shadow-sm"
                        >
                          {STATUSES.map(s => <option key={s}>{s}</option>)}
                        </select>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </>
      )}
    </div>
  )
}
