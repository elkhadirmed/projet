import { useMemo, useState, useEffect } from 'react'
import {
  ResponsiveContainer, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, Cell,
  PieChart, Pie,
} from 'recharts'
import './App.css'

/* ── Constants ─────────────────────────────────────────────────────────── */
const CATEGORIES = [
  { key: 'OFFICIER',         label: 'Officier',         color: '#4f86c6' },
  { key: 'OFFICIER_DU_RANG', label: 'Officier du Rang', color: '#3aafa9' },
  { key: 'EODR',             label: 'EODR',             color: '#9b6dde' },
]

const LEGACY   = { CAT1: 'OFFICIER', CAT2: 'OFFICIER_DU_RANG', BE: 'EODR' }
const normalize = cat => LEGACY[cat] || cat

const PALETTE = [
  '#4f86c6','#3aafa9','#9b6dde','#e8836a','#5cb85c','#f0ad4e',
  '#d9534f','#5bc0de','#aa66cc','#88c0d0','#a3be8c','#ebcb8b',
]

/* ── Chart tooltips ────────────────────────────────────────────────────── */
const BarTip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="chart-tooltip">
      <p className="chart-tooltip-label">{label}</p>
      {payload.map(p => (
        <p key={p.dataKey} className="chart-tooltip-row">
          <span className="chart-tooltip-dot" style={{ background: p.fill }} />
          {p.value} étudiant{p.value !== 1 ? 's' : ''}
        </p>
      ))}
    </div>
  )
}

const PieTip = ({ active, payload }) => {
  if (!active || !payload?.length) return null
  const { name, value, payload: inner } = payload[0]
  return (
    <div className="chart-tooltip">
      <p className="chart-tooltip-row">
        <span className="chart-tooltip-dot" style={{ background: inner.fill }} />
        {name}: <strong style={{ marginLeft: 4 }}>{value}</strong>
      </p>
    </div>
  )
}

const DurTip = ({ active, payload }) => {
  if (!active || !payload?.length) return null
  const { name, value, payload: inner } = payload[0]
  return (
    <div className="chart-tooltip">
      <p className="chart-tooltip-label">{name}</p>
      <p className="chart-tooltip-row">
        <span className="chart-tooltip-dot" style={{ background: inner.fill }} />
        {value} semaine{value !== 1 ? 's' : ''}
      </p>
      <p className="chart-tooltip-row" style={{ fontSize: '0.75rem', opacity: 0.7 }}>{inner.category}</p>
    </div>
  )
}

const PieLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent }) => {
  if (percent < 0.06) return null
  const R = Math.PI / 180
  const r = innerRadius + (outerRadius - innerRadius) * 0.5
  return (
    <text x={cx + r * Math.cos(-midAngle * R)} y={cy + r * Math.sin(-midAngle * R)}
      fill="#fff" textAnchor="middle" dominantBaseline="central" fontSize={12} fontWeight={700}>
      {`${(percent * 100).toFixed(0)}%`}
    </text>
  )
}

/* ── InsertionPanel (top-level — owns its own state so typing never triggers App re-render) ── */
function InsertionPanel({ stageCatalog, stageStats, categoryTotals, saveCatalog, saveStats, updateCount, updateDuration, removeStage }) {
  const [insCat,      setInsCat]      = useState('OFFICIER')
  const [insName,     setInsName]     = useState('')
  const [insCount,    setInsCount]    = useState('')
  const [insDuration, setInsDuration] = useState('')
  const [insError,    setInsError]    = useState('')

  const insList  = stageCatalog[insCat] || []
  const insTotal = categoryTotals[insCat] || 0

  const handleInsAdd = () => {
    const name     = insName.trim()
    const count    = parseInt(insCount, 10)
    const duration = parseInt(insDuration, 10)
    if (!name) { setInsError('Le nom du stage est requis.'); return }
    if (insList.some(s => s.toLowerCase() === name.toLowerCase())) {
      setInsError('Ce stage existe déjà dans cette catégorie.'); return
    }
    const validCount    = (!insCount    || isNaN(count)    || count    < 0) ? 0 : count
    const validDuration = (!insDuration || isNaN(duration) || duration < 0) ? 0 : duration
    saveCatalog({ ...stageCatalog, [insCat]: [...insList, name] })
    saveStats([...stageStats, { id: Date.now(), stage: name, category: insCat, count: validCount, duration: validDuration }])
    setInsName('')
    setInsCount('')
    setInsDuration('')
    setInsError('')
  }

  return (
    <div>
      <div className="section-header">
        <div>
          <div className="section-title">Insertion des Données</div>
          <div className="section-sub">Saisir les noms et effectifs des stages par catégorie</div>
        </div>
      </div>

      <div className="cat-tabs">
        {CATEGORIES.map(c => (
          <button key={c.key}
            className={`cat-tab ${insCat === c.key ? 'active' : ''}`}
            style={{ '--tab-color': c.color }}
            onClick={() => { setInsCat(c.key); setInsError('') }}>
            <span className="cat-tab-dot" style={{ background: c.color }} />
            {c.label}
            <span className="cat-tab-count">{stageCatalog[c.key]?.length || 0}</span>
          </button>
        ))}
      </div>

      <div className="ins-panel">
        <div className="ins-panel-header">
          <span>{CATEGORIES.find(c => c.key === insCat)?.label}</span>
          <span className="ins-panel-meta">{insList.length} stage{insList.length !== 1 ? 's' : ''} · {insTotal} étudiant{insTotal !== 1 ? 's' : ''}</span>
        </div>

        <div className="ins-thead">
          <div>Nom du stage</div>
          <div>Étudiants</div>
          <div>Durée (sem.)</div>
          <div />
        </div>

        {insList.length === 0
          ? <p className="ins-empty">Aucun stage. Utilisez la ligne ci-dessous pour en ajouter.</p>
          : insList.map(stage => {
              const entry    = stageStats.find(i => i.category === insCat && i.stage === stage)
              const count    = entry?.count    ?? 0
              const duration = entry?.duration ?? 0
              return (
                <div key={stage} className="ins-row">
                  <div className="ins-stage-name">{stage}</div>
                  <input className="ins-count" type="number" min="0" value={count}
                    onChange={e => updateCount(insCat, stage, e.target.value)} />
                  <input className="ins-count" type="number" min="0" value={duration}
                    onChange={e => updateDuration(insCat, stage, e.target.value)} />
                  <button className="ins-remove" onClick={() => removeStage(insCat, stage)}>
                    Supprimer
                  </button>
                </div>
              )
            })
        }

        <div className="ins-new-row">
          <input className="ins-name" type="text"
            placeholder="Nom du nouveau stage…"
            value={insName}
            onChange={e => { setInsName(e.target.value); if (insError) setInsError('') }}
            onKeyDown={e => e.key === 'Enter' && handleInsAdd()} />
          <input className="ins-count" type="number" min="0"
            placeholder="0"
            value={insCount}
            onChange={e => { setInsCount(e.target.value); if (insError) setInsError('') }}
            onKeyDown={e => e.key === 'Enter' && handleInsAdd()} />
          <input className="ins-count" type="number" min="0"
            placeholder="0"
            value={insDuration}
            onChange={e => { setInsDuration(e.target.value); if (insError) setInsError('') }}
            onKeyDown={e => e.key === 'Enter' && handleInsAdd()} />
          <button className="ins-add-btn" onClick={handleInsAdd}>
            Ajouter
          </button>
        </div>

        {insError && <p className="ins-error">{insError}</p>}
      </div>
    </div>
  )
}

/* ── StageTable (top-level so React never remounts it on parent re-render) ── */
function StageTable({ stageCatalog, stageStats, categoryTotals, addInputs, setAddInputs, onUpdateCount, onUpdateDuration, onRemoveStage, onAddStage }) {
  return (
    <div className="stage-table-wrap">
      {CATEGORIES.map(cat => {
        const stageList = stageCatalog[cat.key] || []
        const total     = categoryTotals[cat.key]
        return (
          <div key={cat.key} className="stage-category-block">
            <div className="stage-cat-header">
              <div className="stage-cat-title">
                <span className="cat-dot" style={{ background: cat.color }} />
                {cat.label}
              </div>
              <div className="stage-cat-meta">
                {stageList.length} stage{stageList.length !== 1 ? 's' : ''} &bull; {total} étudiant{total !== 1 ? 's' : ''}
              </div>
            </div>

            {stageList.length === 0
              ? <p className="stage-empty">Aucun stage dans cette catégorie.</p>
              : stageList.map(stage => {
                  const entry    = stageStats.find(i => i.category === cat.key && i.stage === stage)
                  const count    = entry?.count    ?? 0
                  const duration = entry?.duration ?? 0
                  return (
                    <div key={stage} className="stage-row">
                      <div className="stage-name">{stage}</div>
                      <div className="count-cell">
                        <input className="count-input" type="number" min="0" value={count}
                          onChange={e => onUpdateCount(cat.key, stage, e.target.value)} />
                        <span className="count-label">étudiants</span>
                      </div>
                      <div className="count-cell">
                        <input className="count-input" type="number" min="0" value={duration}
                          onChange={e => onUpdateDuration(cat.key, stage, e.target.value)} />
                        <span className="count-label">sem.</span>
                      </div>
                      <div className="stage-actions">
                        <button className="btn-icon btn-icon--danger"
                          onClick={() => onRemoveStage(cat.key, stage)}>
                          Supprimer
                        </button>
                      </div>
                    </div>
                  )
                })
            }

            <div className="add-stage-inline">
              <input className="add-stage-input" type="text"
                placeholder="Nouveau stage…"
                value={addInputs[cat.key]}
                onChange={e => setAddInputs(prev => ({ ...prev, [cat.key]: e.target.value }))}
                onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); onAddStage(cat.key, addInputs[cat.key]) } }}
              />
              <button className="btn btn-primary btn-sm"
                onClick={() => onAddStage(cat.key, addInputs[cat.key])}>
                Ajouter
              </button>
            </div>
          </div>
        )
      })}
    </div>
  )
}

/* ── App ───────────────────────────────────────────────────────────────── */
export default function App() {
  const [darkMode,   setDarkMode]   = useState(true)
  const [activeMenu, setActiveMenu] = useState('dashboard')

  /* ── Data state ─────────────────────────────────────────────────────── */
  const [stageStats, setStageStats] = useState(() => {
    try {
      const raw = JSON.parse(localStorage.getItem('stageStats') || '[]')
      if (!Array.isArray(raw)) return []
      return raw.map(item => {
        const category = normalize(item.category)
        const stage    = item.stage || item.name || ''
        const count    = Number(item.count)
        if (!category || !stage || !Number.isFinite(count)) return null
        return { id: item.id || Date.now() + Math.random(), category, stage, count }
      }).filter(Boolean)
    } catch { return [] }
  })

  const [stageCatalog, setStageCatalog] = useState(() => {
    const inf = { OFFICIER: [], OFFICIER_DU_RANG: [], EODR: [] }
    // will be populated after stageStats initialises — handled below
    return inf
  })

  // Populate catalog from stageStats on first render
  useEffect(() => {
    const inf = { OFFICIER: [], OFFICIER_DU_RANG: [], EODR: [] }
    stageStats.forEach(({ category, stage }) => {
      if (inf[category] && !inf[category].includes(stage)) inf[category].push(stage)
    })
    try {
      const raw = JSON.parse(localStorage.getItem('stageCatalog') || '{}')
      setStageCatalog({
        OFFICIER:         Array.isArray(raw.OFFICIER)         ? [...new Set([...raw.OFFICIER,         ...inf.OFFICIER])]         : inf.OFFICIER,
        OFFICIER_DU_RANG: Array.isArray(raw.OFFICIER_DU_RANG) ? [...new Set([...raw.OFFICIER_DU_RANG, ...inf.OFFICIER_DU_RANG])] : inf.OFFICIER_DU_RANG,
        EODR:             Array.isArray(raw.EODR)             ? [...new Set([...raw.EODR,             ...inf.EODR])]             : inf.EODR,
      })
    } catch { setStageCatalog(inf) }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /* add-stage input per category (used in dashboard tab) */
  const [addInputs, setAddInputs] = useState({ OFFICIER: '', OFFICIER_DU_RANG: '', EODR: '' })

  /* sync theme */
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', darkMode ? 'dark' : 'light')
  }, [darkMode])

  /* ── Persist helpers ────────────────────────────────────────────────── */
  const saveStats   = s => { setStageStats(s);   localStorage.setItem('stageStats',   JSON.stringify(s)) }
  const saveCatalog = c => { setStageCatalog(c); localStorage.setItem('stageCatalog', JSON.stringify(c)) }

  /* ── Derived data ───────────────────────────────────────────────────── */
  const categoryTotals = useMemo(() =>
    stageStats.reduce((acc, { category, count }) => {
      acc[category] = (acc[category] || 0) + count
      return acc
    }, { OFFICIER: 0, OFFICIER_DU_RANG: 0, EODR: 0 }),
    [stageStats]
  )

  const grandTotal = Object.values(categoryTotals).reduce((s, v) => s + v, 0)

  const barData = useMemo(() => {
    const map = {}
    stageStats.forEach(({ stage, category, count }) => {
      if (!map[stage]) map[stage] = { name: stage }
      map[stage][category] = (map[stage][category] || 0) + count
    })
    return Object.values(map)
  }, [stageStats])

  const pieData = useMemo(() =>
    CATEGORIES.map(c => ({ name: c.label, value: categoryTotals[c.key], fill: c.color }))
      .filter(d => d.value > 0),
    [categoryTotals]
  )

  const durationPieData = useMemo(() =>
    stageStats
      .filter(s => (s.duration || 0) > 0)
      .map((s, i) => ({
        name:     s.stage,
        value:    s.duration,
        fill:     PALETTE[i % PALETTE.length],
        category: CATEGORIES.find(c => c.key === s.category)?.label || s.category,
      })),
    [stageStats]
  )

  const totalDuration = durationPieData.reduce((sum, d) => sum + d.value, 0)

  /* ── Handlers ───────────────────────────────────────────────────────── */
  const addStage = (catKey, name) => {
    const clean = name.trim()
    if (!clean) return false
    const existing = stageCatalog[catKey] || []
    if (existing.some(s => s.toLowerCase() === clean.toLowerCase())) return false
    saveCatalog({ ...stageCatalog, [catKey]: [...existing, clean] })
    setAddInputs(prev => ({ ...prev, [catKey]: '' }))
    return true
  }

  const removeStage = (catKey, stage) => {
    saveCatalog({ ...stageCatalog, [catKey]: (stageCatalog[catKey] || []).filter(s => s !== stage) })
    saveStats(stageStats.filter(i => !(i.category === catKey && i.stage === stage)))
  }

  const updateCount = (catKey, stage, raw) => {
    const count = parseInt(raw, 10)
    if (isNaN(count) || count < 0) return
    const idx = stageStats.findIndex(i => i.category === catKey && i.stage === stage)
    if (idx >= 0) {
      const updated = [...stageStats]; updated[idx] = { ...updated[idx], count }; saveStats(updated)
    } else {
      saveStats([...stageStats, { id: Date.now(), stage, category: catKey, count, duration: 0 }])
    }
  }

  const updateDuration = (catKey, stage, raw) => {
    const duration = parseInt(raw, 10)
    if (isNaN(duration) || duration < 0) return
    const idx = stageStats.findIndex(i => i.category === catKey && i.stage === stage)
    if (idx >= 0) {
      const updated = [...stageStats]; updated[idx] = { ...updated[idx], duration }; saveStats(updated)
    } else {
      saveStats([...stageStats, { id: Date.now(), stage, category: catKey, count: 0, duration }])
    }
  }

  /* ── Render ─────────────────────────────────────────────────────────── */
  return (
    <div className="app">

      {/* Navbar */}
      <nav className="navbar">
        <div className="nav-container">
          <span className="logo">Tableau de Bord Administratif</span>
          <div className="nav-right">
            <button className="nav-btn" onClick={() => setDarkMode(d => !d)}>
              {darkMode ? 'Mode clair' : 'Mode sombre'}
            </button>
          </div>
        </div>
      </nav>

      <div className="layout">

        {/* Sidebar */}
        <aside className="sidebar">
          <div className="sidebar-menu">
            {[
              { id: 'dashboard', label: 'Tableau de Bord' },
              { id: 'insertion', label: 'Insertion' },
              { id: 'archive',   label: 'Archive' },
            ].map(({ id, label }) => (
              <button key={id}
                className={`sidebar-item ${activeMenu === id ? 'active' : ''}`}
                onClick={() => setActiveMenu(id)}>
                {label}
              </button>
            ))}
          </div>
        </aside>

        {/* Main content (only this scrolls) */}
        <main className="main-content">

          {/* ── Dashboard ───────────────────────────────────────── */}
          {activeMenu === 'dashboard' && (
            <div>
              <div className="section-header">
                <div>
                  <div className="section-title">Statistiques des Stages</div>
                  <div className="section-sub">Vue d'ensemble des inscriptions et répartition des étudiants</div>
                </div>
                <div className="section-date">
                  {new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
                </div>
              </div>

              {/* KPI row */}
              <div className="kpi-row">
                <div className="kpi-card">
                  <div className="kpi-accent" style={{ background: '#88c0d0' }} />
                  <div className="kpi-body">
                    <span className="kpi-value">{grandTotal}</span>
                    <span className="kpi-label">Total étudiants</span>
                    <span className="kpi-sub">toutes catégories</span>
                  </div>
                </div>
                {CATEGORIES.map(c => (
                  <div key={c.key} className="kpi-card">
                    <div className="kpi-accent" style={{ background: c.color }} />
                    <div className="kpi-body">
                      <span className="kpi-value">{categoryTotals[c.key]}</span>
                      <span className="kpi-label">{c.label}</span>
                      <span className="kpi-sub">
                        {stageCatalog[c.key]?.length || 0} stage{stageCatalog[c.key]?.length !== 1 ? 's' : ''}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Charts */}
              <div className="charts-row">
                <div className="chart-panel">
                  <div className="panel-header">
                    <span className="panel-title">Etudiants par stage</span>
                    <span className="panel-badge">{stageStats.length} entrée{stageStats.length !== 1 ? 's' : ''}</span>
                  </div>
                  {barData.length === 0
                    ? <div className="chart-empty">Aucune donnée. Ajoutez des stages ci-dessous.</div>
                    : (
                      <ResponsiveContainer width="100%" height={300}>
                        <BarChart data={barData} margin={{ top: 12, right: 8, left: 0, bottom: 36 }}
                          barCategoryGap="30%" barGap={3}>
                          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                          <XAxis dataKey="name" tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                            angle={-35} textAnchor="end" interval={0} />
                          <YAxis allowDecimals={false} tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                            axisLine={false} tickLine={false} />
                          <Tooltip content={<BarTip />} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
                          <Legend wrapperStyle={{ paddingTop: 8, fontSize: 12, color: 'var(--text-muted)' }} />
                          {CATEGORIES.map(c => (
                            <Bar key={c.key} dataKey={c.key} name={c.label}
                              fill={c.color} radius={[4, 4, 0, 0]} maxBarSize={36} />
                          ))}
                        </BarChart>
                      </ResponsiveContainer>
                    )
                  }
                </div>

                <div className="chart-panel">
                  <div className="panel-header">
                    <span className="panel-title">Répartition</span>
                  </div>
                  {pieData.length === 0
                    ? <div className="chart-empty">Aucune donnée.</div>
                    : (
                      <div className="donut-wrap">
                        <ResponsiveContainer width="100%" height={200}>
                          <PieChart>
                            <Pie data={pieData} cx="50%" cy="50%"
                              innerRadius={55} outerRadius={90}
                              dataKey="value" labelLine={false} label={PieLabel}>
                              {pieData.map((d, i) => <Cell key={i} fill={d.fill} />)}
                            </Pie>
                            <Tooltip content={<PieTip />} />
                          </PieChart>
                        </ResponsiveContainer>
                        <div className="donut-center">
                          <span className="donut-total">{grandTotal}</span>
                          <span className="donut-sub">total</span>
                        </div>
                        <div className="donut-legend">
                          {pieData.map(d => (
                            <div key={d.name} className="donut-legend-row">
                              <span className="donut-legend-dot" style={{ background: d.fill }} />
                              <span className="donut-legend-name">{d.name}</span>
                              <span className="donut-legend-val">{d.value}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )
                  }
                </div>
              </div>

              {/* Duration donut chart */}
              <div className="chart-panel dur-panel" style={{ marginBottom: 24 }}>
                <div className="panel-header">
                  <span className="panel-title">Durée des stages</span>
                  <span className="panel-badge">{totalDuration} semaine{totalDuration !== 1 ? 's' : ''} au total</span>
                </div>
                {durationPieData.length === 0
                  ? <div className="chart-empty">Aucune durée renseignée. Ajoutez des semaines dans le tableau ci-dessous.</div>
                  : (
                    <div className="dur-layout">
                      <div className="dur-donut">
                        <ResponsiveContainer width="100%" height={260}>
                          <PieChart>
                            <Pie data={durationPieData} cx="50%" cy="50%"
                              innerRadius={70} outerRadius={110}
                              dataKey="value" labelLine={false} label={PieLabel}>
                              {durationPieData.map((d, i) => <Cell key={i} fill={d.fill} />)}
                            </Pie>
                            <Tooltip content={<DurTip />} />
                          </PieChart>
                        </ResponsiveContainer>
                        <div className="donut-center" style={{ top: 130 }}>
                          <span className="donut-total">{totalDuration}</span>
                          <span className="donut-sub">sem.</span>
                        </div>
                      </div>
                      <div className="dur-legend">
                        {durationPieData.map(d => (
                          <div key={d.name} className="donut-legend-row">
                            <span className="donut-legend-dot" style={{ background: d.fill }} />
                            <span className="donut-legend-name">
                              {d.name}
                              <span className="dur-legend-cat"> — {d.category}</span>
                            </span>
                            <span className="donut-legend-val">{d.value} sem.</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )
                }
              </div>

              {/* Stage table with inline add/remove/edit */}
              <StageTable
                stageCatalog={stageCatalog}
                stageStats={stageStats}
                categoryTotals={categoryTotals}
                addInputs={addInputs}
                setAddInputs={setAddInputs}
                onUpdateCount={updateCount}
                onUpdateDuration={updateDuration}
                onRemoveStage={removeStage}
                onAddStage={addStage}
              />
            </div>
          )}

          {/* ── Insertion ───────────────────────────────────────── */}
          {activeMenu === 'insertion' && (
            <InsertionPanel
              stageCatalog={stageCatalog}
              stageStats={stageStats}
              categoryTotals={categoryTotals}
              saveCatalog={saveCatalog}
              saveStats={saveStats}
              updateCount={updateCount}
              removeStage={removeStage}
            />
          )}

          {/* ── Archive ─────────────────────────────────────────── */}
          {activeMenu === 'archive' && (
            <div className="placeholder-view">
              <h3>Archive</h3>
              <p>Les fonctionnalités d'archive seront disponibles prochainement.</p>
            </div>
          )}

        </main>
      </div>
    </div>
  )
}
