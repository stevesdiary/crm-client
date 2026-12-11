import { Alert, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, LinearProgress, Stack, Tab, Tabs, Tooltip, Typography } from '@mui/material';
import Grid from '@mui/material/Grid';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { CopyOutlined, FileTextOutlined, NotificationOutlined } from '@ant-design/icons';
import { DataTable, EmptyState, FormDialog, PageHeader, StatCard, StatusChip, useToast } from '../components/ui';
import { usePermissions } from '../hooks/usePermissions';
import { crm } from '../services/crm';
import { dateOnly, errorMessage } from '../lib/format';

function CampaignDetail({ id, onClose }: { id: string | null; onClose: () => void }) {
  const stats = useQuery({ queryKey: ['campaign-stats', id], queryFn: () => crm.campaignStats(id!), enabled: !!id });
  const s = stats.data;
  const rows: [string, number, number][] = s ? [['Sent', s.sent, 100], ['Opened', s.opened, s.openRate], ['Clicked through', s.clicked, s.clickRate], ['Became leads', s.converted, s.conversionRate]] : [];
  return (
    <Dialog open={!!id} onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>How it performed</DialogTitle>
      <DialogContent>
        {s && s.total === 0 ? <Typography color="text.secondary">This campaign has not been sent yet.</Typography> : (
          <Stack spacing={2} sx={{ pt: 0.5 }}>
            {rows.map(([label, n, pct]) => <Box key={label}><Stack direction="row" justifyContent="space-between"><Typography>{label}</Typography><Typography fontWeight={700}>{n}{label !== 'Sent' && ` · ${pct}%`}</Typography></Stack><LinearProgress variant="determinate" value={Math.min(pct, 100)} sx={{ height: 8, borderRadius: 4 }} /></Box>)}
            {!!s?.failed && <Alert severity="warning">{s.failed} message{s.failed === 1 ? '' : 's'} could not be delivered.</Alert>}
          </Stack>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}><Button onClick={onClose}>Close</Button></DialogActions>
    </Dialog>
  );
}

function Campaigns() {
  const { can } = usePermissions(); const toast = useToast(); const qc = useQueryClient();
  const [open, setOpen] = useState(false); const [stats, setStats] = useState<string | null>(null); const [sending, setSending] = useState<any>(null);
  const list = useQuery({ queryKey: ['campaigns'], queryFn: crm.campaigns });
  const lists = useQuery({ queryKey: ['smart-lists', 'contact'], queryFn: () => crm.smartLists('contact'), enabled: open });
  const audience = useQuery({ queryKey: ['audience', sending?.id], queryFn: () => crm.campaignAudience(sending.id), enabled: !!sending });
  const refresh = () => { qc.invalidateQueries({ queryKey: ['campaigns'] }); qc.invalidateQueries({ queryKey: ['marketing-overview'] }); };
  const create = useMutation({ mutationFn: crm.createCampaign, onSuccess: () => { refresh(); toast('Campaign saved as a draft'); } });
  const send = useMutation({ mutationFn: crm.sendCampaign, onSuccess: (r: any) => { refresh(); setSending(null); r.sent ? toast(`Sent to ${r.sent} ${r.sent === 1 ? 'person' : 'people'}${r.dryRun ? ' (test mode, nothing was delivered)' : ''}`) : toast(r.error ?? 'Nothing was delivered', 'warning'); }, onError: (e) => toast(errorMessage(e), 'error') });
  const del = useMutation({ mutationFn: crm.deleteCampaign, onSuccess: () => { refresh(); toast('Campaign deleted'); } });
  return (
    <>
      <Stack direction="row" justifyContent="flex-end" sx={{ mb: 2 }}>{can('campaigns:write') && <Button variant="contained" onClick={() => setOpen(true)}>New campaign</Button>}</Stack>
      <DataTable rows={list.data} loading={list.isLoading} columns={[
        { key: 'name', label: 'Campaign', primary: true, render: (c) => <b>{c.name}</b> }, { key: 'channel', label: 'Channel', render: (c) => <Chip size="small" variant="outlined" label={c.channel} /> },
        { key: 'status', label: 'Status', render: (c) => <StatusChip value={c.status} /> }, { key: 'createdAt', label: 'Created', render: (c) => dateOnly(c.createdAt) },
        { key: 'a', label: '', align: 'right', render: (c) => <Stack direction="row" spacing={1} justifyContent="flex-end">
          {c.status === 'sent' && <Button size="small" onClick={() => setStats(c.id)}>Results</Button>}
          {can('campaigns:write') && ['draft', 'scheduled'].includes(c.status) && <><Button size="small" variant="contained" onClick={() => setSending(c)}>Send</Button><Button size="small" color="error" onClick={() => del.mutate(c.id)}>Delete</Button></>}
        </Stack> },
      ]} empty={<EmptyState icon={<NotificationOutlined />} title="Run your first campaign" body="Write a message, choose who should get it, and see who opens it and who comes back." />} />
      <FormDialog open={open} onClose={() => setOpen(false)} title="New campaign" submitLabel="Save draft" onSubmit={(v) => create.mutateAsync(v)} initial={{ channel: 'email' }}
        subtitle="Write once, personalise with {{firstName}} and {{company}}. Everyone gets an unsubscribe link automatically."
        fields={[
          { name: 'name', label: 'Campaign name', required: true }, { name: 'channel', label: 'Channel', type: 'select', required: true, half: true, options: [{ value: 'email', label: 'Email' }, { value: 'sms', label: 'SMS' }, { value: 'social', label: 'Social post' }] },
          { name: 'smartListId', label: 'Audience', type: 'select', half: true, helper: 'Everyone, or a smart list of contacts', options: (lists.data ?? []).map((l) => ({ value: l.id, label: l.name })) },
          { name: 'subject', label: 'Subject line', helper: 'Required for email' }, { name: 'content', label: 'Message', type: 'textarea', required: true },
        ]} />
      <Dialog open={!!sending} onClose={() => setSending(null)} fullWidth maxWidth="xs">
        <DialogTitle>Send “{sending?.name}”?</DialogTitle>
        <DialogContent>
          {audience.isLoading ? <LinearProgress /> : <Typography>This will go to <b>{audience.data?.count ?? 0}</b> {audience.data?.count === 1 ? 'person' : 'people'}. Anyone who has unsubscribed is left out automatically.</Typography>}
          {sending?.channel === 'sms' && <Alert severity="info" sx={{ mt: 2 }}>An SMS provider has to be connected before text messages can be delivered.</Alert>}
          {sending?.channel === 'social' && <Alert severity="info" sx={{ mt: 2 }}>Publishing to social networks needs a connected social account, which is not available yet.</Alert>}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}><Button color="inherit" onClick={() => setSending(null)}>Not yet</Button><Button variant="contained" disabled={send.isPending || !audience.data?.count} onClick={() => send.mutate(sending.id)}>{send.isPending ? 'Sending…' : 'Send now'}</Button></DialogActions>
      </Dialog>
      <CampaignDetail id={stats} onClose={() => setStats(null)} />
    </>
  );
}

function LandingPages() {
  const { can } = usePermissions(); const toast = useToast(); const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const pages = useQuery({ queryKey: ['landing-pages'], queryFn: crm.landingPages });
  const workspace = localStorage.getItem('workspace') ?? '';
  const refresh = () => { qc.invalidateQueries({ queryKey: ['landing-pages'] }); qc.invalidateQueries({ queryKey: ['marketing-overview'] }); };
  const create = useMutation({ mutationFn: crm.createLandingPage, onSuccess: () => { refresh(); toast('Landing page created'); } });
  const toggle = useMutation({ mutationFn: (p: any) => crm.updateLandingPage(p.id, { published: !p.published }), onSuccess: refresh });
  const link = (p: any) => `${window.location.origin}/p/${workspace}/${p.slug}`;
  return (
    <>
      <Stack direction="row" justifyContent="flex-end" sx={{ mb: 2 }}>{can('campaigns:write') && <Button variant="contained" onClick={() => setOpen(true)}>New landing page</Button>}</Stack>
      <DataTable rows={pages.data} loading={pages.isLoading} columns={[
        { key: 'title', label: 'Page', primary: true, render: (p) => <b>{p.title}</b> }, { key: 'views', label: 'Visits' }, { key: 'submissions', label: 'Sign-ups' },
        { key: 'rate', label: 'Conversion', render: (p) => (p.views ? `${Math.round((p.submissions / p.views) * 1000) / 10}%` : '-') },
        { key: 'published', label: 'Status', render: (p) => <StatusChip value={p.published ? 'published' : 'draft'} /> },
        { key: 'a', label: '', align: 'right', render: (p) => <Stack direction="row" spacing={0.5} justifyContent="flex-end" alignItems="center">
          {p.published && <Tooltip title="Copy public link"><IconButton size="small" aria-label="Copy link" onClick={() => { navigator.clipboard.writeText(link(p)); toast('Link copied'); }}><CopyOutlined /></IconButton></Tooltip>}
          {can('campaigns:write') && <Button size="small" onClick={() => toggle.mutate(p)}>{p.published ? 'Unpublish' : 'Publish'}</Button>}
        </Stack> },
      ]} empty={<EmptyState icon={<FileTextOutlined />} title="Capture leads with a landing page" body="Publish a simple page with a sign-up form. Every submission becomes a scored lead automatically." />} />
      <FormDialog open={open} onClose={() => setOpen(false)} title="New landing page" submitLabel="Create page" onSubmit={(v) => create.mutateAsync(v)} initial={{ ctaLabel: 'Get in touch' }}
        fields={[{ name: 'title', label: 'Internal title', required: true }, { name: 'headline', label: 'Headline visitors see', required: true }, { name: 'body', label: 'Page text', type: 'textarea', required: true }, { name: 'ctaLabel', label: 'Button text', half: true }, { name: 'leadSource', label: 'Lead source tag', half: true, helper: 'Defaults to landing_page' }, { name: 'published', label: 'Publish right away', type: 'checkbox' }]} />
    </>
  );
}

export default function MarketingPage() {
  const [tab, setTab] = useState(0);
  const overview = useQuery({ queryKey: ['marketing-overview'], queryFn: crm.marketingOverview });
  const f = overview.data?.funnel;
  const lp = overview.data?.landingPages;
  return (
    <>
      <PageHeader title="Marketing" subtitle="Reach the right people, then see exactly what worked, from the first send to the lead it created." />
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={6} md={3}><StatCard label="Messages sent" value={f?.sent ?? 0} loading={overview.isLoading} /></Grid>
        <Grid item xs={6} md={3}><StatCard label="Opened" value={f?.opened ?? 0} hint={f?.sent ? `${Math.round((f.opened / f.sent) * 100)}% of sent` : undefined} loading={overview.isLoading} /></Grid>
        <Grid item xs={6} md={3}><StatCard label="Landing page visits" value={lp?.views ?? 0} loading={overview.isLoading} /></Grid>
        <Grid item xs={6} md={3}><StatCard label="Leads captured" value={lp?.submissions ?? 0} tone="good" loading={overview.isLoading} /></Grid>
      </Grid>
      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2, borderBottom: 1, borderColor: 'divider' }}><Tab label="Campaigns" /><Tab label="Landing pages" /></Tabs>
      {tab === 0 ? <Campaigns /> : <LandingPages />}
    </>
  );
}
