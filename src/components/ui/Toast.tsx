import { Alert, Snackbar } from '@mui/material';
import React, { createContext, useCallback, useContext, useState } from 'react';

type Severity = 'success' | 'error' | 'info' | 'warning';
const Ctx = createContext<(msg: string, severity?: Severity) => void>(() => undefined);
export const useToast = () => useContext(Ctx);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<{ msg: string; severity: Severity } | null>(null);
  const notify = useCallback((msg: string, severity: Severity = 'success') => setState({ msg, severity }), []);
  return (
    <Ctx.Provider value={notify}>
      {children}
      <Snackbar open={!!state} autoHideDuration={4500} onClose={() => setState(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
        {state ? <Alert severity={state.severity} variant="filled" onClose={() => setState(null)} sx={{ width: '100%' }}>{state.msg}</Alert> : undefined}
      </Snackbar>
    </Ctx.Provider>
  );
}
