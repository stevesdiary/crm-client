import { createBrowserRouter, Navigate } from 'react-router-dom';
import App from '../App';
import PublicLayout from '../components/PublicLayout';
import ProtectedRoute from '../components/ProtectedRoute';
import Layout from '../components/Layout';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <App />,
    children: [
      {
        element: <PublicLayout />,
        children: [
          { index: true, lazy: () => import('../pages/LandingPage').then((m) => ({ Component: m.default })) },
          { path: 'login', lazy: () => import('../pages/LoginPage').then((m) => ({ Component: m.default })) },
          { path: 'signup', lazy: () => import('../pages/SignupPage').then((m) => ({ Component: m.default })) },
          // Public, no sign-in: customer help centre and marketing landing pages
          { path: 'portal/:domain', lazy: () => import('../pages/PortalPage').then((m) => ({ Component: m.default })) },
          { path: 'p/:domain/:slug', lazy: () => import('../pages/LandingPublicPage').then((m) => ({ Component: m.default })) },
        ],
      },
      {
        element: <ProtectedRoute />,
        children: [
          {
            element: <Layout />,
            children: [
              { path: 'dashboard', lazy: () => import('../pages/DashboardPage').then((m) => ({ Component: m.default })) },
              { path: 'contacts', lazy: () => import('../pages/ContactsListPage').then((m) => ({ Component: m.default })) },
              { path: 'contacts/:id', lazy: () => import('../pages/ContactProfilePage').then((m) => ({ Component: m.default })) },
              { path: 'leads', lazy: () => import('../pages/LeadsPage').then((m) => ({ Component: m.default })) },
              { path: 'pipeline', lazy: () => import('../pages/PipelinePage').then((m) => ({ Component: m.default })) },
              { path: 'quotes', lazy: () => import('../pages/QuotesPage').then((m) => ({ Component: m.default })) },
              { path: 'engagement', lazy: () => import('../pages/EngagementPage').then((m) => ({ Component: m.default })) },
              { path: 'marketing', lazy: () => import('../pages/MarketingPage').then((m) => ({ Component: m.default })) },
              { path: 'inbox', lazy: () => import('../pages/InboxPage').then((m) => ({ Component: m.default })) },
              { path: 'support', lazy: () => import('../pages/SupportPage').then((m) => ({ Component: m.default })) },
              { path: 'field-service', lazy: () => import('../pages/FieldServicePage').then((m) => ({ Component: m.default })) },
              { path: 'integrations', lazy: () => import('../pages/IntegrationsPage').then((m) => ({ Component: m.default })) },
              { path: 'team', lazy: () => import('../pages/TeamPage').then((m) => ({ Component: m.default })) },
            ],
          },
        ],
      },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
]);
