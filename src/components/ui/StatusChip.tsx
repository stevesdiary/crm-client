import { Chip } from '@mui/material';

type Tone = 'success' | 'warning' | 'error' | 'info' | 'default';
const TONES: Record<string, Tone> = {
  // good
  won: 'success', accepted: 'success', connected: 'success', completed: 'success', resolved: 'success', sent: 'success', met: 'success',
  active: 'success', published: 'success', fulfilled: 'success', confirmed: 'success', converted: 'success', ok: 'success', healthy: 'success',
  // in-flight
  scheduled: 'info', in_progress: 'info', open: 'info', contacted: 'info', qualified: 'info', pending: 'warning', draft: 'default', new: 'info', sending: 'info',
  // attention
  at_risk: 'warning', paused: 'warning', medium: 'warning', high: 'warning', expired: 'warning', unassigned: 'warning', no_show: 'warning',
  // bad
  breached: 'error', urgent: 'error', failed: 'error', error: 'error', rejected: 'error', cancelled: 'default', closed: 'default', unqualified: 'error', disabled: 'error', low: 'default',
};
const LABELS: Record<string, string> = { at_risk: 'At risk', in_progress: 'In progress', no_show: 'No show' };

export function StatusChip({ value, size = 'small' }: { value?: string | null; size?: 'small' | 'medium' }) {
  if (!value) return null;
  const key = value.toLowerCase().replace(/\s+/g, '_');
  const label = LABELS[key] ?? value.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
  return <Chip size={size} label={label} color={TONES[key] ?? 'default'} variant={TONES[key] === 'default' || !TONES[key] ? 'outlined' : 'filled'} sx={{ '&.MuiChip-colorSuccess,&.MuiChip-colorWarning,&.MuiChip-colorError,&.MuiChip-colorInfo': { opacity: 0.95 } }} />;
}
