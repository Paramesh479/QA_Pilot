import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts'

const CHART_COLORS = {
  Pass:     '#10b981',
  Fail:     '#ef4444',
  Blocked:  '#f59e0b',
  'Not Run':'#a78bfa',
}

const SUMMARY_ROWS = [
  { label: 'Pass',    key: 'pass',    dot: 'bg-emerald-500' },
  { label: 'Fail',    key: 'fail',    dot: 'bg-red-500' },
  { label: 'Blocked', key: 'blocked', dot: 'bg-amber-500' },
  { label: 'Not Run', key: 'notRun',  dot: 'bg-violet-400' },
]

const STAT_CARDS = [
  { label: 'Projects',        key: 'projects', icon: '📁', iconBg: 'bg-blue-100',    iconText: 'text-blue-600' },
  { label: 'Total Test Cases',key: 'total',    icon: '🧪', iconBg: 'bg-slate-100',   iconText: 'text-slate-600' },
  { label: 'Passed',          key: 'pass',     icon: '✅', iconBg: 'bg-emerald-100', iconText: 'text-emerald-600' },
  { label: 'Failed',          key: 'fail',     icon: '❌', iconBg: 'bg-red-100',     iconText: 'text-red-600' },
  { label: 'Blocked',         key: 'blocked',  icon: '⚠️', iconBg: 'bg-amber-100',   iconText: 'text-amber-600' },
  { label: 'Not Run',         key: 'notRun',   icon: '⬜', iconBg: 'bg-violet-100',  iconText: 'text-violet-600' },
]

function buildStats(testCases) {
  return {
    total:   testCases.length,
    pass:    testCases.filter(t => t.status === 'Pass').length,
    fail:    testCases.filter(t => t.status === 'Fail').length,
    blocked: testCases.filter(t => t.status === 'Blocked').length,
    notRun:  testCases.filter(t => t.status === 'Not Run').length,
  }
}

function buildChartData(stats) {
  return [
    { name: 'Pass',    value: stats.pass },
    { name: 'Fail',    value: stats.fail },
    { name: 'Blocked', value: stats.blocked },
    { name: 'Not Run', value: stats.notRun },
  ].filter(d => d.value > 0)
}

function ProjectChart({ project }) {
  const chartData = buildChartData(project.stats)
  const passPercent = project.stats.total > 0
    ? Math.round((project.stats.pass / project.stats.total) * 100)
    : 0

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-1">
        <div>
          <h3 className="font-bold text-slate-900">{project.name}</h3>
          <p className="text-xs text-slate-400 mt-0.5">{project.stats.total} test case{project.stats.total !== 1 ? 's' : ''}</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 border border-emerald-100 px-2 py-0.5 rounded-full">
            {passPercent}% passed
          </span>
          <Link
            to={`/projects/${project.id}/test-cases`}
            className="text-xs text-blue-600 hover:text-blue-800 font-medium transition-colors"
          >
            View →
          </Link>
        </div>
      </div>

      {project.stats.total === 0 ? (
        <div className="text-center py-10 text-slate-300">
          <p className="text-3xl mb-1">🧪</p>
          <p className="text-xs font-medium">No test cases yet</p>
        </div>
      ) : (
        <div className="flex flex-col sm:flex-row items-center gap-2 mt-2">
          <ResponsiveContainer width="100%" height={180}>
            <PieChart>
              <Pie
                data={chartData}
                cx="50%"
                cy="50%"
                innerRadius={45}
                outerRadius={72}
                paddingAngle={3}
                dataKey="value"
              >
                {chartData.map(entry => (
                  <Cell key={entry.name} fill={CHART_COLORS[entry.name]} />
                ))}
              </Pie>
              <Tooltip formatter={(value, name) => [`${value} test cases`, name]} />
              <Legend iconSize={8} iconType="circle" />
            </PieChart>
          </ResponsiveContainer>

          <div className="w-full sm:w-40 shrink-0 space-y-2">
            {SUMMARY_ROWS.map(row => (
              <div key={row.label} className="flex items-center justify-between py-1.5 px-3 bg-slate-50 rounded-xl">
                <div className="flex items-center gap-2">
                  <span className={`w-2 h-2 rounded-full ${row.dot}`} />
                  <span className="text-xs text-slate-600 font-medium">{row.label}</span>
                </div>
                <div className="flex items-center gap-1">
                  <span className="text-xs font-bold text-slate-800">{project.stats[row.key]}</span>
                  <span className="text-xs text-slate-400">
                    ({Math.round((project.stats[row.key] / project.stats.total) * 100)}%)
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export default function Dashboard() {
  const [overallStats, setOverallStats] = useState({ projects: 0, total: 0, pass: 0, fail: 0, blocked: 0, notRun: 0 })
  const [projectStats, setProjectStats] = useState([])
  const [loading, setLoading] = useState(true)
  const [showReportModal, setShowReportModal] = useState(false)
  const [reportCopied, setReportCopied] = useState(false)

  useEffect(() => { fetchStats() }, [])

  const fetchStats = async () => {
    const { data: projects } = await supabase.from('projects').select('id, name').order('created_at', { ascending: false })
    const { data: testCases } = await supabase.from('test_cases').select('status, project_id')

    if (projects && testCases) {
      const overall = buildStats(testCases)
      setOverallStats({ projects: projects.length, ...overall })
      const perProject = projects.map(p => {
        const cases = testCases.filter(t => t.project_id === p.id)
        return { ...p, stats: buildStats(cases) }
      })
      setProjectStats(perProject)
    }
    setLoading(false)
  }

  const generateReport = () => {
    const date = new Date().toLocaleDateString()
    const passPercent = overallStats.total > 0 ? Math.round((overallStats.pass / overallStats.total) * 100) : 0
    let text = `QA Test Report — ${date}\n\n`
    text += `OVERALL SUMMARY\n${'='.repeat(36)}\n`
    text += `Total Projects:    ${overallStats.projects}\n`
    text += `Total Test Cases:  ${overallStats.total}\n`
    text += `Passed:            ${overallStats.pass} (${passPercent}%)\n`
    text += `Failed:            ${overallStats.fail}\n`
    text += `Blocked:           ${overallStats.blocked}\n`
    text += `Not Run:           ${overallStats.notRun}\n\n`
    text += `PROJECT BREAKDOWN\n${'='.repeat(36)}\n`
    projectStats.forEach(p => {
      const t = p.stats.total
      const pct = t > 0 ? Math.round((p.stats.pass / t) * 100) : 0
      text += `\n${p.name} (${t} test case${t !== 1 ? 's' : ''} — ${pct}% passed)\n`
      text += `  Pass: ${p.stats.pass}  Fail: ${p.stats.fail}  Blocked: ${p.stats.blocked}  Not Run: ${p.stats.notRun}\n`
    })
    return text
  }

  const copyReport = async () => {
    await navigator.clipboard.writeText(generateReport())
    setReportCopied(true)
    setTimeout(() => setReportCopied(false), 2000)
  }

  const downloadReport = () => {
    const text = generateReport()
    const blob = new Blob([text], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `QA-Report-${new Date().toLocaleDateString('en-GB').replace(/\//g, '-')}.txt`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const shareReport = async () => {
    if (navigator.share) {
      await navigator.share({
        title: `QA Test Report - ${new Date().toLocaleDateString()}`,
        text: generateReport(),
      })
    }
  }

  return (
    <div className="max-w-6xl mx-auto px-6 py-8">
      {/* Page Header */}
      <div className="flex items-start justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
          <p className="text-slate-500 text-sm mt-1">Overview of all your test cases and projects</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => setShowReportModal(true)}
            disabled={overallStats.total === 0}
            className="flex items-center gap-2 bg-white border border-slate-200 text-slate-700 px-4 py-2 rounded-xl hover:border-slate-300 hover:bg-slate-50 text-sm font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed shadow-sm"
          >
            📄 Export Report
          </button>
          <Link
            to="/projects"
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl text-sm font-semibold transition-colors shadow-sm"
          >
            View Projects
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20 text-slate-400">
          <span className="animate-pulse">Loading stats...</span>
        </div>
      ) : (
        <>
          {/* Stat Cards */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-10">
            {STAT_CARDS.map(card => (
              <div key={card.label} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-3xl font-bold text-slate-900">{overallStats[card.key]}</p>
                    <p className="text-slate-500 text-sm mt-1">{card.label}</p>
                  </div>
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg ${card.iconBg}`}>
                    {card.icon}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Per-project charts */}
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Test Execution — Per Project</h2>
              <p className="text-slate-500 text-sm mt-0.5">Status breakdown for each project</p>
            </div>
          </div>

          {projectStats.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-14 text-center">
              <div className="w-14 h-14 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <span className="text-3xl">📊</span>
              </div>
              <h3 className="font-semibold text-slate-700">No projects yet</h3>
              <p className="text-slate-400 text-sm mt-1">Create a project to see its report here</p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {projectStats.map(project => (
                <ProjectChart key={project.id} project={project} />
              ))}
            </div>
          )}
        </>
      )}

      {/* Export Report Modal */}
      {showReportModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg flex flex-col max-h-[90vh]">
            {/* Header */}
            <div className="px-6 py-5 border-b border-slate-100 flex items-start justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Export Report</h2>
                <p className="text-slate-500 text-sm mt-0.5">Summary of all test cases across projects</p>
              </div>
              <button
                onClick={() => setShowReportModal(false)}
                className="text-slate-400 hover:text-slate-600 text-xl leading-none"
              >×</button>
            </div>

            {/* Report preview */}
            <pre className="flex-1 bg-slate-50 mx-6 my-4 rounded-xl p-4 text-xs text-slate-700 overflow-auto whitespace-pre font-mono border border-slate-200">
              {generateReport()}
            </pre>

            {/* Action buttons */}
            <div className="px-6 pb-5 space-y-2">
              {/* Download — works on every device, no email client needed */}
              <button
                onClick={downloadReport}
                className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white py-2.5 rounded-xl text-sm font-semibold transition-colors"
              >
                ⬇ Download as .txt
              </button>

              <div className="flex gap-2">
                {/* Copy to clipboard */}
                <button
                  onClick={copyReport}
                  className="flex-1 border border-slate-200 text-slate-700 py-2.5 rounded-xl hover:bg-slate-50 text-sm font-medium transition-colors"
                >
                  {reportCopied ? '✓ Copied!' : 'Copy to Clipboard'}
                </button>

                {/* Web Share API — works on mobile / modern browsers */}
                {typeof navigator !== 'undefined' && navigator.share && (
                  <button
                    onClick={shareReport}
                    className="flex-1 border border-slate-200 text-slate-700 py-2.5 rounded-xl hover:bg-slate-50 text-sm font-medium transition-colors"
                  >
                    Share
                  </button>
                )}
              </div>

              <p className="text-xs text-slate-400 text-center pt-1">
                Download the file, then attach it to any email, Slack, or Teams message.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
