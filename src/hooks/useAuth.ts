import { useState, useEffect, createContext, useContext } from 'react';

interface User {
  id: string;
  email: string;
  username?: string;
  displayName?: string;
  avatar?: string;
  isCreator?: boolean;
  createdAt?: Date;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  signup: (email: string, password: string, username: string) => Promise<void>;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  
  // If no context provider, return a default implementation
  if (context === undefined) {
    // Standalone hook implementation when not wrapped in AuthProvider
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
      // Check for existing session on mount
      const checkAuth = async () => {
        try {
          const storedUser = localStorage. getItem('user');
          if (storedUser) {
            setUser(JSON.parse(storedUser));
          }
        } catch (err) {
          console. error('Auth check failed:', err);
        } finally {
          setLoading(false);
        }
      };

      checkAuth();
    }, []);

    const login = async (email: string, password: string) => {
      setLoading(true);
      setError(null);
      try {
        // Replace with your actual authentication logic
        const mockUser: User = {
          id: crypto.randomUUID(),
          email,
          username: email.split('@')[0],
          isCreator: false,
          createdAt: new Date(),
        };
        setUser(mockUser);
        localStorage.setItem('user', JSON.stringify(mockUser));
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Login failed');
        throw err;
      } finally {
        setLoading(false);
      }
    };

    const logout = async () => {
      setLoading(true);
      try {
        setUser(null);
        localStorage.removeItem('user');
      } catch (err) {
        setError(err instanceof Error ?  err.message : 'Logout failed');
      } finally {
        setLoading(false);
      }
    };

    const signup = async (email: string, password: string, username: string) => {
      setLoading(true);
      setError(null);
      try {
        // Replace with your actual signup logic
        const mockUser: User = {
          id: crypto.randomUUID(),
          email,
          username,
          isCreator: false,
          createdAt: new Date(),
        };
        setUser(mockUser);
        localStorage. setItem('user', JSON.stringify(mockUser));
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Signup failed');
        throw err;
      } finally {
        setLoading(false);
      }
    };

    return {
      user,
      loading,
      error,
      login,
      logout,
      signup,
      isAuthenticated: !!user,
    };
  }

  return context;
};

export { AuthContext };
export type { User, AuthContextType };