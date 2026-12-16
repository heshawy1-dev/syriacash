import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Droplets,
  ImageUp,
  Info,
  QrCode,
  Receipt,
  ScanLine,
  Send,
  Smartphone,
  Wifi,
  X,
  Zap,
} from 'lucide-react';
import {
  BILL_SERVICES,
  BillService,
  CURRENCY_SHORT,
  TELECOM_NETWORKS,
  TelecomNetwork,
  WalletStoreState,
  formatMoney,
  normalizeLocalizedDigits,
  validateScannedWalletQr,
} from '../lib/walletState';
import { decodeQrImageFile } from '../lib/qrDecoder';

interface ConfirmDialogState {
  title: string;
  message: string;
  onConfirm: () => void;
}

const LocalConfirmModal: React.FC<{
  dialog: ConfirmDialogState | null;
  onCancel: () => void;
}> = ({ dialog, onCancel }) => {
  if (!dialog) return null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-local-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-sm rounded-3xl border border-[#E1EAE4] bg-white p-6 shadow-xl">
        <h3
          id="confirm-local-title"
          className="font-display text-lg font-extrabold text-[#003D28]"
        >
          {dialog.title}
        </h3>
        <p className="mt-2.5 text-sm leading-relaxed text-[#13241D]">
          {dialog.message}
        </p>
        <div className="mt-5 flex gap-2.5">
          <button
            type="button"
            onClick={dialog.onConfirm}
            className="min-h-[44px] flex-1 rounded-xl bg-[#008B45] px-4 py-2 text-sm font-bold text-white hover:bg-[#007339]"
          >
            تأكيد
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[44px] rounded-xl border border-[#D4E2DC] bg-white px-4 py-2 text-sm font-bold text-[#334A42]"
          >
            رجوع
          </button>
        </div>
      </div>
    </div>
  );
};

interface FlowShellProps {
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  balance: number;
  onBack: () => void;
  children: React.ReactNode;
}

const FlowShell: React.FC<FlowShellProps> = ({
  title,
  subtitle,
  icon,
  balance,
  onBack,
  children,
}) => (
  <div className="mx-auto max-w-2xl space-y-5">
    <div className="flex items-center justify-between gap-3">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#E1EAE4] bg-white px-4 py-2 text-sm font-bold text-[#003D28] transition-colors hover:bg-[#F0F7F4] whitespace-nowrap shrink-0"
      >
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
        <span>رجوع</span>
      </button>

      <div className="text-left text-xs text-[#546B62]">
        <span>الرصيد المتاح: </span>
        <span className="font-mono font-bold text-[#003D28] tabular-nums" dir="ltr">
          {formatMoney(balance)}
        </span>{' '}
        <span>{CURRENCY_SHORT}</span>
      </div>
    </div>

    {/* Service Hero matching Flutter _ServiceHero */}
    <section className="flex items-center gap-4 rounded-3xl bg-gradient-to-l from-[#003D28] to-[#008B45] p-5 text-white sm:p-6">
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-[#9DF64A]">
        {icon}
      </div>
      <div>
        <h2 className="font-display text-lg font-extrabold text-white sm:text-xl">
          {title}
        </h2>
        <p className="mt-0.5 text-xs text-emerald-100/85 sm:text-sm">{subtitle}</p>
      </div>
    </section>

    <section className="rounded-3xl border border-[#E1EAE4] bg-white p-6 sm:p-7">
      {children}
    </section>
  </div>
);

/* ================================================================
   1. Transfer Money View (الإرسال — مع رفع صورة رمز QR والتحقق الصارم)
   ================================================================ */
interface TransferViewProps {
  state: WalletStoreState;
  balance: number;
  initialWalletNumber?: string;
  onBack: () => void;
  onOpenScanner: () => void;
  onSubmitTransfer: (walletNumber: string, amount: number) => string | null;
}

export const TransferView: React.FC<TransferViewProps> = ({
  state,
  balance,
  initialWalletNumber,
  onBack,
  onOpenScanner,
  onSubmitTransfer,
}) => {
  const [wallet, setWallet] = useState(initialWalletNumber ?? '');
  const [amountText, setAmountText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<ConfirmDialogState | null>(null);
  const [qrDecoding, setQrDecoding] = useState(false);
  const [qrFileName, setQrFileName] = useState('');
  const [qrStatus, setQrStatus] = useState<'idle' | 'valid' | 'invalid'>('idle');
  const [qrVerifiedRecipient, setQrVerifiedRecipient] = useState<{
    walletNumber: string;
    recipientName: string;
  } | null>(null);
  const [qrError, setQrError] = useState<string | null>(null);
  const qrInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (initialWalletNumber) {
      setWallet(initialWalletNumber.trim().toUpperCase());
      setError(null);
      setQrStatus('idle');
      setQrError(null);
    }
  }, [initialWalletNumber]);

  const clearUploadedQr = () => {
    setQrFileName('');
    setQrStatus('idle');
    setQrVerifiedRecipient(null);
    setQrError(null);
  };

  const handleUploadQrImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setError(null);
    setQrError(null);
    setQrVerifiedRecipient(null);
    setQrFileName(file.name);
    setQrDecoding(true);

    try {
      const decoded = await decodeQrImageFile(file);
      if (!decoded) {
        setQrStatus('invalid');
        setWallet('');
        setQrError(
          'تعذر العثور على رمز QR صالح في الصورة المرفقة. يُمنع إتمام الإرسال إلا بعد رفع صورة رمز QR صحيحة وموثوقة.'
        );
        return;
      }

      const validation = validateScannedWalletQr(state, decoded);
      if (!validation.ok) {
        setQrStatus('invalid');
        setWallet('');
        setQrError(validation.error);
        return;
      }

      setQrStatus('valid');
      setQrVerifiedRecipient({
        walletNumber: validation.walletNumber,
        recipientName: validation.recipientName,
      });
      setWallet(validation.walletNumber);
    } catch {
      setQrStatus('invalid');
      setWallet('');
      setQrError('تعذر قراءة صورة رمز QR. يرجى رفع صورة واضحة لرمز محفظة سوريا كاش.');
    } finally {
      setQrDecoding(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (qrStatus === 'invalid') {
      setError(
        qrError || 'لا يمكن إتمام التحويل لأن صورة رمز QR المرفقة غير صالحة أو غير موثوقة.'
      );
      return;
    }

    const parsed = Number.parseInt(amountText.trim(), 10);
    if (!wallet.trim() || Number.isNaN(parsed) || parsed <= 0) {
      setError('أدخل رقم المحفظة أو ارفع صورة رمز QR صالحة، وحدد المبلغ بشكل صحيح.');
      return;
    }
    const trimmedWallet = wallet.trim().toUpperCase();
    setConfirm({
      title: 'تأكيد الإرسال',
      message: qrVerifiedRecipient
        ? `سيتم إرسال مبلغ ${formatMoney(parsed)} ${CURRENCY_SHORT} إلى ${qrVerifiedRecipient.recipientName} (${trimmedWallet}).`
        : `سيتم إرسال مبلغ ${formatMoney(parsed)} ${CURRENCY_SHORT} إلى المحفظة ${trimmedWallet}.`,
      onConfirm: () => {
        setConfirm(null);
        const err = onSubmitTransfer(trimmedWallet, parsed);
        if (err) setError(err);
      },
    });
  };

  return (
    <>
      <FlowShell
        title="الإرسال إلى محفظة"
        subtitle="أرسل المبلغ عبر رقم المحفظة أو برفع صورة رمز QR أو مسحه بالكاميرا."
        icon={<Send className="h-6 w-6" aria-hidden="true" />}
        balance={balance}
        onBack={onBack}
      >
        {error && (
          <div
            role="alert"
            data-testid="transfer-submit-error"
            className="mb-4 rounded-xl border border-[#E53935]/30 bg-[#FEF2F2] px-4 py-3 text-sm font-medium text-[#B91C1C]"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4" autoComplete="off" noValidate>
          {/* Dedicated QR Image Upload Section (Rules 17-20) */}
          <div className="rounded-2xl border border-dashed border-[#A6D3BA] bg-[#F5FBF8] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <QrCode className="h-5 w-5 text-[#008B45]" aria-hidden="true" />
                <div>
                  <p className="text-sm font-extrabold text-[#003D28]">
                    الإرسال عبر رفع صورة رمز QR
                  </p>
                  <p className="text-[11px] text-[#546B62]">
                    ارفع صورة رمز QR الخاص بالمحفظة المستلمة ليتم فحصه والتحقق من موثوقيته تلقائياً.
                  </p>
                </div>
              </div>

              <input
                ref={qrInputRef}
                id="transfer-qr-upload"
                data-testid="transfer-qr-upload-input"
                type="file"
                accept="image/*"
                onChange={handleUploadQrImage}
                className="sr-only"
                aria-label="رفع صورة رمز QR للمستلم"
              />

              <button
                type="button"
                data-testid="transfer-qr-upload-btn"
                disabled={qrDecoding}
                onClick={() => qrInputRef.current?.click()}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#003D28] px-3.5 py-2 text-xs font-extrabold text-white transition-colors hover:bg-[#00593B] disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                <ImageUp className="h-4 w-4 text-[#9DF64A]" aria-hidden="true" />
                <span>{qrDecoding ? 'جارٍ فحص رمز QR...' : 'رفع صورة رمز QR'}</span>
              </button>
            </div>

            {qrStatus === 'valid' && qrVerifiedRecipient && (
              <div
                data-testid="transfer-qr-verified-badge"
                className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-[#16A34A]/35 bg-[#ECFDF3] px-3.5 py-2.5 text-xs text-[#166534]"
              >
                <span className="flex items-center gap-2 font-bold">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#16A34A]" aria-hidden="true" />
                  <span>
                    تم التحقق من رمز QR بنجاح: {qrVerifiedRecipient.recipientName} (
                    <span className="font-mono" dir="ltr">
                      {qrVerifiedRecipient.walletNumber}
                    </span>
                    )
                  </span>
                </span>
                <button
                  type="button"
                  onClick={clearUploadedQr}
                  aria-label="إزالة صورة رمز QR"
                  className="rounded-lg p-1 text-[#166534] hover:bg-white/70"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            )}

            {qrStatus === 'invalid' && qrError && (
              <div
                role="alert"
                data-testid="transfer-qr-error"
                className="mt-3 flex items-start justify-between gap-2 rounded-xl border border-[#E53935]/35 bg-[#FEF2F2] px-3.5 py-2.5 text-xs font-bold text-[#B91C1C]"
              >
                <span className="flex items-start gap-2">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    {qrFileName ? `(${qrFileName}) ` : ''}
                    {qrError}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={clearUploadedQr}
                  aria-label="إزالة الصورة غير الصالحة"
                  className="rounded-lg p-1 text-[#B91C1C] hover:bg-white/70"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>

          <div>
            <label
              htmlFor="transfer-wallet"
              className="mb-1.5 block text-sm font-semibold text-[#13241D]"
            >
              رقم محفظة المستلم
            </label>
            <div className="relative">
              <input
                id="transfer-wallet"
                type="text"
                dir="ltr"
                autoComplete="off"
                value={wallet}
                onChange={(e) => {
                  setWallet(e.target.value.toUpperCase());
                  if (qrStatus !== 'idle') clearUploadedQr();
                }}
                placeholder="مثال: SC-12345678"
                className="w-full rounded-xl border border-[#D4E2DC] bg-[#FAFDFC] py-3 pr-4 pl-14 text-right font-mono text-sm text-[#13241D] placeholder:font-sans placeholder:text-[#869B92] focus:border-[#008B45] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#008B45]/20"
              />
              <button
                type="button"
                onClick={onOpenScanner}
                aria-label="مسح رمز QR بالكاميرا"
                title="مسح رمز QR بالكاميرا"
                className="absolute left-1.5 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-[#008B45] transition-colors hover:bg-[#EAF7F0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#008B45]"
              >
                <ScanLine className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="transfer-amount"
              className="mb-1.5 block text-sm font-semibold text-[#13241D]"
            >
              المبلغ
            </label>
            <div className="relative">
              <input
                id="transfer-amount"
                type="text"
                inputMode="numeric"
                dir="ltr"
                value={amountText}
                onChange={(e) => setAmountText(e.target.value.replace(/\D/g, ''))}
                placeholder="أدخل المبلغ يدوياً"
                className="w-full rounded-xl border border-[#D4E2DC] bg-[#FAFDFC] py-3 pr-4 pl-28 text-right font-mono text-sm text-[#13241D] placeholder:font-sans placeholder:text-[#869B92] focus:border-[#008B45] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#008B45]/20"
              />
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-[#008B45]">
                {CURRENCY_SHORT}
              </span>
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-xl border border-[#CDE8D6] bg-[#EAF5EE] p-3.5 text-xs leading-relaxed text-[#003D28]">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#008B45]" aria-hidden="true" />
            <p>
              ارفع صورة رمز QR الخاصة بمحفظة المستلم أو أدخل رقم المحفظة يدوياً. لا يمكن إتمام
              الإرسال في حال كان رمز QR غير صالح أو غير موثوق.
            </p>
          </div>

          <button
            type="submit"
            data-testid="transfer-submit-btn"
            disabled={qrStatus === 'invalid' || qrDecoding}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#008B45] px-5 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#007339] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            <span>متابعة الإرسال</span>
          </button>
        </form>
      </FlowShell>

      <LocalConfirmModal dialog={confirm} onCancel={() => setConfirm(null)} />
    </>
  );
};

/* ================================================================
   2. Bill Payment View (دفع الفواتير)
   ================================================================ */
interface BillPaymentViewProps {
  balance: number;
  onBack: () => void;
  onPayBill: (params: {
    service: BillService;
    reference: string;
    amount: number;
  }) => string | null;
}

export const BillPaymentView: React.FC<BillPaymentViewProps> = ({
  balance,
  onBack,
  onPayBill,
}) => {
  const [service, setService] = useState<BillService>('الكهرباء');
  const [reference, setReference] = useState('');
  const [amountText, setAmountText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<ConfirmDialogState | null>(null);

  const billMeta: Record<BillService, { icon: React.ReactNode; accent: string }> = {
    الكهرباء: { icon: <Zap className="h-5 w-5" aria-hidden="true" />, accent: 'text-amber-600 bg-amber-50' },
    المياه: { icon: <Droplets className="h-5 w-5" aria-hidden="true" />, accent: 'text-sky-600 bg-sky-50' },
    الإنترنت: { icon: <Wifi className="h-5 w-5" aria-hidden="true" />, accent: 'text-blue-600 bg-blue-50' },
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const parsed = Number.parseInt(amountText.trim(), 10);
    if (!reference.trim() || Number.isNaN(parsed) || parsed <= 0) {
      setError('أدخل رقم الاشتراك والمبلغ');
      return;
    }
    setConfirm({
      title: 'تأكيد دفع الفاتورة',
      message: `سيتم دفع فاتورة ${service} بقيمة ${formatMoney(parsed)} ${CURRENCY_SHORT}.`,
      onConfirm: () => {
        setConfirm(null);
        const err = onPayBill({ service, reference, amount: parsed });
        if (err) setError(err);
      },
    });
  };

  return (
    <>
      <FlowShell
        title="اختر نوع الفاتورة"
        subtitle="أدخل بيانات الفاتورة والمبلغ المطلوب."
        icon={<Receipt className="h-6 w-6" aria-hidden="true" />}
        balance={balance}
        onBack={onBack}
      >
        <div
          className="grid grid-cols-3 gap-3"
          role="radiogroup"
          aria-label="نوع الفاتورة"
        >
          {BILL_SERVICES.map((item) => {
            const active = service === item;
            return (
              <button
                key={item}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setService(item)}
                className={`flex min-h-[88px] flex-col items-center justify-center gap-2 rounded-2xl border p-3 transition-all ${
                  active
                    ? 'border-[#008B45] bg-[#EAF7F0] text-[#003D28]'
                    : 'border-[#E1EAE4] bg-white text-[#334A42] hover:bg-[#F7FAF8]'
                }`}
              >
                <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${billMeta[item].accent}`}>
                  {billMeta[item].icon}
                </div>
                <span className="text-sm font-bold">{item}</span>
              </button>
            );
          })}
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-[#E53935]/30 bg-[#FEF2F2] px-4 py-3 text-sm font-medium text-[#B91C1C]"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
          <div>
            <label
              htmlFor="bill-reference"
              className="mb-1.5 block text-sm font-semibold text-[#13241D]"
            >
              رقم الاشتراك أو المرجع ({service})
            </label>
            <input
              id="bill-reference"
              type="text"
              dir="ltr"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="مثال: 448210"
              className="w-full rounded-xl border border-[#D4E2DC] bg-[#FAFDFC] px-4 py-3 text-right font-mono text-sm text-[#13241D] focus:border-[#008B45] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#008B45]/20"
            />
          </div>

          <div>
            <label
              htmlFor="bill-amount"
              className="mb-1.5 block text-sm font-semibold text-[#13241D]"
            >
              مبلغ الفاتورة
            </label>
            <div className="relative">
              <input
                id="bill-amount"
                type="text"
                inputMode="numeric"
                dir="ltr"
                value={amountText}
                onChange={(e) => setAmountText(e.target.value.replace(/\D/g, ''))}
                placeholder="أدخل المبلغ يدوياً"
                className="w-full rounded-xl border border-[#D4E2DC] bg-[#FAFDFC] py-3 pr-4 pl-28 text-right font-mono text-sm text-[#13241D] focus:border-[#008B45] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#008B45]/20"
              />
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-[#008B45]">
                {CURRENCY_SHORT}
              </span>
            </div>
          </div>

          <button
            type="submit"
            className="min-h-[48px] w-full rounded-xl bg-[#008B45] px-5 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#007339]"
          >
            متابعة الدفع
          </button>
        </form>
      </FlowShell>

      <LocalConfirmModal dialog={confirm} onCancel={() => setConfirm(null)} />
    </>
  );
};

/* ================================================================
   3. Phone Balance View (رصيد الهاتف — MTN & سيريتل API-gated)
   ================================================================ */
interface TopUpViewProps {
  balance: number;
  activeNetworks: TelecomNetwork[];
  onBack: () => void;
  onTopUp: (params: {
    phone: string;
    network: TelecomNetwork;
    amount: number;
  }) => string | null;
}

export const TopUpView: React.FC<TopUpViewProps> = ({
  balance,
  activeNetworks,
  onBack,
  onTopUp,
}) => {
  const [network, setNetwork] = useState<TelecomNetwork>(
    activeNetworks[0] ?? 'سيريتل'
  );
  const [phone, setPhone] = useState('');
  const [amountText, setAmountText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<ConfirmDialogState | null>(null);

  useEffect(() => {
    if (activeNetworks.length > 0 && !activeNetworks.includes(network)) {
      setNetwork(activeNetworks[0]);
    }
  }, [activeNetworks, network]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!activeNetworks.includes(network)) {
      setError(`لا يوجد مفتاح API نشط وصالح لشركة ${network} حالياً.`);
      return;
    }
    const cleanPhone = normalizeLocalizedDigits(phone).replace(/\D/g, '');
    const parsed = Number.parseInt(amountText.trim(), 10);
    if (!/^09\d{8}$/.test(cleanPhone) || Number.isNaN(parsed) || parsed <= 0) {
      setError('أدخل رقم الخط المراد شحنه (10 أرقام تبدأ بـ 09) والمبلغ بشكل صحيح.');
      return;
    }
    setConfirm({
      title: 'تأكيد تعبئة رصيد الهاتف',
      message: `سيتم شحن رصيد ${network} للرقم ${cleanPhone} بقيمة ${formatMoney(parsed)} ${CURRENCY_SHORT}.`,
      onConfirm: () => {
        setConfirm(null);
        const err = onTopUp({ phone: cleanPhone, network, amount: parsed });
        if (err) setError(err);
      },
    });
  };

  return (
    <>
      <FlowShell
        title="رصيد الهاتف"
        subtitle="اختر شركة الاتصالات المربوطة وأدخل رقم الخط ومبلغ التعبئة."
        icon={<Smartphone className="h-6 w-6" aria-hidden="true" />}
        balance={balance}
        onBack={onBack}
      >
        <div
          className="grid grid-cols-2 gap-3"
          role="radiogroup"
          aria-label="شركة الاتصالات"
        >
          {TELECOM_NETWORKS.map((item) => {
            const isAvailable = activeNetworks.includes(item);
            const active = network === item && isAvailable;
            return (
              <button
                key={item}
                type="button"
                role="radio"
                aria-checked={active}
                disabled={!isAvailable}
                onClick={() => isAvailable && setNetwork(item)}
                className={`flex min-h-[80px] flex-col items-center justify-center gap-1.5 rounded-2xl border p-3 transition-all ${
                  !isAvailable
                    ? 'cursor-not-allowed border-[#E5E7EB] bg-[#F8FAFC] text-[#94A3B8]'
                    : active
                    ? 'border-[#008B45] bg-[#EAF7F0] text-[#003D28]'
                    : 'border-[#E1EAE4] bg-white text-[#334A42] hover:bg-[#F7FAF8]'
                }`}
              >
                <span className="font-display text-base font-extrabold">{item}</span>
                <span
                  className={`text-[11px] font-bold ${
                    isAvailable ? 'text-[#008B45]' : 'text-[#B91C1C]'
                  }`}
                >
                  {isAvailable ? 'مربوط عبر API' : 'غير مربوط بـ API'}
                </span>
              </button>
            );
          })}
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-[#E53935]/30 bg-[#FEF2F2] px-4 py-3 text-sm font-medium text-[#B91C1C]"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
          <div>
            <label
              htmlFor="topup-line-number"
              className="mb-1.5 block text-sm font-semibold text-[#13241D]"
            >
              رقم خط {network} المراد شحنه
            </label>
            <input
              id="topup-line-number"
              type="text"
              inputMode="numeric"
              dir="ltr"
              maxLength={10}
              value={phone}
              onChange={(e) =>
                setPhone(normalizeLocalizedDigits(e.target.value).replace(/\D/g, '').slice(0, 10))
              }
              placeholder="09XXXXXXXX"
              className="w-full rounded-xl border border-[#D4E2DC] bg-[#FAFDFC] px-4 py-3 text-right font-mono text-sm text-[#13241D] focus:border-[#008B45] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#008B45]/20"
            />
          </div>

          <div>
            <label
              htmlFor="topup-amount"
              className="mb-1.5 block text-sm font-semibold text-[#13241D]"
            >
              مبلغ التعبئة
            </label>
            <div className="relative">
              <input
                id="topup-amount"
                type="text"
                inputMode="numeric"
                dir="ltr"
                value={amountText}
                onChange={(e) => setAmountText(e.target.value.replace(/\D/g, ''))}
                placeholder="أدخل المبلغ يدوياً"
                className="w-full rounded-xl border border-[#D4E2DC] bg-[#FAFDFC] py-3 pr-4 pl-28 text-right font-mono text-sm text-[#13241D] focus:border-[#008B45] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#008B45]/20"
              />
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-[#008B45]">
                {CURRENCY_SHORT}
              </span>
            </div>
          </div>

          <button
            type="submit"
            disabled={activeNetworks.length === 0}
            className="min-h-[48px] w-full rounded-xl bg-[#008B45] px-5 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#007339] disabled:opacity-50"
          >
            متابعة تعبئة الرصيد
          </button>
        </form>
      </FlowShell>

      <LocalConfirmModal dialog={confirm} onCancel={() => setConfirm(null)} />
    </>
  );
};
