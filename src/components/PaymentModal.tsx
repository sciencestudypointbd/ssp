import { User } from 'firebase/auth';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Loader2,
  MessageCircle,
  ShieldCheck,
  X,
} from 'lucide-react';
import { FormEvent, useState } from 'react';
import { PAYMENT_CHANNELS } from '../data/examDefaults';
import {
  PaymentMethod,
  PaymentRequest,
  PaymentTargetType,
  SITE_INFO,
  AcademicClass,
  UserProfile,
} from '../data/siteData';
import {
  resubmitRejectedPayment,
  submitManualPayment,
} from '../lib/platformService';

interface PaymentModalProps {
  user: User;
  profile: UserProfile;
  targetType: PaymentTargetType;
  targetId: string;
  targetTitle: string;
  studentClass?: AcademicClass;
  subject?: string;
  amount: number;
  originalAmount?: number;
  waiverPercent?: number;
  resubmitPayment?: PaymentRequest;
  onClose: () => void;
  onSubmitted: (payment: PaymentRequest) => void;
}

const METHODS: PaymentMethod[] = ['bKash', 'Nagad', 'Rocket'];

export function PaymentModal({
  user,
  profile,
  targetType,
  targetId,
  targetTitle,
  studentClass,
  subject,
  amount,
  originalAmount,
  waiverPercent,
  resubmitPayment,
  onClose,
  onSubmitted,
}: PaymentModalProps) {
  const isFreeWaiver = amount === 0 && Boolean(waiverPercent && waiverPercent >= 100);
  const autoWaiverTxId = `W100-${profile.regNo.replace(/[^A-Z0-9]/gi, '').slice(-10)}-${targetId.replace(/[^A-Z0-9]/gi, '').slice(-6)}`.toUpperCase();
  const [method, setMethod] = useState<PaymentMethod>(resubmitPayment?.method || 'bKash');
  const [senderPhone, setSenderPhone] = useState(
    resubmitPayment?.senderPhone || profile.phone || (isFreeWaiver ? '01000000000' : '')
  );
  const [txId, setTxId] = useState(resubmitPayment?.txId || (isFreeWaiver ? autoWaiverTxId : ''));
  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedPayment, setSubmittedPayment] = useState<PaymentRequest | null>(null);

  const channel = PAYMENT_CHANNELS[method];

  const handleCopyNumber = async () => {
    try {
      await navigator.clipboard.writeText(channel.number);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked in restricted browser
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const finalSenderPhone = isFreeWaiver
      ? senderPhone.trim() || profile.phone || '01000000000'
      : senderPhone.trim();
    const finalTxId = isFreeWaiver ? txId.trim() || autoWaiverTxId : txId.trim();

    if (!finalSenderPhone) {
      setError('যে নম্বর থেকে টাকা পাঠিয়েছেন (Sender Phone) সেটি লিখুন।');
      return;
    }
    if (!finalTxId) {
      setError('পেমেন্টের Transaction ID (TxID) লিখুন।');
      return;
    }

    setSubmitting(true);
    try {
      const payment = resubmitPayment
        ? await resubmitRejectedPayment({
            user,
            existingPayment: resubmitPayment,
            method,
            senderPhone: finalSenderPhone,
            txId: finalTxId,
          })
        : await submitManualPayment({
            user,
            profile,
            targetType,
            targetId,
            targetTitle,
            studentClass,
            subject,
            amount,
            method,
            senderPhone: finalSenderPhone,
            txId: finalTxId,
          });
      setSubmittedPayment(payment);
      onSubmitted(payment);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'পেমেন্ট সাবমিট করা যায়নি।');
    } finally {
      setSubmitting(false);
    }
  };

  const supportMsg = encodeURIComponent(
    `Hello SSP Support! I need help with payment for "${targetTitle}" (৳${amount}). Reg No: ${profile.regNo}. ${
      submittedPayment ? `Method: ${submittedPayment.method}, TxID: ${submittedPayment.txId}.` : ''
    }`
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1220]/70 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Manual Payment"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-2xl border border-[#E2E6EC] bg-white shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-[#E2E6EC] bg-white px-6 py-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#A66E12]">
              Manual Payment ·{' '}
              {targetType === 'note'
                ? 'PDF Note'
                : targetType === 'course'
                ? 'Course Batch'
                : 'Exam Course'}
            </p>
            <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#0B1220]">
              {targetTitle}
            </h2>
            <p className="mt-0.5 text-xs text-[#64748B] font-mono-num flex flex-wrap items-center gap-2">
              <span>
                Payable:{' '}
                {waiverPercent && originalAmount && originalAmount > amount ? (
                  <>
                    <span className="line-through text-[#94A3B8] mr-1">৳{originalAmount}</span>
                    <strong className="text-emerald-700">৳{amount}</strong>
                  </>
                ) : (
                  <strong className="text-[#0B1220]">৳{amount}</strong>
                )}
              </span>
              {waiverPercent ? (
                <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">
                  {waiverPercent}% Waiver Applied
                </span>
              ) : null}
              <span>· Reg No: <strong>{profile.regNo}</strong></span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close payment modal"
            className="rounded-md p-1.5 text-[#475569] hover:bg-[#F1F5F9]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {submittedPayment ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-center space-y-3">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-700">
                <Clock className="h-6 w-6" />
              </div>
              <h3 className="font-bn text-lg font-bold text-[#0B1220]">
                Pending (যাচাই চলছে)
              </h3>
              <p className="font-bn text-sm text-[#334155] leading-relaxed">
                আপনার পেমেন্ট তথ্য সফলভাবে জমা হয়েছে। অ্যাডমিন TxID যাচাই করে{' '}
                <strong>Approve</strong> করার সাথে সাথেই আপনার User Panel-এ{' '}
                <strong>{targetTitle}</strong> স্বয়ংক্রিয়ভাবে আনলক হয়ে যাবে।
              </p>
              <div className="mx-auto max-w-sm rounded-lg border border-amber-200 bg-white p-3 text-left text-xs space-y-1 font-mono-num">
                <p>
                  <span className="text-[#64748B]">Method:</span> {submittedPayment.method}
                </p>
                <p>
                  <span className="text-[#64748B]">Sender:</span>{' '}
                  {submittedPayment.senderPhone}
                </p>
                <p>
                  <span className="text-[#64748B]">TxID:</span>{' '}
                  <strong className="text-[#0B1220]">{submittedPayment.txId}</strong>
                </p>
                <p>
                  <span className="text-[#64748B]">Amount:</span> ৳{submittedPayment.amount}
                </p>
              </div>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex items-center gap-2 rounded-md bg-[#0B1220] px-5 py-2 text-sm font-medium text-white hover:bg-[#1E293B]"
                >
                  <CheckCircle2 className="h-4 w-4 text-[#D99A26]" />
                  Done
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {resubmitPayment && (
                <div className="rounded-xl border border-red-200 bg-red-50/80 p-3.5 flex items-start gap-2.5">
                  <AlertCircle className="h-4.5 w-4.5 text-red-700 shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <p className="font-bn text-xs font-semibold text-red-900">
                      পূর্বের পেমেন্ট Reject হয়েছিল — তথ্য সংশোধন করে আবার জমা দিন
                    </p>
                    {resubmitPayment.rejectReason && (
                      <p className="font-bn text-xs text-red-800">
                        কারণ: {resubmitPayment.rejectReason}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Step 1: Method Selector */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold uppercase tracking-wide text-[#475569]">
                  ১. পেমেন্ট মেথড নির্বাচন করুন
                </label>
                <div className="grid grid-cols-3 gap-2.5">
                  {METHODS.map((m) => {
                    const active = method === m;
                    return (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setMethod(m)}
                        className={`rounded-lg border px-3 py-2.5 text-sm font-semibold transition-all ${
                          active
                            ? `${PAYMENT_CHANNELS[m].colorClass} ring-2 ring-offset-1 ring-[#0B1220]/20`
                            : 'border-[#E2E6EC] bg-white text-[#475569] hover:bg-[#F8F9FB]'
                        }`}
                      >
                        {m}
                      </button>
                    );
                  })}
                </div>
              </div>

              {isFreeWaiver ? (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 font-bn text-xs text-emerald-900 space-y-1.5">
                  <p className="font-bold text-emerald-800">
                    ১০০% Tuition Waiver অ্যাপ্রুভড! কোনো পেমেন্ট পাঠাতে হবে না।
                  </p>
                  <p>
                    নিচের বাটনে ক্লিক করে এনরোলমেন্ট রিকোয়েস্ট জমা দিন। অ্যাডমিন কনফার্ম করলেই ব্যাচটি আনলক হয়ে যাবে।
                  </p>
                  <p className="font-mono-num text-[11px] text-emerald-700">
                    Ref Code: <strong>{autoWaiverTxId}</strong>
                  </p>
                </div>
              ) : (
                <>
                  {/* Step 2: Account Number & Send Money Rules */}
                  <div className={`rounded-xl border p-4 space-y-3 ${channel.colorClass}`}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-medium opacity-85">
                          {channel.label} ({channel.accountType}) — Send Money
                        </p>
                        <p className="font-mono-num text-xl sm:text-2xl font-bold tracking-wide text-[#0B1220]">
                          {channel.number}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleCopyNumber}
                        className="inline-flex items-center gap-1.5 rounded-md border border-black/15 bg-white px-3 py-1.5 text-xs font-semibold text-[#0B1220] hover:bg-[#F8F9FB]"
                      >
                        {copied ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-700" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            Copy
                          </>
                        )}
                      </button>
                    </div>

                    <ol className="space-y-1 font-bn text-xs leading-relaxed text-[#0F172A] list-decimal list-inside">
                      {channel.stepsBn.map((step) => (
                        <li key={step}>{step}</li>
                      ))}
                    </ol>
                  </div>

                  {/* Step 3: Submission Form */}
                  <div className="space-y-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#475569]">
                      ২. টাকা পাঠানোর পর তথ্য জমা দিন
                    </p>

                    <div>
                      <label className="mb-1 block text-xs font-medium text-[#0B1220]">
                        যে নম্বর থেকে পাঠিয়েছেন (Sender Phone) *
                      </label>
                      <input
                        type="tel"
                        required
                        value={senderPhone}
                        onChange={(e) => setSenderPhone(e.target.value)}
                        placeholder="01XXXXXXXXX"
                        className="w-full rounded-md border border-[#CBD5E1] px-3.5 py-2.5 font-mono-num text-sm focus:border-[#0B1220] focus:outline-none focus:ring-2 focus:ring-[#D99A26]/30"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-medium text-[#0B1220]">
                        Transaction ID (TxID) *
                      </label>
                      <input
                        type="text"
                        required
                        value={txId}
                        onChange={(e) => setTxId(e.target.value.toUpperCase())}
                        placeholder="যেমন: BGH7K29M1P"
                        className="w-full rounded-md border border-[#CBD5E1] px-3.5 py-2.5 font-mono-num text-sm uppercase focus:border-[#0B1220] focus:outline-none focus:ring-2 focus:ring-[#D99A26]/30"
                      />
                    </div>

                    <p className="flex items-center gap-1.5 font-bn text-[11px] text-[#64748B]">
                      <ShieldCheck className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
                      নিরাপত্তার জন্য একই Transaction ID (TxID) একাধিকবার সাবমিট করা যাবে না।
                    </p>
                  </div>
                </>
              )}

              {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 font-bn text-xs text-red-900 flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-700" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-[#0B1220] px-4 py-3 text-sm font-semibold text-white hover:bg-[#1E293B] disabled:opacity-60 transition-colors"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {resubmitPayment ? 'Resubmitting Payment...' : 'Submitting Payment...'}
                  </>
                ) : isFreeWaiver ? (
                  'Claim 100% Waiver Enrollment (৳0)'
                ) : resubmitPayment ? (
                  `Resubmit Corrected Payment (৳${amount})`
                ) : (
                  `Submit Payment (৳${amount})`
                )}
              </button>
            </form>
          )}

          {/* Support Buttons */}
          <div className="border-t border-[#E2E6EC] pt-4 space-y-2.5">
            <p className="font-bn text-xs text-[#64748B] text-center">
              পেমেন্টে কোনো সমস্যা হলে সরাসরি যোগাযোগ করুন:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <a
                href={`https://wa.me/${SITE_INFO.whatsappIntl}?text=${supportMsg}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-md bg-[#16A34A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#15803D]"
              >
                <MessageCircle className="h-4 w-4" />
                WhatsApp Support
              </a>
              <a
                href={SITE_INFO.messengerUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-md bg-[#0084FF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0073E6]"
              >
                <MessageCircle className="h-4 w-4" />
                Messenger Support
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
