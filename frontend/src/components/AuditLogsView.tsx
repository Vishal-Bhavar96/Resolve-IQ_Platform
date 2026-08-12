import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import { ShieldAlert, Lock, UserCheck } from 'lucide-react';

export const AuditLogsView: React.FC = () => {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadLogs();
  }, []);

  const loadLogs = async () => {
    try {
      const data = await api.getAuditLogs();
      setLogs(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div className="card">
        <div className="card-header">
          <div>
            <h2>System Audit Logs & Security Compliance</h2>
            <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
              Immutable audit trail recording all user actions, triage, AI diagnoses, patch reviews, & test runs
            </p>
          </div>
          <span className="badge badge-success">
            <Lock size={12} /> AUDIT LOG ENCRYPTED & READ-ONLY
          </span>
        </div>

        {loading ? (
          <div>Loading audit logs...</div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Actor Email</th>
                <th>Action</th>
                <th>Target</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((l) => (
                <tr key={l.id}>
                  <td style={{ fontSize: '12px' }}>{new Date(l.timestamp).toLocaleString()}</td>
                  <td style={{ fontWeight: 600 }}>{l.user_email}</td>
                  <td>
                    <span className="badge badge-neutral">{l.action}</span>
                  </td>
                  <td>{l.target_type} #{l.target_id || ''}</td>
                  <td style={{ fontSize: '12px' }}>{l.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};
