import { create } from 'zustand';
import type { PublicUser } from '@kd/shared';

const TOKEN_KEY = 'kingdom-defense:token';

export type AuthStatus = 'unknown' | 'signed-out' | 'signed-in';

export interface AuthState {
  status: AuthStatus;
  user: PublicUser | null;
  token: string | null;
}

function readToken(): string | null {
  try {
    return globalThis.localStorage?.getItem(TOKEN_KEY) ?? null;
  } catch {
    return null;
  }
}

function writeToken(token: string | null): void {
  try {
    if (token) globalThis.localStorage?.setItem(TOKEN_KEY, token);
    else globalThis.localStorage?.removeItem(TOKEN_KEY);
  } catch {
    // Without storage the player stays signed in for this tab only.
  }
}

const initialToken = readToken();

export const useAuthStore = create<AuthState>()(() => ({
  status: initialToken ? 'unknown' : 'signed-out',
  user: null,
  token: initialToken,
}));

export function setSignedIn(token: string, user: PublicUser): void {
  writeToken(token);
  useAuthStore.setState({ status: 'signed-in', token, user });
}

export function setSignedOut(): void {
  writeToken(null);
  useAuthStore.setState({ status: 'signed-out', token: null, user: null });
}
