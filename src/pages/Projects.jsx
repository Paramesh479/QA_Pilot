import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'

export default function Projects() {
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)

  // Create
  const [showModal, setShowModal] = useState(false)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  // Edit
  const [showEditModal, setShowEditModal] = useState(false)
  const [editProject, setEditProject] = useState(null)
  const [editName, setEditName] = useState('')
  const [editDescription, setEditDescription] = useState('')
  const [editSaving, setEditSaving] = useState(false)
  const [editError, setEditError] = useState('')

  // Share
  const [showShareModal, setShowShareModal] = useState(false)
  const [shareProject, setShareProject] = useState(null)
  const [members, setMembers] = useState([])
  const [membersLoading, setMembersLoading] = useState(false)
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviting, setInviting] = useState(false)
  const [shareError, setShareError] = useState('')
  const [shareSuccess, setShareSuccess] = useState('')
  const [needsSetup, setNeedsSetup] = useState(false)

  useEffect(() => { fetchProjects() }, [])

  const fetchProjects = async () => {
    const { data } = await supabase
      .from('projects')
      .select('*, test_cases(status)')
      .order('created_at', { ascending: false })
    setProjects(data || [])
    setLoading(false)
  }

  // ── Create ───────────────────────────────────────────────────────────────
  const handleCreate = async (e) => {
    e.preventDefault()
    setSaving(true)
    setError('')
    const { data: { user } } = await supabase.auth.getUser()
    const { error } = await supabase.from('projects').insert({ name, description, user_id: user.id })
    if (error) { setError(error.message) }
    else { setName(''); setDescription(''); setShowModal(false); fetchProjects() }
    setSaving(false)
  }

  // ── Edit ─────────────────────────────────────────────────────────────────
  const openEditModal = (project) => {
    setEditProject(project)
    setEditName(project.name)
    setEditDescription(project.description || '')
    setEditError('')
    setShowEditModal(true)
  }

  const handleUpdate = async (e) => {
    e.preventDefault()
    setEditSaving(true)
    setEditError('')
    const { error } = await supabase.from('projects').update({ name: editName, description: editDescription }).eq('id', editProject.id)
    if (error) { setEditError(error.message) }
    else { setShowEditModal(false); setEditProject(null); fetchProjects() }
    setEditSaving(false)
  }

  // ── Delete ────────────────────────────────────────────────────────────────
  const handleDelete = async (id) => {
    if (!confirm('Delete this project and all its test cases?')) return
    await supabase.from('projects').delete().eq('id', id)
    fetchProjects()
  }

  // ── Share ─────────────────────────────────────────────────────────────────
  const openShareModal = async (project) => {
    setShareProject(project)
    setInviteEmail('')
    setShareError('')
    setShareSuccess('')
    setNeedsSetup(false)
    setShowShareModal(true)
    fetchMembers(project.id)
  }

  const fetchMembers = async (projectId) => {
    setMembersLoading(true)
    const { data, error } = await supabase
      .from('project_members')
      .select('*')
      .eq('project_id', projectId)
      .order('created_at', { ascending: false })
    if (error) { if (error.code === '42P01') setNeedsSetup(true); setMembers([]) }
    else setMembers(data || [])
    setMembersLoading(false)
  }

  const handleInvite = async (e) => {
    e.preventDefault()
    const email = inviteEmail.trim().toLowerCase()
    if (!email) return
    setInviting(true)
    setShareError('')
    setShareSuccess('')
    const { data: { user } } = await supabase.auth.getUser()

    // Save to project_members table first
    const { error: insertError } = await supabase
      .from('project_members')
      .insert({ project_id: shareProject.id, invited_email: email, invited_by: user.id })

    if (insertError) {
      if (insertError.code === '23505') setShareError('This email is already a member.')
      else if (insertError.code === '42P01') { setShareError(''); setNeedsSetup(true) }
      else setShareError(insertError.message)
      setInviting(false)
      return
    }

    // Call the Edge Function to send the actual invite email
    const { data: { session } } = await supabase.auth.getSession()
    const res = await supabase.functions.invoke('invite-member', {
      body: { email, project_id: shareProject.id, project_name: shareProject.name },
      headers: { Authorization: `Bearer ${session.access_token}` }
    })

    // Email is best-effort — member is already added to DB above
    if (!res.error && res.data?.already_registered) {
      setShareSuccess(`${email} already has an account and has been added as a member.`)
    } else if (!res.error) {
      setShareSuccess(`${email} has been added as a member. An invite email was sent.`)
    } else {
      setShareSuccess(`${email} has been added as a member.`)
    }

    setInviteEmail('')
    fetchMembers(shareProject.id)
    setInviting(false)
  }

  const handleRemoveMember = async (memberId, email) => {
    if (!confirm(`Remove ${email} from this project?`)) return
    await supabase.from('project_members').delete().eq('id', memberId)
    fetchMembers(shareProject.id)
  }

  const getStats = (project) => {
    const total = project.test_cases.length
    const pass = project.test_cases.filter(t => t.status === 'Pass').length
    const fail = project.test_cases.filter(t => t.status === 'Fail').length
    const blocked = project.test_cases.filter(t => t.status === 'Blocked').length
    const notRun = total - pass - fail - blocked
    const passPercent = total > 0 ? Math.round((pass / total) * 100) : 0
    const failPercent = total > 0 ? Math.round((fail / total) * 100) : 0
    const blockedPercent = total > 0 ? Math.round((blocked / total) * 100) : 0
    const notRunPercent = total > 0 ? 100 - passPercent - failPercent - blockedPercent : 100
    return { total, pass, fail, blocked, notRun, passPercent, failPercent, blockedPercent, notRunPercent }
  }

  return (
    <div className="max-w-6xl mx-auto px-6 py-8">
      {/* Page Header */}
      <div className="flex items-start justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Projects</h1>
          <p className="text-slate-500 text-sm mt-1">Organize your test cases by project or feature</p>
        </div>
        <button
          onClick={() => { setShowModal(true); setError('') }}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl text-sm font-semibold transition-colors shadow-sm"
        >
          + New Project
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20 text-slate-400">
          <span className="animate-pulse">Loading projects...</span>
        </div>
      ) : projects.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-16 text-center">
          <div className="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <span className="text-3xl">📁</span>
          </div>
          <h3 className="font-semibold text-slate-800 text-base">No projects yet</h3>
          <p className="text-slate-400 text-sm mt-1 mb-5">Create your first project to start adding test cases</p>
          <button
            onClick={() => setShowModal(true)}
            className="bg-blue-600 text-white px-5 py-2 rounded-xl text-sm font-semibold hover:bg-blue-700 transition-colors"
          >
            + New Project
          </button>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {projects.map(project => {
            const s = getStats(project)
            return (
              <div key={project.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all flex flex-col">
                <div className="p-6 flex-1">
                  {/* Header */}
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1 min-w-0 pr-2">
                      <h3 className="font-bold text-slate-900 text-base truncate">{project.name}</h3>
                      {project.description && (
                        <p className="text-slate-500 text-sm mt-0.5 line-clamp-2">{project.description}</p>
                      )}
                    </div>
                    <span className="shrink-0 text-xs bg-slate-100 text-slate-500 px-2.5 py-1 rounded-full font-medium">
                      {s.total} test{s.total !== 1 ? 's' : ''}
                    </span>
                  </div>

                  {/* Progress bar */}
                  <div className="mt-4">
                    <div className="flex justify-between mb-2">
                      <span className="text-xs text-slate-500">Progress</span>
                      <span className="text-xs font-semibold text-emerald-600">{s.passPercent}% passed</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-100 flex overflow-hidden">
                      <div className="bg-emerald-500 h-full transition-all" style={{ width: `${s.passPercent}%` }} />
                      <div className="bg-red-500 h-full transition-all" style={{ width: `${s.failPercent}%` }} />
                      <div className="bg-amber-400 h-full transition-all" style={{ width: `${s.blockedPercent}%` }} />
                      <div className="bg-slate-200 h-full transition-all" style={{ width: `${s.notRunPercent}%` }} />
                    </div>
                    <div className="flex gap-3 mt-2 flex-wrap">
                      <span className="text-xs text-emerald-600 font-medium">{s.pass} Pass</span>
                      <span className="text-xs text-red-500 font-medium">{s.fail} Fail</span>
                      <span className="text-xs text-amber-500 font-medium">{s.blocked} Blocked</span>
                      <span className="text-xs text-slate-400">{s.notRun} Not Run</span>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="px-6 py-4 border-t border-slate-100 flex items-center gap-2">
                  <Link
                    to={`/projects/${project.id}/test-cases`}
                    className="flex-1 text-center bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-xl text-sm font-semibold transition-colors"
                  >
                    View Cases
                  </Link>
                  <button
                    onClick={() => openEditModal(project)}
                    className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors text-sm"
                    title="Edit project"
                  >
                    ✏️
                  </button>
                  <button
                    onClick={() => openShareModal(project)}
                    className="p-2 rounded-xl text-slate-400 hover:text-violet-600 hover:bg-violet-50 transition-colors text-sm"
                    title="Share project"
                  >
                    👥
                  </button>
                  <button
                    onClick={() => handleDelete(project.id)}
                    className="p-2 rounded-xl text-slate-400 hover:text-red-500 hover:bg-red-50 transition-colors text-sm"
                    title="Delete project"
                  >
                    🗑️
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* ── Create Modal ──────────────────────────────────────────────── */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
            <div className="px-6 py-5 border-b border-slate-100">
              <h2 className="text-lg font-bold text-slate-900">New Project</h2>
              <p className="text-slate-500 text-sm mt-0.5">Create a new project to organize test cases</p>
            </div>
            <div className="px-6 py-5">
              {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl mb-4 text-sm">{error}</div>}
              <form onSubmit={handleCreate} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Project Name *</label>
                  <input
                    value={name}
                    onChange={e => setName(e.target.value)}
                    required
                    autoFocus
                    className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                    placeholder="e.g. Login Module, Checkout Flow"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Description</label>
                  <textarea
                    value={description}
                    onChange={e => setDescription(e.target.value)}
                    rows={3}
                    className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors resize-none"
                    placeholder="Optional description..."
                  />
                </div>
                <div className="flex gap-3 justify-end pt-1">
                  <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 text-slate-500 hover:text-slate-800 text-sm font-medium rounded-xl hover:bg-slate-100 transition-colors">
                    Cancel
                  </button>
                  <button type="submit" disabled={saving} className="bg-blue-600 text-white px-5 py-2 rounded-xl hover:bg-blue-700 text-sm font-semibold disabled:opacity-50 transition-colors">
                    {saving ? 'Creating...' : 'Create Project'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ── Edit Modal ────────────────────────────────────────────────── */}
      {showEditModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
            <div className="px-6 py-5 border-b border-slate-100">
              <h2 className="text-lg font-bold text-slate-900">Edit Project</h2>
            </div>
            <div className="px-6 py-5">
              {editError && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl mb-4 text-sm">{editError}</div>}
              <form onSubmit={handleUpdate} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Project Name *</label>
                  <input
                    value={editName}
                    onChange={e => setEditName(e.target.value)}
                    required
                    autoFocus
                    className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Description</label>
                  <textarea
                    value={editDescription}
                    onChange={e => setEditDescription(e.target.value)}
                    rows={3}
                    className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors resize-none"
                    placeholder="Optional description..."
                  />
                </div>
                <div className="flex gap-3 justify-end pt-1">
                  <button type="button" onClick={() => setShowEditModal(false)} className="px-4 py-2 text-slate-500 hover:text-slate-800 text-sm font-medium rounded-xl hover:bg-slate-100 transition-colors">
                    Cancel
                  </button>
                  <button type="submit" disabled={editSaving} className="bg-blue-600 text-white px-5 py-2 rounded-xl hover:bg-blue-700 text-sm font-semibold disabled:opacity-50 transition-colors">
                    {editSaving ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ── Share Modal ───────────────────────────────────────────────── */}
      {showShareModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
            <div className="px-6 py-5 border-b border-slate-100">
              <h2 className="text-lg font-bold text-slate-900">Share Project</h2>
              <p className="text-slate-500 text-sm mt-0.5">Invite teammates to <span className="font-semibold text-slate-700">{shareProject?.name}</span></p>
            </div>
            <div className="px-6 py-5">
              {needsSetup ? (
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-800 space-y-2">
                  <p className="font-semibold">One-time setup required</p>
                  <p>Run this SQL in your Supabase SQL Editor:</p>
                  <pre className="bg-amber-100 rounded-lg p-3 text-xs overflow-x-auto whitespace-pre-wrap select-all border border-amber-200">{`create table if not exists project_members (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references projects(id) on delete cascade not null,
  invited_email text not null,
  invited_by uuid references auth.users(id) on delete set null,
  created_at timestamptz default now(),
  unique(project_id, invited_email)
);
alter table project_members enable row level security;
create policy "Owners manage members"
  on project_members for all
  using (exists (
    select 1 from projects
    where id = project_members.project_id
    and user_id = auth.uid()
  ));
create policy "Members see own invites"
  on project_members for select
  using (invited_email = auth.email());`}</pre>
                </div>
              ) : (
                <>
                  <form onSubmit={handleInvite} className="flex gap-2 mb-4">
                    <input
                      type="email"
                      value={inviteEmail}
                      onChange={e => setInviteEmail(e.target.value)}
                      placeholder="teammate@email.com"
                      required
                      className="flex-1 border border-slate-200 rounded-xl px-4 py-2.5 text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent transition-colors"
                    />
                    <button type="submit" disabled={inviting} className="bg-violet-600 text-white px-4 py-2 rounded-xl hover:bg-violet-700 text-sm font-semibold disabled:opacity-50 transition-colors">
                      {inviting ? '...' : 'Invite'}
                    </button>
                  </form>
                  {shareError && <p className="text-red-500 text-sm mb-3">{shareError}</p>}
                  {shareSuccess && <p className="text-emerald-600 text-sm mb-3">✓ {shareSuccess}</p>}
                  <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Members</p>
                  {membersLoading ? (
                    <p className="text-sm text-slate-400">Loading...</p>
                  ) : members.length === 0 ? (
                    <p className="text-sm text-slate-400">No members invited yet.</p>
                  ) : (
                    <ul className="space-y-2">
                      {members.map(m => (
                        <li key={m.id} className="flex items-center justify-between bg-slate-50 border border-slate-100 rounded-xl px-4 py-2.5">
                          <span className="text-sm text-slate-700">{m.invited_email}</span>
                          <button onClick={() => handleRemoveMember(m.id, m.invited_email)} className="text-red-400 hover:text-red-600 text-xs font-medium transition-colors">Remove</button>
                        </li>
                      ))}
                    </ul>
                  )}
                </>
              )}
            </div>
            <div className="px-6 pb-5">
              <button onClick={() => setShowShareModal(false)} className="w-full py-2 text-slate-400 hover:text-slate-600 text-sm rounded-xl hover:bg-slate-100 transition-colors">
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
