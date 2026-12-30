import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Button } from '../components/ui/Button'

describe('Button', () => {
  it('renders its label and handles clicks', async () => {
    const onClick = vi.fn()
    render(<Button onClick={onClick}>Save film</Button>)
    await userEvent.click(screen.getByRole('button', { name: 'Save film' }))
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('disables itself while loading', () => {
    render(<Button loading>Saving</Button>)
    expect(screen.getByRole('button', { name: /saving/i })).toBeDisabled()
  })
})
