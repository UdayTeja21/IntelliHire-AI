"use client";
import axios from 'axios';
import { motion } from 'framer-motion';
import { ArrowRight, BrainCircuit, Eye, EyeOff, LogIn } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useToast } from '../../components/Toast';
import { useAuth } from '../../context/AuthContext';

export default function Login() {
  const { register, handleSubmit, formState: { errors } } = useForm();
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [activeRole, setActiveRole] = useState('student');
  const { login, user } = useAuth();
  const { toast } = useToast();
  const router = useRouter();

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedRole = localStorage.getItem('userRole');
      if (savedRole && ['student', 'recruiter', 'placement-officer'].includes(savedRole)) {
        setActiveRole(savedRole);
      } else {
        localStorage.setItem('userRole', 'student');
      }
    }
  }, []);

  const handleRoleSelection = (role) => {
    setActiveRole(role);
    if (typeof window !== 'undefined') {
      localStorage.setItem('userRole', role);
    }
  };

  useEffect(() => {
    if (user) {
      if (activeRole === 'recruiter') router.push('/recruiter');
      else if (activeRole === 'placement-officer') router.push('/placement-officer');
      else router.push('/');
    }
  }, [user, router, activeRole]);

  const onSubmit = async (data) => {
    setIsLoading(true);
    setErrorMsg('');
    try {
      const formData = new URLSearchParams();
      formData.append('username', data.email);
      formData.append('password', data.password);

      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_API_URL}/api/v1/auth/login`,
        formData,
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded'
          }
        }
      );

      login(response.data.user, response.data.access_token);
      toast({
        type: 'success',
        title: `Welcome back, ${response.data.user.full_name?.split(' ')[0] || 'User'}! 👋`,
        message: 'You have successfully signed in to IntelliHire AI.',
      });

      if (activeRole === 'recruiter') router.push('/recruiter');
      else if (activeRole === 'placement-officer') router.push('/placement-officer');
      else router.push('/');

    } catch (error) {
      setErrorMsg(error.response?.data?.detail || 'Invalid email or password.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-[90vh] flex items-center justify-center py-12">
      <div className="w-full max-w-md">
        {/* Card */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="glass p-8 rounded-3xl shadow-2xl shadow-black/50 border border-white/10"
        >
          {/* Role Tabs */}
          <div className="flex p-1 bg-white/5 border border-white/10 rounded-2xl mb-8">
            <button 
              type="button"
              onClick={() => handleRoleSelection('student')}
              className={`flex-1 py-2 text-sm font-semibold rounded-xl transition-all ${activeRole === 'student' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400 hover:text-white hover:bg-white/5'}`}
            >
              Student
            </button>
            <button 
              type="button"
              onClick={() => handleRoleSelection('recruiter')}
              className={`flex-1 py-2 text-sm font-semibold rounded-xl transition-all ${activeRole === 'recruiter' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400 hover:text-white hover:bg-white/5'}`}
            >
              Recruiter
            </button>
            <button 
              type="button"
              onClick={() => handleRoleSelection('placement-officer')}
              className={`flex-1 py-2 text-sm font-semibold rounded-xl transition-all ${activeRole === 'placement-officer' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400 hover:text-white hover:bg-white/5'}`}
            >
              College
            </button>
          </div>

          {/* Header */}
          <div className="text-center mb-8">
            <motion.div 
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.1 }}
              className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-600 to-purple-600 shadow-xl shadow-indigo-500/30 mb-5 animate-glow"
            >
              <BrainCircuit size={32} className="text-white" />
            </motion.div>
            <h1 className="text-2xl font-bold text-white mb-2">
              {activeRole === 'student' && 'Welcome back'}
              {activeRole === 'recruiter' && 'Recruiter Portal'}
              {activeRole === 'placement-officer' && 'Placement Cell'}
            </h1>
            <p className="text-slate-400 text-sm">
              {activeRole === 'student' && 'Sign in to continue your interview prep'}
              {activeRole === 'recruiter' && 'Sign in to discover top campus talent'}
              {activeRole === 'placement-officer' && 'Sign in to view college analytics'}
            </p>
          </div>

          {/* Error Message */}
          {errorMsg && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-5 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm flex items-center gap-2"
            >
              <span className="flex-shrink-0">⚠️</span>
              {errorMsg}
            </motion.div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            {/* Email */}
            <div>
              <label className="label">Email address</label>
              <input
                {...register('email', {
                  required: 'Email is required',
                  pattern: { value: /^\S+@\S+\.\S+$/, message: 'Invalid email' }
                })}
                type="email"
                className="input-field"
                placeholder="you@example.com"
              />
              {errors.email && <p className="mt-1.5 text-xs text-rose-400">{errors.email.message}</p>}
            </div>

            {/* Password */}
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="label !mb-0">Password</label>
                <Link href="/forgot-password" className="text-xs text-indigo-400 hover:text-indigo-300 font-medium transition-colors">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <input
                  {...register('password', { required: 'Password is required' })}
                  type={showPassword ? 'text' : 'password'}
                  className="input-field pr-11"
                  placeholder="Enter your password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {errors.password && <p className="mt-1.5 text-xs text-rose-400">{errors.password.message}</p>}
            </div>

            {/* Submit */}
            <button type="submit" disabled={isLoading} className="btn-primary w-full mt-2">
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <LogIn size={18} />
                  Sign In
                  <ArrowRight size={16} className="ml-auto" />
                </>
              )}
            </button>
          </form>

          <div className="mt-6">
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-700"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-slate-800 text-slate-400">Or continue with</span>
              </div>
            </div>

            <button
              type="button"
              onClick={async () => {
                const { supabase } = await import('../../lib/supabaseClient');
                // Ensure the role is saved right before redirection just in case
                localStorage.setItem('userRole', activeRole);
                await supabase.auth.signInWithOAuth({
                  provider: 'google',
                  options: {
                    redirectTo: `${window.location.origin}/auth/callback`
                  }
                });
              }}
              className="mt-6 w-full flex items-center justify-center space-x-2 px-4 py-2 border border-slate-700 rounded-xl text-slate-300 hover:bg-slate-800 transition-colors"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
              </svg>
              <span>Google</span>
            </button>
          </div>

          <div className="mt-6 text-center">
            <p className="text-slate-500 text-sm">
              Don't have an account?{' '}
              <Link href="/register" className="text-indigo-400 hover:text-indigo-300 font-semibold transition-colors">
                Create one free
              </Link>
            </p>
          </div>
        </motion.div>

        {/* Footer note */}
        <p className="text-center text-xs text-slate-600 mt-6">
          By signing in, you agree to our Terms of Service and Privacy Policy.
        </p>
      </div>
    </div>
  );
}
