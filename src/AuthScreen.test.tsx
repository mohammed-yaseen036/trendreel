// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { SupabaseClient } from '@supabase/supabase-js'
import { AuthScreen, PasswordRecoveryScreen } from './AuthScreen'

function mockClient() {
  return {
    auth: {
      signInWithPassword: vi.fn().mockResolvedValue({ error: null }),
      signUp: vi.fn().mockResolvedValue({ data: { session: null }, error: null }),
      resetPasswordForEmail: vi.fn().mockResolvedValue({ error: null }),
      updateUser: vi.fn().mockResolvedValue({ error: null }),
    },
  } as unknown as SupabaseClient
}

afterEach(cleanup)

describe('account screens', () => {
  it('shows sign-in and account setup controls when the service is not configured', () => {
    render(<AuthScreen client={null} />)
    expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeTruthy()
    expect(screen.getByText(/VITE_SUPABASE_URL/)).toBeTruthy()
    expect((screen.getByLabelText('Email address').closest('form')!.querySelector('button[type=submit]') as HTMLButtonElement).disabled).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }))
    expect(screen.getByRole('heading', { name: 'Create your workspace' })).toBeTruthy()
  })

  it('signs in with a trimmed email and entered password', async () => {
    const client = mockClient()
    render(<AuthScreen client={client} />)
    fireEvent.change(screen.getByLabelText('Email address'), { target: { value: '  creator@example.com ' } })
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'password123' } })
    fireEvent.click(screen.getByLabelText('Email address').closest('form')!.querySelector('button[type=submit]')!)
    await waitFor(() => expect(client.auth.signInWithPassword).toHaveBeenCalledWith({ email: 'creator@example.com', password: 'password123' }))
  })

  it('creates an account and requests email confirmation', async () => {
    const client = mockClient()
    render(<AuthScreen client={client} />)
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }))
    fireEvent.change(screen.getByLabelText('Email address'), { target: { value: 'creator@example.com' } })
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'password123' } })
    fireEvent.click(screen.getByLabelText('Email address').closest('form')!.querySelector('button[type=submit]')!)
    await waitFor(() => expect(client.auth.signUp).toHaveBeenCalledWith(expect.objectContaining({ email: 'creator@example.com', password: 'password123', options: { emailRedirectTo: window.location.origin } })))
    expect(await screen.findByRole('status')).toBeTruthy()
  })

  it('sends password reset email and updates a recovered password', async () => {
    const client = mockClient()
    const { rerender } = render(<AuthScreen client={client} />)
    fireEvent.click(screen.getByRole('button', { name: 'Forgot password?' }))
    fireEvent.change(screen.getByLabelText('Email address'), { target: { value: 'creator@example.com' } })
    fireEvent.click(screen.getByLabelText('Email address').closest('form')!.querySelector('button[type=submit]')!)
    await waitFor(() => expect(client.auth.resetPasswordForEmail).toHaveBeenCalledWith('creator@example.com', { redirectTo: window.location.origin }))
    expect(await screen.findByRole('status')).toBeTruthy()

    const onComplete = vi.fn()
    rerender(<PasswordRecoveryScreen client={client} onComplete={onComplete} />)
    fireEvent.change(screen.getByLabelText('New password'), { target: { value: 'newpassword123' } })
    fireEvent.click(screen.getByLabelText('New password').closest('form')!.querySelector('button[type=submit]')!)
    await waitFor(() => expect(client.auth.updateUser).toHaveBeenCalledWith({ password: 'newpassword123' }))
    expect(onComplete).toHaveBeenCalledOnce()
  })
})



