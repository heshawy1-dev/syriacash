import React from 'react';
import { Bell, BellRing, CheckCheck } from 'lucide-react';
import {
  WalletStoreState,
  formatDateTime,
  getCurrentNotices,
  getUnreadNoticeCount,
} from '../lib/walletState';

interface NotificationsViewProps {
  state: WalletStoreState;
  onMarkAllRead: () => void;
}

export const NotificationsView: React.FC<NotificationsViewProps> = ({
  state,
  onMarkAllRead,
}) => {
  const notices = getCurrentNotices(state);
  const unread = getUnreadNoticeCount(state);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-extrabold text-[#003D28]">
            الإشعارات
          </h2>
          <p className="text-xs text-[#546B62]">
            {unread > 0
              ? `لديك ${unread} إشعار غير مقروء`
              : 'جميع الإشعارات مقروءة'}
          </p>
        </div>

        {notices.length > 0 && (
          <button
            type="button"
            onClick={onMarkAllRead}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#D4E2DC] bg-white px-4 py-2 text-xs font-bold text-[#008B45] hover:bg-[#EAF7F0] whitespace-nowrap shrink-0"
          >
            <CheckCheck className="h-4 w-4" aria-hidden="true" />
            <span>تحديد الكل كمقروء</span>
          </button>
        )}
      </div>

      {notices.length === 0 ? (
        <section className="rounded-3xl border border-[#E1EAE4] bg-white px-6 py-14 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#E6F5EC] text-[#008B45]">
            <Bell className="h-8 w-8" aria-hidden="true" />
          </div>
          <p className="mt-4 font-display text-lg font-extrabold text-[#13241D]">
            لا توجد إشعارات
          </p>
          <p className="mt-1 text-xs text-[#546B62]">
            ستظهر التحديثات والتنبيهات هنا.
          </p>
        </section>
      ) : (
        <ul className="space-y-2.5">
          {notices.map((item) => (
            <li
              key={item.id}
              className={`flex items-start gap-3.5 rounded-2xl border p-4 transition-colors ${
                item.read
                  ? 'border-[#E1EAE4] bg-white'
                  : 'border-[#B9E5CB] bg-[#EAF7EF]'
              }`}
            >
              <div
                className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white ${
                  item.read ? 'text-[#7A8F86]' : 'text-[#008B45]'
                }`}
              >
                <BellRing className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-extrabold text-[#13241D]">
                    {item.title}
                  </p>
                  <span className="font-mono text-[11px] text-[#546B62] tabular-nums">
                    {formatDateTime(item.createdAt)}
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#425B52]">
                  {item.message}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
