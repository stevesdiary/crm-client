import { Alert, Avatar, Box, Button, Card, Chip, Divider, Drawer, FormControlLabel, IconButton, MenuItem, Stack, Switch, Tab, Tabs, TextField, Typography } from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { BookOutlined, ClockCircleOutlined, CloseOutlined, CustomerServiceOutlined } from '@ant-design/icons';
import { Column, DataTable, EmptyState, FormDialog, PageHeader, StatusChip, useToast } from '../components/ui';
import { usePermissions } from '../hooks/usePermissions';
import { crm } from '../services/crm';
import { dateTime, errorMessage, fullName, timeAgo } from '../lib/format';

const PRIORITIES = ['low', 'medium', 'high', 'urgent'].map((v) => ({ value: v, label: v[0].toUpperCase() + v.slice(1) }));
const STATUSES = ['open', 'pending', 'resolved', 'closed'].map((v) => ({ value: v, label: v[0].toUpperCase() + v.slice(1) }));

function SlaChip({ sla }: { sla?: { state: string } }) {
  if (!sla || sla.state === 'none') return null;
  const label = { ok: 'On track', at_risk: 'At risk', breached: 'Past SLA', met: 'SLA met' }[sla.state] ?? sla.state;
  const color = { ok: 'success', at_risk: 'warning', breached: 'error', met: 'success' }[sla.state] as any;
  return <Chip size="small" icon={<ClockCircleOutlined />} label={label} color={color} variant={sla.state === 'met' ? 'outlined' : 'filled'} />;
}

function TicketDrawer({ id, onClose }: { id: string | null; onClose: () => void }) {
  const { can } = usePermissions(); const toast = useToast(); const qc = useQueryClient();
  const [reply, setReply] = useState(''); const [internal, setInternal] = useState(false);
  const q = useQuery({ queryKey: ['ticket', id], queryFn: () => crm.ticket(id!), enabled: !!id });
  const users = useQuery({ queryKey: ['users'], queryFn: crm.users, enabled: !!id && can('users:read') });
  const t = q.data;
  const refresh = () => { qc.invalidateQueries({ queryKey: ['ticket', id] }); qc.invalidateQueries({ queryKey: ['tickets'] }); qc.invalidateQueries({ queryKey: ['sla-summary'] }); };
  const update = useMutation({ mutationFn: (b: object) => crm.updateTicket(id!, b), onSuccess: () => { refresh(); toast('Ticket updated'); }, onError: (e) => toast(errorMessage(e), 'error') });
  const comment = useMutation({ mutationFn: () => crm.commentTicket(id!, { body: reply, isInternal: internal }), onSuccess: () => { setReply(''); refresh(); toast(internal ? 'Internal note added' : 'Reply sent'); }, onError: (e) => toast(errorMessage(e), 'error') });
  return (
    <Drawer anchor="right" open={!!id} onClose={onClose} PaperProps={{ sx: { width: { xs: '100%', sm: 520 }, p: 3 } }}>
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ mb: 1 }}>
        <Box><Typography variant="h6">{t?.subject}</Typography><Typography variant="body2" color="text.secondary">Opened {timeAgo(t?.createdAt)} · {t?.channel}</Typography></Box>
        <IconButton onClick={onClose} aria-label="Close"><CloseOutlined /></IconButton>
      </Stack>
      {t && (
        <>
          <Stack direction="row" spacing={1} sx={{ mb: 2 }}><SlaChip sla={t.sla} /><StatusChip value={t.priority} /></Stack>
          {t.description && <Typography sx={{ mb: 2, whiteSpace: 'pre-wrap' }}>{t.description}</Typography>}
          {can('tickets:write') && (
            <Stack direction="row" spacing={1.5} sx={{ mb: 2 }}>
              <TextField select label="Status" value={t.status} onChange={(e) => update.mutate({ status: e.target.value })} fullWidth>{STATUSES.map((o) => <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>)}</TextField>
              <TextField select label="Priority" value={t.priority} onChange={(e) => update.mutate({ priority: e.target.value })} fullWidth>{PRIORITIES.map((o) => <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>)}</TextField>
            </Stack>
          )}
          {can('tickets:write') && !!users.data?.length && <TextField select label="Assigned to" value={t.assignedTo ?? ''} onChange={(e) => update.mutate({ assignedTo: e.target.value })} fullWidth sx={{ mb: 2 }}>{users.data.map((u) => <MenuItem key={u.id} value={u.id}>{u.name}</MenuItem>)}</TextField>}
          <Divider sx={{ my: 1 }} />
          <Typography variant="subtitle1" sx={{ my: 1 }}>Conversation</Typography>
          <Stack spacing={1.25} sx={{ flex: 1, overflowY: 'auto', mb: 2 }}>
            {!t.comments?.length && <Typography color="text.secondary">No replies yet. The first public reply stops the first-response clock.</Typography>}
            {t.comments?.map((c: any) => (
              <Stack key={c.id} direction="row" spacing={1.25}>
                <Avatar sx={{ width: 30, height: 30, fontSize: 13, bgcolor: c.authorType === 'customer' ? 'secondary.main' : 'primary.main' }}>{c.authorType === 'customer' ? 'C' : 'A'}</Avatar>
                <Box sx={{ flex: 1, bgcolor: c.isInternal ? '#fffbeb' : '#f5f7f9', border: c.isInternal ? '1px dashed #f59e0b' : 0, borderRadius: 2, p: 1.25 }}>
                  <Typography variant="caption" color="text.secondary">{c.authorType === 'customer' ? 'Customer' : 'Team'}{c.isInternal ? ' · internal note' : ''} · {dateTime(c.createdAt)}</Typography>
                  <Typography sx={{ whiteSpace: 'pre-wrap' }}>{c.body}</Typography>
                </Box>
              </Stack>
            ))}
          </Stack>
          {can('tickets:write') && (
            <Box>
              <TextField multiline minRows={3} fullWidth placeholder={internal ? 'Write a note only your team can see' : 'Write a reply'} value={reply} onChange={(e) => setReply(e.target.value)} />
              <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mt: 1 }}>
                <FormControlLabel control={<Switch checked={internal} onChange={(e) => setInternal(e.target.checked)} />} label="Internal note" />
                <Button variant="contained" disabled={!reply.trim() || comment.isPending} onClick={() => comment.mutate()}>{internal ? 'Add note' : 'Send reply'}</Button>
              </Stack>
            </Box>
          )}
        </>
      )}
    </Drawer>
  );
}

function Tickets() {
  const { can } = usePermissions(); const toast = useToast(); const qc = useQueryClient();
  const [status, setStatus] = useState(''); const [priority, setPriority] = useState(''); const [search, setSearch] = useState(''); const [breached, setBreached] = useState(false);
  const [open, setOpen] = useState(false); const [sel, setSel] = useState<string | null>(null);
  const params = { status: status || undefined, priority: priority || undefined, search: search || undefined, breached: breached || undefined };
  const list = useQuery({ queryKey: ['tickets', params], queryFn: () => crm.tickets(params) });
  const contacts = useQuery({ queryKey: ['contacts'], queryFn: crm.contacts, enabled: open });
  const create = useMutation({ mutationFn: crm.createTicket, onSuccess: () => { qc.invalidateQueries({ queryKey: ['tickets'] }); qc.invalidateQueries({ queryKey: ['sla-summary'] }); toast('Ticket created'); } });
  const columns: Column<any>[] = [
    { key: 'subject', label: 'Ticket', primary: true, render: (t) => <b>{t.subject}</b> }, { key: 'status', label: 'Status', render: (t) => <StatusChip value={t.status} /> },
    { key: 'priority', label: 'Priority', render: (t) => <StatusChip value={t.priority} /> },
    { key: 'sla', label: 'Service level', render: (t) => (['resolved', 'closed'].includes(t.status) ? <SlaChip sla={{ state: t.sla.resolution === 'met' ? 'met' : 'breached' }} /> : <SlaChip sla={t.sla} />) },
    { key: 'createdAt', label: 'Opened', render: (t) => timeAgo(t.createdAt) },
  ];
  return (
    <>
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} sx={{ mb: 2 }} alignItems={{ md: 'center' }}>
        <TextField placeholder="Search tickets" value={search} onChange={(e) => setSearch(e.target.value)} sx={{ minWidth: 220 }} />
        <TextField select label="Status" value={status} onChange={(e) => setStatus(e.target.value)} sx={{ minWidth: 140 }}><MenuItem value="">Any</MenuItem>{STATUSES.map((o) => <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>)}</TextField>
        <TextField select label="Priority" value={priority} onChange={(e) => setPriority(e.target.value)} sx={{ minWidth: 140 }}><MenuItem value="">Any</MenuItem>{PRIORITIES.map((o) => <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>)}</TextField>
        <FormControlLabel control={<Switch checked={breached} onChange={(e) => setBreached(e.target.checked)} />} label="Past SLA only" />
        <Box sx={{ flex: 1 }} />
        {can('tickets:write') && <Button variant="contained" onClick={() => setOpen(true)}>New ticket</Button>}
      </Stack>
      <DataTable columns={columns} rows={list.data} loading={list.isLoading} onRowClick={(t) => setSel(t.id)}
        empty={<EmptyState icon={<CustomerServiceOutlined />} title="No tickets match" body="Great news if the queue is clear. Customers can also raise requests themselves from your help centre." />} />
      <TicketDrawer id={sel} onClose={() => setSel(null)} />
      <FormDialog open={open} onClose={() => setOpen(false)} title="New ticket" submitLabel="Create ticket" onSubmit={(v) => create.mutateAsync(v)} initial={{ priority: 'medium' }}
        subtitle="Response and resolution deadlines are set automatically from the priority."
        fields={[{ name: 'subject', label: 'Subject', required: true }, { name: 'description', label: 'What happened?', type: 'textarea' }, { name: 'priority', label: 'Priority', type: 'select', half: true, options: PRIORITIES }, { name: 'category', label: 'Category', half: true }, { name: 'contactId', label: 'Customer', type: 'select', options: (contacts.data ?? []).map((c: any) => ({ value: c.id, label: fullName(c) })) }]} />
    </>
  );
}

function KnowledgeBase() {
  const { can } = usePermissions(); const toast = useToast(); const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const list = useQuery({ queryKey: ['kb'], queryFn: crm.articles });
  const workspace = localStorage.getItem('workspace') ?? '';
  const create = useMutation({ mutationFn: crm.createArticle, onSuccess: () => { qc.invalidateQueries({ queryKey: ['kb'] }); toast('Article saved'); } });
  const toggle = useMutation({ mutationFn: (a: any) => crm.updateArticle(a.id, { published: !a.published }), onSuccess: () => qc.invalidateQueries({ queryKey: ['kb'] }) });
  const del = useMutation({ mutationFn: crm.deleteArticle, onSuccess: () => { qc.invalidateQueries({ queryKey: ['kb'] }); toast('Article deleted'); } });
  return (
    <>
      <Alert severity="info" sx={{ mb: 2 }} action={workspace ? <Button color="inherit" size="small" href={`/portal/${workspace}`} target="_blank" rel="noopener">Open help centre</Button> : undefined}>Published articles appear in your public help centre, where customers can also submit and track requests.</Alert>
      <Stack direction="row" justifyContent="flex-end" sx={{ mb: 2 }}>{can('kb:write') && <Button variant="contained" onClick={() => setOpen(true)}>New article</Button>}</Stack>
      <DataTable rows={list.data} loading={list.isLoading} columns={[
        { key: 'title', label: 'Article', primary: true, render: (a) => <b>{a.title}</b> }, { key: 'category', label: 'Category', render: (a) => a.category ?? '-' },
        { key: 'views', label: 'Views' }, { key: 'helpful', label: 'Found helpful' }, { key: 'published', label: 'Status', render: (a) => <StatusChip value={a.published ? 'published' : 'draft'} /> },
        { key: 'a', label: '', align: 'right', render: (a) => can('kb:write') && <Stack direction="row" spacing={1} justifyContent="flex-end"><Button size="small" onClick={() => toggle.mutate(a)}>{a.published ? 'Unpublish' : 'Publish'}</Button><Button size="small" color="error" onClick={() => del.mutate(a.id)}>Delete</Button></Stack> },
      ]} empty={<EmptyState icon={<BookOutlined />} title="Help customers help themselves" body="Write answers to the questions you hear most. Good articles mean fewer tickets." />} />
      <FormDialog open={open} onClose={() => setOpen(false)} title="New article" submitLabel="Save article" onSubmit={(v) => create.mutateAsync(v)}
        fields={[{ name: 'title', label: 'Title', required: true }, { name: 'category', label: 'Category' }, { name: 'body', label: 'Article', type: 'textarea', required: true }, { name: 'published', label: 'Publish to the help centre', type: 'checkbox' }]} />
    </>
  );
}

function ServiceLevels() {
  const { can } = usePermissions(); const toast = useToast(); const qc = useQueryClient();
  const [edit, setEdit] = useState<any>(null);
  const list = useQuery({ queryKey: ['sla-policies'], queryFn: crm.slaPolicies });
  const save = useMutation({ mutationFn: crm.saveSlaPolicy, onSuccess: () => { qc.invalidateQueries({ queryKey: ['sla-policies'] }); toast('Service level updated. It applies to new tickets.'); } });
  const mins = (m: number) => (m >= 1440 && m % 1440 === 0 ? `${m / 1440} day${m === 1440 ? '' : 's'}` : m >= 60 && m % 60 === 0 ? `${m / 60} hour${m === 60 ? '' : 's'}` : `${m} min`);
  return (
    <>
      <Typography color="text.secondary" sx={{ mb: 2 }}>These promises are applied to every new ticket based on its priority. Agents see a clear countdown and tickets turn amber, then red, as deadlines approach.</Typography>
      <DataTable rows={list.data} rowKey={(p) => p.priority} loading={list.isLoading} columns={[
        { key: 'priority', label: 'Priority', primary: true, render: (p) => <StatusChip value={p.priority} /> }, { key: 'first', label: 'First reply within', render: (p) => mins(p.firstResponseMins) }, { key: 'res', label: 'Resolved within', render: (p) => mins(p.resolutionMins) },
        { key: 'a', label: '', align: 'right', render: (p) => can('roles:write') && <Button size="small" onClick={() => setEdit(p)}>Edit</Button> },
      ]} />
      <FormDialog open={!!edit} onClose={() => setEdit(null)} title={`Service level: ${edit?.priority}`} initial={edit ?? {}} onSubmit={(v) => save.mutateAsync({ priority: edit.priority, ...v })}
        fields={[{ name: 'firstResponseMins', label: 'First reply within (minutes)', type: 'number', required: true, min: 1 }, { name: 'resolutionMins', label: 'Resolved within (minutes)', type: 'number', required: true, min: 1 }]} />
    </>
  );
}

export default function SupportPage() {
  const { can } = usePermissions();
  const [tab, setTab] = useState(0);
  const sla = useQuery({ queryKey: ['sla-summary'], queryFn: crm.slaSummary });
  return (
    <>
      <PageHeader title="Support" subtitle="Keep every promise to your customers: tickets with live service-level countdowns, a knowledge base, and a self-service help centre." />
      {sla.data && (
        <Card sx={{ p: 2, mb: 2.5, display: 'flex', gap: 3, flexWrap: 'wrap', alignItems: 'center' }}>
          <Box><Typography variant="caption" color="text.secondary">Open tickets</Typography><Typography variant="h6">{sla.data.openTickets}</Typography></Box>
          <Box><Typography variant="caption" color="text.secondary">On track</Typography><Typography variant="h6" color="success.main">{sla.data.ok}</Typography></Box>
          <Box><Typography variant="caption" color="text.secondary">At risk</Typography><Typography variant="h6" color="warning.main">{sla.data.at_risk}</Typography></Box>
          <Box><Typography variant="caption" color="text.secondary">Past SLA</Typography><Typography variant="h6" color="error.main">{sla.data.breached}</Typography></Box>
          <Box><Typography variant="caption" color="text.secondary">Avg first reply</Typography><Typography variant="h6">{sla.data.avgFirstResponseMins != null ? `${sla.data.avgFirstResponseMins} min` : '-'}</Typography></Box>
        </Card>
      )}
      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2, borderBottom: 1, borderColor: 'divider' }}><Tab label="Tickets" />{can('kb:read') && <Tab label="Knowledge base" />}<Tab label="Service levels" /></Tabs>
      {tab === 0 && <Tickets />}{tab === 1 && can('kb:read') && <KnowledgeBase />}{(tab === 2 || (tab === 1 && !can('kb:read'))) && <ServiceLevels />}
    </>
  );
}
