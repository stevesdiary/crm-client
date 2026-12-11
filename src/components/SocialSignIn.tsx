import { Alert, Box, Button, CircularProgress, Divider, Stack, Typography } from '@mui/material';
import { useEffect, useRef, useState } from 'react';
import { authApi } from '../services/crm';
import { microsoftIdToken, renderGoogleButton } from '../lib/sso';
import { errorMessage } from '../lib/format';

interface Props {
  /** workspace the user is signing in to (required by the API to scope the account) */
  workspace: string;
  onSuccess: (result: { access_token: string; user: any }) => void;
  /** override to link instead of sign in (used from Security settings) */
  mode?: 'signin' | 'link';
  onLinked?: (provider: string) => void;
}

const MicrosoftLogo = () => (
  <svg width="18" height="18" viewBox="0 0 21 21" aria-hidden="true">
    <rect width="10" height="10" fill="#f25022" /><rect x="11" width="10" height="10" fill="#7fba00" />
    <rect y="11" width="10" height="10" fill="#00a4ef" /><rect x="11" y="11" width="10" height="10" fill="#ffb900" />
  </svg>
);

/** "Continue with Google / Microsoft". Only shows providers the server has enabled. */
export default function SocialSignIn({ workspace, onSuccess, mode = 'signin', onLinked }: Props) {
  const [config, setConfig] = useState<Awaited<ReturnType<typeof authApi.oauthConfig>> | null>(null);
  const [busy, setBusy] = useState<'google' | 'microsoft' | null>(null);
  const [error, setError] = useState('');
  const googleRef = useRef<HTMLDivElement>(null);
  const workspaceRef = useRef(workspace);
  workspaceRef.current = workspace;

  useEffect(() => { authApi.oauthConfig().then(setConfig).catch(() => setConfig(null)); }, []);

  const finish = async (provider: 'google' | 'microsoft', idToken: string, nonce?: string) => {
    setError('');
    setBusy(provider);
    try {
      if (mode === 'link') {
        await authApi.link(provider, idToken, nonce);
        onLinked?.(provider);
      } else {
        if (!workspaceRef.current.trim()) throw Object.assign(new Error('workspace'), { response: { data: { message: 'Enter your workspace first so we know where to sign you in.' } } });
        onSuccess(await authApi.oauthLogin(provider, idToken, workspaceRef.current.trim().toLowerCase(), nonce));
      }
    } catch (e) {
      setError(errorMessage(e, 'We could not complete that sign-in. Please try again.'));
    } finally {
      setBusy(null);
    }
  };

  useEffect(() => {
    if (config?.google.enabled && config.google.clientId && googleRef.current) {
      renderGoogleButton(googleRef.current, config.google.clientId, (token, nonce) => finish('google', token, nonce), 320)
        .catch(() => setError('Google sign-in could not load. Check your connection or ad blocker.'));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config]);

  if (!config || (!config.google.enabled && !config.microsoft.enabled)) return null;

  return (
    <Box>
      {mode === 'signin' && <Divider sx={{ my: 2.5 }}><Typography variant="caption" color="text.secondary">or continue with</Typography></Divider>}
      {error && <Alert severity="error" sx={{ mb: 1.5 }}>{error}</Alert>}
      <Stack spacing={1.25} alignItems="center">
        {config.google.enabled && <Box ref={googleRef} sx={{ minHeight: 44, display: 'flex', justifyContent: 'center', width: '100%', opacity: busy ? 0.6 : 1 }} />}
        {config.microsoft.enabled && config.microsoft.clientId && (
          <Button fullWidth variant="outlined" color="inherit" disabled={!!busy} sx={{ maxWidth: 320, borderRadius: 99, height: 42, borderColor: 'divider', color: 'text.primary' }}
            startIcon={busy === 'microsoft' ? <CircularProgress size={16} /> : <MicrosoftLogo />}
            onClick={async () => {
              try { setError(''); await finish('microsoft', await microsoftIdToken(config.microsoft.clientId!)); }
              catch (e: any) { if (e?.errorCode !== 'user_cancelled') setError(e?.message?.includes?.('popup') ? 'Allow pop-ups for this site to sign in with Microsoft.' : errorMessage(e, 'Microsoft sign-in did not complete.')); }
            }}>
            {mode === 'link' ? 'Link Microsoft account' : 'Continue with Microsoft'}
          </Button>
        )}
      </Stack>
    </Box>
  );
}
