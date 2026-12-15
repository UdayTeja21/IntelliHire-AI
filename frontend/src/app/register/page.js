"use client";
import axios from 'axios';
import { motion } from 'framer-motion';
import { ArrowRight, CheckCircle, Eye, EyeOff, UserPlus } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useToast } from '../../components/Toast';
import { useAuth } from '../../context/AuthContext';

export default function Register() {
  const { register, handleSubmit, watch, formState: { errors } } = useForm();
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { login, user } = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const password = watch('password', '');

  useEffect(() => {
    if (user) router.push('/');
  }, [user, router]);

  const passwordStrength = (pwd) => {
    let score = 0;
    if (pwd.length >= 8) score++;
    if (/[A-Z]/.test(pwd)) score++;
    if (/[0-9]/.test(pwd)) score++;
    if (/[^A-Za-z0-9]/.test(pwd)) score++;
    return score;
  };

  const strength = passwordStrength(password);
  const strengthLabel = ['', 'Weak', 'Fair', 'Good', 'Strong'][strength];
  const strengthColor = ['', 'bg-rose-500', 'bg-amber-500', 'bg-blue-500', 'bg-emerald-500'][strength];

//   const onSubmit = async (data) => {
//     setIsLoading(true);
//     setErrorMsg('');
//     // try {
//     //   const response = await axios.post('http://localhost:8000/api/v1/auth/register', {
//     //     email: data.email,
//     //     password: data.password,
//     //     full_name: data.full_name
//     //   });


//     const response = await axios.post(
//   `${process.env.NEXT_PUBLIC_API_URL}/api/v1/auth/register`,
//   {
//     email: data.email,
//     password: data.password,
//     full_name: data.full_name
//   }
// );
//       login(response.data.user, response.data.access_token);
//       toast({
//         type: 'success',
//         title: `Account created! 🎉`,
//         message: `Welcome aboard, ${response.data.user.full_name?.split(' ')[0]}! Start your first mock interview.`,
//         duration: 5000,
//       });
//       router.push('/');
//     } catch (error) {
//       setErrorMsg(error.response?.data?.detail || 'Registration failed. Please try again.');
//     } finally {
//       setIsLoading(false);
//     }
//   };


const onSubmit = async (data) => {
  setIsLoading(true);
  setErrorMsg('');

  try {
    const response = await axios.post(
      `${process.env.NEXT_PUBLIC_API_URL}/api/v1/auth/register`,
      {
        email: data.email,
        password: data.password,
        full_name: data.full_name
      }
    );

    login(response.data.user, response.data.access_token);

    toast({
      type: 'success',
      title: `Account created! 🎉`,
      message: `Welcome aboard, ${
        response.data.user.full_name?.split(' ')[0]
      }! Start your first mock interview.`,
      duration: 5000,
    });

    router.push('/');

  } catch (error) {
    console.warn('Registration error:', error.response?.data?.detail || error.message);

    setErrorMsg(
      error.response?.data?.detail ||
      'Registration failed. Please try again.'
    );

  } finally {
    setIsLoading(false);
  }
};

  const features = ['AI-powered mock interviews', 'ATS resume scoring', 'Real-time feedback'];

  return (
    <div className="min-h-[90vh] flex items-center justify-center py-12">
      <div className="w-full max-w-md">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="glass p-8 rounded-3xl shadow-2xl shadow-black/50 border border-white/10"
        >
          {/* Header */}
          <div className="text-center mb-8">
            <motion.div
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.1 }}
              className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-purple-600 to-pink-600 shadow-xl shadow-purple-500/30 mb-5"
            >
              <UserPlus size={30} className="text-white" />
            </motion.div>
            <h1 className="text-2xl font-bold text-white mb-2">Create your account</h1>
            <p className="text-slate-400 text-sm">Start mastering interviews with AI today</p>

            {/* Features */}
            <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 mt-4">
              {features.map((f) => (
                <span key={f} className="flex items-center gap-1 text-xs text-emerald-400">
                  <CheckCircle size={12} /> {f}
                </span>
              ))}
            </div>
          </div>

          {errorMsg && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              className="mb-5 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm">
              ⚠️ {errorMsg}
            </motion.div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {/* Name */}
            <div>
              <label className="label">Full Name</label>
              <input {...register('full_name', { required: 'Name is required' })}
                type="text" className="input-field" placeholder="John Doe" />
              {errors.full_name && <p className="mt-1.5 text-xs text-rose-400">{errors.full_name.message}</p>}
            </div>

            {/* Email */}
            <div>
              <label className="label">Email Address</label>
              <input {...register('email', {
                required: 'Email is required',
                pattern: { value: /^\S+@\S+\.\S+$/, message: 'Invalid email address' }
              })}
                type="email" className="input-field" placeholder="you@example.com" />
              {errors.email && <p className="mt-1.5 text-xs text-rose-400">{errors.email.message}</p>}
            </div>

            {/* Password */}
            <div>
              <label className="label">Password</label>
              <div className="relative">
                <input {...register('password', {
                  required: 'Password is required',
                  minLength: { value: 6, message: 'Minimum 6 characters' }
                })}
                  type={showPassword ? 'text' : 'password'}
                  className="input-field pr-11"
                  placeholder="Create a strong password"
                />
                <button type="button" onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors">
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {/* Strength Bar */}
              {password && (
                <div className="mt-2 space-y-1">
                  <div className="flex gap-1">
                    {[1, 2, 3, 4].map((i) => (
                      <div key={i} className={`h-1 flex-1 rounded-full transition-all duration-300 ${i <= strength ? strengthColor : 'bg-slate-700'}`} />
                    ))}
                  </div>
                  <p className={`text-xs ${['', 'text-rose-400', 'text-amber-400', 'text-blue-400', 'text-emerald-400'][strength]}`}>
                    {strengthLabel} password
                  </p>
                </div>
              )}
              {errors.password && <p className="mt-1.5 text-xs text-rose-400">{errors.password.message}</p>}
            </div>

            <button type="submit" disabled={isLoading} className="btn-primary w-full mt-2">
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  Create Account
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
                <span className="px-2 bg-slate-800 text-slate-400">Or register with</span>
              </div>
            </div>

            <button
              type="button"
              onClick={async () => {
                const { supabase } = await import('../../lib/supabaseClient');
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
              Already have an account?{' '}
              <Link href="/login" className="text-indigo-400 hover:text-indigo-300 font-semibold transition-colors">
                Sign in
              </Link>
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
