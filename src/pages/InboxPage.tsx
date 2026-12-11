import { Avatar, Box, Button, Card, Chip, Stack, Typography } from '@mui/material';
import Grid from '@mui/material/Grid';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { MessageOutlined } from '@ant-design/icons';
import { EmptyState, FormDialog, PageHeader, StatCard, StatusChip, useToast } from '../components/ui';
import { usePermissions } from '../hooks/usePermissions';
import { crm } from '../services/crm';
import { fullName, timeAgo } from '../lib/format';
import { CHANNEL_ICON, interactionFields } from './ContactProfilePage';
import { useNavigate } from 'react-router-dom';

const CHANNELS = ['email', 'call', 'sms', 'chat', 'social', 'whatsapp', 'meeting', 'web_form'];

/** Every conversation on every channel, in one place. */
export default function InboxPage() {
  const { can } = usePermissions();
  const toast = useToast();
  const qc = useQueryClient();
  const nav = useNavigate();
  const [channel, setChannel] = useState('');
  const [open, setOpen] = useState(false);
  const feed = useQuery({ queryKey: ['interactions', channel], queryFn: () => crm.interactions({ channel: channel || undefined, take: 100 }) });
  const stats = useQuery({ queryKey: ['interaction-stats'], queryFn: () => crm.interactionStats(30) });
  const contacts = useQuery({ queryKey: ['contacts'], queryFn: crm.contacts });
  const leads = useQuery({ queryKey: ['leads'], queryFn: crm.leads });
  const log = useMutation({ mutationFn: (v: any) => { const [kind, id] = String(v.who).split(':'); const { who, ...rest } = v; return crm.logInteraction({ ...rest, [kind === 'c' ? 'contactId' : 'leadId']: id }); }, onSuccess: () => { qc.invalidateQueries({ queryKey: ['interactions'] }); qc.invalidateQueries({ queryKey: ['interaction-stats'] }); toast('Conversation logged'); } });

  const names = useMemo(() => {
    const m = new Map<string, { name: string; href?: string }>();
    contacts.data?.forEach((c) => m.set(c.id, { name: fullName(c), href: `/contacts/${c.id}` }));
    leads.data?.forEach((l) => m.set(l.id, { name: `${fullName(l)} (lead)` }));
    return m;
  }, [contacts.data, leads.data]);
  const ch = stats.data?.channels ?? {};
  const total = Object.values<any>(ch).reduce((a, c) => a + c.total, 0);

  return (
    <>
      <PageHeader title="Inbox" subtitle="Email, calls, chats, social messages and meetings, logged against the right person so the whole team has the full picture."
        actions={can('interactions:write') && <Button variant="contained" onClick={() => setOpen(true)}>Log a conversation</Button>} />
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={6} md={3}><StatCard label="Conversations (30 days)" value={total} loading={stats.isLoading} /></Grid>
        <Grid item xs={6} md={3}><StatCard label="Calls" value={ch.call?.total ?? 0} hint={stats.data?.calls.count ? `${Math.round(stats.data.calls.avgDurationSec / 60 * 10) / 10} min on average` : undefined} loading={stats.isLoading} /></Grid>
        <Grid item xs={6} md={3}><StatCard label="Emails" value={ch.email?.total ?? 0} loading={stats.isLoading} /></Grid>
        <Grid item xs={6} md={3}><StatCard label="Inbound" value={Object.values<any>(ch).reduce((a, c) => a + c.inbound, 0)} hint="customers reaching out" loading={stats.isLoading} /></Grid>
      </Grid>
      <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mb: 2 }}>
        <Chip label="All channels" clickable color={channel ? 'default' : 'primary'} onClick={() => setChannel('')} />
        {CHANNELS.map((c) => <Chip key={c} label={c.replace('_', ' ')} clickable color={channel === c ? 'primary' : 'default'} variant={channel === c ? 'filled' : 'outlined'} onClick={() => setChannel(c)} sx={{ textTransform: 'capitalize' }} />)}
      </Stack>
      <Card>
        {!feed.data?.length ? <EmptyState icon={<MessageOutlined />} title="Nothing logged yet" body="When you log a call, email or chat it shows up here and on the person's profile." /> : feed.data.map((i, idx) => {
          const who = names.get(i.contactId ?? i.leadId);
          return (
            <Stack key={i.id} direction="row" spacing={1.75} onClick={() => who?.href && nav(who.href)} sx={{ p: 2, borderTop: idx ? '1px solid #eef0f3' : 0, cursor: who?.href ? 'pointer' : 'default', '&:hover': { bgcolor: who?.href ? '#f8fafb' : undefined } }}>
              <Avatar sx={{ bgcolor: '#e6f4f2', color: 'primary.main', width: 38, height: 38 }}>{CHANNEL_ICON[i.channel]}</Avatar>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Stack direction="row" justifyContent="space-between" spacing={1}><Typography fontWeight={650} noWrap>{who?.name ?? 'Unknown'}</Typography><Typography variant="caption" color="text.secondary" sx={{ whiteSpace: 'nowrap' }}>{timeAgo(i.occurredAt)}</Typography></Stack>
                <Typography variant="body2" noWrap>{i.subject ?? `${i.channel} ${i.direction}`}</Typography>
                <Stack direction="row" spacing={0.75} sx={{ mt: 0.5 }}><Chip size="small" variant="outlined" label={i.direction === 'inbound' ? 'Inbound' : 'Outbound'} />{i.outcome && i.outcome !== 'none' && <StatusChip value={i.outcome} />}</Stack>
              </Box>
            </Stack>
          );
        })}
      </Card>
      <FormDialog open={open} onClose={() => setOpen(false)} title="Log a conversation" onSubmit={(v) => log.mutateAsync(v)} initial={{ channel: 'call', direction: 'outbound' }}
        fields={[{ name: 'who', label: 'With', type: 'select', required: true, options: [...(contacts.data ?? []).map((c) => ({ value: `c:${c.id}`, label: fullName(c) })), ...(leads.data ?? []).map((l) => ({ value: `l:${l.id}`, label: `${fullName(l)} (lead)` }))] }, ...interactionFields]} />
    </>
  );
}
