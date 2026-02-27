import { useState, useEffect } from 'react'
import './App.css'

function App() {
  const [activeTab, setActiveTab] = useState('eleves')
  const [darkMode, setDarkMode] = useState(false)
  const [selectedBrigade, setSelectedBrigade] = useState(null)
  const [selectedEodrCategory, setSelectedEodrCategory] = useState(null)
  const [selectedAnnee2Track, setSelectedAnnee2Track] = useState(null)
  const [newStageName, setNewStageName] = useState('')
  const [showAddStage, setShowAddStage] = useState(false)
  const [data, setData] = useState({
    users: [],
    brigades: [],
    eleves: [],
    matieres: [],
    professeurs: [],
    examens: [],
    notes: [],
    stages: []
  })
  const [loading, setLoading] = useState(false)

  const API_BASE = 'http://127.0.0.1:8000/api'

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    setLoading(true)
    try {
      const responses = await Promise.all([
        fetch(`${API_BASE}/users/`).then(r => r.json()).catch(() => []),
        fetch(`${API_BASE}/brigades/`).then(r => r.json()).catch(() => []),
        fetch(`${API_BASE}/eleves/`).then(r => r.json()).catch(() => []),
        fetch(`${API_BASE}/matieres/`).then(r => r.json()).catch(() => []),
        fetch(`${API_BASE}/professeurs/`).then(r => r.json()).catch(() => []),
        fetch(`${API_BASE}/examens/`).then(r => r.json()).catch(() => []),
        fetch(`${API_BASE}/notes/`).then(r => r.json()).catch(() => []),
        fetch(`${API_BASE}/stages/`).then(r => r.json()).catch(() => []),
      ])

      setData({
        users: Array.isArray(responses[0]) ? responses[0] : responses[0].results || [],
        brigades: Array.isArray(responses[1]) ? responses[1] : responses[1].results || [],
        eleves: Array.isArray(responses[2]) ? responses[2] : responses[2].results || [],
        matieres: Array.isArray(responses[3]) ? responses[3] : responses[3].results || [],
        professeurs: Array.isArray(responses[4]) ? responses[4] : responses[4].results || [],
        examens: Array.isArray(responses[5]) ? responses[5] : responses[5].results || [],
        notes: Array.isArray(responses[6]) ? responses[6] : responses[6].results || [],
        stages: Array.isArray(responses[7]) ? responses[7] : responses[7].results || [],
      })
    } catch (error) {
      console.error('Error fetching data:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSettings = () => {
    alert('Settings would open here')
  }

  const handleLogout = () => {
    alert('Logged out')
  }

  const handleAddStage = async (brigadeType) => {
    if (!newStageName.trim()) {
      alert('Please enter a stage name')
      return
    }

    const prefix = brigadeType === 'officier' ? 'OFFICIER' : 'ODR'
    const brigadeLabel = brigadeType === 'officier' ? 'Officier' : 'Officier du Rang'

    try {
      const response = await fetch(`${API_BASE}/stages/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          nom_stage: `${prefix} - ${newStageName.trim()}`,
          description: `Stage for ${brigadeLabel}`,
          start_date: new Date().toISOString().split('T')[0],
          end_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        })
      })

      if (response.ok) {
        setNewStageName('')
        setShowAddStage(false)
        fetchData()
      } else {
        alert('Could not add stage')
      }
    } catch (error) {
      console.error('Error adding stage:', error)
    }
  }

  const eodrCategories = [
    { key: 'annee1', label: '1er année', filter: s => s.annee === 1 || s.category === 'CAT1' },
    { key: 'annee2', label: '2ème année', filter: s => s.annee === 2 || s.category === 'CAT2' },
    { key: 'ista', label: 'ISTA', filter: s => s.nom_stage?.includes('ISTA') || s.category === 'BE' },
  ]

  const annee2Tracks = ['Informatique', 'Technique', 'Exploitation']

  return (
    <div className={`app ${darkMode ? 'dark' : ''}`}>
      <nav className="navbar">
        <div className="nav-container">
          <h1 className="logo">Projet</h1>
          <div className="nav-buttons">
            <button 
              className="nav-btn theme-btn" 
              onClick={() => setDarkMode(!darkMode)}
              title="Toggle Dark Mode"
            >
              {darkMode ? '☀️' : '🌙'}
            </button>
            <button 
              className="nav-btn settings-btn" 
              onClick={handleSettings}
              title="Settings"
            >
              ⚙️
            </button>
            <button 
              className="nav-btn logout-btn" 
              onClick={handleLogout}
              title="Logout"
            >
              🚪
            </button>
          </div>
        </div>
      </nav>

      <div className="container">
        <aside className="sidebar">
          <div className="sidebar-menu">
            <button 
              className={`sidebar-item ${activeTab === 'eleves' ? 'active' : ''}`} 
              onClick={() => { setActiveTab('eleves'); setSelectedBrigade(null); }}
            >
              Stagiaire
            </button>
            <button 
              className={`sidebar-item ${activeTab === 'notes' ? 'active' : ''}`} 
              onClick={() => { setActiveTab('notes'); setSelectedBrigade(null); }}
            >
              Notes
            </button>
          </div>
        </aside>

        <main className="main-content">
          {loading && <div className="loader">Loading...</div>}

          {activeTab === 'eleves' && (
            <section className="table-section">
              <h2>Stagiaire</h2>
              {selectedBrigade && (
                <button className="back-action-btn" onClick={() => { setSelectedBrigade(null); setSelectedEodrCategory(null); setSelectedAnnee2Track(null) }}>
                  ← Back
                </button>
              )}
              <div className="content-box">
                {!selectedBrigade ? (
                  <div className="stats-row" style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '2rem' }}>
                    <div className="stat-box" onClick={() => { setSelectedBrigade('officier'); setSelectedEodrCategory(null); setSelectedAnnee2Track(null) }} style={{ padding: '2rem', border: '1px solid #ddd', borderRadius: '8px', textAlign: 'center', cursor: 'pointer' }}>
                      <h3>Officier</h3>
                    </div>
                    <div className="stat-box" onClick={() => { setSelectedBrigade('odr'); setSelectedEodrCategory(null); setSelectedAnnee2Track(null) }} style={{ padding: '2rem', border: '1px solid #ddd', borderRadius: '8px', textAlign: 'center', cursor: 'pointer' }}>
                      <h3>Officier du Rang</h3>
                    </div>
                    <div className="stat-box" onClick={() => { setSelectedBrigade('eodr'); setSelectedEodrCategory(null); setSelectedAnnee2Track(null) }} style={{ padding: '2rem', border: '1px solid #ddd', borderRadius: '8px', textAlign: 'center', cursor: 'pointer' }}>
                      <h3>EODR</h3>
                    </div>
                  </div>
                ) : (
                  selectedBrigade === 'eodr' ? (
                    <div>
                      <div className="eodr-filter-row">
                        {eodrCategories.map((item) => (
                          <button
                            key={item.key}
                            className={`eodr-filter-btn ${selectedEodrCategory === item.key ? 'active' : ''}`}
                            onClick={() => {
                              setSelectedEodrCategory(item.key)
                              if (item.key !== 'annee2') setSelectedAnnee2Track(null)
                            }}
                          >
                            {item.label}
                          </button>
                        ))}
                      </div>

                      {!selectedEodrCategory ? (
                        <p className="no-data">Select a category button above.</p>
                      ) : (
                        (() => {
                          const selectedItem = eodrCategories.find((item) => item.key === selectedEodrCategory)

                          if (!selectedItem) return <p className="no-data">No data</p>

                          const selectedStages = data.stages.filter((s) => {
                            const matchesCategory = selectedItem.filter(s)
                            if (!matchesCategory) return false
                            if (selectedItem.key !== 'annee2' || !selectedAnnee2Track) return true
                            return s.nom_stage?.toLowerCase().includes(selectedAnnee2Track.toLowerCase())
                          })

                          return (
                            <div style={{ marginTop: '1rem' }}>
                              <h4 style={{ color: '#0d9488', marginBottom: '1rem' }}>{selectedItem.label}</h4>

                              {selectedItem.key === 'annee2' && (
                                <div className="track-filter-row">
                                  {annee2Tracks.map((track) => (
                                    <button
                                      key={track}
                                      className={`track-filter-btn ${selectedAnnee2Track === track ? 'active' : ''}`}
                                      onClick={() => setSelectedAnnee2Track(track)}
                                    >
                                      {track}
                                    </button>
                                  ))}
                                </div>
                              )}

                              {selectedItem.key === 'annee2' && !selectedAnnee2Track ? (
                                <p className="no-data">Select Informatique, Technique, or Exploitation.</p>
                              ) : selectedStages.length > 0 ? (
                                selectedStages.map((stage) => (
                                  <div key={stage.id_stage} className="stage-item">
                                    <h4>{stage.nom_stage}</h4>
                                    <p>{stage.start_date} to {stage.end_date}</p>
                                    {stage.location && <p>Location: {stage.location}</p>}
                                  </div>
                                ))
                              ) : (
                                <p className="no-data">No stages</p>
                              )}
                            </div>
                          )
                        })()
                      )}
                    </div>
                  ) : (
                    <div>
                      <button
                        className="add-stage-action-btn"
                        onClick={() => setShowAddStage(!showAddStage)}
                      >
                        Add new stage
                      </button>

                      {showAddStage && (
                        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
                          <input
                            type="text"
                            value={newStageName}
                            onChange={(e) => setNewStageName(e.target.value)}
                            placeholder="Stage name"
                            style={{ flex: 1, padding: '0.5rem' }}
                          />
                          <button onClick={() => handleAddStage(selectedBrigade)} style={{ padding: '0.5rem 1rem', cursor: 'pointer' }}>
                            Save
                          </button>
                        </div>
                      )}

                      {data.stages.filter((s) => {
                        if (selectedBrigade === 'officier') return s.nom_stage?.toUpperCase().startsWith('OFFICIER -')
                        return s.nom_stage?.toUpperCase().startsWith('ODR -')
                      }).length > 0 ? (
                        data.stages
                          .filter((s) => {
                            if (selectedBrigade === 'officier') return s.nom_stage?.toUpperCase().startsWith('OFFICIER -')
                            return s.nom_stage?.toUpperCase().startsWith('ODR -')
                          })
                          .map((stage) => (
                            <div key={stage.id_stage} className="stage-item">
                              <h4>{stage.nom_stage}</h4>
                              <p>{stage.start_date} to {stage.end_date}</p>
                              {stage.location && <p>Location: {stage.location}</p>}
                            </div>
                          ))
                      ) : (
                        <p className="no-data">No stages for this category</p>
                      )}
                    </div>
                  )
                )}
              </div>
            </section>
          )}

          {activeTab === 'notes' && (
            <section className="table-section">
              <h2>Notes</h2>
              <div className="content-box">
                <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                  {[
                    {
                      label: 'Officier',
                      filter: (n) => {
                        const student = data.eleves.find((e) => e.id_eleve === n.eleve)
                        const brigade = student && data.brigades.find((b) => b.id_brigade === student.brigade)
                        const brigadeName = brigade?.nom_brigade?.toLowerCase() || ''
                        return brigadeName.includes('officier') && !brigadeName.includes('rang')
                      },
                    },
                    {
                      label: 'Officier du Rang',
                      filter: (n) => {
                        const student = data.eleves.find((e) => e.id_eleve === n.eleve)
                        const brigade = student && data.brigades.find((b) => b.id_brigade === student.brigade)
                        return brigade?.nom_brigade?.toLowerCase().includes('officier du rang')
                      },
                    },
                    {
                      label: 'EODR',
                      filter: (n) => {
                        const student = data.eleves.find((e) => e.id_eleve === n.eleve)
                        const brigade = student && data.brigades.find((b) => b.id_brigade === student.brigade)
                        return brigade?.nom_brigade?.toLowerCase().includes('eodr')
                      },
                    },
                  ].map((col) => (
                    <div key={col.label} style={{ flex: 1, minWidth: '200px', border: '1px solid #e5e7eb', borderRadius: '8px', padding: '1rem' }}>
                      <h4 style={{ color: '#0d9488', marginBottom: '1rem', borderBottom: '1px solid #e5e7eb', paddingBottom: '0.5rem' }}>{col.label}</h4>
                      {data.notes.filter(col.filter).length > 0 ? (
                        data.notes.filter(col.filter).map((note) => {
                          const student = data.eleves.find((e) => e.id_eleve === note.eleve)
                          const studentName = student ? `${student.nom} ${student.prenom}` : (note.eleve || 'Unknown')
                          const matiere = data.matieres.find((m) => m.id_matiere === note.matiere)
                          const matiereName = matiere ? matiere.nom_matiere : (note.matiere || 'N/A')
                          return (
                            <div key={note.id || Math.random()} className="stage-item">
                              <h4>{studentName}</h4>
                              <p>Matiere: {matiereName}</p>
                              <p>Note: {note.value || note.note || 'N/A'}</p>
                            </div>
                          )
                        })
                      ) : (
                        <p className="no-data">No notes</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  )
}

export default App
