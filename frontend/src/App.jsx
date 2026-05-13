import React, { useMemo, useState, useEffect, useRef, useCallback } from 'react'
import * as XLSX from 'xlsx'
import { api } from './api'
import Login from './Login'
import {
  ResponsiveContainer, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, Cell,
  PieChart, Pie,
} from 'recharts'
import './App.css'

/* ── Constants ─────────────────────────────────────────────────────────── */
const CATEGORIES = [
  // color = fill (for charts);  accent = always-visible color (for borders/stripes/active states)
  { key: 'OFFICIER',         label: 'Officier',         color: '#1e8e3e', stroke: '#137333', accent: '#1e8e3e' },  // Green
  { key: 'OFFICIER_DU_RANG', label: 'Officier du Rang', color: '#f9ab00', stroke: '#ea8600', accent: '#f9ab00' },  // Yellow
  { key: 'EODR',             label: 'EODR',             color: '#ffffff', stroke: '#5f6368', accent: '#5f6368' },  // White (gray accent so it stays visible on light bg)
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
  const total = payload.reduce((s, p) => s + (p.value || 0), 0)
  return (
    <div className="chart-tooltip">
      <p className="chart-tooltip-label">{label}</p>
      {payload.filter(p => p.value > 0).map(p => (
        <p key={p.dataKey} className="chart-tooltip-row">
          <span className="chart-tooltip-dot" style={{ background: p.fill }} />
          <span style={{ flex: 1 }}>{p.name}</span>
          <strong style={{ marginLeft: 10 }}>{p.value}</strong>
        </p>
      ))}
      {payload.length > 1 && (
        <p className="chart-tooltip-row" style={{ borderTop: '1px solid rgba(255,255,255,0.1)', marginTop: 4, paddingTop: 4 }}>
          <span style={{ flex: 1, color: 'var(--text-muted)', fontSize: '0.78rem' }}>Total</span>
          <strong style={{ marginLeft: 10 }}>{total}</strong>
        </p>
      )}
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

/* ── Icons (Material Design outlined, inline SVG) ────────────────────────── */
const ICON_PATHS = {
  dashboard:  'M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z',
  insertion:  'M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z',
  notes:      'M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z',
  stagiaires: 'M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z',
  archive:    'M20.54 5.23l-1.39-1.68C18.88 3.21 18.47 3 18 3H6c-.47 0-.88.21-1.16.55L3.46 5.23C3.17 5.57 3 6.02 3 6.5V19c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V6.5c0-.48-.17-.93-.46-1.27zM12 17.5L6.5 12H10v-2h4v2h3.5L12 17.5zM5.12 5l.81-1h12l.94 1H5.12z',
  settings:   'M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z',
  close:      'M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z',
  back:       'M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z',
  logo:       'M12 3L1 9l4 2.18v6L12 21l7-3.82v-6l2-1.09V17h2V9L12 3zm6.82 6L12 12.72 5.18 9 12 5.28 18.82 9zM17 15.99l-5 2.73-5-2.73v-3.72L12 15l5-2.73v3.72z',
  calendar:   'M19 3h-1V1h-2v2H8V1H6v2H5c-1.11 0-1.99.9-1.99 2L3 19c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V8h14v11zM7 10h5v5H7z',
  bell:       'M12 22c1.1 0 2-.9 2-2h-4c0 1.1.89 2 2 2zm6-6v-5c0-3.07-1.64-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.63 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z',
  add:        'M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z',
  trash:      'M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z',
}
const Icon = ({ name, size = 20 }) => (
  <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="currentColor"
    aria-hidden="true" focusable="false">
    <path d={ICON_PATHS[name] || ''} />
  </svg>
)

/* Custom legend — adds a visible border around white swatches (EODR) */
const BarValueLabel = ({ x, y, width, value }) => {
  if (!value) return null
  return (
    <text x={x + width / 2} y={y - 5} textAnchor="middle"
      fill="var(--text-muted)" fontSize={10} fontWeight={700}>
      {value}
    </text>
  )
}

const ColoredLegend = ({ payload }) => (
  <div style={{ display: 'flex', justifyContent: 'center', gap: 18, paddingTop: 8, fontSize: 12, flexWrap: 'wrap' }}>
    {(payload || []).map((entry, i) => {
      const isWhite = entry.color && entry.color.toLowerCase() === '#ffffff'
      return (
        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{
            display: 'inline-block', width: 14, height: 14,
            background: entry.color,
            border: isWhite ? '1.5px solid #5f6368' : '1px solid rgba(0,0,0,0.10)',
            borderRadius: 3,
          }} />
          <span style={{ color: 'var(--text-muted)' }}>{entry.value}</span>
        </div>
      )
    })}
  </div>
)

const PieLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent, fill }) => {
  if (percent < 0.06) return null
  const R = Math.PI / 180
  const r = innerRadius + (outerRadius - innerRadius) * 0.5
  // Use dark text on white slices, white text otherwise
  const isLight = fill && fill.toLowerCase() === '#ffffff'
  return (
    <text x={cx + r * Math.cos(-midAngle * R)} y={cy + r * Math.sin(-midAngle * R)}
      fill={isLight ? '#202124' : '#fff'} textAnchor="middle" dominantBaseline="central" fontSize={12} fontWeight={700}>
      {`${(percent * 100).toFixed(0)}%`}
    </text>
  )
}

/* ── SelDropdown — stable top-level dropdown component ───────────────────── */
function SelDropdown({ label, value, options, placeholder, onSelect, disabled = false }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    const close = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])

  return (
    <div className="sel-drop-wrap" ref={ref}>
      <div className="sel-drop-label">{label} :</div>
      <button
        className={`sel-drop-btn${disabled ? ' sel-drop-btn--disabled' : ''}${value ? ' sel-drop-btn--filled' : ''}`}
        onClick={() => { if (!disabled) setOpen(o => !o) }}
        type="button">
        <span className={value ? '' : 'sel-drop-placeholder'}>{value || placeholder}</span>
        <span className={`sel-drop-chevron${open ? ' open' : ''}`}>▾</span>
      </button>
      {open && !disabled && (
        <div className="sel-drop-list">
          {options.length === 0
            ? <div className="sel-drop-empty">Aucune option disponible</div>
            : options.map(opt => (
                <button key={opt} type="button"
                  className={`sel-drop-item${value === opt ? ' active' : ''}`}
                  onClick={() => { onSelect(opt); setOpen(false) }}>
                  {opt}
                </button>
              ))
          }
        </div>
      )}
    </div>
  )
}

/* ── SelComboBox — free-text input + suggestions dropdown ───────────────── */
function SelComboBox({ label, value, options, placeholder, onChange, disabled = false }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    const close = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])

  const q = (value || '').trim().toLowerCase()
  const suggestions = q
    ? options.filter(o => o.toLowerCase().includes(q) && o !== value)
    : options.filter(o => o !== value)

  return (
    <div className="sel-drop-wrap" ref={ref}>
      <div className="sel-drop-label">{label} :</div>
      <div className={`sel-combo${disabled ? ' sel-combo--disabled' : ''}`}>
        <input className="sel-combo-input"
          type="text"
          value={value || ''}
          placeholder={placeholder}
          disabled={disabled}
          onChange={e => onChange(e.target.value)}
          onFocus={() => setOpen(true)} />
        <button type="button" className={`sel-drop-chevron${open ? ' open' : ''}`}
          onClick={() => { if (!disabled) setOpen(o => !o) }}>▾</button>
      </div>
      {open && !disabled && suggestions.length > 0 && (
        <div className="sel-drop-list">
          {suggestions.map(opt => (
            <button key={opt} type="button"
              className="sel-drop-item"
              onClick={() => { onChange(opt); setOpen(false) }}>
              {opt}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

/* ── InsertionPanel ──────────────────────────────────────────────────────── */
function InsertionPanel({ stageCatalog, stageStats, onSaveNote }) {
  const [insCat,       setInsCat]       = useState('OFFICIER')
  const [selStage,     setSelStage]     = useState(null)
  const [selSpec,      setSelSpec]      = useState(null)
  const [selBrigade,   setSelBrigade]   = useState(null)
  const [subject,      setSubject]      = useState('')
  const [coeff,        setCoeff]        = useState('')
  const [csvRows,      setCsvRows]      = useState([])
  const [showOverview, setShowOverview] = useState(false)
  const [dateTest,     setDateTest]     = useState('')
  const [dateRemise,   setDateRemise]   = useState('')
  const [correcteur,   setCorrecteur]   = useState('')
  const [chefModule,   setChefModule]   = useState('')
  const [dirFormation, setDirFormation] = useState('')
  const [saveMsg,      setSaveMsg]      = useState('')
  const csvRef  = useRef(null)
  const noteRefs = useRef([])

  const changeCat   = key => { setInsCat(key); setSelStage(null); setSelSpec(null); setSelBrigade(null) }
  const changeStage = s   => { setSelStage(s); setSelSpec(null); setSelBrigade(null) }
  const changeSpec  = sp  => { setSelSpec(sp); setSelBrigade(null) }

  const catLabel = CATEGORIES.find(c => c.key === insCat)?.label || ''
  const stages   = stageCatalog[insCat] || []
  const stageEntry = selStage ? stageStats.find(e => e.category === insCat && e.stage === selStage) : null
  const specialities = stageEntry?.specialities || []
  const specs    = specialities.map(s => s.name)
  const brigades = selSpec
    ? (specialities.find(s => s.name === selSpec)?.brigades || [])
    : []

  /* Parse .xlsx or .csv using SheetJS — handles French Excel encoding automatically */
  const handleCsv = e => {
    const file = e.target.files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = ({ target }) => {
      const wb = XLSX.read(target.result, { type: 'array' })
      const ws = wb.Sheets[wb.SheetNames[0]]
      // raw: true keeps numbers as numbers; defval: '' fills empty cells
      const data = XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: '' })

      // Find the header row (contains Prénom / Nom / Grade / Matricule)
      let headerIdx = data.findIndex(row =>
        row.some(c => /pr[eé]nom|nom|grade|matricule/i.test(String(c)))
      )
      if (headerIdx === -1) headerIdx = 0  // no header found — assume first row is data

      // Determine column mapping from the header row
      const header = (data[headerIdx] || []).map(c => String(c).trim().toLowerCase()
        .normalize('NFD').replace(/[\u0300-\u036f]/g, ''))   // strip accents for matching

      const colIdx = (exact, fallback) => {
        const i = header.findIndex(h => h === exact)
        if (i !== -1) return i
        const j = header.findIndex(h => h.includes(exact))
        return j !== -1 ? j : fallback
      }
      const iPrenom    = colIdx('prenom',    0)
      const iNom       = colIdx('nom',       1)
      const iGrade     = colIdx('grade',     2)
      const iMatricule = colIdx('matricule', 3)
      const iUnite     = colIdx('unite',     4)
      const iNote      = colIdx('note',      5)

      const rows = data.slice(headerIdx + 1).map((cols, i) => {
        const prenom    = String(cols[iPrenom]    ?? '').trim()
        const nom       = String(cols[iNom]       ?? '').trim()
        const grade     = String(cols[iGrade]     ?? '').trim()
        const matricule = String(cols[iMatricule] ?? '').trim()
        const unite     = String(cols[iUnite]     ?? '').trim()
        const noteRaw   = String(cols[iNote]      ?? '').trim()
        if (!prenom && !nom) return null
        const note = /^[.\s*-]+$/.test(noteRaw) ? '' : noteRaw
        return { id: i, prenom, nom, grade, matricule, unite, note }
      }).filter(Boolean)

      setCsvRows(rows)
    }
    reader.readAsArrayBuffer(file)
    e.target.value = ''
  }

  const setNote = (id, val) => {
    // Allow empty + clamp to [0, 20] when numeric
    let v = val
    if (v !== '' && v != null) {
      const n = Number(v)
      if (!isNaN(n)) {
        if (n > 20) v = '20'
        else if (n < 0) v = '0'
      }
    }
    setCsvRows(prev => prev.map(r => r.id === id ? { ...r, note: v } : r))
  }

  const crumbLabel = [catLabel, selStage, selSpec, selBrigade, subject || null].filter(Boolean).join(' › ')

  return (
    <div>
      {/* Header */}
      <div className="section-header">
        <div>
          <div className="section-title">Insertion des Données</div>
          <div className="section-sub">{crumbLabel || 'Sélectionner une catégorie, un stage, une brigade et une matière'}</div>
        </div>
        <button className="nav-btn" onClick={() => setShowOverview(v => !v)}>
          {showOverview ? 'Masquer' : 'Voir les stages du tableau de bord'}
        </button>
      </div>

      {/* Overview panel */}
      {showOverview && (
        <div className="overview-panel">
          {CATEGORIES.map(cat => {
            const list = stageCatalog[cat.key] || []
            if (!list.length) return null
            return (
              <div key={cat.key} className="overview-cat" data-cat={cat.key}>
                <div className="dur-cat-title">
                  <span className={`cat-dot cat-dot--${cat.key}`} />
                  {cat.label}
                  <span className="cat-tab-count" style={{ marginLeft: 6 }}>{list.length}</span>
                </div>
                <div className="overview-tags">
                  {list.map(s => {
                    const brigCount = stageStats.find(e => e.category === cat.key && e.stage === s)?.brigades?.length || 0
                    return (
                      <span key={s} className="overview-tag">
                        {s}
                        {brigCount > 0 && <span className="overview-tag-sub">{brigCount} brigade{brigCount > 1 ? 's' : ''}</span>}
                      </span>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Dropdown grid */}
      <div className="drop-grid">
        <SelDropdown label="Catégorie" value={catLabel}
          options={CATEGORIES.map(c => c.label)} placeholder="Choisir une catégorie"
          onSelect={label => { const cat = CATEGORIES.find(c => c.label === label); if (cat) changeCat(cat.key) }} />

        <SelDropdown label="Stage" value={selStage} options={stages}
          placeholder="Choisir un stage" onSelect={changeStage}
          disabled={stages.length === 0} />

        <SelComboBox label="Spécialité" value={selSpec} options={specs}
          placeholder={selStage ? 'Saisir ou choisir une spécialité' : "Sélectionner un stage d'abord"}
          onChange={changeSpec} disabled={!selStage} />

        <SelComboBox label="Brigade" value={selBrigade} options={brigades}
          placeholder={selSpec ? 'Saisir ou choisir une brigade' : "Saisir une spécialité d'abord"}
          onChange={setSelBrigade} disabled={!selSpec} />

        <div className="sel-drop-wrap">
          <div className="sel-drop-label">Matière :</div>
          <div className="sel-subject-row">
            <input className="sel-drop-btn sel-drop-input sel-subject-input" type="text"
              placeholder="Saisir la matière manuellement"
              value={subject} onChange={e => setSubject(e.target.value)} />
            <div className="sel-coeff-wrap">
              <span className="sel-coeff-label">Coeff.</span>
              <input className="sel-coeff-input" type="number" min="0" step="0.5"
                placeholder="1"
                value={coeff} onChange={e => setCoeff(e.target.value)} />
            </div>
          </div>
        </div>
      </div>

      {/* CSV import */}
      <div className="drop-import-row">
        <input type="file" accept=".csv,.txt,.xls,.xlsx" ref={csvRef}
          style={{ display: 'none' }} onChange={handleCsv} />
        <button className="drop-import-btn" onClick={() => csvRef.current?.click()}>
          Importer une liste CSV
        </button>
        {csvRows.length > 0 && (
          <span className="drop-import-info">{csvRows.length} étudiant{csvRows.length > 1 ? 's' : ''} importé{csvRows.length > 1 ? 's' : ''}</span>
        )}
      </div>

      {/* Marks sheet */}
      {csvRows.length > 0 && (
        <div className="marks-panel">

          {/* Document header */}
          <div className="marks-doc-header">
            <div className="marks-doc-title">
              LISTE {catLabel.toUpperCase()} — {selStage || '…'}
            </div>
            <div className="marks-doc-meta">
              <span><strong>Spécialité :</strong> {selSpec || <em>—</em>}</span>
              <span><strong>Brigade :</strong> {selBrigade || <em>non sélectionnée</em>}</span>
              <span><strong>Matière :</strong> {subject || <em>non renseignée</em>}</span>
            </div>
          </div>

          {/* Excel-style marks sheet */}
          <div className="xl-sheet xl-sheet--marks" style={{ '--xl-cols': '40px 1fr 1fr 90px 130px 130px 110px' }}>
            <div className="xl-row xl-row--head">
              <div className="xl-cell xl-cell--idx">#</div>
              <div className="xl-cell">Prénom</div>
              <div className="xl-cell">Nom</div>
              <div className="xl-cell">Grade</div>
              <div className="xl-cell">Matricule</div>
              <div className="xl-cell">Unité</div>
              <div className="xl-cell xl-cell--num">Note / 20</div>
            </div>
            {csvRows.map((row, i) => (
              <div key={row.id} className="xl-row" data-cat={insCat} style={{ cursor: 'default' }}>
                <div className="xl-cell xl-cell--idx">{i + 1}</div>
                <div className="xl-cell">{row.prenom}</div>
                <div className="xl-cell xl-cell--bold">{row.nom}</div>
                <div className="xl-cell xl-cell--muted">{row.grade || '—'}</div>
                <div className="xl-cell xl-cell--mono">{row.matricule || '—'}</div>
                <div className="xl-cell xl-cell--muted">{row.unite || '—'}</div>
                <div className="xl-cell xl-cell--num xl-cell--input">
                  <input className="xl-note-input" type="number" min="0" max="20" step="0.25"
                    placeholder="—" value={row.note}
                    ref={el => { noteRefs.current[i] = el }}
                    onChange={e => setNote(row.id, e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); noteRefs.current[i + 1]?.focus() } }} />
                </div>
              </div>
            ))}
          </div>

          {/* Document footer — dates */}
          <div className="marks-doc-footer">
            <div className="marks-date-field">
              <label className="marks-date-label">Date du test :</label>
              <input className="marks-date-input" type="date"
                value={dateTest} onChange={e => setDateTest(e.target.value)} />
            </div>
            <div className="marks-date-field">
              <label className="marks-date-label">Date remise à la DF :</label>
              <input className="marks-date-input" type="date"
                value={dateRemise} onChange={e => setDateRemise(e.target.value)} />
            </div>
          </div>

          {/* Signatories — editable */}
          <div className="marks-signatories">
            <div className="marks-signatory-field">
              <input className="marks-signatory-input" type="text" placeholder="Correcteur"
                value={correcteur} onChange={e => setCorrecteur(e.target.value)} />
              <span className="marks-signatory-label">Correcteur</span>
            </div>
            <div className="marks-signatory-field">
              <input className="marks-signatory-input" type="text" placeholder="Chef de module"
                value={chefModule} onChange={e => setChefModule(e.target.value)} />
              <span className="marks-signatory-label">Chef de module</span>
            </div>
            <div className="marks-signatory-field">
              <input className="marks-signatory-input" type="text" placeholder="Directeur de Formation"
                value={dirFormation} onChange={e => setDirFormation(e.target.value)} />
              <span className="marks-signatory-label">Directeur de Formation</span>
            </div>
          </div>

          {/* Save button */}
          <div className="marks-save-row">
            {saveMsg && <span className="marks-save-msg">{saveMsg}</span>}
            <button className="marks-save-btn" disabled={saveMsg === '…'} onClick={async () => {
              setSaveMsg('…')
              try {
                await onSaveNote({
                  id: Date.now(),
                  savedAt: new Date().toISOString(),
                  category: insCat,
                  catLabel: CATEGORIES.find(c => c.key === insCat)?.label || insCat,
                  stage: selStage || '',
                  speciality: selSpec || '',
                  brigade: selBrigade || '',
                  subject,
                  coeff: coeff !== '' ? Number(coeff) : 1,
                  dateTest,
                  dateRemise,
                  correcteur,
                  chefModule,
                  dirFormation,
                  rows: csvRows,
                })
                setSaveMsg('Enregistré ✓')
              } catch (e) {
                setSaveMsg('Erreur : ' + e.message)
              }
              setTimeout(() => setSaveMsg(''), 3000)
            }}>
              Enregistrer
            </button>
          </div>

        </div>
      )}
    </div>
  )
}

/* ── StageTable (top-level so React never remounts it on parent re-render) ── */
function StageTable({ stageCatalog, stageStats, categoryTotals, addInputs, setAddInputs, onUpdateCount, onUpdateDuration, onUpdateStartDate, onRemoveStage, onAddStage, onAddSpeciality, onRemoveSpeciality, onAddBrigade, onRemoveBrigade }) {
  const [brigInputs, setBrigInputs] = useState({})  // keyed by `${cat}__${stage}__${spec}`
  const [specInputs, setSpecInputs] = useState({})  // keyed by `${cat}__${stage}`

  const setBrigInput = (key, val) => setBrigInputs(prev => ({ ...prev, [key]: val }))
  const setSpecInput = (key, val) => setSpecInputs(prev => ({ ...prev, [key]: val }))

  const commitSpeciality = (catKey, stage) => {
    const key = `${catKey}__${stage}`
    const val = (specInputs[key] || '').trim()
    if (!val) return
    onAddSpeciality(catKey, stage, val)
    setSpecInput(key, '')
  }
  const commitBrigade = (catKey, stage, specName) => {
    const key = `${catKey}__${stage}__${specName}`
    const val = (brigInputs[key] || '').trim()
    if (!val) return
    onAddBrigade(catKey, stage, specName, val)
    setBrigInput(key, '')
  }

  return (
    <div className="stage-table-wrap">
      {CATEGORIES.map(cat => {
        const stageList = stageCatalog[cat.key] || []
        const total     = categoryTotals[cat.key]
        return (
          <div key={cat.key} className="stage-category-block" data-cat={cat.key}>
            <div className="stage-cat-header">
              <div className="stage-cat-title">
                <span className={`cat-dot cat-dot--${cat.key}`} />
                {cat.label}
              </div>
              <div className="stage-cat-meta">
                {stageList.length} stage{stageList.length !== 1 ? 's' : ''} &bull; {total} étudiant{total !== 1 ? 's' : ''}
              </div>
            </div>

            {stageList.length === 0
              ? <p className="stage-empty">Aucun stage dans cette catégorie.</p>
              : stageList.map(stage => {
                  const entry        = stageStats.find(i => i.category === cat.key && i.stage === stage)
                  const count        = entry?.count    ?? 0
                  const duration     = entry?.duration ?? 0
                  const startDate    = entry?.startDate ?? ''
                  const specialities = entry?.specialities ?? []
                  const stageKey     = `${cat.key}__${stage}`
                  const cd = stageCountdown(startDate, duration)
                  return (
                    <div key={stage} className="stage-block">
                      <div className="stage-row">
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
                        <div className="count-cell">
                          <input className="count-input count-input--date" type="date" value={startDate}
                            onChange={e => onUpdateStartDate(cat.key, stage, e.target.value)} />
                          <span className="count-label">début</span>
                        </div>
                        <div className="stage-actions">
                          <button className="btn-icon btn-icon--danger"
                            onClick={() => onRemoveStage(cat.key, stage)}>
                            Supprimer
                          </button>
                        </div>
                      </div>

                      {/* Countdown bar — visible when start date is set */}
                      {cd.status !== 'unknown' && (
                        <div className={`stage-countdown stage-countdown--${cd.status}`}>
                          {cd.status === 'upcoming' && (
                            <span className="stage-countdown-text">
                              Démarre dans <strong>{cd.startsInDays} jour{cd.startsInDays !== 1 ? 's' : ''}</strong>
                            </span>
                          )}
                          {cd.status === 'finished' && (
                            <span className="stage-countdown-text">
                              Terminé {cd.endedDaysAgo > 0 ? `il y a ${cd.endedDaysAgo} jour${cd.endedDaysAgo !== 1 ? 's' : ''}` : "aujourd'hui"}
                            </span>
                          )}
                          {cd.status === 'ongoing' && (
                            <>
                              <div className="stage-countdown-bar">
                                <div className="stage-countdown-bar-fill" style={{ width: `${cd.progress * 100}%` }} />
                              </div>
                              <span className="stage-countdown-text">
                                <strong>{cd.remainingWeeks}</strong> sem. restantes
                                <span className="stage-countdown-sub">({cd.remainingDays} jour{cd.remainingDays !== 1 ? 's' : ''} · {Math.round(cd.progress * 100)}%)</span>
                              </span>
                            </>
                          )}
                        </div>
                      )}

                      {/* Specialities → Brigades hierarchy */}
                      <div className="speciality-list">
                        {/* Header: always-visible "add speciality" row */}
                        <div className="speciality-list-header">
                          <span className="speciality-list-title">Spécialités</span>
                          <div className="speciality-add-inline">
                            <input className="speciality-input" type="text"
                              placeholder="Nom de la nouvelle spécialité…"
                              value={specInputs[stageKey] || ''}
                              onChange={e => setSpecInput(stageKey, e.target.value)}
                              onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); commitSpeciality(cat.key, stage) } }} />
                            <button className="speciality-add-btn"
                              onClick={() => commitSpeciality(cat.key, stage)}>
                              + Ajouter une spécialité
                            </button>
                          </div>
                        </div>

                        {specialities.length === 0 && (
                          <div className="speciality-empty">
                            Aucune spécialité — saisissez un nom et cliquez sur « Ajouter une spécialité ».
                          </div>
                        )}

                        {specialities.map(spec => {
                          const brigKey = `${stageKey}__${spec.name}`
                          return (
                            <div key={spec.name} className="speciality-block">
                              <div className="speciality-header">
                                <span className="speciality-name">{spec.name}</span>
                                <span className="speciality-count">{(spec.brigades || []).length} brigade{(spec.brigades || []).length !== 1 ? 's' : ''}</span>
                                <button className="brigade-tag-remove" title="Supprimer la spécialité"
                                  onClick={() => onRemoveSpeciality(cat.key, stage, spec.name)}>×</button>
                              </div>
                              <div className="stage-brigades">
                                {(spec.brigades || []).map(b => (
                                  <span key={b} className="brigade-tag">
                                    {b}
                                    <button className="brigade-tag-remove"
                                      onClick={() => onRemoveBrigade(cat.key, stage, spec.name, b)}>×</button>
                                  </span>
                                ))}
                                <div className="brigade-add-row">
                                  <input className="brigade-input" type="text"
                                    placeholder="Nom de la brigade…"
                                    value={brigInputs[brigKey] || ''}
                                    onChange={e => setBrigInput(brigKey, e.target.value)}
                                    onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); commitBrigade(cat.key, stage, spec.name) } }} />
                                  <button className="brigade-add-btn-sm"
                                    onClick={() => commitBrigade(cat.key, stage, spec.name)}>
                                    + Brigade
                                  </button>
                                </div>
                              </div>
                            </div>
                          )
                        })}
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

/* ── NotesTab ────────────────────────────────────────────────────────────── */
function NotesTab({ savedNotes, stageCatalog, stageStats, onDelete, onExport, onSaveAverage, savedAverages, onDeleteAverage }) {
  const [subTab,    setSubTab]    = useState('fiches')
  const [expanded,  setExpanded]  = useState({})
  const toggle = id => setExpanded(prev => ({ ...prev, [id]: !prev[id] }))

  return (
    <div>
      <div className="section-header">
        <div>
          <div className="section-title">Notes</div>
          <div className="section-sub">{savedNotes.length} fiche{savedNotes.length !== 1 ? 's' : ''} sauvegardée{savedNotes.length !== 1 ? 's' : ''}</div>
        </div>
        <div className="notes-subtabs">
          <button className={`notes-subtab${subTab === 'fiches' ? ' active' : ''}`} onClick={() => setSubTab('fiches')}>Fiches</button>
          <button className={`notes-subtab${subTab === 'moyennes' ? ' active' : ''}`} onClick={() => setSubTab('moyennes')}>Calculer moyennes</button>
        </div>
      </div>

      {subTab === 'fiches' && (
        savedNotes.length === 0
          ? <div className="placeholder-view"><p>Aucune note enregistrée. Utilisez "Enregistrer" dans l'onglet Insertion.</p></div>
          : (
            <div className="xl-sheet" style={{ '--xl-cols': '40px 110px 1fr 130px 110px 1fr 70px 100px 220px' }}>
              <div className="xl-row xl-row--head">
                <div className="xl-cell xl-cell--idx">#</div>
                <div className="xl-cell">Catégorie</div>
                <div className="xl-cell">Stage</div>
                <div className="xl-cell">Spécialité</div>
                <div className="xl-cell">Brigade</div>
                <div className="xl-cell">Matière</div>
                <div className="xl-cell xl-cell--num">Élèves</div>
                <div className="xl-cell">Date</div>
                <div className="xl-cell">Actions</div>
              </div>
              {savedNotes.map((note, i) => (
                <React.Fragment key={note.id}>
                  <div className="xl-row" data-cat={note.category} style={{ cursor: 'default' }}>
                    <div className="xl-cell xl-cell--idx">{i + 1}</div>
                    <div className="xl-cell xl-cell--bold">{note.catLabel || '—'}</div>
                    <div className="xl-cell">{note.stage || '—'}</div>
                    <div className="xl-cell xl-cell--muted">{note.speciality || '—'}</div>
                    <div className="xl-cell xl-cell--muted">{note.brigade || '—'}</div>
                    <div className="xl-cell">{note.subject || '—'}</div>
                    <div className="xl-cell xl-cell--num">{note.rows.length}</div>
                    <div className="xl-cell xl-cell--mono">{new Date(note.savedAt).toLocaleDateString('fr-FR')}</div>
                    <div className="xl-cell xl-cell--actions">
                      <button className="xl-action-btn" onClick={() => toggle(note.id)}>
                        {expanded[note.id] ? 'Masquer' : 'Voir'}
                      </button>
                      <button className="xl-action-btn xl-action-btn--primary" onClick={() => onExport(note)}>
                        Excel
                      </button>
                      <button className="xl-action-btn xl-action-btn--danger" onClick={() => {
                        if (window.confirm('Supprimer cette fiche ?')) onDelete(note.id)
                      }}>
                        Suppr.
                      </button>
                    </div>
                  </div>
                  {expanded[note.id] && (
                    <div className="xl-row xl-row--expanded">
                      <div className="xl-expanded-content">
                        <div className="xl-sheet" style={{ '--xl-cols': '40px 1fr 1fr 100px 130px 130px 100px' }}>
                          <div className="xl-row xl-row--head">
                            <div className="xl-cell xl-cell--idx">#</div>
                            <div className="xl-cell">Prénom</div>
                            <div className="xl-cell">Nom</div>
                            <div className="xl-cell">Grade</div>
                            <div className="xl-cell">Matricule</div>
                            <div className="xl-cell">Unité</div>
                            <div className="xl-cell xl-cell--num">Note /20</div>
                          </div>
                          {note.rows.map((row, j) => (
                            <div key={row.id ?? j} className="xl-row" style={{ cursor: 'default' }}>
                              <div className="xl-cell xl-cell--idx">{j + 1}</div>
                              <div className="xl-cell">{row.prenom}</div>
                              <div className="xl-cell xl-cell--bold">{row.nom}</div>
                              <div className="xl-cell xl-cell--muted">{row.grade || '—'}</div>
                              <div className="xl-cell xl-cell--mono">{row.matricule || '—'}</div>
                              <div className="xl-cell xl-cell--muted">{row.unite || '—'}</div>
                              <div className="xl-cell xl-cell--num xl-cell--avg">
                                {row.note !== '' && row.note != null ? row.note : '—'}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </React.Fragment>
              ))}
            </div>
          )
      )}

      {subTab === 'moyennes' && (
        <AveragesPanel savedNotes={savedNotes} stageCatalog={stageCatalog} stageStats={stageStats}
          onSaveAverage={onSaveAverage} savedAverages={savedAverages} onDeleteAverage={onDeleteAverage} />
      )}
    </div>
  )
}

/* ── Shared helper ───────────────────────────────────────────────────────── */
function computeAverages(selectedNotes, coeffs) {
  const map = new Map()
  selectedNotes.forEach(note => {
    const coeff = Math.max(0, Number(coeffs[note.id]) || note.coeff || 1)
    note.rows.forEach(row => {
      const key = row.matricule || `${row.prenom}__${row.nom}`
      if (!map.has(key)) map.set(key, { prenom: row.prenom, nom: row.nom, grade: row.grade, matricule: row.matricule, unite: row.unite, wSum: 0, wTotal: 0 })
      const s = map.get(key)
      const val = row.note !== '' && row.note != null ? Number(row.note) : null
      if (val !== null && !isNaN(val)) { s.wSum += val * coeff; s.wTotal += coeff }
    })
  })
  return Array.from(map.values()).map(s => ({
    ...s, moyenne: s.wTotal > 0 ? (s.wSum / s.wTotal).toFixed(2) : '—'
  }))
}

/* ── AveragesPanel ───────────────────────────────────────────────────────── */
function AveragesPanel({ savedNotes, stageCatalog, stageStats, onSaveAverage, savedAverages = [], onDeleteAverage }) {
  const [avCat,     setAvCat]     = useState('OFFICIER')
  const [avStage,   setAvStage]   = useState(null)
  const [avSpec,    setAvSpec]    = useState(null)
  const [avBrigade, setAvBrigade] = useState(null)
  const [coeffs,    setCoeffs]    = useState(() =>
    Object.fromEntries(savedNotes.map(n => [n.id, n.coeff ?? 1]))
  )
  const [checked,   setChecked]   = useState({})
  const [results,   setResults]   = useState([])
  const [saveMsg,   setSaveMsg]   = useState('')

  const changeCat = key => { setAvCat(key); setAvStage(null); setAvSpec(null); setAvBrigade(null); setResults([]) }

  const catLabel    = CATEGORIES.find(c => c.key === avCat)?.label || ''
  const stages      = stageCatalog[avCat] || []
  const stageEntry  = avStage ? stageStats.find(e => e.category === avCat && e.stage === avStage) : null
  const specialities= stageEntry?.specialities || []
  const specs       = specialities.map(s => s.name)
  const brigades    = avSpec
    ? (specialities.find(s => s.name === avSpec)?.brigades || [])
    : []

  const matching = savedNotes.filter(n =>
    n.category === avCat &&
    (!avStage   || n.stage      === avStage) &&
    (!avSpec    || n.speciality === avSpec) &&
    (!avBrigade || n.brigade    === avBrigade)
  )

  const selectedNotes = matching.filter(n => checked[n.id])

  const calculate = () => {
    if (!selectedNotes.length) return
    setResults(computeAverages(selectedNotes, coeffs))
  }

  const exportResults = () => {
    if (!results.length) return
    const header = ['#', 'Prénom', 'Nom', 'Grade', 'Matricule', 'Unité', 'Moyenne']
    const rows = results.map((r, i) => [i + 1, r.prenom, r.nom, r.grade, r.matricule, r.unite, Number(r.moyenne)])
    const ws = XLSX.utils.aoa_to_sheet([header, ...rows])
    ws['!cols'] = [{ wch: 4 }, { wch: 16 }, { wch: 16 }, { wch: 10 }, { wch: 12 }, { wch: 12 }, { wch: 10 }]
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Moyennes')
    XLSX.writeFile(wb, `moyennes_${avStage || avCat}_${avBrigade || ''}.xlsx`)
  }

  return (
    <div>
      {/* Selectors */}
      <div className="drop-grid">
        <SelDropdown label="Catégorie" value={catLabel}
          options={CATEGORIES.map(c => c.label)} placeholder="Choisir"
          onSelect={label => { const c = CATEGORIES.find(x => x.label === label); if (c) changeCat(c.key) }} />
        <SelDropdown label="Stage" value={avStage} options={stages}
          placeholder="Choisir un stage" onSelect={s => { setAvStage(s); setAvSpec(null); setAvBrigade(null); setResults([]) }}
          disabled={!stages.length} />
        <SelDropdown label="Spécialité" value={avSpec} options={specs}
          placeholder={avStage ? 'Toutes les spécialités' : "Sélectionner un stage d'abord"}
          onSelect={sp => { setAvSpec(sp); setAvBrigade(null); setResults([]) }}
          disabled={!avStage || !specs.length} />
        <SelDropdown label="Brigade" value={avBrigade} options={brigades}
          placeholder={avSpec ? 'Toutes les brigades' : "Sélectionner une spécialité d'abord"}
          onSelect={b => { setAvBrigade(b); setResults([]) }} disabled={!avSpec || !brigades.length} />
      </div>

      {/* Matching notes with coefficient inputs */}
      {matching.length === 0
        ? <p className="dur-empty">Aucune fiche enregistrée pour cette sélection.</p>
        : (
          <>
            <div className="xl-sheet" style={{ '--xl-cols': '40px 40px 1fr 1fr 1fr 80px 100px 90px' }}>
              <div className="xl-row xl-row--head">
                <div className="xl-cell xl-cell--idx">#</div>
                <div className="xl-cell" style={{ justifyContent: 'center' }}>
                  <input type="checkbox" className="av-check"
                    title="Tout sélectionner"
                    checked={matching.length > 0 && matching.every(n => checked[n.id])}
                    ref={el => { if (el) el.indeterminate = matching.some(n => checked[n.id]) && !matching.every(n => checked[n.id]) }}
                    onChange={e => {
                      const all = e.target.checked
                      setChecked(prev => {
                        const next = { ...prev }
                        matching.forEach(n => { next[n.id] = all })
                        return next
                      })
                    }} />
                </div>
                <div className="xl-cell">Matière</div>
                <div className="xl-cell">Stage</div>
                <div className="xl-cell">Brigade</div>
                <div className="xl-cell xl-cell--num">Élèves</div>
                <div className="xl-cell">Date</div>
                <div className="xl-cell xl-cell--num">Coeff.</div>
              </div>
              {matching.map((note, i) => (
                <div key={note.id} className={`xl-row${checked[note.id] ? ' xl-row--selected' : ''}`}
                  data-cat={note.category} style={{ cursor: 'pointer' }}
                  onClick={() => setChecked(prev => ({ ...prev, [note.id]: !prev[note.id] }))}>
                  <div className="xl-cell xl-cell--idx">{i + 1}</div>
                  <div className="xl-cell" style={{ justifyContent: 'center' }}>
                    <input type="checkbox" className="av-check" checked={!!checked[note.id]}
                      onChange={e => setChecked(prev => ({ ...prev, [note.id]: e.target.checked }))}
                      onClick={e => e.stopPropagation()} />
                  </div>
                  <div className="xl-cell xl-cell--bold">{note.subject || '(sans matière)'}</div>
                  <div className="xl-cell">{note.stage || '—'}</div>
                  <div className="xl-cell xl-cell--muted">{note.brigade || '—'}</div>
                  <div className="xl-cell xl-cell--num">{note.rows.length}</div>
                  <div className="xl-cell xl-cell--mono">{new Date(note.savedAt).toLocaleDateString('fr-FR')}</div>
                  <div className="xl-cell xl-cell--num" onClick={e => e.stopPropagation()}>
                    <input className="av-coeff-input" type="number" min="0" step="0.5"
                      placeholder={note.coeff ?? 1}
                      value={coeffs[note.id] ?? (note.coeff ?? 1)}
                      onChange={e => setCoeffs(prev => ({ ...prev, [note.id]: e.target.value }))} />
                  </div>
                </div>
              ))}
            </div>
            <div className="av-actions">
              <button className="xl-action-btn"
                onClick={() => {
                  const allSelected = matching.length > 0 && matching.every(n => checked[n.id])
                  setChecked(prev => {
                    const next = { ...prev }
                    matching.forEach(n => { next[n.id] = !allSelected })
                    return next
                  })
                }}
                disabled={!matching.length}>
                {matching.length > 0 && matching.every(n => checked[n.id]) ? 'Tout désélectionner' : 'Tout sélectionner'}
              </button>
              <button className="marks-save-btn"
                disabled={!selectedNotes.length}
                onClick={calculate}>
                Calculer les moyennes ({selectedNotes.length})
              </button>
            </div>
          </>
        )
      }

      {/* Results table */}
      {results.length > 0 && (
        <div className="marks-panel" style={{ marginTop: 24 }}>
          <div className="marks-doc-header">
            <div className="marks-doc-title">Moyennes — {avStage || catLabel}{avBrigade ? ` · ${avBrigade}` : ''}</div>
            <div className="marks-doc-meta">
              {selectedNotes.map(n => (
                <span key={n.id}><strong>{n.subject || n.stage}</strong> ×{Number(coeffs[n.id]) || 1}</span>
              ))}
            </div>
          </div>
          <div className="xl-sheet" style={{ '--xl-cols': '40px 1fr 1fr 80px 130px 110px' }}>
            <div className="xl-row xl-row--head">
              <div className="xl-cell xl-cell--idx">#</div>
              <div className="xl-cell">Prénom</div>
              <div className="xl-cell">Nom</div>
              <div className="xl-cell">Grade</div>
              <div className="xl-cell">Matricule</div>
              <div className="xl-cell xl-cell--num">Moyenne</div>
            </div>
            {results.map((r, i) => (
              <div key={i} className="xl-row" style={{ cursor: 'default' }}>
                <div className="xl-cell xl-cell--idx">{i + 1}</div>
                <div className="xl-cell">{r.prenom}</div>
                <div className="xl-cell xl-cell--bold">{r.nom}</div>
                <div className="xl-cell xl-cell--muted">{r.grade || '—'}</div>
                <div className="xl-cell xl-cell--mono">{r.matricule || '—'}</div>
                <div className="xl-cell xl-cell--num xl-cell--avg">{r.moyenne}</div>
              </div>
            ))}
          </div>
          <div className="marks-save-row">
            {saveMsg && <span className="marks-save-msg">{saveMsg}</span>}
            <button className="marks-save-btn" onClick={async () => {
              if (!onSaveAverage || !results.length) return
              try {
                await onSaveAverage({
                  label: `${catLabel}${avStage ? ' — ' + avStage : ''}${avSpec ? ' · ' + avSpec : ''}${avBrigade ? ' · ' + avBrigade : ''}`,
                  category: avCat, catLabel,
                  stage:    avStage   || '',
                  speciality: avSpec  || '',
                  brigade:  avBrigade || '',
                  subjects: selectedNotes.map(n => ({
                    fiche_id: n.id,
                    subject: n.subject || n.stage,
                    coeff: Number(coeffs[n.id]) || n.coeff || 1,
                  })),
                  results: results.map(r => ({
                    prenom: r.prenom, nom: r.nom, grade: r.grade,
                    matricule: r.matricule, unite: r.unite, moyenne: r.moyenne,
                  })),
                })
                setSaveMsg('Moyennes enregistrées ✓')
                setTimeout(() => setSaveMsg(''), 2500)
              } catch (e) {
                setSaveMsg('Erreur: ' + e.message)
              }
            }}>Enregistrer les moyennes</button>
            <button className="marks-save-btn" onClick={exportResults} style={{ background: 'var(--surface-soft)', color: 'var(--text)', border: '1px solid var(--border)' }}>Exporter Excel</button>
          </div>
        </div>
      )}
    </div>
  )
}

/* ── ArchivePanel ────────────────────────────────────────────────────────── */
function ArchivePanel({ savedNotes, savedArchives, savedAverages = [], stageCatalog, stageStats, onSaveArchive, onDeleteArchive }) {
  const archives = savedArchives
  const [view,      setView]      = useState('list')
  const [expanded,  setExpanded]  = useState({})

  /* ── Create-form state ── */
  const [stageName,    setStageName]    = useState('')
  const [year,         setYear]         = useState('')
  const [selectedAvgId, setSelectedAvgId] = useState(null)
  const [pvRows,       setPvRows]       = useState([])
  const [pvFileName,   setPvFileName]   = useState('')
  const pvRef = useRef(null)

  const selectedAvg = savedAverages.find(a => a.id === selectedAvgId) || null

  /* PV import */
  const handlePv = e => {
    const file = e.target.files[0]
    if (!file) return
    setPvFileName(file.name)
    const reader = new FileReader()
    reader.onload = ({ target }) => {
      const wb   = XLSX.read(target.result, { type: 'array' })
      const ws   = wb.Sheets[wb.SheetNames[0]]
      const data = XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: '' })
      const headerIdx = Math.max(0, data.findIndex(r => r.some(c => /prénom|prenom|nom|matricule/i.test(String(c)))))
      const header = (data[headerIdx] || []).map(c =>
        String(c).trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''))
      const col = (name, fb) => { const i = header.findIndex(h => h === name); return i !== -1 ? i : header.findIndex(h => h.includes(name)) !== -1 ? header.findIndex(h => h.includes(name)) : fb }
      const iP = col('prenom',0), iN = col('nom',1), iG = col('grade',2), iM = col('matricule',3), iU = col('unite',4)
      const rows = data.slice(headerIdx + 1).map((cols, i) => {
        const prenom = String(cols[iP] ?? '').trim(); const nom = String(cols[iN] ?? '').trim()
        if (!prenom && !nom) return null
        return { id: i, prenom, nom, grade: String(cols[iG]??'').trim(), matricule: String(cols[iM]??'').trim(), unite: String(cols[iU]??'').trim() }
      }).filter(Boolean)
      setPvRows(rows)
    }
    reader.readAsArrayBuffer(file)
    e.target.value = ''
  }

  const resetForm = () => {
    setStageName(''); setYear(''); setSelectedAvgId(null); setPvRows([]); setPvFileName('')
  }

  const saveArchive = async () => {
    if (!selectedAvg) return
    await onSaveArchive({
      stageName, year,
      catLabel: selectedAvg.catLabel || '',
      stage:    selectedAvg.stage    || '',
      brigade:  selectedAvg.brigade  || '',
      subjects: selectedAvg.subjects || [],
      averages: selectedAvg.results  || [],
      pvRows, pvFileName,
    })
    resetForm()
    setView('list')
  }

  const deleteArchive = id => onDeleteArchive(id)

  const exportArchiveExcel = arc => {
    const header   = ['#', 'Prénom', 'Nom', 'Grade', 'Matricule', 'Unité', 'Moyenne']
    const dataRows = arc.averages.map((r, i) => [i + 1, r.prenom, r.nom, r.grade, r.matricule, r.unite, Number(r.moyenne)])
    const wb  = XLSX.utils.book_new()
    const ws1 = XLSX.utils.aoa_to_sheet([
      [`Archive : ${arc.stageName} — ${arc.year}`], [], header,
      ...dataRows
    ])
    ws1['!cols'] = [{ wch: 4 }, { wch: 16 }, { wch: 16 }, { wch: 10 }, { wch: 12 }, { wch: 12 }, { wch: 10 }]
    XLSX.utils.book_append_sheet(wb, ws1, 'Moyennes')
    if (arc.pvRows.length) {
      const pvHeader = ['#', 'Prénom', 'Nom', 'Grade', 'Matricule', 'Unité']
      const pvData = arc.pvRows.map((r, i) => [i + 1, r.prenom, r.nom, r.grade, r.matricule, r.unite])
      const ws2 = XLSX.utils.aoa_to_sheet([pvHeader, ...pvData])
      XLSX.utils.book_append_sheet(wb, ws2, 'PV')
    }
    XLSX.writeFile(wb, `archive_${arc.stageName}_${arc.year}.xlsx`)
  }

  /* ── Render ── */
  if (view === 'create') return (
    <div>
      <button className="back-btn" onClick={() => { resetForm(); setView('list') }}>← Retour</button>
      <div className="section-header" style={{ marginTop: 12 }}>
        <div className="section-title">Nouvelle archive</div>
      </div>

      {/* Stage + Year */}
      <div className="arc-meta-row">
        <div className="sel-drop-wrap">
          <div className="sel-drop-label">Nom du stage :</div>
          <input className="sel-drop-btn sel-drop-input" type="text" placeholder="Nom du stage"
            value={stageName} onChange={e => setStageName(e.target.value)} />
        </div>
        <div className="sel-drop-wrap">
          <div className="sel-drop-label">Année :</div>
          <input className="sel-drop-btn sel-drop-input" type="text" placeholder="ex : 2024-2025"
            value={year} onChange={e => setYear(e.target.value)} />
        </div>
      </div>

      {/* Select a saved average */}
      <div className="arc-section">
        <div className="arc-section-title">Sélectionner les moyennes enregistrées</div>
        {savedAverages.length === 0
          ? <p className="dur-empty">Aucune moyenne enregistrée — calculez et enregistrez d'abord des moyennes dans l'onglet Notes.</p>
          : (
            <div className="xl-sheet" style={{ '--xl-cols': '40px 40px 1fr 1fr 1fr 70px 70px 100px' }}>
              <div className="xl-row xl-row--head">
                <div className="xl-cell xl-cell--idx">#</div>
                <div className="xl-cell"></div>
                <div className="xl-cell">Catégorie</div>
                <div className="xl-cell">Stage</div>
                <div className="xl-cell">Brigade</div>
                <div className="xl-cell xl-cell--num">Élèves</div>
                <div className="xl-cell xl-cell--num">Mat.</div>
                <div className="xl-cell">Date</div>
              </div>
              {savedAverages.map((av, i) => (
                <div key={av.id} className={`xl-row${selectedAvgId === av.id ? ' xl-row--selected' : ''}`}
                  onClick={() => setSelectedAvgId(av.id === selectedAvgId ? null : av.id)}
                  style={{ cursor: 'pointer' }}>
                  <div className="xl-cell xl-cell--idx">{i + 1}</div>
                  <div className="xl-cell" style={{ justifyContent: 'center' }}>
                    <input type="radio" className="av-check"
                      checked={selectedAvgId === av.id}
                      onChange={() => setSelectedAvgId(av.id)}
                      onClick={e => e.stopPropagation()} />
                  </div>
                  <div className="xl-cell xl-cell--bold">{av.catLabel || '—'}</div>
                  <div className="xl-cell">{av.stage || '—'}</div>
                  <div className="xl-cell xl-cell--muted">{av.brigade || '—'}</div>
                  <div className="xl-cell xl-cell--num">{av.results?.length || 0}</div>
                  <div className="xl-cell xl-cell--num">{av.subjects?.length || 0}</div>
                  <div className="xl-cell xl-cell--mono">{new Date(av.savedAt).toLocaleDateString('fr-FR')}</div>
                </div>
              ))}
            </div>
          )
        }
      </div>

      {/* PV import */}
      <div className="arc-section">
        <div className="arc-section-title">Importer le PV</div>
        <input type="file" accept=".xlsx,.xls,.csv" ref={pvRef} style={{ display: 'none' }} onChange={handlePv} />
        <div className="drop-import-row">
          <button className="drop-import-btn" onClick={() => pvRef.current?.click()}>
            {pvFileName ? `📄 ${pvFileName}` : 'Importer le PV (.xlsx)'}
          </button>
          {pvRows.length > 0 && <span className="drop-import-info">{pvRows.length} lignes importées</span>}
        </div>
      </div>

      {/* Save */}
      <div className="marks-save-row" style={{ marginTop: 20, background: 'transparent', border: 'none', padding: 0, justifyContent: 'flex-start' }}>
        <button className="marks-save-btn"
          disabled={!stageName.trim() || !year.trim() || !selectedAvgId}
          onClick={saveArchive}>
          Enregistrer l'archive
        </button>
      </div>
    </div>
  )

  /* List view */
  return (
    <div>
      <div className="section-header">
        <div>
          <div className="section-title">Archive</div>
          <div className="section-sub">{archives.length} archive{archives.length !== 1 ? 's' : ''}</div>
        </div>
        <button className="marks-save-btn" onClick={() => setView('create')}>+ Nouvelle archive</button>
      </div>

      {archives.length === 0
        ? <div className="placeholder-view"><p>Aucune archive. Cliquez sur "+ Nouvelle archive" pour commencer.</p></div>
        : (
          <div className="xl-sheet" style={{ '--xl-cols': '40px 1fr 90px 110px 1fr 70px 70px 1fr 100px 220px' }}>
            <div className="xl-row xl-row--head">
              <div className="xl-cell xl-cell--idx">#</div>
              <div className="xl-cell">Stage</div>
              <div className="xl-cell">Année</div>
              <div className="xl-cell">Catégorie</div>
              <div className="xl-cell">Brigade</div>
              <div className="xl-cell xl-cell--num">Élèves</div>
              <div className="xl-cell xl-cell--num">Mat.</div>
              <div className="xl-cell">PV</div>
              <div className="xl-cell">Date</div>
              <div className="xl-cell">Actions</div>
            </div>
            {archives.map((arc, i) => (
              <React.Fragment key={arc.id}>
                <div className="xl-row" style={{ cursor: 'default' }}>
                  <div className="xl-cell xl-cell--idx">{i + 1}</div>
                  <div className="xl-cell xl-cell--bold">{arc.stageName || '—'}</div>
                  <div className="xl-cell xl-cell--mono">{arc.year || '—'}</div>
                  <div className="xl-cell xl-cell--muted">{arc.catLabel || '—'}</div>
                  <div className="xl-cell xl-cell--muted">{arc.brigade || '—'}</div>
                  <div className="xl-cell xl-cell--num">{arc.averages.length}</div>
                  <div className="xl-cell xl-cell--num">{arc.subjects.length}</div>
                  <div className="xl-cell xl-cell--muted">{arc.pvFileName || '—'}</div>
                  <div className="xl-cell xl-cell--mono">{new Date(arc.createdAt).toLocaleDateString('fr-FR')}</div>
                  <div className="xl-cell xl-cell--actions">
                    <button className="xl-action-btn" onClick={() => setExpanded(p => ({ ...p, [arc.id]: !p[arc.id] }))}>
                      {expanded[arc.id] ? 'Masquer' : 'Voir'}
                    </button>
                    <button className="xl-action-btn xl-action-btn--primary" onClick={() => exportArchiveExcel(arc)}>
                      Excel
                    </button>
                    <button className="xl-action-btn xl-action-btn--danger" onClick={() => {
                      if (window.confirm('Supprimer cette archive ?')) deleteArchive(arc.id)
                    }}>
                      Suppr.
                    </button>
                  </div>
                </div>
                {expanded[arc.id] && arc.averages.length > 0 && (
                  <div className="xl-row xl-row--expanded">
                    <div className="xl-expanded-content">
                      <div className="xl-sheet" style={{ '--xl-cols': '40px 1fr 1fr 80px 130px 110px' }}>
                        <div className="xl-row xl-row--head">
                          <div className="xl-cell xl-cell--idx">#</div>
                          <div className="xl-cell">Prénom</div>
                          <div className="xl-cell">Nom</div>
                          <div className="xl-cell">Grade</div>
                          <div className="xl-cell">Matricule</div>
                          <div className="xl-cell xl-cell--num">Moyenne</div>
                        </div>
                        {arc.averages.map((r, j) => (
                          <div key={j} className="xl-row" style={{ cursor: 'default' }}>
                            <div className="xl-cell xl-cell--idx">{j + 1}</div>
                            <div className="xl-cell">{r.prenom}</div>
                            <div className="xl-cell xl-cell--bold">{r.nom}</div>
                            <div className="xl-cell xl-cell--muted">{r.grade || '—'}</div>
                            <div className="xl-cell xl-cell--mono">{r.matricule || '—'}</div>
                            <div className="xl-cell xl-cell--num xl-cell--avg">{r.moyenne}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </React.Fragment>
            ))}
          </div>
        )
      }
    </div>
  )
}

/* ── StagiairesTab ───────────────────────────────────────────────────────── */
function StagiairesTab({ savedNotes }) {
  const [search,        setSearch]        = useState('')
  const [selected,      setSelected]      = useState(null)
  const [filterCat,     setFilterCat]     = useState(null)
  const [filterStage,   setFilterStage]   = useState(null)
  const [filterSpec,    setFilterSpec]    = useState(null)
  const [filterBrigade, setFilterBrigade] = useState(null)
  const [sortBy,        setSortBy]        = useState('name')  // 'name' | 'average'

  /* Build unique stagiaires from all fiche rows */
  const stagiaires = useMemo(() => {
    const map = new Map()
    savedNotes.forEach(fiche => {
      fiche.rows.forEach(row => {
        const key = row.matricule || `${row.prenom}__${row.nom}`
        if (!map.has(key)) {
          map.set(key, {
            key,
            matricule: row.matricule,
            prenom:    row.prenom,
            nom:       row.nom,
            grade:     row.grade,
            unite:     row.unite,
            category:  fiche.category,
            catLabel:  fiche.catLabel,
            marks:     [],
          })
        }
        const s = map.get(key)
        if (!s.grade && row.grade) s.grade = row.grade
        if (!s.unite && row.unite) s.unite = row.unite
        s.marks.push({
          ficheId:    fiche.id,
          stage:      fiche.stage,
          speciality: fiche.speciality || '',
          brigade:    fiche.brigade,
          subject:   fiche.subject || fiche.stage,
          coeff:     fiche.coeff || 1,
          dateTest:  fiche.dateTest,
          savedAt:   fiche.savedAt,
          note:      row.note,
        })
      })
    })
    return Array.from(map.values()).sort((a, b) => (a.nom || '').localeCompare(b.nom || ''))
  }, [savedNotes])

  /* Available stages — restricted to selected category */
  const stageOptions = useMemo(() => {
    const pool = filterCat ? savedNotes.filter(f => f.category === filterCat) : savedNotes
    return [...new Set(pool.map(f => f.stage).filter(Boolean))].sort()
  }, [savedNotes, filterCat])

  /* Available specialities — restricted to selected stage */
  const specOptions = useMemo(() => {
    const pool = filterStage ? savedNotes.filter(f => f.stage === filterStage) : savedNotes
    return [...new Set(pool.map(f => f.speciality).filter(Boolean))].sort()
  }, [savedNotes, filterStage])

  /* Available brigades — restricted to selected stage */
  const brigadeOptions = useMemo(() => {
    const pool = filterStage ? savedNotes.filter(f => f.stage === filterStage) : savedNotes
    return [...new Set(pool.map(f => f.brigade).filter(Boolean))].sort()
  }, [savedNotes, filterStage])

  /* Compute per-student averages on FILTERED marks; drop students with no matching marks */
  const filtered = useMemo(() => {
    if (!filterStage) return []          // nothing to show until a stage is chosen
    const q = search.trim().toLowerCase()

    const rows = stagiaires.map(s => {
      const fm = s.marks.filter(m =>
        m.stage === filterStage &&
        (!filterSpec    || m.speciality === filterSpec)  &&
        (!filterBrigade || m.brigade    === filterBrigade)
      )
      if (fm.length === 0) return null
      let sum = 0, total = 0, counted = 0
      fm.forEach(m => {
        const v = m.note === '' || m.note == null ? null : Number(m.note)
        const c = Number(m.coeff) || 1
        if (v !== null && !isNaN(v)) { sum += v * c; total += c; counted++ }
      })
      return {
        ...s,
        filteredMarks: fm,
        avg: total > 0 ? sum / total : null,
        counted,
      }
    })
    .filter(s => {
      if (!s) return false
      if (!q) return true
      return (
        (s.nom       || '').toLowerCase().includes(q) ||
        (s.prenom    || '').toLowerCase().includes(q) ||
        (s.matricule || '').toLowerCase().includes(q)
      )
    })

    if (sortBy === 'average') {
      rows.sort((a, b) => (b.avg ?? -Infinity) - (a.avg ?? -Infinity))
    } else {
      rows.sort((a, b) => (a.nom || '').localeCompare(b.nom || ''))
    }
    return rows
  }, [stagiaires, search, filterCat, filterStage, filterSpec, filterBrigade, sortBy])

  const stagiaire = selected ? stagiaires.find(s => s.key === selected) : null

  /* Weighted average across all marks */
  const moyenne = useMemo(() => {
    if (!stagiaire) return null
    let sum = 0, total = 0
    stagiaire.marks.forEach(m => {
      const v = m.note === '' || m.note == null ? null : Number(m.note)
      const c = Number(m.coeff) || 1
      if (v !== null && !isNaN(v)) { sum += v * c; total += c }
    })
    return total > 0 ? (sum / total).toFixed(2) : null
  }, [stagiaire])

  const exportBulletin = () => {
    if (!stagiaire) return
    const header = ['#', 'Matière', 'Stage', 'Brigade', 'Date', 'Note /20', 'Coeff']
    const rows = stagiaire.marks.map((m, i) => [
      i + 1, m.subject, m.stage, m.brigade,
      m.dateTest || (m.savedAt ? m.savedAt.slice(0, 10) : ''),
      m.note === '' || m.note == null ? '' : Number(m.note),
      Number(m.coeff) || 1,
    ])
    const ws = XLSX.utils.aoa_to_sheet([
      [`Bulletin — ${stagiaire.prenom} ${stagiaire.nom}`],
      [`Matricule : ${stagiaire.matricule || '—'}`, `Grade : ${stagiaire.grade || '—'}`, `Unité : ${stagiaire.unite || '—'}`],
      [`Catégorie : ${stagiaire.catLabel || stagiaire.category || ''}`],
      [],
      header,
      ...rows,
      [],
      ['', '', '', '', 'Moyenne générale', moyenne ?? '—'],
    ])
    ws['!cols'] = [{ wch: 4 }, { wch: 24 }, { wch: 20 }, { wch: 16 }, { wch: 12 }, { wch: 10 }, { wch: 8 }]
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Bulletin')
    XLSX.writeFile(wb, `bulletin_${stagiaire.nom || ''}_${stagiaire.matricule || ''}.xlsx`)
  }

  return (
    <div>
      <div className="section-header">
        <div>
          <div className="section-title">Stagiaires</div>
          <div className="section-sub">{stagiaires.length} stagiaire{stagiaires.length !== 1 ? 's' : ''} · {savedNotes.length} fiche{savedNotes.length !== 1 ? 's' : ''}</div>
        </div>
      </div>

      {/* Search + back */}
      <div className="stg-search-wrap">
        <input className="stg-search-input" type="text"
          placeholder="Rechercher par nom, prénom ou matricule…"
          value={search} onChange={e => setSearch(e.target.value)} />
        {selected && (
          <button className="btn btn-sm" style={{ border: '1px solid var(--border)', background: 'var(--surface-soft)' }}
            onClick={() => setSelected(null)}>← Retour à la liste</button>
        )}
      </div>

      {/* Category buttons — only visible in list mode */}
      {!stagiaire && (
        <div className="stg-cat-tabs">
          <button
            className={`stg-cat-btn${!filterCat ? ' active' : ''}`}
            onClick={() => { setFilterCat(null); setFilterStage(null); setFilterSpec(null); setFilterBrigade(null) }}>
            Toutes
          </button>
          {CATEGORIES.map(c => (
            <button key={c.key}
              className={`stg-cat-btn${filterCat === c.key ? ' active' : ''}`}
              style={filterCat === c.key ? { background: c.color, borderColor: c.color, color: c.color === '#ffffff' ? '#1a1d23' : '#fff' } : { borderColor: c.color, color: c.color === '#ffffff' ? 'var(--text)' : c.color }}
              onClick={() => { setFilterCat(c.key); setFilterStage(null); setFilterSpec(null); setFilterBrigade(null) }}>
              {c.label}
            </button>
          ))}
        </div>
      )}

      {/* Filters — only visible in list mode */}
      {!stagiaire && (
        <div className="stg-filters">
          <SelDropdown label="Stage" value={filterStage} options={stageOptions}
            placeholder="Tous les stages"
            onSelect={s => { setFilterStage(s); setFilterSpec(null); setFilterBrigade(null) }} />
          <SelDropdown label="Spécialité" value={filterSpec} options={specOptions}
            placeholder={filterStage ? 'Toutes les spécialités' : 'Stage requis'}
            onSelect={sp => { setFilterSpec(sp); setFilterBrigade(null) }}
            disabled={!filterStage || !specOptions.length} />
          <SelDropdown label="Brigade" value={filterBrigade} options={brigadeOptions}
            placeholder={filterStage ? 'Toutes les brigades' : 'Stage requis'}
            onSelect={setFilterBrigade}
            disabled={!filterStage || !brigadeOptions.length} />
          <div className="sel-drop-wrap">
            <div className="sel-drop-label">Trier par :</div>
            <div className="stg-sort-toggle">
              <button className={`stg-sort-btn${sortBy === 'name' ? ' active' : ''}`}
                onClick={() => setSortBy('name')}>Nom</button>
              <button className={`stg-sort-btn${sortBy === 'average' ? ' active' : ''}`}
                onClick={() => setSortBy('average')}>Moyenne</button>
            </div>
          </div>
          {(filterStage || filterSpec || filterBrigade) && (
            <button className="btn btn-sm stg-clear-btn"
              onClick={() => { setFilterStage(null); setFilterSpec(null); setFilterBrigade(null); setFilterCat(null) }}>
              Réinitialiser
            </button>
          )}
        </div>
      )}

      {/* Bulletin view */}
      {stagiaire ? (
        <div className="bulletin">
          <div className="bulletin-header">
            <div>
              <div className="bulletin-name">{stagiaire.prenom} {stagiaire.nom}</div>
              <div className="bulletin-meta">
                {stagiaire.matricule && <span><strong>Matricule :</strong> {stagiaire.matricule}</span>}
                {stagiaire.grade     && <span><strong>Grade :</strong> {stagiaire.grade}</span>}
                {stagiaire.unite     && <span><strong>Unité :</strong> {stagiaire.unite}</span>}
                {stagiaire.catLabel  && <span><strong>Catégorie :</strong> {stagiaire.catLabel}</span>}
              </div>
            </div>
            <button className="marks-save-btn" onClick={exportBulletin}>Exporter Excel</button>
          </div>

          <div className="xl-sheet xl-sheet--bulletin" style={{ '--xl-cols': '40px 2fr 1.5fr 1.2fr 110px 70px 90px' }}>
            <div className="xl-row xl-row--head">
              <div className="xl-cell xl-cell--idx">#</div>
              <div className="xl-cell">Matière</div>
              <div className="xl-cell">Stage</div>
              <div className="xl-cell">Brigade</div>
              <div className="xl-cell">Date</div>
              <div className="xl-cell xl-cell--num">Coeff</div>
              <div className="xl-cell xl-cell--num">Note /20</div>
            </div>
            {stagiaire.marks.length === 0
              ? <div className="xl-row"><div className="xl-cell" style={{ gridColumn: '1 / -1', color: 'var(--text-muted)' }}>Aucune note enregistrée.</div></div>
              : stagiaire.marks.map((m, i) => (
                  <div key={i} className="xl-row">
                    <div className="xl-cell xl-cell--idx">{i + 1}</div>
                    <div className="xl-cell xl-cell--bold">{m.subject}</div>
                    <div className="xl-cell">{m.stage}</div>
                    <div className="xl-cell">{m.brigade || '—'}</div>
                    <div className="xl-cell xl-cell--mono">{m.dateTest || (m.savedAt ? m.savedAt.slice(0, 10) : '—')}</div>
                    <div className="xl-cell xl-cell--num">{Number(m.coeff) || 1}</div>
                    <div className="xl-cell xl-cell--num xl-cell--avg">
                      {m.note === '' || m.note == null ? '—' : m.note}
                    </div>
                  </div>
                ))
            }
            {moyenne !== null && (
              <div className="xl-row xl-row--total">
                <div className="xl-cell xl-cell--idx"></div>
                <div className="xl-cell xl-cell--bold" style={{ gridColumn: '2 / 7' }}>Moyenne générale</div>
                <div className="xl-cell xl-cell--num xl-cell--avg xl-cell--bold">{moyenne}</div>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Excel-style stagiaires sheet */
        filtered.length === 0
          ? <div className="placeholder-view"><p>
              {stagiaires.length === 0
                ? "Aucun stagiaire — importez une fiche dans l'onglet Insertion."
                : !filterStage
                  ? 'Sélectionnez un stage pour afficher les stagiaires.'
                  : 'Aucun stagiaire trouvé pour ce stage.'}
            </p></div>
          : (
            <div className="xl-sheet" style={{ '--xl-cols': '40px 1fr 1fr 130px 80px 1fr 110px' }}>
              <div className="xl-row xl-row--head">
                <div className="xl-cell xl-cell--idx">#</div>
                <div className="xl-cell">Prénom</div>
                <div className="xl-cell">Nom</div>
                <div className="xl-cell">Matricule</div>
                <div className="xl-cell">Grade</div>
                <div className="xl-cell">Unité</div>
                <div className="xl-cell xl-cell--num">Moyenne</div>
              </div>
              {filtered.map((s, i) => {
                const rankable = sortBy === 'average' && s.avg !== null
                const topClass = rankable && i < 3 ? ` xl-row--top${i + 1}` : ''
                return (
                  <div key={s.key} className={`xl-row${topClass}`} data-cat={s.category} onClick={() => setSelected(s.key)}>
                    <div className="xl-cell xl-cell--idx">{i + 1}</div>
                    <div className="xl-cell">{s.prenom || '—'}</div>
                    <div className="xl-cell xl-cell--bold">{s.nom || '—'}</div>
                    <div className="xl-cell xl-cell--mono">{s.matricule || '—'}</div>
                    <div className="xl-cell">{s.grade || '—'}</div>
                    <div className="xl-cell">{s.unite || '—'}</div>
                    <div className="xl-cell xl-cell--num xl-cell--avg">
                      {s.avg !== null ? s.avg.toFixed(2) : '—'}
                    </div>
                  </div>
                )
              })}
            </div>
          )
      )}
    </div>
  )
}

/* ── Stage countdown helper ──────────────────────────────────────────────
   Returns days/weeks elapsed and remaining for a stage, given start_date and
   duration_weeks. Status: 'upcoming' | 'ongoing' | 'finished' | 'unknown'. */
function stageCountdown(startDate, durationWeeks) {
  if (!startDate || !durationWeeks) return { status: 'unknown' }
  const today = new Date(); today.setHours(0, 0, 0, 0)
  const start = new Date(startDate); start.setHours(0, 0, 0, 0)
  const totalDays = durationWeeks * 7
  const end = new Date(start); end.setDate(end.getDate() + totalDays)
  const elapsedDays   = Math.floor((today - start) / 86400000)
  const remainingDays = Math.ceil ((end - today)   / 86400000)
  if (today < start) return { status: 'upcoming',  startsInDays: Math.ceil((start - today) / 86400000), totalDays, durationWeeks }
  if (today >= end)  return { status: 'finished',  endedDaysAgo: Math.floor((today - end) / 86400000), totalDays, durationWeeks }
  const progress = Math.min(1, Math.max(0, elapsedDays / totalDays))
  return {
    status:           'ongoing',
    elapsedDays, remainingDays,
    elapsedWeeks:     Math.floor(elapsedDays / 7),
    remainingWeeks:   Math.ceil (remainingDays / 7),
    totalDays, durationWeeks,
    progress,
  }
}

/* ── CalendarTab ─────────────────────────────────────────────────────────── */
function daysUntil(dateStr) {
  if (!dateStr) return Infinity
  const today = new Date(); today.setHours(0, 0, 0, 0)
  const d = new Date(dateStr); d.setHours(0, 0, 0, 0)
  return Math.round((d - today) / (1000 * 60 * 60 * 24))
}

function CalendarTab({ scheduledExams, stageCatalog, stageStats, onCreate, onDelete }) {
  const today = new Date()
  const [viewMonth, setViewMonth] = useState(today.getMonth())
  const [viewYear,  setViewYear]  = useState(today.getFullYear())
  const [showForm,  setShowForm]  = useState(false)

  // Form state
  const [title,    setTitle]    = useState('')
  const [date,     setDate]     = useState('')
  const [endDate,  setEndDate]  = useState('')
  const [time,     setTime]     = useState('')
  const [kind,     setKind]     = useState('final')
  const [insCat,   setInsCat]   = useState('OFFICIER')
  const [stage,    setStage]    = useState('')
  const [spec,     setSpec]     = useState('')
  const [brigade,  setBrigade]  = useState('')
  const [subject,  setSubject]  = useState('')
  const [location, setLocation] = useState('')
  const [descr,    setDescr]    = useState('')
  const [saveMsg,  setSaveMsg]  = useState('')

  const stages = stageCatalog[insCat] || []
  const stageEntry = stageStats.find(e => e.category === insCat && e.stage === stage)
  const specs    = (stageEntry?.specialities || []).map(s => s.name)
  const brigades = spec ? (stageEntry?.specialities.find(s => s.name === spec)?.brigades || []) : []

  const resetForm = () => {
    setTitle(''); setDate(''); setEndDate(''); setTime(''); setKind('final')
    setStage(''); setSpec(''); setBrigade(''); setSubject(''); setLocation(''); setDescr('')
  }

  const submit = async () => {
    if (!title.trim() || !date) return
    try {
      await onCreate({
        title: title.trim(),
        exam_date: date,
        end_date: endDate || date,
        exam_time: time || null,
        kind,
        category: insCat, cat_label: CATEGORIES.find(c => c.key === insCat)?.label || '',
        stage, speciality: spec, brigade, subject, location, description: descr,
      })
      resetForm(); setShowForm(false); setSaveMsg('Examen programmé ✓')
      setTimeout(() => setSaveMsg(''), 2500)
    } catch (e) {
      setSaveMsg('Erreur: ' + e.message)
    }
  }

  // Calendar grid
  const firstDay = new Date(viewYear, viewMonth, 1)
  const lastDay  = new Date(viewYear, viewMonth + 1, 0)
  const startWeekday = (firstDay.getDay() + 6) % 7   // make Monday = 0
  const daysInMonth = lastDay.getDate()
  const cells = []
  for (let i = 0; i < startWeekday; i++) cells.push(null)
  for (let d = 1; d <= daysInMonth; d++) cells.push(d)

  // For each calendar day, find exams whose [examDate..endDate] range covers it.
  const examsByDay = {}
  scheduledExams.forEach(ex => {
    const start = new Date(ex.examDate); start.setHours(0,0,0,0)
    const end   = new Date(ex.endDate || ex.examDate); end.setHours(0,0,0,0)
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      if (d.getMonth() !== viewMonth || d.getFullYear() !== viewYear) continue
      const k = d.getDate()
      const isStart = d.getTime() === start.getTime()
      const isEnd   = d.getTime() === end.getTime()
      if (!examsByDay[k]) examsByDay[k] = []
      examsByDay[k].push({ ...ex, isStart, isEnd })
    }
  })

  const upcomingSorted = [...scheduledExams]
    .map(e => ({ ...e, days: daysUntil(e.examDate) }))
    .filter(e => e.days >= 0)
    .sort((a, b) => a.days - b.days)

  const prevMonth = () => { if (viewMonth === 0) { setViewMonth(11); setViewYear(viewYear - 1) } else setViewMonth(viewMonth - 1) }
  const nextMonth = () => { if (viewMonth === 11) { setViewMonth(0); setViewYear(viewYear + 1) } else setViewMonth(viewMonth + 1) }

  const monthName = new Date(viewYear, viewMonth, 1).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
  const weekdays = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim']

  return (
    <div>
      <div className="section-header">
        <div>
          <div className="section-title">Calendrier des examens</div>
          <div className="section-sub">{scheduledExams.length} examen{scheduledExams.length !== 1 ? 's' : ''} programmé{scheduledExams.length !== 1 ? 's' : ''}</div>
        </div>
        <button className="marks-save-btn" onClick={() => setShowForm(s => !s)}>
          {showForm ? 'Annuler' : '+ Programmer un examen'}
        </button>
      </div>

      {saveMsg && <div className="cal-msg">{saveMsg}</div>}

      {/* Form */}
      {showForm && (
        <div className="cal-form">
          <h3 className="cal-form-title">Nouvel examen</h3>
          <div className="cal-form-grid">
            <label className="cal-field cal-field--wide">
              <span>Titre *</span>
              <input type="text" value={title} onChange={e => setTitle(e.target.value)}
                placeholder="ex : Examen de mathématiques" />
            </label>
            <label className="cal-field">
              <span>Date de début *</span>
              <input type="date" value={date} onChange={e => setDate(e.target.value)} />
            </label>
            <label className="cal-field">
              <span>Date de fin</span>
              <input type="date" value={endDate} min={date || undefined}
                onChange={e => setEndDate(e.target.value)} />
            </label>
            <label className="cal-field">
              <span>Heure</span>
              <input type="time" value={time} onChange={e => setTime(e.target.value)} />
            </label>
            <label className="cal-field">
              <span>Type</span>
              <select value={kind} onChange={e => setKind(e.target.value)}>
                <option value="final">Examen final</option>
                <option value="partiel">Examen partiel</option>
                <option value="devoir">Devoir</option>
                <option value="autre">Autre</option>
              </select>
            </label>
            <label className="cal-field">
              <span>Catégorie</span>
              <select value={insCat} onChange={e => { setInsCat(e.target.value); setStage(''); setSpec(''); setBrigade('') }}>
                {CATEGORIES.map(c => <option key={c.key} value={c.key}>{c.label}</option>)}
              </select>
            </label>
            <label className="cal-field">
              <span>Stage</span>
              <select value={stage} onChange={e => { setStage(e.target.value); setSpec(''); setBrigade('') }}>
                <option value="">—</option>
                {stages.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </label>
            <label className="cal-field">
              <span>Spécialité</span>
              <select value={spec} onChange={e => { setSpec(e.target.value); setBrigade('') }} disabled={!stage}>
                <option value="">—</option>
                {specs.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </label>
            <label className="cal-field">
              <span>Brigade</span>
              <select value={brigade} onChange={e => setBrigade(e.target.value)} disabled={!spec}>
                <option value="">—</option>
                {brigades.map(b => <option key={b} value={b}>{b}</option>)}
              </select>
            </label>
            <label className="cal-field">
              <span>Matière</span>
              <input type="text" value={subject} onChange={e => setSubject(e.target.value)} placeholder="ex : Mathématiques" />
            </label>
            <label className="cal-field">
              <span>Lieu</span>
              <input type="text" value={location} onChange={e => setLocation(e.target.value)} placeholder="ex : Amphithéâtre A" />
            </label>
            <label className="cal-field cal-field--wide">
              <span>Description</span>
              <textarea rows="2" value={descr} onChange={e => setDescr(e.target.value)} />
            </label>
          </div>
          <div className="cal-form-actions">
            <button className="marks-save-btn" disabled={!title.trim() || !date} onClick={submit}>
              Enregistrer
            </button>
          </div>
        </div>
      )}

      <div className="cal-layout">
        {/* Upcoming list — on top */}
        <div className="cal-upcoming">
          <h3 className="cal-upcoming-title">À venir</h3>
          {upcomingSorted.length === 0
            ? <div className="placeholder-view"><p>Aucun examen à venir.</p></div>
            : <div className="xl-sheet" style={{ '--xl-cols': '90px 1fr 160px 70px 50px' }}>
                <div className="xl-row xl-row--head">
                  <div className="xl-cell">Compte à rebours</div>
                  <div className="xl-cell">Examen</div>
                  <div className="xl-cell">Période</div>
                  <div className="xl-cell">Heure</div>
                  <div className="xl-cell"></div>
                </div>
                {upcomingSorted.map(ex => {
                  const multi = ex.endDate && ex.endDate !== ex.examDate
                  return (
                    <div key={ex.id} className="xl-row" data-cat={ex.category} style={{ cursor: 'default' }}>
                      <div className="xl-cell">
                        <span className={`cal-countdown${ex.days <= 7 ? ' cal-countdown--urgent' : ''}${ex.days === 0 ? ' cal-countdown--today' : ''}`}>
                          {ex.days === 0 ? "Aujourd'hui" : `J-${ex.days}`}
                        </span>
                      </div>
                      <div className="xl-cell">
                        <div className="xl-cell-stack">
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <span className={`cal-kind-badge cal-kind-badge--${ex.kind || 'final'}`}>
                              {ex.kind === 'final' ? 'FINAL' : ex.kind === 'partiel' ? 'PARTIEL' : ex.kind === 'devoir' ? 'DEVOIR' : 'AUTRE'}
                            </span>
                            <span className="xl-cell--bold">{ex.title}</span>
                          </div>
                          <span className="xl-cell--muted" style={{ fontSize: '0.78rem' }}>
                            {[ex.catLabel, ex.stage, ex.speciality, ex.brigade].filter(Boolean).join(' · ')}
                          </span>
                        </div>
                      </div>
                      <div className="xl-cell xl-cell--mono" style={{ fontSize: '0.78rem' }}>
                        {new Date(ex.examDate).toLocaleDateString('fr-FR')}
                        {multi && <> → {new Date(ex.endDate).toLocaleDateString('fr-FR')}</>}
                      </div>
                      <div className="xl-cell xl-cell--muted">{ex.examTime ? ex.examTime.slice(0, 5) : '—'}</div>
                      <div className="xl-cell xl-cell--actions">
                        <button className="xl-action-btn xl-action-btn--danger"
                          onClick={() => { if (window.confirm('Supprimer cet examen ?')) onDelete(ex.id) }}>
                          <Icon name="trash" size={14} />
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
          }
        </div>

        {/* Calendar grid — below the table */}
        <div className="cal-grid-wrap">
          <div className="cal-grid-head">
            <button className="cal-nav-btn" onClick={prevMonth}>‹</button>
            <span className="cal-month">{monthName}</span>
            <button className="cal-nav-btn" onClick={nextMonth}>›</button>
          </div>
          <div className="cal-grid">
            {weekdays.map(d => <div key={d} className="cal-weekday">{d}</div>)}
            {cells.map((d, i) => {
              if (d === null) return <div key={`e${i}`} className="cal-day cal-day--empty" />
              const dayExams = examsByDay[d] || []
              const isToday = today.getDate() === d && today.getMonth() === viewMonth && today.getFullYear() === viewYear
              return (
                <div key={d} className={`cal-day${isToday ? ' cal-day--today' : ''}${dayExams.length ? ' cal-day--has-exam' : ''}`}>
                  <span className="cal-day-num">{d}</span>
                  {dayExams.map(ex => {
                    const cls = [
                      'cal-exam',
                      `cal-exam--${ex.kind || 'final'}`,
                      ex.isStart ? 'cal-exam--start' : '',
                      ex.isEnd   ? 'cal-exam--end'   : '',
                      (!ex.isStart && !ex.isEnd) ? 'cal-exam--mid' : '',
                    ].filter(Boolean).join(' ')
                    return (
                      <div key={ex.id} className={cls} data-cat={ex.category}
                        title={`${ex.title}${ex.endDate && ex.endDate !== ex.examDate ? ` (${ex.examDate} → ${ex.endDate})` : ''}`}>
                        {ex.isStart && (
                          <>
                            <span className="cal-exam-kind">
                              {ex.kind === 'final' ? 'FINAL' : ex.kind === 'partiel' ? 'PART.' : ex.kind === 'devoir' ? 'DEV.' : ''}
                            </span>
                            <span className="cal-exam-title">{ex.title}</span>
                          </>
                        )}
                        {!ex.isStart && <span className="cal-exam-cont">…</span>}
                      </div>
                    )
                  })}
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}

/* ── SettingsModal ───────────────────────────────────────────────────────── */
function SettingsModal({ open, onClose, darkMode, setDarkMode }) {
  const [user,        setUser]        = useState(null)
  const [userLoading, setUserLoading] = useState(false)
  const [editing,     setEditing]     = useState(false)
  const [form,        setForm]        = useState({ username: '', email: '', first_name: '', last_name: '', current_password: '', new_password: '', new_password_confirm: '' })
  const [saving,      setSaving]      = useState(false)
  const [msg,         setMsg]         = useState({ kind: '', text: '' })

  useEffect(() => {
    if (!open) return
    setEditing(false); setMsg({ kind: '', text: '' })
    setUserLoading(true)
    api.me()
      .then(u => {
        setUser(u)
        setForm({
          username: u.username || '', email: u.email || '',
          first_name: u.first_name || '', last_name: u.last_name || '',
          current_password: '', new_password: '', new_password_confirm: '',
        })
      })
      .catch(() => setUser(null))
      .finally(() => setUserLoading(false))
  }, [open])

  if (!open) return null

  const initial = (user?.username || '?').trim()[0]?.toUpperCase() || '?'

  const onChange = (k, v) => setForm(prev => ({ ...prev, [k]: v }))

  const submit = async () => {
    setMsg({ kind: '', text: '' })
    if (form.new_password && form.new_password !== form.new_password_confirm) {
      setMsg({ kind: 'error', text: 'Les nouveaux mots de passe ne correspondent pas.' })
      return
    }
    const payload = {
      username:   form.username.trim(),
      email:      form.email.trim(),
      first_name: form.first_name.trim(),
      last_name:  form.last_name.trim(),
    }
    if (form.new_password) {
      payload.new_password     = form.new_password
      payload.current_password = form.current_password
    }
    setSaving(true)
    try {
      const updated = await api.updateMe(payload)
      setUser(updated)
      setForm(f => ({ ...f, current_password: '', new_password: '', new_password_confirm: '' }))
      setEditing(false)
      setMsg({ kind: 'ok', text: 'Compte mis à jour.' })
    } catch (e) {
      // Backend errors come back as `{error: '...'}`; fetch wraps them in the message
      let txt = e.message || 'Erreur'
      const m = txt.match(/"error":"([^"]+)"/)
      if (m) txt = m[1]
      setMsg({ kind: 'error', text: txt })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="settings-overlay" onClick={onClose}>
      <div className="settings-modal" onClick={e => e.stopPropagation()}>
        <div className="settings-header">
          <div className="settings-title">
            <Icon name="settings" size={22} />
            <h2>Paramètres</h2>
          </div>
          <button className="settings-close" onClick={onClose} aria-label="Fermer">
            <Icon name="close" size={20} />
          </button>
        </div>

        <div className="settings-body">

          {/* Compte */}
          <section className="settings-section">
            <div className="settings-section-head">
              <h3 className="settings-section-title">Compte</h3>
              {!editing && user && (
                <button className="btn btn-sm" style={{ border: '1px solid var(--primary)', color: 'var(--primary-strong)', background: 'var(--surface)' }}
                  onClick={() => setEditing(true)}>
                  Modifier
                </button>
              )}
            </div>

            {msg.text && (
              <div className={`settings-msg settings-msg--${msg.kind}`}>{msg.text}</div>
            )}

            {userLoading
              ? <p className="settings-section-help">Chargement…</p>
              : !user
                ? <p className="settings-section-help">Aucune information sur le compte.</p>
                : !editing ? (
                    <div className="settings-account">
                      <div className="settings-account-avatar">{initial}</div>
                      <div className="settings-account-info">
                        <div className="settings-account-name">
                          {user.first_name || user.last_name
                            ? `${user.first_name} ${user.last_name}`.trim()
                            : user.username}
                        </div>
                        <div className="settings-account-email">@{user.username}</div>
                        {user.email && <div className="settings-account-email">{user.email}</div>}
                        <div className="settings-account-role">
                          {user.is_superuser ? 'Super-administrateur' : user.is_staff ? 'Administrateur' : 'Utilisateur'}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="settings-account-form">
                      <div className="settings-account-form-grid">
                        <label className="cal-field">
                          <span>Nom d'utilisateur</span>
                          <input type="text" value={form.username} onChange={e => onChange('username', e.target.value)} />
                        </label>
                        <label className="cal-field">
                          <span>Email</span>
                          <input type="email" value={form.email} onChange={e => onChange('email', e.target.value)} />
                        </label>
                        <label className="cal-field">
                          <span>Prénom</span>
                          <input type="text" value={form.first_name} onChange={e => onChange('first_name', e.target.value)} />
                        </label>
                        <label className="cal-field">
                          <span>Nom</span>
                          <input type="text" value={form.last_name} onChange={e => onChange('last_name', e.target.value)} />
                        </label>
                      </div>

                      <div className="settings-account-form-pwsection">
                        <h4 className="settings-account-form-pwtitle">Changer le mot de passe (facultatif)</h4>
                        <div className="settings-account-form-grid">
                          <label className="cal-field">
                            <span>Mot de passe actuel</span>
                            <input type="password" autoComplete="current-password"
                              value={form.current_password} onChange={e => onChange('current_password', e.target.value)} />
                          </label>
                          <label className="cal-field">
                            <span>Nouveau mot de passe</span>
                            <input type="password" autoComplete="new-password"
                              value={form.new_password} onChange={e => onChange('new_password', e.target.value)} />
                          </label>
                          <label className="cal-field">
                            <span>Confirmer le mot de passe</span>
                            <input type="password" autoComplete="new-password"
                              value={form.new_password_confirm} onChange={e => onChange('new_password_confirm', e.target.value)} />
                          </label>
                        </div>
                      </div>

                      <div className="settings-account-form-actions">
                        <button className="btn btn-sm" style={{ border: '1px solid var(--border)', background: 'var(--surface-soft)' }}
                          onClick={() => { setEditing(false); setMsg({ kind: '', text: '' }) }}
                          disabled={saving}>Annuler</button>
                        <button className="marks-save-btn" onClick={submit} disabled={saving}>
                          {saving ? 'Enregistrement…' : 'Enregistrer'}
                        </button>
                      </div>
                    </div>
                  )
            }
          </section>

          {/* Apparence */}
          <section className="settings-section">
            <h3 className="settings-section-title">Apparence</h3>
            <div className="settings-row">
              <div className="settings-row-label">
                <span>Thème</span>
                <span className="settings-row-help">Mode sombre ou clair pour l'interface</span>
              </div>
              <div className="settings-toggle-group">
                <button className={`settings-toggle${!darkMode ? ' active' : ''}`} onClick={() => setDarkMode(false)}>Clair</button>
                <button className={`settings-toggle${ darkMode ? ' active' : ''}`} onClick={() => setDarkMode(true)}>Sombre</button>
              </div>
            </div>
          </section>

          {/* Session */}
          <section className="settings-section">
            <h3 className="settings-section-title">Session</h3>
            <div className="settings-actions">
              <button className="btn btn-danger btn-sm" onClick={() => {
                if (window.confirm('Se déconnecter ?')) { api.logout(); window.location.reload() }
              }}>
                Se déconnecter
              </button>
            </div>
          </section>

        </div>
      </div>
    </div>
  )
}

/* ── App ───────────────────────────────────────────────────────────────── */
export default function App() {
  const [darkMode,    setDarkMode]    = useState(false)
  const [activeMenu,    setActiveMenu]    = useState('dashboard')
  const [navHistory,    setNavHistory]    = useState([])
  const [showSettings,  setShowSettings]  = useState(false)
  const [density,       setDensity]       = useState(() => localStorage.getItem('density') || 'comfortable')
  const [isAuthed,      setIsAuthed]      = useState(() => !!localStorage.getItem('authToken'))
  const [appLoading,  setAppLoading]  = useState(true)

  const navigate = id => { setNavHistory(h => [...h, activeMenu]); setActiveMenu(id) }
  const goBack   = () => setNavHistory(h => {
    const prev = h[h.length - 1]
    if (prev != null) setActiveMenu(prev)
    return h.slice(0, -1)
  })

  /* ── Data state ─────────────────────────────────────────────────────── */
  const [stageStats,   setStageStats]   = useState([])
  const [stageCatalog, setStageCatalog] = useState({ OFFICIER: [], OFFICIER_DU_RANG: [], EODR: [] })
  const [savedNotes,   setSavedNotes]   = useState([])
  const [savedArchives,setSavedArchives]= useState([])
  const [savedAverages,setSavedAverages]= useState([])
  const [scheduledExams,setScheduledExams]= useState([])

  /* helper: rebuild catalog from stats */
  const rebuildCatalog = useCallback(stats => {
    const cat = { OFFICIER: [], OFFICIER_DU_RANG: [], EODR: [] }
    stats.forEach(({ category, stage }) => {
      if (cat[category] && !cat[category].includes(stage)) cat[category].push(stage)
    })
    setStageCatalog(cat)
  }, [])

  /* Listen for 401 from any API call and force re-login */
  useEffect(() => {
    const handler = () => setIsAuthed(false)
    window.addEventListener('auth:expired', handler)
    return () => window.removeEventListener('auth:expired', handler)
  }, [])

  /* ── Load all data from API on auth ─────────────────────────────────── */
  useEffect(() => {
    if (!isAuthed) { setAppLoading(false); return }
    setAppLoading(true)
    Promise.all([
      api.getStageEntries(),
      api.getFiches(),
      api.getArchives(),
      api.getAverages(),
      api.getScheduledExams(),
    ]).then(([entries, fiches, archives, averages, exams]) => {
      const stats = (entries.results || entries).map(e => {
        const specialities = Array.isArray(e.specialities) && e.specialities.length
          ? e.specialities
          : (Array.isArray(e.brigades) && e.brigades.length
              ? [{ name: 'Sans spécialité', brigades: e.brigades }]
              : [])
        // flat brigades for back-compat consumers
        const flatBrigades = specialities.flatMap(s => s.brigades || [])
        return {
          id: e.id, category: e.category, stage: e.nom_stage,
          count: e.student_count, duration: e.duration_weeks,
          startDate: e.start_date || '',
          specialities, brigades: flatBrigades,
        }
      })
      setStageStats(stats)
      rebuildCatalog(stats)

      const notes = (fiches.results || fiches).map(f => ({
        id: f.id, savedAt: f.saved_at, category: f.category, catLabel: f.cat_label,
        stage: f.nom_stage, speciality: f.speciality || '', brigade: f.brigade, subject: f.subject,
        coeff: parseFloat(f.coeff) || 1, dateTest: f.date_test || '', dateRemise: f.date_remise || '',
        correcteur: f.correcteur, chefModule: f.chef_module, dirFormation: f.dir_formation,
        rows: (f.rows || []).map(r => ({
          id: r.id, prenom: r.prenom, nom: r.nom, grade: r.grade,
          matricule: r.matricule, unite: r.unite, note: r.note ?? '',
        })),
      }))
      setSavedNotes(notes)

      setSavedArchives((archives.results || archives).map(a => ({
        id: a.id, createdAt: a.created_at, stageName: a.stage_name, year: a.year,
        catLabel: a.cat_label, stage: a.stage, brigade: a.brigade,
        subjects: a.subjects, averages: a.averages, pvFileName: a.pv_filename, pvRows: a.pv_rows,
      })))

      setSavedAverages((averages.results || averages).map(av => ({
        id: av.id, savedAt: av.saved_at, label: av.label,
        category: av.category, catLabel: av.cat_label,
        stage: av.stage, brigade: av.brigade,
        subjects: av.subjects, results: av.results,
      })))

      setScheduledExams((exams.results || exams).map(ex => ({
        id: ex.id, title: ex.title,
        examDate: ex.exam_date, endDate: ex.end_date || ex.exam_date,
        examTime: ex.exam_time,
        kind: ex.kind || 'final',
        category: ex.category, catLabel: ex.cat_label,
        stage: ex.stage, speciality: ex.speciality, brigade: ex.brigade,
        subject: ex.subject, location: ex.location, description: ex.description,
        createdAt: ex.created_at,
      })))
    }).catch(err => {
      console.error('API load failed:', err)
    }).finally(() => setAppLoading(false))
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthed])

  /* add-stage input per category (used in dashboard tab) */
  const [addInputs, setAddInputs] = useState({ OFFICIER: '', OFFICIER_DU_RANG: '', EODR: '' })

  /* ── Note helpers ────────────────────────────────────────────────────── */
  const saveNote = async note => {
    const payload = {
      category: note.category, cat_label: note.catLabel, nom_stage: note.stage,
      speciality: note.speciality || '',
      brigade: note.brigade, subject: note.subject, coeff: note.coeff,
      date_test: note.dateTest || null, date_remise: note.dateRemise || null,
      correcteur: note.correcteur, chef_module: note.chefModule, dir_formation: note.dirFormation,
      rows: note.rows.map(r => ({
        prenom: r.prenom, nom: r.nom, grade: r.grade,
        matricule: r.matricule, unite: r.unite, note: r.note === '' ? null : r.note,
      })),
    }
    const created = await api.createFiche(payload)
    const mapped = {
      id: created.id, savedAt: created.saved_at, category: created.category,
      catLabel: created.cat_label, stage: created.nom_stage,
      speciality: created.speciality || '',
      brigade: created.brigade,
      subject: created.subject, coeff: parseFloat(created.coeff) || 1,
      dateTest: created.date_test || '', dateRemise: created.date_remise || '',
      correcteur: created.correcteur, chefModule: created.chef_module,
      dirFormation: created.dir_formation,
      rows: (created.rows || []).map(r => ({
        id: r.id, prenom: r.prenom, nom: r.nom, grade: r.grade,
        matricule: r.matricule, unite: r.unite, note: r.note ?? '',
      })),
    }
    setSavedNotes(prev => [mapped, ...prev])
    return mapped
  }
  const deleteNote = async id => {
    await api.deleteFiche(id)
    setSavedNotes(prev => prev.filter(n => n.id !== id))
  }
  const exportNoteExcel = note => {
    const header = ['#', 'Prénom', 'Nom', 'Grade', 'Matricule', 'Unité', 'Note /20']
    const dataRows = note.rows.map((r, i) => [i + 1, r.prenom, r.nom, r.grade, r.matricule, r.unite, r.note === '' ? '' : Number(r.note)])
    const ws = XLSX.utils.aoa_to_sheet([
      [`LISTE ${note.catLabel.toUpperCase()} — ${note.stage}`],
      [`Brigade : ${note.brigade}`, '', `Matière : ${note.subject}`],
      [],
      header,
      ...dataRows,
      [],
      [`Date du test : ${note.dateTest || '—'}`, '', `Date remise à la DF : ${note.dateRemise || '—'}`],
      [],
      [note.correcteur || 'Correcteur', '', note.chefModule || 'Chef de module', '', note.dirFormation || 'Directeur de Formation'],
    ])
    ws['!cols'] = [{ wch: 4 }, { wch: 18 }, { wch: 18 }, { wch: 10 }, { wch: 14 }, { wch: 12 }, { wch: 10 }]
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Notes')
    XLSX.writeFile(wb, `notes_${note.stage || 'export'}_${note.brigade || ''}.xlsx`)
  }

  /* sync theme */
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', darkMode ? 'dark' : 'light')
  }, [darkMode])

  /* sync density */
  useEffect(() => {
    document.documentElement.setAttribute('data-density', density)
    localStorage.setItem('density', density)
  }, [density])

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

  /* All stages with their duration, grouped by category — for the dashboard breakdown */
  const durationBreakdown = useMemo(() =>
    CATEGORIES.map(cat => ({
      ...cat,
      stages: (stageCatalog[cat.key] || []).map(stage => {
        const entry = stageStats.find(i => i.category === cat.key && i.stage === stage)
        return {
          stage,
          duration:  entry?.duration  ?? 0,
          count:     entry?.count     ?? 0,
          startDate: entry?.startDate ?? '',
        }
      }),
    })).filter(cat => cat.stages.length > 0),
    [stageCatalog, stageStats]
  )

  /* Speciality breakdown — counts UNIQUE students per (category, speciality) from saved fiches.
     This lets the dashboard show 1ère année / 2ème année / ISTA splits inside EODR (and any
     other category that uses specialities). Falls back to configured stage-entry specialities
     so empty specialities still appear in the list with zero count.                          */
  const specialityBreakdown = useMemo(() => {
    const grouped = {}
    CATEGORIES.forEach(c => { grouped[c.key] = {} })

    // 1) Configured specialities from the dashboard catalog (zero-count baseline)
    stageStats.forEach(entry => {
      const cat = entry.category
      if (!grouped[cat]) return
      ;(entry.specialities || []).forEach(sp => {
        if (!sp.name) return
        if (!grouped[cat][sp.name]) grouped[cat][sp.name] = { students: new Set(), brigades: new Set() }
        ;(sp.brigades || []).forEach(b => grouped[cat][sp.name].brigades.add(b))
      })
    })

    // 2) Unique students per (category, speciality) from saved fiches
    savedNotes.forEach(fiche => {
      const cat = fiche.category
      const sp  = fiche.speciality || 'Sans spécialité'
      if (!grouped[cat]) return
      if (!grouped[cat][sp]) grouped[cat][sp] = { students: new Set(), brigades: new Set() }
      if (fiche.brigade) grouped[cat][sp].brigades.add(fiche.brigade)
      ;(fiche.rows || []).forEach(row => {
        const k = row.matricule || `${row.prenom}__${row.nom}`
        if (k && k !== '__') grouped[cat][sp].students.add(k)
      })
    })

    return CATEGORIES.map(cat => ({
      ...cat,
      specs: Object.entries(grouped[cat.key]).map(([name, data]) => ({
        name,
        count:    data.students.size,
        brigades: data.brigades.size,
      })).sort((a, b) => b.count - a.count),
    })).filter(cat => cat.specs.length > 0)
  }, [stageStats, savedNotes])

  /* ── Stage handlers (API-backed) ────────────────────────────────────── */
  const addStage = async (catKey, name) => {
    const clean = name.trim()
    if (!clean) return false
    if ((stageCatalog[catKey] || []).some(s => s.toLowerCase() === clean.toLowerCase())) return false
    const entry = await api.createStageEntry({ category: catKey, nom_stage: clean, student_count: 0, duration_weeks: 0, brigades: [], specialities: [] })
    const newStat = { id: entry.id, category: catKey, stage: clean, count: 0, duration: 0, brigades: [], specialities: [] }
    setStageStats(prev => { const n = [...prev, newStat]; rebuildCatalog(n); return n })
    setAddInputs(prev => ({ ...prev, [catKey]: '' }))
    return true
  }

  const removeStage = async (catKey, stage) => {
    const entry = stageStats.find(i => i.category === catKey && i.stage === stage)
    if (entry?.id) await api.deleteStageEntry(entry.id)
    setStageStats(prev => { const n = prev.filter(i => !(i.category === catKey && i.stage === stage)); rebuildCatalog(n); return n })
  }

  const updateCount = async (catKey, stage, raw) => {
    const count = parseInt(raw, 10)
    if (isNaN(count) || count < 0) return
    const idx = stageStats.findIndex(i => i.category === catKey && i.stage === stage)
    if (idx >= 0) {
      const entry = stageStats[idx]
      await api.updateStageEntry(entry.id, { student_count: count })
      setStageStats(prev => { const n = [...prev]; n[idx] = { ...n[idx], count }; return n })
    }
  }

  /* helper: persist updated specialities[] for a stage and update local state */
  const _persistSpecialities = async (idx, specialities) => {
    const entry = stageStats[idx]
    const flat  = specialities.flatMap(s => s.brigades || [])
    await api.updateStageEntry(entry.id, { specialities, brigades: flat })
    setStageStats(prev => {
      const n = [...prev]
      n[idx] = { ...n[idx], specialities, brigades: flat }
      return n
    })
  }

  const addSpeciality = async (catKey, stage, name) => {
    const clean = name.trim()
    if (!clean) return
    const idx = stageStats.findIndex(i => i.category === catKey && i.stage === stage)
    if (idx < 0) return
    const list = stageStats[idx].specialities || []
    if (list.some(s => s.name === clean)) return
    await _persistSpecialities(idx, [...list, { name: clean, brigades: [] }])
  }

  const removeSpeciality = async (catKey, stage, specName) => {
    const idx = stageStats.findIndex(i => i.category === catKey && i.stage === stage)
    if (idx < 0) return
    const list = (stageStats[idx].specialities || []).filter(s => s.name !== specName)
    await _persistSpecialities(idx, list)
  }

  const addBrigade = async (catKey, stage, specName, brigName) => {
    const clean = (brigName || '').trim()
    if (!clean) return
    const idx = stageStats.findIndex(i => i.category === catKey && i.stage === stage)
    if (idx < 0) return
    const list = (stageStats[idx].specialities || []).map(s =>
      s.name === specName
        ? { ...s, brigades: (s.brigades || []).includes(clean) ? s.brigades : [...(s.brigades || []), clean] }
        : s
    )
    await _persistSpecialities(idx, list)
  }

  const removeBrigade = async (catKey, stage, specName, brigName) => {
    const idx = stageStats.findIndex(i => i.category === catKey && i.stage === stage)
    if (idx < 0) return
    const list = (stageStats[idx].specialities || []).map(s =>
      s.name === specName
        ? { ...s, brigades: (s.brigades || []).filter(b => b !== brigName) }
        : s
    )
    await _persistSpecialities(idx, list)
  }

  const updateDuration = async (catKey, stage, raw) => {
    const duration = parseInt(raw, 10)
    if (isNaN(duration) || duration < 0) return
    const idx = stageStats.findIndex(i => i.category === catKey && i.stage === stage)
    if (idx < 0) return
    await api.updateStageEntry(stageStats[idx].id, { duration_weeks: duration })
    setStageStats(prev => { const n = [...prev]; n[idx] = { ...n[idx], duration }; return n })
  }

  const updateStartDate = async (catKey, stage, raw) => {
    const idx = stageStats.findIndex(i => i.category === catKey && i.stage === stage)
    if (idx < 0) return
    const startDate = raw || null
    await api.updateStageEntry(stageStats[idx].id, { start_date: startDate })
    setStageStats(prev => { const n = [...prev]; n[idx] = { ...n[idx], startDate: raw || '' }; return n })
  }

  /* ── Archive helpers ─────────────────────────────────────────────────── */
  const saveArchiveEntry = async entry => {
    const payload = {
      stage_name: entry.stageName, year: entry.year, cat_label: entry.catLabel,
      stage: entry.stage, brigade: entry.brigade,
      subjects: entry.subjects, averages: entry.averages,
      pv_filename: entry.pvFileName || '', pv_rows: entry.pvRows || [],
    }
    const created = await api.createArchive(payload)
    const mapped = {
      id: created.id, createdAt: created.created_at, stageName: created.stage_name,
      year: created.year, catLabel: created.cat_label, stage: created.stage,
      brigade: created.brigade, subjects: created.subjects, averages: created.averages,
      pvFileName: created.pv_filename, pvRows: created.pv_rows,
    }
    setSavedArchives(prev => [mapped, ...prev])
    return mapped
  }
  const deleteArchiveEntry = async id => {
    await api.deleteArchive(id)
    setSavedArchives(prev => prev.filter(a => a.id !== id))
  }

  /* ── Saved-average helpers ──────────────────────────────────────────── */
  const saveAverage = async av => {
    const payload = {
      label:     av.label || '',
      category:  av.category  || '',
      cat_label: av.catLabel  || '',
      stage:     av.stage     || '',
      brigade:   av.brigade   || '',
      subjects:  av.subjects  || [],
      results:   av.results   || [],
    }
    const created = await api.createAverage(payload)
    const mapped = {
      id: created.id, savedAt: created.saved_at, label: created.label,
      category: created.category, catLabel: created.cat_label,
      stage: created.stage, brigade: created.brigade,
      subjects: created.subjects, results: created.results,
    }
    setSavedAverages(prev => [mapped, ...prev])
    return mapped
  }
  const deleteAverage = async id => {
    await api.deleteAverage(id)
    setSavedAverages(prev => prev.filter(a => a.id !== id))
  }

  /* ── Scheduled exams ─────────────────────────────────────────────────── */
  const createScheduledExam = async ex => {
    const created = await api.createScheduledExam(ex)
    const mapped = {
      id: created.id, title: created.title,
      examDate: created.exam_date, endDate: created.end_date || created.exam_date,
      examTime: created.exam_time,
      kind: created.kind || 'final',
      category: created.category, catLabel: created.cat_label,
      stage: created.stage, speciality: created.speciality, brigade: created.brigade,
      subject: created.subject, location: created.location, description: created.description,
      createdAt: created.created_at,
    }
    setScheduledExams(prev => [...prev, mapped])
    return mapped
  }
  const deleteScheduledExam = async id => {
    await api.deleteScheduledExam(id)
    setScheduledExams(prev => prev.filter(e => e.id !== id))
  }

  /* Notification banner: exams ≤ 7 days away */
  const upcomingAlerts = useMemo(() => {
    const out = []
    scheduledExams.forEach(ex => {
      const d = (() => {
        const today = new Date(); today.setHours(0,0,0,0)
        const ed = new Date(ex.examDate); ed.setHours(0,0,0,0)
        return Math.round((ed - today) / 86400000)
      })()
      if (d >= 0 && d <= 7) out.push({ ...ex, days: d })
    })
    return out.sort((a, b) => a.days - b.days)
  }, [scheduledExams])

  /* ── Render ─────────────────────────────────────────────────────────── */
  if (!isAuthed) return <Login onLogin={() => setIsAuthed(true)} />

  if (appLoading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', fontSize: '1rem', color: 'var(--text-muted)' }}>
      Chargement…
    </div>
  )

  return (
    <div className="app">

      {/* Navbar */}
      <nav className="navbar">
        <div className="nav-container">
          <div className="logo-wrap">
            <span className="logo-mark"><Icon name="logo" size={28} /></span>
            <span className="logo">GESTION DES EXAMENS</span>
          </div>
          <div className="nav-right">
            {navHistory.length > 0 && (
              <button className="back-btn" onClick={goBack}>
                <Icon name="back" size={18} />
                <span>Retour</span>
              </button>
            )}
          </div>
        </div>
      </nav>

      <SettingsModal
        open={showSettings}
        onClose={() => setShowSettings(false)}
        darkMode={darkMode} setDarkMode={setDarkMode}
      />

      <div className="layout">

        {/* Sidebar */}
        <aside className="sidebar">
          <div className="sidebar-menu">
            {[
              { id: 'dashboard',  label: 'Tableau de Bord', icon: 'dashboard'  },
              { id: 'calendar',   label: 'Calendrier',      icon: 'calendar'   },
              { id: 'insertion',  label: 'Insertion',       icon: 'insertion'  },
              { id: 'notes',      label: 'Notes',           icon: 'notes'      },
              { id: 'stagiaires', label: 'Stagiaires',      icon: 'stagiaires' },
              { id: 'archive',    label: 'Archive',         icon: 'archive'    },
            ].map(({ id, label, icon }) => (
              <button key={id}
                className={`sidebar-item ${activeMenu === id ? 'active' : ''}`}
                onClick={() => navigate(id)}>
                <Icon name={icon} />
                <span className="sidebar-item-label">{label}</span>
              </button>
            ))}
          </div>
          <div className="sidebar-footer">
            <button className="sidebar-item"
              onClick={() => setShowSettings(true)}>
              <Icon name="settings" />
              <span className="sidebar-item-label">Paramètres</span>
            </button>
          </div>
        </aside>

        {/* Main content (only this scrolls) */}
        <main className="main-content">

          {/* ── Notification banner — exams within 7 days ──────── */}
          {upcomingAlerts.length > 0 && (
            <div className="cal-banner">
              <Icon name="bell" size={20} />
              <div className="cal-banner-text">
                <strong>{upcomingAlerts.length} examen{upcomingAlerts.length > 1 ? 's' : ''} dans les 7 prochains jours</strong>
                <span className="cal-banner-list">
                  {upcomingAlerts.slice(0, 3).map(ex => (
                    <span key={ex.id}>
                      <strong>{ex.title}</strong> — {ex.days === 0 ? "aujourd'hui" : `J-${ex.days}`}
                    </span>
                  ))}
                  {upcomingAlerts.length > 3 && <span>+{upcomingAlerts.length - 3} autre{upcomingAlerts.length - 3 > 1 ? 's' : ''}</span>}
                </span>
              </div>
              <button className="cal-banner-cta" onClick={() => setActiveMenu('calendar')}>Voir le calendrier</button>
            </div>
          )}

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
                  <div key={c.key} className="kpi-card" data-cat={c.key}>
                    <div className="kpi-accent" style={{ background: c.accent }} />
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

              {/* Bar chart — students per stage */}
              <div className="chart-panel bar-chart-panel">
                <div className="panel-header">
                  <span className="panel-title">Étudiants par stage</span>
                  <span className="panel-badge">{grandTotal} étudiant{grandTotal !== 1 ? 's' : ''} · {barData.length} stage{barData.length !== 1 ? 's' : ''}</span>
                </div>
                {barData.length === 0
                  ? <div className="chart-empty">Aucune donnée. Ajoutez des stages ci-dessous.</div>
                  : (
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={barData}
                        margin={{ top: 16, right: 16, left: 0, bottom: 48 }}
                        barCategoryGap="35%" barGap={3}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                        <XAxis dataKey="name"
                          tick={{ fill: 'var(--text-muted)', fontSize: 11, fontWeight: 600 }}
                          axisLine={{ stroke: 'var(--border)' }} tickLine={false}
                          angle={-35} textAnchor="end" interval={0} />
                        <YAxis allowDecimals={false}
                          tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                          axisLine={false} tickLine={false}
                          width={32} />
                        <Tooltip content={<BarTip />} cursor={{ fill: 'rgba(129,161,193,0.06)' }} />
                        <Legend content={<ColoredLegend />} />
                        {CATEGORIES.map(c => (
                          <Bar key={c.key} dataKey={c.key} name={c.label}
                            fill={c.color} radius={[4, 4, 0, 0]} maxBarSize={32}
                            stroke={c.stroke} strokeWidth={c.color === '#ffffff' ? 1.5 : 0}
                            label={<BarValueLabel />} />
                        ))}
                      </BarChart>
                    </ResponsiveContainer>
                  )
                }
              </div>

              {/* Two donut charts side by side */}
              <div className="charts-row charts-row--donuts">

                {/* Donut 1 — student distribution by category */}
                <div className="chart-panel">
                  <div className="panel-header">
                    <span className="panel-title">Répartition des étudiants</span>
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
                              {pieData.map((d, i) => (
                                <Cell key={i} fill={d.fill}
                                  stroke={d.fill?.toLowerCase() === '#ffffff' ? '#5f6368' : 'var(--surface)'}
                                  strokeWidth={d.fill?.toLowerCase() === '#ffffff' ? 1.5 : 1} />
                              ))}
                            </Pie>
                            <Tooltip content={<PieTip />} />
                          </PieChart>
                        </ResponsiveContainer>
                        <div className="donut-center">
                          <span className="donut-total">{grandTotal}</span>
                          <span className="donut-sub">étudiants</span>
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

                {/* Donut 2 — duration per stage + full breakdown */}
                <div className="chart-panel">
                  <div className="panel-header">
                    <span className="panel-title">Durée des stages</span>
                    <span className="panel-badge">{totalDuration} sem. total</span>
                  </div>
                  <div className="dur-layout">
                    <div className="dur-donut">
                      {durationPieData.length === 0
                        ? <div className="chart-empty" style={{ height: 200, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            Aucune durée renseignée
                          </div>
                        : <>
                            <ResponsiveContainer width="100%" height={200}>
                              <PieChart>
                                <Pie data={durationPieData} cx="50%" cy="50%"
                                  innerRadius={55} outerRadius={90}
                                  dataKey="value" labelLine={false} label={PieLabel}>
                                  {durationPieData.map((d, i) => (
                                    <Cell key={i} fill={d.fill}
                                      stroke={d.fill?.toLowerCase() === '#ffffff' ? '#5f6368' : 'var(--surface)'}
                                      strokeWidth={d.fill?.toLowerCase() === '#ffffff' ? 1.5 : 1} />
                                  ))}
                                </Pie>
                                <Tooltip content={<DurTip />} />
                              </PieChart>
                            </ResponsiveContainer>
                            <div className="donut-center">
                              <span className="donut-total">{totalDuration}</span>
                              <span className="donut-sub">sem.</span>
                            </div>
                          </>
                      }
                    </div>
                    <div className="dur-breakdown">
                      {durationBreakdown.length === 0
                        ? <p className="dur-empty">Aucun stage enregistré.</p>
                        : durationBreakdown.map(cat => (
                            <div key={cat.key} className="dur-cat-block" data-cat={cat.key}>
                              <div className="dur-cat-title">
                                <span className={`cat-dot cat-dot--${cat.key}`} />
                                {cat.label}
                              </div>
                              {cat.stages.map(({ stage, duration, startDate }) => {
                                const cd = stageCountdown(startDate, duration)
                                return (
                                  <div key={stage} className="dur-row">
                                    <span className="dur-stage-name">{stage}</span>
                                    <span className={`dur-weeks ${duration === 0 ? 'dur-weeks--zero' : ''}`}>
                                      {cd.status === 'ongoing'  ? `${cd.remainingWeeks}/${duration} sem.`
                                       : cd.status === 'upcoming' ? `J-${cd.startsInDays}`
                                       : cd.status === 'finished' ? 'Terminé'
                                       : duration > 0 ? `${duration} sem.` : '—'}
                                    </span>
                                  </div>
                                )
                              })}
                            </div>
                          ))
                      }
                    </div>
                  </div>
                </div>

              </div>

              {/* Speciality breakdown panel */}
              {specialityBreakdown.length > 0 && (
                <div className="charts-row">
                  <div className="chart-panel">
                    <div className="panel-header">
                      <span className="panel-title">Répartition par spécialité</span>
                      <span className="panel-badge">étudiants par spécialité</span>
                    </div>
                    <div className="xl-sheet" style={{ '--xl-cols': '40px 140px 1fr 100px 100px' }}>
                      <div className="xl-row xl-row--head">
                        <div className="xl-cell xl-cell--idx">#</div>
                        <div className="xl-cell">Catégorie</div>
                        <div className="xl-cell">Spécialité</div>
                        <div className="xl-cell xl-cell--num">Brigades</div>
                        <div className="xl-cell xl-cell--num">Élèves</div>
                      </div>
                      {(() => {
                        let idx = 0
                        return specialityBreakdown.flatMap(cat => cat.specs.map(sp => {
                          idx++
                          return (
                            <div key={`${cat.key}__${sp.name}`} className="xl-row" data-cat={cat.key} style={{ cursor: 'default' }}>
                              <div className="xl-cell xl-cell--idx">{idx}</div>
                              <div className="xl-cell xl-cell--bold">{cat.label}</div>
                              <div className="xl-cell">{sp.name}</div>
                              <div className="xl-cell xl-cell--num xl-cell--muted">{sp.brigades}</div>
                              <div className={`xl-cell xl-cell--num${sp.count > 0 ? ' xl-cell--avg' : ' xl-cell--muted'}`}>{sp.count}</div>
                            </div>
                          )
                        }))
                      })()}
                    </div>
                  </div>
                </div>
              )}

              {/* Stage table with inline add/remove/edit */}
              <StageTable
                stageCatalog={stageCatalog}
                stageStats={stageStats}
                categoryTotals={categoryTotals}
                addInputs={addInputs}
                setAddInputs={setAddInputs}
                onUpdateCount={updateCount}
                onUpdateDuration={updateDuration}
                onUpdateStartDate={updateStartDate}
                onRemoveStage={removeStage}
                onAddStage={addStage}
                onAddSpeciality={addSpeciality}
                onRemoveSpeciality={removeSpeciality}
                onAddBrigade={addBrigade}
                onRemoveBrigade={removeBrigade}
              />
            </div>
          )}

          {/* ── Insertion ───────────────────────────────────────── */}
          {activeMenu === 'insertion' && (
            <InsertionPanel
              stageCatalog={stageCatalog}
              stageStats={stageStats}
              onSaveNote={saveNote}
            />
          )}

          {/* ── Notes ───────────────────────────────────────────── */}
          {activeMenu === 'notes' && (
            <NotesTab
              savedNotes={savedNotes}
              stageCatalog={stageCatalog}
              stageStats={stageStats}
              onDelete={deleteNote}
              onExport={exportNoteExcel}
              onSaveAverage={saveAverage}
              savedAverages={savedAverages}
              onDeleteAverage={deleteAverage}
            />
          )}

          {/* ── Stagiaires ──────────────────────────────────────── */}
          {activeMenu === 'stagiaires' && (
            <StagiairesTab savedNotes={savedNotes} />
          )}

          {/* ── Calendrier ──────────────────────────────────────── */}
          {activeMenu === 'calendar' && (
            <CalendarTab
              scheduledExams={scheduledExams}
              stageCatalog={stageCatalog}
              stageStats={stageStats}
              onCreate={createScheduledExam}
              onDelete={deleteScheduledExam}
            />
          )}

          {/* ── Archive ─────────────────────────────────────────── */}
          {activeMenu === 'archive' && (
            <ArchivePanel
              savedNotes={savedNotes}
              savedArchives={savedArchives}
              savedAverages={savedAverages}
              stageCatalog={stageCatalog}
              stageStats={stageStats}
              onSaveArchive={saveArchiveEntry}
              onDeleteArchive={deleteArchiveEntry}
            />
          )}

        </main>
      </div>
    </div>
  )
}
