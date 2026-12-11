import { PublicClientApplication } from '@azure/msal-browser';

/**
 * Sign in with Google / Microsoft using the OpenID Connect ID-token flow.
 * The browser obtains a signed ID token from the provider; the CRM API verifies it
 * (signature, issuer, audience, expiry) before issuing its own session. No client secret is involved.
 */

declare global {
  interface Window {
    google?: any;
  }
}

export const randomNonce = () => {
  const b = new Uint8Array(16);
  crypto.getRandomValues(b);
  return Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
};

let gsiPromise: Promise<void> | null = null;
export function loadGoogleScript(): Promise<void> {
  if (window.google?.accounts?.id) return Promise.resolve();
  gsiPromise ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.defer = true;
    s.onload = () => resolve();
    s.onerror = () => {
      gsiPromise = null;
      reject(new Error('Could not load Google sign-in'));
    };
    document.head.appendChild(s);
  });
  return gsiPromise;
}

/** Renders Google's own button into `el`; resolves each sign-in with the ID token + nonce. */
export async function renderGoogleButton(
  el: HTMLElement,
  clientId: string,
  onToken: (idToken: string, nonce: string) => void,
  width = 320,
) {
  await loadGoogleScript();
  const nonce = randomNonce();
  window.google.accounts.id.initialize({
    client_id: clientId,
    nonce,
    callback: (resp: { credential?: string }) => resp.credential && onToken(resp.credential, nonce),
    ux_mode: 'popup',
    auto_select: false,
  });
  el.innerHTML = '';
  window.google.accounts.id.renderButton(el, { theme: 'outline', size: 'large', text: 'continue_with', shape: 'pill', width });
}

const msalCache = new Map<string, PublicClientApplication>();
export async function microsoftIdToken(clientId: string): Promise<string> {
  let app = msalCache.get(clientId);
  if (!app) {
    app = new PublicClientApplication({
      auth: { clientId, authority: 'https://login.microsoftonline.com/common', redirectUri: window.location.origin },
      cache: { cacheLocation: 'sessionStorage' },
    });
    await app.initialize();
    msalCache.set(clientId, app);
  }
  const result = await app.loginPopup({ scopes: ['openid', 'profile', 'email'], prompt: 'select_account' });
  if (!result.idToken) throw new Error('Microsoft did not return a sign-in token');
  return result.idToken;
}
