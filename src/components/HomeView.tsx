import React, { useState } from 'react';
import {
  ArrowDownToLine,
  ArrowLeft,
  Check,
  ChevronLeft,
  Copy,
  Eye,
  EyeOff,
  FileCheck2,
  MessageCircle,
  QrCode,
  Send,
  Shield,
} from 'lucide-react';
import {
  CURRENCY_SHORT,
  WalletStoreState,
  WalletTransaction,
  canModerateUser,
  formatMoney,
  getCurrentTransactions,
  getCurrentUser,
  getPendingRegistrationRequests,
  getUnreadDirectMessagesCount,
  isOwnerUser,
} from '../lib/walletState';
import { AnnouncementTicker } from './AnnouncementTicker';
import { TransactionDetailModal, TransactionRow } from './TransactionRow';
import { VerifiedBadge } from './VerifiedBadge';
import { SyriaCashPromoBanner, WalletLogo } from './WalletLogo';

export type SubFlow =
  | null
  | 'transfer'
  | 'topup'
  | 'bills'
  | 'wallet-qr'
  | 'qr-scanner'
  | 'moderation'
  | 'account-details'
  | 'identity'
  | 'security'
  | 'support'
  | 'admin-chat'
  | 'about';

interface HomeViewProps {
  state: WalletStoreState;
  onOpenFlow: (flow: Exclude<SubFlow, null>) => void;
  onOpenWalletTab: () => void;
  onNotify: (message: string) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  state,
  onOpenFlow,
  onOpenWalletTab,
  onNotify,
}) => {
  const [balanceHidden, setBalanceHidden] = useState(false);
  const [copied, setCopied] = useState(false);
  const [selectedTx, setSelectedTx] = useState<WalletTransaction | null>(null);

  const user = getCurrentUser(state)!;
  const isOwner = isOwnerUser(state);
  const canModerate = canModerateUser(state);
  const recentTx = getCurrentTransactions(state).slice(0, 4);
  const unreadDirectCount = getUnreadDirectMessagesCount(state);
  const pendingRegCount = canModerate ? getPendingRegistrationRequests(state).length : 0;

  const copyWalletNumber = async () => {
    try {
      await navigator.clipboard.writeText(user.walletNumber);
      setCopied(true);
      onNotify(`تم نسخ رقم المحفظة: ${user.walletNumber}`);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      onNotify(`رقم محفظتك: ${user.walletNumber}`);
    }
  };

  return (
    <div className="space-y-6">
      {state.announcement && <AnnouncementTicker text={state.announcement} />}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 xl:items-start">
        {/* Primary Column */}
        <div className="space-y-5 xl:col-span-7">
          {/* Hero Balance Card */}
          <section
            aria-label="ملخص الرصيد والمحفظة"
            className="relative overflow-hidden rounded-3xl bg-gradient-to-l from-[#006B37] via-[#00A64F] to-[#45D978] p-6 text-white shadow-md sm:p-7"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -left-12 -top-12 h-44 w-44 rounded-full bg-white/15 blur-2xl"
            />

            <div className="relative z-10 flex items-start justify-between gap-4">
              <div className="flex min-w-0 items-center gap-3">
                <WalletLogo size={50} />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h2 className="truncate font-display text-lg font-extrabold text-white sm:text-xl">
                      {user.displayName}
                    </h2>
                    {user.verified && <VerifiedBadge size={19} />}
                    {isOwner && (
                      <span className="text-[11px] font-bold text-[#E7FFF0] whitespace-nowrap">
                        · المالك
                      </span>
                    )}
                    {!isOwner && canModerate && (
                      <span className="text-[11px] font-bold text-[#E7FFF0] whitespace-nowrap">
                        · إداري
                      </span>
                    )}
                  </div>
                  <p className="truncate text-xs text-emerald-50/90 sm:text-sm">
                    محفظتك المالية بكل أمان
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setBalanceHidden((prev) => !prev)}
                aria-label={balanceHidden ? 'إظهار الرصيد' : 'إخفاء الرصيد'}
                className="flex min-h-[40px] items-center gap-1.5 rounded-xl bg-white/15 px-3 py-2 text-xs font-bold text-white backdrop-blur-sm transition-colors hover:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white whitespace-nowrap shrink-0"
              >
                {balanceHidden ? (
                  <>
                    <Eye className="h-4 w-4" aria-hidden="true" />
                    <span>إظهار الرصيد</span>
                  </>
                ) : (
                  <>
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                    <span>إخفاء الرصيد</span>
                  </>
                )}
              </button>
            </div>

            <div className="relative z-10 mt-6">
              <p className="text-xs font-medium text-emerald-50/90">الرصيد المتاح</p>
              <div className="mt-1 flex flex-wrap items-baseline gap-2.5">
                <p
                  data-testid="home-balance"
                  className="font-mono text-3xl font-bold tracking-tight text-white tabular-nums sm:text-4xl"
                  dir="ltr"
                >
                  {balanceHidden ? '••••••••' : formatMoney(user.balance)}
                </p>
                <span className="text-base font-bold text-emerald-50">
                  {CURRENCY_SHORT}
                </span>
              </div>
            </div>

            <div className="relative z-10 mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/20 pt-4">
              <div className="text-xs sm:text-sm">
                <span className="text-emerald-50/90">رقم المحفظة: </span>
                <span
                  data-testid="wallet-number"
                  className="font-mono font-semibold text-white"
                  dir="ltr"
                >
                  {user.walletNumber}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onOpenFlow('wallet-qr')}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-white/15 px-3 py-1.5 text-xs font-bold text-white transition-colors hover:bg-white/25 whitespace-nowrap shrink-0"
                >
                  <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>مشاركة QR</span>
                </button>
                <button
                  type="button"
                  onClick={copyWalletNumber}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-[#003D28] transition-colors hover:bg-emerald-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white whitespace-nowrap shrink-0"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#008B45]" aria-hidden="true" />
                      <span>تم النسخ</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 text-[#008B45]" aria-hidden="true" />
                      <span>نسخ الرقم</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </section>

          {/* Account Verification Prompt (when not yet verified) */}
          {!user.verified && (
            <button
              type="button"
              onClick={() => onOpenFlow('identity')}
              className="flex min-h-[64px] w-full items-center justify-between gap-3 rounded-2xl border border-[#F5D393] bg-[#FFF7E8] px-4 py-3.5 text-right transition-colors hover:bg-[#FEF0D4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B7791F]"
            >
              <span className="flex items-center gap-3">
                <FileCheck2 className="h-5 w-5 shrink-0 text-[#B7791F]" aria-hidden="true" />
                <span>
                  <span className="block text-sm font-extrabold text-[#5C3B08]">
                    توثيق الحساب
                  </span>
                  <span className="block text-xs text-[#7B5212]">
                    أكمل بياناتك وأرفق صورة الهوية مع الوجه من الجهتين للحصول على علامة التوثيق الخضراء.
                  </span>
                </span>
              </span>
              <ChevronLeft className="h-4 w-4 shrink-0 text-[#B7791F]" aria-hidden="true" />
            </button>
          )}

          {/* Owner / Admin Moderation Shortcut */}
          {canModerate && (
            <button
              type="button"
              data-testid="home-moderation-shortcut"
              onClick={() => onOpenFlow('moderation')}
              className="flex min-h-[52px] w-full items-center justify-between gap-3 rounded-2xl border border-[#008B45]/25 bg-[#E9F7F0] px-5 py-3.5 text-right text-[#003D28] transition-colors hover:bg-[#DCF2E7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#008B45]"
            >
              <span className="flex items-center gap-3">
                <Shield className="h-5 w-5 text-[#008B45]" aria-hidden="true" />
                <span>
                  <span className="block text-sm font-extrabold">
                    {isOwner ? 'لوحة المالك والإدارة' : 'لوحة الإشراف'}
                  </span>
                  {pendingRegCount > 0 && (
                    <span className="block text-xs font-bold text-[#B45309]">
                      {pendingRegCount} طلب حساب جديد بانتظار القبول أو الرفض
                    </span>
                  )}
                </span>
              </span>
              <span className="flex items-center gap-2 shrink-0">
                {pendingRegCount > 0 && (
                  <span className="rounded-lg bg-[#008B45] px-2 py-0.5 font-mono text-xs font-extrabold text-white">
                    {pendingRegCount}
                  </span>
                )}
                <ArrowLeft className="h-4 w-4 text-[#008B45]" aria-hidden="true" />
              </span>
            </button>
          )}

          {/* Unread Direct Management Chat Banner (for regular users) */}
          {!isOwner && unreadDirectCount > 0 && (
            <button
              type="button"
              data-testid="home-admin-chat-banner"
              onClick={() => onOpenFlow('admin-chat')}
              className="flex min-h-[60px] w-full items-center justify-between gap-3 rounded-2xl border border-[#008B45]/30 bg-[#EAF7F0] px-4 py-3 text-right transition-colors hover:bg-[#DCF2E7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#008B45]"
            >
              <span className="flex items-center gap-3">
                <MessageCircle className="h-5 w-5 shrink-0 text-[#008B45]" aria-hidden="true" />
                <span>
                  <span className="block text-sm font-extrabold text-[#003D28]">
                    لديك {unreadDirectCount} رسالة جديدة من فريق الإدارة
                  </span>
                  <span className="block text-xs text-[#3C5C4F]">
                    اضغط لفتح المحادثة المباشرة والرد أو إرفاق الوثائق المطلوبة.
                  </span>
                </span>
              </span>
              <ChevronLeft className="h-4 w-4 shrink-0 text-[#008B45]" aria-hidden="true" />
            </button>
          )}

          {/* Quick Actions: الإرسال & الاستلام ONLY on Home (Rules 11-13) */}
          <section aria-label="العمليات السريعة" className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                data-testid="home-action-send"
                onClick={() => onOpenFlow('transfer')}
                className="flex min-h-[84px] items-center justify-center gap-3 rounded-2xl bg-[#008B45] px-4 py-4 text-white shadow-sm transition-all hover:bg-[#007339] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#008B45]"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15">
                  <Send className="h-5 w-5 text-white" aria-hidden="true" />
                </div>
                <span className="font-display text-base font-extrabold whitespace-nowrap">
                  الإرسال
                </span>
              </button>

              <button
                type="button"
                data-testid="home-action-receive"
                onClick={() => onOpenFlow('wallet-qr')}
                className="flex min-h-[84px] items-center justify-center gap-3 rounded-2xl border border-[#008B45]/30 bg-[#EAF7F0] px-4 py-4 text-[#003D28] transition-all hover:bg-[#DCF2E7] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#008B45]"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#008B45]/15">
                  <ArrowDownToLine className="h-5 w-5 text-[#008B45]" aria-hidden="true" />
                </div>
                <span className="font-display text-base font-extrabold whitespace-nowrap">
                  الاستلام
                </span>
              </button>
            </div>
          </section>

          <SyriaCashPromoBanner />
        </div>

        {/* Secondary Column: Recent Transactions */}
        <section aria-label="آخر المعاملات" className="xl:col-span-5">
          <div className="overflow-hidden rounded-2xl border border-[#E1EAE4] bg-white">
            <div className="flex items-center justify-between border-b border-[#E1EAE4] px-5 py-4">
              <h3 className="font-display text-base font-extrabold text-[#13241D]">
                آخر المعاملات
              </h3>
              <button
                type="button"
                onClick={onOpenWalletTab}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold text-[#008B45] hover:bg-[#008B45]/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#008B45] whitespace-nowrap shrink-0"
              >
                <span>عرض الكل</span>
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            {recentTx.length === 0 ? (
              <div className="px-5 py-10 text-center">
                <p className="text-sm font-bold text-[#13241D]">لا توجد معاملات بعد</p>
                <p className="mt-1 text-xs text-[#546B62]">
                  ستظهر عملياتك هنا بعد تنفيذها داخل التطبيق.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-[#EEF3F1]">
                {recentTx.map((tx) => (
                  <TransactionRow
                    key={tx.id}
                    transaction={tx}
                    onSelect={setSelectedTx}
                  />
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>

      <TransactionDetailModal
        transaction={selectedTx}
        onClose={() => setSelectedTx(null)}
      />
    </div>
  );
};
