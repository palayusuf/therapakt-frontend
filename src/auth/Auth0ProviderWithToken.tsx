import React, { useEffect } from 'react';
import { Auth0Provider, useAuth0 } from '@auth0/auth0-react';

const domain = (import.meta as any).env?.VITE_AUTH0_DOMAIN as string;
const clientId = (import.meta as any).env?.VITE_AUTH0_CLIENT_ID as string;
const audience = (import.meta as any).env?.VITE_AUTH0_AUDIENCE as string;

// This component runs inside Auth0Provider to sync access token into localStorage
function TokenSync({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, getAccessTokenSilently, isLoading } = useAuth0();

  useEffect(() => {
    let ignore = false;
    async function sync() {
      try {
        if (!isAuthenticated) {
          // Do NOT clear token here; page refresh may briefly report unauthenticated
          // Keep existing token until we definitively log out.
          return;
        }
        const token = await getAccessTokenSilently({
          authorizationParams: audience ? { audience } : undefined,
        });
        if (!ignore && token) {
          if (typeof window !== 'undefined') {
            window.localStorage.setItem('AUTH0_ACCESS_TOKEN', token);
            (window as any).getAccessToken = () => token;
            (window as any).authReady = true;
            window.dispatchEvent(new Event('auth-ready'));
          }
          if (import.meta.env?.DEV) {
            // eslint-disable-next-line no-console
            console.debug('Auth0 TokenSync: token stored, length=', token.length);
          }
        }
      } catch (e) {
        // eslint-disable-next-line no-console
        console.warn('Auth0 token sync failed:', e);
      }
    }
    if (!isLoading) {
      void sync();
    }
    return () => { ignore = true; };
  }, [isAuthenticated, isLoading, getAccessTokenSilently]);

  return <>{children}</>;
}

export function Auth0ProviderWithToken({ children }: { children: React.ReactNode }) {
  // When env is missing, render children without Auth0 (e.g., during local dev)
  if (!domain || !clientId) {
    return <>{children}</>;
  }

  const onRedirectCallback = () => {
    // No-op; TokenSync handles token storage after redirect
  };

  return (
    <Auth0Provider
      domain={domain}
      clientId={clientId}
      authorizationParams={{
        redirect_uri: window.location.origin,
        scope: 'openid profile email',
        ...(audience ? { audience } : {}),
      }}
      onRedirectCallback={onRedirectCallback}
      cacheLocation="localstorage"
      useRefreshTokens
    >
      <TokenSync>{children}</TokenSync>
    </Auth0Provider>
  );
}
