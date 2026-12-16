import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowDownToLine,
  ArrowUpRight,
  QrCode,
  Search,
  Send,
} from 'lucide-react';
import {
  CURRENCY_SHORT,
  StatementFilter,
  WalletStoreState,
  WalletTransaction,
  filterTransactions,
  formatMoney,
  getCurrentTransactions,
  getCurrentUser,
} from '../lib/walletState';
import { TransactionDetailModal, TransactionRow } from './TransactionRow';

interface WalletViewProps {
  state: WalletStoreState;
  onStartTransfer: () => void;
  onOpenWalletQr: () => void;
  onNotify: (message: string) => void;
}

export const WalletView: React.FC<WalletViewProps> = ({
  state,
  onStartTransfer,
  onOpenWalletQr,
}) => {
  const [filter, setFilter] = useState<StatementFilter>('all');
  const [query, setQuery] = useState('');
  const [selectedTx, setSelectedTx] = useState<WalletTransaction | null>(null);

  const user = getCurrentUser(state)!;
  const userTransactions = useMemo(() => getCurrentTransactions(state), [state]);
  const latestTransactions = useMemo(() => userTransactions.slice(0, 4), [userTransactions]);

  const filtered = useMemo(
    () => filterTransactions(userTransactions, filter, query),
    [userTransactions, filter, query]
  );

  const totals = useMemo(() => {
    let incoming = 0;
    let outgoing = 0;
    for (const tx of userTransactions) {
      if (tx.incoming) incoming += tx.amount;
      else outgoing += tx.amount;
    }
    return { incoming, outgoing };
  }, [userTransactions]);

  return (
    <div className="space-y-6">
      {/* Summary Header */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <section className="flex items-start justify-between gap-3 rounded-2xl border border-[#E1EAE4] bg-white p-5">
          <div>
            <p className="text-xs font-medium text-[#546B62]">الرصيد المتاح</p>
            <p
              className="mt-1.5 font-mono text-2xl font-bold text-[#003D28] tabular-nums"
              dir="ltr"
            >
              {formatMoney(user.balance)}{' '}
              <span className="font-sans text-sm font-bold text-[#008B45]" dir="rtl">
                {CURRENCY_SHORT}
              </span>
            </p>
            <p className="mt-2.5 text-xs text-[#546B62]">
              رقم المحفظة:{' '}
              <span className="font-mono font-semibold text-[#13241D]" dir="ltr">
                {user.walletNumber}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenWalletQr}
            aria-label="عرض رمز QR لمحفظتي"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#D4E2DC] bg-[#F7FAF8] text-[#008B45] hover:bg-[#EAF7F0]"
          >
            <QrCode className="h-5 w-5" aria-hidden="true" />
          </button>
        </section>

        <section className="flex items-center justify-between rounded-2xl border border-[#E1EAE4] bg-white p-5">
          <div>
            <p className="text-xs font-medium text-[#546B62]">إجمالي الوارد</p>
            <p
              className="mt-1.5 font-mono text-xl font-bold text-[#008B45] tabular-nums"
              dir="ltr"
            >
              +{formatMoney(totals.incoming)}
            </p>
            <p className="mt-1 text-xs text-[#546B62]">{CURRENCY_SHORT}</p>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#008B45]/10 text-[#008B45]">
            <ArrowDownLeft className="h-5 w-5" aria-hidden="true" />
          </div>
        </section>

        <section className="flex items-center justify-between rounded-2xl border border-[#E1EAE4] bg-white p-5">
          <div>
            <p className="text-xs font-medium text-[#546B62]">إجمالي الصادر</p>
            <p
              className="mt-1.5 font-mono text-xl font-bold text-[#E53935] tabular-nums"
              dir="ltr"
            >
              −{formatMoney(totals.outgoing)}
            </p>
            <p className="mt-1 text-xs text-[#546B62]">{CURRENCY_SHORT}</p>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E53935]/10 text-[#E53935]">
            <ArrowUpRight className="h-5 w-5" aria-hidden="true" />
          </div>
        </section>
      </div>

      {/* Send & Receive Side-by-Side inside Wallet */}
      <section aria-label="الإرسال والاستلام" className="grid grid-cols-2 gap-3">
        <button
          type="button"
          data-testid="wallet-action-send"
          onClick={onStartTransfer}
          className="flex min-h-[64px] items-center justify-center gap-3 rounded-2xl bg-[#008B45] px-5 py-3.5 text-white shadow-sm transition-colors hover:bg-[#007339]"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15">
            <Send className="h-5 w-5 text-white" aria-hidden="true" />
          </div>
          <span className="font-display text-base font-extrabold whitespace-nowrap">
            الإرسال
          </span>
        </button>

        <button
          type="button"
          data-testid="wallet-action-receive"
          onClick={onOpenWalletQr}
          className="flex min-h-[64px] items-center justify-center gap-3 rounded-2xl border border-[#008B45]/30 bg-[#EAF7F0] px-5 py-3.5 text-[#003D28] transition-colors hover:bg-[#DCF2E7]"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#008B45]/15">
            <ArrowDownToLine className="h-5 w-5 text-[#008B45]" aria-hidden="true" />
          </div>
          <span className="font-display text-base font-extrabold whitespace-nowrap">
            الاستلام
          </span>
        </button>
      </section>

      {/* Recent Transactions Section inside Wallet (آخر المعاملات) */}
      <section
        aria-label="آخر المعاملات في المحفظة"
        data-testid="wallet-recent-transactions"
        className="overflow-hidden rounded-2xl border border-[#E1EAE4] bg-white"
      >
        <div className="flex items-center justify-between border-b border-[#E1EAE4] px-5 py-4">
          <div>
            <h2 className="font-display text-base font-extrabold text-[#003D28]">
              آخر المعاملات
            </h2>
            <p className="text-xs text-[#546B62]">أحدث العمليات المنفّذة على محفظتك</p>
          </div>
          <span className="font-mono text-xs font-bold text-[#008B45]">
            {latestTransactions.length} / {userTransactions.length}
          </span>
        </div>

        {latestTransactions.length === 0 ? (
          <div className="px-5 py-8 text-center">
            <p className="text-sm font-bold text-[#13241D]">لا توجد معاملات حديثة بعد</p>
            <p className="mt-1 text-xs text-[#546B62]">
              ستظهر أحدث عمليات الإرسال والاستلام والدفع هنا فور تنفيذها.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[#EEF3F1]">
            {latestTransactions.map((tx) => (
              <TransactionRow
                key={`recent-${tx.id}`}
                transaction={tx}
                showDetails
                onSelect={setSelectedTx}
              />
            ))}
          </ul>
        )}
      </section>

      {/* Full Statement Ledger */}
      <section className="overflow-hidden rounded-2xl border border-[#E1EAE4] bg-white">
        <div className="flex flex-col gap-3 border-b border-[#E1EAE4] p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div>
            <h2 className="font-display text-lg font-extrabold text-[#003D28]">
              كشف الحساب الكامل
            </h2>
            <p className="text-xs text-[#546B62]">
              {filtered.length} معاملة · اضغط على أي عملية لعرض التفاصيل
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 sm:w-56 sm:flex-none">
              <Search
                className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B8278]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="ابحث في المعاملات"
                placeholder="ابحث في المعاملات"
                className="w-full rounded-xl border border-[#D4E2DC] bg-[#FAFDFC] py-2 pr-9 pl-3 text-xs text-[#13241D] placeholder:text-[#869B92] focus:border-[#008B45] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#008B45]/20"
              />
            </div>

            <div
              role="group"
              aria-label="تصفية المعاملات"
              className="inline-flex rounded-xl bg-[#F0F5F3] p-1"
            >
              {(
                [
                  { id: 'all', label: 'الكل' },
                  { id: 'incoming', label: 'الوارد' },
                  { id: 'outgoing', label: 'الصادر' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setFilter(item.id)}
                  className={`min-h-[34px] rounded-lg px-3 py-1 text-xs font-bold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#008B45] ${
                    filter === item.id
                      ? 'bg-white text-[#003D28] shadow-xs'
                      : 'text-[#546B62] hover:text-[#003D28]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <p className="text-sm font-bold text-[#13241D]">لا توجد نتائج</p>
            <p className="mt-1 text-xs text-[#546B62]">
              لم نعثر على معاملات مطابقة للبحث أو التصفية الحالية.
            </p>
            <button
              type="button"
              onClick={onStartTransfer}
              className="mt-4 inline-flex min-h-[42px] items-center justify-center rounded-xl bg-[#008B45] px-5 py-2 text-xs font-bold text-white hover:bg-[#007339]"
            >
              الإرسال الآن
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-[#EEF3F1]">
            {filtered.map((tx) => (
              <TransactionRow
                key={tx.id}
                transaction={tx}
                showDetails
                onSelect={setSelectedTx}
              />
            ))}
          </ul>
        )}
      </section>

      <div className="flex justify-start">
        <button
          type="button"
          onClick={onOpenWalletQr}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#D4E2DC] bg-white px-4 py-2 text-sm font-bold text-[#003D28] hover:bg-[#F7FAF8]"
        >
          <QrCode className="h-4 w-4 text-[#008B45]" aria-hidden="true" />
          <span>مشاركة رقم المحفظة مع رمز QR</span>
        </button>
      </div>

      <TransactionDetailModal
        transaction={selectedTx}
        onClose={() => setSelectedTx(null)}
      />
    </div>
  );
};
