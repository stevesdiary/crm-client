import { Alert, Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, MenuItem, TextField, Typography } from '@mui/material';
import Grid from '@mui/material/Grid';
import React, { useEffect, useState } from 'react';
import { errorMessage } from '../../lib/format';

export interface Field {
  name: string;
  label: string;
  type?: 'text' | 'email' | 'number' | 'textarea' | 'select' | 'date' | 'datetime' | 'checkbox' | 'tags' | 'password';
  options?: { value: string; label: string }[];
  required?: boolean;
  helper?: string;
  /** takes half the row on tablets and up */
  half?: boolean;
  min?: number;
  max?: number;
}

interface Props {
  open: boolean;
  title: string;
  subtitle?: string;
  fields: Field[];
  initial?: Record<string, any>;
  submitLabel?: string;
  onClose: () => void;
  onSubmit: (values: Record<string, any>) => Promise<unknown> | unknown;
  children?: React.ReactNode;
}

/** One dialog for every simple create/edit form: consistent look, validation and friendly errors. */
export function FormDialog({ open, title, subtitle, fields, initial, submitLabel = 'Save', onClose, onSubmit, children }: Props) {
  const [values, setValues] = useState<Record<string, any>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setValues({ ...Object.fromEntries(fields.map((f) => [f.name, f.type === 'checkbox' ? false : ''])), ...initial });
      setError('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const set = (name: string, v: any) => setValues((s) => ({ ...s, [name]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const out: Record<string, any> = {};
    for (const f of fields) {
      const raw = values[f.name];
      if (f.type === 'checkbox') { out[f.name] = !!raw; continue; }
      if (raw === '' || raw === undefined || raw === null) continue; // omit blanks so the API applies defaults
      if (f.type === 'number') out[f.name] = Number(raw);
      else if (f.type === 'tags') out[f.name] = String(raw).split(',').map((s) => s.trim()).filter(Boolean);
      else if (f.type === 'date') out[f.name] = new Date(`${raw}T00:00:00`).toISOString();
      else if (f.type === 'datetime') out[f.name] = new Date(raw).toISOString();
      else out[f.name] = typeof raw === 'string' ? raw.trim() : raw;
    }
    setBusy(true);
    setError('');
    try {
      await onSubmit(out);
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onClose={busy ? undefined : onClose} fullWidth maxWidth="sm">
      <form onSubmit={submit}>
        <DialogTitle sx={{ pb: subtitle ? 0.5 : 2 }}>{title}</DialogTitle>
        <DialogContent>
          {subtitle && <Typography color="text.secondary" variant="body2" sx={{ mb: 2 }}>{subtitle}</Typography>}
          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
          <Grid container spacing={2} sx={{ pt: 0.5 }}>
            {fields.map((f) => (
              <Grid item xs={12} sm={f.half ? 6 : 12} key={f.name}>
                {f.type === 'checkbox' ? (
                  <FormControlLabel control={<Checkbox checked={!!values[f.name]} onChange={(e) => set(f.name, e.target.checked)} />} label={f.label} />
                ) : (
                  <TextField
                    fullWidth required={f.required} label={f.label} helperText={f.helper}
                    type={f.type === 'datetime' ? 'datetime-local' : f.type === 'tags' || f.type === 'textarea' || f.type === 'select' ? undefined : f.type ?? 'text'}
                    select={f.type === 'select'} multiline={f.type === 'textarea'} minRows={f.type === 'textarea' ? 3 : undefined}
                    InputLabelProps={f.type === 'date' || f.type === 'datetime' ? { shrink: true } : undefined}
                    inputProps={{ min: f.min, max: f.max }}
                    value={values[f.name] ?? ''} onChange={(e) => set(f.name, e.target.value)}
                  >
                    {f.type === 'select' && [<MenuItem key="__none" value=""><em>None</em></MenuItem>, ...(f.options ?? []).map((o) => <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>)]}
                  </TextField>
                )}
              </Grid>
            ))}
          </Grid>
          {children}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={onClose} disabled={busy} color="inherit">Cancel</Button>
          <Button type="submit" variant="contained" disabled={busy}>{busy ? 'Saving…' : submitLabel}</Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
