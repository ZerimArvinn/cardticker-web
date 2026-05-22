"use client";

import React, { createContext, useContext, useState, useEffect } from 'react';
import { Amplify } from 'aws-amplify';
import { getCurrentUser, signIn, signUp, signOut, fetchAuthSession, confirmSignUp, resetPassword, confirmResetPassword } from 'aws-amplify/auth';
import { amplifyConfig } from '@/lib/amplify-config';
import { cognitoUserPoolsTokenProvider } from 'aws-amplify/auth/cognito';

// Configure Amplify
Amplify.configure(amplifyConfig, { ssr: true });

// Custom cookie storage for Safari compatibility
const cookieStorage = {
  getItem(key: string): string | null {
    if (typeof document === 'undefined') return null;
    const match = document.cookie.match(new RegExp('(^| )' + key + '=([^;]+)'));
    return match ? decodeURIComponent(match[2]) : null;
  },
  setItem(key: string, value: string): void {
    if (typeof document === 'undefined') return;
    const expires = new Date();
    expires.setTime(expires.getTime() + 30 * 24 * 60 * 60 * 1000); // 30 days
    document.cookie = `${key}=${encodeURIComponent(value)};expires=${expires.toUTCString()};path=/;SameSite=Lax`;
  },
  removeItem(key: string): void {
    if (typeof document === 'undefined') return;
    document.cookie = `${key}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/`;
  },
  clear(): void {
    // Clear all Cognito cookies
    if (typeof document === 'undefined') return;
    const cookies = document.cookie.split(';');
    for (const cookie of cookies) {
      const [cookieKey] = cookie.trim().split('=');
      if (cookieKey && (cookieKey.includes('Cognito') || cookieKey.includes('amplify'))) {
        document.cookie = `${cookieKey}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/`;
      }
    }
  }
};

// Set the token provider to use cookie storage
cognitoUserPoolsTokenProvider.setKeyValueStorage(cookieStorage);

// Helper to clear all Amplify/Cognito storage (localStorage, sessionStorage, and cookies)
const clearAmplifyStorage = () => {
  if (typeof window !== 'undefined') {
    // Clear localStorage
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && (key.startsWith('CognitoIdentityServiceProvider') || key.startsWith('amplify') || key.includes('Cognito'))) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach(key => localStorage.removeItem(key));

    // Clear sessionStorage too
    const sessionKeysToRemove: string[] = [];
    for (let i = 0; i < sessionStorage.length; i++) {
      const key = sessionStorage.key(i);
      if (key && (key.startsWith('CognitoIdentityServiceProvider') || key.startsWith('amplify') || key.includes('Cognito'))) {
        sessionKeysToRemove.push(key);
      }
    }
    sessionKeysToRemove.forEach(key => sessionStorage.removeItem(key));

    // Clear cookies too
    cookieStorage.clear();
  }
};

interface User {
  email: string;
  name?: string;
  sub: string; // Cognito user ID
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string, name: string) => Promise<{ needsConfirmation: boolean }>;
  confirmSignup: (email: string, code: string) => Promise<void>;
  logout: () => Promise<void>;
  getToken: () => Promise<string | null>;
  forgotPassword: (email: string) => Promise<void>;
  confirmForgotPassword: (email: string, code: string, newPassword: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Check if user is already logged in on mount
  useEffect(() => {
    checkUser();
  }, []);

  const checkUser = async () => {
    try {
      const currentUser = await getCurrentUser();
      const session = await fetchAuthSession();

      // Get user attributes from the ID token
      const idToken = session.tokens?.idToken?.payload;

      const userData = {
        email: (idToken?.email as string) || currentUser.signInDetails?.loginId || '',
        name: (idToken?.name as string) || currentUser.username,
        sub: currentUser.userId,
      };

      setUser(userData);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  const login = async (email: string, password: string) => {
    try {
      const { isSignedIn, nextStep } = await signIn({ username: email, password });

      if (isSignedIn) {
        await checkUser();
      } else if (nextStep) {
        console.log('Sign in next step:', nextStep);
        throw new Error(`Additional step required: ${nextStep.signInStep}`);
      }
    } catch (error: any) {
      console.error('Login error:', error);

      // If it's the session error, clear everything and do a hard reload
      if (error.message?.includes('Unable to get user session')) {
        clearAmplifyStorage();
        // Force a hard reload to completely reset Amplify state
        window.location.reload();
        return;
      }
      throw new Error(error.message || 'Failed to login');
    }
  };

  const signup = async (email: string, password: string, name: string) => {
    try {
      const { isSignUpComplete, nextStep } = await signUp({
        username: email,
        password,
        options: {
          userAttributes: {
            email,
            name,
          },
        },
      });

      return {
        needsConfirmation: nextStep.signUpStep === 'CONFIRM_SIGN_UP',
      };
    } catch (error: any) {
      console.error('Signup error:', error);
      throw new Error(error.message || 'Failed to sign up');
    }
  };

  const confirmSignup = async (email: string, code: string) => {
    try {
      await confirmSignUp({ username: email, confirmationCode: code });
    } catch (error: any) {
      console.error('Confirmation error:', error);
      throw new Error(error.message || 'Failed to confirm signup');
    }
  };

  const logout = async () => {
    try {
      await signOut();
      setUser(null);
    } catch (error: any) {
      console.error('Logout error:', error);
      throw new Error(error.message || 'Failed to logout');
    }
  };

  const getToken = async (): Promise<string | null> => {
    try {
      const session = await fetchAuthSession();
      return session.tokens?.idToken?.toString() || null;
    } catch (error) {
      return null;
    }
  };

  const forgotPassword = async (email: string) => {
    try {
      await resetPassword({ username: email });
    } catch (error: any) {
      console.error('Forgot password error:', error);
      throw new Error(error.message || 'Failed to send reset code');
    }
  };

  const confirmForgotPassword = async (email: string, code: string, newPassword: string) => {
    try {
      // Aggressively clear all Amplify state before password reset
      clearAmplifyStorage();

      // Try to sign out any existing session
      try {
        await signOut({ global: true });
      } catch {
        // Ignore
      }

      // Clear again after sign out
      clearAmplifyStorage();

      // Small delay to let Amplify state settle
      await new Promise(resolve => setTimeout(resolve, 100));

      await confirmResetPassword({ username: email, confirmationCode: code, newPassword });

      // Clear storage completely after password reset to ensure clean state for next login
      clearAmplifyStorage();

      // Another small delay
      await new Promise(resolve => setTimeout(resolve, 100));

      // Clear one more time to be absolutely sure
      clearAmplifyStorage();

      setUser(null);
    } catch (error: any) {
      console.error('Confirm reset password error:', error);
      // Clear storage on error too
      clearAmplifyStorage();
      throw new Error(error.message || 'Failed to reset password');
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, signup, confirmSignup, logout, getToken, forgotPassword, confirmForgotPassword }}>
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

