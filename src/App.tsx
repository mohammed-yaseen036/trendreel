import { useEffect, useMemo, useState } from 'react'
import { Activity, ArrowDownRight, ArrowRight, Bookmark, Check, ChevronDown, CircleHelp, Clapperboard, Clock3, Copy, Flame, LayoutDashboard, Lightbulb, LogOut, Menu, MoreHorizontal, Play, Search, Settings2, Sparkles, Star, TrendingUp, WandSparkles, X } from 'lucide-react'
import type { Session } from '@supabase/supabase-js'
import { generateScript, scoreScript, templates, type Score, type Script } from './lib'
import { loadTrendSignals, type TrendSignal } from './trends'
import { AuthScreen, PasswordRecoveryScreen } from './AuthScreen'
import { supabase } from './supabase'
import './App.css'

type View = 'Overview' | 'Trends' | 'Script studio' | 'Templates' | 'Saved'
type SavedScript = { id: string; topic: string; created: string; script: Script }

const navItems: { label: View; icon: typeof LayoutDashboard }[] = [
  { label: 'Overview', icon: LayoutDashboard }, { label: 'Trends', icon: TrendingUp },
  { label: 'Script studio', icon: WandSparkles }, { label: 'Templates', icon: Clapperboard }, { label: 'Saved', icon: Bookmark },
]

function App() {
  const [view, setView] = useState<View>('Overview')
  const [topic, setTopic] = useState('A useful technology story for beginners')
  const [tone, setTone] = useState('Curious')
  const [language, setLanguage] = useState('Hinglish')
  const [script, setScript] = useState<Script | null>(null)
  const [scoreText, setScoreText] = useState('')
  const [score, setScore] = useState<Score | null>(null)
  const [saved, setSaved] = useState<SavedScript[]>([])
  const [savedError, setSavedError] = useState('')
  const [session, setSession] = useState<Session | null>(null)
  const [authReady, setAuthReady] = useState(!supabase)
  const [passwordRecovery, setPasswordRecovery] = useState(false)
  const [notice, setNotice] = useState('')
  const [liveTrends, setLiveTrends] = useState<TrendSignal[]>([])
  const [trendStatus, setTrendStatus] = useState<'loading' | 'live' | 'error'>('loading')
  const [trendFetchedAt, setTrendFetchedAt] = useState('')
  const [aiConfigured, setAiConfigured] = useState(false)
  const [aiConsent, setAiConsent] = useState(false)
  const [generationMode, setGenerationMode] = useState<'local' | 'gemini'>('local')
  const [mobileNav, setMobileNav] = useState(false)
  const [query, setQuery] = useState('')
  const [templateFilter, setTemplateFilter] = useState('All')
  const [busy, setBusy] = useState<'generate' | 'score' | null>(null)
  const [serviceError, setServiceError] = useState('')

  useEffect(() => { if (!notice) return; const timer = window.setTimeout(() => setNotice(''), 2500); return () => window.clearTimeout(timer) }, [notice])
  useEffect(() => {
    if (!supabase) return
    let active = true
    let authEventSeen = false
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, nextSession) => {
      authEventSeen = true
      if (!active) return
      setSession(nextSession)
      setAuthReady(true)
      if (event === 'SIGNED_IN' || event === 'SIGNED_OUT') { setSaved([]); setSavedError('') }
      if (event === 'PASSWORD_RECOVERY') setPasswordRecovery(true)
      if (event === 'SIGNED_OUT') setPasswordRecovery(false)
    })
    void supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return
      if (!authEventSeen) setSession(data.session)
      setAuthReady(true)
      if (error) setNotice('Could not restore your sign-in. Please sign in again.')
    })
    return () => { active = false; subscription.unsubscribe() }
  }, [])
  useEffect(() => {
    if (!session || !supabase) return
    let active = true
    void (async () => {
      const { data, error } = await supabase.from('saved_scripts').select('id, topic, script, created_at').order('created_at', { ascending: false })
      if (error) throw error
      if (!active) return
      setSaved((data ?? []).map((row: { id: string; topic: string; script: Script; created_at: string }) => ({ id: row.id, topic: row.topic, script: row.script, created: new Date(row.created_at).toLocaleDateString() })))
    })().catch(error => { if (active) setSavedError(error instanceof Error ? error.message : 'Could not load your saved scripts.') })
    return () => { active = false }
  }, [session])
  useEffect(() => {
    let active = true
    loadTrendSignals().then(items => {
      if (!active) return
      setLiveTrends(items)
      setTrendFetchedAt(new Date().toISOString())
      setTrendStatus('live')
    }).catch(() => { if (active) setTrendStatus('error') })
    fetch('/api/health').then(response => response.ok ? response.json() : null).then(data => {
      if (active && data?.aiConfigured) setAiConfigured(true)
    }).catch(() => undefined)
    return () => { active = false }
  }, [])

  const filteredTrends = useMemo(() => liveTrends.filter(item => `${item.title} ${item.category}`.toLowerCase().includes(query.toLowerCase())), [liveTrends, query])

  function openStudio(item?: TrendSignal) {
    if (item) setTopic(item.title)
    setView('Script studio')
    setMobileNav(false)
  }

  async function buildScript() {
    if (!topic.trim()) { setServiceError('Add a topic before generating a script.'); return }
    setBusy('generate'); setServiceError('')
    try {
      let next: Script
      if (aiConfigured && aiConsent) {
        const response = await fetch('/api/generate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ topic, tone, language }) })
        const body = await response.json()
        if (!response.ok) throw new Error(body.error || 'AI generation failed.')
        next = body
        setGenerationMode('gemini')
      } else { next = generateScript(topic, tone, language); setGenerationMode('local') }
      setScript(next); setScoreText([next.hook, ...next.beats, next.cta].join('\n')); setScore(null)
    } catch (error) { setServiceError(error instanceof Error ? error.message : 'Could not generate the script.') }
    finally { setBusy(null) }
  }

  async function scoreCurrentScript() {
    if (!scoreText.trim()) { setServiceError('Write or generate a script before scoring it.'); return }
    setBusy('score'); setServiceError('')
    try {
      if (aiConfigured && aiConsent) {
        const response = await fetch('/api/score', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ script: scoreText }) })
        const body = await response.json()
        if (!response.ok) throw new Error(body.error || 'AI scoring failed.')
        setScore({ ...body, note: 'AI feedback is a writing aid, not a prediction of audience performance.' })
      } else setScore(scoreScript(scoreText))
    } catch (error) { setServiceError(error instanceof Error ? error.message : 'Could not score the script.') }
    finally { setBusy(null) }
  }

  async function saveScript() {
    if (!script || !session || !supabase) return
    setServiceError('')
    const { data, error } = await supabase.from('saved_scripts').insert({ user_id: session.user.id, topic, script }).select('id, topic, script, created_at').single()
    if (error) { setNotice(`Could not save script: ${error.message}`); return }
    const row = data as { id: string; topic: string; script: Script; created_at: string }
    setSaved(current => [{ id: row.id, topic: row.topic, script: row.script, created: new Date(row.created_at).toLocaleDateString() }, ...current])
    setNotice('Script saved to your account')
  }

  async function removeSaved(id: string) {
    if (!supabase) return
    const { error } = await supabase.from('saved_scripts').delete().eq('id', id)
    if (error) { setNotice(`Could not remove script: ${error.message}`); return }
    setSaved(current => current.filter(item => item.id !== id))
  }

  async function signOut() {
    if (!supabase) return
    const { error } = await supabase.auth.signOut()
    if (error) setNotice(`Could not sign out: ${error.message}`)
  }

  async function copyText(text: string) {
    try { await navigator.clipboard.writeText(text); setNotice('Copied to clipboard') } catch { setNotice('Clipboard access is unavailable in this browser') }
  }

  function chooseView(next: View) { setView(next); setMobileNav(false) }

  if (!authReady) return <main className="auth-loading"><div className="brand-mark"><Activity size={19} /></div><p>Checking your TrendReel session…</p></main>
  if (passwordRecovery && supabase) return <PasswordRecoveryScreen client={supabase} onComplete={() => setPasswordRecovery(false)} />
  if (!session) return <AuthScreen client={supabase} />

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNav ? 'sidebar-open' : ''}`}>
        <div className="brand"><div className="brand-mark"><Activity size={19} strokeWidth={2.7} /></div><span>trend<span className="brand-light">reel</span></span><button className="mobile-close icon-button" onClick={() => setMobileNav(false)} aria-label="Close menu"><X size={18} /></button></div>
        <div className="workspace-label">WORKSPACE</div>
        <nav className="main-nav" aria-label="Main navigation">
          {navItems.map(({ label, icon: Icon }) => <button key={label} className={`nav-item ${view === label ? 'active' : ''}`} onClick={() => chooseView(label)}><Icon size={18} strokeWidth={1.9} /><span>{label}</span>{label === 'Saved' && saved.length > 0 && <span className="nav-count">{saved.length}</span>}</button>)}
        </nav>
        <div className="sidebar-bottom">
          <div className="plan-card"><div className="plan-icon"><Sparkles size={16} /></div><div><b>TrendReel studio</b><span>{trendStatus === 'live' ? 'Live signal feed' : trendStatus === 'loading' ? 'Connecting to signals' : 'Signal feed offline'}</span></div><button className="icon-button tiny" aria-label="Workspace details"><MoreHorizontal size={18} /></button><div className="plan-progress"><span /></div><small>{aiConfigured ? 'Gemini available · opt-in' : 'Local scripts · Gemini not connected'}</small></div>
          <button className="profile-button" onClick={() => void signOut()} aria-label={`Sign out ${session.user.email ?? 'account'}`}><div className="avatar">{(session.user.email?.[0] ?? 'U').toUpperCase()}</div><div className="profile-copy"><b>{session.user.email}</b><span>Sign out of TrendReel</span></div><LogOut size={15} className="muted-icon" /></button>
        </div>
      </aside>
      {mobileNav && <button className="scrim" aria-label="Close menu" onClick={() => setMobileNav(false)} />}

      <main className="main-area">
        <header className="topbar">
          <button className="mobile-menu icon-button" onClick={() => setMobileNav(true)} aria-label="Open menu"><Menu size={20} /></button>
          <div className="breadcrumb">Workspace <span>/</span> <b>{view}</b></div>
          <div className="topbar-actions"><label className="searchbox"><Search size={16} /><input value={query} onFocus={() => setView('Trends')} onChange={event => setQuery(event.target.value)} placeholder="Search trends..." aria-label="Search trends" /></label><button className="help-button" title="About TrendReel"><CircleHelp size={18} /></button><div className="avatar avatar-small">Y</div></div>
        </header>

        <div className="page-content">
          {view === 'Overview' && <Overview onOpenStudio={openStudio} onView={chooseView} items={liveTrends} trendStatus={trendStatus} fetchedAt={trendFetchedAt} />}
          {view === 'Trends' && <TrendsPage onOpenStudio={openStudio} items={filteredTrends} status={trendStatus} fetchedAt={trendFetchedAt} onRetry={() => { setTrendStatus('loading'); loadTrendSignals().then(items => { setLiveTrends(items); setTrendFetchedAt(new Date().toISOString()); setTrendStatus('live') }).catch(() => setTrendStatus('error')) }} />}
          {view === 'Script studio' && <Studio topic={topic} setTopic={setTopic} tone={tone} setTone={setTone} language={language} setLanguage={setLanguage} script={script} scoreText={scoreText} setScoreText={setScoreText} score={score} onGenerate={buildScript} onScore={scoreCurrentScript} onSave={saveScript} onCopy={copyText} aiConfigured={aiConfigured} aiConsent={aiConsent} setAiConsent={setAiConsent} generationMode={generationMode} busy={busy} serviceError={serviceError} />}
          {view === 'Templates' && <TemplatesPage filter={templateFilter} setFilter={setTemplateFilter} onUse={name => { setTopic(name); openStudio() }} />}
          {view === 'Saved' && <SavedPage items={saved} error={savedError} onOpen={item => { setTopic(item.topic); setScript(item.script); setScoreText([item.script.hook, ...item.script.beats, item.script.cta].join('\n')); setView('Script studio') }} onRemove={removeSaved} />}
        </div>
        <footer className="footer"><span>TrendReel Studio</span><span><span className="status-dot" /> {trendStatus === 'live' ? 'Hacker News connected' : trendStatus === 'loading' ? 'Loading live signals' : 'Signal feed unavailable'} <span className="footer-sep">·</span> {aiConfigured ? 'Gemini available' : 'Local tools'}</span></footer>
      </main>
      {notice && <div className="toast"><Check size={16} /> {notice}</div>}
    </div>
  )
}

function PageHeading({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description: string; action?: React.ReactNode }) {
  return <div className="page-heading"><div>{eyebrow && <div className="eyebrow">{eyebrow}</div>}<h1>{title}</h1><p>{description}</p></div>{action}</div>
}

function Overview({ onOpenStudio, onView, items, trendStatus, fetchedAt }: { onOpenStudio: (item?: TrendSignal) => void; onView: (view: View) => void; items: TrendSignal[]; trendStatus: string; fetchedAt: string }) {
  return <>
    <div className="welcome-row"><div><div className="eyebrow">YOUR CREATOR DESK</div><h1>Make your next idea <span>unmissable.</span></h1><p>Find a fresh angle, shape a sharper hook, and turn it into a short worth watching.</p></div><button className="button button-primary" onClick={() => onOpenStudio()}><Sparkles size={16} /> Create a script <ArrowRight size={16} /></button></div>
    <div className="prototype-banner"><div className="banner-icon"><Lightbulb size={18} /></div><div><b>{trendStatus === 'live' ? 'Live signals from Hacker News' : trendStatus === 'loading' ? 'Loading live technology signals' : 'Live signal feed unavailable'}</b><p>{trendStatus === 'live' ? `Ranked from current Hacker News top stories${fetchedAt ? ` · refreshed ${new Date(fetchedAt).toLocaleTimeString()}` : ''}. Relevance is based on source ranking, not predicted virality.` : 'TrendReel connects to a public technology news feed. You can retry from the Trends page.'}</p></div><span className="banner-pill">{trendStatus === 'live' ? 'LIVE FEED' : trendStatus.toUpperCase()}</span></div>
    <div className="section-header"><div><h2>Today’s signals <span className="sample-tag">{trendStatus === 'live' ? 'LIVE' : trendStatus.toUpperCase()}</span></h2><p>Current stories to use as a starting point</p></div><button className="text-link" onClick={() => onView('Trends')}>Explore trends <ArrowRight size={15} /></button></div>
    <div className="trend-grid">{items.slice(0, 3).map(item => <TrendCard key={item.id} item={item} onOpen={() => onOpenStudio(item)} />)}{trendStatus === 'loading' && <div className="empty-state">Fetching current stories…</div>}{trendStatus === 'error' && <div className="empty-state">Could not load live signals. Open Trends to retry.</div>}{trendStatus === 'live' && items.length === 0 && <div className="empty-state">No stories available right now.</div>}</div>
    <div className="lower-grid">
      <section className="panel quick-panel"><div className="panel-heading"><div><div className="panel-kicker">YOUR WORKFLOW</div><h2>From signal to story</h2></div><span className="round-icon"><ArrowDownRight size={17} /></span></div><div className="workflow-list"><div className="workflow-step"><span className="step-number">01</span><div className="step-icon lilac"><TrendingUp size={17} /></div><div className="step-copy"><b>Pick a topic</b><span>Choose a signal worth explaining</span></div><button className="step-action" onClick={() => onView('Trends')} aria-label="Go to trends"><ArrowRight size={16} /></button></div><div className="workflow-step"><span className="step-number">02</span><div className="step-icon lemon"><WandSparkles size={17} /></div><div className="step-copy"><b>Shape the story</b><span>Draft a hook, beats and a clear CTA</span></div><button className="step-action" onClick={() => onOpenStudio()} aria-label="Open script studio"><ArrowRight size={16} /></button></div><div className="workflow-step"><span className="step-number">03</span><div className="step-icon rose"><Star size={17} /></div><div className="step-copy"><b>Polish your script</b><span>Check clarity and visual potential</span></div><button className="step-action" onClick={() => onOpenStudio()} aria-label="Score a script"><ArrowRight size={16} /></button></div></div></section>
      <section className="panel pulse-panel"><div className="panel-heading"><div><div className="panel-kicker">STUDIO PULSE</div><h2>Your week at a glance</h2></div><span className="pulse-badge"><span className="pulse-dot" /> Just getting started</span></div><div className="pulse-empty"><div className="pulse-art"><div className="art-ring ring-one" /><div className="art-ring ring-two" /><div className="art-core"><Clapperboard size={23} /></div><span className="art-star star-a">✦</span><span className="art-star star-b">✧</span></div><b>Your next great short starts here</b><p>Generate a draft to start building your creator rhythm.</p><button className="button button-secondary" onClick={() => onOpenStudio()}>Open script studio <ArrowRight size={15} /></button></div></section>
    </div>
    <div className="bottom-note"><span><Clock3 size={14} /> Signal ranks come from Hacker News and do not measure short-form popularity.</span><button onClick={() => onView('Templates')}>Browse creator templates <ArrowRight size={14} /></button></div>
  </>
}

function TrendCard({ item, onOpen }: { item: TrendSignal; onOpen: () => void }) {
  return <article className="trend-card"><div className="trend-card-top"><span className="category-icon green"><Flame size={17} /></span><span className="category-label">{item.category}</span><a className="icon-button card-more" href={item.sourceUrl} target="_blank" rel="noreferrer" aria-label={`Open source for ${item.title}`}><MoreHorizontal size={18} /></a></div><h3>{item.title}</h3><p className="signal-line"><span className="mini-signal" /> #{item.rank} on Hacker News · {item.points} points · {item.comments} comments</p><div className="trend-meter-row"><span>Source rank</span><b>#{item.rank}</b></div><div className="trend-meter"><span style={{ width: `${Math.max(4, 100 - item.rank * 4)}%` }} /></div><div className="trend-card-footer"><a className="source-label" href={item.storyUrl} target="_blank" rel="noreferrer">{item.source} ↗</a><button onClick={onOpen}>Make a script <ArrowRight size={14} /></button></div></article>
}

function TrendsPage({ items, onOpenStudio, status, fetchedAt, onRetry }: { items: TrendSignal[]; onOpenStudio: (item?: TrendSignal) => void; status: string; fetchedAt: string; onRetry: () => void }) {
  return <><PageHeading eyebrow="DISCOVER" title="Trend signals" description="Current Hacker News stories with source links, rank, points, and discussion counts." action={<div className="data-chip"><span /> {status === 'live' ? `Live · ${fetchedAt ? new Date(fetchedAt).toLocaleTimeString() : 'updated now'}` : status}</div>} /><div className="info-strip"><Lightbulb size={17} /><span>This is a technology community signal, not a general social trend or a prediction of virality. Open a source to verify the story.</span></div>{status === 'error' && <button className="button button-secondary" onClick={onRetry}>Retry feed</button>}<div className="trend-list">{items.map(item => <TrendCard key={item.id} item={item} onOpen={() => onOpenStudio(item)} />)}{status === 'loading' && <div className="empty-state">Loading current Hacker News stories…</div>}{status === 'live' && items.length === 0 && <div className="empty-state">No stories match your search. Try another term.</div>}</div></>
}

function Studio({ topic, setTopic, tone, setTone, language, setLanguage, script, scoreText, setScoreText, score, onGenerate, onScore, onSave, onCopy, aiConfigured, aiConsent, setAiConsent, generationMode, busy, serviceError }: { topic: string; setTopic: (value: string) => void; tone: string; setTone: (value: string) => void; language: string; setLanguage: (value: string) => void; script: Script | null; scoreText: string; setScoreText: (value: string) => void; score: Score | null; onGenerate: () => void; onScore: () => void; onSave: () => void; onCopy: (value: string) => void; aiConfigured: boolean; aiConsent: boolean; setAiConsent: (value: boolean) => void; generationMode: string; busy: string | null; serviceError: string }) {
  const compiled = script ? [script.hook, ...script.beats, script.cta, script.hashtags.join(' ')].join('\n\n') : ''
  return <><PageHeading eyebrow="CREATE" title="Script studio" description="Draft a 30–45 second short-form script, then edit and score it." action={<span className="local-chip"><span /> {generationMode === 'gemini' ? 'Gemini generation' : 'Local template mode'}</span>} /><div className="studio-grid"><section className="panel studio-form"><div className="panel-heading"><div><div className="panel-kicker">01 / SET THE DIRECTION</div><h2>What are we making?</h2></div><span className="round-icon"><Settings2 size={17} /></span></div><label className="field-label" htmlFor="topic">Topic or trend</label><div className="input-wrap"><Search size={17} /><input id="topic" value={topic} onChange={event => setTopic(event.target.value)} placeholder="e.g. AI agents for students" /></div><div className="field-help">Use a live signal or enter your own idea.</div><div className="field-row"><div className="field-group"><label className="field-label" htmlFor="tone">Tone</label><div className="select-wrap"><select id="tone" value={tone} onChange={event => setTone(event.target.value)}><option>Curious</option><option>Confident</option><option>Playful</option><option>Friendly</option></select><ChevronDown size={16} /></div></div><div className="field-group"><label className="field-label" htmlFor="language">Language</label><div className="select-wrap"><select id="language" value={language} onChange={event => setLanguage(event.target.value)}><option>Hinglish</option><option>English</option></select><ChevronDown size={16} /></div></div></div><div className="prompt-note"><Sparkles size={16} /><span><b>Designed for 30–45 seconds</b><small>Hook · 3 beats · CTA · hashtags</small></span></div>{aiConfigured ? <label className="consent-row"><input type="checkbox" checked={aiConsent} onChange={event => setAiConsent(event.target.checked)} /><span>Send topic/script to Gemini for generation and scoring. Your API key stays on the server.</span></label> : <p className="private-note">Local template generator is active. Add GEMINI_API_KEY in Vercel to enable AI drafting.</p>}{serviceError && <div className="error-message" role="alert">{serviceError}</div>}<button className="button button-primary generate-button" disabled={busy !== null} onClick={onGenerate}><WandSparkles size={17} /> {busy === 'generate' ? 'Generating…' : 'Generate script'} <ArrowRight size={16} /></button>{!aiConsent && <p className="private-note">Your topic stays in this browser while using local generation.</p>}</section>
    <section className="panel output-panel"><div className="output-top"><div><div className="panel-kicker">02 / YOUR DRAFT</div><h2>{script ? 'A first take' : 'Your script will appear here'}</h2></div>{script && <div className="draft-badge"><span /> Draft ready</div>}</div>{script ? <><div className="script-structure"><div className="script-part"><span className="part-label"><span className="part-dot hook-dot" /> THE HOOK <span className="time-label">0–3 sec</span></span><p className="hook-copy">{script.hook}</p></div><div className="script-part"><span className="part-label"><span className="part-dot beats-dot" /> STORY BEATS <span className="time-label">3–30 sec</span></span><ol className="beats-list">{script.beats.map((beat, index) => <li key={beat}><span>{String(index + 1).padStart(2, '0')}</span>{beat}</li>)}</ol></div><div className="script-part cta-part"><span className="part-label"><span className="part-dot cta-dot" /> CALL TO ACTION</span><p>{script.cta}</p></div><div className="hashtags">{script.hashtags.map(tag => <span key={tag}>{tag}</span>)}</div></div><div className="output-actions"><button className="button button-primary" onClick={onSave}><Bookmark size={15} /> Save draft</button><button className="button button-secondary" onClick={() => onCopy(compiled)}><Copy size={15} /> Copy script</button><button className="icon-button refresh-button" onClick={onGenerate} title="Generate another take"><Activity size={17} /></button></div></> : <div className="output-placeholder"><div className="placeholder-illustration"><div className="placeholder-glow" /><div className="placeholder-card card-back" /><div className="placeholder-card card-front"><span /><i /><i /><i /></div><div className="placeholder-spark">✦</div></div><b>A blank page is full of possibility.</b><p>Set a topic and generate a structured first draft in seconds.</p><div className="placeholder-steps"><span><i>1</i> Choose a topic</span><ArrowRight size={13} /><span><i>2</i> Generate</span><ArrowRight size={13} /><span><i>3</i> Refine</span></div></div>}</section></div>
    <section className="panel score-panel"><div className="score-editor"><div className="score-header"><div><div className="panel-kicker">03 / QUALITY CHECK</div><h2>Give your script a quick gut-check</h2></div><button className="button button-secondary score-button" disabled={busy !== null} onClick={onScore}><Star size={15} /> {busy === 'score' ? 'Scoring…' : 'Score script'}</button></div><label htmlFor="score-text" className="visually-hidden">Script text to score</label><textarea id="score-text" value={scoreText} onChange={event => setScoreText(event.target.value)} placeholder="Paste or write a script to score it on hook, clarity, visual potential and audience fit…" />{score && <div className="score-result"><div className="score-total"><span>{score.provider ? `${score.provider.toUpperCase()} RUBRIC` : 'LOCAL HEURISTIC SCORE'}</span><b>{score.total}<small>/10</small></b><p>{score.note}</p></div><div className="score-bars">{([['Hook', score.hook], ['Clarity', score.clarity], ['Visual potential', score.visual], ['Audience fit', score.audience]] as [string, number][]).map(([label, value]) => <div className="score-bar-row" key={label}><span>{label}</span><div className="score-bar"><i style={{ width: `${value * 10}%` }} /></div><b>{value}</b></div>)}</div>{score.reasons?.length ? <ul className="score-reasons">{score.reasons.map(reason => <li key={reason}>{reason}</li>)}</ul> : null}</div>}<p className="score-disclaimer">AI feedback is a writing aid, not a prediction of audience performance. Local scoring uses simple heuristics.</p></div></section>
  </>
}

function TemplatesPage({ filter, setFilter, onUse }: { filter: string; setFilter: (value: string) => void; onUse: (name: string) => void }) {
  const categories = ['All', 'Explainer', 'Quick list', 'How-to']
  const results = filter === 'All' ? templates : templates.filter(template => template.type === filter)
  return <><PageHeading eyebrow="LIBRARY" title="Creator templates" description="Repeatable story shapes to make a good idea easier to script." /><div className="filter-tabs">{categories.map(category => <button key={category} onClick={() => setFilter(category)} className={filter === category ? 'selected' : ''}>{category}</button>)}</div><div className="template-grid">{results.map((template, index) => <article className="template-card" key={template.id}><div className={`template-cover cover-${index + 1}`}><div className="cover-top"><span className="cover-brand">TR / FORMAT {String(index + 1).padStart(2, '0')}</span><span className="cover-duration"><Clock3 size={12} /> {template.duration}</span></div><div className="cover-quote">“{template.hook.replace('{topic}', 'the big idea').replace('{myth}', 'it’s too complicated')}”</div><div className="cover-bottom"><span className="cover-play"><Play size={13} fill="currentColor" /></span><span>SHORT-FORM STORY</span><span>9:16</span></div></div><div className="template-info"><div><span className="template-type">{template.type}</span><h3>{template.name}</h3></div><span className="template-rating"><Star size={13} fill="currentColor" /> {template.score}</span></div><p className="template-description">{template.beats.join(' · ')}</p><button className="template-use" onClick={() => onUse(template.name)}>Use this structure <ArrowRight size={15} /></button></article>)}</div></>
}

function SavedPage({ items, error, onOpen, onRemove }: { items: SavedScript[]; error: string; onOpen: (item: SavedScript) => void; onRemove: (id: string) => void }) {
  return <><PageHeading eyebrow="YOUR LIBRARY" title="Saved scripts" description="Your drafts are attached to your account and available when you sign in on another device." />{error && <div className="error-message" role="alert">Could not load account scripts: {error}. Check that the saved-scripts database migration has been applied.</div>}{items.length ? <div className="saved-list">{items.map(item => <article className="saved-card" key={item.id}><div className="saved-icon"><Bookmark size={18} /></div><div className="saved-copy"><span>{item.created}</span><h3>{item.topic}</h3><p>{item.script.hook}</p></div><button className="button button-secondary" onClick={() => onOpen(item)}>Open draft <ArrowRight size={14} /></button><button className="icon-button" onClick={() => void onRemove(item.id)} aria-label="Remove saved script"><X size={17} /></button></article>)}</div> : !error && <div className="saved-empty panel"><div className="saved-empty-icon"><Bookmark size={24} /></div><h2>Your saved scripts will live here</h2><p>Build a draft in the script studio, then save it to this account.</p></div>}</>
}

export default App
