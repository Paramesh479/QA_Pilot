import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import Login from '../Login'

vi.mock('../../lib/supabase', () => ({
  supabase: {
    auth: {
      signUp: vi.fn().mockResolvedValue({ error: null }),
      signInWithPassword: vi.fn().mockResolvedValue({ error: null }),
    },
  },
}))

describe('Login — Landing Page', () => {
  it('shows the hero headline by default', () => {
    render(<Login />)
    expect(screen.getByText(/Manage Your Test Cases/i)).toBeInTheDocument()
  })

  it('shows the app name in the navbar', () => {
    render(<Login />)
    expect(screen.getAllByText('QAPilot').length).toBeGreaterThan(0)
  })

  it('shows a "Start for Free" CTA button', () => {
    render(<Login />)
    expect(screen.getByText('Start for Free')).toBeInTheDocument()
  })

  it('shows Features section', () => {
    render(<Login />)
    expect(screen.getByText('Everything a QA team needs')).toBeInTheDocument()
  })

  it('shows How It Works section', () => {
    render(<Login />)
    expect(screen.getByText('Get up and running in minutes')).toBeInTheDocument()
  })

  it('shows About section', () => {
    render(<Login />)
    expect(screen.getByText('About this tool')).toBeInTheDocument()
  })

  it('does NOT show the auth form on first load', () => {
    render(<Login />)
    expect(screen.queryByText('Email address')).not.toBeInTheDocument()
  })
})

describe('Login — Auth Modal', () => {
  it('opens auth modal when "Start for Free" is clicked', async () => {
    render(<Login />)
    fireEvent.click(screen.getByText('Start for Free'))
    await waitFor(() => {
      expect(screen.getByText('Email address')).toBeInTheDocument()
    })
  })

  it('opens auth modal in Sign Up mode from "Start for Free" — shows Create Account button', async () => {
    render(<Login />)
    fireEvent.click(screen.getByText('Start for Free'))
    await waitFor(() => {
      // In sign-up mode the submit button says "Create Account"
      expect(screen.getByRole('button', { name: 'Create Account' })).toBeInTheDocument()
    })
  })

  it('opens auth modal from navbar "Sign In" — shows email input', async () => {
    render(<Login />)
    // Navbar Sign In button is the first "Sign In" button on the page
    const signInBtns = screen.getAllByRole('button', { name: /^Sign In$/i })
    fireEvent.click(signInBtns[0])
    await waitFor(() => {
      expect(screen.getByText('Email address')).toBeInTheDocument()
    })
  })

  it('closes auth modal when × close button is clicked', async () => {
    render(<Login />)
    fireEvent.click(screen.getByText('Start for Free'))
    await waitFor(() => expect(screen.getByText('Email address')).toBeInTheDocument())
    fireEvent.click(screen.getByText('×'))
    await waitFor(() => {
      expect(screen.queryByText('Email address')).not.toBeInTheDocument()
    })
  })

  it('shows both Sign In and Sign Up tabs in modal', async () => {
    render(<Login />)
    fireEvent.click(screen.getByText('Start for Free'))
    await waitFor(() => {
      // Multiple Sign In buttons exist (navbar + modal tab) — that is expected
      expect(screen.getAllByRole('button', { name: /^Sign In$/i }).length).toBeGreaterThanOrEqual(2)
      expect(screen.getAllByRole('button', { name: /^Sign Up$/i }).length).toBeGreaterThanOrEqual(1)
    })
  })

  it('shows email and password inputs in the modal', async () => {
    render(<Login />)
    fireEvent.click(screen.getByText('Start for Free'))
    await waitFor(() => {
      expect(screen.getByPlaceholderText('you@example.com')).toBeInTheDocument()
      expect(screen.getByPlaceholderText('••••••••')).toBeInTheDocument()
    })
  })

  it('shows an error when sign in fails', async () => {
    const { supabase } = await import('../../lib/supabase')
    supabase.auth.signInWithPassword.mockResolvedValueOnce({
      error: { message: 'Invalid login credentials' },
    })

    render(<Login />)
    // Open modal via navbar Sign In (first Sign In button)
    fireEvent.click(screen.getAllByRole('button', { name: /^Sign In$/i })[0])
    await waitFor(() => screen.getByText('Email address'))

    // Switch to Sign In tab inside the modal (it opens in sign-up mode from "Start for Free"
    // but from navbar Sign In it's already in sign-in mode — just fill and submit)
    fireEvent.change(screen.getByPlaceholderText('you@example.com'), { target: { value: 'bad@test.com' } })
    fireEvent.change(screen.getByPlaceholderText('••••••••'), { target: { value: 'wrongpass' } })

    // Submit the form directly — avoids ambiguity with multiple "Sign In" buttons
    const form = document.querySelector('form')
    fireEvent.submit(form)

    await waitFor(() => {
      expect(screen.getByText('Invalid login credentials')).toBeInTheDocument()
    })
  })
})
