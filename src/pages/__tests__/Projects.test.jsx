import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import Projects from '../Projects'

vi.mock('react-router-dom', () => ({
  Link: ({ to, children, className }) => <a href={to} className={className}>{children}</a>,
}))

const mockProjects = [
  {
    id: '1',
    name: 'Login Module',
    description: 'Tests for the login flow',
    test_cases: [
      { status: 'Pass' },
      { status: 'Pass' },
      { status: 'Fail' },
      { status: 'Not Run' },
    ],
  },
  {
    id: '2',
    name: 'Checkout Flow',
    description: 'E2E checkout tests',
    test_cases: [
      { status: 'Not Run' },
      { status: 'Not Run' },
    ],
  },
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
    insert: vi.fn(() => Promise.resolve({ error: null })),
    update: vi.fn(() => Promise.resolve({ error: null })),
    delete: vi.fn(() => Promise.resolve({ error: null })),
  }
  return chain
}

vi.mock('../../lib/supabase', () => ({
  supabase: {
    from: vi.fn(() => ({
      select: vi.fn(() => makeChain(mockProjects)),
      insert: vi.fn(() => Promise.resolve({ error: null })),
      delete: vi.fn(() => makeChain(null)),
    })),
    auth: {
      getUser: vi.fn().mockResolvedValue({
        data: { user: { id: 'user-1', email: 'tester@qa.com' } },
      }),
    },
  },
}))

describe('Projects Page', () => {
  it('renders the page heading', async () => {
    render(<Projects />)
    expect(screen.getByText('Projects')).toBeInTheDocument()
  })

  it('shows loading state initially', () => {
    render(<Projects />)
    expect(screen.getByText(/loading/i)).toBeInTheDocument()
  })

  it('renders project names after loading', async () => {
    render(<Projects />)
    await waitFor(() => expect(screen.queryByText(/loading/i)).not.toBeInTheDocument())
    expect(screen.getByText('Login Module')).toBeInTheDocument()
    expect(screen.getByText('Checkout Flow')).toBeInTheDocument()
  })

  it('renders project descriptions', async () => {
    render(<Projects />)
    await waitFor(() => expect(screen.queryByText(/loading/i)).not.toBeInTheDocument())
    expect(screen.getByText('Tests for the login flow')).toBeInTheDocument()
  })

  it('renders test count badges', async () => {
    render(<Projects />)
    await waitFor(() => expect(screen.queryByText(/loading/i)).not.toBeInTheDocument())
    expect(screen.getByText('4 tests')).toBeInTheDocument()
    expect(screen.getByText('2 tests')).toBeInTheDocument()
  })

  it('renders "View Cases" links for each project', async () => {
    render(<Projects />)
    await waitFor(() => expect(screen.queryByText(/loading/i)).not.toBeInTheDocument())
    const viewButtons = screen.getAllByText('View Cases')
    expect(viewButtons).toHaveLength(2)
  })

  it('shows "+ New Project" button', async () => {
    render(<Projects />)
    expect(screen.getByText('+ New Project')).toBeInTheDocument()
  })

  it('opens create modal when "+ New Project" is clicked', async () => {
    render(<Projects />)
    fireEvent.click(screen.getByText('+ New Project'))
    await waitFor(() => {
      expect(screen.getByText('New Project')).toBeInTheDocument()
      expect(screen.getByPlaceholderText(/e.g. Login Module/i)).toBeInTheDocument()
    })
  })

  it('closes modal when Cancel is clicked', async () => {
    render(<Projects />)
    fireEvent.click(screen.getByText('+ New Project'))
    await waitFor(() => screen.getByText('New Project'))
    fireEvent.click(screen.getByText('Cancel'))
    await waitFor(() => {
      expect(screen.queryByPlaceholderText(/e.g. Login Module/i)).not.toBeInTheDocument()
    })
  })

  it('shows empty state when no projects exist', async () => {
    const { supabase } = await import('../../lib/supabase')
    supabase.from.mockImplementationOnce(() => ({
      select: vi.fn(() => makeChain([])),
    }))

    render(<Projects />)
    await waitFor(() => {
      expect(screen.getByText('No projects yet')).toBeInTheDocument()
    })
  })

  it('shows pass/fail/blocked stats in project cards', async () => {
    render(<Projects />)
    await waitFor(() => expect(screen.queryByText(/loading/i)).not.toBeInTheDocument())
    // Login Module has 2 Pass, 1 Fail, 0 Blocked, 1 Not Run
    expect(screen.getAllByText(/Pass/)[0]).toBeInTheDocument()
    expect(screen.getAllByText(/Fail/)[0]).toBeInTheDocument()
  })
})
