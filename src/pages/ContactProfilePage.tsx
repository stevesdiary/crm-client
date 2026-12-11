import { Avatar, Box, Button, Card, Chip, Divider, Stack, Typography } from '@mui/material';
import Grid from '@mui/material/Grid';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useParams, Link as RouterLink } from 'react-router-dom';
import { CalendarOutlined, CustomerServiceOutlined, EditOutlined, MailOutlined, MessageOutlined, PhoneOutlined, SendOutlined, WhatsAppOutlined } from '@ant-design/icons';
import { EmptyState, FormDialog, PageHeader, StatusChip, useToast } from '../components/ui';
import { usePermissions } from '../hooks/usePermissions';
import { useState } from 'react';
import { crm } from '../services/crm';
import { dateTime, fullName, initials, money, timeAgo } from '../lib/format';

export const CHANNEL_ICON: Record<string, JSX.Element> = {
  email: <MailOutlined />, call: <PhoneOutlined />, sms: <MessageOutlined />, chat: <MessageOutlined />, social: <SendOutlined />,
  whatsapp: <WhatsAppOutlined />, meeting: <CalendarOutlined />, web_form: <EditOutlined />, note: <EditOutlined />, ticket: <CustomerServiceOutlined />,
};

export const interactionFields = [
  { name: 'channel', label: 'Channel', type: 'select' as const, required: true, half: true, options: ['call', 'email', 'sms', 'chat', 'social', 'whatsapp', 'meeting', 'note'].map((v) => ({ value: v, label: v[0].toUpperCase() + v.slice(1) })) },
  { name: 'direction', label: 'Direction', type: 'select' as const, half: true, options: [{ value: 'outbound', label: 'We reached out' }, { value: 'inbound', label: 'They reached out' }] },
  { name: 'subject', label: 'Summary' },
  { name: 'body', label: 'Notes', type: 'textarea' as const },
  { name: 'outcome', label: 'Outcome', type: 'select' as const, half: true, options: ['connected', 'voicemail', 'no_answer', 'replied', 'none'].map((v) => ({ value: v, label: v.replace('_', ' ') })) },
  { name: 'durationSec', label: 'Duration (seconds)', type: 'number' as const, half: true, min: 0 },
];

export default function ContactProfilePage() {
  const { id = '' } = useParams();
  const { can } = usePermissions();
  const toast = useToast();
  const qc = useQueryClient();
  const [logOpen, setLogOpen] = useState(false);
  const contact = useQuery({ queryKey: ['contact', id], queryFn: () => crm.contact(id) });
  const timeline = useQuery({ queryKey: ['timeline', id], queryFn: () => crm.timeline(id), enabled: can('interactions:read') });
  const deals = useQuery({ queryKey: ['opportunities'], queryFn: crm.opportunities, enabled: can('opportunities:read') });
  const log = useMutation({ mutationFn: (v: any) => crm.logInteraction({ ...v, contactId: id }), onSuccess: () => { qc.invalidateQueries({ queryKey: ['timeline', id] }); toast('Logged to the timeline'); } });

  const c = contact.data;
  const myDeals = (deals.data ?? []).filter((d) => d.contactId === id);

  return (
    <>
      <Button component={RouterLink} to="/contacts" size="small" sx={{ mb: 1 }}>← All contacts</Button>
      <PageHeader title={c ? fullName(c) : 'Contact'} subtitle={c ? [c.jobTitle, c.company].filter(Boolean).join(' at ') : undefined}
        actions={can('interactions:write') && <Button variant="contained" onClick={() => setLogOpen(true)}>Log activity</Button>} />
      <Grid container spacing={2.5}>
        <Grid item xs={12} md={4}>
          <Card sx={{ p: 2.5 }}>
            <Stack alignItems="center" spacing={1} sx={{ mb: 2 }}>
              <Avatar sx={{ width: 64, height: 64, bgcolor: 'primary.main', fontSize: 24 }}>{initials(fullName(c))}</Avatar>
              <Typography variant="h6">{fullName(c)}</Typography>
              {c?.leadSource && <Chip size="small" label={`Source: ${c.leadSource}`} />}
            </Stack>
            <Divider sx={{ mb: 1.5 }} />
            {[['Email', c?.email], ['Phone', c?.phone], ['Company', c?.company], ['Customer since', c ? dateTime(c.createdAt) : '']].map(([k, v]) => (
              <Box key={k} sx={{ display: 'flex', justifyContent: 'space-between', py: 0.75, gap: 2 }}><Typography color="text.secondary">{k}</Typography><Typography sx={{ textAlign: 'right', wordBreak: 'break-word' }}>{v || '-'}</Typography></Box>
            ))}
          </Card>
          {can('opportunities:read') && (
            <Card sx={{ p: 2.5, mt: 2.5 }}>
              <Typography variant="h6" sx={{ mb: 1 }}>Deals</Typography>
              {myDeals.length === 0 ? <Typography color="text.secondary">No deals with this contact yet.</Typography> : myDeals.map((d) => (
                <Stack key={d.id} direction="row" justifyContent="space-between" alignItems="center" sx={{ py: 0.75 }}>
                  <Box><Typography fontWeight={600}>{d.name}</Typography><Typography variant="body2" color="text.secondary">{money(d.amount)}</Typography></Box>
                  <StatusChip value={d.stage} />
                </Stack>
              ))}
            </Card>
          )}
        </Grid>
        <Grid item xs={12} md={8}>
          <Card sx={{ p: 2.5 }}>
            <Typography variant="h6">Conversation history</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>Calls, emails, chats, meetings and support tickets, newest first.</Typography>
            {!timeline.data?.length ? <EmptyState icon={<MessageOutlined />} title="No history yet" body="Log a call or note, or send an email, and it will appear here for the whole team." /> : (
              <Stack divider={<Divider flexItem />} spacing={0}>
                {timeline.data.map((t: any) => (
                  <Stack key={`${t.kind}-${t.id}`} direction="row" spacing={1.75} sx={{ py: 1.5 }}>
                    <Avatar sx={{ bgcolor: '#e6f4f2', color: 'primary.main', width: 36, height: 36, fontSize: 16 }}>{CHANNEL_ICON[t.kind === 'ticket' ? 'ticket' : t.channel] ?? <EditOutlined />}</Avatar>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Stack direction="row" justifyContent="space-between" spacing={1}><Typography fontWeight={600} noWrap>{t.title}</Typography><Typography variant="caption" color="text.secondary" sx={{ whiteSpace: 'nowrap' }}>{timeAgo(t.at)}</Typography></Stack>
                      <Stack direction="row" spacing={0.75} sx={{ my: 0.25 }}>
                        <Chip size="small" variant="outlined" label={t.direction === 'inbound' ? 'Inbound' : 'Outbound'} />
                        {t.outcome && t.outcome !== 'none' && <StatusChip value={t.outcome} />}
                      </Stack>
                      {t.body && <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{t.body}</Typography>}
                    </Box>
                  </Stack>
                ))}
              </Stack>
            )}
          </Card>
        </Grid>
      </Grid>
      <FormDialog open={logOpen} onClose={() => setLogOpen(false)} title="Log activity" subtitle={`Add a conversation with ${fullName(c)} to the shared timeline.`} fields={interactionFields} initial={{ channel: 'call', direction: 'outbound' }} onSubmit={(v) => log.mutateAsync(v)} />
    </>
  );
}
