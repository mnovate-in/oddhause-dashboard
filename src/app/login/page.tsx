'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { 
  Lock, 
  Mail, 
  Eye, 
  EyeOff, 
  AlertCircle, 
  CheckCircle2, 
  ArrowRight, 
  Loader2, 
  ShieldCheck,
  KeyRound,
  X
} from 'lucide-react';
import oddhauseLogo from '@/lib/OddHause_WhiteBg-removebg-preview.png';
import { useAgency } from '@/context/AgencyContext';

export default function LoginPage() {
  const router = useRouter();
  const { login, isAuthenticated, resetPasswordForEmail } = useAgency();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberEmail, setRememberEmail] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Forgot password modal state
  const [isForgotModalOpen, setIsForgotModalOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [isForgotLoading, setIsForgotLoading] = useState(false);
  const [forgotFeedback, setForgotFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Load remembered email on mount
  useEffect(() => {
    const savedEmail = localStorage.getItem('oddhause_saved_email');
    if (savedEmail) {
      setEmail(savedEmail);
      setRememberEmail(true);
    }
  }, []);

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      router.push('/');
    }
  }, [isAuthenticated, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    if (!email.trim() || !password) {
      setErrorMessage('Please enter both your email address and password.');
      return;
    }

    setIsLoading(true);

    try {
      const result = await login(email.trim(), password);

      if (!result.success) {
        setErrorMessage(result.error || 'Invalid corporate credentials. Please check and try again.');
        setIsLoading(false);
        return;
      }

      // Handle remember email
      if (rememberEmail) {
        localStorage.setItem('oddhause_saved_email', email.trim().toLowerCase());
      } else {
        localStorage.removeItem('oddhause_saved_email');
      }

      // Successful login -> Navigate to Dashboard
      router.push('/');
    } catch (err: any) {
      setErrorMessage(err.message || 'An unexpected error occurred during login. Please try again.');
      setIsLoading(false);
    }
  };

  const handleForgotPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotFeedback(null);

    if (!forgotEmail.trim()) {
      setForgotFeedback({ type: 'error', message: 'Please provide your account email address.' });
      return;
    }

    setIsForgotLoading(true);

    try {
      const result = await resetPasswordForEmail(forgotEmail.trim());
      if (result.success) {
        setForgotFeedback({
          type: 'success',
          message: `If an account exists for ${forgotEmail.trim()}, a password reset instruction has been dispatched.`
        });
      } else {
        setForgotFeedback({
          type: 'error',
          message: result.error || 'Failed to dispatch reset email. Please contact your Super Administrator.'
        });
      }
    } catch (err: any) {
      setForgotFeedback({ type: 'error', message: err.message || 'Error requesting password reset.' });
    } finally {
      setIsForgotLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F4F5] flex flex-col justify-center items-center p-4 sm:p-6 select-none">
      {/* Container */}
      <div className="w-full max-w-[420px] bg-white border border-[#E5E5E5] rounded-lg shadow-sm p-6 sm:p-8 space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-3">
          <div className="flex justify-center items-center">
            <Image 
              src={oddhauseLogo} 
              alt="ODDHAUSE OS" 
              width={180} 
              height={48} 
              className="h-10 w-auto object-contain"
              priority
            />
          </div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-medium bg-[#FAFAFA] text-[#525252] border border-[#E5E5E5]">
            <ShieldCheck size={12} className="text-[#171717]" />
            ENTERPRISE CRM PORTAL
          </div>
          <div>
            <h1 className="text-base font-bold text-[#171717] tracking-tight">Sign in to your account</h1>
            <p className="text-xs text-[#737373] mt-0.5">
              Enter your corporate credentials to access ODDHAUSE OS.
            </p>
          </div>
        </div>

        {/* Error Notification Banner */}
        {errorMessage && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded text-xs text-rose-800 flex items-start gap-2 animate-in fade-in">
            <AlertCircle size={15} className="text-rose-600 flex-shrink-0 mt-0.5" />
            <div className="flex-1 font-medium leading-relaxed">{errorMessage}</div>
          </div>
        )}

        {/* Success Notification Banner */}
        {successMessage && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded text-xs text-emerald-800 flex items-start gap-2 animate-in fade-in">
            <CheckCircle2 size={15} className="text-emerald-600 flex-shrink-0 mt-0.5" />
            <div className="flex-1 font-medium leading-relaxed">{successMessage}</div>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Email Field */}
          <div className="space-y-1">
            <label className="block text-xs font-medium text-[#171717]">Corporate Email</label>
            <div className="relative">
              <Mail size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#A3A3A3]" />
              <input
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@oddhause.com"
                className="w-full pl-9 pr-3 py-2 bg-[#FAFAFA] border border-[#E5E5E5] rounded text-xs text-[#171717] placeholder-[#A3A3A3] focus:outline-none focus:border-[#171717] focus:bg-white transition-colors"
              />
            </div>
          </div>

          {/* Password Field */}
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-medium text-[#171717]">Password</label>
              <button
                type="button"
                onClick={() => {
                  setForgotEmail(email);
                  setForgotFeedback(null);
                  setIsForgotModalOpen(true);
                }}
                className="text-[11px] text-[#737373] hover:text-[#171717] transition-colors"
              >
                Forgot password?
              </button>
            </div>
            <div className="relative">
              <Lock size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#A3A3A3]" />
              <input
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full pl-9 pr-9 py-2 bg-[#FAFAFA] border border-[#E5E5E5] rounded text-xs text-[#171717] placeholder-[#A3A3A3] focus:outline-none focus:border-[#171717] focus:bg-white transition-colors font-mono"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A3A3A3] hover:text-[#171717]"
                tabIndex={-1}
              >
                {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            </div>
          </div>

          {/* Remember Me */}
          <div className="flex items-center justify-between pt-1">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={rememberEmail}
                onChange={(e) => setRememberEmail(e.target.checked)}
                className="rounded border-[#E5E5E5] text-[#171717] focus:ring-0 w-3.5 h-3.5"
              />
              <span className="text-xs text-[#737373]">Remember my corporate email</span>
            </label>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-2.5 px-4 bg-[#171717] hover:bg-black text-white text-xs font-semibold rounded transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
          >
            {isLoading ? (
              <>
                <Loader2 size={14} className="animate-spin text-white" />
                <span>Authenticating...</span>
              </>
            ) : (
              <>
                <span>Sign In to Dashboard</span>
                <ArrowRight size={13} />
              </>
            )}
          </button>
        </form>

        {/* Institutional RBAC Notice */}
        <div className="pt-3 border-t border-[#F4F4F5] text-[11px] text-[#A3A3A3] text-center space-y-1">
          <p>Super Admin • Chair Members • Operational Staff</p>
          <p className="text-[10px]">ODDHAUSE OS Security Protocol v2.5</p>
        </div>
      </div>

      {/* Forgot Password Modal */}
      {isForgotModalOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-[1px] z-50 flex items-center justify-center p-4">
          <div 
            className="w-full max-w-md bg-white border border-[#E5E5E5] rounded-lg shadow-xl p-5 space-y-4 animate-in fade-in zoom-in-95"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#E5E5E5]">
              <div className="flex items-center gap-2">
                <KeyRound size={16} className="text-[#171717]" />
                <h3 className="text-xs font-bold text-[#171717]">Reset Account Password</h3>
              </div>
              <button
                onClick={() => setIsForgotModalOpen(false)}
                className="text-[#737373] hover:text-[#171717] p-1"
              >
                <X size={14} />
              </button>
            </div>

            <p className="text-xs text-[#737373]">
              Enter your registered corporate email. A verified password recovery token will be dispatched to your inbox.
            </p>

            {forgotFeedback && (
              <div className={`p-2.5 rounded text-xs border ${
                forgotFeedback.type === 'success' 
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800' 
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}>
                {forgotFeedback.message}
              </div>
            )}

            <form onSubmit={handleForgotPasswordSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-[#171717] mb-1">Corporate Email Address</label>
                <input
                  type="email"
                  required
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  placeholder="name@oddhause.com"
                  className="w-full px-3 py-1.5 bg-[#FAFAFA] border border-[#E5E5E5] rounded text-xs text-[#171717] focus:outline-none focus:border-[#171717]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsForgotModalOpen(false)}
                  className="px-3 py-1.5 text-xs text-[#737373] hover:bg-[#F4F4F5] rounded"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isForgotLoading}
                  className="px-3 py-1.5 bg-[#171717] hover:bg-black text-white text-xs font-medium rounded flex items-center gap-1.5 disabled:opacity-50"
                >
                  {isForgotLoading ? (
                    <>
                      <Loader2 size={12} className="animate-spin" />
                      <span>Sending...</span>
                    </>
                  ) : (
                    <span>Send Reset Instructions</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

