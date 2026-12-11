import { Alert, Snackbar } from '@mui/material';
import { useEffect, useState } from 'react';
import { setupOfflineDetection } from '../utils/pwa';

/** Gentle heads-up when the connection drops (the app is installable and works on flaky mobile networks). */
export const OfflineIndicator = () => {
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => setupOfflineDetection(setOnline), []);
  return (
    <Snackbar open={!online} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
      <Alert severity="warning" variant="filled">You're offline. Changes will work again once you reconnect.</Alert>
    </Snackbar>
  );
};

export default OfflineIndicator;
