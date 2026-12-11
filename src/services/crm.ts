import { api } from './api';

/** Thin typed wrappers over the CRM API. Money fields arrive as strings (Decimal) and are converted at the edge. */
const v1 = '/api/v1';
const get = async <T = any>(url: string, params?: object): Promise<T> => (await api.get(v1 + url, { params })).data;
const post = async <T = any>(url: string, body?: object): Promise<T> => (await api.post(v1 + url, body ?? {})).data;
const patch = async <T = any>(url: string, body?: object): Promise<T> => (await api.patch(v1 + url, body ?? {})).data;
const put = async <T = any>(url: string, body?: object): Promise<T> => (await api.put(v1 + url, body ?? {})).data;
const del = async <T = any>(url: string): Promise<T> => (await api.delete(v1 + url)).data;

export const crm = {
  // core
  contacts: () => get<any[]>('/contacts'),
  contact: (id: string) => get(`/contacts/${id}`),
  createContact: (b: object) => post('/contacts', b),
  leads: () => get<any[]>('/leads'),
  createLead: (b: object) => post('/leads', b),
  updateLead: (id: string, b: object) => patch(`/leads/${id}`, b),
  products: () => get<any[]>('/products'),
  createProduct: (b: object) => post('/products', b),
  opportunities: () => get<any[]>('/opportunities'),
  createOpportunity: (b: object) => post('/opportunities', b),

  // smart lists & scoring
  smartLists: (entityType?: string) => get<any[]>('/smart-lists', { entityType }),
  createSmartList: (b: object) => post('/smart-lists', b),
  deleteSmartList: (id: string) => del(`/smart-lists/${id}`),
  smartListResults: (id: string) => get(`/smart-lists/${id}/results`),
  recalcScores: () => post('/lead-scoring/recalculate'),

  // pipeline
  board: () => get('/pipeline/board'),
  stages: () => get<any[]>('/pipeline/stages'),
  moveDeal: (id: string, stage: string) => post(`/pipeline/opportunities/${id}/move`, { stage }),
  bottlenecks: () => get('/pipeline/bottlenecks'),
  forecast: (months = 6) => get('/pipeline/forecast', { months }),

  // quotes & orders
  quotes: (status?: string) => get<any[]>('/quotes', { status }),
  quote: (id: string) => get(`/quotes/${id}`),
  createQuote: (b: object) => post('/quotes', b),
  updateQuote: (id: string, b: object) => patch(`/quotes/${id}`, b),
  quoteFromDeal: (oppId: string) => post(`/quotes/from-opportunity/${oppId}`),
  sendQuote: (id: string) => post(`/quotes/${id}/send`),
  acceptQuote: (id: string) => post(`/quotes/${id}/accept`),
  rejectQuote: (id: string) => post(`/quotes/${id}/reject`),
  proposal: (id: string) => get<{ html: string }>(`/quotes/${id}/proposal`),
  orders: () => get<any[]>('/orders'),
  setOrderStatus: (id: string, status: string) => patch(`/orders/${id}/status`, { status }),

  // engagement
  templates: () => get<any[]>('/engagement/templates'),
  createTemplate: (b: object) => post('/engagement/templates', b),
  deleteTemplate: (id: string) => del(`/engagement/templates/${id}`),
  sequences: () => get<any[]>('/engagement/sequences'),
  createSequence: (b: object) => post('/engagement/sequences', b),
  updateSequence: (id: string, b: object) => patch(`/engagement/sequences/${id}`, b),
  deleteSequence: (id: string) => del(`/engagement/sequences/${id}`),
  enroll: (id: string, b: object) => post(`/engagement/sequences/${id}/enroll`, b),
  runDue: () => post('/engagement/sequences/run-due'),
  dialerQueue: () => get<any[]>('/engagement/dialer/queue'),
  logCall: (b: object) => post('/engagement/calls', b),
  meetingTypes: () => get<any[]>('/engagement/meeting-types'),
  createMeetingType: (b: object) => post('/engagement/meeting-types', b),
  slots: (id: string, date: string) => get<{ slots: string[]; durationMin: number }>(`/engagement/meeting-types/${id}/slots`, { date }),
  meetings: () => get<any[]>('/engagement/meetings'),
  bookMeeting: (b: object) => post('/engagement/meetings', b),
  meetingStatus: (id: string, status: string) => patch(`/engagement/meetings/${id}/status`, { status }),

  // omni-channel
  interactions: (params?: object) => get<any[]>('/interactions', params),
  logInteraction: (b: object) => post('/interactions', b),
  interactionStats: (days = 30) => get('/interactions/stats', { days }),
  timeline: (contactId: string) => get<any[]>(`/interactions/timeline/contact/${contactId}`),

  // support
  tickets: (params?: object) => get<any[]>('/tickets', params),
  ticket: (id: string) => get(`/tickets/${id}`),
  createTicket: (b: object) => post('/tickets', b),
  updateTicket: (id: string, b: object) => patch(`/tickets/${id}`, b),
  commentTicket: (id: string, b: object) => post(`/tickets/${id}/comments`, b),
  slaSummary: () => get('/tickets/sla/summary'),
  slaPolicies: () => get<any[]>('/tickets/sla/policies'),
  saveSlaPolicy: (b: object) => put('/tickets/sla/policies', b),
  articles: () => get<any[]>('/kb/articles'),
  createArticle: (b: object) => post('/kb/articles', b),
  updateArticle: (id: string, b: object) => patch(`/kb/articles/${id}`, b),
  deleteArticle: (id: string) => del(`/kb/articles/${id}`),

  // field service
  technicians: () => get<any[]>('/field-service/technicians'),
  createTechnician: (b: object) => post('/field-service/technicians', b),
  updateTechnician: (id: string, b: object) => patch(`/field-service/technicians/${id}`, b),
  workOrders: (params?: object) => get<any[]>('/field-service/work-orders', params),
  createWorkOrder: (b: object) => post('/field-service/work-orders', b),
  matches: (id: string, start?: string, end?: string) => get<any[]>(`/field-service/work-orders/${id}/matches`, { start, end }),
  scheduleWorkOrder: (id: string, b: object) => post(`/field-service/work-orders/${id}/schedule`, b),
  autoAssign: (id: string, b: object) => post(`/field-service/work-orders/${id}/auto-assign`, b),
  startWorkOrder: (id: string) => post(`/field-service/work-orders/${id}/start`),
  completeWorkOrder: (id: string, notes?: string) => post(`/field-service/work-orders/${id}/complete`, { notes }),
  cancelWorkOrder: (id: string) => post(`/field-service/work-orders/${id}/cancel`),
  scheduler: (from: string, to: string) => get('/field-service/scheduler', { from, to }),

  // marketing
  marketingOverview: () => get('/marketing/overview'),
  campaigns: () => get<any[]>('/marketing/campaigns'),
  createCampaign: (b: object) => post('/marketing/campaigns', b),
  deleteCampaign: (id: string) => del(`/marketing/campaigns/${id}`),
  campaignAudience: (id: string) => get(`/marketing/campaigns/${id}/audience`),
  campaignStats: (id: string) => get(`/marketing/campaigns/${id}/stats`),
  sendCampaign: (id: string) => post(`/marketing/campaigns/${id}/send`),
  landingPages: () => get<any[]>('/marketing/landing-pages'),
  createLandingPage: (b: object) => post('/marketing/landing-pages', b),
  updateLandingPage: (id: string, b: object) => patch(`/marketing/landing-pages/${id}`, b),
  deleteLandingPage: (id: string) => del(`/marketing/landing-pages/${id}`),

  // platform
  integrationCatalog: () => get<any[]>('/integrations/catalog'),
  integrations: () => get<any[]>('/integrations'),
  connectIntegration: (b: object) => post('/integrations', b),
  testIntegration: (id: string) => post<{ success: boolean; message: string }>(`/integrations/${id}/test`),
  removeIntegration: (id: string) => del(`/integrations/${id}`),
  roles: () => get<any[]>('/roles'),
  permissionCatalog: () => get<{ permissions: string[] }>('/roles/permissions'),
  saveRole: (name: string, b: object) => put(`/roles/${name}`, b),
  deleteRole: (name: string) => del(`/roles/${name}`),
  users: () => get<any[]>('/roles/users/all'),
  assignRole: (userId: string, role: string) => patch(`/roles/users/${userId}/role`, { role }),
  setUserStatus: (userId: string, status: string) => patch(`/roles/users/${userId}/status`, { status }),
};

/** Auth + SSO live outside the /api/v1 prefix. */
export const authApi = {
  login: async (email: string, password: string, workspace: string) => (await api.post('/auth/login', { email, password, tenantId: workspace })).data,
  oauthConfig: async () => (await api.get('/auth/oauth/config')).data as { google: { enabled: boolean; clientId: string | null }; microsoft: { enabled: boolean; clientId: string | null } },
  oauthLogin: async (provider: 'google' | 'microsoft', idToken: string, tenantDomain: string, nonce?: string) =>
    (await api.post(`/auth/oauth/${provider}`, { idToken, tenantDomain, nonce })).data,
  link: async (provider: 'google' | 'microsoft', idToken: string, nonce?: string) => (await api.post(`/auth/oauth/${provider}/link`, { idToken, nonce })).data,
  unlink: async (provider: string) => (await api.delete(`/auth/oauth/${provider}`)).data,
  identities: async () => (await api.get('/auth/oauth/identities/me')).data as { id: string; provider: string; email: string | null }[],
  saveSso: async (allowedDomains: string[], defaultRole?: string) => (await api.patch('/auth/sso/settings', { allowedDomains, defaultRole })).data,
  me: async () => (await api.get('/auth/me')).data,
};

/** Public (no sign-in) endpoints for the customer portal and landing pages. */
export const publicApi = {
  articles: async (domain: string, search?: string) => (await api.get(`${v1}/public/${domain}/kb`, { params: { search } })).data,
  article: async (domain: string, slug: string) => (await api.get(`${v1}/public/${domain}/kb/${slug}`)).data,
  helpful: async (domain: string, slug: string) => (await api.post(`${v1}/public/${domain}/kb/${slug}/helpful`)).data,
  submitTicket: async (domain: string, b: object) => (await api.post(`${v1}/public/${domain}/tickets`, b)).data as { reference: string | null },
  viewTicket: async (token: string) => (await api.get(`${v1}/public/portal/tickets/${token}`)).data,
  reply: async (token: string, body: string) => (await api.post(`${v1}/public/portal/tickets/${token}/replies`, { body })).data,
  landing: async (domain: string, slug: string, r?: string) => (await api.get(`${v1}/public/${domain}/landing/${slug}`, { params: { r } })).data,
  submitLanding: async (domain: string, slug: string, b: object) => (await api.post(`${v1}/public/${domain}/landing/${slug}/submit`, b)).data,
};
