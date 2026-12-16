import React, { useState } from 'react';
import {
  ChevronLeft,
  FileCheck2,
  Headphones,
  Info,
  LogOut,
  MessageCircle,
  Shield,
  ShieldCheck,
  User,
} from 'lucide-react';
import {
  WalletStoreState,
  canModerateUser,
  getCurrentUser,
  getUnreadDirectMessagesCount,
  isOwnerUser,
} from '../lib/walletState';
import { SubFlow } from './HomeView';
import { VerifiedBadge } from './VerifiedBadge';

interface AccountViewProps {
  state: WalletStoreState;
  onOpenFlow: (flow: Exclude<SubFlow, null>) => void;
  onLogout: () => void;
}

export const AccountView: React.FC<AccountViewProps> = ({
  state,
  onOpenFlow,
  onLogout,
}) => {
  const [confirmLogout, setConfirmLogout] = useState(false);

  const user = getCurrentUser(state)!;
  const isOwner = isOwnerUser(state);
  const canModerate = canModerateUser(state);
  const unreadDirect = getUnreadDirectMessagesCount(state);

  const items: Array<{
    flow: Exclude<SubFlow, null>;
    title: string;
    subtitle: string;
    icon: React.ReactNode;
    badgeCount?: number;
  }> = [
    {
      flow: 'account-details',
      title: 'البيانات الشخصية',
      subtitle: 'معلومات الحساب والمحفظة',
      icon: <User className="h-5 w-5 text-[#008B45]" aria-hidden="true" />,
    },
    {
      flow: 'identity',
      title: 'توثيق الحساب',
      subtitle: 'الهوية الشخصية مع الوجه للتوثيق',
      icon: <FileCheck2 className="h-5 w-5 text-[#008B45]" aria-hidden="true" />,
    },
    {
      flow: 'security',
      title: 'الأمان والحماية',
      subtitle: 'تغيير كلمة السر ورمز الأمان المحفوظ لدى الإدارة',
      icon: <ShieldCheck className="h-5 w-5 text-[#008B45]" aria-hidden="true" />,
    },
    ...(!isOwner
      ? [
          {
            flow: 'admin-chat' as const,
            title: 'محادثة الإدارة',
            subtitle: 'تواصل مباشر وطلبات الوثائق والمستلزمات',
            icon: <MessageCircle className="h-5 w-5 text-[#008B45]" aria-hidden="true" />,
            badgeCount: unreadDirect,
          },
        ]
      : []),
    {
      flow: 'support',
      title: 'المساعدة والدعم',
      subtitle: 'إرسال رسالة سرية إلى فريق الإدارة',
      icon: <Headphones className="h-5 w-5 text-[#008B45]" aria-hidden="true" />,
    },
    {
      flow: 'about',
      title: 'حول التطبيق',
      subtitle: 'معلومات النسخة وسياسة الاستخدام',
      icon: <Info className="h-5 w-5 text-[#008B45]" aria-hidden="true" />,
    },
  ];

  if (canModerate) {
    items.push({
      flow: 'moderation',
      title: isOwner ? 'لوحة المالك والإدارة' : 'لوحة الإشراف',
      subtitle: 'إدارة الحسابات والإعلانات',
      icon: <Shield className="h-5 w-5 text-[#008B45]" aria-hidden="true" />,
    });
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      {/* Profile Hero Banner matching Flutter MorePage */}
      <section className="flex items-center justify-between gap-4 rounded-3xl bg-gradient-to-l from-[#003D28] to-[#008B45] p-5 text-white sm:p-6">
        <div className="flex min-w-0 items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-white text-[#008B45]">
            <User className="h-7 w-7" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 className="flex items-center gap-1.5 truncate font-display text-lg font-extrabold text-white sm:text-xl">
              <span className="truncate">{user.displayName}</span>
              {user.verified && <VerifiedBadge size={20} />}
            </h2>
            <p className="truncate font-mono text-xs text-emerald-100/85" dir="ltr">
              {user.email}
            </p>
            <p className="mt-0.5 font-mono text-xs font-bold text-white" dir="ltr">
              {user.walletNumber}
            </p>
          </div>
        </div>
        <ShieldCheck className="h-6 w-6 shrink-0 text-emerald-200" aria-hidden="true" />
      </section>

      {/* Menu Tiles Grid */}
      <nav aria-label="قائمة المزيد" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {items.map((item) => (
          <button
            key={item.flow}
            type="button"
            onClick={() => onOpenFlow(item.flow)}
            className="flex min-h-[76px] w-full items-center justify-between gap-3 rounded-2xl border border-[#E1EAE4] bg-white px-4 py-3.5 text-right transition-colors hover:border-[#008B45]/40 hover:bg-[#F7FBF9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#008B45]"
          >
            <span className="flex items-center gap-3.5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#E6F5EC]">
                {item.icon}
              </span>
              <span>
                <span className="flex items-center gap-2 text-sm font-extrabold text-[#13241D]">
                  <span>{item.title}</span>
                  {item.badgeCount ? (
                    <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#008B45] px-1.5 font-mono text-[10px] font-bold text-white">
                      {item.badgeCount}
                    </span>
                  ) : null}
                </span>
                <span className="block text-xs text-[#546B62]">{item.subtitle}</span>
              </span>
            </span>
            <ChevronLeft className="h-4 w-4 shrink-0 text-[#6B8278]" aria-hidden="true" />
          </button>
        ))}
      </nav>

      {/* Logout Button */}
      <button
        type="button"
        onClick={() => setConfirmLogout(true)}
        className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border border-[#FFC7C7] bg-white px-4 py-3 text-sm font-bold text-[#E53935] transition-colors hover:bg-[#FEF2F2]"
      >
        <LogOut className="h-4 w-4" aria-hidden="true" />
        <span>تسجيل الخروج</span>
      </button>

      {/* Confirm Logout Modal */}
      {confirmLogout && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="logout-confirm-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-sm rounded-3xl border border-[#E1EAE4] bg-white p-6 shadow-xl">
            <h3
              id="logout-confirm-title"
              className="font-display text-lg font-extrabold text-[#003D28]"
            >
              تسجيل الخروج
            </h3>
            <p className="mt-2 text-sm text-[#425B52]">
              هل تريد تسجيل الخروج من هذا الحساب؟
            </p>
            <div className="mt-5 flex gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setConfirmLogout(false);
                  onLogout();
                }}
                className="min-h-[44px] flex-1 rounded-xl bg-[#E53935] px-4 py-2 text-sm font-bold text-white hover:bg-[#C62828]"
              >
                خروج
              </button>
              <button
                type="button"
                onClick={() => setConfirmLogout(false)}
                className="min-h-[44px] rounded-xl border border-[#D4E2DC] bg-white px-4 py-2 text-sm font-bold text-[#334A42]"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
