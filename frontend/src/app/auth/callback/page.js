"use client";

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../../../lib/supabaseClient';
import { useAuth } from '../../../context/AuthContext';
import api from '../../../lib/api';

export default function AuthCallback() {
  const router = useRouter();
  const { login } = useAuth();
  const processingRef = useRef(false);

  useEffect(() => {
    const handleAuth = async (session) => {
      if (!session || processingRef.current) return;
      processingRef.current = true;
      
      try {
        const token = session.access_token;
        
        // Exchange the Supabase token for our backend's custom JWT
        const response = await api.post('/auth/supabase-login', {
          access_token: token
        });
        
        // The backend returns a secure custom JWT and the user profile
        // Populate the auth context and local storage properly
        login(response.data.user, response.data.access_token);
        
        let destination = '/';
        if (typeof window !== 'undefined') {
          const role = localStorage.getItem('userRole');
          if (role === 'recruiter') destination = '/recruiter';
          else if (role === 'placement-officer') destination = '/placement-officer';
        }
        
        router.push(destination);
      } catch (error) {
        console.error('Failed to sync user with backend:', error);
        // Clear token on failure and redirect to login
        localStorage.removeItem('token');
        router.push('/login');
      }
    };

    // Check if a session already exists on mount
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        handleAuth(session);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' && session) {
        handleAuth(session);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [router, login]);

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="flex flex-col items-center">
        <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mb-4"></div>
        <p className="text-slate-500">Signing you in...</p>
      </div>
    </div>
  );
}
