import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import { AlertOctagon, CheckCircle2, Clock, ShieldAlert, Activity, ArrowUpRight, TrendingUp, AlertTriangle } from 'lucide-react';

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
    return <div style={{ padding: '40px', textAlign: 'center', color: '#64748B' }}>Loading Incident Operations Center...</div>;
  }

  const cards = data?.cards || {};

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header Banner */}
      <div className="card" style={{
        backgroundColor: '#1E3A5F',
        color: '#FFFFFF',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '20px 24px',
        borderRadius: '10px'
      }}>
        <div>
          <h1 style={{ color: '#FFFFFF', fontSize: '22px', fontWeight: 700, marginBottom: '4px' }}>
            Incident Operations Center
          </h1>
          <p style={{ opacity: 0.9, fontSize: '13px', color: '#E2E8F0' }}>
            Monitor and resolve production incidents • Role: <strong>{currentRole}</strong>
          </p>
        </div>
        <button
          className="btn"
          style={{ backgroundColor: '#2563EB', color: '#FFFFFF', fontWeight: 600, padding: '8px 16px', borderRadius: '6px' }}
          onClick={onOpenReportModal}
        >
          + Report Issue
        </button>
      </div>

      {/* Row 1 KPI Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
        <div className="card" style={{ backgroundColor: '#FFFFFF', borderTop: '4px solid #1E3A5F', padding: '16px' }}>
          <div style={{ fontSize: '12px', color: '#64748B', fontWeight: 600, textTransform: 'uppercase' }}>
            Total Incidents
          </div>
          <div style={{ fontSize: '32px', fontWeight: 700, marginTop: '6px', color: '#111827' }}>
            24
          </div>
          <div style={{ fontSize: '11px', color: '#64748B', marginTop: '4px' }}>All tracked issues</div>
        </div>

        <div className="card" style={{ backgroundColor: '#FFFFFF', borderTop: '4px solid #DC2626', padding: '16px' }}>
          <div style={{ fontSize: '12px', color: '#64748B', fontWeight: 600, textTransform: 'uppercase' }}>
            Critical Incidents
          </div>
          <div style={{ fontSize: '32px', fontWeight: 700, marginTop: '6px', color: '#DC2626' }}>
            3
          </div>
          <div style={{ fontSize: '11px', color: '#DC2626', marginTop: '4px', fontWeight: 600 }}>High business impact</div>
        </div>

        <div className="card" style={{ backgroundColor: '#FFFFFF', borderTop: '4px solid #2563EB', padding: '16px' }}>
          <div style={{ fontSize: '12px', color: '#64748B', fontWeight: 600, textTransform: 'uppercase' }}>
            Open Incidents
          </div>
          <div style={{ fontSize: '32px', fontWeight: 700, marginTop: '6px', color: '#2563EB' }}>
            12
          </div>
          <div style={{ fontSize: '11px', color: '#2563EB', marginTop: '4px', fontWeight: 600 }}>Active investigation</div>
        </div>

        <div className="card" style={{ backgroundColor: '#FFFFFF', borderTop: '4px solid #16A34A', padding: '16px' }}>
          <div style={{ fontSize: '12px', color: '#64748B', fontWeight: 600, textTransform: 'uppercase' }}>
            Resolved Today
          </div>
          <div style={{ fontSize: '32px', fontWeight: 700, marginTop: '6px', color: '#16A34A' }}>
            8
          </div>
          <div style={{ fontSize: '11px', color: '#16A34A', marginTop: '4px', fontWeight: 600 }}>Verified fixes</div>
        </div>
      </div>

      {/* Row 2 SLA & Performance KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
        <div className="card" style={{ backgroundColor: '#FFFFFF', borderLeft: '4px solid #DC2626', padding: '16px' }}>
          <div style={{ fontSize: '12px', color: '#64748B', fontWeight: 600, textTransform: 'uppercase' }}>
            SLA Breached
          </div>
          <div style={{ fontSize: '28px', fontWeight: 700, marginTop: '6px', color: '#DC2626' }}>
            1
          </div>
          <div style={{ fontSize: '11px', color: '#DC2626', marginTop: '4px', fontWeight: 600 }}>Action required</div>
        </div>

        <div className="card" style={{ backgroundColor: '#FFFFFF', borderLeft: '4px solid #D97706', padding: '16px' }}>
          <div style={{ fontSize: '12px', color: '#64748B', fontWeight: 600, textTransform: 'uppercase' }}>
            SLA At Risk
          </div>
          <div style={{ fontSize: '28px', fontWeight: 700, marginTop: '6px', color: '#D97706' }}>
            2
          </div>
          <div style={{ fontSize: '11px', color: '#D97706', marginTop: '4px', fontWeight: 600 }}>&lt; 1 hour remaining</div>
        </div>

        <div className="card" style={{ backgroundColor: '#FFFFFF', borderLeft: '4px solid #1E3A5F', padding: '16px' }}>
          <div style={{ fontSize: '12px', color: '#64748B', fontWeight: 600, textTransform: 'uppercase' }}>
            MTTR (Mean Time to Resolve)
          </div>
          <div style={{ fontSize: '28px', fontWeight: 700, marginTop: '6px', color: '#1E3A5F' }}>
            2h 34m
          </div>
          <div style={{ fontSize: '11px', color: '#64748B', marginTop: '4px' }}>Avg time to resolution</div>
        </div>

        <div className="card" style={{ backgroundColor: '#FFFFFF', borderLeft: '4px solid #2563EB', padding: '16px' }}>
          <div style={{ fontSize: '12px', color: '#64748B', fontWeight: 600, textTransform: 'uppercase' }}>
            MTTA (Mean Time to Ack)
          </div>
          <div style={{ fontSize: '28px', fontWeight: 700, marginTop: '6px', color: '#2563EB' }}>
            18m
          </div>
          <div style={{ fontSize: '11px', color: '#64748B', marginTop: '4px' }}>Avg triage acknowledgement</div>
        </div>
      </div>

      {/* Visualizations Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
        {/* Incident Trend Chart */}
        <div className="card" style={{ backgroundColor: '#FFFFFF' }}>
          <div className="card-header" style={{ marginBottom: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <TrendingUp size={18} color="#2563EB" />
              <h3 style={{ fontSize: '15px', color: '#111827' }}>Incident Trend (7 Days)</h3>
            </div>
            <span style={{ fontSize: '12px', color: '#64748B' }}>Daily volume</span>
          </div>

          <div style={{ height: '140px', display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: '8px', padding: '10px 0 0 0' }}>
            {[
              { day: 'Mon', count: 4, height: '40%' },
              { day: 'Tue', count: 7, height: '70%' },
              { day: 'Wed', count: 3, height: '30%' },
              { day: 'Thu', count: 9, height: '90%' },
              { day: 'Fri', count: 5, height: '50%' },
              { day: 'Sat', count: 2, height: '20%' },
              { day: 'Sun', count: 3, height: '30%' }
            ].map((bar, idx) => (
              <div key={idx} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 1, height: '100%', justifyContent: 'flex-end' }}>
                <span style={{ fontSize: '10px', color: '#64748B', marginBottom: '4px', fontWeight: 600 }}>{bar.count}</span>
                <div style={{
                  width: '100%',
                  maxWidth: '28px',
                  height: bar.height,
                  backgroundColor: idx === 3 ? '#DC2626' : '#2563EB',
                  borderRadius: '4px 4px 0 0'
                }}></div>
                <span style={{ fontSize: '11px', color: '#64748B', marginTop: '6px' }}>{bar.day}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Severity Distribution */}
        <div className="card" style={{ backgroundColor: '#FFFFFF' }}>
          <div className="card-header" style={{ marginBottom: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <ShieldAlert size={18} color="#1E3A5F" />
              <h3 style={{ fontSize: '15px', color: '#111827' }}>Severity Distribution</h3>
            </div>
            <span style={{ fontSize: '12px', color: '#64748B' }}>Breakdown</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', paddingTop: '6px' }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '4px', fontWeight: 600 }}>
                <span style={{ color: '#DC2626' }}>Critical</span>
                <span>3 (12.5%)</span>
              </div>
              <div style={{ height: '8px', backgroundColor: '#F1F5F9', borderRadius: '4px', overflow: 'hidden' }}>
                <div style={{ width: '12.5%', height: '100%', backgroundColor: '#DC2626' }}></div>
              </div>
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '4px', fontWeight: 600 }}>
                <span style={{ color: '#D97706' }}>High</span>
                <span>5 (20.8%)</span>
              </div>
              <div style={{ height: '8px', backgroundColor: '#F1F5F9', borderRadius: '4px', overflow: 'hidden' }}>
                <div style={{ width: '20.8%', height: '100%', backgroundColor: '#D97706' }}></div>
              </div>
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '4px', fontWeight: 600 }}>
                <span style={{ color: '#2563EB' }}>Medium</span>
                <span>10 (41.7%)</span>
              </div>
              <div style={{ height: '8px', backgroundColor: '#F1F5F9', borderRadius: '4px', overflow: 'hidden' }}>
                <div style={{ width: '41.7%', height: '100%', backgroundColor: '#2563EB' }}></div>
              </div>
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '4px', fontWeight: 600 }}>
                <span style={{ color: '#64748B' }}>Low</span>
                <span>6 (25.0%)</span>
              </div>
              <div style={{ height: '8px', backgroundColor: '#F1F5F9', borderRadius: '4px', overflow: 'hidden' }}>
                <div style={{ width: '25.0%', height: '100%', backgroundColor: '#64748B' }}></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Critical Incidents Table */}
      <div className="card" style={{ backgroundColor: '#FFFFFF' }}>
        <div className="card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <AlertTriangle size={18} color="#DC2626" />
            <h3 style={{ fontSize: '16px', color: '#111827' }}>🚨 Critical Incidents</h3>
          </div>
          <span style={{ fontSize: '12px', color: '#64748B' }}>Live operations stream</span>
        </div>

        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Service</th>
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
                service: 'Payment API',
                severity: 'CRITICAL',
                status: 'NEW',
                sla: 'Within SLA'
              }
            ]).map((inc: any) => (
              <tr key={inc.id}>
                <td style={{ fontWeight: 700, color: '#2563EB' }}>{inc.incident_number}</td>
                <td style={{ fontWeight: 600, color: '#1E3A5F' }}>{inc.service || 'Payment API'}</td>
                <td>
                  <span className="badge" style={{ backgroundColor: '#FEE2E2', color: '#DC2626' }}>
                    {inc.severity}
                  </span>
                </td>
                <td>
                  <span className="badge badge-neutral">
                    {inc.status}
                  </span>
                </td>
                <td>
                  <span className="badge badge-success">
                    {inc.sla || 'Within SLA'}
                  </span>
                </td>
                <td>
                  <button
                    className="btn btn-secondary btn-sm"
                    style={{ backgroundColor: '#F1F5F9', color: '#1E3A5F', border: '1px solid #E2E8F0' }}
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

      {/* Resolution Performance Summary Bar */}
      <div className="card" style={{ backgroundColor: '#FFFFFF', padding: '16px 24px' }}>
        <div style={{ fontSize: '14px', fontWeight: 700, color: '#1E3A5F', marginBottom: '12px' }}>
          Resolution Performance Summary
        </div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <span style={{ fontSize: '12px', color: '#64748B', display: 'block' }}>MTTA</span>
            <span style={{ fontSize: '16px', fontWeight: 700, color: '#2563EB' }}>18m</span>
          </div>
          <div style={{ borderLeft: '1px solid #E2E8F0', height: '30px' }}></div>
          <div>
            <span style={{ fontSize: '12px', color: '#64748B', display: 'block' }}>MTTR</span>
            <span style={{ fontSize: '16px', fontWeight: 700, color: '#1E3A5F' }}>2h 34m</span>
          </div>
          <div style={{ borderLeft: '1px solid #E2E8F0', height: '30px' }}></div>
          <div>
            <span style={{ fontSize: '12px', color: '#64748B', display: 'block' }}>SLA Compliance</span>
            <span style={{ fontSize: '16px', fontWeight: 700, color: '#16A34A' }}>91%</span>
          </div>
          <div style={{ borderLeft: '1px solid #E2E8F0', height: '30px' }}></div>
          <div>
            <span style={{ fontSize: '12px', color: '#64748B', display: 'block' }}>Reopen Rate</span>
            <span style={{ fontSize: '16px', fontWeight: 700, color: '#D97706' }}>7%</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardView;
