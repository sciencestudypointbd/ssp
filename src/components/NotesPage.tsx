import { User } from 'firebase/auth';
import {
  ArrowUpRight,
  BookOpen,
  Clock,
  FileText,
  Lightbulb,
  Loader2,
  Lock,
  MessageCircle,
  Printer,
  Unlock,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  NoteCategory,
  NoteOrSuggestionItem,
  PageView,
  PaymentRequest,
  ProtectedNoteAsset,
  SITE_INFO,
  UserEntitlement,
  UserProfile,
} from '../data/siteData';
import { fetchProtectedNoteAsset } from '../lib/platformService';
import { PaymentModal } from './PaymentModal';
import { PdfViewerBlock } from './PdfViewerBlock';

const NOTE_CATEGORIES: Array<'All' | NoteCategory> = [
  'All',
  'Physics',
  'Chemistry',
  'Mathematics',
  'ICT',
  'Undergraduate',
];

interface NotesPageProps {
  items: NoteOrSuggestionItem[];
  user: User | null;
  profile: UserProfile | null;
  entitlements: UserEntitlement[];
  payments: PaymentRequest[];
  onNavigate: (page: PageView) => void;
  onPaymentSubmitted: (payment: PaymentRequest) => void;
}

function PriceTag({
  item,
  isUnlocked,
}: {
  item: NoteOrSuggestionItem;
  isUnlocked: boolean;
}) {
  if (item.isPaid && (item.price || 0) > 0) {
    if (isUnlocked) {
      return (
        <span className="inline-flex items-center gap-1 rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
          <Unlock className="h-3 w-3" />
          Unlocked
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded border border-[#D99A26]/50 bg-[#FDF6E7] px-2 py-0.5 font-mono-num text-[11px] font-semibold text-[#A66E12]">
        <Lock className="h-3 w-3" />৳{item.price}
      </span>
    );
  }
  return (
    <span className="rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
      Free
    </span>
  );
}

export function NotesPage({
  items,
  user,
  profile,
  entitlements,
  payments,
  onNavigate,
  onPaymentSubmitted,
}: NotesPageProps) {
  const [category, setCategory] = useState<'All' | NoteCategory>('All');
  const [selectedItem, setSelectedItem] =
    useState<NoteOrSuggestionItem | null>(null);
  const [payItem, setPayItem] = useState<NoteOrSuggestionItem | null>(null);
  const [protectedAsset, setProtectedAsset] =
    useState<ProtectedNoteAsset | null>(null);
  const [loadingAsset, setLoadingAsset] = useState(false);

  const unlockedNoteIds = useMemo(
    () =>
      new Set(
        entitlements
          .filter((e) => e.targetType === 'note')
          .map((e) => e.targetId)
      ),
    [entitlements]
  );

  const pendingNoteIds = useMemo(
    () =>
      new Set(
        payments
          .filter((p) => p.targetType === 'note' && p.status === 'pending')
          .map((p) => p.targetId)
      ),
    [payments]
  );

  const handleOpenItem = async (item: NoteOrSuggestionItem) => {
    setSelectedItem(item);
    setProtectedAsset(null);
    if (item.isPaid && (item.price || 0) > 0 && unlockedNoteIds.has(item.id)) {
      setLoadingAsset(true);
      try {
        const asset = await fetchProtectedNoteAsset(item.id);
        setProtectedAsset(asset);
      } finally {
        setLoadingAsset(false);
      }
    }
  };

  const filtered =
    category === 'All'
      ? items
      : items.filter((item) => item.category === category);

  const notes = filtered.filter((item) => item.kind === 'note');
  const suggestions = filtered.filter((item) => item.kind === 'suggestion');

  const renderCard = (item: NoteOrSuggestionItem, actionLabel: string) => {
    const hasPdf = Boolean(item.hasPdf || item.pdfData || item.pdfUrl);
    const isPaidItem = Boolean(item.isPaid && (item.price || 0) > 0);
    const isUnlocked = !isPaidItem || unlockedNoteIds.has(item.id);
    const isPending = isPaidItem && pendingNoteIds.has(item.id);

    return (
      <button
        key={item.id}
        type="button"
        onClick={() => handleOpenItem(item)}
        className="group rounded-xl border border-[#E2E6EC] bg-white p-6 text-left transition-all hover:border-[#0B1220]/30 hover:-translate-y-0.5 flex flex-col justify-between gap-4"
      >
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-[#64748B]">
              {item.category} <span aria-hidden="true">·</span> {item.level}
            </p>
            <div className="flex items-center gap-1.5">
              {hasPdf && (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#475569]">
                  <FileText className="h-3 w-3 text-[#A66E12]" />
                  PDF
                </span>
              )}
              <PriceTag item={item} isUnlocked={isUnlocked} />
            </div>
          </div>
          <h3 className="font-display text-xl font-semibold text-[#0B1220] group-hover:text-[#A66E12] transition-colors leading-snug">
            {item.title}
          </h3>
          <p className="font-bn text-xs font-medium text-[#A66E12]">
            {item.bnTitle}
          </p>
          <p className="font-bn text-sm leading-relaxed text-[#475569]">
            {item.summary}
          </p>
        </div>
        <div className="flex items-center justify-between border-t border-[#E2E6EC] pt-3.5 text-xs font-medium text-[#0B1220]">
          <span className="font-mono-num text-[#64748B]">{item.date}</span>
          <span className="inline-flex items-center gap-1 group-hover:text-[#A66E12]">
            {isPaidItem
              ? isUnlocked
                ? 'Open PDF'
                : isPending
                ? 'Pending'
                : 'Buy / Unlock'
              : actionLabel}
            <ArrowUpRight className="h-3.5 w-3.5" />
          </span>
        </div>
      </button>
    );
  };

  const selectedIsPaid = Boolean(
    selectedItem?.isPaid && (selectedItem.price || 0) > 0
  );
  const selectedIsUnlocked = Boolean(
    selectedItem && (!selectedIsPaid || unlockedNoteIds.has(selectedItem.id))
  );
  const selectedIsPending = Boolean(
    selectedItem && selectedIsPaid && pendingNoteIds.has(selectedItem.id)
  );

  return (
    <div className="pb-16">
      {/* Header */}
      <section className="border-b border-[#E2E6EC] bg-white physics-grid">
        <div className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <p className="text-xs font-medium tracking-wide text-[#A66E12]">
            More · Study Archive · {SITE_INFO.shortName}
          </p>
          <h1 className="mt-2 font-display text-4xl sm:text-5xl font-semibold tracking-tight text-[#0B1220]">
            Notes &amp; Suggestion
          </h1>
          <p className="mt-3 font-bn text-base leading-relaxed text-[#475569] max-w-2xl">
            ক্যাটাগরি নির্বাচন করে অধ্যায়ভিত্তিক সংক্ষিপ্ত নোটস, PDF এবং বোর্ড/সেমিস্টার পরীক্ষার সাজেশন দেখুন। পেইড PDF User Panel থেকে bKash/Nagad/Rocket পেমেন্টে আনলক করা যাবে।
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-[1440px] px-4 pt-10 sm:px-6 lg:px-8 space-y-12">
        {/* Category Filter */}
        <div className="inline-flex flex-wrap gap-1 rounded-lg bg-[#E2E6EC]/60 p-1">
          {NOTE_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-md px-3.5 py-1.5 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                category === cat
                  ? 'bg-white text-[#0B1220] shadow-xs'
                  : 'text-[#475569] hover:text-[#0B1220]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Row 1: Notes */}
        <div className="space-y-5">
          <div className="flex items-center justify-between border-b border-[#E2E6EC] pb-3">
            <div className="flex items-center gap-2.5">
              <BookOpen className="h-5 w-5 text-[#A66E12]" />
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#0B1220]">
                Notes{' '}
                <span className="font-bn text-lg font-normal text-[#64748B]">
                  (নোটস)
                </span>
              </h2>
            </div>
            <span className="font-mono-num text-xs text-[#64748B]">
              {notes.length} items
            </span>
          </div>

          {notes.length === 0 ? (
            <p className="font-bn text-sm text-[#64748B] py-6">
              এই ক্যাটাগরিতে এখনো কোনো নোট যুক্ত করা হয়নি।
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {notes.map((item) => renderCard(item, 'Read Note'))}
            </div>
          )}
        </div>

        {/* Row 2: Suggestions */}
        <div className="space-y-5">
          <div className="flex items-center justify-between border-b border-[#E2E6EC] pb-3">
            <div className="flex items-center gap-2.5">
              <Lightbulb className="h-5 w-5 text-[#A66E12]" />
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#0B1220]">
                Suggestions{' '}
                <span className="font-bn text-lg font-normal text-[#64748B]">
                  (সাজেশন)
                </span>
              </h2>
            </div>
            <span className="font-mono-num text-xs text-[#64748B]">
              {suggestions.length} items
            </span>
          </div>

          {suggestions.length === 0 ? (
            <p className="font-bn text-sm text-[#64748B] py-6">
              এই ক্যাটাগরিতে এখনো কোনো সাজেশন যুক্ত করা হয়নি।
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {suggestions.map((item) => renderCard(item, 'View Suggestion'))}
            </div>
          )}
        </div>
      </section>

      {/* Detail Reader Modal */}
      {selectedItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1220]/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label={selectedItem.title}
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedItem(null);
          }}
        >
          <div
            className={`w-full ${
              selectedIsUnlocked &&
              (selectedItem.pdfData ||
                selectedItem.pdfUrl ||
                protectedAsset?.pdfData ||
                protectedAsset?.pdfUrl)
                ? 'max-w-4xl'
                : 'max-w-2xl'
            } max-h-[90vh] flex flex-col rounded-xl bg-white shadow-2xl border border-[#E2E6EC] overflow-hidden`}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#E2E6EC] px-6 py-5 shrink-0">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
                  <span>
                    {selectedItem.kind === 'note' ? 'Note' : 'Suggestion'} ·{' '}
                    {selectedItem.category} · {selectedItem.level}
                  </span>
                  <PriceTag item={selectedItem} isUnlocked={selectedIsUnlocked} />
                </div>
                <h2 className="font-display text-2xl font-semibold text-[#0B1220]">
                  {selectedItem.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                aria-label="Close"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0B1220]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="overflow-y-auto px-6 py-6 space-y-5">
              <div>
                <p className="font-bn text-sm font-medium text-[#A66E12]">
                  {selectedItem.bnTitle}
                </p>
                <p className="mt-1.5 font-bn text-sm leading-relaxed text-[#475569]">
                  {selectedItem.summary}
                </p>
              </div>

              {selectedIsPaid && !selectedIsUnlocked ? (
                <div className="rounded-xl border border-[#D99A26]/50 bg-[#FDF6E7] p-5 space-y-4">
                  <div className="flex items-start gap-3">
                    {selectedIsPending ? (
                      <Clock className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
                    ) : (
                      <Lock className="h-5 w-5 text-[#A66E12] shrink-0 mt-0.5" />
                    )}
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-[#0B1220]">
                        {selectedIsPending
                          ? 'Pending (যাচাই চলছে)'
                          : `Premium PDF — Price: ৳${selectedItem.price}`}
                      </p>
                      <p className="font-bn text-sm text-[#334155] leading-relaxed">
                        {selectedIsPending
                          ? 'আপনার পেমেন্ট রিকোয়েস্ট জমা আছে। অ্যাডমিন Approve করলেই এই PDF স্বয়ংক্রিয়ভাবে আনলক হয়ে যাবে।'
                          : 'এই PDF এর আসল লিংক সুরক্ষিত রাখা হয়েছে। bKash / Nagad / Rocket-এ পেমেন্ট করে অ্যাপ্রুভ হলেই সরাসরি আনলক হবে।'}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2.5">
                    {!selectedIsPending && (
                      <button
                        type="button"
                        onClick={() => {
                          if (!user || !user.emailVerified || !profile) {
                            setSelectedItem(null);
                            onNavigate('portal');
                            return;
                          }
                          setPayItem(selectedItem);
                        }}
                        className="inline-flex items-center gap-2 rounded-md bg-[#0B1220] px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#1E293B]"
                      >
                        {user && user.emailVerified
                          ? `Pay Now (৳${selectedItem.price})`
                          : 'Login to User Panel & Buy'}
                      </button>
                    )}
                    <a
                      href={`https://wa.me/${SITE_INFO.whatsappIntl}?text=${encodeURIComponent(
                        `Hello, I need help regarding "${selectedItem.title}" (৳${selectedItem.price}).`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-md bg-[#16A34A] px-4 py-2 text-xs sm:text-sm font-medium text-white hover:bg-[#15803D]"
                    >
                      <MessageCircle className="h-4 w-4" />
                      WhatsApp Support
                    </a>
                  </div>
                </div>
              ) : (
                <>
                  {selectedItem.points.length > 0 && (
                    <div className="divide-y divide-[#E2E6EC] rounded-lg border border-[#E2E6EC]">
                      {selectedItem.points.map((pt, idx) => (
                        <div
                          key={`${pt}-${idx}`}
                          className="flex items-start gap-3 p-4 font-bn text-sm leading-relaxed text-[#0F172A]"
                        >
                          <span className="font-mono-num text-xs font-semibold text-[#A66E12] mt-0.5 shrink-0">
                            {String(idx + 1).padStart(2, '0')}.
                          </span>
                          <span>{pt}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {selectedItem.tipBn && (
                    <div className="rounded-lg bg-[#FDF6E7] border border-[#D99A26]/30 p-4">
                      <p className="text-xs font-semibold text-[#A66E12] mb-1">
                        Exam Tip (সহজ কৌশল)
                      </p>
                      <p className="font-bn text-sm leading-relaxed text-[#0B1220]">
                        {selectedItem.tipBn}
                      </p>
                    </div>
                  )}

                  {loadingAsset && (
                    <div className="flex items-center gap-2 text-sm text-[#64748B] pt-1">
                      <Loader2 className="h-4 w-4 animate-spin text-[#A66E12]" />
                      Loading unlocked PDF...
                    </div>
                  )}

                  {selectedIsPaid &&
                    (protectedAsset?.pdfData || protectedAsset?.pdfUrl) && (
                      <div className="space-y-2 pt-2 border-t border-[#E2E6EC]">
                        <p className="font-bn text-xs font-semibold text-[#A66E12] flex items-center gap-1.5">
                          <FileText className="h-3.5 w-3.5" />
                          সংযুক্ত PDF ফাইল (Attached PDF)
                        </p>
                        <PdfViewerBlock
                          pdfUrl={protectedAsset.pdfUrl}
                          pdfData={protectedAsset.pdfData}
                          pdfName={
                            protectedAsset.pdfName || `${selectedItem.title}.pdf`
                          }
                          title={selectedItem.title}
                        />
                      </div>
                    )}

                  {!selectedIsPaid &&
                    (selectedItem.pdfData || selectedItem.pdfUrl) && (
                      <div className="space-y-2 pt-2 border-t border-[#E2E6EC]">
                        <p className="font-bn text-xs font-semibold text-[#A66E12] flex items-center gap-1.5">
                          <FileText className="h-3.5 w-3.5" />
                          সংযুক্ত PDF ফাইল (Attached PDF)
                        </p>
                        <PdfViewerBlock
                          pdfUrl={selectedItem.pdfUrl}
                          pdfData={selectedItem.pdfData}
                          pdfName={
                            selectedItem.pdfName || `${selectedItem.title}.pdf`
                          }
                          title={selectedItem.title}
                        />
                      </div>
                    )}
                </>
              )}

              <div className="flex justify-end gap-2.5 border-t border-[#E2E6EC] pt-4 print-hidden">
                {selectedIsUnlocked && (
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-2 rounded-md border border-[#E2E6EC] px-4 py-2 text-sm font-medium text-[#0B1220] hover:bg-[#F8F9FB]"
                  >
                    <Printer className="h-4 w-4" />
                    Print
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedItem(null)}
                  className="rounded-md bg-[#0B1220] px-4 py-2 text-sm font-medium text-white hover:bg-[#1E293B]"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Manual Payment Modal for Paid PDF Note */}
      {payItem && user && profile && (
        <PaymentModal
          user={user}
          profile={profile}
          targetType="note"
          targetId={payItem.id}
          targetTitle={payItem.title}
          amount={payItem.price || 0}
          onClose={() => setPayItem(null)}
          onSubmitted={(payment) => {
            onPaymentSubmitted(payment);
          }}
        />
      )}
    </div>
  );
}

