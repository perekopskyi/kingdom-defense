import { ApiClient } from './client';
import { useAuthStore } from '../stores/authStore';

/** The app-wide API client; reads the current token from the auth store on every request. */
export const api = new ApiClient(() => useAuthStore.getState().token);

export { ApiError } from './client';
