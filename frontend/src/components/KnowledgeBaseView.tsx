import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import { Search, BookOpen, GitCommit, CheckCircle2 } from 'lucide-react';

export const KnowledgeBaseView: React.FC = () => {
  const [query, setQuery] = useState('');
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadKB();
  }, []);

  const loadKB = async (searchQuery?: string) => {
    setLoading(true);
    try {
      const data = await api.getKnowledgeBase(searchQuery);
      setItems(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    loadKB(query);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div className="card">
        <div className="card-header">
          <div>
            <h2>ResolveIQ Organizational Knowledge Base</h2>
            <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
              Historical incident resolutions, root causes, & similar incident vector search
            </p>
          </div>
        </div>

        <form onSubmit={handleSearch} style={{ display: 'flex', gap: '12px', marginBottom: '20px' }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <Search size={18} style={{ position: 'absolute', left: '12px', top: '10px', color: '#94A3B8' }} />
            <input
              type="text"
              placeholder="Search historical solutions (e.g., Payment DB connection timeout)..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              style={{ width: '100%', padding: '8px 12px 8px 40px', borderRadius: '6px', border: '1px solid var(--border)' }}
            />
          </div>
          <button type="submit" className="btn btn-primary">Search Solutions</button>
        </form>

        {loading ? (
          <div>Loading knowledge base...</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {items.map((kb: any) => (
              <div key={kb.id} style={{ border: '1px solid var(--border)', borderRadius: '8px', padding: '20px', background: 'white' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span style={{ fontWeight: 700, color: 'var(--primary)' }}>{kb.incident_number}</span>
                    <h3 style={{ fontSize: '16px' }}>{kb.title}</h3>
                  </div>
                  {kb.similarity_score && (
                    <span className="badge badge-success" style={{ fontSize: '12px' }}>
                      {kb.similarity_score}% SIMILARITY MATCH
                    </span>
                  )}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginTop: '12px', background: '#F8FAFC', padding: '14px', borderRadius: '6px' }}>
                  <div>
                    <strong>Category:</strong> {kb.category}<br />
                    <strong>Affected Service:</strong> {kb.affected_service}<br />
                    <strong>Symptoms:</strong> {kb.symptoms || kb.previous_problem}
                  </div>
                  <div>
                    <strong>Root Cause:</strong> {kb.root_cause || kb.previous_root_cause}<br />
                    <strong>Resolution:</strong> {kb.resolution || kb.previous_resolution}
                  </div>
                </div>

                {kb.code_patch && (
                  <div style={{ marginTop: '12px' }}>
                    <strong style={{ fontSize: '12px' }}>Applied Patch:</strong>
                    <pre className="code-block" style={{ marginTop: '4px', fontSize: '12px' }}>
                      {kb.code_patch}
                    </pre>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
