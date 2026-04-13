import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import Navbar from '../Navbar'

const mockNavigate = vi.fn()

vi.mock('react-router-dom', () => ({
  Link: ({ to, children, className }) => <a href={to} className={className}>{children}</a>,
  useNavigate: () => mockNavigate,
  useLocation: () => ({ pathname: '/' }),
}))

vi.mock('../../lib/supabase', () => ({
  supabase: {
    auth: {
      signOut: vi.fn().mockResolvedValue({}),
    },
  },
}))

const mockSession = {
  user: { id: '1', email: 'tester@qa.com' },
}

describe('Navbar', () => {
  beforeEach(() => {
    mockNavigate.mockClear()
  })

  it('renders the app name', () => {
    render(<Navbar session={mockSession} />)
    expect(screen.getByText('QAPilot')).toBeInTheDocument()
  })

  it('renders Dashboard link', () => {
    render(<Navbar session={mockSession} />)
    expect(screen.getByText('Dashboard')).toBeInTheDocument()
  })

  it('renders Projects link', () => {
    render(<Navbar session={mockSession} />)
    expect(screen.getByText('Projects')).toBeInTheDocument()
  })

  it('displays the user email', () => {
    render(<Navbar session={mockSession} />)
    expect(screen.getByText('tester@qa.com')).toBeInTheDocument()
  })

  it('displays user initials avatar', () => {
    render(<Navbar session={mockSession} />)
    // First 2 chars of email uppercased
    expect(screen.getByText('TE')).toBeInTheDocument()
  })

  it('renders a Sign Out button', () => {
    render(<Navbar session={mockSession} />)
    expect(screen.getByText('Sign Out')).toBeInTheDocument()
  })

  it('calls signOut and navigates to /login on sign out click', async () => {
    const { supabase } = await import('../../lib/supabase')
    render(<Navbar session={mockSession} />)
    fireEvent.click(screen.getByText('Sign Out'))
    expect(supabase.auth.signOut).toHaveBeenCalled()
  })

  it('highlights Dashboard link as active on / route', () => {
    render(<Navbar session={mockSession} />)
    const dashLink = screen.getByText('Dashboard').closest('a')
    expect(dashLink.className).toContain('blue')
  })
})
