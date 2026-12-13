import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { GoogleLogin } from '@react-oauth/google';
import { User, Mail, Lock, UserPlus, UtensilsCrossed, AlertCircle, Store, ChefHat } from 'lucide-react';

const Register = () => {
  const { register, googleLogin } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [role, setRole] = useState('customer');
  const [restaurantName, setRestaurantName] = useState('');
  const [restaurantCategory, setRestaurantCategory] = useState('Japanese');
  
  const [error, setError] = useState('');
  const [validationErrors, setValidationErrors] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setValidationErrors(null);

    if (password !== passwordConfirmation) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    const result = await register(name, email, password, passwordConfirmation, role, restaurantName, restaurantCategory);
    setLoading(false);

    if (result && result.success) {
      navigate('/');
    } else {
      setError(result.message || 'Registration failed. Please check inputs.');
      if (result.errors) {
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
    <div className="min-h-screen bg-[#0b0c10] flex items-center justify-center p-4 relative overflow-hidden font-sans">
      {/* Decorative gradient glow elements */}
      <div className="absolute top-[-10%] right-[-10%] w-[50%] h-[50%] bg-gradient-to-bl from-orange-600/20 to-rose-600/0 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] left-[-10%] w-[50%] h-[50%] bg-gradient-to-tr from-rose-600/20 to-orange-600/0 rounded-full blur-[120px] pointer-events-none" />

      {/* Main card */}
      <div className="w-full max-w-md bg-[#16171e]/70 backdrop-blur-xl border border-white/5 p-8 rounded-3xl shadow-2xl relative z-10">
        
        {/* Logo and header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center p-3 bg-gradient-to-br from-orange-500 to-rose-500 rounded-2xl shadow-lg shadow-orange-500/20 mb-4 animate-bounce-subtle">
            <UtensilsCrossed className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-orange-400 via-rose-400 to-rose-500 tracking-tight">
            SmartFood AI
          </h1>
          <p className="text-gray-400 text-sm mt-2">Create an account to discover & order food</p>
        </div>

        {/* Global error message */}
        {error && (
          <div className="mb-6 flex items-start gap-3 bg-rose-500/10 border border-rose-500/20 p-4 rounded-xl text-rose-400 text-sm">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Role Selector Tabs */}
        <div className="flex bg-[#1e202b]/60 p-1.5 rounded-2xl border border-white/5 mb-5">
          <button
            type="button"
            onClick={() => setRole('customer')}
            className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
              role === 'customer'
                ? 'bg-gradient-to-r from-orange-500 to-rose-500 text-white shadow-lg shadow-orange-500/10'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <User className="w-4 h-4" />
            Customer
          </button>
          <button
            type="button"
            onClick={() => setRole('restaurant')}
            className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
              role === 'restaurant'
                ? 'bg-gradient-to-r from-orange-500 to-rose-500 text-white shadow-lg shadow-orange-500/10'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <Store className="w-4 h-4" />
            Restaurant Owner
          </button>
        </div>

        {/* Registration Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
              Full Name
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-500">
                <User className="w-5 h-5" />
              </span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="John Doe"
                className="w-full pl-10 pr-4 py-2.5 bg-[#1e202b]/60 border border-white/5 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-orange-500/50 focus:ring-1 focus:ring-orange-500/50 transition-all"
              />
            </div>
            {validationErrors?.name && (
              <p className="text-rose-500 text-xs mt-1">{validationErrors.name[0]}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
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
                placeholder="john@example.com"
                className="w-full pl-10 pr-4 py-2.5 bg-[#1e202b]/60 border border-white/5 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-orange-500/50 focus:ring-1 focus:ring-orange-500/50 transition-all"
              />
            </div>
            {validationErrors?.email && (
              <p className="text-rose-500 text-xs mt-1">{validationErrors.email[0]}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
              Password
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-500">
                <Lock className="w-5 h-5" />
              </span>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="w-full pl-10 pr-4 py-2.5 bg-[#1e202b]/60 border border-white/5 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-orange-500/50 focus:ring-1 focus:ring-orange-500/50 transition-all"
              />
            </div>
            {validationErrors?.password && (
              <p className="text-rose-500 text-xs mt-1">{validationErrors.password[0]}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
              Confirm Password
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-500">
                <Lock className="w-5 h-5" />
              </span>
              <input
                type="password"
                required
                value={passwordConfirmation}
                onChange={(e) => setPasswordConfirmation(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-4 py-2.5 bg-[#1e202b]/60 border border-white/5 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-orange-500/50 focus:ring-1 focus:ring-orange-500/50 transition-all"
              />
            </div>
          </div>

          {/* Conditional Restaurant Fields */}
          {role === 'restaurant' && (
            <div className="space-y-4 pt-4 border-t border-white/5 mt-4">
              <h3 className="text-xs font-bold text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-rose-400 uppercase tracking-widest animate-pulse">
                Restaurant Details
              </h3>
              
              <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
                  Restaurant Name
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-500">
                    <Store className="w-5 h-5" />
                  </span>
                  <input
                    type="text"
                    required
                    value={restaurantName}
                    onChange={(e) => setRestaurantName(e.target.value)}
                    placeholder="e.g. Sushi Master"
                    className="w-full pl-10 pr-4 py-2.5 bg-[#1e202b]/60 border border-white/5 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-orange-500/50 focus:ring-1 focus:ring-orange-500/50 transition-all"
                  />
                </div>
                {validationErrors?.restaurant_name && (
                  <p className="text-rose-500 text-xs mt-1">{validationErrors.restaurant_name[0]}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
                  Cuisine Category
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-500">
                    <ChefHat className="w-5 h-5" />
                  </span>
                  <select
                    value={restaurantCategory}
                    onChange={(e) => setRestaurantCategory(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-[#1e202b]/60 border border-white/5 rounded-xl text-white focus:outline-none focus:border-orange-500/50 focus:ring-1 focus:ring-orange-500/50 transition-all appearance-none"
                  >
                    <option value="Japanese" className="bg-[#16171e]">Japanese</option>
                    <option value="Italian" className="bg-[#16171e]">Italian</option>
                    <option value="Burgers" className="bg-[#16171e]">Burgers</option>
                    <option value="Healthy" className="bg-[#16171e]">Healthy</option>
                    <option value="Indian" className="bg-[#16171e]">Indian</option>
                    <option value="Desserts" className="bg-[#16171e]">Desserts</option>
                    <option value="Chinese" className="bg-[#16171e]">Chinese</option>
                    <option value="Mexican" className="bg-[#16171e]">Mexican</option>
                    <option value="Indonesian" className="bg-[#16171e]">Indonesian</option>
                  </select>
                </div>
                {validationErrors?.restaurant_category && (
                  <p className="text-rose-500 text-xs mt-1">{validationErrors.restaurant_category[0]}</p>
                )}
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 py-3.5 bg-gradient-to-r from-orange-500 to-rose-500 hover:from-orange-600 hover:to-rose-600 text-white font-semibold rounded-xl transition-all duration-300 transform active:scale-[0.98] shadow-lg shadow-orange-500/10 hover:shadow-orange-500/20 flex items-center justify-center gap-2"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <>
                <UserPlus className="w-5 h-5" />
                Sign Up
              </>
            )}
          </button>
        </form>

        {/* Divider */}
        <div className="my-6 flex items-center justify-between">
          <span className="w-1/5 border-b border-white/5" />
          <span className="text-xs text-gray-500 uppercase tracking-wider">Or register with</span>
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
        <p className="text-center text-gray-400 text-sm mt-8">
          Already have an account?{' '}
          <Link
            to="/login"
            className="text-orange-400 hover:text-orange-300 font-semibold transition-colors underline decoration-orange-500/30 hover:decoration-orange-300/30"
          >
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Register;
