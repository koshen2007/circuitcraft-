import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  KeyRound,
  Lock,
  Mail,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  User as UserIcon,
  X,
} from 'lucide-react';
import {
  formatSupabaseAuthError,
  resendSignupConfirmation,
  sendMagicLinkEmail,
  sendPasswordReset,
  signInWithEmailPassword,
  signUpWithEmailPassword,
  updateCloudPassword,
  verifyEmailOtpToken,
} from '../supabase';
import type { LanguageCode } from '../types/hardware';

export type AuthModalMode =
  | 'signin'
  | 'signup'
  | 'magiclink'
  | 'forgot'
  | 'confirm_pending'
  | 'recovery';

interface AuthModalProps {
  open: boolean;
  initialMode?: AuthModalMode;
  lang: LanguageCode;
  onClose: () => void;
  onAuthenticated: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  open,
  initialMode = 'signin',
  lang,
  onClose,
  onAuthenticated,
}) => {
  const isHi = lang === 'hinglish' || lang === 'hi' || lang === 'ur' || lang === 'mr' || lang === 'gu';

  const [mode, setMode] = useState<AuthModalMode>(initialMode);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setMode(initialMode);
      setErrorMsg(null);
      setInfoMsg(null);
    }
  }, [open, initialMode]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const switchMode = (nextMode: AuthModalMode) => {
    setMode(nextMode);
    setErrorMsg(null);
    setInfoMsg(null);
  };

  const handleSignInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setErrorMsg(null);
    setInfoMsg(null);
    setBusy(true);
    try {
      await signInWithEmailPassword(email, password);
      onAuthenticated();
      onClose();
    } catch (err) {
      setErrorMsg(formatSupabaseAuthError(err, isHi));
    } finally {
      setBusy(false);
    }
  };

  const handleSignUpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setErrorMsg(null);
    setInfoMsg(null);
    if (password.length < 6) {
      setErrorMsg(
        isHi ? 'Password kam se kam 6 characters ka rakho.' : 'Password must be at least 6 characters.',
      );
      return;
    }
    setBusy(true);
    try {
      const res = await signUpWithEmailPassword(email, password, displayName);
      if (!res.needsEmailConfirmation) {
        onAuthenticated();
        onClose();
        return;
      }
      setMode('confirm_pending');
      setInfoMsg(
        isHi
          ? `${email.trim()} par verification email bhej diya hai! Inbox/Spam check karo.`
          : `Confirmation email sent to ${email.trim()}. Check your Inbox or Spam folder.`,
      );
    } catch (err) {
      setErrorMsg(formatSupabaseAuthError(err, isHi));
    } finally {
      setBusy(false);
    }
  };

  const handleMagicLinkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setErrorMsg(null);
    setInfoMsg(null);
    setBusy(true);
    try {
      await sendMagicLinkEmail(email);
      setInfoMsg(
        isHi
          ? `Magic Link ${email.trim()} par bhej diya hai! Apni email me link click karo (ya OTP code niche enter karo).`
          : `Login link sent to ${email.trim()}! Click the link in your email or enter your 6-digit code below.`,
      );
    } catch (err) {
      setErrorMsg(formatSupabaseAuthError(err, isHi));
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || !otpCode.trim()) return;
    setErrorMsg(null);
    setInfoMsg(null);
    setBusy(true);
    try {
      await verifyEmailOtpToken(email, otpCode, mode === 'confirm_pending' ? 'signup' : 'email');
      onAuthenticated();
      onClose();
    } catch (err) {
      setErrorMsg(formatSupabaseAuthError(err, isHi));
    } finally {
      setBusy(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setErrorMsg(null);
    setInfoMsg(null);
    setBusy(true);
    try {
      await sendPasswordReset(email);
      setInfoMsg(
        isHi
          ? 'Password reset link email par bhej diya hai! Link kholne par naya password set karne ka option aa jayega.'
          : 'Password reset email sent! Open the link in your inbox to choose a new password.',
      );
    } catch (err) {
      setErrorMsg(formatSupabaseAuthError(err, isHi));
    } finally {
      setBusy(false);
    }
  };

  const handleRecoverySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setErrorMsg(null);
    setInfoMsg(null);
    if (newPassword.length < 6) {
      setErrorMsg(
        isHi ? 'Naya password kam se kam 6 characters ka rakho.' : 'New password must be at least 6 characters.',
      );
      return;
    }
    setBusy(true);
    try {
      await updateCloudPassword(newPassword);
      setInfoMsg(isHi ? 'Password update ho gaya!' : 'Password updated!');
      onAuthenticated();
      onClose();
    } catch (err) {
      setErrorMsg(formatSupabaseAuthError(err, isHi));
    } finally {
      setBusy(false);
    }
  };

  const handleResendConfirmation = async () => {
    if (busy || !email.trim()) return;
    setErrorMsg(null);
    setInfoMsg(null);
    setBusy(true);
    try {
      await resendSignupConfirmation(email);
      setInfoMsg(
        isHi ? 'Naya verification email bhej diya hai!' : 'Fresh confirmation email sent!',
      );
    } catch (err) {
      setErrorMsg(formatSupabaseAuthError(err, isHi));
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmAndSignIn = async () => {
    if (busy || !email.trim() || !password) return;
    setErrorMsg(null);
    setInfoMsg(null);
    setBusy(true);
    try {
      await signInWithEmailPassword(email, password);
      onAuthenticated();
      onClose();
    } catch (err) {
      setErrorMsg(formatSupabaseAuthError(err, isHi));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      data-testid="auth-modal-backdrop"
      className="fixed inset-0 z-50 bg-[#07080A]/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        data-testid="auth-modal"
        className="w-full max-w-md rounded-3xl bg-white dark:bg-[#0E1015] border border-[#DDD4C4] dark:border-[#232833] shadow-2xl overflow-hidden text-[#0F2143] dark:text-[#F5F2EB]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#EFE8DB] dark:border-[#1E232E] flex items-center justify-between bg-[#FAF7F1] dark:bg-[#111520]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-[#EBF2FE] dark:bg-[#15243E] text-[#1E56C5] dark:text-[#5294FF] flex items-center justify-center">
              <Cloud className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-serif text-lg font-semibold leading-tight">
                {mode === 'signup'
                  ? isHi
                    ? 'Cloud Account Banao'
                    : 'Create Cloud Account'
                  : mode === 'magiclink'
                    ? isHi
                      ? 'Passwordless Login'
                      : 'Magic Link Sign In'
                    : mode === 'confirm_pending'
                      ? isHi
                        ? 'Email Verify Karo'
                        : 'Verify Your Email'
                      : mode === 'forgot'
                        ? isHi
                          ? 'Password Reset Karo'
                          : 'Reset Password'
                        : mode === 'recovery'
                          ? isHi
                            ? 'Naya Password Set Karo'
                            : 'Set New Password'
                          : isHi
                            ? 'CircuitCraft Cloud Login'
                            : 'CircuitCraft Cloud Sign In'}
              </h2>
              <p className="text-[11px] font-mono text-[#62738E] dark:text-[#8A94A8]">
                Powered by Supabase Postgres & RLS
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="auth-modal-close"
            onClick={onClose}
            aria-label="Close sign in dialog"
            className="p-1.5 rounded-full hover:bg-[#EFE8DB] dark:hover:bg-[#1E232E] text-[#62738E] dark:text-[#9BA4B5]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {/* Primary Mode Tabs */}
          {(mode === 'signin' || mode === 'signup' || mode === 'magiclink') && (
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-[#F4EFE6] dark:bg-[#141822]">
              <button
                type="button"
                data-testid="auth-tab-signin"
                onClick={() => switchMode('signin')}
                className={`py-2 rounded-xl text-xs font-semibold transition-all ${
                  mode === 'signin'
                    ? 'bg-white dark:bg-[#0B0E15] text-[#0F2143] dark:text-[#F5F2EB] shadow-sm'
                    : 'text-[#62738E] dark:text-[#8A94A8] hover:text-[#0F2143] dark:hover:text-white'
                }`}
              >
                {isHi ? 'Sign In' : 'Sign In'}
              </button>
              <button
                type="button"
                data-testid="auth-tab-signup"
                onClick={() => switchMode('signup')}
                className={`py-2 rounded-xl text-xs font-semibold transition-all ${
                  mode === 'signup'
                    ? 'bg-white dark:bg-[#0B0E15] text-[#0F2143] dark:text-[#F5F2EB] shadow-sm'
                    : 'text-[#62738E] dark:text-[#8A94A8] hover:text-[#0F2143] dark:hover:text-white'
                }`}
              >
                {isHi ? 'Sign Up' : 'Create Account'}
              </button>
              <button
                type="button"
                data-testid="auth-tab-magiclink"
                onClick={() => switchMode('magiclink')}
                className={`py-2 rounded-xl text-xs font-semibold transition-all ${
                  mode === 'magiclink'
                    ? 'bg-white dark:bg-[#0B0E15] text-[#0F2143] dark:text-[#F5F2EB] shadow-sm'
                    : 'text-[#62738E] dark:text-[#8A94A8] hover:text-[#0F2143] dark:hover:text-white'
                }`}
              >
                {isHi ? 'Magic Link' : 'Email Link'}
              </button>
            </div>
          )}

          {/* Error / Info Alerts */}
          {errorMsg && (
            <div
              data-testid="auth-modal-error"
              className="rounded-2xl bg-[#FDF2F4] dark:bg-[#2A1219] border border-[#F3C6CE] dark:border-[#4C1D29] px-3.5 py-2.5 text-xs leading-relaxed text-[#C53045] dark:text-[#F88392]"
            >
              {errorMsg}
            </div>
          )}

          {infoMsg && (
            <div
              data-testid="auth-modal-info"
              className="rounded-2xl bg-[#E5F4EE] dark:bg-[#112A20] border border-[#B6E2CF] dark:border-[#1E4B39] px-3.5 py-2.5 text-xs leading-relaxed text-[#0E7D56] dark:text-[#26C485] flex items-start gap-2"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{infoMsg}</span>
            </div>
          )}

          {/* Mode: Sign In */}
          {mode === 'signin' && (
            <form onSubmit={(e) => void handleSignInSubmit(e)} className="space-y-3.5">
              <div>
                <label className="block text-[11px] font-semibold text-[#4D5E78] dark:text-[#9BA4B5] mb-1">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#7C8BA1] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    data-testid="auth-email-input"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#FAF7F1] dark:bg-[#141822] border border-[#DDD4C4] dark:border-[#262C3A] text-sm focus:outline-none focus:ring-2 focus:ring-[#1E56C5]/40 dark:focus:ring-[#5294FF]/40"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] font-semibold text-[#4D5E78] dark:text-[#9BA4B5]">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => switchMode('forgot')}
                    className="text-[11px] font-medium text-[#1E56C5] dark:text-[#5294FF] hover:underline"
                  >
                    {isHi ? 'Password bhool gaye?' : 'Forgot password?'}
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#7C8BA1] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    data-testid="auth-password-input"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#FAF7F1] dark:bg-[#141822] border border-[#DDD4C4] dark:border-[#262C3A] text-sm focus:outline-none focus:ring-2 focus:ring-[#1E56C5]/40 dark:focus:ring-[#5294FF]/40"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={busy}
                data-testid="auth-submit-btn"
                className="w-full py-2.5 rounded-full bg-[#0F2143] hover:bg-[#17305F] dark:bg-[#5294FF] dark:hover:bg-[#6CA6FF] text-[#FAF7F1] dark:text-[#07080A] text-sm font-semibold transition-colors disabled:opacity-60"
              >
                {busy ? (isHi ? 'Signing In...' : 'Signing In...') : isHi ? 'Sign In & Sync Cloud' : 'Sign In & Sync Cloud'}
              </button>
            </form>
          )}

          {/* Mode: Create Account */}
          {mode === 'signup' && (
            <form onSubmit={(e) => void handleSignUpSubmit(e)} className="space-y-3.5">
              <div>
                <label className="block text-[11px] font-semibold text-[#4D5E78] dark:text-[#9BA4B5] mb-1">
                  {isHi ? 'Aapka Naam (Display Name)' : 'Maker Name'}
                </label>
                <div className="relative">
                  <UserIcon className="w-4 h-4 text-[#7C8BA1] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    maxLength={80}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="e.g. Aarav / Koshen"
                    data-testid="auth-name-input"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#FAF7F1] dark:bg-[#141822] border border-[#DDD4C4] dark:border-[#262C3A] text-sm focus:outline-none focus:ring-2 focus:ring-[#1E56C5]/40 dark:focus:ring-[#5294FF]/40"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#4D5E78] dark:text-[#9BA4B5] mb-1">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#7C8BA1] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    data-testid="auth-email-input"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#FAF7F1] dark:bg-[#141822] border border-[#DDD4C4] dark:border-[#262C3A] text-sm focus:outline-none focus:ring-2 focus:ring-[#1E56C5]/40 dark:focus:ring-[#5294FF]/40"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#4D5E78] dark:text-[#9BA4B5] mb-1">
                  {isHi ? 'Password (min 6 characters)' : 'Password (min 6 characters)'}
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#7C8BA1] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    data-testid="auth-password-input"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#FAF7F1] dark:bg-[#141822] border border-[#DDD4C4] dark:border-[#262C3A] text-sm focus:outline-none focus:ring-2 focus:ring-[#1E56C5]/40 dark:focus:ring-[#5294FF]/40"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={busy}
                data-testid="auth-submit-btn"
                className="w-full py-2.5 rounded-full bg-[#0F2143] hover:bg-[#17305F] dark:bg-[#5294FF] dark:hover:bg-[#6CA6FF] text-[#FAF7F1] dark:text-[#07080A] text-sm font-semibold transition-colors disabled:opacity-60"
              >
                {busy
                  ? isHi
                    ? 'Creating Account...'
                    : 'Creating Account...'
                  : isHi
                    ? 'Create Cloud Account'
                    : 'Create Cloud Account'}
              </button>
            </form>
          )}

          {/* Mode: Magic Link / OTP */}
          {mode === 'magiclink' && (
            <div className="space-y-3.5">
              <form onSubmit={(e) => void handleMagicLinkSubmit(e)} className="space-y-3">
                <div>
                  <label className="block text-[11px] font-semibold text-[#4D5E78] dark:text-[#9BA4B5] mb-1">
                    Email Address
                  </label>
                  <div className="relative">
                    <Sparkles className="w-4 h-4 text-[#7C8BA1] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      data-testid="auth-email-input"
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#FAF7F1] dark:bg-[#141822] border border-[#DDD4C4] dark:border-[#262C3A] text-sm focus:outline-none focus:ring-2 focus:ring-[#1E56C5]/40 dark:focus:ring-[#5294FF]/40"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-2.5 rounded-full bg-[#0F2143] hover:bg-[#17305F] dark:bg-[#5294FF] dark:hover:bg-[#6CA6FF] text-[#FAF7F1] dark:text-[#07080A] text-sm font-semibold transition-colors disabled:opacity-60"
                >
                  {busy
                    ? isHi
                      ? 'Sending Link...'
                      : 'Sending...'
                    : isHi
                      ? 'Send Magic Login Link'
                      : 'Send Magic Login Link'}
                </button>
              </form>

              {infoMsg && (
                <form onSubmit={(e) => void handleVerifyOtp(e)} className="pt-2 border-t border-[#EFE8DB] dark:border-[#1E232E] space-y-2">
                  <label className="block text-[11px] font-medium text-[#4D5E78] dark:text-[#9BA4B5]">
                    {isHi ? 'Ya 6-digit email code (agar aaya ho):' : 'Or enter 6-digit email code (if shown):'}
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={8}
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value)}
                      placeholder="123456"
                      className="flex-1 px-3 py-2 rounded-xl bg-[#FAF7F1] dark:bg-[#141822] border border-[#DDD4C4] dark:border-[#262C3A] text-sm font-mono"
                    />
                    <button
                      type="submit"
                      disabled={busy || !otpCode.trim()}
                      className="px-4 py-2 rounded-xl bg-[#0E7D56] text-white text-xs font-semibold disabled:opacity-50"
                    >
                      Verify
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* Mode: Email Confirmation Pending */}
          {mode === 'confirm_pending' && (
            <div className="space-y-3.5">
              <p className="text-xs leading-relaxed text-[#4D5E78] dark:text-[#9BA4B5]">
                {isHi
                  ? '1. Apne email inbox (ya Spam folder) me Supabase verification link click karo. 2. Link confirm hone ke baad niche "I Confirmed — Sign In" dabao — aapka cloud account turant sync ho jayega!'
                  : '1. Click the verification link in your inbox (or spam folder). 2. Even if that tab redirects elsewhere after confirming, click "I Confirmed — Sign In Now" below to connect your Cloud account immediately.'}
              </p>

              <div className="flex flex-col gap-2">
                {password && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleConfirmAndSignIn()}
                    className="w-full py-2.5 rounded-full bg-[#0E7D56] hover:bg-[#0B6646] text-white text-sm font-semibold transition-colors disabled:opacity-60"
                  >
                    {isHi ? 'Maine Verify Kar Liya — Sign In Karo' : 'I Confirmed — Sign In Now'}
                  </button>
                )}

                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleResendConfirmation()}
                  className="w-full py-2 rounded-full bg-[#F4EFE6] dark:bg-[#141822] hover:bg-[#EAE2D3] dark:hover:bg-[#1E2332] text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>{isHi ? 'Verification Email Dobara Bhejo' : 'Resend Verification Email'}</span>
                </button>
              </div>

              <form onSubmit={(e) => void handleVerifyOtp(e)} className="pt-2 border-t border-[#EFE8DB] dark:border-[#1E232E] space-y-2">
                <label className="block text-[11px] font-medium text-[#4D5E78] dark:text-[#9BA4B5]">
                  {isHi ? 'Ya email me mila 6-digit code daalein:' : 'Or enter 6-digit code from email:'}
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={8}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    placeholder="123456"
                    className="flex-1 px-3 py-2 rounded-xl bg-[#FAF7F1] dark:bg-[#141822] border border-[#DDD4C4] dark:border-[#262C3A] text-sm font-mono"
                  />
                  <button
                    type="submit"
                    disabled={busy || !otpCode.trim()}
                    className="px-4 py-2 rounded-xl bg-[#0F2143] dark:bg-[#5294FF] text-white dark:text-[#07080A] text-xs font-semibold disabled:opacity-50"
                  >
                    Verify
                  </button>
                </div>
              </form>

              <button
                type="button"
                onClick={() => switchMode('signin')}
                className="w-full text-center text-xs font-medium text-[#1E56C5] dark:text-[#5294FF] hover:underline"
              >
                {isHi ? '← Sign In page par wapas jaao' : '← Back to Sign In'}
              </button>
            </div>
          )}

          {/* Mode: Forgot Password */}
          {mode === 'forgot' && (
            <form onSubmit={(e) => void handleForgotSubmit(e)} className="space-y-3.5">
              <div>
                <label className="block text-[11px] font-semibold text-[#4D5E78] dark:text-[#9BA4B5] mb-1">
                  Account Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#7C8BA1] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#FAF7F1] dark:bg-[#141822] border border-[#DDD4C4] dark:border-[#262C3A] text-sm focus:outline-none focus:ring-2 focus:ring-[#1E56C5]/40 dark:focus:ring-[#5294FF]/40"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 rounded-full bg-[#0F2143] hover:bg-[#17305F] dark:bg-[#5294FF] dark:hover:bg-[#6CA6FF] text-[#FAF7F1] dark:text-[#07080A] text-sm font-semibold transition-colors disabled:opacity-60"
              >
                {busy
                  ? isHi
                    ? 'Sending Reset Email...'
                    : 'Sending...'
                  : isHi
                    ? 'Send Password Reset Email'
                    : 'Send Reset Email'}
              </button>
              <button
                type="button"
                onClick={() => switchMode('signin')}
                className="w-full text-center text-xs font-medium text-[#1E56C5] dark:text-[#5294FF] hover:underline"
              >
                {isHi ? '← Back to Sign In' : '← Back to Sign In'}
              </button>
            </form>
          )}

          {/* Mode: Password Recovery */}
          {mode === 'recovery' && (
            <form onSubmit={(e) => void handleRecoverySubmit(e)} className="space-y-3.5">
              <div>
                <label className="block text-[11px] font-semibold text-[#4D5E78] dark:text-[#9BA4B5] mb-1">
                  {isHi ? 'Naya Password (min 6 chars)' : 'New Password (min 6 characters)'}
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-[#7C8BA1] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#FAF7F1] dark:bg-[#141822] border border-[#DDD4C4] dark:border-[#262C3A] text-sm focus:outline-none focus:ring-2 focus:ring-[#1E56C5]/40 dark:focus:ring-[#5294FF]/40"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 rounded-full bg-[#0E7D56] hover:bg-[#0B6646] text-white text-sm font-semibold transition-colors disabled:opacity-60"
              >
                {busy ? 'Updating...' : isHi ? 'Save New Password' : 'Save New Password'}
              </button>
            </form>
          )}

          {/* Security & Data Persistence Guarantee */}
          <div className="rounded-2xl bg-[#FAF7F1] dark:bg-[#111520] border border-[#EFE8DB] dark:border-[#1E232E] px-3.5 py-2.5 flex items-start gap-2.5 text-[11px] leading-relaxed text-[#4D5E78] dark:text-[#9BA4B5]">
            <ShieldCheck className="w-4 h-4 text-[#0E7D56] dark:text-[#26C485] shrink-0 mt-0.5" />
            <span>
              {isHi
                ? 'Aapke local circuits, XP aur code lessons login par safely Cloud me merge honge — kisi bhi device par wapas login karne par data kabhi nahi hatega.'
                : 'Your local circuits, completed missions, and XP merge safely into Supabase Cloud on sign-in so your data persists across devices.'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
