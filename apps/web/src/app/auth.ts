import type { LoginBody, RegisterBody } from '@kd/shared';
import { api, ApiError } from '../api';
import { setSignedIn, setSignedOut, useAuthStore } from '../stores/authStore';

/** Checks a stored token on startup; an invalid one signs the player out. */
export async function restoreSession(): Promise<void> {
  if (!useAuthStore.getState().token) return;
  try {
    const user = await api.me();
    setSignedIn(useAuthStore.getState().token!, user);
  } catch (error) {
    // Offline is not a reason to forget the player; a rejected token is.
    if (error instanceof ApiError && error.status === 401) setSignedOut();
    else useAuthStore.setState({ status: 'signed-out' });
  }
}

export async function login(body: LoginBody): Promise<void> {
  const { token, user } = await api.login(body);
  setSignedIn(token, user);
}

export async function register(body: RegisterBody): Promise<void> {
  const { token, user } = await api.register(body);
  setSignedIn(token, user);
}

export function logout(): void {
  setSignedOut();
}
