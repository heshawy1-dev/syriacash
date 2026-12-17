import React, { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  ArrowDownToLine,
  Bell,
  Grid2x2,
  Home,
  LogOut,
  Menu,
  MessageCircle,
  Send,
  Shield,
  Wallet,
  X,
} from 'lucide-react';
import {
  AboutView,
  AccountDetailsView,
  SecurityView,
  SupportView,
} from './components/AccountPages';
import { AccountView } from './components/AccountView';
import {
  BillPaymentView,
  TopUpView,
  TransferView,
} from './components/ActionFlows';
import { AdminChatView } from './components/AdminChatView';
import { HomeView, SubFlow } from './components/HomeView';
import { LoginView } from './components/LoginView';
import { ModerationView } from './components/ModerationView';
import { NotificationsView } from './components/NotificationsView';
import { ServicesView } from './components/ServicesView';
import { VerifiedBadge } from './components/VerifiedBadge';
import { WalletLogo } from './components/WalletLogo';
import { WalletQrScannerView, WalletQrView } from './components/WalletQrPages';
import { WalletView } from './components/WalletView';
import {
  BillService,
  CompanyApiCategory,
  OnboardingPayload,
  SERVICE_OUT_OF_SERVICE_LABEL,
  STORAGE_KEY,
  TelecomNetwork,
  WalletStoreState,
  addAdminRole,
  addCompanyApiIntegration,
  approveAccountRecoveryByAdmin,
  approveRegistrationRequest,
  blockAccountLocal,
  canModerateUser,
  changePasswordLocal,
  getActiveTelecomNetworks,
  getCurrentUser,
  getDirectMessagesForThread,
  getPendingRegistrationRequests,
  getUnreadDirectMessagesCount,
  getUnreadNoticeCount,
  isOwnerUser,
  loadPersistedState,
  loginWithEmailAndPassword,
  logoutAccount,
  markAllNoticesRead,
  markDirectMessagesRead,
  markSupportTicketReviewedLocal,
  mergeCloudRegistrationRequests,
  mergeCloudWalletAccounts,
  mergeCloudWalletTransactions,
  mergeCrossTabWalletState,
  normalizeEmail,
  payBillLocal,
  publishAnnouncementLocal,
  rejectAccountRecoveryByAdmin,
  rejectRegistrationRequest,
  removeAdminRole,
  removeCompanyApiIntegration,
  savePersistedState,
  sendDirectAdminMessage,
  sendDirectUserReply,
  setServiceAvailabilityLocal,
  submitAccountRecoveryRequest,
  submitGuestSupportTicket,
  submitRegistrationRequest,
  submitSupportTicketLocal,
  toggleCompanyApiIntegration,
  topUpPhoneLocal,
  transferFunds,
  unblockAccountLocal,
  updateRecoverySecurityCode,
  verifyPersistedEnvelope,
} from './lib/walletState';
import {
  claimEmailInCloud,
  isEmailClaimedInCloud,
  pushDirectMessageToCloud,
  pushRecoveryRequestToCloud,
  pushRegistrationRequestToCloud,
  pushSupportTicketToCloud,
  signInWithFirebase,
  subscribeCloudAuth,
  subscribeRegistrationRequestsFromCloud,
  subscribeWalletAccountsFromCloud,
  subscribeWalletTransactionsFromCloud,
  syncWalletAccountToCloud,
  syncWalletSnapshotToCloud,
  syncWalletTransactionToCloud,
  updateRegistrationDecisionInCloud,
} from './lib/firebase';
type MainTab = 'home' | 'wallet' | 'services' | 'notifications' | 'more';

const TAB_TITLES: Record<MainTab, string> = {
  home: 'الرئيسية',
  wallet: 'المحفظة وكشف الحساب',
  services: 'الخدمات',
  notifications: 'الإشعارات',
  more: 'المزيد',
};

const FLOW_TITLES: Record<Exclude<SubFlow, null>, string> = {
  transfer: 'الإرسال',
  topup: 'رصيد الهاتف',
  bills: 'دفع الفواتير',
  'wallet-qr': 'الاستلام ورمز QR',
  'qr-scanner': 'مسح رمز QR',
  moderation: 'لوحة الإدارة',
  'account-details': 'البيانات الشخصية',
  security: 'الأمان والحماية',
  support: 'المساعدة والدعم',
  'admin-chat': 'محادثة الإدارة',
  about: 'حول التطبيق',
};

export default function App() {
  const [state, setState] = useState<WalletStoreState>(loadPersistedState);
  const [tab, setTab] = useState<MainTab>('home');
  const [subFlow, setSubFlow] = useState<SubFlow>(null);
  const [transferInitialWallet, setTransferInitialWallet] = useState<string>('');
  const [scannerReturnTo, setScannerReturnTo] = useState<'tab' | 'transfer'>('tab');
  const [cloudUserEmail, setCloudUserEmail] = useState<string | null>(null);
  const [cloudAuthReady, setCloudAuthReady] = useState(false);
  const [toast, setToast] = useState<{
    id: number;
    text: string;
    tone: 'info' | 'error';
  } | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeCloudAuth((firebaseUser) => {
      setCloudUserEmail(firebaseUser?.email ?? null);
      setCloudAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  const isModeratorSignedIn = canModerateUser(state);

  useEffect(() => {
    if (!cloudAuthReady || !cloudUserEmail) return;
    const unsubscribeRegs = subscribeRegistrationRequestsFromCloud({
      asAdmin: isModeratorSignedIn,
      onData: (records) => {
        setState((prev) => mergeCloudRegistrationRequests(prev, records));
      },
    });
    const unsubscribeAccounts = subscribeWalletAccountsFromCloud({
      asAdmin: isModeratorSignedIn,
      onData: (records) => {
        setState((prev) => mergeCloudWalletAccounts(prev, records));
      },
    });
    const unsubscribeTxs = subscribeWalletTransactionsFromCloud({
      asAdmin: isModeratorSignedIn,
      onData: (records) => {
        setState((prev) => mergeCloudWalletTransactions(prev, records));
      },
    });
    return () => {
      unsubscribeRegs();
      unsubscribeAccounts();
      unsubscribeTxs();
    };
  }, [cloudAuthReady, cloudUserEmail, isModeratorSignedIn]);

  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY || !event.newValue) return;
      const verified = verifyPersistedEnvelope(event.newValue);
      if (!verified.ok) return;
      const hydrated = loadPersistedState();
      setState((prev) => mergeCrossTabWalletState(prev, hydrated));
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  useEffect(() => {
    savePersistedState(state);
  }, [state]);

  const showToast = useCallback((text: string, tone: 'info' | 'error' = 'info') => {
    setToast({ id: Date.now(), text, tone });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => {
      setToast((current) => (current?.id === toast.id ? null : current));
    }, 4200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [state.currentEmail, tab, subFlow]);

  const handleLogin = (params: { email: string; password: string }): string | null => {
    const res = loginWithEmailAndPassword(state, params);
    setState(res.state);
    if (!res.ok) return res.message ?? 'تعذر تسجيل الدخول';
    setTab('home');
    setSubFlow(null);
    setToast(null);
    return null;
  };

  const handleCheckCloudEmailAvailable = useCallback(
    async (emailToCheck: string): Promise<boolean> => {
      const normalized = normalizeEmail(emailToCheck);
      if (!normalized || !normalized.includes('@')) return true;
      if (state.accounts[normalized]) return false;
      const existingReq = state.registrationRequests.find(
        (req) =>
          req.email === normalized &&
          (req.status === 'قيد المراجعة' || req.status === 'مقبول')
      );
      if (existingReq) return false;
      if (cloudAuthReady && cloudUserEmail) {
        try {
          const claimed = await isEmailClaimedInCloud(normalized);
          if (claimed) return false;
        } catch {
          return true;
        }
      }
      return true;
    },
    [state.accounts, state.registrationRequests, cloudAuthReady, cloudUserEmail]
  );

  const handleSubmitRegistrationRequest = (params: {
    email: string;
    password: string;
    onboarding: OnboardingPayload;
  }): { ok: boolean; message: string } => {
    const res = submitRegistrationRequest(state, params);
    setState(res.state);
    const createdReq = res.state.registrationRequests[0];
    if (res.ok && cloudAuthReady && cloudUserEmail && createdReq) {
      void pushRegistrationRequestToCloud(createdReq).catch(() => {});
    }
    const msg =
      res.message ??
      (res.ok
        ? 'تم إرسال طلب إنشاء حسابك إلى الإدارة. حسابك الآن قيد المراجعة.'
        : 'تعذر إرسال طلب إنشاء الحساب.');
    if (res.ok) showToast(msg);
    return { ok: res.ok, message: msg };
  };

  const handleSubmitRecoveryRequest = (params: {
    email: string;
    securityCode: string;
    requestedNewPassword: string;
  }): { ok: boolean; message: string } => {
    const res = submitAccountRecoveryRequest(state, params);
    setState(res.state);
    const createdReq = res.state.recoveryRequests[0];
    if (res.ok && cloudAuthReady && cloudUserEmail && createdReq) {
      void pushRecoveryRequestToCloud({
        id: createdReq.id,
        email: createdReq.email,
        submittedCodeHash: createdReq.submittedCodeHash,
      }).catch(() => {});
    }
    return {
      ok: res.ok,
      message:
        res.message ??
        (res.ok
          ? 'تم إرسال طلب استعادة حسابك إلى الإدارة.'
          : 'تعذر إرسال طلب استعادة الحساب.'),
    };
  };

  const handleSubmitGuestSupport = (params: {
    senderName: string;
    senderEmail: string;
    subject: string;
    message: string;
    attachmentDataUrl?: string;
    attachmentName?: string;
  }): { ok: boolean; message: string } => {
    const res = submitGuestSupportTicket(state, params);
    setState(res.state);
    const msg = res.message ?? (res.ok ? 'تم إرسال رسالتك بنجاح' : 'تعذر إرسال الرسالة');
    if (res.ok) showToast(msg);
    return { ok: res.ok, message: msg };
  };

  const handleChangePassword = (
    current: string,
    next: string
  ): { ok: boolean; message: string } => {
    const res = changePasswordLocal(state, current, next);
    setState(res.state);
    const updated = getCurrentUser(res.state);
    if (res.ok && cloudAuthReady && cloudUserEmail && updated) {
      void syncWalletAccountToCloud(updated).catch(() => {});
    }
    return {
      ok: res.ok,
      message: res.message ?? (res.ok ? 'تم تغيير كلمة السر بنجاح' : 'تعذر التغيير'),
    };
  };

  const handleUpdateRecoveryCode = (params: {
    currentPassword: string;
    newSecurityCode: string;
  }): { ok: boolean; message: string } => {
    const res = updateRecoverySecurityCode(state, params);
    setState(res.state);
    const updated = getCurrentUser(res.state);
    if (res.ok && cloudAuthReady && cloudUserEmail && updated) {
      void syncWalletAccountToCloud(updated).catch(() => {});
    }
    const msg = res.message ?? (res.ok ? 'تم تحديث رمز الأمان بنجاح' : 'تعذر التحديث');
    if (res.ok) showToast(msg);
    return { ok: res.ok, message: msg };
  };

  const handleLogout = () => {
    setState((prev) => logoutAccount(prev));
    setTab('home');
    setSubFlow(null);
    setTransferInitialWallet('');
    showToast('تم تسجيل الخروج بنجاح');
  };

  const handleTransfer = (walletNumber: string, amount: number): string | null => {
    const res = transferFunds(state, walletNumber, amount);
    if (!res.ok) return res.message ?? 'تعذر تنفيذ العملية';
    setState(res.state);
    if (cloudAuthReady && cloudUserEmail) {
      const updatedSender = getCurrentUser(res.state);
      const targetUpper = walletNumber.trim().toUpperCase();
      const updatedRecipient = Object.values(res.state.accounts).find(
        (a) => a.walletNumber.toUpperCase() === targetUpper
      );
      const recipientTx = res.state.transactions[0];
      const senderTx = res.state.transactions[1];
      if (updatedSender) {
        void syncWalletAccountToCloud(updatedSender).catch(() => {});
        if (senderTx) {
          void syncWalletTransactionToCloud(
            senderTx,
            updatedSender.email,
            updatedRecipient?.email || ''
          ).catch(() => {});
        }
      }
      if (updatedRecipient) {
        void syncWalletAccountToCloud(updatedRecipient).catch(() => {});
        if (recipientTx && updatedSender) {
          void syncWalletTransactionToCloud(
            recipientTx,
            updatedSender.email,
            updatedRecipient.email
          ).catch(() => {});
        }
      }
    }
    setTransferInitialWallet('');
    setSubFlow(null);
    setTab('home');
    if (res.message) showToast(res.message);
    return null;
  };

  const handleBillPayment = (params: {
    service: BillService;
    reference: string;
    amount: number;
  }): string | null => {
    const res = payBillLocal(state, params);
    if (!res.ok) return res.message ?? 'تعذر الدفع';
    setState(res.state);
    if (cloudAuthReady && cloudUserEmail) {
      const updatedAccount = getCurrentUser(res.state);
      const latestTx = res.state.transactions[0];
      if (updatedAccount) {
        void syncWalletAccountToCloud(updatedAccount).catch(() => {});
        if (latestTx) {
          void syncWalletTransactionToCloud(latestTx, updatedAccount.email).catch(() => {});
        }
      }
    }
    setSubFlow(null);
    setTab('wallet');
    if (res.message) showToast(res.message);
    return null;
  };

  const handleTopUpPhone = (params: {
    phone: string;
    network: TelecomNetwork;
    amount: number;
  }): string | null => {
    const res = topUpPhoneLocal(state, params);
    if (!res.ok) return res.message ?? 'تعذر تعبئة رصيد الهاتف';
    setState(res.state);
    if (cloudAuthReady && cloudUserEmail) {
      const updatedAccount = getCurrentUser(res.state);
      const latestTx = res.state.transactions[0];
      if (updatedAccount) {
        void syncWalletAccountToCloud(updatedAccount).catch(() => {});
        if (latestTx) {
          void syncWalletTransactionToCloud(latestTx, updatedAccount.email).catch(() => {});
        }
      }
    }
    setSubFlow(null);
    setTab('wallet');
    if (res.message) showToast(res.message);
    return null;
  };

  const handleSubmitSupport = (params: {
    subject: string;
    message: string;
    attachmentDataUrl?: string;
    attachmentName?: string;
  }): string | null => {
    const res = submitSupportTicketLocal(state, params);
    if (!res.ok) return res.message ?? 'تعذر إرسال الرسالة';
    setState(res.state);
    const createdTicket = res.state.supportTickets[0];
    if (cloudAuthReady && cloudUserEmail && createdTicket) {
      void pushSupportTicketToCloud({
        id: createdTicket.id,
        senderEmail: createdTicket.senderEmail,
        senderName: createdTicket.senderName,
        subject: createdTicket.subject,
        message: createdTicket.message,
      }).catch(() => {});
    }
    if (res.message) showToast(res.message);
    return null;
  };

  const handleApproveRecovery = (requestId: string, overrideNewPassword?: string) => {
    const res = approveAccountRecoveryByAdmin(state, {
      requestId,
      overrideNewPassword,
    });
    setState(res.state);
    if (res.ok && cloudAuthReady && cloudUserEmail) {
      const req = res.state.recoveryRequests.find((r) => r.id === requestId);
      const updated = req ? res.state.accounts[req.email] : undefined;
      if (updated) {
        void syncWalletAccountToCloud(updated).catch(() => {});
      }
    }
    if (res.message) showToast(res.message, res.ok ? 'info' : 'error');
  };

  const handleRejectRecovery = (requestId: string, reason?: string) => {
    const res = rejectAccountRecoveryByAdmin(state, { requestId, reason });
    setState(res.state);
    if (res.message) showToast(res.message, res.ok ? 'info' : 'error');
  };

  const handleSendDirectAdminMessage = (params: {
    targetEmail: string;
    text: string;
    isDocumentRequest: boolean;
    attachmentDataUrl?: string;
    attachmentName?: string;
  }) => {
    const res = sendDirectAdminMessage(state, params);
    setState(res.state);
    const latestMsg = res.state.directMessages[res.state.directMessages.length - 1];
    if (res.ok && cloudAuthReady && cloudUserEmail && latestMsg) {
      void pushDirectMessageToCloud({
        id: latestMsg.id,
        threadUserEmail: latestMsg.threadUserEmail,
        senderRole: latestMsg.senderRole,
        senderName: latestMsg.senderName,
        text: latestMsg.text,
        isDocumentRequest: latestMsg.isDocumentRequest,
      }).catch(() => {});
    }
    if (res.message) showToast(res.message, res.ok ? 'info' : 'error');
  };

  const handleSendDirectUserReply = (params: {
    text: string;
    attachmentDataUrl?: string;
    attachmentName?: string;
  }): string | null => {
    const res = sendDirectUserReply(state, params);
    if (!res.ok) return res.message ?? 'تعذر إرسال الرد.';
    setState(res.state);
    const latestMsg = res.state.directMessages[res.state.directMessages.length - 1];
    if (cloudAuthReady && cloudUserEmail && latestMsg) {
      void pushDirectMessageToCloud({
        id: latestMsg.id,
        threadUserEmail: latestMsg.threadUserEmail,
        senderRole: latestMsg.senderRole,
        senderName: latestMsg.senderName,
        text: latestMsg.text,
        isDocumentRequest: latestMsg.isDocumentRequest,
      }).catch(() => {});
    }
    if (res.message) showToast(res.message);
    return null;
  };

  const handleMarkUserChatRead = useCallback(() => {
    setState((prev) => markDirectMessagesRead(prev));
  }, []);

  const handleMarkAdminThreadRead = useCallback((targetEmail: string) => {
    setState((prev) => markDirectMessagesRead(prev, targetEmail));
  }, []);

  const handleAddAdmin = (email: string) => {
    const res = addAdminRole(state, email);
    setState(res.state);
    const updated = res.state.accounts[normalizeEmail(email)];
    if (res.ok && cloudAuthReady && cloudUserEmail && updated) {
      void syncWalletAccountToCloud(updated).catch(() => {});
    }
    if (res.message) showToast(res.message, res.ok ? 'info' : 'error');
  };

  const handleRemoveAdmin = (email: string) => {
    const res = removeAdminRole(state, email);
    setState(res.state);
    const updated = res.state.accounts[normalizeEmail(email)];
    if (res.ok && cloudAuthReady && cloudUserEmail && updated) {
      void syncWalletAccountToCloud(updated).catch(() => {});
    }
    if (res.message) showToast(res.message, res.ok ? 'info' : 'error');
  };

  const handleBlockAccount = (email: string) => {
    const res = blockAccountLocal(state, email);
    setState(res.state);
    const updated = res.state.accounts[normalizeEmail(email)];
    if (res.ok && cloudAuthReady && cloudUserEmail && updated) {
      void syncWalletAccountToCloud(updated).catch(() => {});
    }
    if (res.message) showToast(res.message, res.ok ? 'info' : 'error');
  };

  const handleUnblockAccount = (email: string) => {
    const res = unblockAccountLocal(state, email);
    setState(res.state);
    const updated = res.state.accounts[normalizeEmail(email)];
    if (res.ok && cloudAuthReady && cloudUserEmail && updated) {
      void syncWalletAccountToCloud(updated).catch(() => {});
    }
    if (res.message) showToast(res.message, res.ok ? 'info' : 'error');
  };

  const handlePublishAnnouncement = (text: string) => {
    const res = publishAnnouncementLocal(state, text);
    setState(res.state);
    if (res.message) showToast(res.message, res.ok ? 'info' : 'error');
  };

  const handleMarkTicketReviewed = (ticketId: string) => {
    const res = markSupportTicketReviewedLocal(state, ticketId);
    setState(res.state);
    if (res.message) showToast(res.message, res.ok ? 'info' : 'error');
  };

  const handleAddCompanyApi = (params: {
    companyName: string;
    category: CompanyApiCategory;
    endpointUrl: string;
    apiKey: string;
  }) => {
    const res = addCompanyApiIntegration(state, params);
    setState(res.state);
    if (res.message) showToast(res.message, res.ok ? 'info' : 'error');
  };

  const handleToggleCompanyApi = (id: string) => {
    const res = toggleCompanyApiIntegration(state, id);
    setState(res.state);
    if (res.message) showToast(res.message, res.ok ? 'info' : 'error');
  };

  const handleRemoveCompanyApi = (id: string) => {
    const res = removeCompanyApiIntegration(state, id);
    setState(res.state);
    if (res.message) showToast(res.message, res.ok ? 'info' : 'error');
  };

  const handleSetServiceAvailability = (
    service: 'phoneBalance' | 'billPayment',
    enabled: boolean
  ) => {
    const res = setServiceAvailabilityLocal(state, service, enabled);
    setState(res.state);
    if (res.message) showToast(res.message, res.ok ? 'info' : 'error');
  };

  const handleApproveRegistration = (requestId: string) => {
    const res = approveRegistrationRequest(state, requestId);
    setState(res.state);
    if (res.ok && cloudAuthReady && cloudUserEmail) {
      const approvedReq = res.state.registrationRequests.find((r) => r.id === requestId);
      const createdAccount = approvedReq ? res.state.accounts[approvedReq.email] : undefined;
      void updateRegistrationDecisionInCloud({
        requestId,
        status: 'مقبول',
        reviewedBy: approvedReq?.reviewedBy || 'مالك سوريا كاش',
        walletNumber: createdAccount?.walletNumber || '',
      }).catch(() => {});
      if (createdAccount) {
        void syncWalletAccountToCloud(createdAccount, approvedReq?.requesterUid).catch(() => {});
        void claimEmailInCloud(createdAccount.email, approvedReq?.requesterUid).catch(() => {});
      }
    }
    if (res.message) showToast(res.message, res.ok ? 'info' : 'error');
  };

  const handleRejectRegistration = (requestId: string, reason?: string) => {
    const res = rejectRegistrationRequest(state, requestId, reason);
    setState(res.state);
    if (res.ok && cloudAuthReady && cloudUserEmail) {
      const rejectedReq = res.state.registrationRequests.find((r) => r.id === requestId);
      void updateRegistrationDecisionInCloud({
        requestId,
        status: 'مرفوض',
        rejectionReason: rejectedReq?.rejectionReason || reason || '',
        reviewedBy: rejectedReq?.reviewedBy || 'مالك سوريا كاش',
      }).catch(() => {});
    }
    if (res.message) showToast(res.message, res.ok ? 'info' : 'error');
  };

  const handleMarkNotificationsRead = () => {
    setState((prev) => markAllNoticesRead(prev));
    showToast('تم تحديد جميع الإشعارات كمقروءة');
  };

  const handleConnectFirebase = async () => {
    const current = getCurrentUser(state);
    try {
      await signInWithFirebase();
      if (current) {
        await claimEmailInCloud(current.email).catch(() => {});
        await syncWalletAccountToCloud(current).catch(() => {});
        await syncWalletSnapshotToCloud({
          email: current.email,
          displayName: current.displayName,
          walletNumber: current.walletNumber,
          balance: current.balance,
          verified: current.verified,
          hasRecoveryCode: Boolean(current.recoveryCodeHash && current.recoveryCodeSalt),
        }).catch(() => {});
      }
      showToast('تم تفعيل الحفظ والاستعادة السحابية لمحفظتك بنجاح');
    } catch {
      showToast('تعذر إتمام ربط الحفظ السحابي للمحفظة', 'error');
    }
  };

  const user = getCurrentUser(state);

  if (!user) {
    return (
      <MotionConfig reducedMotion="user">
        <LoginView
          state={state}
          onSyncState={setState}
          onLogin={handleLogin}
          onCheckCloudEmailAvailable={handleCheckCloudEmailAvailable}
          onSubmitRegistrationRequest={handleSubmitRegistrationRequest}
          onSubmitRecoveryRequest={handleSubmitRecoveryRequest}
          onSubmitGuestSupport={handleSubmitGuestSupport}
          cloudConnectedEmail={cloudUserEmail}
          onConnectFirebase={handleConnectFirebase}
        />
        {toast && (
          <ToastBanner
            text={toast.text}
            tone={toast.tone}
            onClose={() => setToast(null)}
          />
        )}
      </MotionConfig>
    );
  }

  const isOwner = isOwnerUser(state);
  const canModerate = canModerateUser(state);
  const unreadCount = getUnreadNoticeCount(state);
  const unreadDirectCount = getUnreadDirectMessagesCount(state);
  const pendingRegCount = canModerate ? getPendingRegistrationRequests(state).length : 0;
  const activeTelecomNetworks = getActiveTelecomNetworks(state);
  const userDirectMessages = getDirectMessagesForThread(state);

  const currentHeading = subFlow
    ? subFlow === 'moderation'
      ? isOwner
        ? 'لوحة تحكم المالك'
        : 'لوحة الإشراف'
      : FLOW_TITLES[subFlow]
    : TAB_TITLES[tab];

  const selectTab = (next: MainTab) => {
    setTab(next);
    setSubFlow(null);
    setTransferInitialWallet('');
  };

  const openSubFlow = (flow: Exclude<SubFlow, null>) => {
    if (flow === 'topup' && !state.serviceAvailability.phoneBalanceEnabled) {
      showToast(
        `خدمة رصيد الهاتف ${SERVICE_OUT_OF_SERVICE_LABEL} حتى يتم تفعيلها من الإدارة.`,
        'error'
      );
      return;
    }
    if (flow === 'bills' && !state.serviceAvailability.billPaymentEnabled) {
      showToast(
        `خدمة دفع الفواتير ${SERVICE_OUT_OF_SERVICE_LABEL} حتى يتم تفعيلها من الإدارة.`,
        'error'
      );
      return;
    }
    if (flow === 'transfer') {
      setTransferInitialWallet('');
    }
    if (flow === 'qr-scanner') {
      setScannerReturnTo('tab');
    }
    setSubFlow(flow);
  };

  const handleOpenScannerFromTransfer = () => {
    setScannerReturnTo('transfer');
    setSubFlow('qr-scanner');
  };

  const handleScannedWallet = (walletNumber: string, recipientName: string) => {
    setTransferInitialWallet(walletNumber);
    setSubFlow('transfer');
    showToast(`تمت قراءة محفظة ${recipientName} (${walletNumber})`);
  };

  const viewKey = subFlow ? `flow-${subFlow}` : `tab-${tab}`;

  return (
    <MotionConfig reducedMotion="user">
    <div className="min-h-screen bg-[#F3F7F4] text-[#13241D] lg:flex">
      {/* Desktop Right-Hand Sidebar (RTL navigation rail) */}
      <aside
        aria-label="التنقل الرئيسي"
        className="hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-72 lg:shrink-0 lg:flex-col lg:justify-between lg:bg-[#003D28] lg:p-5 lg:text-white"
      >
        <div className="space-y-6">
          <div className="flex items-center gap-3 px-2 pt-1">
            <WalletLogo size={46} />
            <div className="min-w-0">
              <p className="font-display text-lg font-black leading-tight text-white whitespace-nowrap">
                Syria Cash
              </p>
              <p className="text-xs font-medium text-emerald-200/80 whitespace-nowrap">
                سوريا كاش
              </p>
            </div>
          </div>

          <nav className="space-y-1.5" aria-label="الأقسام">
            <SidebarNavItem
              active={!subFlow && tab === 'home'}
              icon={<Home className="h-5 w-5" aria-hidden="true" />}
              label="الرئيسية"
              onClick={() => selectTab('home')}
            />
            <SidebarNavItem
              active={!subFlow && tab === 'wallet'}
              icon={<Wallet className="h-5 w-5" aria-hidden="true" />}
              label="المحفظة"
              onClick={() => selectTab('wallet')}
            />
            <SidebarNavItem
              active={!subFlow && tab === 'services'}
              icon={<Grid2x2 className="h-5 w-5" aria-hidden="true" />}
              label="الخدمات"
              onClick={() => selectTab('services')}
            />
            <SidebarNavItem
              active={!subFlow && tab === 'notifications'}
              icon={<Bell className="h-5 w-5" aria-hidden="true" />}
              label="الإشعارات"
              count={unreadCount > 0 ? unreadCount : undefined}
              onClick={() => selectTab('notifications')}
            />
            {!isOwner && (
              <SidebarNavItem
                active={subFlow === 'admin-chat'}
                icon={<MessageCircle className="h-5 w-5" aria-hidden="true" />}
                label="محادثة الإدارة"
                count={unreadDirectCount > 0 ? unreadDirectCount : undefined}
                onClick={() => setSubFlow('admin-chat')}
              />
            )}
            <SidebarNavItem
              active={!subFlow && tab === 'more'}
              icon={<Menu className="h-5 w-5" aria-hidden="true" />}
              label="المزيد"
              onClick={() => selectTab('more')}
            />
            {canModerate && (
              <SidebarNavItem
                active={subFlow === 'moderation'}
                icon={<Shield className="h-5 w-5" aria-hidden="true" />}
                label={isOwner ? 'لوحة تحكم المالك' : 'لوحة الإشراف'}
                count={
                  pendingRegCount + unreadDirectCount > 0
                    ? pendingRegCount + unreadDirectCount
                    : undefined
                }
                onClick={() => setSubFlow('moderation')}
              />
            )}
          </nav>
        </div>

        <div className="space-y-3 border-t border-white/15 pt-4">
          <div className="px-2 text-xs text-emerald-100/80">
            <p className="flex items-center gap-1.5 truncate font-bold text-white">
              <span className="truncate">{user.displayName}</span>
              {user.verified && <VerifiedBadge size={16} />}
            </p>
            <p className="mt-0.5 truncate font-mono text-[11px]" dir="ltr">
              {user.walletNumber}
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="flex min-h-[42px] w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-bold text-emerald-100 transition-colors hover:bg-white/10 hover:text-white"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>تسجيل الخروج</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-h-screen flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-[#003D28]/15 bg-[#003D28] px-4 text-white lg:h-16 lg:border-[#E1EAE4] lg:bg-white lg:px-8 lg:text-[#003D28]">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="lg:hidden">
              <WalletLogo size={34} />
            </div>
            <h1 className="truncate font-display text-base font-extrabold tracking-tight lg:text-xl">
              <span className="lg:hidden">Syria Cash</span>
              <span className="hidden lg:inline">{currentHeading}</span>
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => openSubFlow('transfer')}
              className="hidden lg:inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#008B45] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#007339] whitespace-nowrap shrink-0"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              <span>الإرسال</span>
            </button>
            <button
              type="button"
              onClick={() => openSubFlow('wallet-qr')}
              className="hidden lg:inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#008B45]/30 bg-[#EAF7F0] px-4 py-2 text-xs font-bold text-[#003D28] transition-colors hover:bg-[#DCF2E7] whitespace-nowrap shrink-0"
            >
              <ArrowDownToLine className="h-3.5 w-3.5 text-[#008B45]" aria-hidden="true" />
              <span>الاستلام</span>
            </button>

            <button
              type="button"
              onClick={() => selectTab('notifications')}
              aria-label="الإشعارات"
              className="relative flex h-10 w-10 items-center justify-center rounded-xl text-white/90 hover:bg-white/10 lg:text-[#003D28] lg:hover:bg-[#F0F5F3]"
            >
              <Bell className="h-5 w-5" aria-hidden="true" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -left-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#E53935] px-1 font-mono text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </button>

            {canModerate && (
              <button
                type="button"
                onClick={() => setSubFlow('moderation')}
                aria-label={isOwner ? 'لوحة تحكم المالك' : 'لوحة الإشراف'}
                className="flex h-10 w-10 items-center justify-center rounded-xl text-[#9DF64A] hover:bg-white/10 lg:hidden"
              >
                <Shield className="h-5 w-5" aria-hidden="true" />
              </button>
            )}
          </div>
        </header>

        {/* Scrollable Content Viewport with Smooth Motion Transitions (Rule 28) */}
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-5 pb-24 sm:px-6 lg:px-8 lg:py-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={viewKey}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
            >
              {subFlow === 'transfer' ? (
                <TransferView
                  state={state}
                  balance={user.balance}
                  initialWalletNumber={transferInitialWallet}
                  onBack={() => {
                    setTransferInitialWallet('');
                    setSubFlow(null);
                  }}
                  onOpenScanner={handleOpenScannerFromTransfer}
                  onSubmitTransfer={handleTransfer}
                />
              ) : subFlow === 'wallet-qr' ? (
                <WalletQrView
                  user={user}
                  onBack={() => setSubFlow(null)}
                  onNotify={(msg) => showToast(msg)}
                />
              ) : subFlow === 'qr-scanner' ? (
                <WalletQrScannerView
                  state={state}
                  onBack={() =>
                    setSubFlow(scannerReturnTo === 'transfer' ? 'transfer' : null)
                  }
                  onScannedWallet={handleScannedWallet}
                />
              ) : subFlow === 'topup' && state.serviceAvailability.phoneBalanceEnabled ? (
                <TopUpView
                  balance={user.balance}
                  activeNetworks={activeTelecomNetworks}
                  onBack={() => setSubFlow(null)}
                  onTopUp={handleTopUpPhone}
                />
              ) : subFlow === 'bills' && state.serviceAvailability.billPaymentEnabled ? (
                <BillPaymentView
                  balance={user.balance}
                  onBack={() => setSubFlow(null)}
                  onPayBill={handleBillPayment}
                />
              ) : subFlow === 'moderation' && canModerate ? (
                <ModerationView
                  state={state}
                  onBack={() => setSubFlow(null)}
                  onAddAdmin={handleAddAdmin}
                  onRemoveAdmin={handleRemoveAdmin}
                  onBlockAccount={handleBlockAccount}
                  onUnblockAccount={handleUnblockAccount}
                  onPublishAnnouncement={handlePublishAnnouncement}
                  onMarkTicketReviewed={handleMarkTicketReviewed}
                  onAddCompanyApi={handleAddCompanyApi}
                  onToggleCompanyApi={handleToggleCompanyApi}
                  onRemoveCompanyApi={handleRemoveCompanyApi}
                  onSetServiceAvailability={handleSetServiceAvailability}
                  onApproveRegistration={handleApproveRegistration}
                  onRejectRegistration={handleRejectRegistration}
                  onApproveRecovery={handleApproveRecovery}
                  onRejectRecovery={handleRejectRecovery}
                  onSendDirectAdminMessage={handleSendDirectAdminMessage}
                  onMarkAdminThreadRead={handleMarkAdminThreadRead}
                />
              ) : subFlow === 'account-details' ? (
                <AccountDetailsView
                  user={user}
                  onBack={() => setSubFlow(null)}
                />
              ) : subFlow === 'security' ? (
                <SecurityView
                  user={user}
                  onBack={() => setSubFlow(null)}
                  onChangePassword={handleChangePassword}
                  onUpdateRecoveryCode={handleUpdateRecoveryCode}
                />
              ) : subFlow === 'admin-chat' && !isOwner ? (
                <AdminChatView
                  messages={userDirectMessages}
                  onBack={() => setSubFlow(null)}
                  onMarkRead={handleMarkUserChatRead}
                  onSendReply={handleSendDirectUserReply}
                />
              ) : subFlow === 'support' ? (
                <SupportView
                  onBack={() => setSubFlow(null)}
                  onSubmitSupport={handleSubmitSupport}
                />
              ) : subFlow === 'about' ? (
                <AboutView onBack={() => setSubFlow(null)} />
              ) : tab === 'home' ? (
                <HomeView
                  state={state}
                  onOpenFlow={openSubFlow}
                  onOpenWalletTab={() => selectTab('wallet')}
                  onNotify={(msg) => showToast(msg)}
                />
              ) : tab === 'wallet' ? (
                <WalletView
                  state={state}
                  onStartTransfer={() => openSubFlow('transfer')}
                  onOpenWalletQr={() => openSubFlow('wallet-qr')}
                  onNotify={(msg) => showToast(msg)}
                />
              ) : tab === 'services' ? (
                <ServicesView
                  serviceAvailability={state.serviceAvailability}
                  onOpenFlow={openSubFlow}
                  onOpenWalletTab={() => selectTab('wallet')}
                />
              ) : tab === 'notifications' ? (
                <NotificationsView
                  state={state}
                  onMarkAllRead={handleMarkNotificationsRead}
                />
              ) : (
                <AccountView
                  state={state}
                  onOpenFlow={openSubFlow}
                  onLogout={handleLogout}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Mobile Fixed 5-Tab Bottom Navigation Bar (64px) */}
      <nav
        aria-label="التنقل السفلي"
        className="fixed right-0 bottom-0 left-0 z-40 grid h-16 grid-cols-5 border-t border-[#E1EAE4] bg-white/95 backdrop-blur-md lg:hidden"
      >
        <MobileTabButton
          active={!subFlow && tab === 'home'}
          icon={<Home className="h-5 w-5" aria-hidden="true" />}
          label="الرئيسية"
          onClick={() => selectTab('home')}
        />
        <MobileTabButton
          active={!subFlow && tab === 'wallet'}
          icon={<Wallet className="h-5 w-5" aria-hidden="true" />}
          label="المحفظة"
          onClick={() => selectTab('wallet')}
        />
        <MobileTabButton
          active={!subFlow && tab === 'services'}
          icon={<Grid2x2 className="h-5 w-5" aria-hidden="true" />}
          label="الخدمات"
          onClick={() => selectTab('services')}
        />
        <MobileTabButton
          active={!subFlow && tab === 'notifications'}
          icon={<Bell className="h-5 w-5" aria-hidden="true" />}
          label="الإشعارات"
          badge={unreadCount > 0 ? unreadCount : undefined}
          onClick={() => selectTab('notifications')}
        />
        <MobileTabButton
          active={!subFlow && tab === 'more'}
          icon={<Menu className="h-5 w-5" aria-hidden="true" />}
          label="المزيد"
          badge={!isOwner && unreadDirectCount > 0 ? unreadDirectCount : undefined}
          onClick={() => selectTab('more')}
        />
      </nav>

      {toast && (
        <ToastBanner
          text={toast.text}
          tone={toast.tone}
          onClose={() => setToast(null)}
        />
      )}
    </div>
    </MotionConfig>
  );
}

interface SidebarNavItemProps {
  active: boolean;
  icon: React.ReactNode;
  label: string;
  count?: number;
  onClick: () => void;
}

const SidebarNavItem: React.FC<SidebarNavItemProps> = ({
  active,
  icon,
  label,
  count,
  onClick,
}) => (
  <button
    type="button"
    onClick={onClick}
    className={`flex min-h-[46px] w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#19D879] ${
      active
        ? 'bg-[#008B45] text-white shadow-xs'
        : 'text-emerald-100/85 hover:bg-white/10 hover:text-white'
    }`}
  >
    <span className="flex items-center gap-3 whitespace-nowrap">
      {icon}
      <span>{label}</span>
    </span>
    {count !== undefined && (
      <span className="font-mono text-xs font-bold text-[#9DF64A]">{count}</span>
    )}
  </button>
);

interface MobileTabButtonProps {
  active: boolean;
  icon: React.ReactNode;
  label: string;
  badge?: number;
  onClick: () => void;
}

const MobileTabButton: React.FC<MobileTabButtonProps> = ({
  active,
  icon,
  label,
  badge,
  onClick,
}) => (
  <button
    type="button"
    onClick={onClick}
    aria-current={active ? 'page' : undefined}
    className={`relative flex min-h-[44px] flex-col items-center justify-center gap-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#008B45] ${
      active ? 'text-[#008B45]' : 'text-[#546B62]'
    }`}
  >
    <span className="relative">
      {icon}
      {badge !== undefined && (
        <span className="absolute -top-1.5 -left-2 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#E53935] px-1 font-mono text-[9px] font-bold text-white">
          {badge}
        </span>
      )}
    </span>
    <span className="text-[10px] font-bold whitespace-nowrap">{label}</span>
  </button>
);

interface ToastBannerProps {
  text: string;
  tone: 'info' | 'error';
  onClose: () => void;
}

const ToastBanner: React.FC<ToastBannerProps> = ({ text, tone, onClose }) => (
  <div
    role="status"
    aria-live="polite"
    className={`fixed bottom-20 left-4 right-4 z-50 mx-auto flex max-w-md items-center justify-between gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-white shadow-lg lg:top-20 lg:bottom-auto lg:left-8 lg:right-auto ${
      tone === 'error' ? 'bg-[#C62828]' : 'bg-[#003D28]'
    }`}
  >
    <span>{text}</span>
    <button
      type="button"
      onClick={onClose}
      aria-label="إغلاق الإشعار"
      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white/80 hover:bg-white/15 hover:text-white"
    >
      <X className="h-4 w-4" aria-hidden="true" />
    </button>
  </div>
);
