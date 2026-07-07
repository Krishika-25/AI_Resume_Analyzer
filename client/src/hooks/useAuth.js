import { useAuthContext } from '../context/AuthContext';

/**
 * Public hook for accessing auth state and actions throughout the app.
 * Components should import this instead of AuthContext directly,
 * keeping the context implementation an internal detail.
 */
const useAuth = () => {
  return useAuthContext();
};

export default useAuth;