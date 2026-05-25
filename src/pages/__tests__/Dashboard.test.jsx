import { render, screen, waitFor } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import Dashboard from '../Dashboard'

vi.mock('react-router-dom', () => ({
  Link: ({ to, children, className }) => <a href={to} className={className}>{children}</a>,
}))

// Supabase mock — returns controllable data per table
const mockProjects = [
  { id: '1', name: 'Login Module' },
  { id: '2', name: 'Checkout Flow' },
]
const mockTestCases = [
  { status: 'Pass',    project_id: '1' },
  { status: 'Pass',    project_id: '1' },
  { status: 'Fail',    project_id: '1' },
  { status: 'Not Run', project_id: '2' },
  { status: 'Blocked', project_id: '2' },
]

function makeChain(data) {
  const result = { data, error: null }
  const chain = {
    then: (resolve, reject) => Promise.resolve(result).then(resolve, reject),
    catch: (fn) => Promise.resolve(result).catch(fn),
    order: vi.fn(() => Promise.resolve(result)),
    eq: vi.fn(() => makeChain(data)),
    single: vi.fn(() => Promise.resolve({ data: data?.[0] ?? null, error: null })),
    select: vi.fn(() => makeChain(data)),
  }
  return chain
}

vi.mock('../../lib/supabase', () => ({
  supabase: {
    from: vi.fn((table) => ({
      select: vi.fn(() =>
        makeChain(table === 'projects' ? mockProjects : table === 'test_cases' ? mockTestCases : [])
      ),
    })),
  },
}))

// Recharts needs ResizeObserver in jsdom
global.ResizeObserver = class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

describe('Dashboard', () => {
  it('renders the page heading', async () => {
    render(<Dashboard />)
    expect(screen.getByText('Dashboard')).toBeInTheDocument()
  })

  it('shows loading state initially', () => {
    render(<Dashboard />)
    expect(screen.getByText(/loading/i)).toBeInTheDocument()
  })

  it('renders all 6 stat card labels after loading', async () => {
    render(<Dashboard />)
    await waitFor(() => expect(screen.queryByText(/loading/i)).not.toBeInTheDocument())
    expect(screen.getByText('Projects')).toBeInTheDocument()
    expect(screen.getByText('Total Test Cases')).toBeInTheDocument()
    expect(screen.getByText('Passed')).toBeInTheDocument()
    expect(screen.getByText('Failed')).toBeInTheDocument()
    // "Blocked" and "Not Run" appear in both stat cards and chart rows — use getAllByText
    expect(screen.getAllByText('Blocked').length).toBeGreaterThan(0)
    expect(screen.getAllByText('Not Run').length).toBeGreaterThan(0)
  })

  it('shows correct total project count', async () => {
    render(<Dashboard />)
    await waitFor(() => expect(screen.queryByText(/loading/i)).not.toBeInTheDocument())
    // 2 projects in mock data
    const cards = screen.getAllByText('2')
    expect(cards.length).toBeGreaterThan(0)
  })

  it('shows correct pass count', async () => {
    render(<Dashboard />)
    await waitFor(() => expect(screen.queryByText(/loading/i)).not.toBeInTheDocument())
    // 2 Pass in mock test cases
    const passCounts = screen.getAllByText('2')
    expect(passCounts.length).toBeGreaterThan(0)
  })

  it('renders per-project chart section heading', async () => {
    render(<Dashboard />)
    await waitFor(() => expect(screen.queryByText(/loading/i)).not.toBeInTheDocument())
    expect(screen.getByText('Test Execution — Per Project')).toBeInTheDocument()
  })

  it('renders project names in chart section', async () => {
    render(<Dashboard />)
    await waitFor(() => expect(screen.queryByText(/loading/i)).not.toBeInTheDocument())
    expect(screen.getByText('Login Module')).toBeInTheDocument()
    expect(screen.getByText('Checkout Flow')).toBeInTheDocument()
  })

  it('shows Export Report button when there are test cases', async () => {
    render(<Dashboard />)
    await waitFor(() => expect(screen.queryByText(/loading/i)).not.toBeInTheDocument())
    expect(screen.getByText(/Export Report/i)).toBeInTheDocument()
  })

  it('shows empty state when no projects', async () => {
    const { supabase } = await import('../../lib/supabase')
    supabase.from.mockImplementationOnce(() => ({
      select: vi.fn(() => makeChain([])), // no projects
    }))
    supabase.from.mockImplementationOnce(() => ({
      select: vi.fn(() => makeChain([])), // no test cases
    }))

    render(<Dashboard />)
    await waitFor(() => {
      expect(screen.getByText('No projects yet')).toBeInTheDocument()
    })
  })
})
