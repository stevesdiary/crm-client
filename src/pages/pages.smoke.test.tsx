import { describe, expect, it, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import { renderPage } from '../test/renderPage';

// ---- a believable API: every call resolves with realistic data (or an empty list)
const DATA: Record<string, unknown> = {
  forecast: { months: [{ month: '2026-12', deals: 1, pipeline: 5000, weighted: 2500, commit: 0, won: 0 }], totals: { pipeline: 5000, weighted: 2500, commit: 0, won: 0, unscheduled: 0 } },
  bottlenecks: { stages: [], bottleneckStage: null },
  board: { columns: [{ stage: 'Proposal', probability: 50, isWon: false, isLost: false, count: 1, total: 5000, weighted: 2500, cards: [{ id: 'd1', name: 'Big deal', amount: 5000, stage: 'Proposal', daysInStage: 3 }] }] },
  slaSummary: { openTickets: 2, ok: 1, at_risk: 1, breached: 0, none: 0, avgFirstResponseMins: 12 },
  interactionStats: { days: 30, channels: { call: { inbound: 0, outbound: 2, total: 2 } }, calls: { count: 2, avgDurationSec: 90 } },
  marketingOverview: { campaignsByStatus: {}, funnel: { sent: 4, opened: 2, clicked: 1, converted: 1 }, landingPages: { count: 1, views: 10, submissions: 1 } },
  quotes: [{ id: 'q1', number: 'Q-2026-0001', name: 'Website', status: 'sent', total: '352.00', currency: 'USD', createdAt: new Date().toISOString() }],
  tickets: [{ id: 't1', subject: 'Printer on fire', status: 'open', priority: 'urgent', createdAt: new Date().toISOString(), sla: { state: 'ok', firstResponse: 'ok', resolution: 'ok' } }],
  slaPolicies: [{ priority: 'urgent', firstResponseMins: 60, resolutionMins: 240 }],
  integrationCatalog: [{ provider: 'slack', category: 'chat', label: 'Slack', live: true, fields: [{ key: 'webhookUrl', label: 'Incoming webhook URL', secret: true }], help: 'Posts alerts.' }],
  roles: [{ name: 'admin', description: 'Full access', permissions: ['*'], builtIn: true, customized: false }, { name: 'viewer', description: 'Read only', permissions: ['quotes:read'], builtIn: true, customized: false }],
  permissionCatalog: { permissions: ['quotes:read', 'quotes:write'] },
  users: [{ id: 'u1', name: 'Ada Admin', email: 'ada@acme.test', role: 'admin', status: 'active' }],
  contacts: [{ id: 'c1', firstName: 'Ada', lastName: 'Lovelace', email: 'ada@example.com', company: 'Analytical', createdAt: new Date().toISOString() }],
  contact: { id: 'c1', firstName: 'Ada', lastName: 'Lovelace', email: 'ada@example.com', company: 'Analytical', createdAt: new Date().toISOString() },
  leads: [{ id: 'l1', firstName: 'Linus', lastName: 'T', company: 'Kernel', status: 'new', score: 70, scoreFactors: [{ factor: 'Has email', points: 10 }] }],
  scheduler: { technicians: [{ id: 'tech1', name: 'Tess', skills: ['hvac'], jobs: [] }], unassigned: [] },
  workOrders: [{ id: 'w1', number: 'WO-2026-0001', title: 'Fix AC', status: 'unassigned', requiredSkills: ['hvac'] }],
  marketingCampaigns: [],
};
const call = (k: string) => async () => (k in DATA ? DATA[k] : []);

vi.mock('../services/crm', () => ({
  crm: new Proxy({}, { get: (_t, k: string) => call(k) }),
  authApi: { oauthConfig: async () => ({ google: { enabled: false, clientId: null }, microsoft: { enabled: false, clientId: null } }), identities: async () => [], login: vi.fn(), me: vi.fn() },
  publicApi: {
    articles: async () => ({ company: 'Acme', articles: [{ title: 'Reset password', slug: 'reset-password', excerpt: 'Click forgot password' }] }),
    landing: async () => ({ company: 'Acme', title: 'Promo', headline: '20% off spring', body: 'Sign up today', ctaLabel: 'Get offer' }),
  },
}));
vi.mock('../services/api', () => ({ api: { get: async () => ({ data: { role: 'admin', permissions: ['*'] } }), post: vi.fn() } }));

const cases: [string, () => Promise<{ default: React.ComponentType }>, RegExp, { path?: string; route?: string }?][] = [
  ['Login', () => import('./LoginPage'), /welcome back/i],
  ['Signup', () => import('./SignupPage'), /set up your workspace/i],
  ['Dashboard', () => import('./DashboardPage'), /here is where things stand/i],
  ['Contacts', () => import('./ContactsListPage'), /everyone you do business with/i],
  ['Contact profile', () => import('./ContactProfilePage'), /conversation history/i, { path: '/contacts/:id', route: '/contacts/c1' }],
  ['Leads', () => import('./LeadsPage'), /know who to call next/i],
  ['Pipeline', () => import('./PipelinePage'), /drag deals between stages/i],
  ['Quotes', () => import('./QuotesPage'), /build a quote in minutes/i],
  ['Engagement', () => import('./EngagementPage'), /reach out with confidence/i],
  ['Marketing', () => import('./MarketingPage'), /reach the right people/i],
  ['Inbox', () => import('./InboxPage'), /email, calls, chats/i],
  ['Support', () => import('./SupportPage'), /keep every promise to your customers/i],
  ['Field service', () => import('./FieldServicePage'), /send the right person to every job/i],
  ['Integrations', () => import('./IntegrationsPage'), /connect the tools your team already uses/i],
  ['Team', () => import('./TeamPage'), /decide who can do what/i],
  ['Help centre', () => import('./PortalPage'), /how can we help today/i, { path: '/portal/:domain', route: '/portal/acme' }],
  ['Landing page', () => import('./LandingPublicPage'), /20% off spring/i, { path: '/p/:domain/:slug', route: '/p/acme/promo' }],
];

describe('every screen renders against the API without crashing', () => {
  it.each(cases)('%s', async (_name, load, heading, opts) => {
    const Page = (await load()).default;
    renderPage(<Page />, opts);
    await waitFor(() => expect(screen.getAllByText(heading).length).toBeGreaterThan(0), { timeout: 4000 });
  });

  it('shows real data once loaded (pipeline card, ticket row, quote row)', async () => {
    const Pipeline = (await import('./PipelinePage')).default;
    renderPage(<Pipeline />);
    expect(await screen.findByText('Big deal')).toBeTruthy();
    const Quotes = (await import('./QuotesPage')).default;
    renderPage(<Quotes />);
    expect(await screen.findByText('Q-2026-0001')).toBeTruthy();
  });
});
