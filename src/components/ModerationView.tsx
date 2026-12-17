import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Ban,
  CheckCircle2,
  Clock,
  Cloud,
  Crown,
  Eye,
  FileCheck2,
  ImageUp,
  KeyRound,
  Link2,
  Lock,
  Megaphone,
  MessageCircle,
  MessageSquareText,
  Power,
  Receipt,
  Search,
  Send,
  Shield,
  Sliders,
  Smartphone,
  Trash2,
  User,
  UserCheck,
  UserPlus,
  X,
  XCircle,
} from 'lucide-react';
import { readAndCompressImage } from '../lib/imageUtils';
import {
  COMPANY_API_CATEGORIES,
  CURRENCY_SHORT,
  CompanyApiCategory,
  OWNER_EMAIL,
  PendingRegistrationRequest,
  SERVICE_OUT_OF_SERVICE_LABEL,
  WalletAccount,
  WalletStoreState,
  formatDateTime,
  formatMoney,
  getActiveTelecomNetworks,
  getAdminCredentialRecords,
  getDirectMessagesForThread,
  getManagementRecoveryRequests,
  getPendingRegistrationRequests,
  getVisibleAccountsForModeration,
  isOwnerUser,
} from '../lib/walletState';
import { AnnouncementTicker } from './AnnouncementTicker';
import { VerifiedBadge } from './VerifiedBadge';

interface ModerationViewProps {
  state: WalletStoreState;
  onBack: () => void;
  onAddAdmin: (email: string) => void;
  onRemoveAdmin: (email: string) => void;
  onSetVerified: (email: string, verified: boolean) => void;
  onBlockAccount: (email: string) => void;
  onUnblockAccount: (email: string) => void;
  onPublishAnnouncement: (text: string) => void;
  onMarkTicketReviewed: (ticketId: string) => void;
  onAddCompanyApi: (params: {
    companyName: string;
    category: CompanyApiCategory;
    endpointUrl: string;
    apiKey: string;
  }) => void;
  onToggleCompanyApi: (id: string) => void;
  onRemoveCompanyApi: (id: string) => void;
  onSetServiceAvailability: (
    service: 'phoneBalance' | 'billPayment',
    enabled: boolean
  ) => void;
  onApproveRegistration: (requestId: string) => void;
  onRejectRegistration: (requestId: string, reason?: string) => void;
  onApproveRecovery: (requestId: string, overrideNewPassword?: string) => void;
  onRejectRecovery: (requestId: string, reason?: string) => void;
  onSendDirectAdminMessage: (params: {
    targetEmail: string;
    text: string;
    isDocumentRequest: boolean;
    attachmentDataUrl?: string;
    attachmentName?: string;
  }) => void;
  onMarkAdminThreadRead: (targetEmail: string) => void;
  cloudStatus: {
    projectId: string;
    databaseId: string;
    userEmail: string | null;
    ready: boolean;
    connecting: boolean;
  };
  onConnectFirebase: () => void;
  onDisconnectFirebase: () => void;
}

export const ModerationView: React.FC<ModerationViewProps> = ({
  state,
  onBack,
  onAddAdmin,
  onRemoveAdmin,
  onSetVerified,
  onBlockAccount,
  onUnblockAccount,
  onPublishAnnouncement,
  onMarkTicketReviewed,
  onAddCompanyApi,
  onToggleCompanyApi,
  onRemoveCompanyApi,
  onSetServiceAvailability,
  onApproveRegistration,
  onRejectRegistration,
  onApproveRecovery,
  onRejectRecovery,
  onSendDirectAdminMessage,
  onMarkAdminThreadRead,
  cloudStatus,
  onConnectFirebase,
  onDisconnectFirebase,
}) => {
  const [adminEmail, setAdminEmail] = useState('');
  const [blockedEmail, setBlockedEmail] = useState('');
  const [announcementText, setAnnouncementText] = useState(state.announcement);
  const [search, setSearch] = useState('');
  const [inspectAccount, setInspectAccount] = useState<WalletAccount | null>(null);
  const [reviewRequest, setReviewRequest] = useState<PendingRegistrationRequest | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  // Company API integration form state (MTN, Syriatel, Utilities)
  const [companyName, setCompanyName] = useState('');
  const [companyCategory, setCompanyCategory] = useState<CompanyApiCategory>('سيريتل');
  const [endpointUrl, setEndpointUrl] = useState('');
  const [apiKey, setApiKey] = useState('');

  // Account Recovery admin override passwords keyed by request ID
  const [recoveryOverrides, setRecoveryOverrides] = useState<Record<string, string>>({});

  // Direct Admin-User Chat state
  const [selectedChatUser, setSelectedChatUser] = useState<string>('');
  const [chatText, setChatText] = useState('');
  const [isDocumentRequest, setIsDocumentRequest] = useState(true);
  const [chatAttachment, setChatAttachment] = useState<{
    dataUrl: string;
    name: string;
  } | null>(null);
  const adminChatFileRef = useRef<HTMLInputElement | null>(null);

  const isOwner = isOwnerUser(state);
  const ownerBalance = isOwner ? state.accounts[OWNER_EMAIL]?.balance ?? 0 : 0;
  const pendingRequests = useMemo(
    () => getPendingRegistrationRequests(state),
    [state]
  );
  const activeTelecomNetworks = useMemo(
    () => getActiveTelecomNetworks(state),
    [state]
  );

  // Owner account is NEVER exposed in moderation lists or counts for non-owners.
  const visibleAccounts = useMemo(
    () => getVisibleAccountsForModeration(state),
    [state]
  );

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return visibleAccounts.filter(
      (a) =>
        !q ||
        a.email.toLowerCase().includes(q) ||
        a.displayName.toLowerCase().includes(q) ||
        a.walletNumber.toLowerCase().includes(q)
    );
  }, [visibleAccounts, search]);

  const openTicketsCount = state.supportTickets.filter(
    (t) => t.status === 'جديدة'
  ).length;
  const recoveryRequests = useMemo(
    () => getManagementRecoveryRequests(state),
    [state]
  );
  const pendingRecoveryCount = recoveryRequests.filter(
    (r) => r.status === 'قيد المراجعة'
  ).length;
  const credentialRecords = useMemo(
    () => getAdminCredentialRecords(state),
    [state]
  );

  const activeChatEmail =
    selectedChatUser && visibleAccounts.some((a) => a.email === selectedChatUser)
      ? selectedChatUser
      : visibleAccounts[0]?.email ?? '';

  const activeChatMessages = useMemo(
    () => (activeChatEmail ? getDirectMessagesForThread(state, activeChatEmail) : []),
    [state, activeChatEmail]
  );

  useEffect(() => {
    if (!activeChatEmail) return;
    const hasUnread = activeChatMessages.some(
      (m) => m.senderRole === 'user' && !m.readByAdmin
    );
    if (hasUnread) {
      onMarkAdminThreadRead(activeChatEmail);
    }
  }, [activeChatEmail, activeChatMessages, onMarkAdminThreadRead]);

  const handleAddAdmin = (e: React.FormEvent) => {
    e.preventDefault();
    onAddAdmin(adminEmail);
    setAdminEmail('');
  };

  const handleBlockAccount = (e: React.FormEvent) => {
    e.preventDefault();
    onBlockAccount(blockedEmail);
    setBlockedEmail('');
  };

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    onPublishAnnouncement(announcementText);
  };

  const handleClearAnnouncement = () => {
    setAnnouncementText('');
    onPublishAnnouncement('');
  };

  const handleAddCompanyApiSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onAddCompanyApi({
      companyName,
      category: companyCategory,
      endpointUrl,
      apiKey,
    });
    setCompanyName('');
    setEndpointUrl('');
    setApiKey('');
  };

  const handleAdminChatAttach = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await readAndCompressImage(file, 1080, 0.8);
      setChatAttachment({ dataUrl, name: file.name });
    } catch {
      // Ignore invalid attachment
    }
  };

  const handleAdminChatSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeChatEmail) return;
    if (!chatText.trim() && !chatAttachment) return;
    onSendDirectAdminMessage({
      targetEmail: activeChatEmail,
      text: chatText.trim(),
      isDocumentRequest,
      attachmentDataUrl: chatAttachment?.dataUrl,
      attachmentName: chatAttachment?.name,
    });
    setChatText('');
    setChatAttachment(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#E1EAE4] bg-white px-4 py-2 text-sm font-bold text-[#003D28] transition-colors hover:bg-[#F0F7F4] whitespace-nowrap shrink-0"
        >
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
          <span>رجوع للرئيسية</span>
        </button>

        <h2 className="font-display text-xl font-extrabold text-[#003D28] lg:hidden">
          {isOwner ? 'لوحة تحكم المالك' : 'لوحة الإشراف'}
        </h2>
      </div>

      {state.announcement && <AnnouncementTicker text={state.announcement} />}

      {/* Owner vs Admin Summary Hero Card */}
      <section className="rounded-3xl bg-gradient-to-l from-[#003D28] to-[#008B45] p-6 text-white">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15 text-[#9DF64A]">
            {isOwner ? (
              <Crown className="h-6 w-6" aria-hidden="true" />
            ) : (
              <Shield className="h-6 w-6" aria-hidden="true" />
            )}
          </div>
          <div>
            <h3 className="font-display text-xl font-black text-white">
              {isOwner ? 'لوحة تحكم المالك — سوريا كاش' : 'لوحة الإشراف والدعم'}
            </h3>
            <p className="text-xs text-emerald-100/80">
              {isOwner
                ? 'صلاحيات المالك الكاملة لإدارة الإداريين وربط الشركات عبر API والإشراف العام'
                : 'مراجعة التوثيق ورسائل الدعم الفني والتنبيهات الأمنية'}
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-4">
          {isOwner && (
            <div>
              <p className="text-xs text-emerald-100/80">رصيد حساب المالك</p>
              <p className="mt-1 font-mono text-2xl font-black tabular-nums" dir="ltr">
                {formatMoney(ownerBalance)}{' '}
                <span className="font-sans text-sm font-bold text-emerald-100" dir="rtl">
                  {CURRENCY_SHORT}
                </span>
              </p>
            </div>
          )}

          <div>
            <p className="text-xs text-emerald-100/80">طلبات حسابات قيد المراجعة</p>
            <p className="mt-1 font-mono text-2xl font-black tabular-nums text-[#9DF64A]">
              {pendingRequests.length}
            </p>
          </div>

          <div>
            <p className="text-xs text-emerald-100/80">الحسابات المفعّلة</p>
            <p className="mt-1 font-mono text-2xl font-black tabular-nums">
              {visibleAccounts.length}
            </p>
          </div>

          <div>
            <p className="text-xs text-emerald-100/80">رسائل الدعم والتنبيهات الأمنية</p>
            <p className="mt-1 font-mono text-2xl font-black tabular-nums">
              {openTicketsCount} دعم · {state.securityAlerts.length} تنبيه
            </p>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Firebase Cloud Sync & Database Configuration Status */}
        <section
          data-testid="firebase-cloud-panel"
          className="rounded-2xl border border-[#CDE8D6] bg-white p-5 sm:p-6 lg:col-span-2"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF7F0] text-[#008B45]">
                <Cloud className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-display text-base font-extrabold text-[#003D28]">
                    حالة قاعدة بيانات Firebase والمزامنة السحابية
                  </h3>
                  <span
                    className={`rounded-lg px-2 py-0.5 text-[11px] font-extrabold ${
                      cloudStatus.userEmail
                        ? 'bg-[#ECFDF3] text-[#15803D]'
                        : 'bg-[#F0F7F4] text-[#006837]'
                    }`}
                  >
                    {cloudStatus.userEmail
                      ? 'متصل ومفعّل للمزامنة'
                      : cloudStatus.ready
                      ? 'مهيأ وجاهز للربط'
                      : 'جارٍ التحقق...'}
                  </span>
                </div>
                <p className="text-xs text-[#546B62]">
                  المشروع: <span className="font-mono font-semibold text-[#13241D]" dir="ltr">{cloudStatus.projectId}</span>
                  {' · '}
                  قاعدة البيانات:{' '}
                  <span className="font-mono font-semibold text-[#13241D]" dir="ltr">
                    {cloudStatus.databaseId}
                  </span>
                </p>
                {cloudStatus.userEmail && (
                  <p className="text-xs text-[#15803D]">
                    الحساب السحابي المتصل:{' '}
                    <span className="font-mono font-bold" dir="ltr">
                      {cloudStatus.userEmail}
                    </span>
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {cloudStatus.userEmail ? (
                <button
                  type="button"
                  data-testid="disconnect-firebase-btn"
                  disabled={cloudStatus.connecting}
                  onClick={onDisconnectFirebase}
                  className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] px-4 py-2 text-xs font-extrabold text-[#B91C1C] transition-colors hover:bg-[#FEE2E2] disabled:opacity-60 whitespace-nowrap"
                >
                  {cloudStatus.connecting ? 'جارٍ التنفيذ...' : 'فصل الحساب السحابي'}
                </button>
              ) : (
                <button
                  type="button"
                  data-testid="connect-firebase-btn"
                  disabled={cloudStatus.connecting}
                  onClick={onConnectFirebase}
                  className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-xl bg-[#008B45] px-4 py-2 text-xs font-extrabold text-white transition-colors hover:bg-[#007339] disabled:opacity-60 whitespace-nowrap"
                >
                  {cloudStatus.connecting ? 'جارٍ الربط...' : 'ربط حساب Firebase للمزامنة'}
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Pending New Account Registration Requests (Prioritized First in Owner Panel) */}
        <section
          data-testid="registration-requests-section"
          className="rounded-2xl border-2 border-[#008B45]/30 bg-white p-5 sm:p-6 lg:col-span-2"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <UserCheck className="h-5 w-5 text-[#008B45]" aria-hidden="true" />
              <div>
                <h3 className="font-display text-base font-extrabold text-[#003D28]">
                  طلبات إنشاء الحسابات الجديدة (أول مرة) — قيد المراجعة ({pendingRequests.length})
                </h3>
                <p className="text-xs text-[#546B62]">
                  يصل هنا كل طلب إنشاء حساب جديد من المستخدمين للمراجعة اليدوية من المالك ثم
                  القبول أو الرفض قبل تفعيل الحساب.
                </p>
              </div>
            </div>
          </div>

          {state.registrationRequests.length === 0 ? (
            <p className="mt-4 rounded-xl bg-[#F7FAF8] px-4 py-5 text-center text-xs text-[#546B62]">
              لا توجد طلبات إنشاء حسابات جديدة حالياً.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-[#EEF3F1]">
              {state.registrationRequests.map((req) => (
                <li
                  key={req.id}
                  data-testid={`registration-request-${req.email}`}
                  className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-extrabold text-[#13241D]">{req.displayName}</p>
                      <span
                        className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-extrabold ${
                          req.status === 'قيد المراجعة'
                            ? 'bg-[#FFF7E8] text-[#B45309]'
                            : req.status === 'مقبول'
                            ? 'bg-[#ECFDF3] text-[#15803D]'
                            : 'bg-[#FEF2F2] text-[#B91C1C]'
                        }`}
                      >
                        {req.status === 'قيد المراجعة' && (
                          <Clock className="h-3 w-3" aria-hidden="true" />
                        )}
                        <span>{req.status}</span>
                      </span>
                    </div>
                    <p className="font-mono text-xs text-[#546B62]" dir="ltr">
                      {req.email}
                    </p>
                    <p className="text-xs text-[#425B52]">
                      الرقم الوطني:{' '}
                      <span className="font-mono font-semibold" dir="ltr">
                        {req.profile.nationalNumber || '—'}
                      </span>{' '}
                      · المدينة: {req.profile.city || '—'} · المواليد: {req.profile.birthDate || '—'} ·{' '}
                      {req.profile.gender || '—'}
                    </p>
                    <p className="text-[11px] text-[#6B8278]">
                      الوثائق المرفقة:{' '}
                      {[
                        req.profile.idFrontImage && req.profile.idBackImage
                          ? 'الهوية الشخصية (أمامي وخلفي)'
                          : null,
                        req.profile.civilExtractFrontImage && req.profile.civilExtractBackImage
                          ? 'إخراج القيد (أمامي وخلفي)'
                          : null,
                      ]
                        .filter(Boolean)
                        .join(' + ') ||
                        (req.profile.documentType === 'civil_extract'
                          ? 'إخراج القيد (طلب متزامن عبر السحابة)'
                          : 'الهوية الشخصية (طلب متزامن عبر السحابة)')}{' '}
                      · {formatDateTime(req.createdAt)}
                    </p>
                    {req.rejectionReason && (
                      <p className="text-xs font-semibold text-[#B91C1C]">
                        سبب الرفض: {req.rejectionReason}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      data-testid="review-registration-btn"
                      onClick={() => {
                        setRejectReason('');
                        setReviewRequest(req);
                      }}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#D4E2DC] bg-white px-3 py-1.5 text-xs font-bold text-[#003D28] hover:bg-[#F7FAF8]"
                    >
                      <Eye className="h-3.5 w-3.5 text-[#008B45]" aria-hidden="true" />
                      <span>مراجعة البيانات والوثائق</span>
                    </button>

                    {req.status === 'قيد المراجعة' && (
                      <>
                        <button
                          type="button"
                          data-testid="approve-registration-btn"
                          onClick={() => onApproveRegistration(req.id)}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#008B45] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#007339]"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>الموافقة وتفعيل الحساب</span>
                        </button>
                        <button
                          type="button"
                          data-testid="reject-registration-btn"
                          onClick={() => onRejectRegistration(req.id)}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#E53935]/30 bg-[#FEF2F2] px-3 py-1.5 text-xs font-bold text-[#B91C1C] hover:bg-[#FEE2E2]"
                        >
                          <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>رفض</span>
                        </button>
                      </>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Admin-Held Login & Security Code Records + Admin-Only Account Recovery (Rules 1-4 & 21-24) */}
        <section
          data-testid="admin-recovery-section"
          className="rounded-2xl border border-[#CDE8D6] bg-white p-5 sm:p-6 lg:col-span-2"
        >
          <div className="flex items-center gap-2.5">
            <KeyRound className="h-5 w-5 text-[#008B45]" aria-hidden="true" />
            <div>
              <h3 className="font-display text-base font-extrabold text-[#003D28]">
                استعادة الحسابات وسجل بيانات الدخول ورمز الأمان ({pendingRecoveryCount} طلب قيد
                المراجعة)
              </h3>
              <p className="text-xs text-[#546B62]">
                تُحفظ سجلات تسجيل الدخول ورموز الأمان المشفّرة لدى الإدارة. تتم استعادة أي حساب من
                قبل الإدارة فقط ولا تُقبل الاستعادة إلا عند مطابقة رمز الأمان المدخل يدوياً.
              </p>
            </div>
          </div>

          {recoveryRequests.length === 0 ? (
            <p className="mt-4 rounded-xl bg-[#F7FAF8] px-4 py-4 text-center text-xs text-[#546B62]">
              لا توجد طلبات استعادة حسابات مقدّمة حالياً.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-[#EEF3F1]">
              {recoveryRequests.map((req) => (
                <li
                  key={req.id}
                  data-testid={`recovery-request-${req.email}`}
                  className="flex flex-col gap-3 py-4 lg:flex-row lg:items-center lg:justify-between"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-extrabold text-[#13241D]">{req.displayName}</p>
                      <span
                        data-testid={`recovery-match-badge-${req.id}`}
                        className={`rounded-lg px-2 py-0.5 text-[11px] font-extrabold ${
                          req.codeVerifiedByMatch
                            ? 'bg-[#ECFDF3] text-[#15803D]'
                            : 'bg-[#FEF2F2] text-[#B91C1C]'
                        }`}
                      >
                        {req.codeVerifiedByMatch
                          ? 'رمز الأمان مطابق للرمز المحفوظ'
                          : 'رمز الأمان غير مطابق للرمز المحفوظ'}
                      </span>
                      <span
                        className={`rounded-lg px-2 py-0.5 text-[11px] font-bold ${
                          req.status === 'قيد المراجعة'
                            ? 'bg-[#FFF7E8] text-[#B45309]'
                            : req.status === 'تمت الاستعادة'
                            ? 'bg-[#ECFDF3] text-[#15803D]'
                            : 'bg-[#FEF2F2] text-[#B91C1C]'
                        }`}
                      >
                        {req.status}
                      </span>
                    </div>
                    <p className="font-mono text-xs text-[#546B62]" dir="ltr">
                      {req.email} · {req.walletNumber}
                    </p>
                    <p className="font-mono text-[11px] text-[#7A8F86]">
                      {formatDateTime(req.createdAt)}
                      {req.reviewedBy ? ` · المراجع: ${req.reviewedBy}` : ''}
                    </p>
                  </div>

                  {req.status === 'قيد المراجعة' && (
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <input
                        type="password"
                        dir="ltr"
                        aria-label="كلمة سر بديلة اختيارية"
                        placeholder="كلمة سر بديلة (اختياري)"
                        value={recoveryOverrides[req.id] ?? ''}
                        onChange={(e) =>
                          setRecoveryOverrides((prev) => ({
                            ...prev,
                            [req.id]: e.target.value,
                          }))
                        }
                        className="w-44 rounded-lg border border-[#D4E2DC] bg-[#FAFDFC] px-3 py-1.5 text-right text-xs focus:border-[#008B45] focus:bg-white focus:outline-none"
                      />
                      <button
                        type="button"
                        data-testid="admin-approve-recovery-btn"
                        data-match={req.codeVerifiedByMatch ? 'true' : 'false'}
                        onClick={() => onApproveRecovery(req.id, recoveryOverrides[req.id])}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#008B45] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#007339]"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>استعادة الحساب</span>
                      </button>
                      <button
                        type="button"
                        data-testid="admin-reject-recovery-btn"
                        onClick={() => onRejectRecovery(req.id)}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#E53935]/30 bg-[#FEF2F2] px-3 py-1.5 text-xs font-bold text-[#B91C1C] hover:bg-[#FEE2E2]"
                      >
                        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>رفض</span>
                      </button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}

          {/* Saved Account Credentials & Security Code Records Vault (Rules 1-2) */}
          <div
            data-testid="admin-credentials-vault"
            className="mt-5 rounded-2xl border border-[#E1EAE4] bg-[#FAFDFC] p-4"
          >
            <div className="flex items-center gap-2">
              <Lock className="h-4 w-4 text-[#008B45]" aria-hidden="true" />
              <h4 className="font-display text-xs font-extrabold text-[#003D28] sm:text-sm">
                سجلات بيانات الدخول ورموز الأمان المحفوظة لدى الإدارة ({credentialRecords.length})
              </h4>
            </div>
            {credentialRecords.length === 0 ? (
              <p className="mt-2 text-xs text-[#546B62]">
                ستظهر هنا سجلات دخول ورموز أمان المستخدمين فور تفعيل حساباتهم.
              </p>
            ) : (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-right text-xs">
                  <thead>
                    <tr className="border-b border-[#E1EAE4] text-[#546B62]">
                      <th className="py-2 pl-3 font-bold">المستخدم</th>
                      <th className="py-2 pl-3 font-bold">البريد الإلكتروني</th>
                      <th className="py-2 pl-3 font-bold">رقم المحفظة</th>
                      <th className="py-2 pl-3 font-bold">بيانات الدخول</th>
                      <th className="py-2 font-bold">رمز الأمان المحفوظ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF3F1]">
                    {credentialRecords.map((rec) => (
                      <tr key={rec.email}>
                        <td className="py-2.5 pl-3 font-bold text-[#13241D]">{rec.displayName}</td>
                        <td className="py-2.5 pl-3 font-mono text-[#334A42]" dir="ltr">
                          {rec.email}
                        </td>
                        <td className="py-2.5 pl-3 font-mono text-[#003D28]" dir="ltr">
                          {rec.walletNumber}
                        </td>
                        <td className="py-2.5 pl-3">
                          <span className="font-mono text-[11px] font-bold text-[#008B45]">
                            محفوظ ومشفّر ({rec.passwordFingerprint})
                          </span>
                        </td>
                        <td className="py-2.5">
                          <span
                            className={`font-mono text-[11px] font-bold ${
                              rec.hasRecoveryCode ? 'text-[#008B45]' : 'text-[#B45309]'
                            }`}
                          >
                            {rec.hasRecoveryCode
                              ? `محفوظ لدى الإدارة (${rec.recoveryCodeFingerprint})`
                              : 'غير محدد'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>

        {/* Direct Two-Way Chat Between Management Team & Users (Rules 5-7) */}
        <section
          data-testid="admin-direct-chat-section"
          className="rounded-2xl border border-[#CDE8D6] bg-white p-5 sm:p-6 lg:col-span-2"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2.5">
              <MessageCircle className="h-5 w-5 text-[#008B45]" aria-hidden="true" />
              <div>
                <h3 className="font-display text-base font-extrabold text-[#003D28]">
                  المحادثة المباشرة مع المستخدمين وطلب الوثائق والمستلزمات
                </h3>
                <p className="text-xs text-[#546B62]">
                  اختر حساب المستخدم لإرسال رسالة أو طلب وثائق ومستلزمات، وسيتمكن المستخدم من
                  الرد وإرفاق المطلوب مباشرة في نفس المحادثة.
                </p>
              </div>
            </div>

            {visibleAccounts.length > 0 && (
              <select
                data-testid="admin-chat-user-select"
                aria-label="اختيار المستخدم للمحادثة المباشرة"
                value={activeChatEmail}
                onChange={(e) => setSelectedChatUser(e.target.value)}
                className="min-w-[230px] rounded-xl border border-[#D4E2DC] bg-[#FAFDFC] px-3.5 py-2 text-xs font-bold text-[#003D28] focus:border-[#008B45] focus:bg-white focus:outline-none"
              >
                {visibleAccounts.map((acc) => (
                  <option key={acc.email} value={acc.email}>
                    {acc.displayName} ({acc.email})
                  </option>
                ))}
              </select>
            )}
          </div>

          {visibleAccounts.length === 0 ? (
            <p className="mt-4 rounded-xl bg-[#F7FAF8] px-4 py-5 text-center text-xs text-[#546B62]">
              لا توجد حسابات مستخدمين مفعّلة للمراسلة حالياً.
            </p>
          ) : (
            <div className="mt-4 overflow-hidden rounded-2xl border border-[#E1EAE4]">
              <div
                data-testid="admin-chat-messages"
                className="max-h-[300px] min-h-[160px] space-y-2.5 overflow-y-auto bg-[#F8FBF9] p-4"
              >
                {activeChatMessages.length === 0 ? (
                  <p className="py-8 text-center text-xs text-[#546B62]">
                    لا توجد رسائل سابقة مع هذا المستخدم. ابدأ بإرسال رسالة أو طلب وثائق أدناه.
                  </p>
                ) : (
                  activeChatMessages.map((msg) => {
                    const isFromAdmin = msg.senderRole === 'admin';
                    return (
                      <div
                        key={msg.id}
                        className={`flex ${isFromAdmin ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-xs ${
                            isFromAdmin
                              ? 'bg-[#003D28] text-white'
                              : 'border border-[#D4E2DC] bg-white text-[#13241D]'
                          }`}
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-extrabold">
                              {isFromAdmin ? 'فريق الإدارة' : msg.senderName}
                            </span>
                            {msg.isDocumentRequest && (
                              <span className="inline-flex items-center gap-1 rounded bg-[#9DF64A]/20 px-1.5 py-0.5 text-[10px] font-extrabold text-[#9DF64A]">
                                <FileCheck2 className="h-3 w-3" aria-hidden="true" />
                                <span>طلب وثائق</span>
                              </span>
                            )}
                          </div>
                          <p className="mt-1 whitespace-pre-wrap leading-relaxed">{msg.text}</p>
                          {msg.attachmentDataUrl && (
                            <button
                              type="button"
                              onClick={() => setPreviewImage(msg.attachmentDataUrl!)}
                              className="mt-2 block overflow-hidden rounded-lg border border-black/15"
                            >
                              <img
                                src={msg.attachmentDataUrl}
                                alt={msg.attachmentName || 'مرفق'}
                                className="max-h-32 object-cover"
                              />
                            </button>
                          )}
                          <p
                            className={`mt-1 font-mono text-[10px] ${
                              isFromAdmin ? 'text-emerald-100/75' : 'text-[#7A8F86]'
                            }`}
                          >
                            {formatDateTime(msg.createdAt)}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <form onSubmit={handleAdminChatSend} className="space-y-3 border-t border-[#E1EAE4] bg-white p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-[#003D28]">
                    <input
                      type="checkbox"
                      data-testid="admin-chat-doc-request-toggle"
                      checked={isDocumentRequest}
                      onChange={(e) => setIsDocumentRequest(e.target.checked)}
                      className="h-4 w-4 accent-[#008B45]"
                    />
                    <span>تمييز الرسالة كطلب وثائق / مستلزمات من المستخدم</span>
                  </label>

                  <div className="flex flex-wrap gap-1.5">
                    {[
                      'يرجى إرسال صورة أوضح للهوية الشخصية (الجهة الأمامية والخلفية).',
                      'يرجى تزويدنا بصورة إخراج قيد مدني حديث.',
                      'يرجى تأكيد عنوان السكن الحالي عبر هذه المحادثة.',
                    ].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => {
                          setIsDocumentRequest(true);
                          setChatText(preset);
                        }}
                        className="rounded-lg border border-[#D4E2DC] bg-[#F7FAF8] px-2.5 py-1 text-[11px] font-bold text-[#003D28] hover:bg-[#EAF7F0]"
                      >
                        {preset.slice(0, 26)}...
                      </button>
                    ))}
                  </div>
                </div>

                {chatAttachment && (
                  <div className="flex items-center gap-2 rounded-xl border border-[#CDE8D6] bg-[#F4FBF7] px-3 py-2 text-xs">
                    <img
                      src={chatAttachment.dataUrl}
                      alt="معاينة"
                      className="h-10 w-10 rounded-lg object-cover"
                    />
                    <span className="flex-1 truncate font-bold text-[#003D28]">
                      {chatAttachment.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => setChatAttachment(null)}
                      className="text-[#E53935]"
                      aria-label="إزالة المرفق"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                )}

                <div className="flex items-center gap-2">
                  <input
                    ref={adminChatFileRef}
                    type="file"
                    accept="image/*"
                    onChange={handleAdminChatAttach}
                    className="sr-only"
                    aria-label="إرفاق صورة ضمن محادثة الإدارة"
                  />
                  <button
                    type="button"
                    onClick={() => adminChatFileRef.current?.click()}
                    aria-label="إرفاق صورة"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#D4E2DC] bg-[#FAFDFC] text-[#008B45] hover:bg-[#EAF7F0]"
                  >
                    <ImageUp className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <input
                    type="text"
                    data-testid="admin-chat-input"
                    value={chatText}
                    onChange={(e) => setChatText(e.target.value)}
                    placeholder="اكتب رسالتك أو طلب الوثائق للمستخدم..."
                    className="min-h-[42px] flex-1 rounded-xl border border-[#D4E2DC] bg-[#FAFDFC] px-3.5 py-2 text-xs focus:border-[#008B45] focus:bg-white focus:outline-none sm:text-sm"
                  />
                  <button
                    type="submit"
                    data-testid="admin-chat-send-btn"
                    className="inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-xl bg-[#008B45] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#007339]"
                  >
                    <Send className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>إرسال</span>
                  </button>
                </div>
              </form>
            </div>
          )}
        </section>

        {/* Service Activation Controls: Phone Balance & Bill Payment */}
        <section
          data-testid="service-availability-section"
          className="rounded-2xl border border-[#E1EAE4] bg-white p-5 sm:p-6 lg:col-span-2"
        >
          <div className="flex items-center gap-2.5">
            <Sliders className="h-5 w-5 text-[#008B45]" aria-hidden="true" />
            <div>
              <h3 className="font-display text-base font-extrabold text-[#003D28]">
                إدارة تفعيل خدمات المحفظة (رصيد الهاتف ودفع الفواتير)
              </h3>
              <p className="text-xs text-[#546B62]">
                تبقى خدمتا رصيد الهاتف ودفع الفواتير خارج عن الخدمة مؤقتاً حتى تقوم الإدارة
                بتفعيلهما. لا يمكن تفعيل رصيد الهاتف إلا بعد إضافة مفتاح API صالح ونشط لشركة MTN
                أو سيريتل.
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Phone Balance Service Card */}
            <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#E1EAE4] bg-[#FAFDFC] p-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Smartphone className="h-5 w-5 text-[#008B45]" aria-hidden="true" />
                    <p className="font-display text-sm font-extrabold text-[#003D28]">
                      خدمة رصيد الهاتف
                    </p>
                  </div>
                  <span
                    data-testid="phone-balance-status-badge"
                    className={`rounded-lg px-2.5 py-0.5 text-[11px] font-extrabold ${
                      state.serviceAvailability.phoneBalanceEnabled
                        ? 'bg-[#ECFDF3] text-[#15803D]'
                        : 'bg-[#FEF2F2] text-[#B91C1C]'
                    }`}
                  >
                    {state.serviceAvailability.phoneBalanceEnabled
                      ? 'مفعّلة'
                      : SERVICE_OUT_OF_SERVICE_LABEL}
                  </span>
                </div>
                <p className="text-xs text-[#546B62]">
                  شركات الاتصالات المربوطة بـ API نشط:{' '}
                  <strong className="text-[#003D28]">
                    {activeTelecomNetworks.length > 0
                      ? activeTelecomNetworks.join(' و ')
                      : 'لا يوجد ربط API صالح لـ MTN أو سيريتل بعد'}
                  </strong>
                </p>
              </div>
              <button
                type="button"
                data-testid="toggle-phone-balance-btn"
                onClick={() =>
                  onSetServiceAvailability(
                    'phoneBalance',
                    !state.serviceAvailability.phoneBalanceEnabled
                  )
                }
                className={`min-h-[42px] w-full rounded-xl px-4 py-2 text-xs font-extrabold transition-colors ${
                  state.serviceAvailability.phoneBalanceEnabled
                    ? 'border border-[#E53935]/30 bg-[#FEF2F2] text-[#B91C1C] hover:bg-[#FEE2E2]'
                    : 'bg-[#008B45] text-white hover:bg-[#007339]'
                }`}
              >
                {state.serviceAvailability.phoneBalanceEnabled
                  ? 'إيقاف خدمة رصيد الهاتف (خارج عن الخدمة مؤقتاً)'
                  : 'تفعيل خدمة رصيد الهاتف'}
              </button>
            </div>

            {/* Bill Payment Service Card */}
            <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#E1EAE4] bg-[#FAFDFC] p-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Receipt className="h-5 w-5 text-[#008B45]" aria-hidden="true" />
                    <p className="font-display text-sm font-extrabold text-[#003D28]">
                      خدمة دفع الفواتير
                    </p>
                  </div>
                  <span
                    data-testid="bill-payment-status-badge"
                    className={`rounded-lg px-2.5 py-0.5 text-[11px] font-extrabold ${
                      state.serviceAvailability.billPaymentEnabled
                        ? 'bg-[#ECFDF3] text-[#15803D]'
                        : 'bg-[#FEF2F2] text-[#B91C1C]'
                    }`}
                  >
                    {state.serviceAvailability.billPaymentEnabled
                      ? 'مفعّلة'
                      : SERVICE_OUT_OF_SERVICE_LABEL}
                  </span>
                </div>
                <p className="text-xs text-[#546B62]">
                  تشمل فواتير الكهرباء والمياه والإنترنت. لا تتاح للمستخدمين إلا بعد تفعيلها من
                  الإدارة.
                </p>
              </div>
              <button
                type="button"
                data-testid="toggle-bill-payment-btn"
                onClick={() =>
                  onSetServiceAvailability(
                    'billPayment',
                    !state.serviceAvailability.billPaymentEnabled
                  )
                }
                className={`min-h-[42px] w-full rounded-xl px-4 py-2 text-xs font-extrabold transition-colors ${
                  state.serviceAvailability.billPaymentEnabled
                    ? 'border border-[#E53935]/30 bg-[#FEF2F2] text-[#B91C1C] hover:bg-[#FEE2E2]'
                    : 'bg-[#008B45] text-white hover:bg-[#007339]'
                }`}
              >
                {state.serviceAvailability.billPaymentEnabled
                  ? 'إيقاف خدمة دفع الفواتير (خارج عن الخدمة مؤقتاً)'
                  : 'تفعيل خدمة دفع الفواتير'}
              </button>
            </div>
          </div>
        </section>
        {/* Owner-only: Add Admin (Strictly separate from Verification) */}
        {isOwner && (
          <section className="rounded-2xl border border-[#E1EAE4] bg-white p-5 sm:p-6">
            <div className="flex items-center gap-2.5">
              <UserPlus className="h-5 w-5 text-[#008B45]" aria-hidden="true" />
              <h3 className="font-display text-base font-extrabold text-[#003D28]">
                تعيين إداري (خاص بالمالك)
              </h3>
            </div>
            <p className="mt-1 text-xs text-[#546B62]">
              يتم تعيين الإداريين من قبل المالك فقط، وهو منفصل تماماً عن توثيق الحسابات.
            </p>

            <form onSubmit={handleAddAdmin} className="mt-4 space-y-3" noValidate>
              <div>
                <label
                  htmlFor="admin-email-input"
                  className="mb-1 block text-xs font-semibold text-[#13241D]"
                >
                  البريد الإلكتروني لحساب مسجل
                </label>
                <input
                  id="admin-email-input"
                  type="email"
                  dir="ltr"
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  placeholder="admin@example.com"
                  className="w-full rounded-xl border border-[#D4E2DC] bg-[#FAFDFC] px-3.5 py-2.5 text-right text-sm focus:border-[#008B45] focus:bg-white focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="min-h-[44px] w-full rounded-xl bg-[#008B45] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#007339]"
              >
                منح صلاحية إداري
              </button>
            </form>
          </section>
        )}

        {/* Owner-only: Publish Announcement */}
        {isOwner && (
          <section className="rounded-2xl border border-[#E1EAE4] bg-white p-5 sm:p-6">
            <div className="flex items-center gap-2.5">
              <Megaphone className="h-5 w-5 text-[#E53935]" aria-hidden="true" />
              <h3 className="font-display text-base font-extrabold text-[#003D28]">
                نشر إعلان للمستخدمين
              </h3>
            </div>
            <p className="mt-1 text-xs text-[#546B62]">
              يظهر أعلى الرئيسية ويصل كإشعار لكل الحسابات النشطة.
            </p>

            <form onSubmit={handlePublish} className="mt-4 space-y-3" noValidate>
              <div>
                <label
                  htmlFor="announcement-input"
                  className="mb-1 block text-xs font-semibold text-[#13241D]"
                >
                  نص الإعلان للمستخدمين
                </label>
                <textarea
                  id="announcement-input"
                  rows={2}
                  value={announcementText}
                  onChange={(e) => setAnnouncementText(e.target.value)}
                  placeholder="اكتب إعلانك للمستخدمين"
                  className="w-full rounded-xl border border-[#D4E2DC] bg-[#FAFDFC] px-3.5 py-2.5 text-sm focus:border-[#E53935] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap gap-2.5">
                <button
                  type="submit"
                  className="min-h-[44px] flex-1 rounded-xl bg-[#E53935] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#C62828]"
                >
                  نشر الإعلان
                </button>
                <button
                  type="button"
                  onClick={handleClearAnnouncement}
                  className="min-h-[44px] rounded-xl border border-[#D4E2DC] bg-white px-4 py-2.5 text-sm font-bold text-[#334A42] hover:bg-[#F7FAF8]"
                >
                  إزالة
                </button>
              </div>
            </form>
          </section>
        )}

        {/* Company API Integrations (MTN, Syriatel, Water, Electricity, Internet — Admin & Owner) */}
        <section
          data-testid="owner-company-api-section"
          className="rounded-2xl border border-[#E1EAE4] bg-white p-5 sm:p-6 lg:col-span-2"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2.5">
                <Link2 className="h-5 w-5 text-[#008B45]" aria-hidden="true" />
                <h3 className="font-display text-base font-extrabold text-[#003D28]">
                  إضافة وربط API الشركات (MTN وسيريتل والخدمات)
                </h3>
              </div>
              <p className="mt-1 text-xs text-[#546B62]">
                أضف مفاتيح الربط API الخاصة بشركة MTN وشركة سيريتل وشركات الفواتير (المياه،
                الكهرباء، الإنترنت). لا يمكن تفعيل أي خدمة مرتبطة بـ MTN أو سيريتل إلا بعد التحقق
                من إدخال رابط ومفتاح API صالحين ونشطين.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
              <span
                className={`rounded-lg px-2.5 py-1 ${
                  activeTelecomNetworks.includes('سيريتل')
                    ? 'bg-[#ECFDF3] text-[#15803D]'
                    : 'bg-[#F3F4F6] text-[#546B62]'
                }`}
              >
                سيريتل: {activeTelecomNetworks.includes('سيريتل') ? 'مربوطة' : 'غير مربوطة'}
              </span>
              <span
                className={`rounded-lg px-2.5 py-1 ${
                  activeTelecomNetworks.includes('MTN')
                    ? 'bg-[#ECFDF3] text-[#15803D]'
                    : 'bg-[#F3F4F6] text-[#546B62]'
                }`}
              >
                MTN: {activeTelecomNetworks.includes('MTN') ? 'مربوطة' : 'غير مربوطة'}
              </span>
            </div>
          </div>

          <form
            onSubmit={handleAddCompanyApiSubmit}
            className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
            noValidate
          >
            <div>
              <label
                htmlFor="api-company-category"
                className="mb-1 block text-xs font-semibold text-[#13241D]"
              >
                الشركة / القطاع
              </label>
              <select
                id="api-company-category"
                data-testid="api-company-category"
                value={companyCategory}
                onChange={(e) => {
                  const nextCat = e.target.value as CompanyApiCategory;
                  setCompanyCategory(nextCat);
                  if (!companyName.trim() || companyName === 'سيريتل' || companyName === 'MTN') {
                    if (nextCat === 'سيريتل' || nextCat === 'MTN') {
                      setCompanyName(nextCat);
                    }
                  }
                }}
                className="w-full rounded-xl border border-[#D4E2DC] bg-[#FAFDFC] px-3.5 py-2.5 text-sm focus:border-[#008B45] focus:bg-white focus:outline-none"
              >
                {COMPANY_API_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="api-company-name"
                className="mb-1 block text-xs font-semibold text-[#13241D]"
              >
                اسم الشركة
              </label>
              <input
                id="api-company-name"
                data-testid="api-company-name"
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="مثال: سيريتل أو MTN"
                className="w-full rounded-xl border border-[#D4E2DC] bg-[#FAFDFC] px-3.5 py-2.5 text-sm focus:border-[#008B45] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="api-endpoint-url"
                className="mb-1 block text-xs font-semibold text-[#13241D]"
              >
                رابط API Endpoint
              </label>
              <input
                id="api-endpoint-url"
                data-testid="api-endpoint-url"
                type="url"
                dir="ltr"
                value={endpointUrl}
                onChange={(e) => setEndpointUrl(e.target.value)}
                placeholder="https://api.syriatel.sy/v1"
                className="w-full rounded-xl border border-[#D4E2DC] bg-[#FAFDFC] px-3.5 py-2.5 text-right font-mono text-xs focus:border-[#008B45] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="api-secret-key"
                className="mb-1 block text-xs font-semibold text-[#13241D]"
              >
                مفتاح API (8 أحرف فأكثر)
              </label>
              <input
                id="api-secret-key"
                data-testid="api-secret-key"
                type="password"
                dir="ltr"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="••••••••••••"
                className="w-full rounded-xl border border-[#D4E2DC] bg-[#FAFDFC] px-3.5 py-2.5 text-right font-mono text-xs focus:border-[#008B45] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-4">
              <button
                type="submit"
                data-testid="save-company-api-btn"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#003D28] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#005739]"
              >
                <KeyRound className="h-4 w-4 text-[#9DF64A]" aria-hidden="true" />
                <span>حفظ وربط API الشركة</span>
              </button>
            </div>
          </form>

          {state.companyApis.length > 0 && (
            <ul className="mt-5 divide-y divide-[#EEF3F1] border-t border-[#EEF3F1]">
              {state.companyApis.map((api) => (
                <li
                  key={api.id}
                  className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-extrabold text-[#13241D]">
                      {api.companyName}{' '}
                      <span className="text-xs font-semibold text-[#008B45]">
                        · {api.category}
                      </span>
                    </p>
                    <p className="truncate font-mono text-xs text-[#546B62]" dir="ltr">
                      {api.endpointUrl}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#546B62]">
                      المفتاح:{' '}
                      <span className="font-mono font-semibold" dir="ltr">
                        {api.apiKeyMasked}
                      </span>{' '}
                      · الحالة:{' '}
                      <strong className={api.active ? 'text-[#008B45]' : 'text-[#B45309]'}>
                        {api.active ? 'متصل عبر API فقط' : 'متوقف مؤقتاً'}
                      </strong>
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleCompanyApi(api.id)}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#D4E2DC] bg-white px-3 py-1 text-xs font-bold text-[#003D28] hover:bg-[#F7FAF8]"
                    >
                      <Power className="h-3.5 w-3.5 text-[#008B45]" aria-hidden="true" />
                      <span>{api.active ? 'إيقاف' : 'تفعيل'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveCompanyApi(api.id)}
                      aria-label={`حذف ربط ${api.companyName}`}
                      className="inline-flex min-h-[36px] items-center justify-center rounded-lg border border-[#E53935]/30 bg-[#FEF2F2] px-2.5 py-1 text-xs font-bold text-[#B91C1C] hover:bg-[#FEE2E2]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Security Alerts & Forgery Monitoring (Visible to Owner & Admins) */}
        <section
          data-testid="security-alerts-section"
          className="rounded-2xl border border-[#E1EAE4] bg-white p-5 sm:p-6 lg:col-span-2"
        >
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="h-5 w-5 text-[#E53935]" aria-hidden="true" />
            <div>
              <h3 className="font-display text-base font-extrabold text-[#003D28]">
                التنبيهات الأمنية ومحاولات التزوير والانتحال ({state.securityAlerts.length})
              </h3>
              <p className="text-xs text-[#546B62]">
                إشعارات فورية عند الاشتباه بتزوير الهوية أو عدم مطابقة البيانات أو محاولات الانتحال والاستيلاء على الحسابات.
              </p>
            </div>
          </div>

          {state.securityAlerts.length === 0 ? (
            <p className="mt-4 rounded-xl bg-[#F7FAF8] px-4 py-5 text-center text-xs text-[#546B62]">
              لا توجد تنبيهات أمنية أو محاولات مخالفة مسجلة حالياً.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-[#EEF3F1]">
              {state.securityAlerts.slice(0, 12).map((alert) => (
                <li key={alert.id} className="py-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-[#B91C1C]">
                      {alert.type} —{' '}
                      <span className="font-mono text-[#13241D]" dir="ltr">
                        {alert.email}
                      </span>
                    </span>
                    <span className="font-mono text-[11px] text-[#546B62]">
                      {formatDateTime(alert.createdAt)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#334A42]">
                    {alert.details}
                    {alert.attemptedName ? ` — الاسم المدخل: "${alert.attemptedName}"` : ''}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Support Tickets Inbox (Visible to Both Owner & Admins, With Image Preview) */}
        <section
          data-testid="support-tickets-inbox"
          className="rounded-2xl border border-[#E1EAE4] bg-white p-5 sm:p-6 lg:col-span-2"
        >
          <div className="flex items-center gap-2.5">
            <MessageSquareText className="h-5 w-5 text-[#008B45]" aria-hidden="true" />
            <div>
              <h3 className="font-display text-base font-extrabold text-[#003D28]">
                رسائل الدعم الفني السرية (خاصة بالإدارة فقط — {state.supportTickets.length})
              </h3>
              <p className="text-xs text-[#546B62]">
                تصل جميع رسائل الدعم وصورها إلى حسابات الإداريين والمالك فقط ولا تظهر لدى
                المستخدمين بعد إرسالها.
              </p>
            </div>
          </div>

          {state.supportTickets.length === 0 ? (
            <p className="mt-4 rounded-xl bg-[#F7FAF8] px-4 py-5 text-center text-xs text-[#546B62]">
              لا توجد رسائل دعم فني واردة حالياً.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-[#EEF3F1]">
              {state.supportTickets.map((ticket) => (
                <li
                  key={ticket.id}
                  className="flex flex-col gap-3 py-4 sm:flex-row sm:items-start sm:justify-between"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-extrabold text-[#13241D]">
                        {ticket.subject}
                      </p>
                      {ticket.isGuest && (
                        <span className="text-[11px] font-extrabold text-[#003D28]">
                          · قبل تسجيل الدخول
                        </span>
                      )}
                      <span
                        className={`text-[11px] font-bold ${
                          ticket.status === 'تمت المراجعة'
                            ? 'text-[#008B45]'
                            : 'text-[#B45309]'
                        }`}
                      >
                        · {ticket.status}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-[#546B62]">
                      المرسل: <strong className="text-[#13241D]">{ticket.senderName}</strong> (
                      <span className="font-mono" dir="ltr">
                        {ticket.isGuest ? ticket.senderEmail : ticket.senderWallet}
                      </span>
                      ) · {formatDateTime(ticket.createdAt)}
                    </p>
                    <p className="mt-2 text-xs leading-relaxed text-[#334A42]">
                      {ticket.message}
                    </p>

                    {ticket.attachmentDataUrl && (
                      <button
                        type="button"
                        onClick={() => setPreviewImage(ticket.attachmentDataUrl!)}
                        className="mt-2.5 inline-flex items-center gap-2 rounded-xl border border-[#D4E2DC] bg-[#FAFDFC] p-1.5 hover:bg-[#EAF7F0]"
                      >
                        <img
                          src={ticket.attachmentDataUrl}
                          alt="مرفق رسالة الدعم"
                          className="h-14 w-14 rounded-lg object-cover"
                        />
                        <span className="pl-2 text-xs font-bold text-[#003D28]">
                          عرض الصورة المرفقة
                        </span>
                      </button>
                    )}
                  </div>

                  {ticket.status !== 'تمت المراجعة' && (
                    <button
                      type="button"
                      onClick={() => onMarkTicketReviewed(ticket.id)}
                      className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-lg border border-[#008B45]/30 bg-[#EAF7F0] px-3 py-1.5 text-xs font-bold text-[#003D28] hover:bg-[#DCF2E7]"
                    >
                      <CheckCircle2 className="h-4 w-4 text-[#008B45]" aria-hidden="true" />
                      <span>تمت المراجعة</span>
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Registered Accounts Directory & Independent Verification (إدارة الحسابات والتوثيق) */}
        <section className="rounded-2xl border border-[#E1EAE4] bg-white p-5 sm:p-6 lg:col-span-2">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="font-display text-base font-extrabold text-[#003D28]">
                إدارة الحسابات والتوثيق
              </h3>
              <p className="text-xs text-[#546B62]">
                التوثيق منفصل تماماً عن الإدارة — يمكن توثيق أي مستخدم دون منحه صلاحية إداري.
              </p>
            </div>
            <div className="relative sm:w-64">
              <Search
                className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B8278]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="ابحث بالبريد أو الاسم"
                placeholder="ابحث بالبريد أو الاسم"
                className="w-full rounded-xl border border-[#D4E2DC] bg-[#FAFDFC] py-2 pr-9 pl-3 text-xs focus:border-[#008B45] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-4 divide-y divide-[#EEF3F1]">
            {filteredUsers.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#546B62]">
                لا توجد حسابات مسجلة مطابقة حالياً.
              </p>
            ) : (
              filteredUsers.map((account) => (
                <div
                  key={account.email}
                  className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                        account.blocked
                          ? 'bg-[#FFE8E8] text-[#E53935]'
                          : 'bg-[#E6F5EC] text-[#008B45]'
                      }`}
                    >
                      {account.blocked ? (
                        <Ban className="h-5 w-5" aria-hidden="true" />
                      ) : (
                        <User className="h-5 w-5" aria-hidden="true" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 text-sm font-bold text-[#13241D]">
                        <span>{account.displayName}</span>
                        {account.verified && <VerifiedBadge size={18} />}
                        {account.blocked && (
                          <span className="text-xs font-bold text-[#E53935]">
                            · محظور
                          </span>
                        )}
                      </p>
                      <p className="font-mono text-xs text-[#546B62]" dir="ltr">
                        {account.email}
                      </p>
                      <p className="mt-0.5 text-xs text-[#425B52]">
                        <span className="font-mono font-semibold" dir="ltr">
                          {account.walletNumber}
                        </span>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span>{account.role === 'admin' ? 'إداري' : 'مستخدم'}</span>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span>{account.verified ? 'موثّق' : account.identityStatus}</span>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span className="font-mono font-semibold tabular-nums" dir="ltr">
                          {formatMoney(account.balance)}
                        </span>{' '}
                        <span>{CURRENCY_SHORT}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setInspectAccount(account)}
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-[#D4E2DC] bg-white px-3 py-1 text-xs font-bold text-[#003D28] hover:bg-[#F7FAF8]"
                    >
                      <Eye className="h-3.5 w-3.5 text-[#008B45]" aria-hidden="true" />
                      <span>مستندات الهوية</span>
                    </button>

                    {!account.blocked && (
                      <button
                        type="button"
                        onClick={() => onSetVerified(account.email, !account.verified)}
                        className={`min-h-[36px] rounded-lg border px-3 py-1 text-xs font-bold ${
                          account.verified
                            ? 'border-[#D4E2DC] bg-white text-[#334A42] hover:bg-[#F7FAF8]'
                            : 'border-[#16A34A]/35 bg-[#ECFDF3] text-[#15803D] hover:bg-[#DCFCE7]'
                        }`}
                      >
                        {account.verified ? 'إلغاء التوثيق' : 'توثيق الحساب'}
                      </button>
                    )}

                    {isOwner && account.role !== 'admin' && !account.blocked && (
                      <button
                        type="button"
                        onClick={() => onAddAdmin(account.email)}
                        className="min-h-[36px] rounded-lg border border-[#008B45]/30 bg-[#EAF7F0] px-3 py-1 text-xs font-bold text-[#003D28] hover:bg-[#DCF2E7]"
                      >
                        منح إداري
                      </button>
                    )}
                    {isOwner && account.role === 'admin' && (
                      <button
                        type="button"
                        onClick={() => onRemoveAdmin(account.email)}
                        className="min-h-[36px] rounded-lg border border-[#D4E2DC] bg-white px-3 py-1 text-xs font-bold text-[#334A42] hover:bg-[#F7FAF8]"
                      >
                        إزالة إداري
                      </button>
                    )}
                    {!account.blocked ? (
                      <button
                        type="button"
                        onClick={() => onBlockAccount(account.email)}
                        className="min-h-[36px] rounded-lg border border-[#E53935]/30 bg-[#FEF2F2] px-3 py-1 text-xs font-bold text-[#B91C1C] hover:bg-[#FEE2E2]"
                      >
                        حظر الحساب
                      </button>
                    ) : (
                      isOwner && (
                        <button
                          type="button"
                          onClick={() => onUnblockAccount(account.email)}
                          className="min-h-[36px] rounded-lg border border-[#008B45]/30 bg-[#EAF7F0] px-3 py-1 text-xs font-bold text-[#008B45]"
                        >
                          إلغاء الحظر
                        </button>
                      )
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Direct Block by Email */}
        <section className="rounded-2xl border border-[#E1EAE4] bg-white p-5 sm:p-6 lg:col-span-2">
          <div className="flex items-center gap-2.5">
            <Ban className="h-5 w-5 text-[#E53935]" aria-hidden="true" />
            <h3 className="font-display text-base font-extrabold text-[#003D28]">
              حظر حساب بواسطة البريد
            </h3>
          </div>
          <form
            onSubmit={handleBlockAccount}
            className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end"
            noValidate
          >
            <div className="flex-1">
              <label
                htmlFor="blocked-email-input"
                className="mb-1 block text-xs font-semibold text-[#13241D]"
              >
                البريد الإلكتروني للحساب
              </label>
              <input
                id="blocked-email-input"
                type="email"
                dir="ltr"
                value={blockedEmail}
                onChange={(e) => setBlockedEmail(e.target.value)}
                placeholder="user@example.com"
                className="w-full rounded-xl border border-[#D4E2DC] bg-[#FAFDFC] px-3.5 py-2.5 text-right text-sm focus:border-[#E53935] focus:bg-white focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="min-h-[44px] rounded-xl bg-[#E53935] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#C62828] whitespace-nowrap shrink-0"
            >
              حظر الحساب
            </button>
          </form>
        </section>
      </div>

      {/* Review Pending Registration Request Modal (Manual Document & Data Verification) */}
      {reviewRequest && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="review-reg-title"
          data-testid="registration-review-modal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
        >
          <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-[#E1EAE4] bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between gap-2">
              <h3
                id="review-reg-title"
                className="font-display text-base font-extrabold text-[#003D28]"
              >
                مراجعة طلب إنشاء حساب — {reviewRequest.displayName}
              </h3>
              <button
                type="button"
                onClick={() => setReviewRequest(null)}
                aria-label="إغلاق"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-[#546B62] hover:bg-[#F0F5F3]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-2 rounded-2xl border border-[#E1EAE4] bg-[#FAFDFC] p-4 text-xs text-[#334A42] sm:grid-cols-2">
              <p>
                <span className="text-[#546B62]">الاسم الكامل: </span>
                <strong className="text-[#13241D]">{reviewRequest.displayName}</strong>
              </p>
              <p>
                <span className="text-[#546B62]">اسم الأم: </span>
                <strong className="text-[#13241D]">{reviewRequest.profile.motherName || '—'}</strong>
              </p>
              <p>
                <span className="text-[#546B62]">البريد الإلكتروني: </span>
                <strong className="font-mono text-[#13241D]" dir="ltr">
                  {reviewRequest.email}
                </strong>
              </p>
              <p>
                <span className="text-[#546B62]">الرقم الوطني: </span>
                <strong className="font-mono text-[#13241D]" dir="ltr">
                  {reviewRequest.profile.nationalNumber || '—'}
                </strong>
              </p>
              <p>
                <span className="text-[#546B62]">الجنس: </span>
                <strong className="text-[#13241D]">{reviewRequest.profile.gender || '—'}</strong>
              </p>
              <p>
                <span className="text-[#546B62]">تاريخ المواليد: </span>
                <strong className="font-mono text-[#13241D]" dir="ltr">
                  {reviewRequest.profile.birthDate || '—'}
                </strong>
              </p>
              <p>
                <span className="text-[#546B62]">المدينة: </span>
                <strong className="text-[#13241D]">{reviewRequest.profile.city || '—'}</strong>
              </p>
              <p>
                <span className="text-[#546B62]">حالة الطلب: </span>
                <strong className="text-[#003D28]">{reviewRequest.status}</strong>
              </p>
            </div>

            <p className="mt-4 text-xs font-extrabold text-[#003D28]">
              صور الهوية الشخصية وإخراج القيد المرفقة (اضغط على أي صورة للتكبير):
            </p>
            <div className="mt-2 grid grid-cols-2 gap-3">
              {[
                { label: 'الهوية الشخصية — أمامي', src: reviewRequest.profile.idFrontImage },
                { label: 'الهوية الشخصية — خلفي', src: reviewRequest.profile.idBackImage },
                {
                  label: 'إخراج القيد — أمامي',
                  src: reviewRequest.profile.civilExtractFrontImage,
                },
                {
                  label: 'إخراج القيد — خلفي',
                  src: reviewRequest.profile.civilExtractBackImage,
                },
              ].map((doc) => (
                <div
                  key={doc.label}
                  className="rounded-xl border border-[#E1EAE4] bg-[#FAFDFC] p-2 text-center"
                >
                  {doc.src ? (
                    <button
                      type="button"
                      onClick={() => setPreviewImage(doc.src!)}
                      className="block w-full overflow-hidden rounded-lg focus:outline-none focus:ring-2 focus:ring-[#008B45]"
                    >
                      <img
                        src={doc.src}
                        alt={doc.label}
                        className="h-32 w-full rounded-lg object-cover transition-transform hover:scale-[1.02]"
                      />
                    </button>
                  ) : (
                    <div className="flex h-32 items-center justify-center text-[11px] text-[#7A8F86]">
                      غير مرفقة
                    </div>
                  )}
                  <p className="mt-1.5 text-[11px] font-bold text-[#334A42]">{doc.label}</p>
                </div>
              ))}
            </div>

            {reviewRequest.status === 'قيد المراجعة' && (
              <div className="mt-4 space-y-3">
                <div>
                  <label
                    htmlFor="reject-reason-input"
                    className="mb-1 block text-xs font-semibold text-[#13241D]"
                  >
                    سبب الرفض (اختياري عند الرفض)
                  </label>
                  <input
                    id="reject-reason-input"
                    type="text"
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder="مثال: عدم تطابق البيانات مع صورة الهوية أو الصورة غير واضحة"
                    className="w-full rounded-xl border border-[#D4E2DC] bg-[#FAFDFC] px-3.5 py-2.5 text-xs focus:border-[#008B45] focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    data-testid="modal-approve-registration-btn"
                    onClick={() => {
                      onApproveRegistration(reviewRequest.id);
                      setReviewRequest(null);
                    }}
                    className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#008B45] px-4 py-2 text-sm font-bold text-white hover:bg-[#007339]"
                  >
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    <span>الموافقة وتفعيل الحساب</span>
                  </button>
                  <button
                    type="button"
                    data-testid="modal-reject-registration-btn"
                    onClick={() => {
                      onRejectRegistration(reviewRequest.id, rejectReason);
                      setReviewRequest(null);
                    }}
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#E53935]/30 bg-[#FEF2F2] px-4 py-2 text-sm font-bold text-[#B91C1C] hover:bg-[#FEE2E2]"
                  >
                    <XCircle className="h-4 w-4" aria-hidden="true" />
                    <span>رفض الطلب</span>
                  </button>
                </div>
              </div>
            )}

            {reviewRequest.status !== 'قيد المراجعة' && (
              <div className="mt-5 flex justify-end">
                <button
                  type="button"
                  onClick={() => setReviewRequest(null)}
                  className="min-h-[42px] rounded-xl border border-[#D4E2DC] bg-white px-5 py-2 text-sm font-bold text-[#334A42]"
                >
                  إغلاق
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Inspect Account Identity Documents Modal */}
      {inspectAccount && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="inspect-id-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-[#E1EAE4] bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between gap-2">
              <h3
                id="inspect-id-title"
                className="flex items-center gap-1.5 font-display text-base font-extrabold text-[#003D28]"
              >
                <span>مستندات {inspectAccount.displayName}</span>
                {inspectAccount.verified && <VerifiedBadge size={18} />}
              </h3>
              <button
                type="button"
                onClick={() => setInspectAccount(null)}
                aria-label="إغلاق"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-[#546B62] hover:bg-[#F0F5F3]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-3 space-y-1 text-xs text-[#425B52]">
              <p>البريد الإلكتروني: {inspectAccount.email}</p>
              {inspectAccount.profile?.nationalNumber && (
                <p>الرقم الوطني: {inspectAccount.profile.nationalNumber}</p>
              )}
              {(inspectAccount.profile?.city || inspectAccount.profile?.birthPlace) && (
                <p>المدينة / مكان الميلاد: {inspectAccount.profile.city || inspectAccount.profile.birthPlace}</p>
              )}
              {inspectAccount.profile?.gender && (
                <p>الجنس: {inspectAccount.profile.gender}</p>
              )}
              {inspectAccount.profile?.birthDate && (
                <p>المواليد: {inspectAccount.profile.birthDate}</p>
              )}
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              {[
                { label: 'الهوية — أمامي', src: inspectAccount.profile?.idFrontImage },
                { label: 'الهوية — خلفي', src: inspectAccount.profile?.idBackImage },
                {
                  label: 'إخراج القيد — أمامي',
                  src: inspectAccount.profile?.civilExtractFrontImage,
                },
                {
                  label: 'إخراج القيد — خلفي',
                  src: inspectAccount.profile?.civilExtractBackImage,
                },
                {
                  label: 'الوثيقة مع الوجه — أمامي',
                  src: inspectAccount.profile?.selfieIdFrontImage,
                },
                {
                  label: 'الوثيقة مع الوجه — خلفي',
                  src: inspectAccount.profile?.selfieIdBackImage,
                },
              ].map((doc) => (
                <div
                  key={doc.label}
                  className="rounded-xl border border-[#E1EAE4] bg-[#FAFDFC] p-2 text-center"
                >
                  {doc.src ? (
                    <button
                      type="button"
                      onClick={() => setPreviewImage(doc.src!)}
                      className="block w-full overflow-hidden rounded-lg"
                    >
                      <img
                        src={doc.src}
                        alt={doc.label}
                        className="h-28 w-full rounded-lg object-cover"
                      />
                    </button>
                  ) : (
                    <div className="flex h-28 items-center justify-center text-[11px] text-[#7A8F86]">
                      غير مرفقة
                    </div>
                  )}
                  <p className="mt-1.5 text-[11px] font-bold text-[#334A42]">
                    {doc.label}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-5 flex gap-2.5">
              <button
                type="button"
                onClick={() => {
                  onSetVerified(inspectAccount.email, !inspectAccount.verified);
                  setInspectAccount(null);
                }}
                className="min-h-[44px] flex-1 rounded-xl bg-[#008B45] px-4 py-2 text-sm font-bold text-white hover:bg-[#007339]"
              >
                {inspectAccount.verified ? 'إلغاء التوثيق' : 'منح علامة التوثيق الخضراء'}
              </button>
              <button
                type="button"
                onClick={() => setInspectAccount(null)}
                className="min-h-[44px] rounded-xl border border-[#D4E2DC] bg-white px-4 py-2 text-sm font-bold text-[#334A42]"
              >
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Full Image Preview Modal */}
      {previewImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="عرض الصورة المرفقة"
          onClick={() => setPreviewImage(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-lg rounded-2xl bg-white p-3 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setPreviewImage(null)}
              aria-label="إغلاق المعاينة"
              className="absolute top-2 left-2 flex h-9 w-9 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
            <img
              src={previewImage}
              alt="معاينة المرفق"
              className="max-h-[75vh] w-full rounded-xl object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
};
