import { useState, type FormEvent } from 'react'
import { Activity, ArrowRight, LockKeyhole, Mail, Sparkles } from 'lucide-react'
import type { TrendReelSupabaseClient } from './supabase'
import './Auth.css'

type Mode = 'signin' | 'signup' | 'reset'

export function AuthScreen({ client }: { client: TrendReelSupabaseClient | null }) {
  const [mode, setMode] = useState<Mode>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  function switchMode(next: Mode) {
    setMode(next)
    setMessage('')
    setError('')
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setMessage('')
    setError('')
    if (!client) {
      setError('Connect TrendReel to its Supabase project before using accounts.')
      return
    }

    setBusy(true)
    try {
      if (mode === 'signup') {
        const { data, error: authError } = await client.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: window.location.origin },
        })
        if (authError) throw authError
        if (data.session) setMessage('Your account is ready. Opening your workspace…')
        else setMessage('Check your email to confirm your account, then sign in here.')
      } else if (mode === 'reset') {
        const { error: authError } = await client.auth.resetPasswordForEmail(email.trim(), { redirectTo: window.location.origin })
        if (authError) throw authError
        setMessage('If an account exists for that address, a password reset link is on its way.')
      } else {
        const { error: authError } = await client.auth.signInWithPassword({ email: email.trim(), password })
        if (authError) throw authError
      }
    } catch (authError) {
      setError(authError instanceof Error ? authError.message : 'Could not complete that account request.')
    } finally {
      setBusy(false)
    }
  }

  const heading = mode === 'signup' ? 'Create your workspace' : mode === 'reset' ? 'Reset your password' : 'Welcome back'
  const description = mode === 'signup'
    ? 'Create an account to keep your scripts with you.'
    : mode === 'reset' ? 'We’ll email you a secure reset link.' : 'Sign in to continue to your creator studio.'

  return <main className="auth-page">
    <section className="auth-intro">
      <a className="auth-brand" href="/" aria-label="TrendReel home"><span className="auth-brand-mark"><Activity size={19} strokeWidth={2.7} /></span><span>trend<span>reel</span></span></a>
      <div className="auth-pitch"><span className="auth-kicker"><Sparkles size={14} /> YOUR CREATOR DESK</span><h1>Turn the right signal into your next story.</h1><p>Find a topic, shape a sharper script, and pick up where you left off on any device.</p></div>
      <div className="auth-footnote">Your drafts are private to your account.</div>
    </section>
    <section className="auth-card-wrap">
      <div className="auth-card">
        <div className="auth-card-heading"><span className="auth-card-icon"><LockKeyhole size={18} /></span><h2>{heading}</h2><p>{description}</p></div>
        <div className="auth-tabs" aria-label="Account access">
          <button type="button" className={mode === 'signin' ? 'selected' : ''} onClick={() => switchMode('signin')}>Sign in</button>
          <button type="button" className={mode === 'signup' ? 'selected' : ''} onClick={() => switchMode('signup')}>Create account</button>
        </div>
        <form onSubmit={submit}>
          <label className="auth-label" htmlFor="auth-email">Email address</label>
          <div className="auth-input"><Mail size={16} /><input id="auth-email" type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} placeholder="you@example.com" required /></div>
          {mode !== 'reset' && <><label className="auth-label auth-password-label" htmlFor="auth-password">Password</label><div className="auth-input"><LockKeyhole size={16} /><input id="auth-password" type="password" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} minLength={8} value={password} onChange={event => setPassword(event.target.value)} placeholder={mode === 'signup' ? 'At least 8 characters' : 'Your password'} required /></div></>}
          {mode === 'signin' && <button type="button" className="auth-forgot" onClick={() => switchMode('reset')}>Forgot password?</button>}
          {!client && <p className="auth-config-note">Account service needs setup. Add <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> to <code>.env.local</code>, then apply the saved-scripts migration.</p>}
          {error && <div className="auth-alert auth-error" role="alert">{error}</div>}
          {message && <div className="auth-alert auth-success" role="status">{message}</div>}
          <button className="auth-submit" type="submit" disabled={busy || !client}>{busy ? 'Please wait…' : mode === 'signup' ? 'Create account' : mode === 'reset' ? 'Send reset link' : 'Sign in'}{!busy && <ArrowRight size={16} />}</button>
        </form>
        {mode === 'reset' && <button type="button" className="auth-back" onClick={() => switchMode('signin')}>Back to sign in</button>}
      </div>
      <p className="auth-privacy">By continuing, your account and saved scripts are stored securely by Supabase.</p>
    </section>
  </main>
}

export function PasswordRecoveryScreen({ client, onComplete }: { client: TrendReelSupabaseClient; onComplete: () => void }) {
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const { error: updateError } = await client.auth.updateUser({ password })
      if (updateError) throw updateError
      onComplete()
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : 'Could not update your password.')
    } finally {
      setBusy(false)
    }
  }

  return <main className="auth-page"><section className="auth-intro"><a className="auth-brand" href="/" aria-label="TrendReel home"><span className="auth-brand-mark"><Activity size={19} /></span><span>trend<span>reel</span></span></a><div className="auth-pitch"><span className="auth-kicker"><Sparkles size={14} /> ACCOUNT SECURITY</span><h1>Choose a new password.</h1><p>Update your password to get back into your private creator workspace.</p></div><div className="auth-footnote">Your saved scripts stay with your account.</div></section><section className="auth-card-wrap"><div className="auth-card"><div className="auth-card-heading"><span className="auth-card-icon"><LockKeyhole size={18} /></span><h2>Set a new password</h2><p>Use at least 8 characters.</p></div><form onSubmit={submit}><label className="auth-label" htmlFor="recovery-password">New password</label><div className="auth-input"><LockKeyhole size={16} /><input id="recovery-password" type="password" autoComplete="new-password" minLength={8} required value={password} onChange={event => setPassword(event.target.value)} /></div>{error && <div className="auth-alert auth-error" role="alert">{error}</div>}<button className="auth-submit" type="submit" disabled={busy}>{busy ? 'Updating…' : 'Update password'}<ArrowRight size={16} /></button></form></div></section></main>
}
