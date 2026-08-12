import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import { Filter, ArrowUpRight, Search } from 'lucide-react';

interface IncidentListViewProps {
  currentRole: string;
  onSelectIncident: (id: number) => void;
}

export const IncidentListView: React.FC<IncidentListViewProps> = ({
  currentRole,
  onSelectIncident
}) => {
  const [incidents, setIncidents] = useState<any[]>([]);
  const [filter, setFilter] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadIncidents();
  }, [currentRole, filter]);

  const loadIncidents = async () => {
    setLoading(true);
    try {
      const data = await api.getIncidents(filter === 'ALL' ? undefined : filter);
      setIncidents(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const filtered = incidents.filter(i =>
    i.incident_number.toLowerCase().includes(search.toLowerCase()) ||
    i.title.toLowerCase().includes(search.toLowerCase()) ||
    i.severity.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div className="card-header" style={{ marginBottom: 0 }}>
        <div>
          <h2>Incident Queue Management</h2>
          <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
            Filter by status and inspect evidence, logs, & AI diagnosis
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          {['ALL', 'NEW', 'TRIAGED', 'INVESTIGATING', 'FIX_IN_PROGRESS', 'READY_FOR_TESTING', 'RESOLVED', 'CLOSED'].map((st) => (
            <button
              key={st}
              className={`btn btn-sm ${filter === st ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setFilter(st)}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      <div className="card">
        <div style={{ marginBottom: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ position: 'relative', width: '300px' }}>
            <Search size={16} style={{ position: 'absolute', left: '10px', top: '9px', color: '#94A3B8' }} />
            <input
              type="text"
              placeholder="Search by ID or Title..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ width: '100%', padding: '6px 12px 6px 32px', borderRadius: '6px', border: '1px solid var(--border)' }}
            />
          </div>
          <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
            Showing {filtered.length} incidents
          </span>
        </div>

        {loading ? (
          <div style={{ padding: '30px', textAlign: 'center' }}>Loading incidents...</div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Title</th>
                <th>Environment</th>
                <th>Category</th>
                <th>Severity</th>
                <th>Status</th>
                <th>SLA Risk</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((inc) => (
                <tr key={inc.id}>
                  <td style={{ fontWeight: 700, color: 'var(--primary)' }}>{inc.incident_number}</td>
                  <td style={{ fontWeight: 600 }}>{inc.title}</td>
                  <td>{inc.environment}</td>
                  <td>{inc.category}</td>
                  <td>
                    <span className={`badge badge-${inc.severity.toLowerCase()}`}>
                      {inc.severity}
                    </span>
                  </td>
                  <td>
                    <span className="badge badge-neutral">{inc.status}</span>
                  </td>
                  <td>
                    <span className={`badge badge-${inc.sla?.status_color.toLowerCase() === 'red' ? 'critical' : inc.sla?.status_color.toLowerCase() === 'amber' ? 'medium' : 'success'}`}>
                      {inc.sla?.status_label || 'Within SLA'}
                    </span>
                  </td>
                  <td>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => onSelectIncident(inc.id)}
                    >
                      Analyze & Resolve <ArrowUpRight size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};
