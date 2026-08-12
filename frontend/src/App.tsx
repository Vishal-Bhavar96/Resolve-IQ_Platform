import React, { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { DashboardView } from './components/DashboardView';
import { IncidentListView } from './components/IncidentListView';
import { IncidentDetailView } from './components/IncidentDetailView';
import { KnowledgeBaseView } from './components/KnowledgeBaseView';
import { AnalyticsView } from './components/AnalyticsView';
import { AuditLogsView } from './components/AuditLogsView';
import { ReportIncidentModal } from './components/ReportIncidentModal';
import { api } from './services/api';

export function App() {
  const [currentRole, setCurrentRole] = useState<string>('CLIENT');
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [selectedIncidentId, setSelectedIncidentId] = useState<number | null>(null);
  const [isReportModalOpen, setIsReportModalOpen] = useState<boolean>(false);

  // Authenticate as demo user whenever role changes
  useEffect(() => {
    loginAsRole(currentRole);
  }, [currentRole]);

  const loginAsRole = async (role: string) => {
    try {
      const user = await api.login('', role);
      setCurrentUser(user);
    } catch (err) {
      console.error('Auto login failed:', err);
    }
  };

  const handleSelectIncident = (id: number) => {
    setSelectedIncidentId(id);
    setActiveTab('incident_detail');
  };

  const handleReportSuccess = (newIncId: number) => {
    setSelectedIncidentId(newIncId);
    setActiveTab('incident_detail');
  };

  return (
    <div className="app-container">
      <Sidebar
        currentRole={currentRole}
        activeTab={activeTab}
        setActiveTab={(tab) => {
          setSelectedIncidentId(null);
          setActiveTab(tab);
        }}
        onOpenReportModal={() => setIsReportModalOpen(true)}
      />

      <div className="main-content">
        <Navbar
          currentRole={currentRole}
          onRoleChange={setCurrentRole}
          currentUser={currentUser}
        />

        <div className="page-body">
          {activeTab === 'dashboard' && (
            <DashboardView
              currentRole={currentRole}
              onSelectIncident={handleSelectIncident}
              onOpenReportModal={() => setIsReportModalOpen(true)}
            />
          )}

          {activeTab === 'incidents' && (
            <IncidentListView
              currentRole={currentRole}
              onSelectIncident={handleSelectIncident}
            />
          )}

          {activeTab === 'incident_detail' && selectedIncidentId && (
            <IncidentDetailView
              incidentId={selectedIncidentId}
              currentRole={currentRole}
              onBack={() => setActiveTab('incidents')}
            />
          )}

          {activeTab === 'kb' && <KnowledgeBaseView />}

          {activeTab === 'analytics' && <AnalyticsView />}

          {activeTab === 'audit' && <AuditLogsView />}
        </div>
      </div>

      <ReportIncidentModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        onSuccess={handleReportSuccess}
      />
    </div>
  );
}

export default App;
