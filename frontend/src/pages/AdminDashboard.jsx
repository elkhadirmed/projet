import React, { useState } from 'react';
import { useStages } from '../context/StageContext';
import './AdminDashboard.css';

const AdminDashboard = () => {
  const { stages, studentCounts, addStage, removeStage, removeAllStages, updateStudentCount, getTotalStudents, getStageCount } = useStages();
  
  const [newStageName, setNewStageName] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('officier');
  const [studentCount, setStudentCount] = useState('');
  const [activeCategory, setActiveCategory] = useState('officier');

  const categories = [
    { key: 'officier', name: 'Officier', icon: '', color: '#81a1c1' },
    { key: 'officier_rang', name: 'Officier du Rang', icon: '', color: '#0f766e' },
    { key: 'eodr', name: 'EODR', icon: '', color: '#7c3aed' }
  ];

  const handleAddStage = (e) => {
    e.preventDefault();
    if (newStageName.trim()) {
      addStage(selectedCategory, newStageName.trim());
      setNewStageName('');
    }
  };

  const handleUpdateStudentCount = (category, stageName, count) => {
    updateStudentCount(category, stageName, count);
  };

  return (
    <div className="admin-dashboard">
      <div className="dashboard-header">
        <h2>Gestion des Stages</h2>
        <p>Ajouter, modifier et gérer les stages par catégorie</p>
      </div>

      <div className="dashboard-content">
        {/* Add Stage Section - Left Column */}
        <div className="add-stage-section">
          <div className="form-card">
            <h3>Ajouter un Stage</h3>
            <form onSubmit={handleAddStage} className="stage-form">
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="category">Catégorie</label>
                  <select
                    id="category"
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                    className="form-select"
                  >
                    {categories.map((category) => (
                      <option key={category.key} value={category.key}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </div>
                
                <div className="form-group">
                  <label htmlFor="stageName">Nom du Stage</label>
                  <input
                    type="text"
                    id="stageName"
                    value={newStageName}
                    onChange={(e) => setNewStageName(e.target.value)}
                    placeholder="Entrez le nom du stage"
                    className="form-input"
                    required
                  />
                </div>
              </div>
              
              <button type="submit" className="add-btn">
                Ajouter Stage
              </button>
            </form>
          </div>
        </div>

        {/* Stage Management - Right Column */}
        <div className="stage-management">
          {/* Category Filter Tabs */}
          <div className="category-filters">
            {categories.map((category) => (
              <button
                key={category.key}
                className={`filter-btn ${activeCategory === category.key ? 'active' : ''}`}
                onClick={() => setActiveCategory(category.key)}
                style={{ borderColor: category.color }}
              >
                <span className="filter-icon">{category.icon}</span>
                <span className="filter-text">{category.name}</span>
              </button>
            ))}
          </div>

          {/* Stage Cards Grid */}
          <div className="stage-grid">
            {categories.map((category) => (
              <div key={category.key} className="category-card">
                <div className="category-header">
                  <div className="category-title">
                    <div 
                      className="category-icon" 
                      style={{ 
                        background: `linear-gradient(135deg, ${category.color}20, transparent)`,
                        borderColor: `${category.color}40`
                      }}
                    >
                      {category.icon}
                    </div>
                    <h3>{category.name}</h3>
                  </div>
                  <div className="category-stats">
                    <span className="stat-badge">
                      {getStageCount(category.key)} stages
                    </span>
                    <span className="stat-badge total">
                      {getTotalStudents(category.key)} étudiants
                    </span>
                  </div>
                </div>
                
                <div className="stage-list">
                  {stages[category.key].length > 0 ? (
                    <>
                      {(category.key === 'officier' || category.key === 'eodr') && (
                        <div className="bulk-actions">
                          <button
                            className="bulk-remove-btn"
                            onClick={() => {
                              if (window.confirm(`Êtes-vous sûr de vouloir supprimer tous les stages ${category.name} ?`)) {
                                removeAllStages(category.key);
                              }
                            }}
                            title={`Supprimer tous les stages ${category.name}`}
                          >
                            Tout Supprimer
                          </button>
                        </div>
                      )}
                      {stages[category.key].map((stage, index) => (
                        <div key={index} className="stage-item">
                          <div className="stage-info">
                            <span className="stage-name">{stage}</span>
                            <div className="student-input-group">
                              <label htmlFor={`count-${category.key}-${index}`}>
                                Étudiants:
                              </label>
                              <input
                                id={`count-${category.key}-${index}`}
                                type="number"
                                min="0"
                                value={studentCounts[category.key]?.[stage] || ''}
                                onChange={(e) => handleUpdateStudentCount(category.key, stage, e.target.value)}
                                className="student-input"
                                placeholder="0"
                              />
                            </div>
                            <button
                              className="remove-btn"
                              onClick={() => {
                                if (window.confirm(`Êtes-vous sûr de vouloir supprimer le stage "${stage}" ?`)) {
                                  removeStage(category.key, stage);
                                }
                              }}
                              title="Supprimer ce stage"
                            >
                              Supprimer
                            </button>
                          </div>
                        </div>
                      ))}
                    </>
                  ) : (
                    <div className="empty-state">
                      <span>Aucun stage dans cette catégorie</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
