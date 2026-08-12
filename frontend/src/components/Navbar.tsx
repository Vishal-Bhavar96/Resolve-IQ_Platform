import React from 'react';
import { Shield, UserCheck, Search, Bell, AlertTriangle } from 'lucide-react';

interface NavbarProps {
  currentRole: string;
  onRoleChange: (role: string) => void;
  currentUser: any;
}

export const Navbar: React.FC<NavbarProps> = ({ currentRole, onRoleChange, currentUser }) => {
  return (
    <div className="top-bar">
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        <h3 style={{ color: 'var(--brand-sidebar)', fontWeight: 700 }}>RESOLVE<span style={{ color: 'var(--primary)' }}>IQ</span></h3>
        <div style={{ position: 'relative', width: '320px' }}>
          <Search size={16} style={{ position: 'absolute', left: '12px', top: '10px', color: '#94A3B8' }} />
          <input
            type="text"
            placeholder="Search incident number, logs, or KB..."
            style={{
              width: '100%',
              padding: '6px 12px 6px 36px',
              borderRadius: '6px',
              border: '1px solid var(--border)',
              outline: 'none',
              fontSize: '13px'
            }}
          />
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          backgroundColor: '#DCFCE7',
          color: '#16A34A',
          padding: '4px 10px',
          borderRadius: '9999px',
          fontSize: '12px',
          fontWeight: 600
        }}>
          <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#16A34A', display: 'inline-block' }}></span>
          System Health 🟢
        </div>

        <div className="role-switcher">
          <UserCheck size={16} color="var(--primary)" />
          <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Role:</span>
          <select value={currentRole} onChange={(e) => onRoleChange(e.target.value)}>
            <option value="CLIENT">Client</option>
            <option value="ADMIN">Admin / Triage</option>
            <option value="DEVELOPER">Developer</option>
            <option value="QA_ENGINEER">QA Engineer</option>
            <option value="SYSTEM_ADMIN">System Admin</option>
          </select>
        </div>

        <div style={{ position: 'relative', cursor: 'pointer' }}>
          <Bell size={18} color="var(--text-secondary)" />
          <span style={{
            position: 'absolute',
            top: '-4px',
            right: '-4px',
            background: 'var(--danger)',
            color: 'white',
            borderRadius: '50%',
            width: '14px',
            height: '14px',
            fontSize: '9px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 700
          }}>3</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', borderLeft: '1px solid var(--border)', paddingLeft: '16px' }}>
          <div style={{
            width: '32px',
            height: '32px',
            borderRadius: '50%',
            backgroundColor: 'var(--brand-sidebar)',
            color: 'white',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 600,
            fontSize: '13px'
          }}>
            {currentUser?.full_name?.charAt(0) || 'U'}
          </div>
          <div>
            <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-heading)' }}>
              {currentUser?.full_name || 'Alice Client'}
            </div>
            <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
              {currentUser?.role || currentRole}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
