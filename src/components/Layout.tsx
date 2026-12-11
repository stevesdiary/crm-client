import React, { useMemo, useState } from 'react';
import { Link as RouterLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  AppBar, Avatar, Box, Chip, Divider, Drawer, IconButton, List, ListItemButton, ListItemIcon, ListItemText, ListSubheader,
  Menu, MenuItem, Stack, Toolbar, Typography, useMediaQuery, useTheme,
} from '@mui/material';
import {
  ApiOutlined, ContactsOutlined, CustomerServiceOutlined, DashboardOutlined, FileDoneOutlined, FunnelPlotOutlined, LogoutOutlined,
  MailOutlined, MenuOutlined, MessageOutlined, NotificationOutlined, SafetyCertificateOutlined, TeamOutlined, ToolOutlined, UserSwitchOutlined,
} from '@ant-design/icons';
import { usePermissions } from '../hooks/usePermissions';
import { initials } from '../lib/format';
import OfflineIndicator from './OfflineIndicator';

const DRAWER = 252;

interface NavItem { name: string; href: string; icon: React.ReactNode; perm?: string }
const SECTIONS: { title: string; items: NavItem[] }[] = [
  { title: 'Overview', items: [{ name: 'Dashboard', href: '/dashboard', icon: <DashboardOutlined /> }] },
  {
    title: 'Sales',
    items: [
      { name: 'Contacts', href: '/contacts', icon: <ContactsOutlined />, perm: 'contacts:read' },
      { name: 'Leads', href: '/leads', icon: <TeamOutlined />, perm: 'leads:read' },
      { name: 'Pipeline', href: '/pipeline', icon: <FunnelPlotOutlined />, perm: 'pipeline:read' },
      { name: 'Quotes & orders', href: '/quotes', icon: <FileDoneOutlined />, perm: 'quotes:read' },
      { name: 'Engagement', href: '/engagement', icon: <MailOutlined />, perm: 'engagement:read' },
    ],
  },
  { title: 'Marketing', items: [{ name: 'Campaigns', href: '/marketing', icon: <NotificationOutlined />, perm: 'campaigns:read' }] },
  {
    title: 'Service',
    items: [
      { name: 'Inbox', href: '/inbox', icon: <MessageOutlined />, perm: 'interactions:read' },
      { name: 'Support', href: '/support', icon: <CustomerServiceOutlined />, perm: 'tickets:read' },
      { name: 'Field service', href: '/field-service', icon: <ToolOutlined />, perm: 'field_service:read' },
    ],
  },
  {
    title: 'Workspace',
    items: [
      { name: 'Integrations', href: '/integrations', icon: <ApiOutlined />, perm: 'integrations:read' },
      { name: 'Team & access', href: '/team', icon: <UserSwitchOutlined />, perm: 'roles:read' },
    ],
  },
];

const Layout: React.FC = () => {
  const theme = useTheme();
  const desktop = useMediaQuery(theme.breakpoints.up('md'));
  const [open, setOpen] = useState(false);
  const [menuEl, setMenuEl] = useState<HTMLElement | null>(null);
  const location = useLocation();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { can, role } = usePermissions();

  const user = useMemo(() => { try { return JSON.parse(localStorage.getItem('user') ?? 'null'); } catch { return null; } }, []);
  const displayName: string = user?.name ?? user?.fullName ?? user?.email ?? 'Account';
  const active = (href: string) => location.pathname === href || location.pathname.startsWith(href + '/');

  const signOut = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    qc.clear();
    navigate('/login', { replace: true });
  };

  const nav = (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Stack direction="row" alignItems="center" spacing={1.25} sx={{ px: 2.5, height: 64 }}>
        <Box sx={{ width: 34, height: 34, borderRadius: 2.5, bgcolor: 'primary.main', color: '#fff', display: 'grid', placeItems: 'center', fontWeight: 800 }}>C</Box>
        <Typography variant="h6">CRM Platform</Typography>
      </Stack>
      <Box sx={{ flex: 1, overflowY: 'auto', pb: 2 }}>
        {SECTIONS.map((s) => {
          const items = s.items.filter((i) => !i.perm || can(i.perm));
          if (!items.length) return null;
          return (
            <List key={s.title} dense subheader={<ListSubheader disableSticky sx={{ bgcolor: 'transparent', lineHeight: '30px', fontSize: 11, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase' }}>{s.title}</ListSubheader>} sx={{ px: 1.25, py: 0.5 }}>
              {items.map((i) => (
                <ListItemButton key={i.href} component={RouterLink} to={i.href} selected={active(i.href)} onClick={() => setOpen(false)}
                  sx={{ borderRadius: 2.5, mb: 0.25, '&.Mui-selected': { bgcolor: 'primary.main', color: '#fff', '&:hover': { bgcolor: 'primary.dark' }, '& .MuiListItemIcon-root': { color: '#fff' } } }}>
                  <ListItemIcon sx={{ minWidth: 36, fontSize: 18, color: 'text.secondary' }}>{i.icon}</ListItemIcon>
                  <ListItemText primary={i.name} primaryTypographyProps={{ fontWeight: 600, fontSize: 14 }} />
                </ListItemButton>
              ))}
            </List>
          );
        })}
      </Box>
      <Divider />
      <Typography variant="caption" color="text.secondary" sx={{ p: 2 }}>Your data stays inside your workspace.</Typography>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100%' }}>
      <AppBar position="fixed" color="inherit" sx={{ ml: { md: `${DRAWER}px` }, width: { md: `calc(100% - ${DRAWER}px)` }, borderBottom: 1, borderColor: 'divider', boxShadow: 'none' }}>
        <Toolbar>
          {!desktop && <IconButton edge="start" onClick={() => setOpen(true)} aria-label="Open menu" sx={{ mr: 1 }}><MenuOutlined /></IconButton>}
          <Box sx={{ flex: 1 }} />
          <Stack direction="row" spacing={1.5} alignItems="center">
            {role && <Chip size="small" label={role} variant="outlined" sx={{ textTransform: 'capitalize', display: { xs: 'none', sm: 'inline-flex' } }} />}
            <IconButton onClick={(e) => setMenuEl(e.currentTarget)} aria-label="Account menu" size="small">
              <Avatar sx={{ width: 34, height: 34, bgcolor: 'primary.main', fontSize: 14 }}>{initials(displayName)}</Avatar>
            </IconButton>
          </Stack>
          <Menu anchorEl={menuEl} open={!!menuEl} onClose={() => setMenuEl(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }} transformOrigin={{ vertical: 'top', horizontal: 'right' }}>
            <Box sx={{ px: 2, py: 1, minWidth: 220 }}>
              <Typography variant="subtitle1">{displayName}</Typography>
              {user?.email && <Typography variant="body2" color="text.secondary">{user.email}</Typography>}
            </Box>
            <Divider />
            <MenuItem onClick={() => { setMenuEl(null); navigate('/team'); }}><ListItemIcon><SafetyCertificateOutlined /></ListItemIcon>Security & sign-in</MenuItem>
            <MenuItem onClick={signOut}><ListItemIcon><LogoutOutlined /></ListItemIcon>Sign out</MenuItem>
          </Menu>
        </Toolbar>
      </AppBar>

      <Box component="nav" sx={{ width: { md: DRAWER }, flexShrink: { md: 0 } }}>
        <Drawer variant={desktop ? 'permanent' : 'temporary'} open={desktop || open} onClose={() => setOpen(false)} ModalProps={{ keepMounted: true }}
          PaperProps={{ sx: { width: DRAWER, borderRight: 1, borderColor: 'divider', bgcolor: '#fff' } }}>
          {nav}
        </Drawer>
      </Box>

      <Box component="main" sx={{ flex: 1, minWidth: 0, p: { xs: 2, sm: 3 }, pt: { xs: 10, sm: 11 }, maxWidth: 1400, mx: 'auto' }}>
        <OfflineIndicator />
        <Outlet />
      </Box>
    </Box>
  );
};

export default Layout;
