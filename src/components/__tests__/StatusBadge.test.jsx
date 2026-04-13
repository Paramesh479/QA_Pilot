import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import StatusBadge from '../StatusBadge'

describe('StatusBadge', () => {
  it('renders Pass badge with correct text', () => {
    render(<StatusBadge status="Pass" />)
    expect(screen.getByText('Pass')).toBeInTheDocument()
  })

  it('renders Fail badge with correct text', () => {
    render(<StatusBadge status="Fail" />)
    expect(screen.getByText('Fail')).toBeInTheDocument()
  })

  it('renders Blocked badge with correct text', () => {
    render(<StatusBadge status="Blocked" />)
    expect(screen.getByText('Blocked')).toBeInTheDocument()
  })

  it('renders Not Run badge with correct text', () => {
    render(<StatusBadge status="Not Run" />)
    expect(screen.getByText('Not Run')).toBeInTheDocument()
  })

  it('applies green styles for Pass status', () => {
    const { container } = render(<StatusBadge status="Pass" />)
    const badge = container.firstChild
    expect(badge.className).toContain('emerald')
  })

  it('applies red styles for Fail status', () => {
    const { container } = render(<StatusBadge status="Fail" />)
    const badge = container.firstChild
    expect(badge.className).toContain('red')
  })

  it('applies amber styles for Blocked status', () => {
    const { container } = render(<StatusBadge status="Blocked" />)
    const badge = container.firstChild
    expect(badge.className).toContain('amber')
  })

  it('falls back to Not Run style for unknown status', () => {
    const { container } = render(<StatusBadge status="Unknown" />)
    const badge = container.firstChild
    expect(badge.className).toContain('slate')
  })

  it('renders a dot indicator inside the badge', () => {
    const { container } = render(<StatusBadge status="Pass" />)
    // The dot is a span with a rounded-full class
    const dot = container.querySelector('span span')
    expect(dot).toBeInTheDocument()
    expect(dot.className).toContain('rounded-full')
  })
})
