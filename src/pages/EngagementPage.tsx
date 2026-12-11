import { Alert, Box, Button, Card, Chip, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, MenuItem, Stack, Tab, Tabs, TextField, Typography } from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { CalendarOutlined, DeleteOutlined, FileTextOutlined, PhoneOutlined, PlusOutlined, ThunderboltOutlined } from '@ant-design/icons';
import { DataTable, EmptyState, FormDialog, PageHeader, StatusChip, useToast } from '../components/ui';
import { usePermissions } from '../hooks/usePermissions';
import { crm } from '../services/crm';
import { dateTime, errorMessage, fullName, timeAgo } from '../lib/format';

/* ------------------------------------------------------------------ templates */
function Templates() {
  const { can } = usePermissions(); const toast = useToast(); const qc = useQueryClient(); const [open, setOpen] = useState(false);
  const { data, isLoading } = useQuery({ queryKey: ['templates'], queryFn: crm.templates });
  const create = useMutation({ mutationFn: crm.createTemplate, onSuccess: () => { qc.invalidateQueries({ queryKey: ['templates'] }); toast('Template saved'); } });
  const del = useMutation({ mutationFn: crm.deleteTemplate, onSuccess: () => { qc.invalidateQueries({ queryKey: ['templates'] }); toast('Template deleted'); } });
  return (
    <>
      <Stack direction="row" justifyContent="flex-end" sx={{ mb: 2 }}>{can('engagement:write') && <Button variant="contained" onClick={() => setOpen(true)}>New template</Button>}</Stack>
      <DataTable rows={data} loading={isLoading} columns={[
        { key: 'name', label: 'Template', primary: true, render: (t) => <b>{t.name}</b> }, { key: 'subject', label: 'Subject' }, { key: 'category', label: 'Category', render: (t) => t.category ?? '-' },
        { key: 'a', label: '', align: 'right', render: (t) => can('engagement:write') && <IconButton aria-label="Delete template" size="small" onClick={() => del.mutate(t.id)}><DeleteOutlined /></IconButton> },
      ]} empty={<EmptyState icon={<FileTextOutlined />} title="Save the emails you send most" body="Templates fill in each person's name and company automatically, so every message feels personal." />} />
      <FormDialog open={open} onClose={() => setOpen(false)} title="New email template" onSubmit={(v) => create.mutateAsync(v)}
        subtitle="Personalise with {{firstName}}, {{lastName}}, {{company}}, {{jobTitle}} and {{senderName}}."
        fields={[{ name: 'name', label: 'Template name', required: true }, { name: 'subject', label: 'Subject', required: true, helper: 'For example: Quick question, {{firstName}}' }, { name: 'body', label: 'Message', type: 'textarea', required: true }, { name: 'category', label: 'Category' }]} />
    </>
  );
}

/* ------------------------------------------------------------------ sequences */
function SequenceDialog({ open, onClose, templates, onSave }: { open: boolean; onClose: () => void; templates: any[]; onSave: (b: object) => Promise<unknown> }) {
  const [name, setName] = useState('');
  const [steps, setSteps] = useState<any[]>([{ dayOffset: 0, type: 'email', templateId: '', note: '' }]);
  const [error, setError] = useState('');
  const save = async () => {
    setError('');
    try { await onSave({ name, steps: steps.map((s) => ({ dayOffset: Number(s.dayOffset), type: s.type, ...(s.type === 'email' ? { templateId: s.templateId } : {}), ...(s.note ? { note: s.note } : {}) })) }); onClose(); setName(''); setSteps([{ dayOffset: 0, type: 'email', templateId: '', note: '' }]); }
    catch (e) { setError(errorMessage(e)); }
  };
  const set = (i: number, p: object) => setSteps(steps.map((s, j) => (j === i ? { ...s, ...p } : s)));
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="md">
      <DialogTitle>New sequence</DialogTitle>
      <DialogContent>
        <Typography color="text.secondary" variant="body2" sx={{ mb: 2 }}>A sequence is a series of friendly follow-ups. Each step happens a number of days after the one before it.</Typography>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <TextField label="Sequence name" fullWidth value={name} onChange={(e) => setName(e.target.value)} sx={{ mb: 2 }} />
        <Stack spacing={1.25}>
          {steps.map((s, i) => (
            <Stack key={i} direction={{ xs: 'column', sm: 'row' }} spacing={1} alignItems={{ sm: 'center' }}>
              <Chip label={`Step ${i + 1}`} size="small" />
              <TextField label={i === 0 ? 'Days after enrolling' : 'Days after previous'} type="number" value={s.dayOffset} onChange={(e) => set(i, { dayOffset: e.target.value })} inputProps={{ min: 0 }} sx={{ width: { sm: 150 } }} />
              <TextField select label="Action" value={s.type} onChange={(e) => set(i, { type: e.target.value })} sx={{ width: { sm: 140 } }}><MenuItem value="email">Send email</MenuItem><MenuItem value="call">Make a call</MenuItem><MenuItem value="task">Create task</MenuItem></TextField>
              {s.type === 'email' ? <TextField select label="Template" value={s.templateId} onChange={(e) => set(i, { templateId: e.target.value })} fullWidth>{templates.map((t) => <MenuItem key={t.id} value={t.id}>{t.name}</MenuItem>)}</TextField>
                : <TextField label="Note for the task" value={s.note} onChange={(e) => set(i, { note: e.target.value })} fullWidth />}
              <IconButton aria-label="Remove step" onClick={() => setSteps(steps.filter((_, j) => j !== i))} disabled={steps.length === 1}><DeleteOutlined /></IconButton>
            </Stack>
          ))}
        </Stack>
        <Button startIcon={<PlusOutlined />} sx={{ mt: 1.5 }} onClick={() => setSteps([...steps, { dayOffset: 2, type: 'email', templateId: '', note: '' }])}>Add step</Button>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}><Button color="inherit" onClick={onClose}>Cancel</Button><Button variant="contained" onClick={save} disabled={!name.trim()}>Save sequence</Button></DialogActions>
    </Dialog>
  );
}

function EnrollDialog({ seq, onClose }: { seq: any | null; onClose: () => void }) {
  const toast = useToast();
  const contacts = useQuery({ queryKey: ['contacts'], queryFn: crm.contacts, enabled: !!seq });
  const leads = useQuery({ queryKey: ['leads'], queryFn: crm.leads, enabled: !!seq });
  const [sel, setSel] = useState<string[]>([]);
  const people = [...(contacts.data ?? []).map((c) => ({ key: `c:${c.id}`, label: `${fullName(c)} (contact)` })), ...(leads.data ?? []).map((l) => ({ key: `l:${l.id}`, label: `${fullName(l)} (lead)` }))];
  return (
    <FormDialog open={!!seq} onClose={() => { setSel([]); onClose(); }} title={`Add people to “${seq?.name}”`} submitLabel="Enroll" fields={[]}
      onSubmit={async () => { const r: any = await crm.enroll(seq.id, { contactIds: sel.filter((k) => k[0] === 'c').map((k) => k.slice(2)), leadIds: sel.filter((k) => k[0] === 'l').map((k) => k.slice(2)) }); toast(`${r.enrolled} enrolled${r.skipped ? `, ${r.skipped} already in the sequence` : ''}`); setSel([]); }}>
      <TextField select SelectProps={{ multiple: true }} label="Who should receive it?" fullWidth value={sel} onChange={(e) => setSel(e.target.value as unknown as string[])} sx={{ mt: 1 }}>
        {people.map((p) => <MenuItem key={p.key} value={p.key}>{p.label}</MenuItem>)}
      </TextField>
    </FormDialog>
  );
}

function Sequences() {
  const { can } = usePermissions(); const toast = useToast(); const qc = useQueryClient();
  const [open, setOpen] = useState(false); const [enroll, setEnroll] = useState<any>(null);
  const seqs = useQuery({ queryKey: ['sequences'], queryFn: crm.sequences });
  const templates = useQuery({ queryKey: ['templates'], queryFn: crm.templates });
  const create = useMutation({ mutationFn: crm.createSequence, onSuccess: () => { qc.invalidateQueries({ queryKey: ['sequences'] }); toast('Sequence saved'); } });
  const toggle = useMutation({ mutationFn: (s: any) => crm.updateSequence(s.id, { status: s.status === 'active' ? 'paused' : 'active' }), onSuccess: () => qc.invalidateQueries({ queryKey: ['sequences'] }) });
  const run = useMutation({ mutationFn: crm.runDue, onSuccess: (r: any) => toast(r.due ? `Ran ${r.executed} of ${r.due} due steps` : 'Nothing is due right now', 'info') });
  return (
    <>
      <Stack direction="row" spacing={1} justifyContent="flex-end" sx={{ mb: 2 }}>
        {can('engagement:write') && <Button startIcon={<ThunderboltOutlined />} variant="outlined" onClick={() => run.mutate()}>Run due steps now</Button>}
        {can('engagement:write') && <Button variant="contained" onClick={() => setOpen(true)}>New sequence</Button>}
      </Stack>
      <DataTable rows={seqs.data} loading={seqs.isLoading} columns={[
        { key: 'name', label: 'Sequence', primary: true, render: (s) => <b>{s.name}</b> },
        { key: 'steps', label: 'Steps', render: (s) => (s.steps as any[]).map((x) => x.type).join(' → ') },
        { key: 'people', label: 'People', render: (s) => s._count?.enrollments ?? 0 }, { key: 'status', label: 'Status', render: (s) => <StatusChip value={s.status} /> },
        { key: 'a', label: '', align: 'right', render: (s) => can('engagement:write') && <Stack direction="row" spacing={1} justifyContent="flex-end"><Button size="small" variant="outlined" onClick={() => setEnroll(s)} disabled={s.status !== 'active'}>Add people</Button><Button size="small" onClick={() => toggle.mutate(s)}>{s.status === 'active' ? 'Pause' : 'Resume'}</Button></Stack> },
      ]} empty={<EmptyState icon={<ThunderboltOutlined />} title="Automate your follow-ups" body="Create a short sequence of emails, calls and tasks, add people, and nobody falls through the cracks." />} />
      <SequenceDialog open={open} onClose={() => setOpen(false)} templates={templates.data ?? []} onSave={(b) => create.mutateAsync(b)} />
      <EnrollDialog seq={enroll} onClose={() => setEnroll(null)} />
    </>
  );
}

/* --------------------------------------------------------------------- dialer */
const OUTCOMES = [['connected', 'Spoke with them', 'success'], ['voicemail', 'Left voicemail', 'info'], ['no_answer', 'No answer', 'inherit'], ['busy', 'Busy', 'inherit'], ['wrong_number', 'Wrong number', 'error']] as const;

function Dialer() {
  const { can } = usePermissions(); const toast = useToast(); const qc = useQueryClient();
  const [notes, setNotes] = useState(''); const [skip, setSkip] = useState(0);
  const queue = useQuery({ queryKey: ['dialer'], queryFn: crm.dialerQueue });
  const log = useMutation({ mutationFn: crm.logCall, onSuccess: () => { qc.invalidateQueries({ queryKey: ['dialer'] }); qc.invalidateQueries({ queryKey: ['leads'] }); setNotes(''); setSkip(0); toast('Call logged. Next up!'); }, onError: (e) => toast(errorMessage(e), 'error') });
  const list = queue.data ?? [];
  const current = list[skip % Math.max(list.length, 1)];
  if (queue.isLoading) return null;
  if (!current) return <EmptyState icon={<PhoneOutlined />} title="Nobody to call right now" body="Leads with a phone number show up here, best prospects first." />;
  return (
    <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { md: '1.2fr 1fr' } }}>
      <Card sx={{ p: 3 }}>
        <Typography variant="overline" color="primary">Up next</Typography>
        <Typography variant="h5">{current.name}</Typography>
        <Typography color="text.secondary">{current.company ?? 'No company'}</Typography>
        <Button href={`tel:${current.phone}`} variant="contained" size="large" startIcon={<PhoneOutlined />} sx={{ my: 2 }}>{current.phone}</Button>
        <Stack direction="row" spacing={1} sx={{ mb: 2 }}>{current.score != null && <Chip label={`Score ${current.score}`} color="success" size="small" />}<StatusChip value={current.status} /><Chip size="small" variant="outlined" label={current.lastCalledAt ? `Last called ${timeAgo(current.lastCalledAt)}` : 'Never called'} /></Stack>
        <TextField label="Call notes" multiline minRows={2} fullWidth value={notes} onChange={(e) => setNotes(e.target.value)} sx={{ mb: 2 }} />
        <Typography variant="subtitle2" sx={{ mb: 1 }}>How did it go?</Typography>
        <Stack direction="row" flexWrap="wrap" useFlexGap spacing={1}>
          {OUTCOMES.map(([v, label, color]) => <Button key={v} variant="outlined" color={color as any} disabled={!can('engagement:write') || log.isPending} onClick={() => log.mutate({ leadId: current.id, outcome: v, notes })}>{label}</Button>)}
        </Stack>
        <Button size="small" sx={{ mt: 2 }} onClick={() => setSkip(skip + 1)} disabled={list.length < 2}>Skip for now</Button>
      </Card>
      <Card sx={{ p: 2.5 }}>
        <Typography variant="h6" sx={{ mb: 1 }}>Call list ({list.length})</Typography>
        <Stack divider={<Box sx={{ borderTop: '1px solid #eef0f3' }} />}>
          {list.slice(0, 10).map((l) => <Stack key={l.id} direction="row" justifyContent="space-between" sx={{ py: 1 }}><Box><Typography fontWeight={600}>{l.name}</Typography><Typography variant="caption" color="text.secondary">{l.company ?? l.phone}</Typography></Box><Typography variant="body2" color="text.secondary">{l.score ?? '-'}</Typography></Stack>)}
        </Stack>
      </Card>
    </Box>
  );
}

/* ------------------------------------------------------------------- meetings */
function BookDialog({ open, onClose, types }: { open: boolean; onClose: () => void; types: any[] }) {
  const toast = useToast(); const qc = useQueryClient();
  const contacts = useQuery({ queryKey: ['contacts'], queryFn: crm.contacts, enabled: open });
  const [typeId, setTypeId] = useState(''); const [date, setDate] = useState(''); const [slot, setSlot] = useState(''); const [title, setTitle] = useState(''); const [contactId, setContactId] = useState(''); const [error, setError] = useState('');
  const slots = useQuery({ queryKey: ['slots', typeId, date], queryFn: () => crm.slots(typeId, date), enabled: !!typeId && !!date });
  const book = async () => {
    setError('');
    try { await crm.bookMeeting({ title: title || types.find((t) => t.id === typeId)?.name, meetingTypeId: typeId, startsAt: slot, ...(contactId && { contactId }) }); qc.invalidateQueries({ queryKey: ['meetings'] }); toast('Meeting booked'); onClose(); setSlot(''); }
    catch (e) { setError(errorMessage(e)); }
  };
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>Book a meeting</DialogTitle>
      <DialogContent>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <Stack spacing={2} sx={{ pt: 0.5 }}>
          <TextField select label="Meeting type" value={typeId} onChange={(e) => { setTypeId(e.target.value); setSlot(''); }}>{types.map((t) => <MenuItem key={t.id} value={t.id}>{t.name} ({t.durationMin} min)</MenuItem>)}</TextField>
          <TextField label="Day" type="date" InputLabelProps={{ shrink: true }} value={date} onChange={(e) => { setDate(e.target.value); setSlot(''); }} inputProps={{ min: new Date().toISOString().slice(0, 10) }} />
          {!!slots.data && (slots.data.slots.length ? <Box><Typography variant="subtitle2" sx={{ mb: 1 }}>Free times (UTC)</Typography><Stack direction="row" flexWrap="wrap" useFlexGap spacing={1}>{slots.data.slots.map((s) => <Chip key={s} clickable color={slot === s ? 'primary' : 'default'} variant={slot === s ? 'filled' : 'outlined'} label={new Date(s).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' })} onClick={() => setSlot(s)} />)}</Stack></Box> : <Alert severity="info">No free times that day. Try another.</Alert>)}
          <TextField label="Title" value={title} onChange={(e) => setTitle(e.target.value)} />
          <TextField select label="With" value={contactId} onChange={(e) => setContactId(e.target.value)}><MenuItem value=""><em>Nobody specific</em></MenuItem>{contacts.data?.map((c) => <MenuItem key={c.id} value={c.id}>{fullName(c)}</MenuItem>)}</TextField>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}><Button color="inherit" onClick={onClose}>Cancel</Button><Button variant="contained" disabled={!slot} onClick={book}>Book it</Button></DialogActions>
    </Dialog>
  );
}

function Meetings() {
  const { can } = usePermissions(); const toast = useToast(); const qc = useQueryClient();
  const [typeOpen, setTypeOpen] = useState(false); const [bookOpen, setBookOpen] = useState(false);
  const types = useQuery({ queryKey: ['meeting-types'], queryFn: crm.meetingTypes });
  const meetings = useQuery({ queryKey: ['meetings'], queryFn: crm.meetings });
  const addType = useMutation({ mutationFn: crm.createMeetingType, onSuccess: () => { qc.invalidateQueries({ queryKey: ['meeting-types'] }); toast('Meeting type added'); } });
  const setStatus = useMutation({ mutationFn: ({ id, status }: any) => crm.meetingStatus(id, status), onSuccess: () => qc.invalidateQueries({ queryKey: ['meetings'] }) });
  return (
    <>
      <Stack direction="row" spacing={1} justifyContent="flex-end" sx={{ mb: 2 }}>
        {can('engagement:write') && <Button variant="outlined" onClick={() => setTypeOpen(true)}>New meeting type</Button>}
        {can('engagement:write') && <Button variant="contained" disabled={!types.data?.length} onClick={() => setBookOpen(true)}>Book a meeting</Button>}
      </Stack>
      {!!types.data?.length && <Stack direction="row" spacing={1} sx={{ mb: 2 }} flexWrap="wrap" useFlexGap>{types.data.map((t) => <Chip key={t.id} label={`${t.name} · ${t.durationMin} min`} />)}</Stack>}
      <DataTable rows={meetings.data} loading={meetings.isLoading} columns={[
        { key: 'title', label: 'Meeting', primary: true, render: (m) => <b>{m.title}</b> }, { key: 'startsAt', label: 'When', render: (m) => dateTime(m.startsAt) },
        { key: 'status', label: 'Status', render: (m) => <StatusChip value={m.status} /> },
        { key: 'a', label: '', align: 'right', render: (m) => can('engagement:write') && m.status === 'scheduled' && <Stack direction="row" spacing={1} justifyContent="flex-end"><Button size="small" onClick={() => setStatus.mutate({ id: m.id, status: 'completed' })}>Done</Button><Button size="small" color="error" onClick={() => setStatus.mutate({ id: m.id, status: 'cancelled' })}>Cancel</Button></Stack> },
      ]} empty={<EmptyState icon={<CalendarOutlined />} title="No meetings booked" body={types.data?.length ? 'Book a time with a customer, and double-bookings are prevented for you.' : 'Start by creating a meeting type, such as “Intro call, 30 minutes”.'} />} />
      <FormDialog open={typeOpen} onClose={() => setTypeOpen(false)} title="New meeting type" onSubmit={(v) => addType.mutateAsync(v)} fields={[{ name: 'name', label: 'Name', required: true, helper: 'For example: Intro call' }, { name: 'durationMin', label: 'Length (minutes)', type: 'number', required: true, min: 5, max: 480 }]} initial={{ durationMin: 30 }} />
      <BookDialog open={bookOpen} onClose={() => setBookOpen(false)} types={types.data ?? []} />
    </>
  );
}

export default function EngagementPage() {
  const [tab, setTab] = useState(0);
  return (
    <>
      <PageHeader title="Sales engagement" subtitle="Reach out with confidence: reusable emails, automated follow-ups, a focused call list and a scheduler that avoids double-bookings." />
      <Tabs value={tab} onChange={(_, v) => setTab(v)} variant="scrollable" scrollButtons="auto" sx={{ mb: 2, borderBottom: 1, borderColor: 'divider' }}>
        <Tab label="Templates" /><Tab label="Sequences" /><Tab label="Power dialer" /><Tab label="Meetings" />
      </Tabs>
      {tab === 0 && <Templates />}{tab === 1 && <Sequences />}{tab === 2 && <Dialer />}{tab === 3 && <Meetings />}
    </>
  );
}
