import { useEffect, useMemo, useState } from 'react'
import { Activity, ArrowDownRight, ArrowRight, Bookmark, Check, ChevronDown, CircleHelp, Clapperboard, Clock3, Copy, Flame, LayoutDashboard, Lightbulb, Menu, MoreHorizontal, Play, Search, Settings2, Sparkles, Star, TrendingUp, WandSparkles, X } from 'lucide-react'
import { generateScript, scoreScript, templates, trends, type Score, type Script, type Trend } from './lib'
import './App.css'

type View = 'Overview' | 'Trends' | 'Script studio' | 'Templates' | 'Saved'
type SavedScript = { id: string; topic: string; created: string; script: Script }

const navItems: { label: View; icon: typeof LayoutDashboard }[] = [
  { label: 'Overview', icon: LayoutDashboard }, { label: 'Trends', icon: TrendingUp },
  { label: 'Script studio', icon: WandSparkles }, { label: 'Templates', icon: Clapperboard }, { label: 'Saved', icon: Bookmark },
]

function loadSaved(): SavedScript[] {
  try { return JSON.parse(localStorage.getItem('trendreel:saved') ?? '[]') as SavedScript[] } catch { return [] }
}

function App() {
  const [view, setView] = useState<View>('Overview')
  const [topic, setTopic] = useState(trends[0].title)
  const [tone, setTone] = useState('Curious')
  const [language, setLanguage] = useState('Hinglish')
  const [script, setScript] = useState<Script | null>(null)
  const [scoreText, setScoreText] = useState('')
  const [score, setScore] = useState<Score | null>(null)
  const [saved, setSaved] = useState<SavedScript[]>(loadSaved)
  const [notice, setNotice] = useState('')
  const [mobileNav, setMobileNav] = useState(false)
  const [query, setQuery] = useState('')
  const [templateFilter, setTemplateFilter] = useState('All')

  useEffect(() => { localStorage.setItem('trendreel:saved', JSON.stringify(saved)) }, [saved])
  useEffect(() => { if (!notice) return; const timer = window.setTimeout(() => setNotice(''), 2500); return () => window.clearTimeout(timer) }, [notice])

  const filteredTrends = useMemo(() => trends.filter(item => `${item.title} ${item.category}`.toLowerCase().includes(query.toLowerCase())), [query])

  function openStudio(item?: Trend) {
    if (item) setTopic(item.title)
    setView('Script studio')
    setMobileNav(false)
  }

  function buildScript() {
    const next = generateScript(topic, tone, language)
    setScript(next)
    setScoreText([next.hook, ...next.beats, next.cta].join('\n'))
    setScore(null)
  }

  function saveScript() {
    if (!script) return
    setSaved(current => [{ id: crypto.randomUUID(), topic, created: new Date().toLocaleDateString(), script }, ...current])
    setNotice('Script saved to your library')
  }

  async function copyText(text: string) {
    try { await navigator.clipboard.writeText(text); setNotice('Copied to clipboard') } catch { setNotice('Clipboard access is unavailable in this browser') }
  }

  function chooseView(next: View) { setView(next); setMobileNav(false) }

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNav ? 'sidebar-open' : ''}`}>
        <div className="brand"><div className="brand-mark"><Activity size={19} strokeWidth={2.7} /></div><span>trend<span className="brand-light">reel</span></span><button className="mobile-close icon-button" onClick={() => setMobileNav(false)} aria-label="Close menu"><X size={18} /></button></div>
        <div className="workspace-label">WORKSPACE</div>
        <nav className="main-nav" aria-label="Main navigation">
          {navItems.map(({ label, icon: Icon }) => <button key={label} className={`nav-item ${view === label ? 'active' : ''}`} onClick={() => chooseView(label)}><Icon size={18} strokeWidth={1.9} /><span>{label}</span>{label === 'Saved' && saved.length > 0 && <span className="nav-count">{saved.length}</span>}</button>)}
        </nav>
        <div className="sidebar-bottom">
          <div className="plan-card"><div className="plan-icon"><Sparkles size={16} /></div><div><b>Creator workspace</b><span>Prototype mode</span></div><button className="icon-button tiny" aria-label="Workspace details"><MoreHorizontal size={18} /></button><div className="plan-progress"><span /></div><small>Local tools · no AI key connected</small></div>
          <button className="profile-button"><div className="avatar">Y</div><div className="profile-copy"><b>Yaseen</b><span>Personal workspace</span></div><ChevronDown size={16} className="muted-icon" /></button>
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
          {view === 'Overview' && <Overview onOpenStudio={openStudio} onView={chooseView} />}
          {view === 'Trends' && <TrendsPage onOpenStudio={openStudio} items={filteredTrends} />}
          {view === 'Script studio' && <Studio topic={topic} setTopic={setTopic} tone={tone} setTone={setTone} language={language} setLanguage={setLanguage} script={script} scoreText={scoreText} setScoreText={setScoreText} score={score} onGenerate={buildScript} onScore={() => setScore(scoreScript(scoreText))} onSave={saveScript} onCopy={copyText} />}
          {view === 'Templates' && <TemplatesPage filter={templateFilter} setFilter={setTemplateFilter} onUse={name => { setTopic(name); openStudio() }} />}
          {view === 'Saved' && <SavedPage items={saved} onOpen={item => { setTopic(item.topic); setScript(item.script); setScoreText([item.script.hook, ...item.script.beats, item.script.cta].join('\n')); setView('Script studio') }} onRemove={id => setSaved(current => current.filter(item => item.id !== id))} />}
        </div>
        <footer className="footer"><span>TrendReel Studio</span><span><span className="status-dot" /> Prototype online <span className="footer-sep">·</span> Sample data</span></footer>
      </main>
      {notice && <div className="toast"><Check size={16} /> {notice}</div>}
    </div>
  )
}

function PageHeading({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description: string; action?: React.ReactNode }) {
  return <div className="page-heading"><div>{eyebrow && <div className="eyebrow">{eyebrow}</div>}<h1>{title}</h1><p>{description}</p></div>{action}</div>
}

function Overview({ onOpenStudio, onView }: { onOpenStudio: (item?: Trend) => void; onView: (view: View) => void }) {
  return <>
    <div className="welcome-row"><div><div className="eyebrow">YOUR CREATOR DESK</div><h1>Make your next idea <span>unmissable.</span></h1><p>Find a fresh angle, shape a sharper hook, and turn it into a short worth watching.</p></div><button className="button button-primary" onClick={() => onOpenStudio()}><Sparkles size={16} /> Create a script <ArrowRight size={16} /></button></div>
    <div className="prototype-banner"><div className="banner-icon"><Lightbulb size={18} /></div><div><b>You’re exploring the TrendReel prototype</b><p>Trend examples are sample data. Script generation and scoring run locally in your browser; no content is sent to an AI service.</p></div><span className="banner-pill">LOCAL MODE</span></div>
    <div className="section-header"><div><h2>Today’s signals <span className="sample-tag">SAMPLE</span></h2><p>Starting points for your next short-form video</p></div><button className="text-link" onClick={() => onView('Trends')}>Explore trends <ArrowRight size={15} /></button></div>
    <div className="trend-grid">{trends.slice(0, 3).map(item => <TrendCard key={item.id} item={item} onOpen={() => onOpenStudio(item)} />)}</div>
    <div className="lower-grid">
      <section className="panel quick-panel"><div className="panel-heading"><div><div className="panel-kicker">YOUR WORKFLOW</div><h2>From signal to story</h2></div><span className="round-icon"><ArrowDownRight size={17} /></span></div><div className="workflow-list"><div className="workflow-step"><span className="step-number">01</span><div className="step-icon lilac"><TrendingUp size={17} /></div><div className="step-copy"><b>Pick a topic</b><span>Choose a signal worth explaining</span></div><button className="step-action" onClick={() => onView('Trends')} aria-label="Go to trends"><ArrowRight size={16} /></button></div><div className="workflow-step"><span className="step-number">02</span><div className="step-icon lemon"><WandSparkles size={17} /></div><div className="step-copy"><b>Shape the story</b><span>Draft a hook, beats and a clear CTA</span></div><button className="step-action" onClick={() => onOpenStudio()} aria-label="Open script studio"><ArrowRight size={16} /></button></div><div className="workflow-step"><span className="step-number">03</span><div className="step-icon rose"><Star size={17} /></div><div className="step-copy"><b>Polish your script</b><span>Check clarity and visual potential</span></div><button className="step-action" onClick={() => onOpenStudio()} aria-label="Score a script"><ArrowRight size={16} /></button></div></div></section>
      <section className="panel pulse-panel"><div className="panel-heading"><div><div className="panel-kicker">STUDIO PULSE</div><h2>Your week at a glance</h2></div><span className="pulse-badge"><span className="pulse-dot" /> Just getting started</span></div><div className="pulse-empty"><div className="pulse-art"><div className="art-ring ring-one" /><div className="art-ring ring-two" /><div className="art-core"><Clapperboard size={23} /></div><span className="art-star star-a">✦</span><span className="art-star star-b">✧</span></div><b>Your next great short starts here</b><p>Generate a draft to start building your creator rhythm.</p><button className="button button-secondary" onClick={() => onOpenStudio()}>Open script studio <ArrowRight size={15} /></button></div></section>
    </div>
    <div className="bottom-note"><span><Clock3 size={14} /> Trends shown are illustrative sample topics.</span><button onClick={() => onView('Templates')}>Browse creator templates <ArrowRight size={14} /></button></div>
  </>
}

function TrendCard({ item, onOpen }: { item: Trend; onOpen: () => void }) {
  return <article className="trend-card"><div className="trend-card-top"><span className={`category-icon ${item.color}`}><Flame size={17} /></span><span className="category-label">{item.category}</span><button className="icon-button card-more" aria-label={`More about ${item.title}`}><MoreHorizontal size={18} /></button></div><h3>{item.title}</h3><p className="signal-line"><span className="mini-signal" /> {item.signal}</p><div className="trend-meter-row"><span>Momentum signal</span><b>{item.momentum}<small>/100</small></b></div><div className="trend-meter"><span style={{ width: `${item.momentum}%` }} /></div><div className="trend-card-footer"><span className="source-label">{item.source}</span><button onClick={onOpen}>Make a script <ArrowRight size={14} /></button></div></article>
}

function TrendsPage({ items, onOpenStudio }: { items: Trend[]; onOpenStudio: (item?: Trend) => void }) {
  return <><PageHeading eyebrow="DISCOVER" title="Trend signals" description="Explore sample topics and turn one into a script angle." action={<div className="data-chip"><span /> Sample dataset</div>} /><div className="info-strip"><Lightbulb size={17} /><span>These are illustrative examples, not live trends. Source connectors will be added in a later release.</span></div><div className="trend-list">{items.map(item => <TrendCard key={item.id} item={item} onOpen={() => onOpenStudio(item)} />)}{items.length === 0 && <div className="empty-state">No sample topics match your search. Try a different search.</div>}</div></>
}

function Studio({ topic, setTopic, tone, setTone, language, setLanguage, script, scoreText, setScoreText, score, onGenerate, onScore, onSave, onCopy }: { topic: string; setTopic: (value: string) => void; tone: string; setTone: (value: string) => void; language: string; setLanguage: (value: string) => void; script: Script | null; scoreText: string; setScoreText: (value: string) => void; score: Score | null; onGenerate: () => void; onScore: () => void; onSave: () => void; onCopy: (value: string) => void }) {
  const compiled = script ? [script.hook, ...script.beats, script.cta, script.hashtags.join(' ')].join('\n\n') : ''
  return <><PageHeading eyebrow="CREATE" title="Script studio" description="Turn a topic into a punchy, structured short-form script." action={<span className="local-chip"><span /> Local generation</span>} /><div className="studio-grid"><section className="panel studio-form"><div className="panel-heading"><div><div className="panel-kicker">01 / SET THE DIRECTION</div><h2>What are we making?</h2></div><span className="round-icon"><Settings2 size={17} /></span></div><label className="field-label" htmlFor="topic">Topic or trend</label><div className="input-wrap"><Search size={17} /><input id="topic" value={topic} onChange={event => setTopic(event.target.value)} placeholder="e.g. AI agents for students" /></div><div className="field-help">Choose a sample signal or add your own topic.</div><div className="field-row"><div className="field-group"><label className="field-label" htmlFor="tone">Tone</label><div className="select-wrap"><select id="tone" value={tone} onChange={event => setTone(event.target.value)}><option>Curious</option><option>Confident</option><option>Playful</option><option>Friendly</option></select><ChevronDown size={16} /></div></div><div className="field-group"><label className="field-label" htmlFor="language">Language</label><div className="select-wrap"><select id="language" value={language} onChange={event => setLanguage(event.target.value)}><option>Hinglish</option><option>English</option></select><ChevronDown size={16} /></div></div></div><div className="prompt-note"><Sparkles size={16} /><span><b>Designed for 30–45 seconds</b><small>Hook · 3 beats · CTA · hashtags</small></span></div><button className="button button-primary generate-button" onClick={onGenerate}><WandSparkles size={17} /> Generate script <ArrowRight size={16} /></button><p className="private-note">Runs in this browser. Your topic is not sent anywhere.</p></section>
    <section className="panel output-panel"><div className="output-top"><div><div className="panel-kicker">02 / YOUR DRAFT</div><h2>{script ? 'A first take' : 'Your script will appear here'}</h2></div>{script && <div className="draft-badge"><span /> Draft ready</div>}</div>{script ? <><div className="script-structure"><div className="script-part"><span className="part-label"><span className="part-dot hook-dot" /> THE HOOK <span className="time-label">0–3 sec</span></span><p className="hook-copy">{script.hook}</p></div><div className="script-part"><span className="part-label"><span className="part-dot beats-dot" /> STORY BEATS <span className="time-label">3–30 sec</span></span><ol className="beats-list">{script.beats.map((beat, index) => <li key={beat}><span>{String(index + 1).padStart(2, '0')}</span>{beat}</li>)}</ol></div><div className="script-part cta-part"><span className="part-label"><span className="part-dot cta-dot" /> CALL TO ACTION</span><p>{script.cta}</p></div><div className="hashtags">{script.hashtags.map(tag => <span key={tag}>{tag}</span>)}</div></div><div className="output-actions"><button className="button button-primary" onClick={onSave}><Bookmark size={15} /> Save draft</button><button className="button button-secondary" onClick={() => onCopy(compiled)}><Copy size={15} /> Copy script</button><button className="icon-button refresh-button" onClick={onGenerate} title="Generate another take"><Activity size={17} /></button></div></> : <div className="output-placeholder"><div className="placeholder-illustration"><div className="placeholder-glow" /><div className="placeholder-card card-back" /><div className="placeholder-card card-front"><span /><i /><i /><i /></div><div className="placeholder-spark">✦</div></div><b>A blank page is full of possibility.</b><p>Set a topic and generate a structured first draft in seconds.</p><div className="placeholder-steps"><span><i>1</i> Choose a topic</span><ArrowRight size={13} /><span><i>2</i> Generate</span><ArrowRight size={13} /><span><i>3</i> Refine</span></div></div>}</section></div>
    <section className="panel score-panel"><div className="score-editor"><div className="score-header"><div><div className="panel-kicker">03 / QUALITY CHECK</div><h2>Give your script a quick gut-check</h2></div><button className="button button-secondary score-button" onClick={onScore}><Star size={15} /> Score script</button></div><label htmlFor="score-text" className="visually-hidden">Script text to score</label><textarea id="score-text" value={scoreText} onChange={event => setScoreText(event.target.value)} placeholder="Paste or write a script to score it on hook, clarity, visual potential and audience fit…" />{score && <div className="score-result"><div className="score-total"><span>LOCAL HEURISTIC SCORE</span><b>{score.total}<small>/10</small></b><p>{score.note}</p></div><div className="score-bars">{([['Hook', score.hook], ['Clarity', score.clarity], ['Visual potential', score.visual], ['Audience fit', score.audience]] as [string, number][]).map(([label, value]) => <div className="score-bar-row" key={label}><span>{label}</span><div className="score-bar"><i style={{ width: `${value * 10}%` }} /></div><b>{value}</b></div>)}</div></div>}<p className="score-disclaimer">Scores are simple local heuristics, not an AI evaluation or prediction of video performance.</p></div></section>
  </>
}

function TemplatesPage({ filter, setFilter, onUse }: { filter: string; setFilter: (value: string) => void; onUse: (name: string) => void }) {
  const categories = ['All', 'Explainer', 'Quick list', 'How-to']
  const results = filter === 'All' ? templates : templates.filter(template => template.type === filter)
  return <><PageHeading eyebrow="LIBRARY" title="Creator templates" description="Repeatable story shapes to make a good idea easier to script." /><div className="filter-tabs">{categories.map(category => <button key={category} onClick={() => setFilter(category)} className={filter === category ? 'selected' : ''}>{category}</button>)}</div><div className="template-grid">{results.map((template, index) => <article className="template-card" key={template.id}><div className={`template-cover cover-${index + 1}`}><div className="cover-top"><span className="cover-brand">TR / FORMAT {String(index + 1).padStart(2, '0')}</span><span className="cover-duration"><Clock3 size={12} /> {template.duration}</span></div><div className="cover-quote">“{template.hook.replace('{topic}', 'the big idea').replace('{myth}', 'it’s too complicated')}”</div><div className="cover-bottom"><span className="cover-play"><Play size={13} fill="currentColor" /></span><span>SHORT-FORM STORY</span><span>9:16</span></div></div><div className="template-info"><div><span className="template-type">{template.type}</span><h3>{template.name}</h3></div><span className="template-rating"><Star size={13} fill="currentColor" /> {template.score}</span></div><p className="template-description">{template.beats.join(' · ')}</p><button className="template-use" onClick={() => onUse(template.name)}>Use this structure <ArrowRight size={15} /></button></article>)}</div></>
}

function SavedPage({ items, onOpen, onRemove }: { items: SavedScript[]; onOpen: (item: SavedScript) => void; onRemove: (id: string) => void }) {
  return <><PageHeading eyebrow="YOUR LIBRARY" title="Saved scripts" description="Your drafts are saved in this browser on this device." />{items.length ? <div className="saved-list">{items.map(item => <article className="saved-card" key={item.id}><div className="saved-icon"><Bookmark size={18} /></div><div className="saved-copy"><span>{item.created}</span><h3>{item.topic}</h3><p>{item.script.hook}</p></div><button className="button button-secondary" onClick={() => onOpen(item)}>Open draft <ArrowRight size={14} /></button><button className="icon-button" onClick={() => onRemove(item.id)} aria-label="Remove saved script"><X size={17} /></button></article>)}</div> : <div className="saved-empty panel"><div className="saved-empty-icon"><Bookmark size={24} /></div><h2>Your saved scripts will live here</h2><p>Build a draft in the script studio, then save it for later. Saved items stay in this browser.</p></div>}</>
}

export default App
