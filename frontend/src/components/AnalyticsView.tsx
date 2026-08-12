import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import { Activity, Clock, ShieldCheck, AlertOctagon } from 'lucide-react';

export const AnalyticsView: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAnalytics();
  }, []);

  const loadAnalytics = async () => {
    try {
      const res = await api.getAnalytics();
      setData(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading || !data) return <div style={{ padding: '40px' }}>Loading analytics...</div>;

  const m = data.metrics;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div className="card-header" style={{ marginBottom: 0 }}>
        <div>
          <h2>ResolveIQ Platform Analytics & SLA Performance</h2>
          <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
            SRE Metrics: Mean Time To Acknowledge (MTTA), Mean Time To Resolve (MTTR), and SLA Compliance
          </p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
        <div className="card" style={{ borderLeft: '4px solid var(--primary)' }}>
          <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>MTTA (MEAN TIME TO ACKNOWLEDGE)</div>
          <div style={{ fontSize: '28px', fontWeight: 700, color: 'var(--primary)', marginTop: '4px' }}>
            {m.mtta_minutes} mins
          </div>
          <div style={{ fontSize: '11px', color: 'var(--success)', marginTop: '4px' }}>↓ 15% improvement this month</div>
        </div>

        <div className="card" style={{ borderLeft: '4px solid var(--success)' }}>
          <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>MTTR (MEAN TIME TO RESOLVE)</div>
          <div style={{ fontSize: '28px', fontWeight: 700, color: 'var(--success)', marginTop: '4px' }}>
            {m.mttr_minutes} mins
          </div>
          <div style={{ fontSize: '11px', color: 'var(--success)', marginTop: '4px' }}>↓ 42% faster with AI RCA</div>
        </div>

        <div className="card" style={{ borderLeft: '4px solid #8B5CF6' }}>
          <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>SLA COMPLIANCE</div>
          <div style={{ fontSize: '28px', fontWeight: 700, color: '#8B5CF6', marginTop: '4px' }}>
            {m.sla_compliance_pct}%
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '4px' }}>Target: &gt;95.0%</div>
        </div>

        <div className="card" style={{ borderLeft: '4px solid var(--warning)' }}>
          <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>REOPEN RATE</div>
          <div style={{ fontSize: '28px', fontWeight: 700, color: 'var(--warning)', marginTop: '4px' }}>
            {m.reopen_rate_pct}%
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '4px' }}>Below industry avg (5%)</div>
        </div>
      </div>

      <div className="card">
        <h3>Severity Breakdown</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', marginTop: '16px' }}>
          {Object.entries(data.severity_breakdown || {}).map(([sev, count]: any) => (
            <div key={sev} style={{ padding: '16px', background: '#F8FAFC', borderRadius: '8px', textAlign: 'center' }}>
              <div className={`badge badge-${sev.toLowerCase()}`}>{sev}</div>
              <div style={{ fontSize: '24px', fontWeight: 700, marginTop: '8px' }}>{count}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
