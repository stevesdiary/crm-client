import { Alert, Box, Button, Card, Chip, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, MenuItem, Stack, Tab, Tabs, TextField, Typography } from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { CheckCircleFilled, LeftOutlined, RightOutlined, ToolOutlined, UserOutlined } from '@ant-design/icons';
import { Column, DataTable, EmptyState, FormDialog, PageHeader, StatusChip, useToast } from '../components/ui';
import { usePermissions } from '../hooks/usePermissions';
import { crm } from '../services/crm';
import { dateTime, errorMessage, fullName } from '../lib/format';

const localInput = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);

/** Pick the right person for the job: skills and availability are checked for you. */
function AssignDialog({ wo, onClose }: { wo: any | null; onClose: () => void }) {
  const toast = useToast(); const qc = useQueryClient();
  const [start, setStart] = useState(() => { const d = new Date(Date.now() + 86_400_000); d.setMinutes(0, 0, 0); return localInput(d); });
  const [minutes, setMinutes] = useState(60);
  const [error, setError] = useState('');
  const startIso = new Date(start).toISOString();
  const endIso = new Date(new Date(start).getTime() + minutes * 60_000).toISOString();
  const matches = useQuery({ queryKey: ['matches', wo?.id, startIso, endIso], queryFn: () => crm.matches(wo.id, startIso, endIso), enabled: !!wo && !Number.isNaN(new Date(start).getTime()) });
  const done = () => { qc.invalidateQueries({ queryKey: ['work-orders'] }); qc.invalidateQueries({ queryKey: ['scheduler'] }); onClose(); };
  const assign = useMutation({ mutationFn: (technicianId: string) => crm.scheduleWorkOrder(wo.id, { technicianId, start: startIso, end: endIso }), onSuccess: () => { toast('Job scheduled'); done(); }, onError: (e) => setError(errorMessage(e)) });
  const auto = useMutation({ mutationFn: () => crm.autoAssign(wo.id, { start: startIso, durationMin: minutes }), onSuccess: (r: any) => { toast(`Assigned to ${r.technician?.name}`); done(); }, onError: (e) => setError(errorMessage(e)) });
  return (
    <Dialog open={!!wo} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>Schedule “{wo?.title}”</DialogTitle>
      <DialogContent>
        {!!wo?.requiredSkills?.length && <Stack direction="row" spacing={0.75} alignItems="center" sx={{ mb: 2 }}><Typography variant="body2" color="text.secondary">Needs:</Typography>{wo.requiredSkills.map((s: string) => <Chip key={s} size="small" label={s} />)}</Stack>}
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ mb: 2 }}>
          <TextField label="Start" type="datetime-local" InputLabelProps={{ shrink: true }} value={start} onChange={(e) => setStart(e.target.value)} fullWidth />
          <TextField select label="Length" value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} sx={{ minWidth: 140 }}>{[30, 60, 90, 120, 240, 480].map((m) => <MenuItem key={m} value={m}>{m >= 60 ? `${m / 60} h` : `${m} min`}</MenuItem>)}</TextField>
        </Stack>
        <Button variant="contained" fullWidth onClick={() => auto.mutate()} disabled={auto.isPending} sx={{ mb: 2 }}>Pick the best match for me</Button>
        <Typography variant="subtitle2" sx={{ mb: 1 }}>Or choose someone</Typography>
        <Stack spacing={1}>
          {matches.data?.map((m) => {
            const ok = m.skillMatch && m.available;
            return (
              <Card key={m.technician.id} sx={{ p: 1.5, display: 'flex', alignItems: 'center', gap: 1.5, borderColor: ok ? 'success.light' : 'divider', opacity: ok ? 1 : 0.8 }}>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Stack direction="row" spacing={0.75} alignItems="center"><Typography fontWeight={650}>{m.technician.name}</Typography>{ok && <CheckCircleFilled style={{ color: '#15803d' }} />}</Stack>
                  <Typography variant="caption" color="text.secondary">
                    {m.skillMatch ? 'Has all the skills' : `Missing: ${m.missingSkills.join(', ')}`} · {m.available ? 'Free at that time' : 'Already booked'} · {m.upcomingJobs} upcoming job{m.upcomingJobs === 1 ? '' : 's'}
                  </Typography>
                </Box>
                <Button size="small" variant={ok ? 'contained' : 'outlined'} disabled={!ok || assign.isPending} onClick={() => assign.mutate(m.technician.id)}>Assign</Button>
              </Card>
            );
          })}
          {matches.data && !matches.data.length && <Alert severity="info">Add a technician first, under the Technicians tab.</Alert>}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}><Button color="inherit" onClick={onClose}>Close</Button></DialogActions>
    </Dialog>
  );
}

function WorkOrders() {
  const { can } = usePermissions(); const toast = useToast(); const qc = useQueryClient();
  const [status, setStatus] = useState(''); const [open, setOpen] = useState(false); const [assign, setAssign] = useState<any>(null); const [completing, setCompleting] = useState<any>(null);
  const list = useQuery({ queryKey: ['work-orders', status], queryFn: () => crm.workOrders({ status: status || undefined }) });
  const contacts = useQuery({ queryKey: ['contacts'], queryFn: crm.contacts, enabled: open });
  const refresh = () => { qc.invalidateQueries({ queryKey: ['work-orders'] }); qc.invalidateQueries({ queryKey: ['scheduler'] }); };
  const create = useMutation({ mutationFn: crm.createWorkOrder, onSuccess: () => { refresh(); toast('Work order created'); } });
  const act = useMutation({ mutationFn: ({ id, action }: { id: string; action: 'start' | 'cancel' }) => (action === 'start' ? crm.startWorkOrder(id) : crm.cancelWorkOrder(id)), onSuccess: refresh, onError: (e) => toast(errorMessage(e), 'error') });
  const columns: Column<any>[] = [
    { key: 'number', label: 'Job', primary: true, render: (w) => <><b>{w.number}</b> · {w.title}</> },
    { key: 'status', label: 'Status', render: (w) => <StatusChip value={w.status} /> },
    { key: 'skills', label: 'Skills needed', render: (w) => (w.requiredSkills as string[]).length ? <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>{(w.requiredSkills as string[]).map((s) => <Chip key={s} size="small" variant="outlined" label={s} />)}</Stack> : '-' },
    { key: 'tech', label: 'Technician', render: (w) => w.technician?.name ?? <i>Not assigned</i> }, { key: 'when', label: 'When', render: (w) => (w.scheduledStart ? dateTime(w.scheduledStart) : '-') },
    { key: 'a', label: '', align: 'right', render: (w) => can('field_service:write') && <Stack direction="row" spacing={1} justifyContent="flex-end">
      {['unassigned', 'scheduled'].includes(w.status) && <Button size="small" variant="outlined" onClick={() => setAssign(w)}>{w.status === 'scheduled' ? 'Reschedule' : 'Schedule'}</Button>}
      {w.status === 'scheduled' && <Button size="small" onClick={() => act.mutate({ id: w.id, action: 'start' })}>Start</Button>}
      {['scheduled', 'in_progress'].includes(w.status) && <Button size="small" color="success" onClick={() => setCompleting(w)}>Complete</Button>}
      {['unassigned', 'scheduled'].includes(w.status) && <Button size="small" color="error" onClick={() => act.mutate({ id: w.id, action: 'cancel' })}>Cancel</Button>}
    </Stack> },
  ];
  return (
    <>
      <Stack direction="row" spacing={1.5} justifyContent="space-between" sx={{ mb: 2 }}>
        <TextField select label="Status" value={status} onChange={(e) => setStatus(e.target.value)} sx={{ minWidth: 170 }}><MenuItem value="">All</MenuItem>{['unassigned', 'scheduled', 'in_progress', 'completed', 'cancelled'].map((s) => <MenuItem key={s} value={s}>{s.replace('_', ' ')}</MenuItem>)}</TextField>
        {can('field_service:write') && <Button variant="contained" onClick={() => setOpen(true)}>New work order</Button>}
      </Stack>
      <DataTable columns={columns} rows={list.data} loading={list.isLoading} empty={<EmptyState icon={<ToolOutlined />} title="No work orders" body="Create a job, say what skills it needs, and we'll show you who can do it and when." action={can('field_service:write') && <Button variant="contained" onClick={() => setOpen(true)}>New work order</Button>} />} />
      <FormDialog open={open} onClose={() => setOpen(false)} title="New work order" submitLabel="Create" onSubmit={(v) => create.mutateAsync(v)} initial={{ priority: 'medium' }}
        fields={[{ name: 'title', label: 'What needs doing?', required: true }, { name: 'description', label: 'Details', type: 'textarea' }, { name: 'requiredSkills', label: 'Skills needed', type: 'tags', helper: 'Separate with commas, for example hvac, electrical' }, { name: 'priority', label: 'Priority', type: 'select', half: true, options: ['low', 'medium', 'high', 'urgent'].map((v) => ({ value: v, label: v })) }, { name: 'address', label: 'Site address', half: true }, { name: 'contactId', label: 'Customer', type: 'select', options: (contacts.data ?? []).map((c: any) => ({ value: c.id, label: fullName(c) })) }]} />
      <AssignDialog wo={assign} onClose={() => setAssign(null)} />
      <FormDialog open={!!completing} onClose={() => setCompleting(null)} title={`Complete ${completing?.number}`} submitLabel="Mark complete" onSubmit={async (v) => { await crm.completeWorkOrder(completing.id, v.notes); refresh(); toast('Job completed. Nice work!'); }} fields={[{ name: 'notes', label: 'Completion notes', type: 'textarea' }]} />
    </>
  );
}

function Schedule() {
  const [offset, setOffset] = useState(0);
  const { monday, days } = useMemo(() => {
    const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + offset * 7);
    return { monday: d, days: Array.from({ length: 7 }, (_, i) => new Date(d.getTime() + i * 86_400_000)) };
  }, [offset]);
  const to = new Date(monday.getTime() + 7 * 86_400_000);
  const board = useQuery({ queryKey: ['scheduler', monday.toISOString()], queryFn: () => crm.scheduler(monday.toISOString(), to.toISOString()) });
  const [assign, setAssign] = useState<any>(null);
  const { can } = usePermissions();
  return (
    <>
      <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 2 }}>
        <IconButton onClick={() => setOffset(offset - 1)} aria-label="Previous week"><LeftOutlined /></IconButton>
        <Typography fontWeight={650} sx={{ minWidth: 190, textAlign: 'center' }}>{days[0].toLocaleDateString(undefined, { day: 'numeric', month: 'short' })} – {days[6].toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}</Typography>
        <IconButton onClick={() => setOffset(offset + 1)} aria-label="Next week"><RightOutlined /></IconButton>
        {offset !== 0 && <Button size="small" onClick={() => setOffset(0)}>This week</Button>}
      </Stack>
      {!!board.data?.unassigned?.length && (
        <Alert severity="warning" sx={{ mb: 2 }} icon={false}>
          <Typography fontWeight={650} sx={{ mb: 0.75 }}>{board.data.unassigned.length} job{board.data.unassigned.length === 1 ? '' : 's'} waiting for a technician</Typography>
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>{board.data.unassigned.map((w: any) => <Chip key={w.id} label={`${w.number} · ${w.title}`} onClick={can('field_service:write') ? () => setAssign(w) : undefined} clickable={can('field_service:write')} />)}</Stack>
        </Alert>
      )}
      {!board.data?.technicians?.length ? <EmptyState icon={<UserOutlined />} title="No technicians yet" body="Add your field team under the Technicians tab and their week will appear here." /> : (
        <Box sx={{ overflowX: 'auto' }}>
          <Box sx={{ minWidth: 860, display: 'grid', gridTemplateColumns: '150px repeat(7, 1fr)', border: '1px solid #e4e7eb', borderRadius: 3, bgcolor: '#fff', overflow: 'hidden' }}>
            <Box sx={{ p: 1.25, bgcolor: '#f8fafb' }} />
            {days.map((d) => <Box key={d.toISOString()} sx={{ p: 1.25, bgcolor: '#f8fafb', borderLeft: '1px solid #eef0f3', textAlign: 'center', fontWeight: 650, color: d.toDateString() === new Date().toDateString() ? 'primary.main' : 'text.secondary' }}>{d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric' })}</Box>)}
            {board.data.technicians.map((t: any) => (
              <Box key={t.id} sx={{ display: 'contents' }}>
                <Box sx={{ p: 1.25, borderTop: '1px solid #eef0f3' }}><Typography fontWeight={650}>{t.name}</Typography><Typography variant="caption" color="text.secondary">{(t.skills as string[]).slice(0, 3).join(', ')}</Typography></Box>
                {days.map((d) => {
                  const jobs = t.jobs.filter((j: any) => new Date(j.scheduledStart).toDateString() === d.toDateString());
                  return <Box key={d.toISOString()} sx={{ p: 0.75, borderTop: '1px solid #eef0f3', borderLeft: '1px solid #eef0f3', minHeight: 72 }}>{jobs.map((j: any) => <Box key={j.id} sx={{ bgcolor: j.status === 'completed' ? '#ecfdf5' : '#e6f4f2', borderLeft: '3px solid', borderColor: j.status === 'completed' ? 'success.main' : 'primary.main', p: 0.75, borderRadius: 1, mb: 0.5 }}><Typography variant="caption" fontWeight={700} display="block" noWrap>{new Date(j.scheduledStart).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</Typography><Typography variant="caption" display="block" noWrap>{j.title}</Typography></Box>)}</Box>;
                })}
              </Box>
            ))}
          </Box>
        </Box>
      )}
      <AssignDialog wo={assign} onClose={() => setAssign(null)} />
    </>
  );
}

function Technicians() {
  const { can } = usePermissions(); const toast = useToast(); const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const list = useQuery({ queryKey: ['technicians'], queryFn: crm.technicians });
  const create = useMutation({ mutationFn: crm.createTechnician, onSuccess: () => { qc.invalidateQueries({ queryKey: ['technicians'] }); toast('Technician added'); } });
  const toggle = useMutation({ mutationFn: (t: any) => crm.updateTechnician(t.id, { active: !t.active }), onSuccess: () => qc.invalidateQueries({ queryKey: ['technicians'] }) });
  return (
    <>
      <Stack direction="row" justifyContent="flex-end" sx={{ mb: 2 }}>{can('field_service:write') && <Button variant="contained" onClick={() => setOpen(true)}>Add technician</Button>}</Stack>
      <DataTable rows={list.data} loading={list.isLoading} columns={[
        { key: 'name', label: 'Name', primary: true, render: (t) => <b>{t.name}</b> }, { key: 'phone', label: 'Phone', render: (t) => t.phone ?? '-' },
        { key: 'skills', label: 'Skills', render: (t) => <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>{(t.skills as string[]).map((s) => <Chip key={s} size="small" label={s} />)}</Stack> },
        { key: 'active', label: 'Status', render: (t) => <StatusChip value={t.active ? 'active' : 'paused'} /> },
        { key: 'a', label: '', align: 'right', render: (t) => can('field_service:write') && <Button size="small" onClick={() => toggle.mutate(t)}>{t.active ? 'Mark unavailable' : 'Mark available'}</Button> },
      ]} empty={<EmptyState icon={<UserOutlined />} title="Add your field team" body="List each technician with their skills so jobs are matched to the right person." />} />
      <FormDialog open={open} onClose={() => setOpen(false)} title="Add technician" onSubmit={(v) => create.mutateAsync(v)} submitLabel="Add"
        fields={[{ name: 'name', label: 'Name', required: true }, { name: 'email', label: 'Email', type: 'email', half: true }, { name: 'phone', label: 'Phone', half: true }, { name: 'skills', label: 'Skills', type: 'tags', required: true, helper: 'Separate with commas, for example hvac, plumbing' }]} />
    </>
  );
}

export default function FieldServicePage() {
  const [tab, setTab] = useState(0);
  return (
    <>
      <PageHeader title="Field service" subtitle="Send the right person to every job. Skills and availability are checked automatically, and double-bookings are prevented." />
      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2, borderBottom: 1, borderColor: 'divider' }}><Tab label="Work orders" /><Tab label="Schedule" /><Tab label="Technicians" /></Tabs>
      {tab === 0 && <WorkOrders />}{tab === 1 && <Schedule />}{tab === 2 && <Technicians />}
    </>
  );
}
