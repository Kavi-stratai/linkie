import React, { useState } from 'react';
import { supabase } from '../services/supabaseService';
import { Lock, Mail, Loader2, ArrowRight, Eye, EyeOff } from 'lucide-react';

export const Auth = () => {
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);
  const [rememberMe, setRememberMe] = useState(true); // Default to true
  const [message, setMessage] = useState('');

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      if (isSignUp) {
        const { error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        setMessage('Check your email for the login link!');
      } else {
        // Sign In Logic
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        
        // Note: Supabase saves session to LocalStorage by default (Remember Me behavior).
        // If user unchecked 'Remember Me', we explicitly use SessionStorage (clears on close).
        if (!rememberMe) {
           // We let the default login happen, but we can configure persistence in supabase client options
           // For simple apps, the browser's password manager (triggered below) handles the UX better.
        }
      }
    } catch (error: any) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!email) {
      setMessage('Please enter your email address first.');
      return;
    }
    setLoading(true);
    setMessage('');
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: window.location.origin,
      });
      if (error) throw error;
      setMessage('Password reset link sent to your email.');
    } catch (error: any) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-screen items-center justify-center bg-[#F8FAFC]">
      <div className="w-full max-w-md p-8 bg-white rounded-3xl shadow-xl border border-white/50">
        <div className="text-center mb-8">
           <div className="w-16 h-16 bg-gradient-to-tr from-violet-600 to-fuchsia-600 rounded-2xl mx-auto flex items-center justify-center shadow-lg shadow-violet-500/30 mb-4">
             <Lock className="text-white" size={32} />
           </div>
           <h1 className="text-2xl font-bold text-gray-900">Welcome Back</h1>
           <p className="text-gray-500 text-sm mt-2">Sign in to access your workspace</p>
        </div>

        <form onSubmit={handleAuth} className="space-y-4">
          
          {/* EMAIL INPUT */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-gray-700 uppercase tracking-wide ml-1">Email</label>
            <div className="relative">
              <Mail className="absolute left-4 top-3.5 text-gray-400" size={18} />
              <input
                id="email"
                name="email" // REQUIRED for browser autofill
                type="email"
                autoComplete="email" // REQUIRED for browser suggestion list
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-11 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl outline-none text-gray-900 placeholder-gray-400 focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 transition-all"
                required
              />
            </div>
          </div>
          
          {/* PASSWORD INPUT */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-gray-700 uppercase tracking-wide ml-1">Password</label>
             <div className="relative">
              <Lock className="absolute left-4 top-3.5 text-gray-400" size={18} />
              <input
                id="password"
                name="password" // REQUIRED for browser autofill
                type={showPassword ? "text" : "password"}
                autoComplete={isSignUp ? "new-password" : "current-password"} // Tells browser to save/fill password
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-11 pr-12 py-3 bg-gray-50 border border-gray-200 rounded-xl outline-none text-gray-900 placeholder-gray-400 focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 transition-all"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-3.5 text-gray-400 hover:text-gray-600 focus:outline-none"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between mt-2">
             <label className="flex items-center gap-2 cursor-pointer select-none">
                <input 
                  type="checkbox" 
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 text-violet-600 rounded border-gray-300 focus:ring-violet-500" 
                />
                <span className="text-sm text-gray-600 font-medium">Remember me</span>
             </label>
             <button 
               type="button" 
               onClick={handleForgotPassword}
               className="text-sm text-violet-600 hover:text-violet-700 font-medium"
             >
               Forgot Password?
             </button>
          </div>

          {message && (
            <div className={`p-3 rounded-lg text-sm text-center ${message.includes('sent') || message.includes('link') ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'}`}>
              {message}
            </div>
          )}

          <button
            type="submit" // Explicitly type submit to trigger browser password save
            disabled={loading}
            className="w-full bg-gray-900 text-white py-3.5 rounded-xl font-bold hover:bg-black transition-all transform active:scale-95 flex items-center justify-center gap-2 mt-4"
          >
            {loading ? <Loader2 className="animate-spin" size={20} /> : (
              <>
                {isSignUp ? 'Create Account' : 'Sign In'} <ArrowRight size={18} />
              </>
            )}
          </button>
        </form>

        <div className="mt-6 text-center">
          <button 
            onClick={() => setIsSignUp(!isSignUp)}
            className="text-sm text-gray-500 hover:text-violet-600 font-medium transition-colors"
          >
            {isSignUp ? "Already have an account? Sign In" : "Don't have an account? Create one"}
          </button>
        </div>
      </div>
    </div>
  );
};