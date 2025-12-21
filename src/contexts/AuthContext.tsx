import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase, Profile } from '@/lib/supabase';
import { keyManager, generateKeyPair, exportKeyPair } from '@/lib/crypto';

interface AuthContextType {
  user: User | null;
  profile: Profile | null;
  session:  Session | null;
  loading:  boolean;
  encryptionReady: boolean;
  signUp: (email: string, password:  string, fullName: string) => Promise<void>;
  signIn: (email: string, password:  string) => Promise<void>;
  signOut: () => Promise<void>;
  isAdmin: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children:  ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [encryptionReady, setEncryptionReady] = useState(false);

  const initializeEncryption = async (userId: string, password:  string) => {
    try {
      await keyManager.initialize(userId, password);
      
      const publicKey = await keyManager.getPublicKey(userId);
      
      await supabase
        .from('profiles')
        .update({ public_key: publicKey })
        .eq('id', userId);  // ✅ FIXED: Changed from user_id to id
      
      setEncryptionReady(true);
      console.log('Encryption initialized successfully');
    } catch (error) {
      console.error('Failed to initialize encryption:', error);
      setEncryptionReady(false);
    }
  };

  const generateAndStoreKeys = async (userId: string) => {
    try {
      const keyPair = await generateKeyPair();
      const exported = await exportKeyPair(keyPair);
      
      await supabase
        . from('profiles')
        .update({ public_key: exported.publicKey })
        .eq('id', userId);  // ✅ FIXED:  Changed from user_id to id
      
      localStorage.setItem(`e2ee_pubkey_${userId}`, exported.publicKey);
      localStorage.setItem(`e2ee_privkey_${userId}`, exported.privateKey);
      
      return exported.publicKey;
    } catch (error) {
      console.error('Failed to generate keys:', error);
      throw error;
    }
  };

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ??  null);
      if (session?. user) {
        loadProfile(session.user.id);
      } else {
        setLoading(false);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        loadProfile(session.user.id);
      } else {
        setProfile(null);
        setEncryptionReady(false);
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const loadProfile = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)  // ✅ FIXED:  Changed from user_id to id
        .single();

      if (error) throw error;
      setProfile(data);
      
      const storedPrivKey = localStorage.getItem(`e2ee_privkey_${userId}`);
      if (storedPrivKey) {
        setEncryptionReady(true);
      } else if (! data.public_key) {
        await generateAndStoreKeys(userId);
        setEncryptionReady(true);
      }
    } catch (error) {
      console.error('Error loading profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const signUp = async (email: string, password: string, fullName: string) => {
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
      });

      if (error) throw error;
      if (! data.user) throw new Error('Signup failed');

      const keyPair = await generateKeyPair();
      const exported = await exportKeyPair(keyPair);

      const { error: profileError } = await supabase
        .from('profiles')
        .insert({
          user_id:  data.user.id,
          full_name: fullName,
          public_key: exported.publicKey,
        });

      if (profileError) throw profileError;

      localStorage.setItem(`e2ee_pubkey_${data.user.id}`, exported.publicKey);
      localStorage.setItem(`e2ee_privkey_${data.user.id}`, exported.privateKey);

      setSession(data.session);
      setUser(data.user);
      setEncryptionReady(true);
      await loadProfile(data.user.id);
    } catch (error: any) {
      throw new Error(error.message || 'Signup failed');
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;

      setSession(data.session);
      setUser(data.user);
      
      const storedPrivKey = localStorage.getItem(`e2ee_privkey_${data.user.id}`);
      if (! storedPrivKey) {
        await generateAndStoreKeys(data.user.id);
      }
      setEncryptionReady(true);
      
      await loadProfile(data.user.id);
    } catch (error:  any) {
      throw new Error(error.message || 'Login failed');
    }
  };

  const signOut = async () => {
    const userId = user?.id;
    await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
    setSession(null);
    setEncryptionReady(false);
  };

  const isAdmin = profile?.is_admin === true;

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        session,
        loading,
        encryptionReady,
        signUp,
        signIn,
        signOut,
        isAdmin,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
