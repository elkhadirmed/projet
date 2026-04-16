import React, { useState } from 'react';
import { useStages } from '../context/StageContext';
import Dashboard from './Dashboard';
import AdminDashboard from './AdminDashboard';
import './MainDashboard.css';

const MainDashboard = () => {
  const { theme, toggleTheme } = useStages();
  const [activeSection, setActiveSection] = useState('dashboard');

  const menuItems = [
    { id: 'dashboard', label: 'Tableau de Bord', icon: '' },
    { id: 'insertion', label: 'Insertion', icon: '' },
    { id: 'archive', label: 'Archive', icon: '' },
  ];

  const renderContent = () => {
    switch (activeSection) {
      case 'dashboard':
        return <Dashboard />;
      case 'insertion':
        return <AdminDashboard />;
      case 'archive':
        return (
          <div style={{ 
            display: 'flex', 
            flexDirection: 'column', 
            alignItems: 'center', 
            justifyContent: 'center',
            height: '60vh',
            textAlign: 'center'
          }}>
            <div style={{ 
              width: '80px', 
              height: '80px', 
              borderRadius: '50%', 
              background: 'linear-gradient(135deg, var(--primary), var(--primary-strong))',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '2rem',
              marginBottom: '1rem',
              color: 'white'
            }}>
            </div>
            <h2 style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>Archive</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '1rem' }}>
              Les fonctionnalités d'archive seront bientôt disponibles.
            </p>
          </div>
        );
      default:
        return <Dashboard />;
    }
  };

  return (
    <div className={`main-dashboard ${theme}`}>
      {/* Top Navigation */}
      <nav className="top-nav">
        <div className="nav-left">
          <h1>Tableau de Bord Administratif</h1>
        </div>
        
        <div className="nav-right">
          <button 
            className="theme-toggle"
            onClick={toggleTheme}
            title="Basculer le thème"
          >
            {theme === 'light' ? 'Mode Sombre' : 'Mode Clair'}
          </button>
        </div>
      </nav>

      <div className="dashboard-layout">
        {/* Sidebar Navigation */}
        <aside className="sidebar">
          <div className="sidebar-header">
            <h2>Navigation</h2>
          </div>
          
          <nav className="sidebar-nav">
            {menuItems.map((item) => (
              <button
                key={item.id}
                className={`nav-item ${activeSection === item.id ? 'active' : ''}`}
                onClick={() => setActiveSection(item.id)}
              >
                <span className="nav-icon">{item.icon}</span>
                <span className="nav-label">{item.label}</span>
              </button>
            ))}
          </nav>
        </aside>

        {/* Main Content */}
        <main className="main-content">
          {renderContent()}
        </main>
      </div>
    </div>
  );
};

export default MainDashboard;
