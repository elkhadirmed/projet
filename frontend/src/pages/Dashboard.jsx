import React, { useMemo } from 'react';
import { useStages } from '../context/StageContext';
import { StageBarChart, CategoryDonutChart } from './StageChart';
import './Dashboard.css';

const CATEGORIES = [
  { key: 'officier',      label: 'Officier',         accent: '#4f86c6' },
  { key: 'officier_rang', label: 'Officier du Rang',  accent: '#3aafa9' },
  { key: 'eodr',          label: 'EODR',              accent: '#9b6dde' },
];

const KpiCard = ({ label, value, sub, accent }) => (
  <div className="kpi-card" style={{ '--kpi-accent': accent }}>
    <div className="kpi-accent-bar" />
    <div className="kpi-body">
      <span className="kpi-value">{value}</span>
      <span className="kpi-label">{label}</span>
      {sub && <span className="kpi-sub">{sub}</span>}
    </div>
  </div>
);

const Dashboard = () => {
  const { stages, studentCounts, getTotalStudents, getStageCount } = useStages();

  const totals = useMemo(() =>
    Object.fromEntries(CATEGORIES.map(c => [c.key, getTotalStudents(c.key)])),
    [stages, studentCounts]
  );

  const stageCounts = useMemo(() =>
    Object.fromEntries(CATEGORIES.map(c => [c.key, getStageCount(c.key)])),
    [stages]
  );

  const grandTotal   = Object.values(totals).reduce((s, v) => s + v, 0);
  const totalStages  = Object.values(stageCounts).reduce((s, v) => s + v, 0);

  return (
    <div className="dashboard">

      {/* ── Header ─────────────────────────────────────────────── */}
      <div className="dash-header">
        <div>
          <h2 className="dash-title">Tableau de Bord</h2>
          <p className="dash-subtitle">Vue d'ensemble des inscriptions aux stages</p>
        </div>
        <div className="dash-date">
          {new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
        </div>
      </div>

      {/* ── KPI row ────────────────────────────────────────────── */}
      <div className="kpi-row">
        <KpiCard label="Étudiants inscrits"  value={grandTotal}  sub="toutes catégories" accent="#4f86c6" />
        <KpiCard label="Stages actifs"       value={totalStages} sub="au total"           accent="#3aafa9" />
        {CATEGORIES.map(c => (
          <KpiCard key={c.key}
            label={c.label}
            value={totals[c.key]}
            sub={`${stageCounts[c.key]} stage${stageCounts[c.key] !== 1 ? 's' : ''}`}
            accent={c.accent}
          />
        ))}
      </div>

      {/* ── Charts row ─────────────────────────────────────────── */}
      <div className="charts-row">

        <div className="chart-panel chart-panel--bar">
          <div className="panel-header">
            <h3 className="panel-title">Étudiants par stage</h3>
            <span className="panel-badge">{totalStages} stages</span>
          </div>
          <StageBarChart stages={stages} studentCounts={studentCounts} />
        </div>

        <div className="chart-panel chart-panel--donut">
          <div className="panel-header">
            <h3 className="panel-title">Répartition par catégorie</h3>
          </div>
          <CategoryDonutChart totals={totals} />
        </div>

      </div>

      {/* ── Stage breakdown table ───────────────────────────────── */}
      <div className="breakdown-panel">
        <div className="panel-header">
          <h3 className="panel-title">Détail par catégorie</h3>
        </div>

        <div className="breakdown-grid">
          {CATEGORIES.map(cat => {
            const stageList = stages[cat.key] || [];
            return (
              <div key={cat.key} className="breakdown-category">
                <div className="breakdown-cat-header" style={{ '--accent': cat.accent }}>
                  <span className="breakdown-cat-dot" style={{ background: cat.accent }} />
                  <span className="breakdown-cat-name">{cat.label}</span>
                  <span className="breakdown-cat-total">
                    {totals[cat.key]} étudiants · {stageCounts[cat.key]} stages
                  </span>
                </div>

                {stageList.length === 0 ? (
                  <p className="breakdown-empty">Aucun stage enregistré.</p>
                ) : (
                  <div className="breakdown-rows">
                    {stageList.map(stage => {
                      const count = studentCounts[cat.key]?.[stage] ?? 0;
                      const pct   = totals[cat.key] > 0
                        ? Math.round((count / totals[cat.key]) * 100)
                        : 0;
                      return (
                        <div key={stage} className="breakdown-row">
                          <span className="breakdown-stage-name">{stage}</span>
                          <div className="breakdown-bar-wrap">
                            <div className="breakdown-bar-track">
                              <div className="breakdown-bar-fill"
                                style={{ width: `${pct}%`, background: cat.accent }} />
                            </div>
                          </div>
                          <span className="breakdown-count">{count}</span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

    </div>
  );
};

export default Dashboard;
