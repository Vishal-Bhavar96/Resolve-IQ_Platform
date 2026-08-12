const API_BASE_URL = 'http://127.0.0.1:8000/api';

class ApiService {
  private token: string | null = localStorage.getItem('resolveiq_token');

  setToken(token: string) {
    this.token = token;
    localStorage.setItem('resolveiq_token', token);
  }

  getToken(): string | null {
    return this.token;
  }

  private async request(endpoint: string, options: RequestInit = {}) {
    const headers: Record<string, string> = {
      ...(options.headers as Record<string, string>),
    };

    if (this.token && !headers['Authorization']) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    if (!(options.body instanceof FormData) && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ detail: 'Network request failed' }));
      throw new Error(errorData.detail || 'API request error');
    }

    return response.json();
  }

  // Auth
  async login(email: string, role: string) {
    // Map email for demo roles
    let defaultEmail = email;
    if (role === 'CLIENT') defaultEmail = 'client@company.com';
    else if (role === 'ADMIN') defaultEmail = 'admin@resolveiq.io';
    else if (role === 'DEVELOPER') defaultEmail = 'developer@resolveiq.io';
    else if (role === 'QA_ENGINEER') defaultEmail = 'qa@resolveiq.io';
    else if (role === 'SYSTEM_ADMIN') defaultEmail = 'sysadmin@resolveiq.io';

    let defaultPwd = 'Admin123!';
    if (role === 'CLIENT') defaultPwd = 'Client123!';
    else if (role === 'DEVELOPER') defaultPwd = 'Dev123!';
    else if (role === 'QA_ENGINEER') defaultPwd = 'QA123!';
    else if (role === 'SYSTEM_ADMIN') defaultPwd = 'SysAdmin123!';

    const data = await this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: defaultEmail, password: defaultPwd }),
    });

    this.setToken(data.access_token);
    return data;
  }

  // Dashboards
  async getDashboard(role: string) {
    const roleMap: Record<string, string> = {
      CLIENT: '/dashboards/client',
      ADMIN: '/dashboards/admin',
      DEVELOPER: '/dashboards/developer',
      QA_ENGINEER: '/dashboards/qa',
      SYSTEM_ADMIN: '/dashboards/admin',
    };
    return this.request(roleMap[role] || '/dashboards/admin');
  }

  // Incidents
  async getIncidents(statusFilter?: string) {
    const query = statusFilter ? `?status_filter=${statusFilter}` : '';
    return this.request(`/incidents${query}`);
  }

  async getIncidentDetail(id: number) {
    return this.request(`/incidents/${id}`);
  }

  async createIncident(incidentData: any) {
    return this.request('/incidents', {
      method: 'POST',
      body: JSON.stringify(incidentData),
    });
  }

  async uploadAttachment(id: number, file: File) {
    const formData = new FormData();
    formData.append('file', file);
    return this.request(`/incidents/${id}/attachments`, {
      method: 'POST',
      body: formData,
    });
  }

  async triageIncident(id: number, severity: string, priority: string) {
    const formData = new FormData();
    formData.append('severity', severity);
    formData.append('priority', priority);
    return this.request(`/incidents/${id}/triage`, {
      method: 'POST',
      body: formData,
    });
  }

  async assignIncident(id: number, developerId?: number, qaId?: number) {
    return this.request(`/incidents/${id}/assign`, {
      method: 'POST',
      body: JSON.stringify({ developer_id: developerId, qa_id: qaId }),
    });
  }

  async triggerAIAnalysis(id: number) {
    return this.request(`/incidents/${id}/analyze`, {
      method: 'POST',
    });
  }

  async reviewFixRecommendation(id: number, approved: boolean, notes?: string) {
    return this.request(`/incidents/${id}/fix-decision`, {
      method: 'POST',
      body: JSON.stringify({ approved, notes }),
    });
  }

  async runTestEngine(id: number, testType: string = 'REGRESSION') {
    return this.request(`/incidents/${id}/test`, {
      method: 'POST',
      body: JSON.stringify({ test_type: testType }),
    });
  }

  async qaValidateFix(id: number, approved: boolean, feedback: string) {
    return this.request(`/incidents/${id}/qa-validate`, {
      method: 'POST',
      body: JSON.stringify({ approved, feedback }),
    });
  }

  async confirmResolution(id: number) {
    return this.request(`/incidents/${id}/confirm-resolution`, {
      method: 'POST',
    });
  }

  async reopenIncident(id: number, reason: string) {
    const formData = new FormData();
    formData.append('reason', reason);
    return this.request(`/incidents/${id}/reopen`, {
      method: 'POST',
      body: formData,
    });
  }

  async addComment(id: number, content: string, isInternal: boolean = false) {
    return this.request(`/incidents/${id}/comments`, {
      method: 'POST',
      body: JSON.stringify({ content, is_internal: isInternal }),
    });
  }

  // Analytics & KB & Audit
  async getAnalytics() {
    return this.request('/analytics');
  }

  async getKnowledgeBase(query?: string) {
    const q = query ? `?q=${encodeURIComponent(query)}` : '';
    return this.request(`/knowledge-base${q}`);
  }

  async getAuditLogs() {
    return this.request('/audit-logs');
  }

  async getUsers() {
    return this.request('/users');
  }
}

export const api = new ApiService();
