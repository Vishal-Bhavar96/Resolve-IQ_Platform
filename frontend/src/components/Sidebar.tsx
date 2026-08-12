import React from 'react';
import {
  LayoutDashboard, AlertOctagon, PlusCircle, CheckSquare,
  FileCode, Database, Activity, ShieldAlert, BookOpen, Settings, Users,
  Layers, Cpu
} from 'lucide-react';

interface SidebarProps {
  currentRole: string;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onOpenReportModal: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentRole,
  activeTab,
  setActiveTab,
  onOpenReportModal
}) => {
  const getNavItems = () => {
    return [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'incidents', label: 'Incidents', icon: AlertOctagon },
      { id: 'projects', label: 'Projects', icon: Layers },
      { id: 'analysis', label: 'Analysis', icon: Cpu },
      { id: 'testing', label: 'Testing', icon: FileCode },
      { id: 'qa', label: 'QA', icon: CheckSquare },
      { id: 'kb', label: 'Knowledge Base', icon: BookOpen },
      { id: 'analytics', label: 'Analytics', icon: Activity },
      { id: 'audit', label: 'Audit Logs', icon: ShieldAlert }
    ];
  };

  const navItems = getNavItems();

  return (
    <div className="sidebar">
      <div className="sidebar-header">
        <ShieldAlert size={24} color="#60A5FA" />
        <h2>RESOLVEIQ</h2>
      </div>

      <div style={{ padding: '16px' }}>
        <button
          className="btn btn-primary"
          style={{ width: '100%', justifyContent: 'center' }}
          onClick={onOpenReportModal}
        >
          <PlusCircle size={16} /> + Report Issue
        </button>
      </div>

      <div className="sidebar-nav">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <div
              key={item.id}
              className={`nav-item ${isActive ? 'active' : ''}`}
              onClick={() => setActiveTab(item.id)}
            >
              <Icon size={18} />
              <span>{item.label}</span>
            </div>
          );
        })}
      </div>

      <div style={{ padding: '16px', borderTop: '1px solid rgba(255,255,255,0.1)', fontSize: '11px', color: '#64748B' }}>
        ResolveIQ Platform v1.0.0<br />
        Connected to FastAPI Backend
      </div>
    </div>
  );
};
