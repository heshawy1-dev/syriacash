import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Camera,
  CheckCircle2,
  Clock,
  CreditCard,
  Eye,
  EyeOff,
  FileText,
  Headphones,
  IdCard,
  ImageUp,
  KeyRound,
  Lock,
  Mail,
  MapPin,
  ShieldCheck,
  Trash2,
  User,
  Users,
  X,
} from 'lucide-react';
import { readAndCompressImage } from '../lib/imageUtils';
import {
  OnboardingPayload,
  VerificationDocumentType,
  WalletStoreState,
  formatDateTime,
  normalizeLocalizedDigits,
  validateOnboardingStep1,
  validateOnboardingStep2,
  validateRegistrationFields,
} from '../lib/walletState';
import { WalletLogo } from './WalletLogo';

interface LoginViewProps {
  state: WalletStoreState;
  onSyncState: (nextState: WalletStoreState) => void;
  onLogin: (params: { email: string; password: string }) => string | null;
  onCheckCloudEmailAvailable?: (email: string) => Promise<boolean>;
  onSubmitRegistrationRequest: (params: {
    email: string;
    password: string;
    onboarding: OnboardingPayload;
  }) => { ok: boolean; message: string };
  onSubmitRecoveryRequest: (params: {
    email: string;
    securityCode: string;
    requestedNewPassword: string;
  }) => { ok: boolean; message: string };
  onSubmitGuestSupport: (params: {
    senderName: string;
    senderEmail: string;
    subject: string;
    message: string;
    attachmentDataUrl?: string;
    attachmentName?: string;
  }) => { ok: boolean; message: string };
  cloudConnectedEmail?: string | null;
  onConnectFirebase?: () => void;
}

type RegisterStep = 'credentials' | 'onboarding-1' | 'onboarding-2' | 'pending-review';

export const LoginView: React.FC<LoginViewProps> = ({
  state,
  onSyncState,
  onLogin,
  onCheckCloudEmailAvailable,
  onSubmitRegistrationRequest,
  onSubmitRecoveryRequest,
  onSubmitGuestSupport,
  cloudConnectedEmail,
  onConnectFirebase,
}) => {
  const [registerMode, setRegisterMode] = useState(false);
  const [step, setStep] = useState<RegisterStep>('credentials');

  // Login & Registration Credentials (Email + Password ONLY; plus 6-digit recovery code on registration)
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [recoverySecurityCode, setRecoverySecurityCode] = useState('');
  const [hidePassword, setHidePassword] = useState(true);

  // Registration Step 1: Personal identity fields
  const [firstName, setFirstName] = useState('');
  const [fatherName, setFatherName] = useState('');
  const [surname, setSurname] = useState('');
  const [motherName, setMotherName] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [gender, setGender] = useState<'ذكر' | 'أنثى'>('ذكر');

  // Registration Step 2: City, National Number & Official Documents (ID Card &/or Civil Registry Extract)
  const [city, setCity] = useState('');
  const [nationalNumber, setNationalNumber] = useState('');
  const [documentType, setDocumentType] = useState<VerificationDocumentType>('id_card');
  const [idFrontImage, setIdFrontImage] = useState('');
  const [idBackImage, setIdBackImage] = useState('');
  const [civilExtractFrontImage, setCivilExtractFrontImage] = useState('');
  const [civilExtractBackImage, setCivilExtractBackImage] = useState('');
  const [accountCreatedAt, setAccountCreatedAt] = useState(() => new Date().toISOString());

  const [error, setError] = useState<string | null>(null);
  const [checkingEmail, setCheckingEmail] = useState(false);
  const [pendingNoticeMessage, setPendingNoticeMessage] = useState<string>('');
  const [submittedEmail, setSubmittedEmail] = useState<string>('');

  // Forgot Password / Account Recovery Modal (Admin-Only Recovery — No Auto Check)
  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [resetNewPass, setResetNewPass] = useState('');
  const [resetFeedback, setResetFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  // Pre-Login Customer Support Modal (Accessible BEFORE Login & BEFORE Account Creation)
  const [supportOpen, setSupportOpen] = useState(false);
  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [guestSubject, setGuestSubject] = useState('');
  const [guestMessage, setGuestMessage] = useState('');
  const [guestAttachment, setGuestAttachment] = useState<{
    dataUrl: string;
    name: string;
  } | null>(null);
  const [guestSupportFeedback, setGuestSupportFeedback] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);
  const guestFileRef = useRef<HTMLInputElement | null>(null);

  const switchAuthMode = (isRegister: boolean) => {
    setRegisterMode(isRegister);
    setStep('credentials');
    setError(null);
    if (isRegister) {
      setAccountCreatedAt(new Date().toISOString());
    }
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const err = onLogin({ email, password });
    if (err) setError(err);
  };

  const handleRegisterStep0Submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const check = validateRegistrationFields(state, {
      email,
      password,
      confirmPassword,
      recoverySecurityCode,
    });
    if (!check.ok) {
      onSyncState(check.state);
      setError(check.message ?? 'تحقق من بيانات إنشاء الحساب');
      return;
    }
    if (onCheckCloudEmailAvailable) {
      setCheckingEmail(true);
      try {
        const available = await onCheckCloudEmailAvailable(email);
        if (!available) {
          setError(
            'هذا البريد الإلكتروني مسجل مسبقاً في السحابة ولا يمكن إنشاء حساب جديد عليه. يرجى تسجيل الدخول بحسابك السابق.'
          );
          return;
        }
      } finally {
        setCheckingEmail(false);
      }
    }
    setAccountCreatedAt(new Date().toISOString());
    setStep('onboarding-1');
  };

  const handleStep1Next = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = validateOnboardingStep1(state, {
      email,
      firstName,
      fatherName,
      surname,
      motherName,
      birthDate,
      gender,
    });
    if (!res.ok) {
      onSyncState(res.state);
      setError(res.message ?? 'تحقق من بياناتك الشخصية');
      return;
    }
    setStep('onboarding-2');
  };

  const handleDocumentImagePick = async (
    file: File | undefined,
    setter: (val: string) => void
  ) => {
    if (!file) return;
    setError(null);
    try {
      const compressed = await readAndCompressImage(file, 1080, 0.84);
      setter(compressed);
    } catch {
      setError('تعذر قراءة الصورة المختارة. يرجى اختيار صورة صالحة بصيغة JPG أو PNG.');
    }
  };

  const handleStep2FinalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (onCheckCloudEmailAvailable) {
      setCheckingEmail(true);
      try {
        const available = await onCheckCloudEmailAvailable(email);
        if (!available) {
          setError(
            'هذا البريد الإلكتروني مسجل مسبقاً في السحابة ولا يمكن إنشاء حساب جديد عليه.'
          );
          return;
        }
      } finally {
        setCheckingEmail(false);
      }
    }

    const step2 = validateOnboardingStep2(state, {
      email,
      city,
      nationalNumber,
      documentType,
      idFrontImage,
      idBackImage,
      civilExtractFrontImage,
      civilExtractBackImage,
    });
    if (!step2.ok) {
      onSyncState(step2.state);
      setError(step2.message ?? 'تحقق من بيانات الوثيقة');
      return;
    }

    const onboardingPayload: OnboardingPayload = {
      firstName: firstName.trim(),
      fatherName: fatherName.trim(),
      surname: surname.trim(),
      motherName: motherName.trim(),
      birthDate: birthDate.trim(),
      gender,
      city: city.trim(),
      nationalNumber: normalizeLocalizedDigits(nationalNumber).replace(/\D/g, ''),
      documentType,
      idFrontImage: idFrontImage || undefined,
      idBackImage: idBackImage || undefined,
      civilExtractFrontImage: civilExtractFrontImage || undefined,
      civilExtractBackImage: civilExtractBackImage || undefined,
      recoverySecurityCode: normalizeLocalizedDigits(recoverySecurityCode).trim(),
      createdAt: accountCreatedAt,
    };

    const res = onSubmitRegistrationRequest({
      email,
      password,
      onboarding: onboardingPayload,
    });
    if (!res.ok) {
      setError(res.message);
      return;
    }

    setSubmittedEmail(email.trim());
    setPendingNoticeMessage(res.message);
    setPassword('');
    setConfirmPassword('');
    setRecoverySecurityCode('');
    setStep('pending-review');
  };

  const handleResetSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setResetFeedback(null);
    const res = onSubmitRecoveryRequest({
      email: resetEmail,
      securityCode: resetCode,
      requestedNewPassword: resetNewPass,
    });
    setResetFeedback({ ok: res.ok, text: res.message });
    if (res.ok) {
      setResetNewPass('');
      setResetCode('');
    }
  };

  const handleGuestAttachmentPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await readAndCompressImage(file, 1080, 0.8);
      setGuestAttachment({ dataUrl, name: file.name });
    } catch {
      setGuestSupportFeedback({
        ok: false,
        text: 'تعذر إرفاق الصورة المختارة. يرجى اختيار صورة صالحة.',
      });
    }
  };

  const handleGuestSupportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = onSubmitGuestSupport({
      senderName: guestName,
      senderEmail: guestEmail,
      subject: guestSubject,
      message: guestMessage,
      attachmentDataUrl: guestAttachment?.dataUrl,
      attachmentName: guestAttachment?.name,
    });
    setGuestSupportFeedback({ ok: res.ok, text: res.message });
    if (res.ok) {
      setGuestSubject('');
      setGuestMessage('');
      setGuestAttachment(null);
    }
  };

  const hasIdComplete = Boolean(idFrontImage && idBackImage);
  const hasCivilComplete = Boolean(civilExtractFrontImage && civilExtractBackImage);
  const hasAnyCompleteDocument = hasIdComplete || hasCivilComplete;

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#003D28] via-[#005B35] to-[#008B45] lg:grid lg:grid-cols-12">
      {/* Brand Showcase Panel */}
      <section className="flex flex-col justify-between px-6 pt-10 pb-8 text-white sm:px-10 lg:col-span-5 lg:px-12 lg:py-14">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <WalletLogo size={56} />
            <div>
              <p className="font-display text-2xl font-black tracking-tight text-white">
                Syria Cash
              </p>
              <p className="text-sm font-semibold text-[#9DF64A]">سوريا كاش</p>
            </div>
          </div>

          <button
            type="button"
            data-testid="prelogin-support-btn"
            onClick={() => {
              setGuestSupportFeedback(null);
              setSupportOpen(true);
            }}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-3.5 py-2 text-xs font-extrabold text-white backdrop-blur-xs transition-colors hover:bg-white/20 whitespace-nowrap shrink-0"
          >
            <Headphones className="h-4 w-4 text-[#9DF64A]" aria-hidden="true" />
            <span>الدعم الفني</span>
          </button>
        </div>

        <div className="mt-8 space-y-4 lg:mt-0">
          <h1 className="font-display text-3xl font-black leading-snug text-white sm:text-4xl">
            محفظتك الرقمية الموثوقة في سوريا
          </h1>
          <p className="max-w-md text-sm leading-relaxed text-emerald-100/90 sm:text-base">
            دخول آمن عبر البريد الإلكتروني وكلمة السر فقط، مع مراجعة يدوية دقيقة لطلبات إنشاء
            الحسابات الجديدة من قبل الإدارة قبل التفعيل، واستعادة آمنة عبر رمز الأمان.
          </p>

          <div className="grid grid-cols-1 gap-2.5 pt-2 text-xs text-emerald-50/90 sm:grid-cols-3 lg:grid-cols-1">
            <div className="flex items-center gap-2.5 rounded-2xl border border-white/15 bg-white/10 px-3.5 py-3">
              <Mail className="h-4 w-4 shrink-0 text-[#9DF64A]" aria-hidden="true" />
              <span>تسجيل دخول حصري بالبريد الإلكتروني وكلمة السر</span>
            </div>
            <div className="flex items-center gap-2.5 rounded-2xl border border-white/15 bg-white/10 px-3.5 py-3">
              <IdCard className="h-4 w-4 shrink-0 text-[#9DF64A]" aria-hidden="true" />
              <span>مراجعة يدوية وموافقة رسمية من الإدارة قبل تفعيل أي حساب جديد</span>
            </div>
            <div className="flex items-center gap-2.5 rounded-2xl border border-white/15 bg-white/10 px-3.5 py-3">
              <KeyRound className="h-4 w-4 shrink-0 text-[#9DF64A]" aria-hidden="true" />
              <span>رمز أمان خاص لاستعادة الحساب ودعم فني متاح قبل الدخول</span>
            </div>
          </div>
        </div>

        {/* Prominent Pre-Login Support Card */}
        <div className="mt-6 rounded-2xl border border-white/20 bg-white/10 p-4 backdrop-blur-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15 text-[#9DF64A]">
                <Headphones className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-sm font-extrabold text-white">تحتاج مساعدة قبل الدخول؟</p>
                <p className="text-xs text-emerald-100/85">
                  تواصل مع فريق الدعم الفني مباشرة قبل تسجيل الدخول أو إنشاء حساب.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setGuestSupportFeedback(null);
                setSupportOpen(true);
              }}
              className="min-h-[40px] rounded-xl bg-white px-4 py-2 text-xs font-extrabold text-[#003D28] transition-colors hover:bg-emerald-50 whitespace-nowrap shrink-0"
            >
              تواصل مع الدعم الفني
            </button>
          </div>
        </div>
      </section>

      {/* Main Auth / Registration Card */}
      <main className="flex items-center justify-center rounded-t-[2rem] bg-[#F3F7F4] px-5 py-8 sm:px-10 lg:col-span-7 lg:rounded-none lg:px-12 lg:py-12">
        <div className="w-full max-w-xl rounded-3xl border border-[#DDE7E1] bg-white p-6 shadow-sm sm:p-8">
          {/* Mode Switcher */}
          <div
            role="tablist"
            aria-label="وضع الدخول"
            className="grid grid-cols-2 rounded-2xl bg-[#EEF5F1] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={!registerMode}
              onClick={() => switchAuthMode(false)}
              className={`min-h-[44px] rounded-xl px-4 py-2 text-sm font-extrabold transition-all ${
                !registerMode
                  ? 'bg-[#003D28] text-white shadow-xs'
                  : 'text-[#334A42] hover:text-[#003D28]'
              }`}
            >
              تسجيل الدخول
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={registerMode}
              onClick={() => switchAuthMode(true)}
              className={`min-h-[44px] rounded-xl px-4 py-2 text-sm font-extrabold transition-all ${
                registerMode
                  ? 'bg-[#003D28] text-white shadow-xs'
                  : 'text-[#334A42] hover:text-[#003D28]'
              }`}
            >
              إنشاء حساب جديد
            </button>
          </div>

          {/* Step Indicator for Account Creation */}
          {registerMode && step !== 'pending-review' && (
            <div className="mt-5 flex items-center justify-between gap-2 rounded-2xl border border-[#E1EAE4] bg-[#FAFDFC] px-4 py-3">
              {[
                { key: 'credentials', label: '1. البريد ورمز الأمان' },
                { key: 'onboarding-1', label: '2. البيانات الشخصية' },
                { key: 'onboarding-2', label: '3. الوثائق ومراجعة الإدارة' },
              ].map((item, index) => {
                const currentIdx =
                  step === 'credentials' ? 0 : step === 'onboarding-1' ? 1 : 2;
                const active = index === currentIdx;
                const done = index < currentIdx;
                return (
                  <div key={item.key} className="flex items-center gap-1.5 text-xs">
                    <span
                      className={`font-bold ${
                        active
                          ? 'text-[#008B45]'
                          : done
                          ? 'text-[#003D28]'
                          : 'text-[#7A8F86]'
                      }`}
                    >
                      {item.label}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          {/* Error Alert */}
          {error && (
            <div
              role="alert"
              data-testid="auth-error"
              className="mt-5 rounded-2xl border border-[#E53935]/35 bg-[#FEF2F2] px-4 py-3.5 text-sm font-semibold text-[#B91C1C]"
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#E53935]" aria-hidden="true" />
                <p>{error}</p>
              </div>
            </div>
          )}

          {/* =====================================================
              A. LOGIN FORM (EMAIL + PASSWORD ONLY)
              ===================================================== */}
          {!registerMode && (
            <form onSubmit={handleLoginSubmit} className="mt-6 space-y-4" noValidate>
              <div>
                <h2 className="font-display text-xl font-black text-[#003D28]">
                  تسجيل الدخول عبر البريد الإلكتروني
                </h2>
                <p className="mt-1 text-xs text-[#546B62]">
                  أدخل بريدك الإلكتروني وكلمة السر فقط للدخول إلى محفظتك.
                </p>
              </div>

              <div>
                <label
                  htmlFor="login-email"
                  className="mb-1.5 block text-sm font-semibold text-[#13241D]"
                >
                  البريد الإلكتروني
                </label>
                <div className="relative">
                  <Mail
                    className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B8278]"
                    aria-hidden="true"
                  />
                  <input
                    id="login-email"
                    type="email"
                    dir="ltr"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full rounded-xl border border-[#D4E2DC] bg-[#FAFDFC] py-3 pr-10 pl-4 text-right text-sm text-[#13241D] focus:border-[#008B45] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#008B45]/20"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="mb-1.5 block text-sm font-semibold text-[#13241D]"
                >
                  كلمة السر
                </label>
                <div className="relative">
                  <Lock
                    className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B8278]"
                    aria-hidden="true"
                  />
                  <input
                    id="login-password"
                    type={hidePassword ? 'password' : 'text'}
                    dir="ltr"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-[#D4E2DC] bg-[#FAFDFC] py-3 pr-10 pl-11 text-right text-sm text-[#13241D] focus:border-[#008B45] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#008B45]/20"
                  />
                  <button
                    type="button"
                    onClick={() => setHidePassword((v) => !v)}
                    aria-label={hidePassword ? 'إظهار كلمة السر' : 'إخفاء كلمة السر'}
                    className="absolute left-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[#546B62] hover:bg-[#EEF5F1]"
                  >
                    {hidePassword ? (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  data-testid="open-recovery-btn"
                  onClick={() => {
                    setResetEmail(email);
                    setResetCode('');
                    setResetNewPass('');
                    setResetFeedback(null);
                    setForgotOpen(true);
                  }}
                  className="text-xs font-bold text-[#008B45] hover:underline"
                >
                  نسيت كلمة السر؟ طلب استعادة الحساب عبر الإدارة
                </button>
              </div>

              <button
                type="submit"
                data-testid="auth-submit-btn"
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#008B45] px-5 py-3 text-sm font-extrabold text-white shadow-sm transition-colors hover:bg-[#007339]"
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <span>تسجيل الدخول</span>
              </button>

              {!cloudConnectedEmail && onConnectFirebase && (
                <button
                  type="button"
                  onClick={onConnectFirebase}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#CDE3D6] bg-[#F5FBF7] px-4 py-2.5 text-xs font-extrabold text-[#003D28] transition-colors hover:bg-[#EAF7F0]"
                >
                  <span>استعادة الحساب والأرصدة المحفوظة سحابياً</span>
                </button>
              )}
            </form>
          )}

          {/* =====================================================
              B. REGISTER STEP 0: EMAIL + PASSWORD + RECOVERY CODE
              ===================================================== */}
          {registerMode && step === 'credentials' && (
            <form onSubmit={handleRegisterStep0Submit} className="mt-6 space-y-4" noValidate>
              <div>
                <h2 className="font-display text-xl font-black text-[#003D28]">
                  إنشاء حساب جديد
                </h2>
                <p className="mt-1 text-xs text-[#546B62]">
                  أدخل بريدك الإلكتروني وكلمة السر واختر رمز أمان خاصاً لاستعادة حسابك عند نسيان كلمة
                  السر.
                </p>
              </div>

              <div>
                <label
                  htmlFor="reg-email"
                  className="mb-1.5 block text-sm font-semibold text-[#13241D]"
                >
                  البريد الإلكتروني
                </label>
                <div className="relative">
                  <Mail
                    className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B8278]"
                    aria-hidden="true"
                  />
                  <input
                    id="reg-email"
                    type="email"
                    dir="ltr"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full rounded-xl border border-[#D4E2DC] bg-[#FAFDFC] py-3 pr-10 pl-4 text-right text-sm text-[#13241D] focus:border-[#008B45] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#008B45]/20"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="reg-password"
                    className="mb-1.5 block text-sm font-semibold text-[#13241D]"
                  >
                    كلمة السر (8 أحرف فأكثر)
                  </label>
                  <input
                    id="reg-password"
                    type={hidePassword ? 'password' : 'text'}
                    dir="ltr"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-[#D4E2DC] bg-[#FAFDFC] px-4 py-3 text-right text-sm text-[#13241D] focus:border-[#008B45] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#008B45]/20"
                  />
                </div>

                <div>
                  <label
                    htmlFor="reg-confirm-password"
                    className="mb-1.5 block text-sm font-semibold text-[#13241D]"
                  >
                    تأكيد كلمة السر
                  </label>
                  <input
                    id="reg-confirm-password"
                    type={hidePassword ? 'password' : 'text'}
                    dir="ltr"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-[#D4E2DC] bg-[#FAFDFC] px-4 py-3 text-right text-sm text-[#13241D] focus:border-[#008B45] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#008B45]/20"
                  />
                </div>
              </div>

              <div className="rounded-2xl border border-[#CDE8D6] bg-[#F2FBF6] p-4">
                <label
                  htmlFor="reg-recovery-code"
                  className="mb-1.5 flex items-center gap-2 text-sm font-extrabold text-[#003D28]"
                >
                  <KeyRound className="h-4 w-4 text-[#008B45]" aria-hidden="true" />
                  <span>رمز الأمان لاستعادة الحساب (6 أرقام)</span>
                </label>
                <p className="mb-2.5 text-xs text-[#425B52]">
                  يُعامل هذا الرمز تماماً مثل كلمة السر ويُحفظ مشفراً لدى فريق الإدارة؛ ولا تتم
                  استعادة الحساب إلا بعد إدخاله يدوياً ومطابقته من قبل الإدارة.
                </p>
                <input
                  id="reg-recovery-code"
                  type="password"
                  inputMode="numeric"
                  autoComplete="new-password"
                  dir="ltr"
                  maxLength={6}
                  value={recoverySecurityCode}
                  onChange={(e) =>
                    setRecoverySecurityCode(
                      normalizeLocalizedDigits(e.target.value).replace(/\D/g, '').slice(0, 6)
                    )
                  }
                  placeholder="••••••"
                  className="w-full rounded-xl border border-[#B7DFC7] bg-white px-4 py-3 text-center font-mono text-lg font-extrabold tracking-[0.35em] text-[#003D28] focus:border-[#008B45] focus:outline-none focus:ring-2 focus:ring-[#008B45]/20"
                />
              </div>

              <button
                type="submit"
                disabled={checkingEmail}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#008B45] px-5 py-3 text-sm font-extrabold text-white shadow-sm transition-colors hover:bg-[#007339] disabled:opacity-60"
              >
                <span>{checkingEmail ? 'جارٍ التحقق من البريد...' : 'متابعة إلى البيانات الشخصية'}</span>
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>
          )}

          {/* =====================================================
              C. REGISTER STEP 1: PERSONAL IDENTITY DATA
              ===================================================== */}
          {registerMode && step === 'onboarding-1' && (
            <form
              data-testid="onboarding-panel-1"
              onSubmit={handleStep1Next}
              className="mt-6 space-y-4"
              noValidate
            >
              <div>
                <h2 className="font-display text-xl font-black text-[#003D28]">
                  البيانات الشخصية المطابقة للوثيقة
                </h2>
                <p className="mt-1 text-xs text-[#546B62]">
                  أدخل اسمك الحقيقي وجنسك ومواليدك تماماً كما في الهوية الشخصية أو إخراج القيد.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="reg-first-name"
                    className="mb-1.5 block text-sm font-semibold text-[#13241D]"
                  >
                    الاسم مفرداً
                  </label>
                  <div className="relative">
                    <User
                      className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B8278]"
                      aria-hidden="true"
                    />
                    <input
                      id="reg-first-name"
                      type="text"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder="مثال: أحمد"
                      className="w-full rounded-xl border border-[#D4E2DC] bg-[#FAFDFC] py-3 pr-10 pl-3 text-sm text-[#13241D] focus:border-[#008B45] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="reg-father-name"
                    className="mb-1.5 block text-sm font-semibold text-[#13241D]"
                  >
                    اسم الأب مفرداً
                  </label>
                  <input
                    id="reg-father-name"
                    type="text"
                    value={fatherName}
                    onChange={(e) => setFatherName(e.target.value)}
                    placeholder="مثال: محمود"
                    className="w-full rounded-xl border border-[#D4E2DC] bg-[#FAFDFC] px-4 py-3 text-sm text-[#13241D] focus:border-[#008B45] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="reg-surname"
                    className="mb-1.5 block text-sm font-semibold text-[#13241D]"
                  >
                    الكنية مفرداً
                  </label>
                  <input
                    id="reg-surname"
                    type="text"
                    value={surname}
                    onChange={(e) => setSurname(e.target.value)}
                    placeholder="مثال: الخالد"
                    className="w-full rounded-xl border border-[#D4E2DC] bg-[#FAFDFC] px-4 py-3 text-sm text-[#13241D] focus:border-[#008B45] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="reg-mother-name"
                    className="mb-1.5 block text-sm font-semibold text-[#13241D]"
                  >
                    اسم الأم مفرداً
                  </label>
                  <input
                    id="reg-mother-name"
                    type="text"
                    value={motherName}
                    onChange={(e) => setMotherName(e.target.value)}
                    placeholder="مثال: سلمى"
                    className="w-full rounded-xl border border-[#D4E2DC] bg-[#FAFDFC] px-4 py-3 text-sm text-[#13241D] focus:border-[#008B45] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="reg-gender"
                    className="mb-1.5 block text-sm font-semibold text-[#13241D]"
                  >
                    الجنس
                  </label>
                  <div className="relative">
                    <Users
                      className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B8278]"
                      aria-hidden="true"
                    />
                    <select
                      id="reg-gender"
                      value={gender}
                      onChange={(e) => setGender(e.target.value as 'ذكر' | 'أنثى')}
                      className="w-full rounded-xl border border-[#D4E2DC] bg-[#FAFDFC] py-3 pr-10 pl-3 text-sm text-[#13241D] focus:border-[#008B45] focus:bg-white focus:outline-none"
                    >
                      <option value="ذكر">ذكر</option>
                      <option value="أنثى">أنثى</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="reg-birth-date"
                    className="mb-1.5 block text-sm font-semibold text-[#13241D]"
                  >
                    تاريخ المواليد
                  </label>
                  <div className="relative">
                    <Calendar
                      className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B8278]"
                      aria-hidden="true"
                    />
                    <input
                      id="reg-birth-date"
                      type="date"
                      dir="ltr"
                      value={birthDate}
                      onChange={(e) => setBirthDate(e.target.value)}
                      className="w-full rounded-xl border border-[#D4E2DC] bg-[#FAFDFC] py-3 pr-10 pl-3 text-right text-sm text-[#13241D] focus:border-[#008B45] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setStep('credentials');
                  }}
                  className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-[#D4E2DC] bg-white px-4 py-3 text-sm font-bold text-[#334A42] hover:bg-[#F7FAF8]"
                >
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  <span>السابق</span>
                </button>
                <button
                  type="submit"
                  className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#008B45] px-5 py-3 text-sm font-extrabold text-white shadow-sm transition-colors hover:bg-[#007339]"
                >
                  <span>متابعة إلى إرفاق الوثيقة</span>
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </form>
          )}

          {/* =====================================================
              D. REGISTER STEP 2: DOCUMENT ATTACHMENT & ADMIN REVIEW SUBMISSION
              ===================================================== */}
          {registerMode && step === 'onboarding-2' && (
            <form
              data-testid="onboarding-panel-2"
              onSubmit={handleStep2FinalSubmit}
              className="mt-6 space-y-4"
              noValidate
            >
              <div>
                <h2 className="font-display text-xl font-black text-[#003D28]">
                  إرفاق الهوية الشخصية وإخراج القيد لمراجعة الإدارة
                </h2>
                <p className="mt-1 text-xs text-[#546B62]">
                  أرفق صورتي الجهة الأمامية والخلفية للهوية الشخصية أو إخراج القيد (أو كليهما).
                  تتم مراجعة طلبك والوثائق يدوياً من قبل الإدارة قبل تفعيل الحساب.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="reg-city"
                    className="mb-1.5 block text-sm font-semibold text-[#13241D]"
                  >
                    المدينة
                  </label>
                  <div className="relative">
                    <MapPin
                      className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B8278]"
                      aria-hidden="true"
                    />
                    <input
                      id="reg-city"
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="مثال: دمشق"
                      className="w-full rounded-xl border border-[#D4E2DC] bg-[#FAFDFC] py-3 pr-10 pl-3 text-sm text-[#13241D] focus:border-[#008B45] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="reg-national-number"
                    className="mb-1.5 block text-sm font-semibold text-[#13241D]"
                  >
                    الرقم الوطني
                  </label>
                  <div className="relative">
                    <CreditCard
                      className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B8278]"
                      aria-hidden="true"
                    />
                    <input
                      id="reg-national-number"
                      type="text"
                      inputMode="numeric"
                      dir="ltr"
                      value={nationalNumber}
                      onChange={(e) =>
                        setNationalNumber(normalizeLocalizedDigits(e.target.value).replace(/\D/g, ''))
                      }
                      placeholder="01020304051"
                      className="w-full rounded-xl border border-[#D4E2DC] bg-[#FAFDFC] py-3 pr-10 pl-3 text-right font-mono text-sm text-[#13241D] focus:border-[#008B45] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Document Type Selector: ID Card &/or Civil Registry Extract */}
              <div>
                <p className="mb-2 text-sm font-bold text-[#003D28]">
                  وثائق إثبات الهوية لمراجعة الإدارة (يمكن إرفاق الهوية أو إخراج القيد أو كليهما)
                </p>
                <div className="grid grid-cols-2 gap-2.5" role="radiogroup" aria-label="نوع الوثيقة">
                  <button
                    type="button"
                    role="radio"
                    aria-checked={documentType === 'id_card'}
                    data-testid="doc-type-id"
                    onClick={() => {
                      setDocumentType('id_card');
                      setError(null);
                    }}
                    className={`flex min-h-[52px] items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-extrabold transition-all sm:text-sm ${
                      documentType === 'id_card'
                        ? 'border-[#008B45] bg-[#EAF7F0] text-[#003D28]'
                        : 'border-[#D4E2DC] bg-white text-[#546B62] hover:bg-[#F7FAF8]'
                    }`}
                  >
                    <IdCard className="h-4 w-4 text-[#008B45]" aria-hidden="true" />
                    <span>البطاقة الشخصية (الهوية)</span>
                    {hasIdComplete && (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#008B45]" aria-label="مرفقة" />
                    )}
                  </button>

                  <button
                    type="button"
                    role="radio"
                    aria-checked={documentType === 'civil_extract'}
                    data-testid="doc-type-civil"
                    onClick={() => {
                      setDocumentType('civil_extract');
                      setError(null);
                    }}
                    className={`flex min-h-[52px] items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-extrabold transition-all sm:text-sm ${
                      documentType === 'civil_extract'
                        ? 'border-[#008B45] bg-[#EAF7F0] text-[#003D28]'
                        : 'border-[#D4E2DC] bg-white text-[#546B62] hover:bg-[#F7FAF8]'
                    }`}
                  >
                    <FileText className="h-4 w-4 text-[#008B45]" aria-hidden="true" />
                    <span>إخراج القيد</span>
                    {hasCivilComplete && (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#008B45]" aria-label="مرفق" />
                    )}
                  </button>
                </div>
              </div>

              {/* Front & Back Uploads for Selected Document */}
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                {documentType === 'id_card' ? (
                  <>
                    <DocumentUploadSlot
                      inputId="reg-id-front-input"
                      title="صورة الهوية — الجهة الأمامية"
                      subtitle="للمراجعة اليدوية من الإدارة"
                      image={idFrontImage}
                      onPick={(file) => handleDocumentImagePick(file, setIdFrontImage)}
                      onClear={() => setIdFrontImage('')}
                    />
                    <DocumentUploadSlot
                      inputId="reg-id-back-input"
                      title="صورة الهوية — الجهة الخلفية"
                      subtitle="للمراجعة اليدوية من الإدارة"
                      image={idBackImage}
                      onPick={(file) => handleDocumentImagePick(file, setIdBackImage)}
                      onClear={() => setIdBackImage('')}
                    />
                  </>
                ) : (
                  <>
                    <DocumentUploadSlot
                      inputId="reg-civil-front-input"
                      title="إخراج القيد — الجهة الأمامية"
                      subtitle="للمراجعة اليدوية من الإدارة"
                      image={civilExtractFrontImage}
                      onPick={(file) =>
                        handleDocumentImagePick(file, setCivilExtractFrontImage)
                      }
                      onClear={() => setCivilExtractFrontImage('')}
                    />
                    <DocumentUploadSlot
                      inputId="reg-civil-back-input"
                      title="إخراج القيد — الجهة الخلفية"
                      subtitle="للمراجعة اليدوية من الإدارة"
                      image={civilExtractBackImage}
                      onPick={(file) =>
                        handleDocumentImagePick(file, setCivilExtractBackImage)
                      }
                      onClear={() => setCivilExtractBackImage('')}
                    />
                  </>
                )}
              </div>

              <div className="rounded-2xl border border-[#CDE8D6] bg-[#F2FBF6] px-4 py-3 text-xs leading-relaxed text-[#003D28]">
                <p className="font-bold">
                  الموافقة الإدارية الإلزامية: يتم إرسال بياناتك وصور الوثائق مباشرةً إلى لوحة
                  المالك لمراجعتها يدوياً ثم قبول الطلب أو رفضه. لن يتم تفعيل حسابك إلا بعد
                  موافقة المالك.
                </p>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[11px] text-[#425B52]">
                    تاريخ تقديم الطلب: {formatDateTime(accountCreatedAt)}
                  </p>
                  {cloudConnectedEmail ? (
                    <span className="rounded-lg bg-[#ECFDF3] px-2 py-0.5 text-[11px] font-bold text-[#15803D]">
                      الإرسال السحابي للوحة المالك مفعّل
                    </span>
                  ) : (
                    onConnectFirebase && (
                      <button
                        type="button"
                        onClick={onConnectFirebase}
                        className="rounded-lg border border-[#008B45]/30 bg-white px-2.5 py-1 text-[11px] font-bold text-[#003D28] hover:bg-[#EAF7F0]"
                      >
                        تفعيل الإرسال السحابي المباشر للمالك
                      </button>
                    )
                  )}
                </div>
              </div>

              <div className="flex gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setStep('onboarding-1');
                  }}
                  className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-[#D4E2DC] bg-white px-4 py-3 text-sm font-bold text-[#334A42] hover:bg-[#F7FAF8]"
                >
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  <span>السابق</span>
                </button>
                <button
                  type="submit"
                  disabled={!hasAnyCompleteDocument || checkingEmail}
                  data-testid="register-verify-submit-btn"
                  className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#008B45] px-5 py-3 text-sm font-extrabold text-white shadow-sm transition-colors hover:bg-[#007339] disabled:opacity-60"
                >
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {checkingEmail
                      ? 'جارٍ التحقق وإرسال الطلب...'
                      : 'إرسال طلب إنشاء الحساب للمراجعة'}
                  </span>
                </button>
              </div>
            </form>
          )}

          {/* =====================================================
              E. REGISTER STEP 3: PENDING ADMIN APPROVAL NOTICE
              ===================================================== */}
          {registerMode && step === 'pending-review' && (
            <div
              data-testid="registration-pending-notice"
              role="status"
              className="mt-6 space-y-5 rounded-2xl border border-[#CDE8D6] bg-[#F2FBF6] p-6 text-center"
            >
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#003D28] text-[#9DF64A]">
                <Clock className="h-7 w-7" aria-hidden="true" />
              </div>

              <div className="space-y-2">
                <h2 className="font-display text-xl font-black text-[#003D28]">
                  حسابك قيد المراجعة
                </h2>
                <p className="text-sm font-semibold leading-relaxed text-[#254437]">
                  {pendingNoticeMessage ||
                    'تم إرسال طلب إنشاء حسابك إلى الإدارة للمراجعة، وسيتم تفعيل الحساب فور موافقة الإدارة على بياناتك ووثائقك.'}
                </p>
                {submittedEmail && (
                  <p className="font-mono text-xs text-[#546B62]" dir="ltr">
                    {submittedEmail}
                  </p>
                )}
              </div>

              <div className="rounded-xl border border-[#D4E6DC] bg-white px-4 py-3 text-xs leading-relaxed text-[#425B52]">
                ستتمكن من تسجيل الدخول باستخدام بريدك الإلكتروني وكلمة السر مباشرةً بعد مراجعة
                الإدارة والموافقة على تفعيل حسابك.
              </div>

              <button
                type="button"
                data-testid="back-to-login-after-submit-btn"
                onClick={() => {
                  setRegisterMode(false);
                  setStep('credentials');
                  setError(null);
                  setEmail(submittedEmail);
                }}
                className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#003D28] px-5 py-3 text-sm font-extrabold text-white transition-colors hover:bg-[#005739]"
              >
                <span>العودة إلى تسجيل الدخول</span>
              </button>
            </div>
          )}
        </div>
      </main>

      {/* =====================================================================
          MODAL 1: FORGOT PASSWORD / ACCOUNT RECOVERY VIA SECURITY CODE
          ===================================================================== */}
      {forgotOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="recovery-modal-title"
          data-testid="recovery-modal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
        >
          <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-3xl border border-[#E1EAE4] bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <KeyRound className="h-5 w-5 text-[#008B45]" aria-hidden="true" />
                <h3
                  id="recovery-modal-title"
                  className="font-display text-lg font-extrabold text-[#003D28]"
                >
                  طلب استعادة الحساب عبر الإدارة
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setForgotOpen(false)}
                aria-label="إغلاق"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-[#546B62] hover:bg-[#F0F5F3]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <p className="mt-2 text-xs leading-relaxed text-[#546B62]">
              أدخل بريدك الإلكتروني ورمز الأمان السري (6 أرقام) يدوياً مع كلمة السر الجديدة
              المقترحة. تتم عملية الاستعادة من قبل فريق الإدارة فقط بعد مطابقة رمز الأمان المحفوظ
              لديهم، ولا تتم بشكل آلي.
            </p>

            <form onSubmit={handleResetSubmit} className="mt-4 space-y-4" autoComplete="off" noValidate>
              <div>
                <label
                  htmlFor="reset-email"
                  className="mb-1 block text-xs font-bold text-[#13241D]"
                >
                  البريد الإلكتروني للحساب
                </label>
                <input
                  id="reset-email"
                  type="email"
                  dir="ltr"
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full rounded-xl border border-[#D4E2DC] bg-[#FAFDFC] px-3.5 py-2.5 text-right text-sm focus:border-[#008B45] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="recovery-code-input"
                  className="mb-1 block text-xs font-bold text-[#13241D]"
                >
                  رمز الأمان السري (إدخال يدوي — 6 أرقام مثل كلمة السر)
                </label>
                <input
                  id="recovery-code-input"
                  data-testid="recovery-code-input"
                  type="password"
                  inputMode="numeric"
                  autoComplete="off"
                  dir="ltr"
                  maxLength={6}
                  value={resetCode}
                  onChange={(e) =>
                    setResetCode(
                      normalizeLocalizedDigits(e.target.value).replace(/\D/g, '').slice(0, 6)
                    )
                  }
                  placeholder="••••••"
                  className="w-full rounded-xl border border-[#D4E2DC] bg-[#FAFDFC] px-3.5 py-2.5 text-center font-mono text-base font-extrabold tracking-[0.35em] text-[#003D28] focus:border-[#008B45] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="reset-new-pass"
                  className="mb-1 block text-xs font-bold text-[#13241D]"
                >
                  كلمة السر الجديدة المقترحة (8 أحرف فأكثر)
                </label>
                <input
                  id="reset-new-pass"
                  type="password"
                  autoComplete="new-password"
                  dir="ltr"
                  value={resetNewPass}
                  onChange={(e) => setResetNewPass(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-[#D4E2DC] bg-[#FAFDFC] px-3.5 py-2.5 text-right text-sm focus:border-[#008B45] focus:bg-white focus:outline-none"
                />
              </div>

              {resetFeedback && (
                <div
                  role="status"
                  data-testid={
                    resetFeedback.ok ? 'recovery-request-submitted' : 'recovery-request-error'
                  }
                  className={`flex items-start gap-2 rounded-xl border px-3.5 py-3 text-xs font-bold ${
                    resetFeedback.ok
                      ? 'border-[#16A34A]/35 bg-[#ECFDF3] text-[#15803D]'
                      : 'border-[#E53935]/35 bg-[#FEF2F2] text-[#B91C1C]'
                  }`}
                >
                  {resetFeedback.ok ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  )}
                  <span>{resetFeedback.text}</span>
                </div>
              )}

              <div className="flex gap-2.5 pt-1">
                <button
                  type="submit"
                  data-testid="submit-recovery-request-btn"
                  className="min-h-[44px] flex-1 rounded-xl bg-[#008B45] px-4 py-2.5 text-sm font-extrabold text-white hover:bg-[#007339]"
                >
                  إرسال طلب الاستعادة للإدارة
                </button>
                <button
                  type="button"
                  onClick={() => setForgotOpen(false)}
                  className="min-h-[44px] rounded-xl border border-[#D4E2DC] bg-white px-4 py-2.5 text-sm font-bold text-[#334A42]"
                >
                  إغلاق
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODAL 2: PRE-LOGIN CUSTOMER SUPPORT (BEFORE LOGIN OR REGISTRATION)
          ===================================================================== */}
      {supportOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="prelogin-support-title"
          data-testid="prelogin-support-modal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
        >
          <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-[#E1EAE4] bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EAF7F0] text-[#008B45]">
                  <Headphones className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h3
                    id="prelogin-support-title"
                    className="font-display text-base font-extrabold text-[#003D28]"
                  >
                    الدعم الفني قبل تسجيل الدخول
                  </h3>
                  <p className="text-xs text-[#546B62]">
                    أرسل استفسارك أو مشكلتك مباشرة إلى فريق الدعم والإدارة دون الحاجة لتسجيل الدخول.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSupportOpen(false)}
                aria-label="إغلاق"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-[#546B62] hover:bg-[#F0F5F3]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleGuestSupportSubmit} className="mt-4 space-y-3.5" noValidate>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="guest-support-name"
                    className="mb-1 block text-xs font-bold text-[#13241D]"
                  >
                    الاسم
                  </label>
                  <input
                    id="guest-support-name"
                    type="text"
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    placeholder="اكتب اسمك"
                    className="w-full rounded-xl border border-[#D4E2DC] bg-[#FAFDFC] px-3.5 py-2.5 text-sm focus:border-[#008B45] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="guest-support-email"
                    className="mb-1 block text-xs font-bold text-[#13241D]"
                  >
                    البريد الإلكتروني للرد
                  </label>
                  <input
                    id="guest-support-email"
                    type="email"
                    dir="ltr"
                    value={guestEmail}
                    onChange={(e) => setGuestEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full rounded-xl border border-[#D4E2DC] bg-[#FAFDFC] px-3.5 py-2.5 text-right text-sm focus:border-[#008B45] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="guest-support-subject"
                  className="mb-1 block text-xs font-bold text-[#13241D]"
                >
                  الموضوع
                </label>
                <input
                  id="guest-support-subject"
                  type="text"
                  value={guestSubject}
                  onChange={(e) => setGuestSubject(e.target.value)}
                  placeholder="مثال: استفسار حول التسجيل أو استعادة الحساب"
                  className="w-full rounded-xl border border-[#D4E2DC] bg-[#FAFDFC] px-3.5 py-2.5 text-sm focus:border-[#008B45] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="guest-support-message"
                  className="mb-1 block text-xs font-bold text-[#13241D]"
                >
                  تفاصيل الرسالة
                </label>
                <textarea
                  id="guest-support-message"
                  rows={3}
                  value={guestMessage}
                  onChange={(e) => setGuestMessage(e.target.value)}
                  placeholder="اشرح مشكلتك أو استفسارك بوضوح..."
                  className="w-full rounded-xl border border-[#D4E2DC] bg-[#FAFDFC] px-3.5 py-2.5 text-sm focus:border-[#008B45] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E1EAE4] bg-[#FAFDFC] px-3.5 py-2.5">
                <button
                  type="button"
                  onClick={() => guestFileRef.current?.click()}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#D4E2DC] bg-white px-3 py-1.5 text-xs font-bold text-[#003D28] hover:bg-[#EAF7F0]"
                >
                  <ImageUp className="h-4 w-4 text-[#008B45]" aria-hidden="true" />
                  <span>{guestAttachment ? 'تغيير الصورة المرفقة' : 'إرفاق صورة (اختياري)'}</span>
                </button>
                <input
                  ref={guestFileRef}
                  type="file"
                  accept="image/*"
                  onChange={handleGuestAttachmentPick}
                  className="hidden"
                />
                {guestAttachment && (
                  <div className="flex items-center gap-2 text-xs text-[#003D28]">
                    <span className="max-w-[160px] truncate font-medium">
                      {guestAttachment.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => setGuestAttachment(null)}
                      aria-label="إزالة الصورة"
                      className="text-[#E53935] hover:underline"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>

              {guestSupportFeedback && (
                <div
                  role="status"
                  data-testid="guest-support-feedback"
                  className={`rounded-xl border px-3.5 py-2.5 text-xs font-bold ${
                    guestSupportFeedback.ok
                      ? 'border-[#16A34A]/35 bg-[#ECFDF3] text-[#15803D]'
                      : 'border-[#E53935]/35 bg-[#FEF2F2] text-[#B91C1C]'
                  }`}
                >
                  {guestSupportFeedback.text}
                </div>
              )}

              <div className="flex gap-2.5 pt-1">
                <button
                  type="submit"
                  data-testid="guest-support-submit-btn"
                  className="min-h-[44px] flex-1 rounded-xl bg-[#008B45] px-4 py-2.5 text-sm font-extrabold text-white hover:bg-[#007339]"
                >
                  إرسال إلى الدعم الفني
                </button>
                <button
                  type="button"
                  onClick={() => setSupportOpen(false)}
                  className="min-h-[44px] rounded-xl border border-[#D4E2DC] bg-white px-4 py-2.5 text-sm font-bold text-[#334A42]"
                >
                  إغلاق
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

interface DocumentUploadSlotProps {
  inputId: string;
  title: string;
  subtitle: string;
  image: string;
  onPick: (file: File | undefined) => void;
  onClear: () => void;
}

const DocumentUploadSlot: React.FC<DocumentUploadSlotProps> = ({
  inputId,
  title,
  subtitle,
  image,
  onPick,
  onClear,
}) => (
  <div className="rounded-2xl border border-[#D4E2DC] bg-[#FAFDFC] p-3.5">
    <p className="text-xs font-extrabold text-[#003D28]">{title}</p>
    <p className="mt-0.5 text-[11px] text-[#546B62]">{subtitle}</p>

    {image ? (
      <div className="relative mt-2.5 overflow-hidden rounded-xl border border-[#C6E8D4] bg-white">
        <img src={image} alt={title} className="h-32 w-full object-cover" />
        <button
          type="button"
          onClick={onClear}
          aria-label={`حذف ${title}`}
          className="absolute top-2 left-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/65 text-white hover:bg-black/80"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    ) : (
      <label
        htmlFor={inputId}
        className="mt-2.5 flex h-32 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-[#B7D7C5] bg-white px-3 text-center transition-colors hover:border-[#008B45] hover:bg-[#F2FBF6]"
      >
        <Camera className="h-5 w-5 text-[#008B45]" aria-hidden="true" />
        <span className="text-xs font-bold text-[#003D28]">اضغط لإرفاق الصورة</span>
        <span className="text-[10px] text-[#6B8278]">JPG / PNG / WebP</span>
      </label>
    )}

    <input
      id={inputId}
      type="file"
      accept="image/*"
      onChange={(e) => {
        onPick(e.target.files?.[0]);
        e.target.value = '';
      }}
      className="hidden"
    />
  </div>
);
