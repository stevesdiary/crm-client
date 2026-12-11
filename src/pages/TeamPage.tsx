import { Alert, Box, Button, Card, Checkbox, Chip, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Stack, Tab, Table, TableBody, TableCell, TableHead, TableRow, Tabs, TextField, Typography } from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Column, DataTable, PageHeader, StatusChip, useToast } from '../components/ui';
import SocialSignIn from '../components/SocialSignIn';
import { usePermissions } from '../hooks/usePermissions';
import { authApi, crm } from '../services/crm';
import { errorMessage } from '../lib/format';

const pretty = (s: string) => s.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());

function People() {
  const { can } = usePermissions(); const toast = useToast(); const qc = useQueryClient();
  const users = useQuery({ queryKey: ['users'], queryFn: crm.users });
  const roles = useQuery({ queryKey: ['roles'], queryFn: crm.roles });
  const refresh = () => qc.invalidateQueries({ queryKey: ['users'] });
  const assign = useMutation({ mutationFn: ({ id, role }: any) => crm.assignRole(id, role), onSuccess: () => { refresh(); toast('Role updated'); }, onError: (e) => toast(errorMessage(e), 'error') });
  const status = useMutation({ mutationFn: ({ id, status }: any) => crm.setUserStatus(id, status), onSuccess: () => { refresh(); toast('Access updated'); }, onError: (e) => toast(errorMessage(e), 'error') });
  const columns: Column<any>[] = [
    { key: 'name', label: 'Name', primary: true, render: (u) => <b>{u.name}</b> }, { key: 'email', label: 'Email' },
    { key: 'role', label: 'Role', render: (u) => can('users:write') ? <TextField select size="small" value={u.role} onChange={(e) => assign.mutate({ id: u.id, role: e.target.value })} sx={{ minWidth: 150 }}>{(roles.data ?? []).map((r) => <MenuItem key={r.name} value={r.name}>{pretty(r.name)}</MenuItem>)}{!(roles.data ?? []).some((r) => r.name === u.role) && <MenuItem value={u.role}>{u.role}</MenuItem>}</TextField> : <Chip size="small" label={pretty(u.role)} /> },
    { key: 'status', label: 'Access', render: (u) => <StatusChip value={u.status} /> },
    { key: 'a', label: '', align: 'right', render: (u) => can('users:write') && <Button size="small" color={u.status === 'active' ? 'error' : 'primary'} onClick={() => status.mutate({ id: u.id, status: u.status === 'active' ? 'disabled' : 'active' })}>{u.status === 'active' ? 'Turn off access' : 'Turn on access'}</Button> },
  ];
  return <DataTable columns={columns} rows={users.data} loading={users.isLoading} />;
}

function RoleDialog({ role, perms, onClose }: { role: any | null; perms: string[]; onClose: () => void }) {
  const toast = useToast(); const qc = useQueryClient();
  const isNew = role?.__new;
  const [name, setName] = useState(''); const [description, setDescription] = useState(''); const [sel, setSel] = useState<Set<string>>(new Set()); const [error, setError] = useState('');
  useEffect(() => { if (role) { setName(isNew ? '' : role.name); setDescription(role.description ?? ''); setSel(new Set((role.permissions as string[]).includes('*') ? perms : role.permissions)); setError(''); } }, [role]); // eslint-disable-line
  const save = useMutation({ mutationFn: () => crm.saveRole(name, { description: description || undefined, permissions: [...sel] }), onSuccess: () => { qc.invalidateQueries({ queryKey: ['roles'] }); qc.invalidateQueries({ queryKey: ['roles-me'] }); toast('Role saved'); onClose(); }, onError: (e) => setError(errorMessage(e)) });
  const resources = [...new Set(perms.map((p) => p.split(':')[0]))];
  const toggle = (p: string) => setSel((s) => { const n = new Set(s); n.has(p) ? n.delete(p) : n.add(p); return n; });
  return (
    <Dialog open={!!role} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>{isNew ? 'New role' : `Customize ${pretty(role?.name ?? '')}`}</DialogTitle>
      <DialogContent>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <Stack spacing={2} sx={{ mb: 2, pt: 0.5 }}>
          {isNew && <TextField label="Role name" value={name} onChange={(e) => setName(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ''))} helperText="Lowercase letters, numbers, - or _" />}
          <TextField label="Description" value={description} onChange={(e) => setDescription(e.target.value)} />
        </Stack>
        <Table size="small">
          <TableHead><TableRow><TableCell>Area</TableCell><TableCell align="center">View</TableCell><TableCell align="center">Create & edit</TableCell></TableRow></TableHead>
          <TableBody>{resources.map((r) => <TableRow key={r}><TableCell>{pretty(r)}</TableCell>{['read', 'write'].map((a) => <TableCell key={a} align="center"><Checkbox size="small" checked={sel.has(`${r}:${a}`)} onChange={() => toggle(`${r}:${a}`)} inputProps={{ 'aria-label': `${r} ${a}` }} /></TableCell>)}</TableRow>)}</TableBody>
        </Table>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}><Button color="inherit" onClick={onClose}>Cancel</Button><Button variant="contained" disabled={!name || save.isPending} onClick={() => save.mutate()}>Save role</Button></DialogActions>
    </Dialog>
  );
}

function Roles() {
  const { can } = usePermissions(); const toast = useToast(); const qc = useQueryClient();
  const [edit, setEdit] = useState<any>(null);
  const roles = useQuery({ queryKey: ['roles'], queryFn: crm.roles });
  const catalog = useQuery({ queryKey: ['perm-catalog'], queryFn: crm.permissionCatalog });
  const del = useMutation({ mutationFn: crm.deleteRole, onSuccess: () => { qc.invalidateQueries({ queryKey: ['roles'] }); toast('Role removed'); }, onError: (e) => toast(errorMessage(e), 'error') });
  return (
    <>
      <Typography color="text.secondary" sx={{ mb: 2 }}>Roles decide what each person can see and change. Start from a built-in role, or create your own for a specific job.</Typography>
      {can('roles:write') && <Stack direction="row" justifyContent="flex-end" sx={{ mb: 2 }}><Button variant="contained" onClick={() => setEdit({ __new: true, permissions: [] })}>New role</Button></Stack>}
      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' } }}>
        {roles.data?.map((r) => (
          <Card key={r.name} sx={{ p: 2.25 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
              <Box><Typography variant="subtitle1">{pretty(r.name)}</Typography><Typography variant="body2" color="text.secondary">{r.description}</Typography></Box>
              <Stack direction="row" spacing={0.5}>{r.builtIn && <Chip size="small" label="Built in" variant="outlined" />}{r.customized && r.builtIn && <Chip size="small" label="Customized" color="info" />}</Stack>
            </Stack>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', my: 1 }}>{r.permissions.includes('*') ? 'Full access to everything' : `${r.permissions.length} permissions`}</Typography>
            {can('roles:write') && r.name !== 'admin' && <Stack direction="row" spacing={1}><Button size="small" variant="outlined" onClick={() => setEdit(r)}>Customize</Button>{(r.customized) && <Button size="small" color="error" onClick={() => del.mutate(r.name)}>{r.builtIn ? 'Reset to default' : 'Delete'}</Button>}</Stack>}
          </Card>
        ))}
      </Box>
      <RoleDialog role={edit} perms={catalog.data?.permissions ?? []} onClose={() => setEdit(null)} />
    </>
  );
}

function Security() {
  const { can } = usePermissions(); const toast = useToast(); const qc = useQueryClient();
  const [domains, setDomains] = useState(''); const [error, setError] = useState('');
  const ids = useQuery({ queryKey: ['identities'], queryFn: authApi.identities });
  const config = useQuery({ queryKey: ['oauth-config'], queryFn: authApi.oauthConfig });
  const roles = useQuery({ queryKey: ['roles'], queryFn: crm.roles, enabled: can('roles:read') });
  const [defaultRole, setDefaultRole] = useState('user');
  const unlink = useMutation({ mutationFn: authApi.unlink, onSuccess: () => { qc.invalidateQueries({ queryKey: ['identities'] }); toast('Sign-in method removed'); } });
  const saveSso = useMutation({ mutationFn: () => authApi.saveSso(domains.split(',').map((d) => d.trim()).filter(Boolean), defaultRole), onSuccess: () => toast('Single sign-on settings saved'), onError: (e) => setError(errorMessage(e)) });
  const isAdmin = (() => { try { return JSON.parse(localStorage.getItem('user') ?? '{}').role === 'admin'; } catch { return false; } })();
  const providers = config.data ? (['google', 'microsoft'] as const).filter((p) => config.data![p].enabled) : [];
  return (
    <Stack spacing={2.5}>
      <Card sx={{ p: 2.5 }}>
        <Typography variant="h6">Your sign-in methods</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>Link Google or Microsoft to sign in with one click. Your password keeps working too.</Typography>
        <Stack direction="row" spacing={1} sx={{ mb: 2 }} flexWrap="wrap" useFlexGap>{ids.data?.length ? ids.data.map((i) => <Chip key={i.id} label={`${pretty(i.provider)}${i.email ? ` · ${i.email}` : ''}`} onDelete={() => unlink.mutate(i.provider)} />) : <Typography color="text.secondary">Nothing linked yet.</Typography>}</Stack>
        {providers.length ? <SocialSignIn mode="link" workspace="" onSuccess={() => undefined} onLinked={(p) => { qc.invalidateQueries({ queryKey: ['identities'] }); toast(`${pretty(p)} linked`); }} /> : <Alert severity="info">Single sign-on is not set up for this installation yet.</Alert>}
      </Card>
      {isAdmin && providers.length > 0 && (
        <Card sx={{ p: 2.5 }}>
          <Typography variant="h6">Let your team sign in with Google or Microsoft</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>People you've already added can sign in right away when their provider confirms their email. To let new colleagues create their own account on first sign-in, list your company's email domains below. Anyone else still needs an invite.</Typography>
          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
            <TextField label="Allowed email domains" placeholder="acme.com, acme.co.uk" value={domains} onChange={(e) => setDomains(e.target.value)} fullWidth helperText="Leave empty to turn off automatic account creation" />
            <TextField select label="New people start as" value={defaultRole} onChange={(e) => setDefaultRole(e.target.value)} sx={{ minWidth: 190 }}>{(roles.data ?? []).filter((r) => r.name !== 'admin').map((r) => <MenuItem key={r.name} value={r.name}>{pretty(r.name)}</MenuItem>)}</TextField>
            <Button variant="contained" onClick={() => { setError(''); saveSso.mutate(); }} disabled={saveSso.isPending}>Save</Button>
          </Stack>
        </Card>
      )}
    </Stack>
  );
}

export default function TeamPage() {
  const { can } = usePermissions();
  const [tab, setTab] = useState(0);
  return (
    <>
      <PageHeader title="Team & access" subtitle="Decide who can do what, and keep sign-in simple and secure." />
      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2, borderBottom: 1, borderColor: 'divider' }}>{can('users:read') && <Tab label="People" />}{can('roles:read') && <Tab label="Roles" />}<Tab label="Sign-in & security" /></Tabs>
      {(() => { const tabs = [can('users:read') && 'people', can('roles:read') && 'roles', 'security'].filter(Boolean); const t = tabs[tab]; return t === 'people' ? <People /> : t === 'roles' ? <Roles /> : <Security />; })()}
    </>
  );
}
