import React from 'react';
import {
  AlertTriangle,
  ArrowDownToLine,
  FileText,
  Headphones,
  LayoutGrid,
  MessageCircle,
  QrCode,
  Receipt,
  ScanLine,
  Send,
  Share2,
  ShieldCheck,
  Smartphone,
  User,
} from 'lucide-react';
import {
  SERVICE_OUT_OF_SERVICE_LABEL,
  ServiceAvailability,
} from '../lib/walletState';
import { SubFlow } from './HomeView';

interface ServicesViewProps {
  serviceAvailability: ServiceAvailability;
  onOpenFlow: (flow: Exclude<SubFlow, null>) => void;
  onOpenWalletTab: () => void;
}

export const ServicesView: React.FC<ServicesViewProps> = ({
  serviceAvailability,
  onOpenFlow,
  onOpenWalletTab,
}) => {
  const services: Array<{
    title: string;
    subtitle: string;
    icon: React.ReactNode;
    onClick: () => void;
    outOfService?: boolean;
    testId?: string;
    noticeTestId?: string;
  }> = [
    {
      title: 'الإرسال',
      subtitle: 'إرسال الأموال إلى محفظة أخرى',
      icon: <Send className="h-5 w-5 text-[#008B45]" aria-hidden="true" />,
      onClick: () => onOpenFlow('transfer'),
    },
    {
      title: 'الاستلام',
      subtitle: 'استلام الأموال عبر رقم المحفظة وQR',
      icon: <ArrowDownToLine className="h-5 w-5 text-[#008B45]" aria-hidden="true" />,
      onClick: () => onOpenFlow('wallet-qr'),
    },
    {
      title: 'رصيد الهاتف',
      subtitle: 'تعبئة رصيد سيريتل وMTN',
      icon: (
        <Smartphone
          className={`h-5 w-5 ${
            serviceAvailability.phoneBalanceEnabled ? 'text-[#008B45]' : 'text-[#8C6D1F]'
          }`}
          aria-hidden="true"
        />
      ),
      outOfService: !serviceAvailability.phoneBalanceEnabled,
      testId: 'service-card-topup',
      noticeTestId: 'service-topup-out-of-service',
      onClick: () => onOpenFlow('topup'),
    },
    {
      title: 'دفع الفواتير',
      subtitle: 'المياه والكهرباء والإنترنت',
      icon: (
        <Receipt
          className={`h-5 w-5 ${
            serviceAvailability.billPaymentEnabled ? 'text-[#008B45]' : 'text-[#8C6D1F]'
          }`}
          aria-hidden="true"
        />
      ),
      outOfService: !serviceAvailability.billPaymentEnabled,
      testId: 'service-card-bills',
      noticeTestId: 'service-bills-out-of-service',
      onClick: () => onOpenFlow('bills'),
    },
    {
      title: 'كشف الحساب',
      subtitle: 'مراجعة العمليات السابقة',
      icon: <FileText className="h-5 w-5 text-[#008B45]" aria-hidden="true" />,
      testId: 'service-card-statement',
      onClick: onOpenWalletTab,
    },
    {
      title: 'بيانات الحساب',
      subtitle: 'ملفك ومعلومات المحفظة',
      icon: <User className="h-5 w-5 text-[#008B45]" aria-hidden="true" />,
      onClick: () => onOpenFlow('account-details'),
    },
    {
      title: 'توثيق الحساب',
      subtitle: 'تحديث الهوية أو إخراج القيد لمراجعة الإدارة',
      icon: <ShieldCheck className="h-5 w-5 text-[#008B45]" aria-hidden="true" />,
      onClick: () => onOpenFlow('identity'),
    },
    {
      title: 'رمز QR الخاص بي',
      subtitle: 'اعرض رمز محفظتك لاستقباله',
      icon: <QrCode className="h-5 w-5 text-[#008B45]" aria-hidden="true" />,
      onClick: () => onOpenFlow('wallet-qr'),
    },
    {
      title: 'مسح رمز QR',
      subtitle: 'امسح رمز محفظة للمتابعة',
      icon: <ScanLine className="h-5 w-5 text-[#008B45]" aria-hidden="true" />,
      onClick: () => onOpenFlow('qr-scanner'),
    },
    {
      title: 'مشاركة رقم المحفظة',
      subtitle: 'مشاركة الرقم مع رمز QR للمنصات',
      icon: <Share2 className="h-5 w-5 text-[#008B45]" aria-hidden="true" />,
      onClick: () => onOpenFlow('wallet-qr'),
    },
    {
      title: 'محادثة الإدارة',
      subtitle: 'الرد على طلبات الوثائق والمستلزمات من الإدارة',
      icon: <MessageCircle className="h-5 w-5 text-[#008B45]" aria-hidden="true" />,
      testId: 'service-card-admin-chat',
      onClick: () => onOpenFlow('admin-chat'),
    },
    {
      title: 'الدعم الفني',
      subtitle: 'إرسال رسالة سرية إلى فريق الإدارة',
      icon: <Headphones className="h-5 w-5 text-[#008B45]" aria-hidden="true" />,
      onClick: () => onOpenFlow('support'),
    },
  ];

  return (
    <div className="space-y-6">
      <section className="flex items-center gap-4 rounded-3xl bg-[#003D28] p-5 text-white sm:p-6">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-[#9DF64A]">
          <LayoutGrid className="h-6 w-6" aria-hidden="true" />
        </div>
        <div>
          <h2 className="font-display text-lg font-extrabold text-white sm:text-xl">
            كل خدماتك بمكان واحد
          </h2>
          <p className="mt-0.5 text-xs text-emerald-100/80 sm:text-sm">
            اختر الخدمة التي تريد استخدامها
          </p>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {services.map((item) => (
          <button
            key={item.title}
            type="button"
            data-testid={item.testId}
            aria-disabled={item.outOfService || undefined}
            onClick={item.onClick}
            className={`flex min-h-[132px] flex-col items-start justify-between rounded-2xl border p-4 text-right transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#008B45] ${
              item.outOfService
                ? 'border-[#F2D091] bg-[#FFFBF2] hover:bg-[#FFF6E4]'
                : 'border-[#E3ECE6] bg-white hover:border-[#008B45]/40 hover:bg-[#F7FBF9]'
            }`}
          >
            <div>
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-full ${
                  item.outOfService ? 'bg-[#FEF0D4]' : 'bg-[#E4F5EB]'
                }`}
              >
                {item.icon}
              </div>
              <p
                className={`mt-3 font-display text-sm font-extrabold ${
                  item.outOfService ? 'text-[#5C3B08]' : 'text-[#13241D]'
                }`}
              >
                {item.title}
              </p>
              <p className="mt-0.5 text-xs text-[#546B62]">{item.subtitle}</p>
            </div>

            {item.outOfService && (
              <span
                data-testid={item.noticeTestId}
                className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-[#E53935]/25 bg-[#FEF2F2] px-2.5 py-1 text-[11px] font-extrabold text-[#B91C1C]"
              >
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{SERVICE_OUT_OF_SERVICE_LABEL}</span>
              </span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
};
