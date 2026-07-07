import api from './api';

/**
 * Registers a new user.
 * @param {{ name: string, email: string, password: string }} payload
 */
export const registerUser = async (payload) => {
  const response = await api.post('/auth/register', payload);
  return response.data.data; // { user, token }
};

/**
 * Logs in an existing user.
 * @param {{ email: string, password: string }} payload
 */
export const loginUser = async (payload) => {
  const response = await api.post('/auth/login', payload);
  return response.data.data; // { user, token }
};

/**
 * Logs out the current user (server-side no-op today, but keeps
 * the request contract symmetric — see backend authController notes).
 */
export const logoutUser = async () => {
  const response = await api.post('/auth/logout');
  return response.data;
};

/**
 * Fetches the currently authenticated user's profile.
 * Used on app load to validate a stored token is still valid.
 */
export const getCurrentUser = async () => {
  const response = await api.get('/auth/me');
  return response.data.data.user;
};