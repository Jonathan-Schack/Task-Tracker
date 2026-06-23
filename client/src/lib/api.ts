const API_BASE = '';

async function fetchApi<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(error.error || 'Request failed');
  }

  return res.json();
}

// Auth
export const auth = {
  me: () => fetchApi<{ user: import('./types').User }>('/auth/me'),
  logout: () => fetchApi<{ success: boolean }>('/auth/logout', { method: 'POST' }),
};

// Users
export const users = {
  list: () => fetchApi<import('./types').User[]>('/api/users'),
  invite: (data: { email: string; name?: string; permissions?: object }) =>
    fetchApi<import('./types').User>('/api/users/invite', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  update: (id: string, data: Partial<import('./types').User>) =>
    fetchApi<import('./types').User>(`/api/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  deactivate: (id: string) =>
    fetchApi<{ success: boolean }>(`/api/users/${id}`, { method: 'DELETE' }),
  delete: (id: string) =>
    fetchApi<{ success: boolean }>(`/api/users/${id}`, { method: 'DELETE' }),
  archive: (id: string) =>
    fetchApi<import('./types').User>(`/api/users/${id}/archive`, { method: 'POST' }),
  unarchive: (id: string) =>
    fetchApi<import('./types').User>(`/api/users/${id}/unarchive`, { method: 'POST' }),
  resendInvite: (id: string) =>
    fetchApi<{ success: boolean }>(`/api/users/${id}/resend-invite`, { method: 'POST' }),
};

// Clients
export const clients = {
  list: () => fetchApi<import('./types').Client[]>('/api/clients'),
  get: (id: string) => fetchApi<import('./types').Client>(`/api/clients/${id}`),
  create: (data: { name: string; email?: string; phone?: string; ghlLocationId?: string }) =>
    fetchApi<import('./types').Client>('/api/clients', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  update: (id: string, data: { name?: string; email?: string; phone?: string; ghlLocationId?: string }) =>
    fetchApi<import('./types').Client>(`/api/clients/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  delete: (id: string) =>
    fetchApi<{ success: boolean }>(`/api/clients/${id}`, { method: 'DELETE' }),
  // Viewer management
  listViewers: (clientId: string) =>
    fetchApi<import('./types').ClientViewer[]>(`/api/clients/${clientId}/viewers`),
  addViewer: (clientId: string, data: { email: string; name?: string }) =>
    fetchApi<import('./types').ClientViewer>(`/api/clients/${clientId}/viewers`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  removeViewer: (clientId: string, viewerId: string) =>
    fetchApi<{ success: boolean }>(`/api/clients/${clientId}/viewers/${viewerId}`, {
      method: 'DELETE',
    }),
};

// Projects
export const projects = {
  list: () => fetchApi<import('./types').Project[]>('/api/projects'),
  get: (id: string) => fetchApi<import('./types').Project>(`/api/projects/${id}`),
  create: (data: { clientId: string; name: string; planType?: string }) =>
    fetchApi<import('./types').Project>('/api/projects', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  update: (id: string, data: { name?: string; planType?: string; subscriptionStatus?: string }) =>
    fetchApi<import('./types').Project>(`/api/projects/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  delete: (id: string) =>
    fetchApi<{ success: boolean }>(`/api/projects/${id}`, { method: 'DELETE' }),
};

// Tasks
export const tasks = {
  list: (params?: Record<string, string>) => {
    const query = params ? '?' + new URLSearchParams(params).toString() : '';
    return fetchApi<import('./types').Task[]>(`/api/tasks${query}`);
  },
  get: (id: string) => fetchApi<import('./types').Task>(`/api/tasks/${id}`),
  create: (data: import('./types').TaskInput) =>
    fetchApi<import('./types').Task>('/api/tasks', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  update: (id: string, data: import('./types').TaskInput) =>
    fetchApi<import('./types').Task>(`/api/tasks/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  updateStatus: (id: string, status: import('./types').TaskStatus) =>
    fetchApi<import('./types').Task>(`/api/tasks/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  delete: (id: string) =>
    fetchApi<{ success: boolean }>(`/api/tasks/${id}`, { method: 'DELETE' }),
  archiveCompleted: () =>
    fetchApi<{ success: boolean; count: number }>('/api/tasks/archive-completed', { method: 'POST' }),
  archive: (id: string) =>
    fetchApi<import('./types').Task>(`/api/tasks/${id}/archive`, { method: 'POST' }),
  unarchive: (id: string) =>
    fetchApi<import('./types').Task>(`/api/tasks/${id}/unarchive`, { method: 'POST' }),
  listArchived: () =>
    fetchApi<import('./types').Task[]>('/api/tasks/archived'),
  // Bulk actions
  bulkUpdateStatus: (taskIds: string[], status: import('./types').TaskStatus) =>
    fetchApi<{ success: boolean; count: number }>('/api/tasks/bulk/status', {
      method: 'POST',
      body: JSON.stringify({ taskIds, status }),
    }),
  bulkUpdateAssignees: (taskIds: string[], assigneeIds: string[]) =>
    fetchApi<{ success: boolean; count: number }>('/api/tasks/bulk/assignees', {
      method: 'POST',
      body: JSON.stringify({ taskIds, assigneeIds }),
    }),
  bulkDelete: (taskIds: string[]) =>
    fetchApi<{ success: boolean; count: number }>('/api/tasks/bulk/delete', {
      method: 'POST',
      body: JSON.stringify({ taskIds }),
    }),
  bulkArchive: (taskIds: string[]) =>
    fetchApi<{ success: boolean; count: number }>('/api/tasks/bulk/archive', {
      method: 'POST',
      body: JSON.stringify({ taskIds }),
    }),
};

// Subtasks
export const subtasks = {
  list: (taskId: string) =>
    fetchApi<import('./types').Subtask[]>(`/api/tasks/${taskId}/subtasks`),
  create: (taskId: string, data: { title: string }) =>
    fetchApi<import('./types').Subtask>(`/api/tasks/${taskId}/subtasks`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  update: (taskId: string, subtaskId: string, data: { title?: string; completed?: boolean; sortOrder?: number }) =>
    fetchApi<import('./types').Subtask>(`/api/tasks/${taskId}/subtasks/${subtaskId}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  delete: (taskId: string, subtaskId: string) =>
    fetchApi<{ success: boolean }>(`/api/tasks/${taskId}/subtasks/${subtaskId}`, { method: 'DELETE' }),
};

// Comments
export const comments = {
  list: (taskId: string) =>
    fetchApi<import('./types').TaskComment[]>(`/api/tasks/${taskId}/comments`),
  create: (taskId: string, data: { content: string }) =>
    fetchApi<import('./types').TaskComment>(`/api/tasks/${taskId}/comments`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  update: (taskId: string, commentId: string, data: { content: string }) =>
    fetchApi<import('./types').TaskComment>(`/api/tasks/${taskId}/comments/${commentId}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  delete: (taskId: string, commentId: string) =>
    fetchApi<{ success: boolean }>(`/api/tasks/${taskId}/comments/${commentId}`, { method: 'DELETE' }),
};

// Templates
export const templates = {
  list: (params?: Record<string, string>) => {
    const query = params ? '?' + new URLSearchParams(params).toString() : '';
    return fetchApi<import('./types').TaskTemplate[]>(`/api/templates${query}`);
  },
  create: (data: Partial<import('./types').TaskTemplate>) =>
    fetchApi<import('./types').TaskTemplate>('/api/templates', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  update: (id: string, data: Partial<import('./types').TaskTemplate>) =>
    fetchApi<import('./types').TaskTemplate>(`/api/templates/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  delete: (id: string) =>
    fetchApi<{ success: boolean }>(`/api/templates/${id}`, { method: 'DELETE' }),
};

// Template Sets
export const templateSets = {
  list: () => fetchApi<import('./types').TemplateSet[]>('/api/template-sets'),
  get: (id: string) => fetchApi<import('./types').TemplateSet>(`/api/template-sets/${id}`),
  create: (data: {
    name: string;
    description?: string;
    triggerType?: import('./types').TriggerType;
    triggerRules?: Record<string, unknown>;
    planTypes?: import('./types').PlanType[];
  }) =>
    fetchApi<import('./types').TemplateSet>('/api/template-sets', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  update: (id: string, data: Partial<import('./types').TemplateSet>) =>
    fetchApi<import('./types').TemplateSet>(`/api/template-sets/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  delete: (id: string) =>
    fetchApi<{ success: boolean }>(`/api/template-sets/${id}`, { method: 'DELETE' }),
  trigger: (id: string, projectId: string) =>
    fetchApi<{ success: boolean; tasksCreated: number }>(`/api/template-sets/${id}/trigger`, {
      method: 'POST',
      body: JSON.stringify({ projectId }),
    }),
};

// Time Entries
export const timeEntries = {
  list: (params?: Record<string, string>) => {
    const query = params ? '?' + new URLSearchParams(params).toString() : '';
    return fetchApi<import('./types').TimeEntry[]>(`/api/time-entries${query}`);
  },
  create: (data: {
    title: string;
    description?: string;
    durationMinutes: number;
    taskId?: string;
    projectId?: string;
    date?: string;
  }) =>
    fetchApi<import('./types').TimeEntry>('/api/time-entries', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  startTimer: (data: { title?: string; taskId?: string; projectId?: string }) =>
    fetchApi<import('./types').TimeEntry>('/api/time-entries/start', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  getRunning: () =>
    fetchApi<import('./types').TimeEntry | null>('/api/time-entries/running'),
  stopTimer: (id: string, data?: { title?: string; taskId?: string; projectId?: string }) =>
    fetchApi<import('./types').TimeEntry>(`/api/time-entries/${id}/stop`, {
      method: 'POST',
      body: JSON.stringify(data || {}),
    }),
  update: (id: string, data: Partial<import('./types').TimeEntry>) =>
    fetchApi<import('./types').TimeEntry>(`/api/time-entries/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  delete: (id: string) =>
    fetchApi<{ success: boolean }>(`/api/time-entries/${id}`, { method: 'DELETE' }),
};

// Dashboard
export const dashboard = {
  stats: (params?: Record<string, string>) => {
    const query = params ? '?' + new URLSearchParams(params).toString() : '';
    return fetchApi<import('./types').DashboardStats>(`/api/dashboard/stats${query}`);
  },
  upcoming: (params?: Record<string, string>) => {
    const query = params ? '?' + new URLSearchParams(params).toString() : '';
    return fetchApi<import('./types').Task[]>(`/api/dashboard/upcoming${query}`);
  },
  completed: (params?: Record<string, string>) => {
    const query = params ? '?' + new URLSearchParams(params).toString() : '';
    return fetchApi<import('./types').Task[]>(`/api/dashboard/completed${query}`);
  },
  timeSummary: (params?: Record<string, string>) => {
    const query = params ? '?' + new URLSearchParams(params).toString() : '';
    return fetchApi<import('./types').TimeSummary>(`/api/dashboard/time-summary${query}`);
  },
  incomplete: () => fetchApi<import('./types').IncompleteTasks>('/api/dashboard/incomplete'),
  recentActivity: (params?: Record<string, string>) => {
    const query = params ? '?' + new URLSearchParams(params).toString() : '';
    return fetchApi<import('./types').RecentActivity[]>(`/api/dashboard/recent-activity${query}`);
  },
};

// Tags
export const tags = {
  list: () => fetchApi<import('./types').Tag[]>('/api/tags'),
  create: (data: { name: string; color: string }) =>
    fetchApi<import('./types').Tag>('/api/tags', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  update: (id: string, data: { name?: string; color?: string }) =>
    fetchApi<import('./types').Tag>(`/api/tags/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  delete: (id: string) =>
    fetchApi<{ success: boolean }>(`/api/tags/${id}`, { method: 'DELETE' }),
};

// Project Access (Permissions)
export const projectAccess = {
  list: (params?: Record<string, string>) => {
    const query = params ? '?' + new URLSearchParams(params).toString() : '';
    return fetchApi<import('./types').ProjectAccess[]>(`/api/project-access${query}`);
  },
  getForUser: (userId: string) =>
    fetchApi<import('./types').ProjectAccess[]>(`/api/project-access/user/${userId}`),
  getForProject: (projectId: string) =>
    fetchApi<import('./types').ProjectAccess[]>(`/api/project-access/project/${projectId}`),
  create: (data: { userId: string; projectId: string; canView?: boolean; canEdit?: boolean; canDelete?: boolean }) =>
    fetchApi<import('./types').ProjectAccess>('/api/project-access', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateUserAccess: (userId: string, projectAccess: Array<{ projectId: string; canView?: boolean; canEdit?: boolean; canDelete?: boolean }>) =>
    fetchApi<import('./types').ProjectAccess[]>(`/api/project-access/user/${userId}`, {
      method: 'PUT',
      body: JSON.stringify({ projectAccess }),
    }),
  delete: (id: string) =>
    fetchApi<{ success: boolean }>(`/api/project-access/${id}`, { method: 'DELETE' }),
  deleteUserProject: (userId: string, projectId: string) =>
    fetchApi<{ success: boolean }>(`/api/project-access/user/${userId}/project/${projectId}`, { method: 'DELETE' }),
};

// Client Portal
export const clientPortal = {
  requestAccess: (email: string) =>
    fetchApi<{ success: boolean; message: string }>('/api/client-portal/request-access', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),
  verify: (token: string) =>
    fetchApi<{ success: boolean; client: { id: string; name: string } }>(`/api/client-portal/verify/${token}`),
  me: () =>
    fetchApi<{ client: { id: string; name: string; email?: string } }>('/api/client-portal/me'),
  logout: () =>
    fetchApi<{ success: boolean }>('/api/client-portal/logout', { method: 'POST' }),
  dashboard: () =>
    fetchApi<import('./types').ClientDashboard>('/api/client-portal/dashboard'),
  addViewer: (data: { email: string; name?: string }) =>
    fetchApi<import('./types').ClientViewer>('/api/client-portal/viewers', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  removeViewer: (id: string) =>
    fetchApi<{ success: boolean }>(`/api/client-portal/viewers/${id}`, { method: 'DELETE' }),
  // Task submissions
  submitTask: (data: { title: string; description?: string; projectId?: string; priority?: string }) =>
    fetchApi<import('./types').TaskSubmission>('/api/client-portal/submissions', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  listSubmissions: () =>
    fetchApi<import('./types').TaskSubmission[]>('/api/client-portal/submissions'),
};

// Search
export const search = {
  query: (q: string, limit = 10) =>
    fetchApi<import('./types').SearchResults>(`/api/search?q=${encodeURIComponent(q)}&limit=${limit}`),
};

// Task Submissions (Admin)
export const taskSubmissions = {
  list: (status?: string) => {
    const query = status ? `?status=${status}` : '';
    return fetchApi<import('./types').TaskSubmission[]>(`/api/task-submissions${query}`);
  },
  approve: (id: string, data: { projectId?: string; assigneeIds?: string[]; dueDate?: string }) =>
    fetchApi<{ success: boolean; task: import('./types').Task }>(`/api/task-submissions/${id}/approve`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  reject: (id: string, reason?: string) =>
    fetchApi<{ success: boolean }>(`/api/task-submissions/${id}/reject`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),
};

// Audit Logs
export const auditLogs = {
  list: (params?: { page?: number; action?: string; entityType?: string }) => {
    const searchParams = new URLSearchParams();
    if (params?.page) searchParams.set('page', params.page.toString());
    if (params?.action && params.action !== 'all') searchParams.set('action', params.action);
    if (params?.entityType && params.entityType !== 'all') searchParams.set('entityType', params.entityType);
    const query = searchParams.toString() ? '?' + searchParams.toString() : '';
    return fetchApi<{ logs: import('./types').AuditLog[]; pagination: { page: number; limit: number; total: number; totalPages: number } }>(`/api/audit-logs${query}`);
  },
  getActions: () => fetchApi<string[]>('/api/audit-logs/actions'),
  getEntityTypes: () => fetchApi<string[]>('/api/audit-logs/entity-types'),
};

// Backups
export const backups = {
  list: () => fetchApi<import('./types').DatabaseBackup[]>('/api/backups'),
  trigger: () => fetchApi<{ success: boolean; backup: import('./types').DatabaseBackup }>('/api/backups/trigger', { method: 'POST' }),
  delete: (id: string) => fetchApi<{ success: boolean }>(`/api/backups/${id}`, { method: 'DELETE' }),
  getStats: () => fetchApi<{ totalBackups: number; totalSizeBytes: number; lastBackupAt: string | null }>('/api/backups/stats'),
};

// Guide / Walkthrough
export const guide = {
  getState: () =>
    fetchApi<{ hasSeenWelcome: boolean; role: 'admin' | 'contractor'; completedGuides: string[] }>('/api/guide/state'),
  markWelcomeSeen: () =>
    fetchApi<{ success: boolean }>('/api/guide/welcome-seen', { method: 'POST' }),
  markComplete: (guideId: string) =>
    fetchApi<{ success: boolean }>(`/api/guide/complete/${guideId}`, { method: 'POST' }),
  reset: () =>
    fetchApi<{ success: boolean }>('/api/guide/reset', { method: 'POST' }),
};

// Notification Preferences
export interface NotificationPreferences {
  projectAssignment: boolean;
  taskAssignment: boolean;
  taskMovedToReview: boolean;
  taskCompleted: boolean;
  taskOverdue: boolean;
  taskDueSoon: boolean;
  mentions: boolean;
  dailyDigest: boolean;
  weeklyDigest: boolean;
}

export const notifications = {
  getPreferences: () =>
    fetchApi<NotificationPreferences>('/api/users/me/notifications'),
  updatePreferences: (preferences: Partial<NotificationPreferences>) =>
    fetchApi<NotificationPreferences>('/api/users/me/notifications', {
      method: 'PATCH',
      body: JSON.stringify({ preferences }),
    }),
};

// Settings (admin only)
export interface StripePriceMapping {
  envVar: string;
  planType: string;
  label: string;
  priceId: string | null;
  isConfigured: boolean;
}

export interface StripePricesResponse {
  prices: StripePriceMapping[];
  summary: {
    total: number;
    configured: number;
    missing: number;
  };
}

export const settings = {
  getStripePrices: () => fetchApi<StripePricesResponse>('/api/settings/stripe-prices'),
  testStripeConnection: () => fetchApi<{ success: boolean; message: string }>('/api/settings/test-stripe', { method: 'POST' }),
};

// Email Templates (admin only)
export interface WelcomeEmailTemplate {
  subject: string;
  heading: string;
  body: string;
  buttonText: string;
  footer: string;
}

export interface EmailTemplates {
  welcome: WelcomeEmailTemplate;
}

export const emailTemplates = {
  get: () => fetchApi<EmailTemplates>('/api/app-settings/email-templates'),
  update: (templates: Partial<EmailTemplates>) =>
    fetchApi<EmailTemplates>('/api/app-settings/email-templates', {
      method: 'PATCH',
      body: JSON.stringify({ templates }),
    }),
  reset: () =>
    fetchApi<EmailTemplates>('/api/app-settings/email-templates/reset', { method: 'POST' }),
};
