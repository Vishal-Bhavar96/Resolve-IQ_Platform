import React, { useState } from 'react';
import { X, Upload, ShieldAlert, CheckCircle2 } from 'lucide-react';
import { api } from '../services/api';

interface ReportIncidentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (newIncId: number) => void;
}

export const ReportIncidentModal: React.FC<ReportIncidentModalProps> = ({
  isOpen,
  onClose,
  onSuccess
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [environment, setEnvironment] = useState('Production');
  const [category, setCategory] = useState('API Failure');
  const [affectedUrl, setAffectedUrl] = useState('');
  const [apiEndpoint, setApiEndpoint] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [expectedBehaviour, setExpectedBehaviour] = useState('');
  const [actualBehaviour, setActualBehaviour] = useState('');
  const [stepsToReproduce, setStepsToReproduce] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !description) return;

    setIsSubmitting(true);
    try {
      const res = await api.createIncident({
        title,
        description,
        environment,
        category,
        affected_url: affectedUrl,
        api_endpoint: apiEndpoint,
        error_message: errorMessage,
        expected_behaviour: expectedBehaviour,
        actual_behaviour: actualBehaviour,
        steps_to_reproduce: stepsToReproduce
      });

      if (file && res.id) {
        await api.uploadAttachment(res.id, file);
      }

      setIsSubmitting(false);
      onSuccess(res.id);
      onClose();
    } catch (err: any) {
      alert(`Error creating incident: ${err.message}`);
      setIsSubmitting(false);
    }
  };

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(15, 23, 42, 0.6)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000,
      padding: '20px'
    }}>
      <div className="card" style={{ width: '700px', maxHeight: '90vh', overflowY: 'auto' }}>
        <div className="card-header">
          <div>
            <h2>Report Production Incident</h2>
            <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
              Submit technical evidence for ResolveIQ AI Diagnosis & Engineering Triage
            </p>
          </div>
          <X size={20} style={{ cursor: 'pointer' }} onClick={onClose} />
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Incident Title *</label>
            <input
              type="text"
              required
              placeholder="e.g. Payment API returning HTTP 500 error after deployment"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid var(--border)' }}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Environment *</label>
              <select
                value={environment}
                onChange={(e) => setEnvironment(e.target.value)}
                style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid var(--border)' }}
              >
                <option value="Production">Production</option>
                <option value="Staging">Staging</option>
                <option value="Development">Development</option>
                <option value="Testing">Testing</option>
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Category *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid var(--border)' }}
              >
                <option value="Application Bug">Application Bug</option>
                <option value="Runtime Error">Runtime Error</option>
                <option value="API Failure">API Failure</option>
                <option value="Database Issue">Database Issue</option>
                <option value="Authentication Issue">Authentication Issue</option>
                <option value="Performance Issue">Performance Issue</option>
                <option value="Security Issue">Security Issue</option>
                <option value="Deployment Failure">Deployment Failure</option>
              </select>
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Description *</label>
            <textarea
              required
              rows={3}
              placeholder="Describe the incident impact and symptoms..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid var(--border)' }}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Affected Endpoint / URL</label>
              <input
                type="text"
                placeholder="/api/v1/checkout"
                value={apiEndpoint}
                onChange={(e) => setApiEndpoint(e.target.value)}
                style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid var(--border)' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Error Message / Stack Trace</label>
              <input
                type="text"
                placeholder="sqlalchemy.exc.TimeoutError..."
                value={errorMessage}
                onChange={(e) => setErrorMessage(e.target.value)}
                style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid var(--border)' }}
              />
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Steps to Reproduce</label>
            <textarea
              rows={2}
              placeholder="1. Go to checkout page..."
              value={stepsToReproduce}
              onChange={(e) => setStepsToReproduce(e.target.value)}
              style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid var(--border)' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Upload Evidence (Logs / Screenshots / Stack Traces)</label>
            <div style={{
              border: '2px dashed var(--border)',
              borderRadius: '8px',
              padding: '16px',
              textAlign: 'center',
              backgroundColor: '#F8FAFC',
              cursor: 'pointer'
            }}>
              <input
                type="file"
                id="file-upload"
                onChange={(e) => setFile(e.target.files ? e.target.files[0] : null)}
                style={{ display: 'none' }}
              />
              <label htmlFor="file-upload" style={{ cursor: 'pointer', display: 'block' }}>
                <Upload size={24} color="var(--primary)" style={{ marginBottom: '8px' }} />
                <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-heading)' }}>
                  {file ? file.name : 'Click to upload .log, .txt, .json, or screenshot'}
                </div>
                <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                  ResolveIQ automatically redacts passwords, tokens, & API keys before storage.
                </div>
              </label>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '12px' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
              {isSubmitting ? 'Submitting...' : 'Submit Incident'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
