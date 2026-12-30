import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Eye,
  EyeOff,
  FileText,
  GraduationCap,
  KeyRound,
  Loader2,
  LogOut,
  MailCheck,
  MessageCircle,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  UserCircle2,
  X,
  XCircle,
} from 'lucide-react';
import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import {
  ExamSubmission,
  NoteOrSuggestionItem,
  PageView,
  PaymentRequest,
  ProtectedNoteAsset,
  SITE_INFO,
  UserEntitlement,
  UserProfile,
} from '../data/siteData';
import { auth, db } from '../lib/firebase';
import { verifyRegistrationFromFirestore } from '../lib/firebaseService';
import {
  fetchProtectedNoteAsset,
  fetchUserEntitlements,
  fetchUserExamSubmissions,
  fetchUserPayments,
  getLocalSessionId,
  loginStudentSingleDevice,
  logoutStudentReleaseDevice,
  refreshEmailVerificationStatus,
  registerStudentAccount,
  resendStudentVerificationEmail,
  sendStudentPasswordResetEmail,
  setLocalSessionId,
  verifySessionMatchesDevice,
} from '../lib/platformService';
import { PaymentModal } from './PaymentModal';
import { PdfViewerBlock } from './PdfViewerBlock';

interface UserPanelProps {
  notes: NoteOrSuggestionItem[];
  onNavigate: (page: PageView) => void;
  onOpenRegister: () => void;
  onAuthChanged?: () => void;
}

export function UserPanel({
  notes,
  onNavigate,
  onOpenRegister,
  onAuthChanged,
}: UserPanelProps) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isEmailVerified, setIsEmailVerified] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [sessionNotice, setSessionNotice] = useState<string | null>(null);
  const authFlowBusyRef = useRef(false);

  // Auth form mode
  const [mode, setMode] = useState<'login' | 'signup' | 'forgot'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [regNo, setRegNo] = useState('');
  const [studentName, setStudentName] = useState('');
  const [regVerifiedInfo, setRegVerifiedInfo] = useState<string | null>(null);
  const [checkingReg, setCheckingReg] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [resetMsg, setResetMsg] = useState<string | null>(null);

  // Verification actions
  const [verifyBusy, setVerifyBusy] = useState(false);
  const [verifyMsg, setVerifyMsg] = useState<string | null>(null);

  // Dashboard data
  const [activeTab, setActiveTab] = useState<'unlocked' | 'payments' | 'results'>('unlocked');
  const [loadingDash, setLoadingDash] = useState(false);
  const [payments, setPayments] = useState<PaymentRequest[]>([]);
  const [entitlements, setEntitlements] = useState<UserEntitlement[]>([]);
  const [submissions, setSubmissions] = useState<ExamSubmission[]>([]);

  // Protected PDF modal
  const [pdfModal, setPdfModal] = useState<{
    title: string;
    asset: ProtectedNoteAsset;
  } | null>(null);
  const [loadingPdfId, setLoadingPdfId] = useState<string | null>(null);
  const [editingPayment, setEditingPayment] = useState<PaymentRequest | null>(null);

  const loadDashboard = useCallback(async (uid: string) => {
    setLoadingDash(true);
    try {
      const [payList, entList, subList] = await Promise.all([
        fetchUserPayments(uid),
        fetchUserEntitlements(uid),
        fetchUserExamSubmissions(uid),
      ]);
      setPayments(payList);
      setEntitlements(entList);
      setSubmissions(subList);
    } finally {
      setLoadingDash(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      if (authFlowBusyRef.current) return;

      if (!currentUser) {
        setUser(null);
        setIsEmailVerified(false);
        setProfile(null);
        setAuthReady(true);
        return;
      }

      const check = await verifySessionMatchesDevice(currentUser);
      if (authFlowBusyRef.current) return;

      if (!check.valid) {
        setSessionNotice(
          'এই অ্যাকাউন্টটি অন্য ডিভাইসে লগইন করা আছে অথবা সেশন রিসেট করা হয়েছে। অনুগ্রহ করে আবার লগইন করুন।'
        );
        setLocalSessionId('');
        await auth.signOut();
        setUser(null);
        setIsEmailVerified(false);
        setProfile(null);
        setAuthReady(true);
        return;
      }

      setUser(currentUser);
      setIsEmailVerified(Boolean(currentUser.emailVerified));
      setProfile(check.profile);
      setAuthReady(true);
      if (currentUser.emailVerified) {
        loadDashboard(currentUser.uid);
      }
    });
    return () => unsub();
  }, [loadDashboard]);

  // Real-time watcher: if Admin resets device lock or session changes elsewhere, sign out immediately
  useEffect(() => {
    if (!user) return;
    const unsub = onSnapshot(doc(db, 'users', user.uid), (snap) => {
      if (!snap.exists()) return;
      const data = snap.data() as UserProfile;
      setProfile(data);
      const localSess = getLocalSessionId();
      if (localSess && data.activeSessionId !== localSess) {
        setSessionNotice(
          'আপনার ডিভাইস সেশন পরিবর্তন বা রিসেট করা হয়েছে। নিরাপত্তার জন্য লগআউট করা হয়েছে।'
        );
        setLocalSessionId('');
        auth.signOut();
      }
    });
    return () => unsub();
  }, [user]);

  const handleCheckRegNo = async () => {
    const cleaned = regNo.trim().toUpperCase();
    if (!cleaned) return;
    setCheckingReg(true);
    setRegVerifiedInfo(null);
    setAuthError(null);
    try {
      const res = await verifyRegistrationFromFirestore(cleaned);
      if (res.found && res.registration) {
        setStudentName(res.registration.studentName);
        setRegVerifiedInfo(
          `যাচাই সফল: ${res.registration.studentName} (${res.registration.programTitle})`
        );
      } else {
        setAuthError(
          `রেজিস্ট্রেশন নম্বর "${cleaned}" পাওয়া যায়নি। আগে Register Now বাটন থেকে রেজিস্ট্রেশন করুন।`
        );
      }
    } finally {
      setCheckingReg(false);
    }
  };

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setResetMsg(null);
    setSessionNotice(null);
    setAuthBusy(true);

    if (mode === 'forgot') {
      try {
        await sendStudentPasswordResetEmail(email);
        setResetMsg(
          `পাসওয়ার্ড রিসেট লিংক "${email.trim().toLowerCase()}" ইমেইলে পাঠানো হয়েছে। ইনবক্স ও স্প্যাম ফোল্ডার চেক করুন।`
        );
      } catch (err) {
        setAuthError(
          err instanceof Error ? err.message : 'রিসেট ইমেইল পাঠানো যায়নি।'
        );
      } finally {
        setAuthBusy(false);
      }
      return;
    }

    authFlowBusyRef.current = true;
    try {
      if (mode === 'signup') {
        const result = await registerStudentAccount({
          regNo,
          studentName,
          email,
          password,
        });
        setUser(result.user);
        setIsEmailVerified(Boolean(result.user.emailVerified));
        setProfile(result.profile);
        setVerifyMsg(
          `আপনার ইমেইল (${result.user.email || result.profile.email})-এ একটি ভেরিফিকেশন লিংক পাঠানো হয়েছে। ইনবক্স/স্প্যাম ফোল্ডার চেক করে ভেরিফাই করুন।`
        );
      } else {
        const result = await loginStudentSingleDevice({ email, password });
        setUser(result.user);
        setIsEmailVerified(Boolean(result.user.emailVerified));
        setProfile(result.profile);
        if (result.user.emailVerified) {
          await loadDashboard(result.user.uid);
        }
      }
      setPassword('');
      onAuthChanged?.();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'প্রক্রিয়াটি সম্পন্ন হয়নি।');
    } finally {
      authFlowBusyRef.current = false;
      setAuthBusy(false);
    }
  };

  const handleResendVerification = async () => {
    setVerifyBusy(true);
    setVerifyMsg(null);
    try {
      await resendStudentVerificationEmail();
      const targetEmail = auth.currentUser?.email || user?.email || profile?.email || '';
      setVerifyMsg(
        `ভেরিফিকেশন ইমেইল পুনরায় পাঠানো হয়েছে${targetEmail ? ` (${targetEmail})` : ''}। অনুগ্রহ করে ইনবক্স/স্প্যাম চেক করুন।`
      );
    } catch (err) {
      setVerifyMsg(err instanceof Error ? err.message : 'ইমেইল পাঠানো যায়নি।');
    } finally {
      setVerifyBusy(false);
    }
  };

  const handleCheckVerified = async () => {
    setVerifyBusy(true);
    setVerifyMsg(null);
    try {
      const ok = await refreshEmailVerificationStatus();
      if (ok && auth.currentUser) {
        setUser(auth.currentUser);
        setIsEmailVerified(true);
        await loadDashboard(auth.currentUser.uid);
        onAuthChanged?.();
      } else {
        setVerifyMsg('ইমেইল এখনো ভেরিফাই হয়নি। মেইলের লিংকে ক্লিক করে আবার চেষ্টা করুন।');
      }
    } finally {
      setVerifyBusy(false);
    }
  };

  const handleLogout = async () => {
    await logoutStudentReleaseDevice(user?.uid);
    setUser(null);
    setIsEmailVerified(false);
    setProfile(null);
    setPayments([]);
    setEntitlements([]);
    setSubmissions([]);
    setSessionNotice(null);
    setVerifyMsg(null);
    onAuthChanged?.();
  };

  const handleOpenUnlockedNote = async (ent: UserEntitlement) => {
    setLoadingPdfId(ent.targetId);
    try {
      const asset = await fetchProtectedNoteAsset(ent.targetId);
      if (asset && (asset.pdfData || asset.pdfUrl)) {
        setPdfModal({ title: ent.targetTitle, asset });
      } else {
        setSessionNotice(
          'এই PDF ফাইলটি এখনো অ্যাডমিন আপলোড করেননি বা সরানো হয়েছে। WhatsApp-এ যোগাযোগ করুন।'
        );
      }
    } finally {
      setLoadingPdfId(null);
    }
  };

  const noteEntitlements = entitlements.filter((e) => e.targetType === 'note');
  const examEntitlements = entitlements.filter((e) => e.targetType === 'exam');

  if (!authReady) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="flex items-center gap-2 text-sm text-[#475569]">
          <Loader2 className="h-5 w-5 animate-spin text-[#A66E12]" />
          Loading User Panel...
        </div>
      </div>
    );
  }

  /* ==================== LOGGED OUT: LOGIN / SIGN UP ==================== */
  if (!user) {
    return (
      <div className="py-12 px-4 sm:px-6 lg:px-8 physics-grid min-h-[75vh]">
        <div className="mx-auto max-w-lg space-y-6">
          <div className="text-center space-y-2">
            <p className="text-xs font-medium tracking-wide text-[#A66E12]">
              Student Portal · {SITE_INFO.shortName}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#0B1220]">
              User Panel
            </h1>
            <p className="font-bn text-sm text-[#475569]">
              পেইড PDF, পেমেন্ট স্ট্যাটাস এবং পরীক্ষার রেজাল্ট দেখতে লগইন করুন। প্রতিটি অ্যাকাউন্ট একসাথে শুধু ১টি ডিভাইসেই ব্যবহার করা যাবে।
            </p>
          </div>

          {sessionNotice && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 font-bn text-xs text-amber-900 flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-amber-700" />
              <span>{sessionNotice}</span>
            </div>
          )}

          <div className="rounded-2xl border border-[#E2E6EC] bg-white p-6 sm:p-8 shadow-sm space-y-5">
            {mode !== 'forgot' ? (
              <div className="grid grid-cols-2 gap-1 rounded-lg bg-[#F1F5F9] p-1 text-sm">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setAuthError(null);
                    setResetMsg(null);
                  }}
                  className={`rounded-md py-2 font-medium transition-colors ${
                    mode === 'login' ? 'bg-white text-[#0B1220] shadow-xs' : 'text-[#475569]'
                  }`}
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('signup');
                    setAuthError(null);
                    setResetMsg(null);
                  }}
                  className={`rounded-md py-2 font-medium transition-colors ${
                    mode === 'signup' ? 'bg-white text-[#0B1220] shadow-xs' : 'text-[#475569]'
                  }`}
                >
                  Sign Up
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2 border-b border-[#E2E6EC] pb-3">
                <KeyRound className="h-4.5 w-4.5 text-[#A66E12]" />
                <div>
                  <h2 className="text-sm font-semibold text-[#0B1220]">Forgot Password</h2>
                  <p className="font-bn text-xs text-[#64748B]">
                    আপনার নিবন্ধিত ইমেইলে পাসওয়ার্ড রিসেট লিংক পাঠানো হবে।
                  </p>
                </div>
              </div>
            )}

            <form onSubmit={handleAuthSubmit} className="space-y-4">
              {mode === 'signup' && (
                <>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#0B1220]">
                      Registration Number (বাধ্যতামূলক) *
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        required
                        value={regNo}
                        onChange={(e) => setRegNo(e.target.value.toUpperCase())}
                        placeholder="REG-2034567"
                        className="flex-1 rounded-md border border-[#CBD5E1] px-3 py-2 font-mono-num text-sm uppercase focus:border-[#0B1220] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleCheckRegNo}
                        disabled={checkingReg || !regNo.trim()}
                        className="rounded-md border border-[#CBD5E1] bg-[#F8F9FB] px-3 py-2 text-xs font-semibold text-[#0B1220] hover:bg-[#F1F5F9] disabled:opacity-50"
                      >
                        {checkingReg ? '...' : 'Verify'}
                      </button>
                    </div>
                    {regVerifiedInfo ? (
                      <p className="mt-1 font-bn text-xs text-emerald-700 font-medium">
                        {regVerifiedInfo}
                      </p>
                    ) : (
                      <p className="mt-1 font-bn text-[11px] text-[#64748B]">
                        রেজিস্ট্রেশন নম্বর না থাকলে{' '}
                        <button
                          type="button"
                          onClick={onOpenRegister}
                          className="font-semibold text-[#A66E12] underline"
                        >
                          এখানে ক্লিক করে Register করুন
                        </button>
                        ।
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#0B1220]">
                      Full Name (ঐচ্ছিক — Reg No থেকে স্বয়ংক্রিয়ভাবে নেওয়া হবে)
                    </label>
                    <input
                      type="text"
                      value={studentName}
                      onChange={(e) => setStudentName(e.target.value)}
                      placeholder="ফাঁকা রাখলে রেজিস্ট্রেশন অনুযায়ী নাম যুক্ত হবে"
                      className="w-full rounded-md border border-[#CBD5E1] px-3.5 py-2 text-sm focus:border-[#0B1220] focus:outline-none"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="mb-1 block text-xs font-medium text-[#0B1220]">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@gmail.com"
                  className="w-full rounded-md border border-[#CBD5E1] px-3.5 py-2.5 text-sm focus:border-[#0B1220] focus:outline-none"
                />
              </div>

              {mode !== 'forgot' && (
                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label className="block text-xs font-medium text-[#0B1220]">
                      Password *
                    </label>
                    {mode === 'login' && (
                      <button
                        type="button"
                        onClick={() => {
                          setMode('forgot');
                          setAuthError(null);
                          setResetMsg(null);
                        }}
                        className="text-[11px] font-semibold text-[#A66E12] hover:underline"
                      >
                        Forgot Password?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <input
                      type={showPass ? 'text' : 'password'}
                      required
                      minLength={6}
                      autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="কমপক্ষে ৬ অক্ষর"
                      className="w-full rounded-md border border-[#CBD5E1] pl-3.5 pr-10 py-2.5 text-sm focus:border-[#0B1220] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass((p) => !p)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748B]"
                    >
                      {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              )}

              {authError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 font-bn text-xs text-red-900 flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-700" />
                  <span>{authError}</span>
                </div>
              )}

              {resetMsg && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 font-bn text-xs text-emerald-900 flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-700" />
                  <span>{resetMsg}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={authBusy}
                className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-[#0B1220] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1E293B] disabled:opacity-60"
              >
                {authBusy ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Processing...
                  </>
                ) : mode === 'signup' ? (
                  'Next'
                ) : mode === 'forgot' ? (
                  'Send Password Reset Link'
                ) : (
                  'Sign In to User Panel'
                )}
              </button>

              {mode === 'forgot' && (
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setAuthError(null);
                    setResetMsg(null);
                  }}
                  className="w-full text-center text-xs font-medium text-[#475569] hover:text-[#0B1220] pt-1"
                >
                  ← Back to Login
                </button>
              )}
            </form>

            <div className="border-t border-[#E2E6EC] pt-4 flex items-start gap-2 text-[11px] font-bn text-[#64748B]">
              <Smartphone className="h-4 w-4 shrink-0 text-[#A66E12] mt-0.5" />
              <span>
                সিঙ্গেল ডিভাইস নিরাপত্তা: একটি অ্যাকাউন্ট একসাথে শুধু একটি ডিভাইসে লগইন থাকবে। নতুন ডিভাইসে লগইন করতে হলে আগের ডিভাইস থেকে Logout করতে হবে।
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* ==================== EMAIL VERIFICATION WALL ==================== */
  if (!isEmailVerified) {
    const activeEmail =
      auth.currentUser?.email || user.email || profile?.email || '';
    return (
      <div className="py-16 px-4 sm:px-6 physics-grid min-h-[70vh]">
        <div className="mx-auto max-w-md rounded-2xl border border-[#E2E6EC] bg-white p-7 shadow-sm text-center space-y-5">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#FDF6E7] text-[#A66E12]">
            <MailCheck className="h-7 w-7" />
          </div>
          <div className="space-y-2">
            <h1 className="font-display text-2xl font-semibold text-[#0B1220]">
              Email Verification Required
            </h1>
            <p className="font-bn text-sm text-[#475569] leading-relaxed">
              আপনার ইমেইল <strong className="break-all text-[#0B1220]">{activeEmail}</strong>-এ একটি ভেরিফিকেশন লিংক পাঠানো হয়েছে। লিংকটিতে ক্লিক করে ভেরিফাই সম্পন্ন করুন।
            </p>
          </div>
          {verifyMsg && (
            <p className="rounded-lg bg-[#F8F9FB] border border-[#E2E6EC] px-3 py-2 font-bn text-xs text-[#334155]">
              {verifyMsg}
            </p>
          )}
          <div className="space-y-2.5">
            <button
              type="button"
              disabled={verifyBusy}
              onClick={handleCheckVerified}
              className="w-full rounded-md bg-[#0B1220] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1E293B] disabled:opacity-60"
            >
              {verifyBusy ? 'Checking...' : "I've Verified — Refresh"}
            </button>
            <button
              type="button"
              disabled={verifyBusy}
              onClick={handleResendVerification}
              className="w-full rounded-md border border-[#CBD5E1] bg-white px-4 py-2 text-sm font-medium text-[#0B1220] hover:bg-[#F8F9FB] disabled:opacity-60"
            >
              Resend Verification Email
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="w-full inline-flex items-center justify-center gap-1.5 text-xs font-medium text-[#64748B] hover:text-red-700 pt-2"
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* ==================== AUTHENTICATED USER DASHBOARD ==================== */
  return (
    <div className="pb-16">
      <section className="border-b border-[#E2E6EC] bg-white physics-grid">
        <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-8 flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#0B1220] text-[#D99A26]">
              <UserCircle2 className="h-8 w-8" />
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#0B1220]">
                  {profile?.studentName || user.email}
                </h1>
                <span className="inline-flex items-center gap-1 rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                  <ShieldCheck className="h-3 w-3" />
                  Verified
                </span>
              </div>
              <p className="text-xs sm:text-sm text-[#475569] font-mono-num">
                Reg No: <strong className="text-[#A66E12]">{profile?.regNo || '—'}</strong>
                {profile?.admissionRoll && (
                  <>
                    {' '}
                    · Admission Roll:{' '}
                    <strong className="text-[#0B1220]">{profile.admissionRoll}</strong>
                  </>
                )}
              </p>
              <p className="text-[11px] text-[#64748B] flex items-center gap-1.5">
                <Smartphone className="h-3.5 w-3.5 text-[#A66E12]" />
                Active Device: {profile?.activeDeviceInfo || 'Current Browser'} (Single-Device Lock ON)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={loadingDash}
              onClick={() => loadDashboard(user.uid)}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#CBD5E1] bg-white px-3.5 py-2 text-xs font-semibold text-[#0B1220] hover:bg-[#F8F9FB]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingDash ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#0B1220] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E293B]"
            >
              <LogOut className="h-3.5 w-3.5 text-[#D99A26]" />
              Logout (Release Device)
            </button>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1440px] px-4 pt-8 sm:px-6 lg:px-8 space-y-6">
        {sessionNotice && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 font-bn text-xs text-amber-900 flex items-center justify-between gap-2">
            <span>{sessionNotice}</span>
            <button type="button" onClick={() => setSessionNotice(null)}>
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Quick KPIs */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-[#E2E6EC] bg-white p-4">
            <p className="text-xs text-[#64748B]">Unlocked PDFs</p>
            <p className="mt-1 font-mono-num text-2xl font-semibold text-[#0B1220]">
              {noteEntitlements.length}
            </p>
          </div>
          <div className="rounded-xl border border-[#E2E6EC] bg-white p-4">
            <p className="text-xs text-[#64748B]">Unlocked Exams</p>
            <p className="mt-1 font-mono-num text-2xl font-semibold text-[#0B1220]">
              {examEntitlements.length}
            </p>
          </div>
          <div className="rounded-xl border border-[#E2E6EC] bg-white p-4">
            <p className="text-xs text-[#64748B]">Pending Payments</p>
            <p className="mt-1 font-mono-num text-2xl font-semibold text-amber-700">
              {payments.filter((p) => p.status === 'pending').length}
            </p>
          </div>
          <div className="rounded-xl border border-[#E2E6EC] bg-white p-4">
            <p className="text-xs text-[#64748B]">Exams Taken</p>
            <p className="mt-1 font-mono-num text-2xl font-semibold text-emerald-700">
              {submissions.length}
            </p>
          </div>
        </div>

        {/* Tabs */}
        <div className="inline-flex flex-wrap gap-1 rounded-xl border border-[#E2E6EC] bg-white p-1">
          {[
            { id: 'unlocked', label: 'Unlocked PDFs & Exams', icon: BookOpen },
            { id: 'payments', label: `My Payments (${payments.length})`, icon: ClipboardCheck },
            { id: 'results', label: `Exam Results (${submissions.length})`, icon: GraduationCap },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-medium transition-colors ${
                  activeTab === tab.id
                    ? 'bg-[#0B1220] text-white'
                    : 'text-[#475569] hover:bg-[#F1F5F9]'
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* TAB: UNLOCKED */}
        {activeTab === 'unlocked' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Unlocked Notes / PDFs */}
            <div className="rounded-xl border border-[#E2E6EC] bg-white overflow-hidden">
              <div className="border-b border-[#E2E6EC] px-5 py-4 flex items-center justify-between">
                <h2 className="font-semibold text-[#0B1220] flex items-center gap-2">
                  <FileText className="h-4 w-4 text-[#A66E12]" />
                  Unlocked PDFs &amp; Notes
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('notes')}
                  className="text-xs font-semibold text-[#A66E12] hover:underline"
                >
                  Browse All Notes →
                </button>
              </div>
              {noteEntitlements.length === 0 ? (
                <div className="p-8 text-center font-bn text-sm text-[#64748B]">
                  এখনো কোনো পেইড PDF আনলক হয়নি। Notes &amp; Suggestion পেজ থেকে পছন্দের PDF অর্ডার করুন।
                </div>
              ) : (
                <ul className="divide-y divide-[#E2E6EC]">
                  {noteEntitlements.map((ent) => {
                    const noteMeta = notes.find((n) => n.id === ent.targetId);
                    return (
                      <li
                        key={ent.id}
                        className="p-4 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#0B1220] truncate">
                            {ent.targetTitle}
                          </p>
                          <p className="text-[11px] text-[#64748B]">
                            {noteMeta?.category || 'Study Note'} · Approved
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={loadingPdfId === ent.targetId}
                          onClick={() => handleOpenUnlockedNote(ent)}
                          className="inline-flex items-center gap-1.5 rounded-md bg-[#0B1220] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1E293B] shrink-0 disabled:opacity-60"
                        >
                          {loadingPdfId === ent.targetId ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <FileText className="h-3.5 w-3.5 text-[#D99A26]" />
                          )}
                          Open PDF
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {/* Unlocked Exam Courses */}
            <div className="rounded-xl border border-[#E2E6EC] bg-white overflow-hidden">
              <div className="border-b border-[#E2E6EC] px-5 py-4 flex items-center justify-between">
                <h2 className="font-semibold text-[#0B1220] flex items-center gap-2">
                  <GraduationCap className="h-4 w-4 text-[#A66E12]" />
                  Unlocked Exam Courses
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('exams')}
                  className="text-xs font-semibold text-[#A66E12] hover:underline"
                >
                  Open Exam Hub →
                </button>
              </div>
              {examEntitlements.length === 0 ? (
                <div className="p-8 text-center font-bn text-sm text-[#64748B]">
                  এখনো কোনো পেইড Exam কোর্স আনলক হয়নি। Exam Hub থেকে ক্লাস ও সাবজেক্ট বেছে নিন।
                </div>
              ) : (
                <ul className="divide-y divide-[#E2E6EC]">
                  {examEntitlements.map((ent) => (
                    <li
                      key={ent.id}
                      className="p-4 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#0B1220]">
                          {ent.targetTitle}
                        </p>
                        <p className="text-[11px] text-emerald-700 font-medium">
                          {ent.studentClass} · {ent.subject} — Unlocked
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onNavigate('exams')}
                        className="rounded-md border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#0B1220] hover:bg-[#F8F9FB] shrink-0"
                      >
                        Give Exam
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        {/* TAB: PAYMENTS */}
        {activeTab === 'payments' && (
          <div className="rounded-xl border border-[#E2E6EC] bg-white overflow-hidden">
            <div className="border-b border-[#E2E6EC] px-5 py-4 flex items-center justify-between">
              <h2 className="font-semibold text-[#0B1220]">Payment History &amp; Status</h2>
              <a
                href={`https://wa.me/${SITE_INFO.whatsappIntl}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#16A34A] hover:underline"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                Support
              </a>
            </div>
            {payments.length === 0 ? (
              <div className="p-10 text-center font-bn text-sm text-[#64748B]">
                কোনো পেমেন্ট রিকোয়েস্ট এখনো জমা দেওয়া হয়নি।
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="border-b border-[#E2E6EC] bg-[#F8F9FB] text-[11px] uppercase tracking-wider text-[#64748B]">
                    <tr>
                      <th className="px-4 py-3">Item</th>
                      <th className="px-4 py-3">Method &amp; TxID</th>
                      <th className="px-4 py-3">Amount</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E6EC]">
                    {payments.map((p) => (
                      <tr key={p.id}>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-[#0B1220]">{p.targetTitle}</p>
                          <p className="text-[11px] text-[#64748B] uppercase">
                            {p.targetType === 'note' ? 'PDF Note' : 'Exam Course'}
                          </p>
                        </td>
                        <td className="px-4 py-3 font-mono-num text-xs">
                          <p>{p.method} · {p.senderPhone}</p>
                          <p className="font-semibold text-[#0B1220]">{p.txId}</p>
                        </td>
                        <td className="px-4 py-3 font-mono-num font-semibold">৳{p.amount}</td>
                        <td className="px-4 py-3">
                          {p.status === 'approved' ? (
                            <span className="inline-flex items-center gap-1 rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                              <CheckCircle2 className="h-3 w-3" />
                              Approved
                            </span>
                          ) : p.status === 'rejected' ? (
                            <div className="space-y-1.5">
                              <span className="inline-flex items-center gap-1 rounded border border-red-200 bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-red-800">
                                <XCircle className="h-3 w-3" />
                                Rejected
                              </span>
                              {p.rejectReason && (
                                <p className="font-bn text-[11px] text-red-700">
                                  কারণ: {p.rejectReason}
                                </p>
                              )}
                              <button
                                type="button"
                                onClick={() => setEditingPayment(p)}
                                className="inline-flex items-center gap-1 rounded-md bg-[#0B1220] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#1E293B] transition-colors font-bn"
                              >
                                <RefreshCw className="h-3 w-3 text-[#D99A26]" />
                                সংশোধন করে আবার দিন
                              </button>
                            </div>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                              <Clock className="h-3 w-3" />
                              Pending (যাচাই চলছে)
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 font-mono-num text-xs text-[#64748B]">
                          {p.submittedAt}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* TAB: EXAM RESULTS */}
        {activeTab === 'results' && (
          <div className="rounded-xl border border-[#E2E6EC] bg-white overflow-hidden">
            <div className="border-b border-[#E2E6EC] px-5 py-4">
              <h2 className="font-semibold text-[#0B1220]">My Exam Results (MCQ &amp; CQ)</h2>
            </div>
            {submissions.length === 0 ? (
              <div className="p-10 text-center font-bn text-sm text-[#64748B]">
                আপনি এখনো কোনো পরীক্ষা দেননি। Exam Hub থেকে ফ্রি বা পেইড পরীক্ষা শুরু করুন।
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="border-b border-[#E2E6EC] bg-[#F8F9FB] text-[11px] uppercase tracking-wider text-[#64748B]">
                    <tr>
                      <th className="px-4 py-3">Exam</th>
                      <th className="px-4 py-3">Type</th>
                      <th className="px-4 py-3">Score</th>
                      <th className="px-4 py-3">Status &amp; Feedback</th>
                      <th className="px-4 py-3">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E6EC]">
                    {submissions.map((s) => (
                      <tr key={s.id}>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-[#0B1220]">{s.examTitle}</p>
                          <p className="text-[11px] text-[#64748B]">
                            {s.studentClass} · {s.subject}
                            {s.admissionRoll ? ` · Roll: ${s.admissionRoll}` : ''}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <span className="rounded bg-[#F1F5F9] px-2 py-0.5 text-[11px] font-semibold">
                            {s.examType}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-mono-num font-semibold text-[#0B1220]">
                          {s.status === 'graded'
                            ? `${s.obtainedMarks} / ${s.totalMarks}`
                            : 'Pending'}
                        </td>
                        <td className="px-4 py-3 text-xs">
                          {s.status === 'graded' ? (
                            <div className="space-y-0.5">
                              <span className="text-emerald-700 font-semibold">Graded</span>
                              {s.feedback && (
                                <p className="font-bn text-[#475569]">{s.feedback}</p>
                              )}
                            </div>
                          ) : (
                            <span className="text-amber-700 font-bn font-medium">
                              খাতা মূল্যায়ন চলছে (Admin Review)
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 font-mono-num text-xs text-[#64748B]">
                          {s.submittedAt}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Protected PDF Viewer Modal */}
      {pdfModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1220]/70 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPdfModal(null);
          }}
        >
          <div className="w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-2xl bg-white border border-[#E2E6EC] shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#E2E6EC] bg-white px-6 py-4">
              <h3 className="font-display text-xl font-semibold text-[#0B1220]">
                {pdfModal.title}
              </h3>
              <button
                type="button"
                onClick={() => setPdfModal(null)}
                className="rounded-md p-1.5 hover:bg-[#F1F5F9]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-6">
              <PdfViewerBlock
                pdfUrl={pdfModal.asset.pdfUrl}
                pdfData={pdfModal.asset.pdfData}
                pdfName={pdfModal.asset.pdfName || `${pdfModal.title}.pdf`}
                title={pdfModal.title}
              />
            </div>
          </div>
        </div>
      )}

      {/* Edit & Resubmit Rejected Payment Modal */}
      {editingPayment && user && profile && (
        <PaymentModal
          user={user}
          profile={profile}
          targetType={editingPayment.targetType}
          targetId={editingPayment.targetId}
          targetTitle={editingPayment.targetTitle}
          studentClass={editingPayment.studentClass}
          subject={editingPayment.subject}
          amount={editingPayment.amount}
          resubmitPayment={editingPayment}
          onClose={() => setEditingPayment(null)}
          onSubmitted={(updated) => {
            setPayments((prev) =>
              prev.map((item) => (item.id === updated.id ? updated : item))
            );
            onAuthChanged?.();
          }}
        />
      )}
    </div>
  );
}
