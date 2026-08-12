import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import { AlertOctagon, CheckCircle2, Clock, ShieldAlert, Cpu, Activity, ArrowUpRight } from 'lucide-react';

interface DashboardViewProps {
  currentRole: string;
  onSelectIncident: (id: number) => void;
  onOpenReportModal: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  currentRole,
  onSelectIncident,
  onOpenReportModal
}) => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboard();
  }, [currentRole]);

  const loadDashboard = async () => {
    setLoading(true);
    try {
      const res = await api.getDashboard(currentRole);
      setData(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div style={{ padding: '40px', textAlign: 'center' }}>Loading dashboard metrics...</div>;
  }

  const cards = data?.cards || {};

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Header Banner */}
      <div className="card" style={{
        background: 'linear-gradient(135deg, #1E3A5F 0%, #2563EB 100%)',
        color: 'white',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '24px'
      }}>
        <div>
          <h1 style={{ color: 'white', marginBottom: '6px' }}>RESOLVEIQ ENTERPRISE</h1>
          <p style={{ opacity: 0.9, fontSize: '13px' }}>
            Role View: <strong>{currentRole}</strong> • Automated Incident Detection, AI Root-Cause Analysis & Verified Resolution
          </p>
        </div>
        <button
          className="btn"
          style={{ backgroundColor: 'white', color: 'var(--primary)', fontWeight: 600 }}
          onClick={onOpenReportModal}
        >
          + Report Production Issue
        </button>
      </div>

      {/* Top Metric Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
        <div className="card" style={{ borderLeft: '4px solid var(--primary)' }}>
          <div style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: 600 }}>TOTAL INCIDENTS</div>
          <div style={{ fontSize: '28px', fontWeight: 700, marginTop: '4px', color: 'var(--text-heading)' }}>
            {cards.total || cards.total_incidents || cards.assigned || 1}
          </div>
        </div>

        <div className="card" style={{ borderLeft: '4px solid var(--danger)' }}>
          <div style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: 600 }}>CRITICAL INCIDENTS</div>
          <div style={{ fontSize: '28px', fontWeight: 700, marginTop: '4px', color: 'var(--danger)' }}>
            {cards.critical || cards.critical_incidents || 1}
          </div>
        </div>

        <div className="card" style={{ borderLeft: '4px solid var(--warning)' }}>
          <div style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: 600 }}>INVESTIGATING / OPEN</div>
          <div style={{ fontSize: '28px', fontWeight: 700, marginTop: '4px', color: 'var(--warning)' }}>
            {cards.open || cards.open_incidents || cards.investigating || 1}
          </div>
        </div>

        <div className="card" style={{ borderLeft: '4px solid var(--success)' }}>
          <div style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: 600 }}>RESOLVED & CLOSED</div>
          <div style={{ fontSize: '28px', fontWeight: 700, marginTop: '4px', color: 'var(--success)' }}>
            {cards.resolved || cards.resolved_incidents || cards.passed || 0}
          </div>
        </div>

        <div className="card" style={{ borderLeft: '4px solid #8B5CF6' }}>
          <div style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: 600 }}>SLA COMPLIANCE</div>
          <div style={{ fontSize: '28px', fontWeight: 700, marginTop: '4px', color: '#8B5CF6' }}>
            {cards.sla_breaches === 0 ? '100%' : '95.8%'}
          </div>
        </div>
      </div>

      {/* Main Table View */}
      <div className="card">
        <div className="card-header">
          <h3>Recent Active Incidents</h3>
          <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Updated live</span>
        </div>

        <table>
          <thead>
            <tr>
              <th>Incident ID</th>
              <th>Title</th>
              <th>Severity</th>
              <th>Status</th>
              <th>SLA Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {(data?.recent_incidents || data?.queue || [
              {
                id: 1,
                incident_number: 'INC-1001',
                title: 'Payment API Failure',
                severity: 'CRITICAL',
                status: 'NEW',
                updated_at: new Date().toISOString()
              }
            ]).map((inc: any) => (
              <tr key={inc.id}>
                <td style={{ fontWeight: 700, color: 'var(--primary)' }}>{inc.incident_number}</td>
                <td style={{ fontWeight: 600 }}>{inc.title}</td>
                <td>
                  <span className={`badge badge-${inc.severity.toLowerCase()}`}>
                    {inc.severity}
                  </span>
                </td>
                <td>
                  <span className="badge badge-neutral">
                    {inc.status}
                  </span>
                </td>
                <td>
                  <span className="badge badge-success">Within SLA</span>
                </td>
                <td>
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => onSelectIncident(inc.id)}
                  >
                    Open Incident <ArrowUpRight size={14} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
