import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { GoogleLogin } from '@react-oauth/google';
import { Mail, Lock, LogIn, UtensilsCrossed, AlertCircle } from 'lucide-react';

const Login = () => {
  const { login, googleLogin } = useAuth();
  const navigate = useNavigate();
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [validationErrors, setValidationErrors] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setValidationErrors(null);
    setLoading(true);

    const result = await login(email, password);
    setLoading(false);

    if (result && result.success) {
      navigate('/');
    } else {
      setError(result?.message || 'Email atau kata sandi tidak cocok. Periksa kembali data Anda, atau buat akun jika belum mendaftar.');
      if (result?.errors) {
        setValidationErrors(result.errors);
      }
    }
  };

  const handleGoogleSuccess = async (credentialResponse) => {
    setError('');
    setLoading(true);
    const result = await googleLogin(credentialResponse.credential);
    setLoading(false);

    if (result && result.success) {
      navigate('/');
    } else {
      setError(result.message || 'Google Sign-In failed.');
    }
  };

  const handleGoogleError = () => {
    setError('Google Sign-In was cancelled or failed.');
  };

  return (
    <div className="min-h-screen bg-[#0b0c10] flex items-center justify-center px-4 py-6 relative overflow-hidden font-sans">
      <div
        aria-hidden="true"
        className="absolute inset-0 scale-105 bg-cover bg-center blur-sm"
        style={{
          backgroundImage:
            "url('https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=1920&q=80')",
        }}
      />
      <div aria-hidden="true" className="absolute inset-0 bg-[#0b0c10]/75" />
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-br from-orange-950/30 via-transparent to-rose-950/30" />

      {/* Main card */}
      <div className="w-full max-w-md bg-[#16171e]/85 backdrop-blur-xl border border-white/10 p-6 sm:p-7 rounded-3xl shadow-2xl relative z-10">
        
        {/* Logo and header */}
        <div className="text-center mb-5">
          <div className="inline-flex items-center justify-center p-2.5 bg-gradient-to-br from-orange-500 to-rose-500 rounded-2xl shadow-lg shadow-orange-500/20 mb-3 animate-bounce-subtle">
            <UtensilsCrossed className="w-7 h-7 text-white" />
          </div>
          <h1 className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-orange-400 via-rose-400 to-rose-500 tracking-tight">
            SmartFood AI
          </h1>
          <p className="text-gray-400 text-sm mt-1.5">Welcome back! Please sign in to your account</p>
        </div>

        {/* Global error message */}
        {error && (
          <div className="mb-4 flex items-start gap-3 bg-rose-500/10 border border-rose-500/20 p-3 rounded-xl text-rose-400 text-sm">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Credentials Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-500">
                <Mail className="w-5 h-5" />
              </span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full pl-10 pr-4 py-2.5 bg-[#1e202b]/60 border border-white/5 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-orange-500/50 focus:ring-1 focus:ring-orange-500/50 transition-all"
              />
            </div>
            {validationErrors?.email && (
              <p className="text-rose-500 text-xs mt-1">{validationErrors.email[0]}</p>
            )}
          </div>

          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider">
                Password
              </label>
            </div>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-500">
                <Lock className="w-5 h-5" />
              </span>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-4 py-2.5 bg-[#1e202b]/60 border border-white/5 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-orange-500/50 focus:ring-1 focus:ring-orange-500/50 transition-all"
              />
            </div>
            {validationErrors?.password && (
              <p className="text-rose-500 text-xs mt-1">{validationErrors.password[0]}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-gradient-to-r from-orange-500 to-rose-500 hover:from-orange-600 hover:to-rose-600 text-white font-semibold rounded-xl transition-all duration-300 transform active:scale-[0.98] shadow-lg shadow-orange-500/10 hover:shadow-orange-500/20 flex items-center justify-center gap-2"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <>
                <LogIn className="w-5 h-5" />
                Sign In
              </>
            )}
          </button>
        </form>

        {/* Divider */}
        <div className="my-5 flex items-center justify-between">
          <span className="w-1/5 border-b border-white/5" />
          <span className="text-xs text-gray-500 uppercase tracking-wider">Or continue with</span>
          <span className="w-1/5 border-b border-white/5" />
        </div>

        {/* Google OAuth Login */}
        <div className="flex justify-center w-full">
          <GoogleLogin
            onSuccess={handleGoogleSuccess}
            onError={handleGoogleError}
            useOneTap
            theme="filled_dark"
            shape="circle"
            width="100%"
          />
        </div>

        {/* Footer */}
        <p className="text-center text-gray-400 text-sm mt-6">
          Don't have an account?{' '}
          <Link
            to="/register"
            className="text-orange-400 hover:text-orange-300 font-semibold transition-colors underline decoration-orange-500/30 hover:decoration-orange-300/30"
          >
            Create Account
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Login;
