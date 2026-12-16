import React from 'react';
import { ArrowDownLeft, ArrowUpRight, X } from 'lucide-react';
import {
  CURRENCY_SHORT,
  WalletTransaction,
  formatDateTime,
  formatMoney,
} from '../lib/walletState';

interface TransactionRowProps {
  transaction: WalletTransaction;
  showDetails?: boolean;
  onSelect?: (tx: WalletTransaction) => void;
}

export const TransactionRow: React.FC<TransactionRowProps> = ({
  transaction,
  showDetails = false,
  onSelect,
}) => {
  const isIncoming = transaction.incoming;

  return (
    <li>
      <button
        type="button"
        onClick={() => onSelect?.(transaction)}
        className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-right transition-colors hover:bg-[#F7FAF8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#008B45]"
      >
        <div className="flex min-w-0 items-center gap-3">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
              isIncoming
                ? 'bg-[#008B45]/10 text-[#008B45]'
                : 'bg-[#E53935]/10 text-[#E53935]'
            }`}
          >
            {isIncoming ? (
              <ArrowDownLeft className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            )}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-[#13241D]">
              {transaction.title}
            </p>
            <p className="mt-0.5 text-xs text-[#546B62] tabular-nums">
              {formatDateTime(transaction.createdAt)}
            </p>
            {showDetails && transaction.details && (
              <p className="mt-0.5 truncate text-xs text-[#425B52]">
                {transaction.details}
              </p>
            )}
          </div>
        </div>

        <div className="shrink-0 text-left" dir="ltr">
          <span
            className={`block font-mono text-sm font-bold tabular-nums ${
              isIncoming ? 'text-[#008B45]' : 'text-[#E53935]'
            }`}
          >
            {isIncoming ? '+' : '−'}
            {formatMoney(transaction.amount)}
          </span>
          <span className="block text-[11px] text-[#546B62]" dir="rtl">
            {CURRENCY_SHORT}
          </span>
        </div>
      </button>
    </li>
  );
};

interface TransactionDetailModalProps {
  transaction: WalletTransaction | null;
  onClose: () => void;
}

export const TransactionDetailModal: React.FC<TransactionDetailModalProps> = ({
  transaction,
  onClose,
}) => {
  if (!transaction) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="tx-detail-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-sm rounded-3xl border border-[#E1EAE4] bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between gap-2">
          <h3
            id="tx-detail-title"
            className="font-display text-lg font-extrabold text-[#003D28]"
          >
            تفاصيل العملية
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[#546B62] hover:bg-[#F0F5F3]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 space-y-2.5 text-sm text-[#13241D]">
          <p className="font-bold">{transaction.title}</p>
          {transaction.details && (
            <p className="text-xs text-[#546B62]">{transaction.details}</p>
          )}
          <p
            className={`pt-1 font-mono text-xl font-black tabular-nums ${
              transaction.incoming ? 'text-[#008B45]' : 'text-[#E53935]'
            }`}
            dir="ltr"
          >
            {transaction.incoming ? '+' : '−'}
            {formatMoney(transaction.amount)}{' '}
            <span className="font-sans text-xs font-bold" dir="rtl">
              {CURRENCY_SHORT}
            </span>
          </p>
          <div className="space-y-1 border-t border-[#EEF3F1] pt-3 text-xs text-[#546B62]">
            <p>
              الحالة: <strong className="text-[#13241D]">{transaction.status}</strong>
            </p>
            <p>
              التاريخ: <span className="tabular-nums">{formatDateTime(transaction.createdAt)}</span>
            </p>
            <p>
              رقم العملية:{' '}
              <span className="font-mono text-[#13241D]" dir="ltr">
                {transaction.id}
              </span>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 min-h-[44px] w-full rounded-xl bg-[#008B45] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#007339]"
        >
          إغلاق
        </button>
      </div>
    </div>
  );
};
