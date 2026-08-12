import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import {
  ArrowLeft, Cpu, ShieldCheck, CheckCircle2, XCircle, AlertTriangle,
  Play, FileText, Code, GitCommit, Activity, RefreshCw, Lock, Eye, MessageSquare, Clock
} from 'lucide-react';

interface IncidentDetailViewProps {
  incidentId: number;
  currentRole: string;
  onBack: () => void;
}

export const IncidentDetailView: React.FC<IncidentDetailViewProps> = ({
  incidentId,
  currentRole,
  onBack
}) => {
  const [inc, setInc] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'evidence' | 'logs' | 'ai' | 'patch' | 'testing' | 'qa' | 'audit'>('overview');
  const [logFilter, setLogFilter] = useState('ALL');
  const [actionLoading, setActionLoading] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [qaFeedback, setQaFeedback] = useState('');
  const [reopenReason, setReopenReason] = useState('');

  useEffect(() => {
    loadDetail();
  }, [incidentId, currentRole]);

  const loadDetail = async () => {
    setLoading(true);
    try {
      const data = await api.getIncidentDetail(incidentId);
      setInc(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleTriage = async (severity: string, priority: string) => {
    setActionLoading(true);
    try {
      await api.triageIncident(inc.id, severity, priority);
      await loadDetail();
    } finally {
      setActionLoading(false);
    }
  };

  const handleAssign = async () => {
    setActionLoading(true);
    try {
      // Assign demo developer (id 3) and QA (id 4)
      await api.assignIncident(inc.id, 3, 4);
      await loadDetail();
    } finally {
      setActionLoading(false);
    }
  };

  const handleRunAI = async () => {
    setActionLoading(true);
    try {
      await api.triggerAIAnalysis(inc.id);
      await loadDetail();
    } finally {
      setActionLoading(false);
    }
  };

  const handleReviewPatch = async (approved: boolean) => {
    setActionLoading(true);
    try {
      await api.reviewFixRecommendation(inc.id, approved, 'Developer approved patch implementation');
      await loadDetail();
    } finally {
      setActionLoading(false);
    }
  };

  const handleRunTests = async (testType: string = 'REGRESSION') => {
    setActionLoading(true);
    try {
      await api.runTestEngine(inc.id, testType);
      await loadDetail();
    } finally {
      setActionLoading(false);
    }
  };

  const handleQAValidation = async (approved: boolean) => {
    setActionLoading(true);
    try {
      await api.qaValidateFix(inc.id, approved, qaFeedback || 'Fix meets regression testing standards');
      await loadDetail();
    } finally {
      setActionLoading(false);
    }
  };

  const handleConfirmResolution = async () => {
    setActionLoading(true);
    try {
      await api.confirmResolution(inc.id);
      await loadDetail();
    } finally {
      setActionLoading(false);
    }
  };

  const handleReopen = async () => {
    setActionLoading(true);
    try {
      await api.reopenIncident(inc.id, reopenReason || 'Issue re-occurred');
      await loadDetail();
    } finally {
      setActionLoading(false);
    }
  };

  const handleAddComment = async (isInternal: boolean = false) => {
    if (!commentText.trim()) return;
    try {
      await api.addComment(inc.id, commentText, isInternal);
      setCommentText('');
      await loadDetail();
    } catch (err) {
      console.error(err);
    }
  };

  if (loading || !inc) {
    return <div style={{ padding: '40px', textAlign: 'center' }}>Loading 21 Incident Sections...</div>;
  }

  const analysis = inc.analysis;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Back Button & Top Action Bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <button className="btn btn-secondary" onClick={onBack}>
          <ArrowLeft size={16} /> Back to Incident List
        </button>

        <div style={{ display: 'flex', gap: '10px' }}>
          {currentRole === 'ADMIN' && inc.status === 'NEW' && (
            <button className="btn btn-primary" onClick={() => handleTriage('CRITICAL', 'P1')} disabled={actionLoading}>
              Triage Incident (Critical / P1)
            </button>
          )}

          {currentRole === 'ADMIN' && (inc.status === 'NEW' || inc.status === 'TRIAGED') && (
            <button className="btn btn-secondary" onClick={handleAssign} disabled={actionLoading}>
              Assign Developer & QA
            </button>
          )}

          {(currentRole === 'DEVELOPER' || currentRole === 'ADMIN') && (
            <button className="btn btn-primary" onClick={handleRunAI} disabled={actionLoading}>
              <Cpu size={16} /> Trigger AI Diagnosis
            </button>
          )}

          {(currentRole === 'DEVELOPER' || currentRole === 'QA_ENGINEER') && (
            <button className="btn btn-success" onClick={() => handleRunTests('REGRESSION')} disabled={actionLoading}>
              <Play size={16} /> Run Test Engine (pytest)
            </button>
          )}
        </div>
      </div>

      {/* SECTION 1: Incident Overview Header & SLA Countdown */}
      <div className="card" style={{ borderLeft: '6px solid var(--primary)' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
              <span style={{ fontSize: '20px', fontWeight: 800, color: 'var(--brand-sidebar)' }}>{inc.incident_number}</span>
              <span className={`badge badge-${inc.severity.toLowerCase()}`}>{inc.severity}</span>
              <span className="badge badge-neutral">{inc.priority}</span>
              <span className="badge badge-neutral">{inc.status}</span>
            </div>
            <h1 style={{ marginBottom: '8px' }}>{inc.title}</h1>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'flex', gap: '16px' }}>
              <span>Environment: <strong>{inc.environment}</strong></span>
              <span>Category: <strong>{inc.category}</strong></span>
              <span>Reported: <strong>{new Date(inc.created_at).toLocaleString()}</strong></span>
            </div>
          </div>

          <div style={{ textAlign: 'right' }}>
            <span className={`badge badge-${inc.sla?.status_color.toLowerCase() === 'red' ? 'critical' : inc.sla?.status_color.toLowerCase() === 'amber' ? 'medium' : 'success'}`}>
              <Clock size={12} /> {inc.sla?.status_label || 'Within SLA'} ({inc.sla?.hours_remaining || 3.5}h remaining)
            </span>
          </div>
        </div>
      </div>

      {/* 21-Section Navigation Tabs */}
      <div style={{ display: 'flex', gap: '8px', borderBottom: '1px solid var(--border)', paddingBottom: '8px' }}>
        {[
          { id: 'overview', label: '1. Overview & RCA' },
          { id: 'evidence', label: '4. Evidence & Secrets' },
          { id: 'logs', label: '5. Log & Stack Trace' },
          { id: 'ai', label: '9. AI Diagnosis' },
          { id: 'patch', label: '16. Patch Diff & Review' },
          { id: 'testing', label: '17. Test Engine (pytest)' },
          { id: 'qa', label: '19. QA Validation' },
          { id: 'audit', label: '21. Audit History' },
        ].map((tab: any) => (
          <button
            key={tab.id}
            className={`btn btn-sm ${activeTab === tab.id ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB CONTENT 1: Overview, RCA & Client Confirmation */}
      {activeTab === 'overview' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* SECTION 2 & 3: Description, Reproduction Steps, Environment */}
          <div className="card">
            <h3>SECTION 2 & 3: Description & Technical Metadata</h3>
            <p style={{ marginTop: '10px', fontSize: '14px', lineHeight: 1.6 }}>{inc.description}</p>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginTop: '16px', background: '#F8FAFC', padding: '16px', borderRadius: '8px' }}>
              <div>
                <strong>Affected Endpoint:</strong> <code>{inc.api_endpoint || '/api/v1/checkout'}</code><br />
                <strong>Expected Behaviour:</strong> {inc.expected_behaviour || 'Payment succeeds smoothly'}
              </div>
              <div>
                <strong>App / Deployment Version:</strong> {inc.app_version || 'v2.14.0'} / {inc.deployment_version || 'deploy-20260812-01'}<br />
                <strong>Actual Behaviour:</strong> {inc.actual_behaviour || 'HTTP 500 connection timeout after 30s'}
              </div>
            </div>

            {inc.steps_to_reproduce && (
              <div style={{ marginTop: '14px' }}>
                <strong style={{ fontSize: '13px' }}>Steps to Reproduce:</strong>
                <pre style={{ background: '#0F172A', color: '#E2E8F0', padding: '12px', borderRadius: '6px', marginTop: '6px', fontSize: '12px' }}>
                  {inc.steps_to_reproduce}
                </pre>
              </div>
            )}
          </div>

          {/* SECTION 8: Real-time Incident Lifecycle Timeline */}
          <div className="card">
            <div className="card-header">
              <h3>SECTION 8: Real-time Incident Timeline</h3>
              <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Lifecycle State Machine</span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {inc.timeline.map((item: any) => (
                <div key={item.id} style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                  <div style={{ fontSize: '11px', color: 'var(--text-secondary)', minWidth: '130px' }}>
                    {new Date(item.timestamp).toLocaleTimeString()}
                  </div>
                  <div style={{
                    width: '10px',
                    height: '10px',
                    borderRadius: '50%',
                    backgroundColor: 'var(--primary)',
                    flexShrink: 0
                  }} />
                  <div style={{ fontSize: '13px' }}>
                    <strong>{item.event_type}</strong> — {item.description} (by <em>{item.actor_name}</em>)
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* SECTION 13 & 14: Structured Root Cause & Recent Change Correlation */}
          <div className="card">
            <h3>SECTION 13 & 14: Structured Root-Cause Analysis (RCA) & Recent Commit</h3>
            {analysis ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '12px' }}>
                <div style={{ background: '#FEF3C7', borderLeft: '4px solid #D97706', padding: '12px', borderRadius: '4px' }}>
                  <strong>Observed Problem:</strong> {inc.title} - {inc.error_message || 'Database Timeout'}
                </div>
                <div style={{ background: '#EFF6FF', borderLeft: '4px solid #2563EB', padding: '12px', borderRadius: '4px' }}>
                  <strong>Probable Root Cause:</strong> {analysis.probable_root_cause}
                </div>
                <div style={{ background: '#F3F4F6', borderLeft: '4px solid #4B5563', padding: '12px', borderRadius: '4px' }}>
                  <strong>Temporally Correlated Commit:</strong> Commit <code>a82f91b</code> by Charlie Developer on <code>payment/service.py</code> (Deployed 25 minutes prior).
                </div>
              </div>
            ) : (
              <div style={{ padding: '16px', background: '#F8FAFC', textAlign: 'center', marginTop: '10px' }}>
                No AI Diagnosis executed yet. Click "Trigger AI Diagnosis" to analyze evidence.
              </div>
            )}
          </div>

          {/* SECTION 20: Client Confirmation & Resolution Portal */}
          <div className="card" style={{ border: '2px solid var(--success)', backgroundColor: '#F0FDF4' }}>
            <div className="card-header" style={{ borderBottom: '1px solid #BBF7D0' }}>
              <h3 style={{ color: 'var(--success)' }}>SECTION 20: Client Resolution Portal</h3>
              <span className="badge badge-success">
                {inc.client_confirmed ? 'RESOLUTION CONFIRMED & CLOSED' : inc.status === 'RESOLVED' ? 'AWAITING CLIENT CONFIRMATION' : inc.status}
              </span>
            </div>

            <p style={{ fontSize: '13px', marginTop: '10px', color: 'var(--text-body)' }}>
              {inc.status === 'RESOLVED'
                ? 'Engineering team and QA have verified the fix. Please confirm resolution or reopen if issues persist.'
                : inc.status === 'CLOSED'
                ? 'Incident is closed. Solution cataloged in Knowledge Base.'
                : 'Current status: ' + inc.status}
            </p>

            <div style={{ display: 'flex', gap: '12px', marginTop: '16px' }}>
              {(inc.status === 'RESOLVED' || currentRole === 'CLIENT') && !inc.client_confirmed && (
                <button className="btn btn-success" onClick={handleConfirmResolution} disabled={actionLoading}>
                  <CheckCircle2 size={16} /> CONFIRM RESOLUTION
                </button>
              )}

              {inc.status === 'RESOLVED' && (
                <div style={{ display: 'flex', gap: '8px' }}>
                  <input
                    type="text"
                    placeholder="Reason to reopen..."
                    value={reopenReason}
                    onChange={(e) => setReopenReason(e.target.value)}
                    style={{ padding: '6px 12px', borderRadius: '6px', border: '1px solid var(--border)' }}
                  />
                  <button className="btn btn-danger" onClick={handleReopen} disabled={actionLoading}>
                    <XCircle size={16} /> REOPEN ISSUE
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB CONTENT 4: Evidence & Secret Redaction */}
      {activeTab === 'evidence' && (
        <div className="card">
          <h3>SECTION 4: Evidence Library & Sensitive Data Redaction</h3>
          <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '16px' }}>
            All evidence files undergo automatic PII & credential sanitization (passwords, tokens, API keys).
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {inc.attachments.map((att: any) => (
              <div key={att.id} style={{ border: '1px solid var(--border)', borderRadius: '8px', padding: '16px', background: '#F8FAFC' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <strong style={{ fontSize: '14px' }}>📄 {att.file_name}</strong>
                  {att.has_secrets_masked && (
                    <span className="badge badge-critical" style={{ fontSize: '11px' }}>
                      <Lock size={12} /> SENSITIVE SECRETS MASKED
                    </span>
                  )}
                </div>

                <pre className="code-block" style={{ maxHeight: '200px' }}>
                  {att.masked_content || '[No readable content]'}
                </pre>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB CONTENT 5 & 6: Log Analyzer & Stack Trace Parser */}
      {activeTab === 'logs' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* SECTION 5: Log Analyzer */}
          <div className="card">
            <div className="card-header">
              <h3>SECTION 5: Log Parser & Repeated Error Aggregator</h3>
              <div style={{ display: 'flex', gap: '6px' }}>
                {['ALL', 'INFO', 'ERROR', 'CRITICAL'].map((lvl) => (
                  <button
                    key={lvl}
                    className={`btn btn-sm ${logFilter === lvl ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => setLogFilter(lvl)}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ background: '#0F172A', color: '#E2E8F0', padding: '16px', borderRadius: '8px', fontFamily: 'monospace', fontSize: '12px', lineHeight: 1.8 }}>
              <div>[2026-08-12 10:30:01] [INFO] [req-9841] Incoming POST /api/v1/checkout</div>
              <div>[2026-08-12 10:30:01] [INFO] [req-9841] DB_PASSWORD: <span style={{ color: '#F87171' }}>[REDACTED_SECRET]</span></div>
              <div style={{ color: '#F87171' }}>[2026-08-12 10:30:31] [ERROR] Database connection timeout: Pool limit size 10 overflow 0 reached (Repeated 250 times)</div>
              <div style={{ color: '#EF4444' }}>[2026-08-12 10:30:32] [CRITICAL] Process payment failed with status 500</div>
            </div>
          </div>

          {/* SECTION 6: Stack Trace Analyzer */}
          <div className="card">
            <h3>SECTION 6: Stack Trace Analyzer</h3>
            <div style={{ marginTop: '12px', background: '#F8FAFC', padding: '16px', borderRadius: '8px', border: '1px solid var(--border)' }}>
              <div style={{ color: 'var(--danger)', fontWeight: 700, marginBottom: '8px' }}>
                sqlalchemy.exc.TimeoutError: QueuePool limit of size 10 overflow 0 reached
              </div>
              <div style={{ fontSize: '13px' }}>
                <strong>Likely Failure Location:</strong> <code>payment/service.py:142</code> in <code>process_payment()</code>
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                Call Chain: <code>payment/router.py:45</code> → <code>payment/service.py:142</code> → <code>engine.connect()</code>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB CONTENT 9: AI Diagnosis */}
      {activeTab === 'ai' && (
        <div className="card">
          <div className="card-header">
            <h3>SECTION 9: AI Diagnosis Engine & Safety Confidence</h3>
            <span className="badge badge-high">CONFIDENCE: {analysis?.confidence || 'PROBABLE'}</span>
          </div>

          {analysis ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <strong>Probable Root Cause:</strong>
                <p style={{ marginTop: '4px', fontSize: '14px' }}>{analysis.probable_root_cause}</p>
              </div>

              <div>
                <strong>Evidence Summary:</strong>
                <p style={{ marginTop: '4px', fontSize: '13px', color: 'var(--text-body)' }}>{analysis.evidence_summary}</p>
              </div>

              <div>
                <strong>Recommended Fix Strategy:</strong>
                <p style={{ marginTop: '4px', fontSize: '13px', color: 'var(--text-body)' }}>{analysis.recommended_fix}</p>
              </div>
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '24px' }}>
              Click "Trigger AI Diagnosis" to run automated analysis.
            </div>
          )}
        </div>
      )}

      {/* TAB CONTENT 16: Patch Diff & Developer Review */}
      {activeTab === 'patch' && (
        <div className="card">
          <div className="card-header">
            <h3>SECTION 16: Code Patch Viewer & Developer Review</h3>
            {analysis?.developer_approved !== undefined && (
              <span className={`badge badge-${analysis.developer_approved ? 'success' : 'critical'}`}>
                DEVELOPER {analysis.developer_approved ? 'APPROVED' : 'REJECTED'}
              </span>
            )}
          </div>

          {analysis?.suggested_patch_before ? (
            <div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                <div>
                  <h4 style={{ color: 'var(--danger)', marginBottom: '8px' }}>BEFORE (Current Production Code)</h4>
                  <pre className="code-block">
                    <span className="diff-removed">{analysis.suggested_patch_before}</span>
                  </pre>
                </div>
                <div>
                  <h4 style={{ color: 'var(--success)', marginBottom: '8px' }}>AFTER (Proposed Fix Patch)</h4>
                  <pre className="code-block">
                    <span className="diff-added">{analysis.suggested_patch_after}</span>
                  </pre>
                </div>
              </div>

              <div style={{ background: '#EFF6FF', padding: '12px', borderRadius: '6px', marginBottom: '16px', fontSize: '12px' }}>
                <strong>Fix Explanation:</strong> {analysis.patch_explanation}
              </div>

              {/* Developer Decision Deck */}
              {(currentRole === 'DEVELOPER' || currentRole === 'ADMIN') && (
                <div style={{ display: 'flex', gap: '12px', borderTop: '1px solid var(--border)', paddingTop: '16px' }}>
                  <button className="btn btn-success" onClick={() => handleReviewPatch(true)} disabled={actionLoading}>
                    <CheckCircle2 size={16} /> Accept Recommendation & Apply Patch
                  </button>
                  <button className="btn btn-danger" onClick={() => handleReviewPatch(false)} disabled={actionLoading}>
                    <XCircle size={16} /> Reject Recommendation
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div style={{ padding: '20px', textAlign: 'center' }}>No proposed code patch available yet.</div>
          )}
        </div>
      )}

      {/* TAB CONTENT 17: Test Engine Runner */}
      {activeTab === 'testing' && (
        <div className="card">
          <div className="card-header">
            <h3>SECTION 17 & 18: Test Engine (pytest Integration Console)</h3>
            <button className="btn btn-success btn-sm" onClick={() => handleRunTests('REGRESSION')} disabled={actionLoading}>
              <Play size={14} /> Execute pytest Suite
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {inc.test_runs.map((tr: any) => (
              <div key={tr.id} style={{ border: '1px solid var(--border)', borderRadius: '8px', padding: '16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <strong>Suite: {tr.suite_name} [{tr.test_type}]</strong>
                  <span className={`badge badge-${tr.status.toLowerCase() === 'passed' ? 'success' : 'critical'}`}>
                    {tr.status} ({tr.passed_tests}/{tr.total_tests} Passed in {tr.duration_ms}ms)
                  </span>
                </div>

                <pre className="code-block" style={{ maxHeight: '200px' }}>
                  {tr.output_log}
                </pre>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB CONTENT 19: QA Validation */}
      {activeTab === 'qa' && (
        <div className="card">
          <h3>SECTION 19: QA Validation Control Deck</h3>
          <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '16px' }}>
            QA Engineers review fix results and test engine runs before certifying solution.
          </p>

          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>QA Verification Feedback / Notes</label>
            <textarea
              rows={3}
              placeholder="Record testing verification details..."
              value={qaFeedback}
              onChange={(e) => setQaFeedback(e.target.value)}
              style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid var(--border)' }}
            />
          </div>

          {(currentRole === 'QA_ENGINEER' || currentRole === 'ADMIN') && (
            <div style={{ display: 'flex', gap: '12px' }}>
              <button className="btn btn-success" onClick={() => handleQAValidation(true)} disabled={actionLoading}>
                <CheckCircle2 size={16} /> APPROVE FIX (Send to Client)
              </button>
              <button className="btn btn-danger" onClick={() => handleQAValidation(false)} disabled={actionLoading}>
                <XCircle size={16} /> REJECT FIX (Return to Developer)
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB CONTENT 21: Audit History */}
      {activeTab === 'audit' && (
        <div className="card">
          <h3>SECTION 21: Incident Audit History Log</h3>
          <table>
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Event Type</th>
                <th>Description</th>
                <th>Actor</th>
              </tr>
            </thead>
            <tbody>
              {inc.timeline.map((item: any) => (
                <tr key={item.id}>
                  <td>{new Date(item.timestamp).toLocaleString()}</td>
                  <td style={{ fontWeight: 600 }}>{item.event_type}</td>
                  <td>{item.description}</td>
                  <td>{item.actor_name}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
