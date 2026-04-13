import { useState, useEffect, useRef } from 'react'
import { useParams, Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import StatusBadge from '../components/StatusBadge'
import * as XLSX from 'xlsx'

const PRIORITIES = ['High', 'Medium', 'Low']
const STATUSES = ['Not Run', 'Pass', 'Fail', 'Blocked']

const TAG_COLORS = [
  'bg-purple-100 text-purple-700 border-purple-200',
  'bg-pink-100 text-pink-700 border-pink-200',
  'bg-indigo-100 text-indigo-700 border-indigo-200',
  'bg-teal-100 text-teal-700 border-teal-200',
  'bg-orange-100 text-orange-700 border-orange-200',
]

const PRIORITY_CONFIG = {
  High:   { bg: 'bg-red-50',   text: 'text-red-600',   border: 'border-red-200' },
  Medium: { bg: 'bg-amber-50', text: 'text-amber-600', border: 'border-amber-200' },
  Low:    { bg: 'bg-emerald-50', text: 'text-emerald-600', border: 'border-emerald-200' },
}

const PRIORITY_ORDER = { High: 1, Medium: 2, Low: 3 }

const emptyForm = {
  title: '', description: '', steps: '', expected_result: '',
  priority: 'Medium', status: 'Not Run', tags: [], notes: '', bug_url: '',
}

export default function TestCases() {
  const { projectId } = useParams()
  const [project, setProject] = useState(null)
  const [testCases, setTestCases] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [editId, setEditId] = useState(null)
  const [saving, setSaving] = useState(false)
  const [filterStatus, setFilterStatus] = useState('All')
  const [filterTag, setFilterTag] = useState('All')
  const [tagInput, setTagInput] = useState('')
  const [search, setSearch] = useState('')
  const [sortBy, setSortBy] = useState('newest')
  const [error, setError] = useState('')
  const [importing, setImporting] = useState(false)
  const [importResult, setImportResult] = useState(null)
  const [showImportModal, setShowImportModal] = useState(false)
  const fileInputRef = useRef(null)

  useEffect(() => { fetchProject(); fetchTestCases() }, [projectId])

  const fetchProject = async () => {
    const { data } = await supabase.from('projects').select('*').eq('id', projectId).single()
    setProject(data)
  }

  const fetchTestCases = async () => {
    const { data } = await supabase
      .from('test_cases')
      .select('*')
      .eq('project_id', projectId)
      .order('created_at', { ascending: false })
    setTestCases(data || [])
    setLoading(false)
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    setError('')
    const { data: { user } } = await supabase.auth.getUser()
    let result
    if (editId) {
      result = await supabase.from('test_cases').update(form).eq('id', editId)
    } else {
      result = await supabase.from('test_cases').insert({ ...form, project_id: projectId, user_id: user.id })
    }
    if (result.error) { setError(result.error.message) }
    else { setForm(emptyForm); setEditId(null); setShowModal(false); fetchTestCases() }
    setSaving(false)
  }

  const handleDuplicate = async (tc) => {
    const { data: { user } } = await supabase.auth.getUser()
    await supabase.from('test_cases').insert({
      title: `Copy of ${tc.title}`, description: tc.description, steps: tc.steps,
      expected_result: tc.expected_result, priority: tc.priority, status: 'Not Run',
      tags: tc.tags || [], notes: tc.notes || '', bug_url: '', project_id: projectId, user_id: user.id,
    })
    fetchTestCases()
  }

  const handleTagKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault()
      const tag = tagInput.trim().toLowerCase()
      if (tag && !form.tags.includes(tag)) setForm({ ...form, tags: [...form.tags, tag] })
      setTagInput('')
    }
  }

  const removeTag = (tag) => setForm({ ...form, tags: form.tags.filter(t => t !== tag) })

  const handleEdit = (tc) => {
    setForm({
      title: tc.title, description: tc.description || '', steps: tc.steps || '',
      expected_result: tc.expected_result || '', priority: tc.priority, status: tc.status,
      tags: tc.tags || [], notes: tc.notes || '', bug_url: tc.bug_url || '',
    })
    setEditId(tc.id)
    setError('')
    setShowModal(true)
  }

  const handleDelete = async (id) => {
    if (!confirm('Delete this test case?')) return
    await supabase.from('test_cases').delete().eq('id', id)
    fetchTestCases()
  }

  const handleStatusChange = async (id, status) => {
    await supabase.from('test_cases').update({ status }).eq('id', id)
    setTestCases(prev => prev.map(tc => tc.id === id ? { ...tc, status } : tc))
  }

  const openNewModal = () => {
    setForm(emptyForm); setEditId(null); setError(''); setTagInput(''); setShowModal(true)
  }

  const allTags = [...new Set(testCases.flatMap(tc => tc.tags || []))]

  const filtered = testCases
    .filter(t => filterStatus === 'All' || t.status === filterStatus)
    .filter(t => filterTag === 'All' || (t.tags || []).includes(filterTag))
    .filter(t => search === '' || t.title.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => {
      switch (sortBy) {
        case 'oldest':        return new Date(a.created_at) - new Date(b.created_at)
        case 'title_asc':     return a.title.localeCompare(b.title)
        case 'title_desc':    return b.title.localeCompare(a.title)
        case 'priority_high': return PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]
        case 'priority_low':  return PRIORITY_ORDER[b.priority] - PRIORITY_ORDER[a.priority]
        default:              return new Date(b.created_at) - new Date(a.created_at)
      }
    })

  const tagColor = (tag) => TAG_COLORS[Math.abs(tag.split('').reduce((a, c) => a + c.charCodeAt(0), 0)) % TAG_COLORS.length]

  const exportToCSV = () => {
    const headers = ['Title', 'Description', 'Steps', 'Expected Result', 'Priority', 'Status', 'Tags', 'Notes', 'Bug URL', 'Created At']
    const rows = testCases.map(tc => [
      tc.title, tc.description || '', tc.steps || '', tc.expected_result || '',
      tc.priority, tc.status, (tc.tags || []).join(', '), tc.notes || '', tc.bug_url || '',
      new Date(tc.created_at).toLocaleDateString(),
    ])
    const csvContent = [headers, ...rows]
      .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url; link.download = `${project?.name || 'test-cases'}.csv`; link.click()
    URL.revokeObjectURL(url)
  }

  const downloadTemplate = () => {
    const template = [
      ['Title', 'Description', 'Steps', 'Expected Result', 'Priority', 'Status', 'Tags'],
      ['Example: Verify login', 'Test the login flow', '1. Go to login\n2. Enter email\n3. Click Sign In', 'User is redirected to dashboard', 'High', 'Not Run', 'smoke,regression'],
    ]
    const wb = XLSX.utils.book_new()
    const ws = XLSX.utils.aoa_to_sheet(template)
    ws['!cols'] = [{ wch: 30 }, { wch: 30 }, { wch: 40 }, { wch: 30 }, { wch: 12 }, { wch: 12 }, { wch: 20 }]
    XLSX.utils.book_append_sheet(wb, ws, 'Test Cases')
    XLSX.writeFile(wb, 'test-cases-template.xlsx')
  }

  const handleImport = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    setImporting(true); setImportResult(null)
    const reader = new FileReader()
    reader.onload = async (evt) => {
      try {
        const workbook = XLSX.read(evt.target.result, { type: 'binary' })
        const sheet = workbook.Sheets[workbook.SheetNames[0]]
        const rows = XLSX.utils.sheet_to_json(sheet, { defval: '' })
        const { data: { user } } = await supabase.auth.getUser()
        let success = 0, failed = 0
        for (const row of rows) {
          const title = row['Title'] || row['title'] || ''
          if (!title.trim()) { failed++; continue }
          const priority = ['High', 'Medium', 'Low'].includes(row['Priority']) ? row['Priority'] : 'Medium'
          const status = ['Not Run', 'Pass', 'Fail', 'Blocked'].includes(row['Status']) ? row['Status'] : 'Not Run'
          const tagsRaw = row['Tags'] || row['tags'] || ''
          const tags = tagsRaw ? tagsRaw.split(',').map(t => t.trim().toLowerCase()).filter(Boolean) : []
          const { error } = await supabase.from('test_cases').insert({
            title: title.trim(), description: row['Description'] || '', steps: row['Steps'] || '',
            expected_result: row['Expected Result'] || '', priority, status, tags,
            notes: '', bug_url: '', project_id: projectId, user_id: user.id,
          })
          if (error) failed++; else success++
        }
        setImportResult({ success, failed }); fetchTestCases()
      } catch { setImportResult({ success: 0, failed: -1 }) }
      setImporting(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
    reader.readAsBinaryString(file)
  }

  return (
    <div className="max-w-6xl mx-auto px-6 py-8">
      {/* Breadcrumb */}
      <div className="flex items-center gap-1.5 text-sm mb-6">
        <Link to="/projects" className="text-slate-400 hover:text-blue-600 transition-colors">Projects</Link>
        <span className="text-slate-300">/</span>
        <span className="text-slate-700 font-medium">{project?.name || '...'}</span>
      </div>

      {/* Page Header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Test Cases</h1>
          <p className="text-slate-500 text-sm mt-1">{testCases.length} test case{testCases.length !== 1 ? 's' : ''} in this project</p>
        </div>
        <div className="flex gap-2 flex-wrap justify-end">
          <Link
            to={`/projects/${projectId}/runs`}
            className="bg-violet-600 hover:bg-violet-700 text-white px-4 py-2 rounded-xl text-sm font-semibold transition-colors shadow-sm"
          >
            🚀 Test Runs
          </Link>
          <button
            onClick={() => { setShowImportModal(true); setImportResult(null) }}
            className="bg-white border border-slate-200 hover:border-slate-300 text-slate-700 px-4 py-2 rounded-xl text-sm font-medium transition-colors shadow-sm"
          >
            Import
          </button>
          <button
            onClick={exportToCSV}
            disabled={testCases.length === 0}
            className="bg-white border border-slate-200 hover:border-slate-300 text-slate-700 px-4 py-2 rounded-xl text-sm font-medium transition-colors shadow-sm disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Export CSV
          </button>
          <button
            onClick={openNewModal}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl text-sm font-semibold transition-colors shadow-sm"
          >
            + New Test Case
          </button>
          <input ref={fileInputRef} type="file" accept=".xlsx,.xls,.csv" onChange={handleImport} className="hidden" />
        </div>
      </div>

      {/* Search + Sort */}
      <div className="flex gap-3 mb-4">
        <div className="relative flex-1">
          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm">🔍</span>
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search test cases by title..."
            className="w-full border border-slate-200 rounded-xl pl-9 pr-4 py-2.5 text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
          />
        </div>
        <select
          value={sortBy}
          onChange={e => setSortBy(e.target.value)}
          className="border border-slate-200 rounded-xl px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-700 shadow-sm"
        >
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="title_asc">Title A → Z</option>
          <option value="title_desc">Title Z → A</option>
          <option value="priority_high">Priority: High first</option>
          <option value="priority_low">Priority: Low first</option>
        </select>
      </div>

      {/* Status Filter */}
      <div className="flex gap-2 mb-3 flex-wrap">
        {['All', ...STATUSES].map(s => (
          <button
            key={s}
            onClick={() => setFilterStatus(s)}
            className={`px-3 py-1.5 rounded-xl text-sm font-medium border transition-colors ${
              filterStatus === s
                ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
            }`}
          >
            {s}
            {s !== 'All' && (
              <span className={`ml-1.5 text-xs ${filterStatus === s ? 'opacity-80' : 'text-slate-400'}`}>
                ({testCases.filter(t => t.status === s).length})
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Tag Filter */}
      {allTags.length > 0 && (
        <div className="flex gap-2 mb-5 flex-wrap items-center">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Tags:</span>
          {['All', ...allTags].map(tag => (
            <button
              key={tag}
              onClick={() => setFilterTag(tag)}
              className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
                filterTag === tag
                  ? 'bg-violet-600 text-white border-violet-600'
                  : 'bg-white text-slate-500 border-slate-200 hover:border-violet-300 hover:text-violet-600'
              }`}
            >
              {tag === 'All' ? 'All Tags' : `#${tag}`}
            </button>
          ))}
        </div>
      )}

      {/* Test Case List */}
      {loading ? (
        <div className="flex items-center justify-center py-20 text-slate-400">
          <span className="animate-pulse">Loading test cases...</span>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-16 text-center">
          <div className="w-14 h-14 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <span className="text-3xl">🧪</span>
          </div>
          <h3 className="font-semibold text-slate-700">No test cases found</h3>
          <p className="text-slate-400 text-sm mt-1">
            {testCases.length === 0 ? 'Click "+ New Test Case" to add your first one' : 'Try a different filter or search'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(tc => {
            const pri = PRIORITY_CONFIG[tc.priority]
            return (
              <div key={tc.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all p-5">
                <div className="flex items-start gap-4">
                  <div className="flex-1 min-w-0">
                    {/* Title row */}
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <h3 className="font-semibold text-slate-900">{tc.title}</h3>
                      <StatusBadge status={tc.status} />
                      <span className={`text-xs px-2.5 py-0.5 rounded-full border font-medium ${pri.text} ${pri.bg} ${pri.border}`}>
                        {tc.priority}
                      </span>
                    </div>

                    {tc.description && <p className="text-slate-500 text-sm">{tc.description}</p>}

                    {tc.steps && (
                      <div className="mt-2.5">
                        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Steps</p>
                        <p className="text-sm text-slate-600 whitespace-pre-line bg-slate-50 rounded-xl px-3 py-2 border border-slate-100">{tc.steps}</p>
                      </div>
                    )}

                    {tc.expected_result && (
                      <div className="mt-2.5">
                        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Expected Result</p>
                        <p className="text-sm text-slate-600">{tc.expected_result}</p>
                      </div>
                    )}

                    {tc.notes && (
                      <div className="mt-2.5 bg-amber-50 border border-amber-100 rounded-xl px-3 py-2">
                        <p className="text-xs font-semibold text-amber-600 uppercase tracking-wider mb-0.5">Notes</p>
                        <p className="text-sm text-amber-800">{tc.notes}</p>
                      </div>
                    )}

                    {tc.bug_url && (
                      <a
                        href={tc.bug_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 mt-2 text-xs text-red-500 hover:text-red-700 font-medium underline underline-offset-2"
                      >
                        🐛 Bug Report Link
                      </a>
                    )}

                    {tc.tags && tc.tags.length > 0 && (
                      <div className="flex gap-1.5 flex-wrap mt-2.5">
                        {tc.tags.map(tag => (
                          <span key={tag} className={`text-xs px-2.5 py-0.5 rounded-full font-medium border ${tagColor(tag)}`}>
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Right column */}
                  <div className="flex flex-col gap-2.5 items-end shrink-0">
                    <select
                      value={tc.status}
                      onChange={e => handleStatusChange(tc.id, e.target.value)}
                      className="text-sm border border-slate-200 rounded-xl px-3 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-sm"
                    >
                      {STATUSES.map(s => <option key={s}>{s}</option>)}
                    </select>
                    <div className="flex gap-2">
                      <button onClick={() => handleEdit(tc)} className="text-xs text-blue-500 hover:text-blue-700 font-medium transition-colors px-2 py-1 rounded-lg hover:bg-blue-50">
                        Edit
                      </button>
                      <button onClick={() => handleDuplicate(tc)} className="text-xs text-slate-400 hover:text-slate-600 font-medium transition-colors px-2 py-1 rounded-lg hover:bg-slate-100">
                        Copy
                      </button>
                      <button onClick={() => handleDelete(tc.id)} className="text-xs text-red-400 hover:text-red-600 font-medium transition-colors px-2 py-1 rounded-lg hover:bg-red-50">
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* ── Import Modal ──────────────────────────────────────────────── */}
      {showImportModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
            <div className="px-6 py-5 border-b border-slate-100">
              <h2 className="text-lg font-bold text-slate-900">Import Test Cases</h2>
              <p className="text-slate-500 text-sm mt-0.5">Upload an Excel or CSV file to bulk import</p>
            </div>
            <div className="px-6 py-5 space-y-4">
              <div className="bg-slate-50 rounded-xl p-4 text-xs text-slate-600 space-y-1 border border-slate-100">
                <p className="font-semibold text-slate-700 mb-2">Required columns:</p>
                {[['Title','required'],['Description',''],['Steps',''],['Expected Result',''],['Priority','High / Medium / Low'],['Status','Not Run / Pass / Fail / Blocked'],['Tags','comma separated']].map(([col, hint]) => (
                  <p key={col}><span className="font-semibold text-slate-800">{col}</span>{hint ? ` — ${hint}` : ''}</p>
                ))}
              </div>

              {importResult && (
                <div className={`p-3 rounded-xl text-sm border ${importResult.failed === -1 ? 'bg-red-50 border-red-200 text-red-700' : 'bg-emerald-50 border-emerald-200 text-emerald-700'}`}>
                  {importResult.failed === -1
                    ? 'Failed to read file. Make sure it is a valid Excel or CSV file.'
                    : `Imported ${importResult.success} test case${importResult.success !== 1 ? 's' : ''} successfully.${importResult.failed > 0 ? ` ${importResult.failed} row(s) skipped.` : ''}`}
                </div>
              )}

              <div className="flex flex-col gap-2.5">
                <button onClick={downloadTemplate} className="w-full border border-slate-200 text-slate-700 py-2.5 rounded-xl hover:bg-slate-50 text-sm font-medium transition-colors">
                  Download Template (.xlsx)
                </button>
                <button onClick={() => fileInputRef.current?.click()} disabled={importing} className="w-full bg-orange-500 hover:bg-orange-600 text-white py-2.5 rounded-xl text-sm font-semibold transition-colors disabled:opacity-50">
                  {importing ? 'Importing...' : 'Choose File & Import'}
                </button>
                <button onClick={() => setShowImportModal(false)} className="w-full text-slate-400 hover:text-slate-600 py-2 text-sm rounded-xl hover:bg-slate-100 transition-colors">
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Test Case Modal ───────────────────────────────────────────── */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[92vh] flex flex-col">
            <div className="px-6 py-5 border-b border-slate-100 shrink-0">
              <h2 className="text-lg font-bold text-slate-900">{editId ? 'Edit Test Case' : 'New Test Case'}</h2>
            </div>

            <div className="px-6 py-5 overflow-y-auto flex-1">
              {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl mb-4 text-sm">{error}</div>}

              <form onSubmit={handleSave} className="space-y-4" id="tc-form">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Title *</label>
                  <input
                    value={form.title}
                    onChange={e => setForm({ ...form, title: e.target.value })}
                    required
                    autoFocus
                    className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                    placeholder="e.g. Verify login with valid credentials"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Description</label>
                  <textarea
                    value={form.description}
                    onChange={e => setForm({ ...form, description: e.target.value })}
                    rows={2}
                    className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors resize-none"
                    placeholder="Brief description..."
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Steps to Reproduce</label>
                  <textarea
                    value={form.steps}
                    onChange={e => setForm({ ...form, steps: e.target.value })}
                    rows={4}
                    className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors resize-none"
                    placeholder={"1. Go to login page\n2. Enter valid email\n3. Click Sign In"}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Expected Result</label>
                  <textarea
                    value={form.expected_result}
                    onChange={e => setForm({ ...form, expected_result: e.target.value })}
                    rows={2}
                    className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors resize-none"
                    placeholder="User is redirected to the dashboard..."
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Notes</label>
                  <textarea
                    value={form.notes}
                    onChange={e => setForm({ ...form, notes: e.target.value })}
                    rows={2}
                    className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors resize-none"
                    placeholder="e.g. Only fails on Chrome v120..."
                  />
                </div>

                {/* Tags */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Tags</label>
                  <div className="border border-slate-200 rounded-xl px-3 py-2 bg-slate-50 focus-within:bg-white focus-within:ring-2 focus-within:ring-blue-500 transition-colors">
                    <div className="flex flex-wrap gap-1 mb-1">
                      {form.tags.map(tag => (
                        <span key={tag} className={`text-xs px-2.5 py-0.5 rounded-full font-medium border flex items-center gap-1 ${tagColor(tag)}`}>
                          #{tag}
                          <button type="button" onClick={() => removeTag(tag)} className="hover:opacity-60 font-bold leading-none">×</button>
                        </span>
                      ))}
                    </div>
                    <input
                      value={tagInput}
                      onChange={e => setTagInput(e.target.value)}
                      onKeyDown={handleTagKeyDown}
                      className="w-full outline-none text-sm text-slate-700 bg-transparent"
                      placeholder="Type a tag and press Enter (e.g. smoke, regression)"
                    />
                  </div>
                  <p className="text-xs text-slate-400 mt-1">Press Enter or comma to add a tag</p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Priority</label>
                    <select
                      value={form.priority}
                      onChange={e => setForm({ ...form, priority: e.target.value })}
                      className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      {PRIORITIES.map(p => <option key={p}>{p}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Status</label>
                    <select
                      value={form.status}
                      onChange={e => setForm({ ...form, status: e.target.value })}
                      className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      {STATUSES.map(s => <option key={s}>{s}</option>)}
                    </select>
                  </div>
                </div>

                {(form.status === 'Fail' || form.status === 'Blocked') && (
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Bug Report URL</label>
                    <input
                      value={form.bug_url}
                      onChange={e => setForm({ ...form, bug_url: e.target.value })}
                      type="url"
                      className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                      placeholder="https://github.com/org/repo/issues/123"
                    />
                    <p className="text-xs text-slate-400 mt-1">Paste a Jira, GitHub or any bug tracker link</p>
                  </div>
                )}
              </form>
            </div>

            <div className="px-6 py-4 border-t border-slate-100 flex gap-3 justify-end shrink-0">
              <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 text-slate-500 hover:text-slate-800 text-sm font-medium rounded-xl hover:bg-slate-100 transition-colors">
                Cancel
              </button>
              <button type="submit" form="tc-form" disabled={saving} className="bg-blue-600 text-white px-5 py-2 rounded-xl hover:bg-blue-700 text-sm font-semibold disabled:opacity-50 transition-colors">
                {saving ? 'Saving...' : editId ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
