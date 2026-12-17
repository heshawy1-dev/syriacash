export const OWNER_EMAIL = 'abdoalshoun3@gmail.com';
export const OWNER_INITIAL_PASSWORD = 'SyriaCash@2026';
export const APP_NAME = 'Syria Cash';
export const CURRENCY_NAME = 'ليرة سورية جديدة';
export const CURRENCY_SHORT = 'ل.س الجديدة';
export const STORAGE_KEY = 'syria_cash_state_v3';
export const SYRIA_CASH_QR_PREFIX = 'SYRIACASH:WALLET:1:';

export type AccountRole = 'owner' | 'admin' | 'user';
export type VerificationDocumentType = 'id_card' | 'civil_extract';

export interface UserIdentityProfile {
  firstName?: string;
  fullName?: string;
  fatherName?: string;
  surname?: string;
  motherName?: string;
  motherSurname?: string;
  nationalNumber?: string;
  gender?: string;
  marital?: string;
  health?: string;
  birthDate?: string;
  birthPlace?: string;
  city?: string;
  documentType?: VerificationDocumentType;
  idFrontImage?: string;
  idBackImage?: string;
  civilExtractFrontImage?: string;
  civilExtractBackImage?: string;
  selfieIdFrontImage?: string;
  selfieIdBackImage?: string;
  aiVerificationNote?: string;
  aiVerifiedAt?: string;
  updatedAt?: string;
}

export interface WalletAccount {
  email: string;
  displayName: string;
  walletNumber: string;
  role: AccountRole;
  verified: boolean;
  onboardingCompleted: boolean;
  balance: number;
  salt: string;
  passwordHash: string;
  recoveryCodeSalt?: string;
  recoveryCodeHash?: string;
  blocked: boolean;
  identityStatus: string;
  profile: UserIdentityProfile;
  createdAt: string;
}

export interface WalletTransaction {
  id: string;
  walletNumber: string;
  title: string;
  details: string;
  amount: number;
  incoming: boolean;
  createdAt: string;
  status: string;
}

export interface WalletNotice {
  id: string;
  email: string;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
}

export interface SupportTicket {
  id: string;
  senderEmail: string;
  senderName: string;
  senderWallet: string;
  isGuest?: boolean;
  subject: string;
  message: string;
  attachmentDataUrl?: string;
  attachmentName?: string;
  createdAt: string;
  status: 'جديدة' | 'تمت المراجعة';
}

export type SecurityAlertType =
  | 'نقص بيانات'
  | 'اسم مستعار'
  | 'محاولة تزوير'
  | 'محاولة انتحال'
  | 'دخول مرفوض'
  | 'محاولة تلاعب';

export interface SecurityAlert {
  id: string;
  type: SecurityAlertType;
  email: string;
  attemptedName?: string;
  details: string;
  createdAt: string;
}

export type CompanyApiCategory =
  | 'سيريتل'
  | 'MTN'
  | 'المياه'
  | 'الكهرباء'
  | 'الإنترنت'
  | 'أخرى';

export const COMPANY_API_CATEGORIES: CompanyApiCategory[] = [
  'سيريتل',
  'MTN',
  'المياه',
  'الكهرباء',
  'الإنترنت',
  'أخرى',
];

export type TelecomNetwork = 'سيريتل' | 'MTN';
export const TELECOM_NETWORKS: TelecomNetwork[] = ['سيريتل', 'MTN'];

export const SERVICE_OUT_OF_SERVICE_LABEL = 'خارج عن الخدمة مؤقتاً';

export interface ServiceAvailability {
  phoneBalanceEnabled: boolean;
  billPaymentEnabled: boolean;
}

export type RegistrationRequestStatus = 'قيد المراجعة' | 'مقبول' | 'مرفوض';

export interface PendingRegistrationRequest {
  id: string;
  requesterUid?: string;
  email: string;
  displayName: string;
  salt: string;
  passwordHash: string;
  recoveryCodeSalt: string;
  recoveryCodeHash: string;
  profile: UserIdentityProfile;
  status: RegistrationRequestStatus;
  rejectionReason?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  createdAt: string;
}

export interface CompanyApiIntegration {
  id: string;
  companyName: string;
  category: CompanyApiCategory;
  endpointUrl: string;
  apiKeyMasked: string;
  apiKeyHash: string;
  active: boolean;
  createdAt: string;
}

export type AccountRecoveryStatus = 'قيد المراجعة' | 'تمت الاستعادة' | 'مرفوض';

export interface AccountRecoveryRequest {
  id: string;
  email: string;
  displayName: string;
  walletNumber: string;
  submittedCodeHash: string;
  codeVerifiedByMatch: boolean;
  requestedPasswordSalt: string;
  requestedPasswordHash: string;
  status: AccountRecoveryStatus;
  reviewedBy?: string;
  reviewedAt?: string;
  rejectionReason?: string;
  createdAt: string;
}

export interface DirectAdminMessage {
  id: string;
  threadUserEmail: string;
  senderRole: 'admin' | 'user';
  senderName: string;
  text: string;
  isDocumentRequest: boolean;
  attachmentDataUrl?: string;
  attachmentName?: string;
  createdAt: string;
  readByUser: boolean;
  readByAdmin: boolean;
}

export interface AdminCredentialRecord {
  email: string;
  displayName: string;
  walletNumber: string;
  role: AccountRole;
  verified: boolean;
  blocked: boolean;
  passwordProtected: boolean;
  passwordFingerprint: string;
  hasRecoveryCode: boolean;
  recoveryCodeFingerprint: string;
  createdAt: string;
}

export interface WalletStoreState {
  accounts: Record<string, WalletAccount>;
  transactions: WalletTransaction[];
  notices: WalletNotice[];
  supportTickets: SupportTicket[];
  securityAlerts: SecurityAlert[];
  companyApis: CompanyApiIntegration[];
  registrationRequests: PendingRegistrationRequest[];
  recoveryRequests: AccountRecoveryRequest[];
  directMessages: DirectAdminMessage[];
  serviceAvailability: ServiceAvailability;
  currentEmail: string | null;
  announcement: string;
}

export interface ActionResult {
  ok: boolean;
  message?: string;
  state: WalletStoreState;
}

// -----------------------------------------------------------------------------
// QR Payload Helpers (Public Wallet Identifier Only)
// -----------------------------------------------------------------------------

export function buildSyriaCashWalletQr(walletNumber: string): string {
  return `${SYRIA_CASH_QR_PREFIX}${walletNumber.trim().toUpperCase()}`;
}

export function parseSyriaCashWalletQr(rawValue: string): string | null {
  const value = rawValue.trim();
  if (!value.startsWith(SYRIA_CASH_QR_PREFIX)) return null;
  const walletNumber = value
    .slice(SYRIA_CASH_QR_PREFIX.length)
    .trim()
    .toUpperCase();
  if (!/^SC-[A-Z0-9-]{4,24}$/.test(walletNumber)) return null;
  return walletNumber;
}

export type QrScanValidationResult =
  | { ok: true; walletNumber: string; recipientName: string }
  | { ok: false; error: string };

export function validateScannedWalletQr(
  state: WalletStoreState,
  rawValue: string
): QrScanValidationResult {
  const walletNumber = parseSyriaCashWalletQr(rawValue);
  if (!walletNumber) {
    return {
      ok: false,
      error: 'هذا الرمز ليس رمز محفظة سوريا كاش صالحاً.',
    };
  }

  const currentUser = getCurrentUser(state);
  const recipient = Object.values(state.accounts).find(
    (a) => a.walletNumber.toUpperCase() === walletNumber
  );

  // Owner account must never be visible or reachable by any other user.
  if (!recipient || (recipient.role === 'owner' && currentUser?.role !== 'owner')) {
    return {
      ok: false,
      error: 'لم يتم العثور على هذه المحفظة.',
    };
  }

  if (recipient.blocked) {
    return {
      ok: false,
      error: 'هذه المحفظة غير متاحة حالياً.',
    };
  }

  if (currentUser && recipient.email === currentUser.email) {
    return {
      ok: false,
      error: 'هذا رمز محفظتك أنت.',
    };
  }

  return {
    ok: true,
    walletNumber: recipient.walletNumber,
    recipientName: recipient.displayName,
  };
}

// -----------------------------------------------------------------------------
// Real-Name / Anti-Alias Identity Validation
// -----------------------------------------------------------------------------

const FORBIDDEN_ALIAS_TOKENS = new Set([
  'ابو',
  'أبو',
  'ابا',
  'أبا',
  'ام',
  'أم',
  'اخو',
  'أخو',
  'ابن',
  'بنت',
  'الزعيم',
  'زعيم',
  'الملك',
  'ملك',
  'الامير',
  'الأمير',
  'الشبح',
  'شبح',
  'المجهول',
  'مجهول',
  'الذيب',
  'ذيب',
  'الاسد',
  'الأسد',
  'كابتن',
  'مستر',
  'بوس',
  'تجريبي',
  'تست',
  'مستخدم',
  'حساب',
  'كذا',
  'فلان',
  'admin',
  'owner',
  'user',
  'test',
  'demo',
  'guest',
  'fake',
  'anonymous',
  'abu',
  'abo',
  'king',
  'boss',
]);

export type RealNameValidationResult =
  | { ok: true; cleanedName: string }
  | { ok: false; reason: 'اسم مستعار' | 'نقص بيانات'; message: string };

export function validateRealIdName(rawName: string): RealNameValidationResult {
  const cleaned = rawName.trim().replace(/\s+/g, ' ');
  if (!cleaned) {
    return {
      ok: false,
      reason: 'نقص بيانات',
      message: 'يرجى إدخال الاسم الحقيقي الكامل كما هو موجود في الهوية الشخصية.',
    };
  }

  if (/\d/.test(cleaned) || /[^a-zA-Z\u0621-\u064A\s]/.test(cleaned)) {
    return {
      ok: false,
      reason: 'اسم مستعار',
      message:
        'يُمنع استخدام الأرقام أو الرموز أو الألقاب. أدخل الاسم الحقيقي المطابق للهوية الشخصية.',
    };
  }

  const words = cleaned.split(' ').filter(Boolean);
  if (words.length < 2) {
    return {
      ok: false,
      reason: 'نقص بيانات',
      message: 'يجب إدخال الاسم الحقيقي الثنائي أو الثلاثي كما في الهوية الشخصية.',
    };
  }

  if (words.some((w) => w.length < 2)) {
    return {
      ok: false,
      reason: 'اسم مستعار',
      message: 'الاسم المدخل غير صالح. أدخل الاسم الحقيقي الكامل المطابق للهوية.',
    };
  }

  for (const word of words) {
    const normalizedWord = word
      .toLowerCase()
      .replace(/[أإآ]/g, 'ا')
      .replace(/ة/g, 'ه');
    if (
      FORBIDDEN_ALIAS_TOKENS.has(word.toLowerCase()) ||
      FORBIDDEN_ALIAS_TOKENS.has(normalizedWord)
    ) {
      return {
        ok: false,
        reason: 'اسم مستعار',
        message:
          'يُمنع استخدام الأسماء المستعارة أو الألقاب (مثل "أبو كذا"). أدخل الاسم الحقيقي المطابق للهوية الشخصية.',
      };
    }
  }

  return { ok: true, cleanedName: cleaned };
}

const ARABIC_DIGIT_MAP: Record<string, string> = {
  '٠': '0',
  '١': '1',
  '٢': '2',
  '٣': '3',
  '٤': '4',
  '٥': '5',
  '٦': '6',
  '٧': '7',
  '٨': '8',
  '٩': '9',
  '۰': '0',
  '۱': '1',
  '۲': '2',
  '۳': '3',
  '۴': '4',
  '۵': '5',
  '۶': '6',
  '۷': '7',
  '۸': '8',
  '۹': '9',
};

export function normalizeLocalizedDigits(raw: string): string {
  return raw.replace(/[٠-٩۰-۹]/g, (ch) => ARABIC_DIGIT_MAP[ch] ?? ch);
}

/**
 * Validates a 6-digit numeric recovery security code (ASCII or Arabic-Indic digits).
 */
export function validateRecoveryCodeFormat(rawCode: string): string | null {
  const cleaned = normalizeLocalizedDigits(rawCode).replace(/\s+/g, '');
  if (/^\d{6}$/.test(cleaned)) return cleaned;
  return null;
}

export function validateSingleRealNamePart(
  rawPart: string,
  fieldLabel: string
): RealNameValidationResult {
  const cleaned = rawPart.trim().replace(/\s+/g, ' ');
  if (!cleaned || cleaned.length < 2) {
    return {
      ok: false,
      reason: 'نقص بيانات',
      message: `يرجى إدخال ${fieldLabel} بشكل صحيح ومطابق للهوية الشخصية.`,
    };
  }
  if (/\d/.test(cleaned) || /[^a-zA-Z\u0621-\u064A\s]/.test(cleaned)) {
    return {
      ok: false,
      reason: 'اسم مستعار',
      message: `يُمنع استخدام الأرقام أو الرموز في حقل ${fieldLabel}.`,
    };
  }
  const words = cleaned.split(' ').filter(Boolean);
  for (const word of words) {
    const normalizedWord = word
      .toLowerCase()
      .replace(/[أإآ]/g, 'ا')
      .replace(/ة/g, 'ه');
    if (
      FORBIDDEN_ALIAS_TOKENS.has(word.toLowerCase()) ||
      FORBIDDEN_ALIAS_TOKENS.has(normalizedWord)
    ) {
      return {
        ok: false,
        reason: 'اسم مستعار',
        message: `يُمنع استخدام الألقاب أو الأسماء المستعارة في حقل ${fieldLabel}.`,
      };
    }
  }
  return { ok: true, cleanedName: cleaned };
}

export function normalizeNameForMatch(name: string): string {
  return name
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي');
}

const RESERVED_IMPERSONATION_PHRASES = [
  'مالك سوريا كاش',
  'سوريا كاش',
  'ادارة سوريا كاش',
  'الدعم الفني',
  'الادارة العامة',
  'syria cash',
  'syriacash',
];

export function isReservedImpersonationName(fullName: string): boolean {
  const normalized = normalizeNameForMatch(fullName);
  return RESERVED_IMPERSONATION_PHRASES.some((phrase) =>
    normalized.includes(normalizeNameForMatch(phrase))
  );
}

// -----------------------------------------------------------------------------
// Pure synchronous SHA-256 (UTF-8) for salted password hashing & API key digest
// -----------------------------------------------------------------------------
const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

function rotr(value: number, bits: number): number {
  return (value >>> bits) | (value << (32 - bits));
}

export function sha256Hex(input: string): string {
  const bytes = new TextEncoder().encode(input);
  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;

  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const w = new Uint32Array(64);

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i += 1) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i += 1) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;

    for (let i = 0; i < 64; i += 1) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  return [h0, h1, h2, h3, h4, h5, h6, h7]
    .map((n) => n.toString(16).padStart(8, '0'))
    .join('');
}

export function hashPassword(password: string, salt: string): string {
  return sha256Hex(`${salt}:${password}`);
}

function randomHexBytes(length: number): string {
  if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.getRandomValues) {
    const arr = new Uint8Array(length);
    globalThis.crypto.getRandomValues(arr);
    return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += Math.floor(Math.random() * 256)
      .toString(16)
      .padStart(2, '0');
  }
  return out;
}

export function generateSixDigitCode(): string {
  if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.getRandomValues) {
    const arr = new Uint32Array(1);
    globalThis.crypto.getRandomValues(arr);
    return String(100000 + (arr[0] % 900000));
  }
  return String(100000 + Math.floor(Math.random() * 900000));
}

function makeId(now: Date = new Date()): string {
  return `${now.getTime()}-${Math.floor(100000 + Math.random() * 900000)}`;
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function formatMoney(value: number): string {
  const safe = Number.isFinite(value) ? Math.trunc(Math.abs(value)) : 0;
  const source = safe.toString();
  let out = '';
  for (let i = 0; i < source.length; i += 1) {
    out += source[i];
    const left = source.length - i - 1;
    if (left > 0 && left % 3 === 0) {
      out += ',';
    }
  }
  return value < 0 ? `-${out}` : out;
}

export function formatDateTime(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '--/--/---- — --:--';
  const day = date.getDate().toString().padStart(2, '0');
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const year = date.getFullYear();
  const hours = date.getHours().toString().padStart(2, '0');
  const minutes = date.getMinutes().toString().padStart(2, '0');
  return `${day}/${month}/${year} • ${hours}:${minutes}`;
}

export function generateUniqueWalletNumber(
  accounts: Record<string, WalletAccount>
): string {
  const existing = new Set(
    Object.values(accounts).map((a) => a.walletNumber.toUpperCase())
  );
  let candidate = '';
  do {
    const n = 10000000 + Math.floor(Math.random() * 90000000);
    candidate = `SC-${n}`;
  } while (existing.has(candidate));
  return candidate;
}

function getManagementEmails(state: WalletStoreState): string[] {
  return Object.values(state.accounts)
    .filter((a) => !a.blocked && (a.role === 'owner' || a.role === 'admin'))
    .map((a) => a.email);
}

export function ensureOwnerAccount(
  state: WalletStoreState,
  now: Date = new Date()
): WalletStoreState {
  const existing = state.accounts[OWNER_EMAIL];
  if (existing) {
    return {
      ...state,
      accounts: {
        ...state.accounts,
        [OWNER_EMAIL]: {
          ...existing,
          role: 'owner',
          verified: existing.verified ?? true,
          onboardingCompleted: true,
          profile: existing.profile ?? {},
          balance: Math.max(existing.balance, 0),
        },
      },
    };
  }

  const salt = randomHexBytes(16);
  const owner: WalletAccount = {
    email: OWNER_EMAIL,
    displayName: 'مالك سوريا كاش',
    walletNumber: 'SC-OWNER-0001',
    role: 'owner',
    verified: true,
    onboardingCompleted: true,
    balance: 17000000,
    salt,
    passwordHash: hashPassword(OWNER_INITIAL_PASSWORD, salt),
    blocked: false,
    identityStatus: 'حساب موثّق',
    profile: { fullName: 'مالك سوريا كاش' },
    createdAt: now.toISOString(),
  };

  const openingTx: WalletTransaction = {
    id: makeId(now),
    walletNumber: owner.walletNumber,
    title: 'الرصيد الافتتاحي للحساب',
    details: 'تجهيز المحفظة الرئيسية',
    amount: 17000000,
    incoming: true,
    createdAt: now.toISOString(),
    status: 'مكتملة',
  };

  const welcomeNotice: WalletNotice = {
    id: makeId(now),
    email: OWNER_EMAIL,
    title: 'مرحباً بك في سوريا كاش',
    message: 'تم تجهيز لوحة تحكم المالك بنجاح.',
    createdAt: now.toISOString(),
    read: false,
  };

  return {
    ...state,
    accounts: {
      ...state.accounts,
      [OWNER_EMAIL]: owner,
    },
    transactions: [openingTx, ...state.transactions],
    notices: [welcomeNotice, ...state.notices],
  };
}

export function createInitialState(now: Date = new Date()): WalletStoreState {
  const empty: WalletStoreState = {
    accounts: {},
    transactions: [],
    notices: [],
    supportTickets: [],
    securityAlerts: [],
    companyApis: [],
    registrationRequests: [],
    recoveryRequests: [],
    directMessages: [],
    serviceAvailability: {
      phoneBalanceEnabled: false,
      billPaymentEnabled: false,
    },
    currentEmail: null,
    announcement: '',
  };
  return ensureOwnerAccount(empty, now);
}

// -----------------------------------------------------------------------------
// Selectors (Strict Owner Privacy Enforcement)
// -----------------------------------------------------------------------------

export function getCurrentUser(state: WalletStoreState): WalletAccount | null {
  if (!state.currentEmail) return null;
  return state.accounts[state.currentEmail] ?? null;
}

export function isOwnerUser(state: WalletStoreState): boolean {
  return getCurrentUser(state)?.role === 'owner';
}

export function isAdminUser(state: WalletStoreState): boolean {
  return getCurrentUser(state)?.role === 'admin';
}

export function canModerateUser(state: WalletStoreState): boolean {
  return isOwnerUser(state) || isAdminUser(state);
}

/**
 * Returns non-owner accounts only. The owner account never appears to any other user.
 */
export function getVisibleAccountsForModeration(
  state: WalletStoreState
): WalletAccount[] {
  return Object.values(state.accounts).filter((a) => a.role !== 'owner');
}

export function getCurrentTransactions(state: WalletStoreState): WalletTransaction[] {
  const user = getCurrentUser(state);
  if (!user) return [];
  return state.transactions
    .filter((t) => t.walletNumber === user.walletNumber)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export function getCurrentNotices(state: WalletStoreState): WalletNotice[] {
  if (!state.currentEmail) return [];
  return state.notices
    .filter((n) => n.email === state.currentEmail)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export function getUnreadNoticeCount(state: WalletStoreState): number {
  if (!state.currentEmail) return 0;
  return state.notices.filter((n) => n.email === state.currentEmail && !n.read).length;
}

/**
 * Strict support privacy (Rules 8-10):
 * Sent support messages NEVER appear to regular users.
 */
export function getUserSupportTickets(_state: WalletStoreState): SupportTicket[] {
  return [];
}

/**
 * Management-only support inbox selector (Owner & Admins only).
 */
export function getManagementSupportTickets(state: WalletStoreState): SupportTicket[] {
  if (!canModerateUser(state)) return [];
  return [...state.supportTickets].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

/**
 * Management-only login & security code records vault (Rules 1-3).
 * Never reveals plaintext secrets or the Owner account.
 */
export function getAdminCredentialRecords(state: WalletStoreState): AdminCredentialRecord[] {
  if (!canModerateUser(state)) return [];
  return getVisibleAccountsForModeration(state)
    .map((acc) => ({
      email: acc.email,
      displayName: acc.displayName,
      walletNumber: acc.walletNumber,
      role: acc.role,
      verified: acc.verified,
      blocked: acc.blocked,
      passwordProtected: Boolean(acc.passwordHash && acc.salt),
      passwordFingerprint: acc.passwordHash ? acc.passwordHash.slice(0, 8).toUpperCase() : '--------',
      hasRecoveryCode: Boolean(acc.recoveryCodeHash && acc.recoveryCodeSalt),
      recoveryCodeFingerprint: acc.recoveryCodeHash
        ? acc.recoveryCodeHash.slice(0, 8).toUpperCase()
        : 'غير محدد',
      createdAt: acc.createdAt,
    }))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export function getManagementRecoveryRequests(
  state: WalletStoreState
): AccountRecoveryRequest[] {
  if (!canModerateUser(state)) return [];
  return [...state.recoveryRequests].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export function getDirectMessagesForThread(
  state: WalletStoreState,
  targetUserEmail?: string
): DirectAdminMessage[] {
  const user = getCurrentUser(state);
  if (!user) return [];
  const email =
    canModerateUser(state) && targetUserEmail
      ? normalizeEmail(targetUserEmail)
      : user.email;
  if (email === OWNER_EMAIL) return [];
  return state.directMessages
    .filter((m) => m.threadUserEmail === email)
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
}

export function getUnreadDirectMessagesCount(state: WalletStoreState): number {
  const user = getCurrentUser(state);
  if (!user) return 0;
  if (canModerateUser(state)) {
    return state.directMessages.filter(
      (m) => m.senderRole === 'user' && !m.readByAdmin && m.threadUserEmail !== OWNER_EMAIL
    ).length;
  }
  return state.directMessages.filter(
    (m) => m.threadUserEmail === user.email && m.senderRole === 'admin' && !m.readByUser
  ).length;
}

export type StatementFilter = 'all' | 'incoming' | 'outgoing';

export function filterTransactions(
  transactions: WalletTransaction[],
  filter: StatementFilter,
  query: string = ''
): WalletTransaction[] {
  const q = query.trim().toLowerCase();
  return transactions.filter((tx) => {
    if (filter === 'incoming' && !tx.incoming) return false;
    if (filter === 'outgoing' && tx.incoming) return false;
    if (q) {
      const hay = `${tx.title} ${tx.details} ${tx.id}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

// -----------------------------------------------------------------------------
// Security Alerts (Immediately Delivered to Owner & Admins)
// -----------------------------------------------------------------------------

export function recordSecurityAlert(
  state: WalletStoreState,
  params: {
    type: SecurityAlertType;
    email: string;
    attemptedName?: string;
    details: string;
  },
  now: Date = new Date()
): WalletStoreState {
  const nowIso = now.toISOString();
  const alert: SecurityAlert = {
    id: makeId(now),
    type: params.type,
    email: params.email.trim() || 'غير محدد',
    attemptedName: params.attemptedName?.trim() || undefined,
    details: params.details,
    createdAt: nowIso,
  };

  const recipients = getManagementEmails(state);
  const adminNotices: WalletNotice[] = recipients.map((email, idx) => ({
    id: makeId(new Date(now.getTime() + idx + 1)),
    email,
    title: `تنبيه أمني فوري: ${params.type}`,
    message: `${params.details}${params.email ? ` (${params.email.trim()})` : ''}`,
    createdAt: nowIso,
    read: false,
  }));

  return {
    ...state,
    securityAlerts: [alert, ...state.securityAlerts],
    notices: [...adminNotices, ...state.notices],
  };
}

// -----------------------------------------------------------------------------
// Auth, Identity Check & Account Mutations
// -----------------------------------------------------------------------------

export interface OnboardingPayload {
  firstName: string;
  fatherName: string;
  surname: string;
  motherName: string;
  birthDate: string;
  gender: string;
  city: string;
  nationalNumber: string;
  documentType: VerificationDocumentType;
  idFrontImage?: string;
  idBackImage?: string;
  civilExtractFrontImage?: string;
  civilExtractBackImage?: string;
  recoverySecurityCode: string;
  createdAt?: string;
}

export interface RecoveryCodeCheckResult {
  ok: boolean;
  valid: boolean;
  message: string;
  state: WalletStoreState;
}

/**
 * Login strictly via Email & Password ONLY. No phone numbers or alternative methods.
 * Pending registration requests cannot sign in until explicitly approved by management.
 */
export function loginWithEmailAndPassword(
  state: WalletStoreState,
  params: {
    email: string;
    password: string;
  },
  now: Date = new Date()
): ActionResult {
  const normalized = normalizeEmail(params.email);
  const account = state.accounts[normalized];

  if (!normalized || !normalized.includes('@') || !params.password) {
    const alerted = recordSecurityAlert(
      state,
      {
        type: 'نقص بيانات',
        email: normalized,
        details: 'محاولة تسجيل دخول ببيانات ناقصة (البريد الإلكتروني أو كلمة السر فارغة).',
      },
      now
    );
    return {
      ok: false,
      message: 'يرجى إدخال البريد الإلكتروني وكلمة السر بشكل كامل.',
      state: alerted,
    };
  }

  if (!account) {
    const latestRequest = state.registrationRequests.find(
      (req) => req.email === normalized
    );
    if (latestRequest?.status === 'قيد المراجعة') {
      return {
        ok: false,
        message:
          'حسابك لا يزال قيد المراجعة من قبل الإدارة، وسيتم تفعيله فور الموافقة على بياناتك ووثائقك.',
        state,
      };
    }
    if (latestRequest?.status === 'مرفوض') {
      return {
        ok: false,
        message: latestRequest.rejectionReason
          ? `تم رفض طلب إنشاء حسابك من قبل الإدارة: ${latestRequest.rejectionReason}`
          : 'تم رفض طلب إنشاء حسابك من قبل الإدارة. يمكنك التواصل مع الدعم الفني للاستفسار.',
        state,
      };
    }
  }

  if (
    !account ||
    account.blocked ||
    hashPassword(params.password, account.salt) !== account.passwordHash
  ) {
    const alerted = recordSecurityAlert(
      state,
      {
        type: 'دخول مرفوض',
        email: normalized,
        details: account?.blocked
          ? 'محاولة دخول إلى حساب موقوف.'
          : 'محاولة تسجيل دخول ببريد إلكتروني أو كلمة سر غير صحيحة.',
      },
      now
    );
    return {
      ok: false,
      message: 'البريد الإلكتروني أو كلمة السر غير صحيحة، أو أن الحساب موقوف.',
      state: alerted,
    };
  }

  return {
    ok: true,
    state: {
      ...state,
      currentEmail: normalized,
    },
  };
}

/**
 * Convenience alias for email + password login.
 */
export function loginAccount(
  state: WalletStoreState,
  email: string,
  password: string
): ActionResult {
  return loginWithEmailAndPassword(state, { email, password });
}

export function validateOnboardingStep1(
  state: WalletStoreState,
  params: {
    email: string;
    firstName: string;
    fatherName: string;
    surname: string;
    motherName: string;
    birthDate: string;
    gender?: string;
  },
  now: Date = new Date()
): ActionResult {
  const checks: Array<[string, string]> = [
    [params.firstName, 'الاسم مفرداً'],
    [params.fatherName, 'اسم الأب مفرداً'],
    [params.surname, 'الكنية مفرداً'],
    [params.motherName, 'اسم الأم مفرداً'],
  ];

  for (const [val, label] of checks) {
    const res = validateSingleRealNamePart(val, label);
    if (!res.ok) {
      const alerted = recordSecurityAlert(
        state,
        {
          type: res.reason,
          email: params.email,
          attemptedName: val,
          details: `رفض بيانات إنشاء الحساب: ${res.message}`,
        },
        now
      );
      return { ok: false, message: res.message, state: alerted };
    }
  }

  const combinedName = `${params.firstName.trim()} ${params.fatherName.trim()} ${params.surname.trim()}`;
  if (isReservedImpersonationName(combinedName)) {
    const alerted = recordSecurityAlert(
      state,
      {
        type: 'محاولة انتحال',
        email: params.email,
        attemptedName: combinedName,
        details: `محاولة انتحال اسم رسمي أو إداري محجوز: "${combinedName}".`,
      },
      now
    );
    return {
      ok: false,
      message: 'لا يمكن استخدام أسماء رسمية أو انتحال صفة إدارة التطبيق. تم إعلام الإدارة فوراً.',
      state: alerted,
    };
  }

  if (!params.birthDate.trim()) {
    return { ok: false, message: 'يرجى إدخال تاريخ المواليد.', state };
  }

  if (params.gender && params.gender !== 'ذكر' && params.gender !== 'أنثى') {
    return { ok: false, message: 'يرجى تحديد الجنس (ذكر أو أنثى).', state };
  }

  return { ok: true, state };
}

export function validateOnboardingStep2(
  state: WalletStoreState,
  params: {
    email: string;
    city: string;
    nationalNumber: string;
    documentType: VerificationDocumentType;
    idFrontImage?: string;
    idBackImage?: string;
    civilExtractFrontImage?: string;
    civilExtractBackImage?: string;
    excludeEmail?: string;
  },
  now: Date = new Date()
): ActionResult {
  const normalizedEmail = normalizeEmail(params.email);
  const exclude = params.excludeEmail ? normalizeEmail(params.excludeEmail) : normalizedEmail;

  if (params.city.trim().length < 2) {
    return { ok: false, message: 'يرجى إدخال اسم المدينة بشكل صحيح.', state };
  }

  const cleanNational = normalizeLocalizedDigits(params.nationalNumber).replace(/\D/g, '');
  if (cleanNational.length < 9 || cleanNational.length > 15) {
    return {
      ok: false,
      message: 'يرجى إدخال الرقم الوطني بشكل صحيح (من 9 إلى 15 رقماً).',
      state,
    };
  }

  const nationalOwner = Object.values(state.accounts).find(
    (a) =>
      a.email !== exclude &&
      a.profile?.nationalNumber &&
      normalizeLocalizedDigits(a.profile.nationalNumber).replace(/\D/g, '') === cleanNational
  );
  const pendingNationalOwner = state.registrationRequests.find(
    (req) =>
      req.status === 'قيد المراجعة' &&
      req.email !== exclude &&
      req.profile?.nationalNumber &&
      normalizeLocalizedDigits(req.profile.nationalNumber).replace(/\D/g, '') === cleanNational
  );
  if (nationalOwner || pendingNationalOwner) {
    const alerted = recordSecurityAlert(
      state,
      {
        type: 'محاولة انتحال',
        email: normalizedEmail,
        details: `محاولة انتحال شخصية باستخدام رقم وطني مسجل مسبقاً أو قيد المراجعة لحساب آخر (${cleanNational}).`,
      },
      now
    );
    return {
      ok: false,
      message: 'الرقم الوطني مسجل مسبقاً لحساب آخر. يُمنع انتحال الشخصيات وتم إعلام الإدارة فوراً.',
      state: alerted,
    };
  }

  const idFront = (params.idFrontImage || '').trim();
  const idBack = (params.idBackImage || '').trim();
  const civilFront = (params.civilExtractFrontImage || '').trim();
  const civilBack = (params.civilExtractBackImage || '').trim();

  const hasIdPartial = Boolean(idFront) !== Boolean(idBack);
  const hasCivilPartial = Boolean(civilFront) !== Boolean(civilBack);
  const hasIdPair = Boolean(idFront && idBack);
  const hasCivilPair = Boolean(civilFront && civilBack);

  if (hasIdPartial) {
    return {
      ok: false,
      message: 'يرجى إرفاق صورتي الهوية الشخصية معاً (الجهة الأمامية والجهة الخلفية).',
      state,
    };
  }
  if (hasCivilPartial) {
    return {
      ok: false,
      message: 'يرجى إرفاق صورتي إخراج القيد معاً (الجهة الأمامية والجهة الخلفية).',
      state,
    };
  }
  if (!hasIdPair && !hasCivilPair) {
    const docLabel =
      params.documentType === 'civil_extract' ? 'إخراج القيد' : 'الهوية الشخصية';
    return {
      ok: false,
      message: `يجب إرفاق صورة ${docLabel} من الجهة الأمامية ومن الجهة الخلفية (أو إخراج القيد) لإرسال طلب إنشاء الحساب للمراجعة.`,
      state,
    };
  }

  if (hasIdPair && idFront === idBack) {
    const alerted = recordSecurityAlert(
      state,
      {
        type: 'محاولة تزوير',
        email: normalizedEmail,
        details: 'محاولة إرفاق نفس الصورة للجهة الأمامية والخلفية لوثيقة الهوية الشخصية أثناء إنشاء الحساب.',
      },
      now
    );
    return {
      ok: false,
      message:
        'اشتباه تزوير: لا يمكن رفع نفس الصورة للجهة الأمامية والخلفية لوثيقة الهوية الشخصية. تم إعلام الإدارة فوراً.',
      state: alerted,
    };
  }

  if (hasCivilPair && civilFront === civilBack) {
    const alerted = recordSecurityAlert(
      state,
      {
        type: 'محاولة تزوير',
        email: normalizedEmail,
        details: 'محاولة إرفاق نفس الصورة للجهة الأمامية والخلفية لوثيقة إخراج القيد أثناء إنشاء الحساب.',
      },
      now
    );
    return {
      ok: false,
      message:
        'اشتباه تزوير: لا يمكن رفع نفس الصورة للجهة الأمامية والخلفية لوثيقة إخراج القيد. تم إعلام الإدارة فوراً.',
      state: alerted,
    };
  }

  return { ok: true, state };
}

/**
 * Validates initial registration credentials: Email + Password + 6-digit Recovery Security Code (zero phone).
 */
export function validateRegistrationFields(
  state: WalletStoreState,
  params: {
    email: string;
    password: string;
    confirmPassword: string;
    recoverySecurityCode: string;
  },
  now: Date = new Date()
): ActionResult {
  const normalized = normalizeEmail(params.email);

  if (
    !normalized ||
    !normalized.includes('@') ||
    params.password.length < 8 ||
    params.password !== params.confirmPassword
  ) {
    const alerted = recordSecurityAlert(
      state,
      {
        type: 'نقص بيانات',
        email: normalized,
        details: 'محاولة إنشاء حساب ببيانات بريد إلكتروني أو كلمة سر غير مكتملة أو غير مطابقة.',
      },
      now
    );
    return {
      ok: false,
      message: 'تحقق من صحة البريد الإلكتروني، واجعل كلمة السر 8 أحرف على الأقل وتطابق التأكيد.',
      state: alerted,
    };
  }

  if (!validateRecoveryCodeFormat(params.recoverySecurityCode)) {
    return {
      ok: false,
      message: 'يرجى اختيار رمز أمان مكوّن من 6 أرقام بالضبط لاستعادة الحساب عند نسيان كلمة السر.',
      state,
    };
  }

  if (state.accounts[normalized] || normalized === OWNER_EMAIL) {
    const alerted = recordSecurityAlert(
      state,
      {
        type: 'محاولة انتحال',
        email: normalized,
        details: 'محاولة إنشاء حساب باستخدام بريد إلكتروني مسجل مسبقاً.',
      },
      now
    );
    return { ok: false, message: 'هذا البريد مسجل مسبقاً ولا يمكن استخدامه مجدداً.', state: alerted };
  }

  const existingActiveOrPending = state.registrationRequests.find(
    (req) =>
      req.email === normalized &&
      (req.status === 'قيد المراجعة' || req.status === 'مقبول')
  );
  if (existingActiveOrPending) {
    return {
      ok: false,
      message:
        existingActiveOrPending.status === 'مقبول'
          ? 'هذا البريد مسجل ومفعّل مسبقاً ولا يمكن إنشاء حساب جديد عليه.'
          : 'يوجد طلب إنشاء حساب قيد المراجعة بالفعل لهذا البريد الإلكتروني. يرجى انتظار موافقة الإدارة.',
      state,
    };
  }

  return { ok: true, state };
}

/**
 * Submits a new account registration request to management for manual review.
 * Automatic verification is permanently disabled; no account is created or activated
 * until an authorized Admin or Owner explicitly approves the request.
 */
export function submitRegistrationRequest(
  state: WalletStoreState,
  params: {
    email: string;
    password: string;
    onboarding: OnboardingPayload;
  },
  now: Date = new Date()
): ActionResult {
  const normalized = normalizeEmail(params.email);
  if (state.accounts[normalized] || normalized === OWNER_EMAIL) {
    return { ok: false, message: 'هذا البريد مسجل مسبقاً', state };
  }

  const existingActiveOrPending = state.registrationRequests.find(
    (req) =>
      req.email === normalized &&
      (req.status === 'قيد المراجعة' || req.status === 'مقبول')
  );
  if (existingActiveOrPending) {
    return {
      ok: false,
      message:
        existingActiveOrPending.status === 'مقبول'
          ? 'هذا البريد مسجل مسبقاً ولا يمكن إعادة التسجيل عليه.'
          : 'طلب إنشاء حسابك قيد المراجعة بالفعل من قبل الإدارة، وسيتم تفعيله بعد الموافقة عليه.',
      state,
    };
  }

  if (params.password.length < 8) {
    return {
      ok: false,
      message: 'اجعل كلمة السر 8 أحرف على الأقل',
      state,
    };
  }

  const validRecoveryCode = validateRecoveryCodeFormat(params.onboarding.recoverySecurityCode);
  if (!validRecoveryCode) {
    return {
      ok: false,
      message: 'يرجى تحديد رمز أمان صحيح مكوّن من 6 أرقام لاستعادة الحساب.',
      state,
    };
  }

  const step1 = validateOnboardingStep1(
    state,
    {
      email: normalized,
      firstName: params.onboarding.firstName,
      fatherName: params.onboarding.fatherName,
      surname: params.onboarding.surname,
      motherName: params.onboarding.motherName,
      birthDate: params.onboarding.birthDate,
      gender: params.onboarding.gender,
    },
    now
  );
  if (!step1.ok) return step1;

  const docType: VerificationDocumentType =
    params.onboarding.documentType === 'civil_extract' ? 'civil_extract' : 'id_card';

  const step2 = validateOnboardingStep2(
    state,
    {
      email: normalized,
      city: params.onboarding.city,
      nationalNumber: params.onboarding.nationalNumber,
      documentType: docType,
      idFrontImage: params.onboarding.idFrontImage,
      idBackImage: params.onboarding.idBackImage,
      civilExtractFrontImage: params.onboarding.civilExtractFrontImage,
      civilExtractBackImage: params.onboarding.civilExtractBackImage,
    },
    now
  );
  if (!step2.ok) return step2;

  const fullName = [
    params.onboarding.firstName.trim(),
    params.onboarding.fatherName.trim(),
    params.onboarding.surname.trim(),
  ]
    .filter(Boolean)
    .join(' ');

  const cleanNational = normalizeLocalizedDigits(params.onboarding.nationalNumber).replace(/\D/g, '');
  const salt = randomHexBytes(16);
  const recoveryCodeSalt = randomHexBytes(16);
  const nowIso = params.onboarding.createdAt || now.toISOString();

  const idFront = (params.onboarding.idFrontImage || '').trim() || undefined;
  const idBack = (params.onboarding.idBackImage || '').trim() || undefined;
  const civilFront = (params.onboarding.civilExtractFrontImage || '').trim() || undefined;
  const civilBack = (params.onboarding.civilExtractBackImage || '').trim() || undefined;

  const effectiveDocType: VerificationDocumentType =
    idFront && idBack ? 'id_card' : 'civil_extract';

  const request: PendingRegistrationRequest = {
    id: makeId(now),
    email: normalized,
    displayName: fullName,
    salt,
    passwordHash: hashPassword(params.password, salt),
    recoveryCodeSalt,
    recoveryCodeHash: hashPassword(validRecoveryCode, recoveryCodeSalt),
    profile: {
      firstName: params.onboarding.firstName.trim(),
      fatherName: params.onboarding.fatherName.trim(),
      surname: params.onboarding.surname.trim(),
      motherName: params.onboarding.motherName.trim(),
      fullName,
      birthDate: params.onboarding.birthDate.trim(),
      gender: params.onboarding.gender || 'ذكر',
      city: params.onboarding.city.trim(),
      birthPlace: params.onboarding.city.trim(),
      nationalNumber: cleanNational,
      documentType: effectiveDocType,
      idFrontImage: idFront,
      idBackImage: idBack,
      civilExtractFrontImage: civilFront,
      civilExtractBackImage: civilBack,
      updatedAt: nowIso,
    },
    status: 'قيد المراجعة',
    createdAt: nowIso,
  };

  const mgmtNotices: WalletNotice[] = getManagementEmails(state).map((email, idx) => ({
    id: makeId(new Date(now.getTime() + idx + 1)),
    email,
    title: 'طلب إنشاء حساب جديد قيد المراجعة',
    message: `قدّم ${fullName} (${normalized}) طلب إنشاء حساب جديد مع صور الوثائق بانتظار المراجعة والموافقة من الإدارة.`,
    createdAt: nowIso,
    read: false,
  }));

  return {
    ok: true,
    message:
      'تم إرسال طلب إنشاء حسابك إلى الإدارة بنجاح. حسابك الآن قيد المراجعة وسيتم تفعيله فور الموافقة عليه.',
    state: {
      ...state,
      registrationRequests: [request, ...state.registrationRequests],
      notices: [...mgmtNotices, ...state.notices],
    },
  };
}

/**
 * Approves a pending registration request and activates the user's wallet account.
 * Strictly requires Owner or Admin privileges.
 */
export function approveRegistrationRequest(
  state: WalletStoreState,
  requestId: string,
  now: Date = new Date()
): ActionResult {
  if (!canModerateUser(state)) {
    return {
      ok: false,
      message: 'ليست لديك صلاحية الموافقة على طلبات إنشاء الحسابات.',
      state,
    };
  }
  const reviewer = getCurrentUser(state);
  const request = state.registrationRequests.find((r) => r.id === requestId);
  if (!request) {
    return { ok: false, message: 'طلب إنشاء الحساب غير موجود.', state };
  }
  if (request.status !== 'قيد المراجعة') {
    return { ok: false, message: 'تمت معالجة هذا الطلب مسبقاً.', state };
  }
  if (state.accounts[request.email] || request.email === OWNER_EMAIL) {
    return { ok: false, message: 'هذا البريد الإلكتروني مفعّل مسبقاً في النظام.', state };
  }

  const nowIso = now.toISOString();
  const walletNumber = generateUniqueWalletNumber(state.accounts);

  const account: WalletAccount = {
    email: request.email,
    displayName: request.displayName,
    walletNumber,
    role: 'user',
    verified: true,
    onboardingCompleted: true,
    balance: 0,
    salt: request.salt,
    passwordHash: request.passwordHash,
    recoveryCodeSalt: request.recoveryCodeSalt,
    recoveryCodeHash: request.recoveryCodeHash,
    blocked: false,
    identityStatus: 'حساب موثّق',
    profile: {
      ...request.profile,
      updatedAt: nowIso,
    },
    createdAt: nowIso,
  };

  const welcomeNotice: WalletNotice = {
    id: makeId(now),
    email: request.email,
    title: 'تمت الموافقة وتوثيق حسابك',
    message: `أهلاً بك في سوريا كاش. تمت مراجعة بياناتك ووثائقك والموافقة عليها من الإدارة، وتم تفعيل وتوثيق حسابك تلقائياً برقم محفظة ${walletNumber}.`,
    createdAt: nowIso,
    read: false,
  };

  return {
    ok: true,
    message: `تمت الموافقة على طلب ${request.displayName} وتفعيل وتوثيق حسابه تلقائياً برقم محفظة ${walletNumber}.`,
    state: {
      ...state,
      accounts: {
        ...state.accounts,
        [request.email]: account,
      },
      registrationRequests: state.registrationRequests.map((r) =>
        r.id === requestId
          ? {
              ...r,
              status: 'مقبول',
              reviewedBy: reviewer?.displayName || 'الإدارة',
              reviewedAt: nowIso,
            }
          : r
      ),
      notices: [welcomeNotice, ...state.notices],
    },
  };
}

/**
 * Rejects a pending registration request without creating or activating any account.
 * Strictly requires Owner or Admin privileges.
 */
export function rejectRegistrationRequest(
  state: WalletStoreState,
  requestId: string,
  reason?: string,
  now: Date = new Date()
): ActionResult {
  if (!canModerateUser(state)) {
    return {
      ok: false,
      message: 'ليست لديك صلاحية رفض طلبات إنشاء الحسابات.',
      state,
    };
  }
  const reviewer = getCurrentUser(state);
  const request = state.registrationRequests.find((r) => r.id === requestId);
  if (!request) {
    return { ok: false, message: 'طلب إنشاء الحساب غير موجود.', state };
  }
  if (request.status !== 'قيد المراجعة') {
    return { ok: false, message: 'تمت معالجة هذا الطلب مسبقاً.', state };
  }

  const nowIso = now.toISOString();
  const trimmedReason = (reason || '').trim();

  return {
    ok: true,
    message: `تم رفض طلب إنشاء حساب ${request.displayName}.`,
    state: {
      ...state,
      registrationRequests: state.registrationRequests.map((r) =>
        r.id === requestId
          ? {
              ...r,
              status: 'مرفوض',
              rejectionReason: trimmedReason || undefined,
              reviewedBy: reviewer?.displayName || 'الإدارة',
              reviewedAt: nowIso,
            }
          : r
      ),
    },
  };
}

export function getPendingRegistrationRequests(
  state: WalletStoreState
): PendingRegistrationRequest[] {
  return state.registrationRequests.filter((r) => r.status === 'قيد المراجعة');
}

export interface CloudRegistrationRecord {
  id: string;
  requesterUid?: string;
  email: string;
  displayName: string;
  nationalNumber: string;
  city: string;
  birthDate: string;
  gender: 'ذكر' | 'أنثى';
  documentType: VerificationDocumentType;
  hasIdDocuments: boolean;
  hasCivilDocuments: boolean;
  salt: string;
  passwordHash: string;
  recoveryCodeSalt: string;
  recoveryCodeHash: string;
  status: RegistrationRequestStatus;
  rejectionReason?: string;
  reviewedBy?: string;
  walletNumber?: string;
  createdAt: string;
}

export interface CloudWalletAccountRecord {
  accountKey: string;
  ownerUid: string;
  email: string;
  displayName: string;
  walletNumber: string;
  role: AccountRole;
  verified: boolean;
  blocked: boolean;
  balance: number;
  salt: string;
  passwordHash: string;
  recoveryCodeSalt?: string;
  recoveryCodeHash?: string;
  nationalNumber?: string;
  city?: string;
  birthDate?: string;
  gender?: 'ذكر' | 'أنثى';
  createdAt: string;
  updatedAt: string;
}

export interface CloudWalletTxRecord {
  id: string;
  walletNumber: string;
  title: string;
  details: string;
  amount: number;
  incoming: boolean;
  status: string;
  createdAt: string;
}

/**
 * Merges registration requests fetched from Firestore into local state.
 * - Brings first-time user requests into the Owner/Admin panel across devices.
 * - Preserves local document preview images when already present on the same device.
 * - Activates newly approved accounts on the user's device once the Owner approves remotely.
 */
export function mergeCloudRegistrationRequests(
  state: WalletStoreState,
  cloudRequests: CloudRegistrationRecord[]
): WalletStoreState {
  if (cloudRequests.length === 0) return state;

  let changed = false;
  let nextAccounts = { ...state.accounts };
  const byId = new Map<string, PendingRegistrationRequest>();
  for (const localReq of state.registrationRequests) {
    byId.set(localReq.id, localReq);
  }

  for (const cloudReq of cloudRequests) {
    const normalizedEmail = normalizeEmail(cloudReq.email);
    if (!normalizedEmail || normalizedEmail === OWNER_EMAIL) continue;

    const existing = byId.get(cloudReq.id);
    if (!existing) {
      const localSameEmail = state.registrationRequests.find(
        (r) => r.email === normalizedEmail
      );
      const mergedReq: PendingRegistrationRequest = {
        id: cloudReq.id,
        requesterUid: cloudReq.requesterUid,
        email: normalizedEmail,
        displayName: cloudReq.displayName,
        salt: cloudReq.salt,
        passwordHash: cloudReq.passwordHash,
        recoveryCodeSalt: cloudReq.recoveryCodeSalt,
        recoveryCodeHash: cloudReq.recoveryCodeHash,
        profile: {
          ...(localSameEmail?.profile ?? {}),
          fullName: cloudReq.displayName,
          nationalNumber: cloudReq.nationalNumber,
          city: cloudReq.city,
          birthPlace: cloudReq.city,
          birthDate: cloudReq.birthDate,
          gender: cloudReq.gender,
          documentType: cloudReq.documentType,
        },
        status: cloudReq.status,
        rejectionReason: cloudReq.rejectionReason || undefined,
        reviewedBy: cloudReq.reviewedBy || undefined,
        createdAt: cloudReq.createdAt || new Date().toISOString(),
      };
      byId.set(cloudReq.id, mergedReq);
      changed = true;
    } else if (
      (cloudReq.status !== 'قيد المراجعة' && existing.status === 'قيد المراجعة') ||
      (cloudReq.requesterUid && !existing.requesterUid)
    ) {
      byId.set(cloudReq.id, {
        ...existing,
        requesterUid: cloudReq.requesterUid || existing.requesterUid,
        status:
          cloudReq.status !== 'قيد المراجعة' && existing.status === 'قيد المراجعة'
            ? cloudReq.status
            : existing.status,
        rejectionReason: cloudReq.rejectionReason || existing.rejectionReason,
        reviewedBy: cloudReq.reviewedBy || existing.reviewedBy,
      });
      changed = true;
    }

    if (cloudReq.status === 'مقبول') {
      const existingApprovedAccount = nextAccounts[normalizedEmail];
      if (!existingApprovedAccount) {
        const walletNumber =
          cloudReq.walletNumber && /^SC-[A-Z0-9\-]{4,24}$/.test(cloudReq.walletNumber)
            ? cloudReq.walletNumber
            : generateUniqueWalletNumber(nextAccounts);
        const localReq = byId.get(cloudReq.id);
        nextAccounts = {
          ...nextAccounts,
          [normalizedEmail]: {
            email: normalizedEmail,
            displayName: cloudReq.displayName,
            walletNumber,
            role: 'user',
            verified: true,
            onboardingCompleted: true,
            balance: 0,
            salt: cloudReq.salt,
            passwordHash: cloudReq.passwordHash,
            recoveryCodeSalt: cloudReq.recoveryCodeSalt,
            recoveryCodeHash: cloudReq.recoveryCodeHash,
            blocked: false,
            identityStatus: 'حساب موثّق',
            profile: localReq?.profile ?? {
              fullName: cloudReq.displayName,
              nationalNumber: cloudReq.nationalNumber,
              city: cloudReq.city,
              birthDate: cloudReq.birthDate,
              gender: cloudReq.gender,
              documentType: cloudReq.documentType,
            },
            createdAt: cloudReq.createdAt || new Date().toISOString(),
          },
        };
        changed = true;
      } else if (
        !existingApprovedAccount.verified ||
        existingApprovedAccount.identityStatus !== 'حساب موثّق'
      ) {
        nextAccounts = {
          ...nextAccounts,
          [normalizedEmail]: {
            ...existingApprovedAccount,
            verified: true,
            identityStatus: 'حساب موثّق',
          },
        };
        changed = true;
      }
    }
  }

  if (!changed) return state;

  const mergedList = Array.from(byId.values()).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  return {
    ...state,
    accounts: nextAccounts,
    registrationRequests: mergedList,
  };
}

/**
 * Hydrates persistent email-bound wallet accounts and exact balances from Firestore
 * so browser data wipes, updates, or reinstalls never reset funds or allow duplicate email registration.
 */
export function mergeCloudWalletAccounts(
  state: WalletStoreState,
  cloudAccounts: CloudWalletAccountRecord[]
): WalletStoreState {
  if (cloudAccounts.length === 0) return state;

  let changed = false;
  const nextAccounts = { ...state.accounts };

  for (const cloud of cloudAccounts) {
    const email = normalizeEmail(cloud.email);
    if (!email || !email.includes('@')) continue;

    const existing = nextAccounts[email];
    const safeBalance =
      typeof cloud.balance === 'number' && Number.isFinite(cloud.balance) && cloud.balance >= 0
        ? Math.trunc(cloud.balance)
        : 0;
    const cloudUpdatedMs = Date.parse(cloud.updatedAt || cloud.createdAt || '') || 0;
    const localUpdatedMs = existing
      ? Date.parse(existing.profile?.updatedAt || existing.createdAt || '') || 0
      : -1;
    const isFreshDefaultOwner =
      existing?.email === OWNER_EMAIL &&
      !existing.profile?.updatedAt &&
      safeBalance !== existing.balance;

    const isApprovedInRequests = state.registrationRequests.some(
      (r) => r.email === email && r.status === 'مقبول'
    );
    const resolvedVerified =
      email === OWNER_EMAIL ||
      Boolean(cloud.verified) ||
      isApprovedInRequests ||
      Boolean(existing?.verified);

    if (!existing) {
      nextAccounts[email] = {
        email,
        displayName: cloud.displayName || email.split('@')[0],
        walletNumber: cloud.walletNumber,
        role: email === OWNER_EMAIL ? 'owner' : cloud.role,
        verified: resolvedVerified,
        onboardingCompleted: true,
        balance: safeBalance,
        salt: cloud.salt,
        passwordHash: cloud.passwordHash,
        recoveryCodeSalt: cloud.recoveryCodeSalt || undefined,
        recoveryCodeHash: cloud.recoveryCodeHash || undefined,
        blocked: Boolean(cloud.blocked),
        identityStatus: resolvedVerified ? 'حساب موثّق' : 'قيد المراجعة',
        profile: {
          fullName: cloud.displayName,
          nationalNumber: cloud.nationalNumber || undefined,
          city: cloud.city || undefined,
          birthPlace: cloud.city || undefined,
          birthDate: cloud.birthDate || undefined,
          gender: cloud.gender,
          updatedAt: cloud.updatedAt || cloud.createdAt,
        },
        createdAt: cloud.createdAt || new Date().toISOString(),
      };
      changed = true;
    } else if (cloudUpdatedMs > localUpdatedMs || isFreshDefaultOwner) {
      const nextRole = email === OWNER_EMAIL ? 'owner' : cloud.role;
      nextAccounts[email] = {
        ...existing,
        displayName: cloud.displayName || existing.displayName,
        walletNumber: cloud.walletNumber || existing.walletNumber,
        role: nextRole,
        verified: resolvedVerified,
        blocked: Boolean(cloud.blocked),
        balance: safeBalance,
        salt: cloud.salt || existing.salt,
        passwordHash: cloud.passwordHash || existing.passwordHash,
        recoveryCodeSalt: cloud.recoveryCodeSalt || existing.recoveryCodeSalt,
        recoveryCodeHash: cloud.recoveryCodeHash || existing.recoveryCodeHash,
        identityStatus: resolvedVerified ? 'حساب موثّق' : existing.identityStatus,
        profile: {
          ...existing.profile,
          fullName: cloud.displayName || existing.profile?.fullName,
          nationalNumber: cloud.nationalNumber || existing.profile?.nationalNumber,
          city: cloud.city || existing.profile?.city,
          birthDate: cloud.birthDate || existing.profile?.birthDate,
          gender: cloud.gender || existing.profile?.gender,
          updatedAt: cloud.updatedAt || existing.profile?.updatedAt,
        },
      };
      changed = true;
    }
  }

  if (!changed) return state;

  let nextCurrentEmail = state.currentEmail;
  if (nextCurrentEmail && nextAccounts[nextCurrentEmail]?.blocked) {
    nextCurrentEmail = null;
  }

  return {
    ...state,
    accounts: nextAccounts,
    currentEmail: nextCurrentEmail,
  };
}

/**
 * Merges persistent transaction ledger records restored from Firestore without duplicates.
 */
export function mergeCloudWalletTransactions(
  state: WalletStoreState,
  cloudTxs: CloudWalletTxRecord[]
): WalletStoreState {
  if (cloudTxs.length === 0) return state;

  const byId = new Map<string, WalletTransaction>();
  for (const localTx of state.transactions) {
    byId.set(localTx.id, localTx);
  }

  let changed = false;
  for (const cloudTx of cloudTxs) {
    if (!cloudTx.id || byId.has(cloudTx.id)) continue;
    byId.set(cloudTx.id, {
      id: cloudTx.id,
      walletNumber: cloudTx.walletNumber,
      title: cloudTx.title,
      details: cloudTx.details,
      amount: cloudTx.amount,
      incoming: Boolean(cloudTx.incoming),
      createdAt: cloudTx.createdAt,
      status: cloudTx.status || 'مكتملة',
    });
    changed = true;
  }

  if (!changed) return state;

  const sorted = Array.from(byId.values()).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  return {
    ...state,
    transactions: sorted,
  };
}

/**
 * Merges state updates persisted from another browser tab while keeping
 * the active tab's signed-in session (`currentEmail`) intact.
 */
export function mergeCrossTabWalletState(
  currentState: WalletStoreState,
  incomingState: WalletStoreState
): WalletStoreState {
  const preservedEmail =
    currentState.currentEmail &&
    incomingState.accounts[currentState.currentEmail] &&
    !incomingState.accounts[currentState.currentEmail].blocked
      ? currentState.currentEmail
      : currentState.currentEmail && currentState.accounts[currentState.currentEmail]
      ? currentState.currentEmail
      : null;

  return {
    ...incomingState,
    currentEmail: preservedEmail,
  };
}

/**
 * Automatic recovery is permanently disabled (Rules 3-4, 21-24).
 * Security codes are treated strictly like passwords and verified only by Management.
 */
export function verifyRecoverySecurityCode(
  state: WalletStoreState,
  _params: { email: string; securityCode: string },
  _now: Date = new Date()
): RecoveryCodeCheckResult {
  return {
    ok: false,
    valid: false,
    message:
      'تم إلغاء التحقق الآلي من رمز الأمان. يجب إدخال الرمز يدوياً وإرسال طلب استعادة الحساب ليقوم فريق الإدارة بمطابقته واستعادة الحساب.',
    state,
  };
}

/**
 * Automatic user password reset is disabled (Rules 3-4, 21-24).
 */
export function resetPasswordWithSecurityCode(
  state: WalletStoreState,
  _params: { email: string; securityCode: string; newPassword: string },
  _now: Date = new Date()
): ActionResult {
  return {
    ok: false,
    message:
      'استعادة الحساب تتم من قبل فريق الإدارة فقط بعد التحقق من مطابقة رمز الأمان المحفوظ لديهم، ولا تتم بشكل آلي.',
    state,
  };
}

/**
 * Submits a manual account recovery request to Management (Rules 1-4 & 21-24).
 * The user manually enters their 6-digit security code (treated like a password)
 * and requested new password. Never auto-resets or leaks whether the code matched.
 */
export function submitAccountRecoveryRequest(
  state: WalletStoreState,
  params: {
    email: string;
    securityCode: string;
    requestedNewPassword: string;
  },
  now: Date = new Date()
): ActionResult {
  const normalized = normalizeEmail(params.email);
  if (!normalized || !normalized.includes('@')) {
    return {
      ok: false,
      message: 'يرجى إدخال البريد الإلكتروني الصحيح المرتبط بالحساب.',
      state,
    };
  }

  const validCode = validateRecoveryCodeFormat(params.securityCode);
  if (!validCode) {
    return {
      ok: false,
      message: 'يرجى إدخال رمز الأمان يدوياً (6 أرقام بالضبط).',
      state,
    };
  }

  if (params.requestedNewPassword.length < 8) {
    return {
      ok: false,
      message: 'يرجى اختيار كلمة سر جديدة مقترحة لا تقل عن 8 أحرف.',
      state,
    };
  }

  const account = state.accounts[normalized];
  const nowIso = now.toISOString();

  // Never expose Owner existence or allow recovering Owner account through user form.
  if (!account || account.role === 'owner' || account.blocked) {
    const alerted = recordSecurityAlert(
      state,
      {
        type: 'دخول مرفوض',
        email: normalized,
        details: 'محاولة إرسال طلب استعادة حساب لبريد غير مؤهل أو محمي.',
      },
      now
    );
    return {
      ok: true,
      message:
        'تم استلام طلب استعادة الحساب وإحالته إلى فريق الإدارة لمراجعة البيانات ومطابقة رمز الأمان المحفوظ لديهم.',
      state: alerted,
    };
  }

  const codeMatchesSaved = Boolean(
    account.recoveryCodeSalt &&
      account.recoveryCodeHash &&
      hashPassword(validCode, account.recoveryCodeSalt) === account.recoveryCodeHash
  );

  const requestedPasswordSalt = randomHexBytes(16);
  const requestedPasswordHash = hashPassword(
    params.requestedNewPassword,
    requestedPasswordSalt
  );
  const submittedCodeHash = sha256Hex(`${makeId(now)}:${validCode}`);

  const req: AccountRecoveryRequest = {
    id: makeId(now),
    email: account.email,
    displayName: account.displayName,
    walletNumber: account.walletNumber,
    submittedCodeHash,
    codeVerifiedByMatch: codeMatchesSaved,
    requestedPasswordSalt,
    requestedPasswordHash,
    status: 'قيد المراجعة',
    createdAt: nowIso,
  };

  const mgmtNotices: WalletNotice[] = getManagementEmails(state).map((email, idx) => ({
    id: makeId(new Date(now.getTime() + idx + 1)),
    email,
    title: 'طلب استعادة حساب جديد للمراجعة',
    message: `قدّم ${account.displayName} (${account.email}) طلب استعادة حساب. حالة مطابقة رمز الأمان: ${
      codeMatchesSaved ? 'مطابق للرمز المحفوظ' : 'غير مطابق للرمز المحفوظ'
    }.`,
    createdAt: nowIso,
    read: false,
  }));

  let nextState: WalletStoreState = {
    ...state,
    recoveryRequests: [req, ...state.recoveryRequests],
    notices: [...mgmtNotices, ...state.notices],
  };

  if (!codeMatchesSaved) {
    nextState = recordSecurityAlert(
      nextState,
      {
        type: 'دخول مرفوض',
        email: account.email,
        details: 'طلب استعادة حساب برمز أمان غير مطابق للرمز المحفوظ لدى الإدارة.',
      },
      now
    );
  }

  return {
    ok: true,
    message:
      'تم إرسال طلب استعادة حسابك إلى فريق الإدارة. سيتم التحقق من مطابقة رمز الأمان واستعادة الحساب من قبل الإدارة فقط.',
    state: nextState,
  };
}

/**
 * Admin-only account recovery execution (Rules 3-4 & 23-24).
 * Strictly blocks recovery unless the user-submitted security code matches
 * the saved security code record held by Management.
 */
export function approveAccountRecoveryByAdmin(
  state: WalletStoreState,
  params: {
    requestId: string;
    overrideNewPassword?: string;
  },
  now: Date = new Date()
): ActionResult {
  if (!canModerateUser(state)) {
    return {
      ok: false,
      message: 'استعادة الحسابات متاحة لفريق الإدارة والمالك فقط.',
      state,
    };
  }

  const reviewer = getCurrentUser(state);
  const req = state.recoveryRequests.find((r) => r.id === params.requestId);
  if (!req) {
    return { ok: false, message: 'طلب الاستعادة غير موجود.', state };
  }
  if (req.status !== 'قيد المراجعة') {
    return { ok: false, message: 'تمت معالجة طلب الاستعادة هذا مسبقاً.', state };
  }

  if (!req.codeVerifiedByMatch) {
    const alerted = recordSecurityAlert(
      state,
      {
        type: 'دخول مرفوض',
        email: req.email,
        details: 'تم منع استعادة الحساب لأن رمز الأمان المدخل غير مطابق للرمز المحفوظ لدى الإدارة.',
      },
      now
    );
    return {
      ok: false,
      message:
        'تعذر استعادة الحساب: رمز الأمان المدخل من المستخدم غير مطابق للرمز المحفوظ لدى الإدارة.',
      state: alerted,
    };
  }

  const account = state.accounts[req.email];
  if (!account || account.role === 'owner') {
    return { ok: false, message: 'تعذر العثور على الحساب المطلوب استعادته.', state };
  }

  let nextSalt = req.requestedPasswordSalt;
  let nextPasswordHash = req.requestedPasswordHash;
  if (params.overrideNewPassword && params.overrideNewPassword.trim().length > 0) {
    if (params.overrideNewPassword.length < 8) {
      return {
        ok: false,
        message: 'كلمة السر البديلة التي يحددها الإداري يجب أن تكون 8 أحرف على الأقل.',
        state,
      };
    }
    nextSalt = randomHexBytes(16);
    nextPasswordHash = hashPassword(params.overrideNewPassword, nextSalt);
  }

  const nowIso = now.toISOString();
  const userNotice: WalletNotice = {
    id: makeId(now),
    email: account.email,
    title: 'تمت استعادة حسابك من قبل الإدارة',
    message:
      'تمت مطابقة رمز الأمان بنجاح وتحديث كلمة السر لحسابك من قبل فريق الإدارة. يمكنك تسجيل الدخول الآن.',
    createdAt: nowIso,
    read: false,
  };

  return {
    ok: true,
    message: `تمت استعادة حساب ${account.displayName} بنجاح بعد التأكد من مطابقة رمز الأمان.`,
    state: {
      ...state,
      accounts: {
        ...state.accounts,
        [account.email]: {
          ...account,
          salt: nextSalt,
          passwordHash: nextPasswordHash,
          profile: {
            ...account.profile,
            updatedAt: nowIso,
          },
        },
      },
      recoveryRequests: state.recoveryRequests.map((r) =>
        r.id === req.id
          ? {
              ...r,
              status: 'تمت الاستعادة',
              reviewedBy: reviewer?.displayName || 'فريق الإدارة',
              reviewedAt: nowIso,
            }
          : r
      ),
      notices: [userNotice, ...state.notices],
    },
  };
}

export function rejectAccountRecoveryByAdmin(
  state: WalletStoreState,
  params: { requestId: string; reason?: string },
  now: Date = new Date()
): ActionResult {
  if (!canModerateUser(state)) {
    return {
      ok: false,
      message: 'رفض طلبات الاستعادة متاح لفريق الإدارة والمالك فقط.',
      state,
    };
  }
  const reviewer = getCurrentUser(state);
  const req = state.recoveryRequests.find((r) => r.id === params.requestId);
  if (!req) {
    return { ok: false, message: 'طلب الاستعادة غير موجود.', state };
  }
  if (req.status !== 'قيد المراجعة') {
    return { ok: false, message: 'تمت معالجة هذا الطلب مسبقاً.', state };
  }

  const nowIso = now.toISOString();
  return {
    ok: true,
    message: `تم رفض طلب استعادة الحساب الخاص بـ ${req.displayName}.`,
    state: {
      ...state,
      recoveryRequests: state.recoveryRequests.map((r) =>
        r.id === req.id
          ? {
              ...r,
              status: 'مرفوض',
              rejectionReason: (params.reason || '').trim() || 'عدم مطابقة رمز الأمان أو البيانات',
              reviewedBy: reviewer?.displayName || 'فريق الإدارة',
              reviewedAt: nowIso,
            }
          : r
      ),
    },
  };
}

// -----------------------------------------------------------------------------
// Direct Two-Way Chat Between Management Team & Users (Rules 5-7)
// -----------------------------------------------------------------------------

export function sendDirectAdminMessage(
  state: WalletStoreState,
  params: {
    targetEmail: string;
    text: string;
    isDocumentRequest?: boolean;
    attachmentDataUrl?: string;
    attachmentName?: string;
  },
  now: Date = new Date()
): ActionResult {
  if (!canModerateUser(state)) {
    return {
      ok: false,
      message: 'مراسلة المستخدمين وطلب الوثائق متاح لفريق الإدارة فقط.',
      state,
    };
  }

  const normalized = normalizeEmail(params.targetEmail);
  const target = state.accounts[normalized];
  if (!target || target.role === 'owner') {
    return { ok: false, message: 'يرجى اختيار حساب مستخدم صالح للمراسلة.', state };
  }

  const text = params.text.trim();
  if (!text && !params.attachmentDataUrl) {
    return { ok: false, message: 'اكتب نص الرسالة أو أرفق صورة قبل الإرسال.', state };
  }

  const nowIso = now.toISOString();
  const isDocReq = Boolean(params.isDocumentRequest);
  const msg: DirectAdminMessage = {
    id: makeId(now),
    threadUserEmail: target.email,
    senderRole: 'admin',
    // Preserve Owner privacy: never reveal Owner identity/email in user-facing chats.
    senderName: 'فريق الإدارة — سوريا كاش',
    text: text || 'مرفق من فريق الإدارة',
    isDocumentRequest: isDocReq,
    attachmentDataUrl: params.attachmentDataUrl || undefined,
    attachmentName: params.attachmentName || undefined,
    createdAt: nowIso,
    readByUser: false,
    readByAdmin: true,
  };

  const userNotice: WalletNotice = {
    id: makeId(new Date(now.getTime() + 1)),
    email: target.email,
    title: isDocReq ? 'طلب وثائق ومستلزمات من الإدارة' : 'رسالة مباشرة جديدة من الإدارة',
    message: msg.text.slice(0, 140),
    createdAt: nowIso,
    read: false,
  };

  return {
    ok: true,
    message: isDocReq
      ? `تم إرسال طلب الوثائق إلى ${target.displayName} بنجاح.`
      : `تم إرسال الرسالة إلى ${target.displayName} بنجاح.`,
    state: {
      ...state,
      directMessages: [...state.directMessages, msg],
      notices: [userNotice, ...state.notices],
    },
  };
}

export function sendDirectUserReply(
  state: WalletStoreState,
  params: {
    text: string;
    attachmentDataUrl?: string;
    attachmentName?: string;
  },
  now: Date = new Date()
): ActionResult {
  const user = getCurrentUser(state);
  if (!user) {
    return { ok: false, message: 'يرجى تسجيل الدخول أولاً.', state };
  }
  if (user.role === 'owner') {
    return {
      ok: false,
      message: 'استخدم لوحة الإدارة لإرسال الرسائل المباشرة إلى حسابات المستخدمين.',
      state,
    };
  }

  const text = params.text.trim();
  if (!text && !params.attachmentDataUrl) {
    return { ok: false, message: 'اكتب ردك أو أرفق الوثيقة المطلوبة قبل الإرسال.', state };
  }

  const nowIso = now.toISOString();
  const msg: DirectAdminMessage = {
    id: makeId(now),
    threadUserEmail: user.email,
    senderRole: 'user',
    senderName: user.displayName,
    text: text || 'تم إرفاق الوثيقة المطلوبة',
    isDocumentRequest: false,
    attachmentDataUrl: params.attachmentDataUrl || undefined,
    attachmentName: params.attachmentName || undefined,
    createdAt: nowIso,
    readByUser: true,
    readByAdmin: false,
  };

  const mgmtNotices: WalletNotice[] = getManagementEmails(state).map((email, idx) => ({
    id: makeId(new Date(now.getTime() + idx + 1)),
    email,
    title: `رد مباشر من ${user.displayName}`,
    message: `${msg.text.slice(0, 120)}${params.attachmentDataUrl ? ' [مرفق وثيقة]' : ''}`,
    createdAt: nowIso,
    read: false,
  }));

  return {
    ok: true,
    message: 'تم إرسال ردك إلى فريق الإدارة بنجاح.',
    state: {
      ...state,
      directMessages: [...state.directMessages, msg],
      notices: [...mgmtNotices, ...state.notices],
    },
  };
}

export function markDirectMessagesRead(
  state: WalletStoreState,
  targetUserEmail?: string
): WalletStoreState {
  const user = getCurrentUser(state);
  if (!user) return state;

  if (canModerateUser(state) && targetUserEmail) {
    const normalized = normalizeEmail(targetUserEmail);
    return {
      ...state,
      directMessages: state.directMessages.map((m) =>
        m.threadUserEmail === normalized && m.senderRole === 'user'
          ? { ...m, readByAdmin: true }
          : m
      ),
    };
  }

  return {
    ...state,
    directMessages: state.directMessages.map((m) =>
      m.threadUserEmail === user.email && m.senderRole === 'admin'
        ? { ...m, readByUser: true }
        : m
    ),
  };
}

export function verifyCurrentPassword(
  state: WalletStoreState,
  currentPassword: string
): boolean {
  const account = getCurrentUser(state);
  if (!account) return false;
  return hashPassword(currentPassword, account.salt) === account.passwordHash;
}

export function changePasswordLocal(
  state: WalletStoreState,
  currentPassword: string,
  newPassword: string,
  now: Date = new Date()
): ActionResult {
  const account = getCurrentUser(state);
  if (!account) {
    return { ok: false, message: 'يرجى تسجيل الدخول أولاً', state };
  }
  if (hashPassword(currentPassword, account.salt) !== account.passwordHash) {
    return { ok: false, message: 'كلمة السر الحالية غير صحيحة', state };
  }
  if (newPassword.length < 8) {
    return {
      ok: false,
      message: 'تأكد من أن كلمة السر الجديدة 8 أحرف على الأقل',
      state,
    };
  }

  const salt = randomHexBytes(16);
  const passwordNotice: WalletNotice = {
    id: makeId(now),
    email: account.email,
    title: 'تحديث كلمة السر',
    message: 'تم تغيير كلمة السر لحسابك بنجاح.',
    createdAt: now.toISOString(),
    read: false,
  };

  return {
    ok: true,
    message: 'تم تغيير كلمة السر بنجاح',
    state: {
      ...state,
      accounts: {
        ...state.accounts,
        [account.email]: {
          ...account,
          salt,
          passwordHash: hashPassword(newPassword, salt),
          profile: {
            ...account.profile,
            updatedAt: now.toISOString(),
          },
        },
      },
      notices: [passwordNotice, ...state.notices],
    },
  };
}

export function updateRecoverySecurityCode(
  state: WalletStoreState,
  params: { currentPassword: string; newSecurityCode: string },
  now: Date = new Date()
): ActionResult {
  const account = getCurrentUser(state);
  if (!account) {
    return { ok: false, message: 'يرجى تسجيل الدخول أولاً', state };
  }
  if (hashPassword(params.currentPassword, account.salt) !== account.passwordHash) {
    return { ok: false, message: 'كلمة السر الحالية غير صحيحة', state };
  }
  const validCode = validateRecoveryCodeFormat(params.newSecurityCode);
  if (!validCode) {
    return {
      ok: false,
      message: 'يرجى إدخال رمز أمان جديد مكوّن من 6 أرقام بالضبط.',
      state,
    };
  }

  const recoveryCodeSalt = randomHexBytes(16);
  const notice: WalletNotice = {
    id: makeId(now),
    email: account.email,
    title: 'تحديث رمز الأمان لاستعادة الحساب',
    message: 'تم تحديث رمز الأمان الخاص باستعادة حسابك وحفظه بشكل مشفّر.',
    createdAt: now.toISOString(),
    read: false,
  };

  return {
    ok: true,
    message: 'تم حفظ رمز الأمان الجديد بنجاح',
    state: {
      ...state,
      accounts: {
        ...state.accounts,
        [account.email]: {
          ...account,
          recoveryCodeSalt,
          recoveryCodeHash: hashPassword(validCode, recoveryCodeSalt),
          profile: {
            ...account.profile,
            updatedAt: now.toISOString(),
          },
        },
      },
      notices: [notice, ...state.notices],
    },
  };
}

export function logoutAccount(state: WalletStoreState): WalletStoreState {
  return {
    ...state,
    currentEmail: null,
  };
}

// -----------------------------------------------------------------------------
// Account Verification & Saved Personal Data (Saved Inside User's Own Account)
// -----------------------------------------------------------------------------

export function saveUserIdentityProfile(
  state: WalletStoreState,
  profileUpdate: UserIdentityProfile,
  now: Date = new Date()
): ActionResult {
  const account = getCurrentUser(state);
  if (!account) {
    return { ok: false, message: 'يرجى تسجيل الدخول أولاً', state };
  }

  // Anti-impersonation: prevent using another user's national number
  if (profileUpdate.nationalNumber) {
    const cleanNat = normalizeLocalizedDigits(profileUpdate.nationalNumber).replace(/\D/g, '');
    const conflict = Object.values(state.accounts).find(
      (a) =>
        a.email !== account.email &&
        a.profile?.nationalNumber &&
        normalizeLocalizedDigits(a.profile.nationalNumber).replace(/\D/g, '') === cleanNat
    );
    if (conflict) {
      const alerted = recordSecurityAlert(
        state,
        {
          type: 'محاولة انتحال',
          email: account.email,
          attemptedName: account.displayName,
          details: `محاولة توثيق برقم وطني يعود لحساب آخر (${cleanNat}).`,
        },
        now
      );
      return {
        ok: false,
        message: 'الرقم الوطني مستخدم في حساب آخر. يُمنع انتحال الشخصيات وتم إعلام الإدارة فوراً.',
        state: alerted,
      };
    }
  }

  const nowIso = now.toISOString();

  const mergedProfile: UserIdentityProfile = {
    ...account.profile,
    ...profileUpdate,
    updatedAt: nowIso,
  };

  const fullNameComposed = [
    mergedProfile.firstName,
    mergedProfile.fatherName,
    mergedProfile.surname,
  ]
    .filter(Boolean)
    .join(' ')
    .trim();

  const nextStatus = account.verified ? 'حساب موثّق' : 'قيد المراجعة للتوثيق';

  const userNotice: WalletNotice = {
    id: makeId(now),
    email: account.email,
    title: 'تم حفظ بيانات التوثيق للمراجعة',
    message: 'تم حفظ بياناتك وصور الوثائق داخل حسابك وإرسالها إلى الإدارة للمراجعة اليدوية.',
    createdAt: nowIso,
    read: false,
  };

  const mgmtNotices: WalletNotice[] = getManagementEmails(state)
    .filter((email) => email !== account.email)
    .map((email, idx) => ({
      id: makeId(new Date(now.getTime() + idx + 1)),
      email,
      title: 'تحديث وثائق حساب للمراجعة',
      message: `قام ${account.displayName} (${account.walletNumber}) بتحديث بياناته وصور وثائقه بانتظار مراجعة الإدارة.`,
      createdAt: nowIso,
      read: false,
    }));

  return {
    ok: true,
    message: 'تم حفظ بياناتك وصور الوثائق وإرسالها للإدارة للمراجعة بنجاح.',
    state: {
      ...state,
      accounts: {
        ...state.accounts,
        [account.email]: {
          ...account,
          displayName: fullNameComposed || account.displayName,
          identityStatus: nextStatus,
          profile: mergedProfile,
        },
      },
      notices: [userNotice, ...mgmtNotices, ...state.notices],
    },
  };
}

/**
 * Verification is completely separate from Admin privileges.
 * Both Owner and Admins can grant/revoke verification without granting admin access.
 */
export function setAccountVerifiedLocal(
  state: WalletStoreState,
  email: string,
  verified: boolean,
  now: Date = new Date()
): ActionResult {
  if (!canModerateUser(state)) {
    return { ok: false, message: 'ليست لديك صلاحية توثيق الحسابات', state };
  }
  const normalized = normalizeEmail(email);
  const account = state.accounts[normalized];
  if (!account || account.role === 'owner') {
    return { ok: false, message: 'لم يتم العثور على الحساب', state };
  }

  const notice: WalletNotice = {
    id: makeId(now),
    email: normalized,
    title: verified ? 'تم توثيق حسابك' : 'تحديث حالة التوثيق',
    message: verified
      ? 'حصل حسابك على علامة التوثيق الخضراء بنجاح.'
      : 'تمت إزالة علامة التوثيق عن حسابك.',
    createdAt: now.toISOString(),
    read: false,
  };

  return {
    ok: true,
    message: verified
      ? `تم توثيق الحساب ${account.displayName} بنجاح`
      : `تم إلغاء توثيق الحساب ${account.displayName}`,
    state: {
      ...state,
      accounts: {
        ...state.accounts,
        [normalized]: {
          ...account,
          verified,
          identityStatus: verified ? 'حساب موثّق' : 'غير موثّق',
          profile: {
            ...account.profile,
            updatedAt: now.toISOString(),
          },
        },
      },
      notices: [notice, ...state.notices],
    },
  };
}

// -----------------------------------------------------------------------------
// Support Tickets (Delivered to Both Owner & Admins, With Optional Image)
// -----------------------------------------------------------------------------

export function submitSupportTicketLocal(
  state: WalletStoreState,
  params: {
    subject: string;
    message: string;
    attachmentDataUrl?: string;
    attachmentName?: string;
  },
  now: Date = new Date()
): ActionResult {
  const sender = getCurrentUser(state);
  if (!sender) {
    return { ok: false, message: 'يرجى تسجيل الدخول أولاً', state };
  }
  const subject = params.subject.trim();
  const message = params.message.trim();
  if (!subject || !message) {
    return { ok: false, message: 'أدخل موضوع الرسالة وتفاصيلها', state };
  }

  const nowIso = now.toISOString();
  const ticket: SupportTicket = {
    id: makeId(now),
    senderEmail: sender.email,
    senderName: sender.displayName,
    senderWallet: sender.walletNumber,
    subject,
    message,
    attachmentDataUrl: params.attachmentDataUrl,
    attachmentName: params.attachmentName,
    createdAt: nowIso,
    status: 'جديدة',
  };

  const mgmtNotices: WalletNotice[] = getManagementEmails(state).map((email, idx) => ({
    id: makeId(new Date(now.getTime() + idx + 1)),
    email,
    title: `رسالة دعم فني جديدة: ${subject}`,
    message: `من ${sender.displayName} (${sender.walletNumber}): ${message.slice(0, 120)}${
      params.attachmentDataUrl ? ' [مرفق صورة]' : ''
    }`,
    createdAt: nowIso,
    read: false,
  }));

  return {
    ok: true,
    message: 'تم إرسال رسالتك إلى فريق الدعم الفني والإدارة بنجاح',
    state: {
      ...state,
      supportTickets: [ticket, ...state.supportTickets],
      notices: [...mgmtNotices, ...state.notices],
    },
  };
}

/**
 * Allows visitors to reach Customer Support BEFORE logging in or creating an account.
 */
export function submitGuestSupportTicket(
  state: WalletStoreState,
  params: {
    senderName: string;
    senderEmail: string;
    subject: string;
    message: string;
    attachmentDataUrl?: string;
    attachmentName?: string;
  },
  now: Date = new Date()
): ActionResult {
  const senderName = params.senderName.trim();
  const senderEmail = normalizeEmail(params.senderEmail);
  const subject = params.subject.trim();
  const message = params.message.trim();

  if (senderName.length < 2) {
    return { ok: false, message: 'يرجى إدخال الاسم للتواصل مع الدعم الفني.', state };
  }
  if (!senderEmail || !senderEmail.includes('@')) {
    return { ok: false, message: 'يرجى إدخال بريد إلكتروني صحيح ليتمكن فريق الدعم من الرد عليك.', state };
  }
  if (!subject || !message) {
    return { ok: false, message: 'يرجى كتابة موضوع الرسالة وتفاصيل المشكلة.', state };
  }

  const nowIso = now.toISOString();
  const ticket: SupportTicket = {
    id: makeId(now),
    senderEmail,
    senderName,
    senderWallet: 'زائر قبل تسجيل الدخول',
    isGuest: true,
    subject,
    message,
    attachmentDataUrl: params.attachmentDataUrl,
    attachmentName: params.attachmentName,
    createdAt: nowIso,
    status: 'جديدة',
  };

  const mgmtNotices: WalletNotice[] = getManagementEmails(state).map((email, idx) => ({
    id: makeId(new Date(now.getTime() + idx + 1)),
    email,
    title: `رسالة دعم فني (قبل تسجيل الدخول): ${subject}`,
    message: `من ${senderName} (${senderEmail}): ${message.slice(0, 120)}${
      params.attachmentDataUrl ? ' [مرفق صورة]' : ''
    }`,
    createdAt: nowIso,
    read: false,
  }));

  return {
    ok: true,
    message: 'تم إرسال رسالتك إلى فريق الدعم الفني بنجاح. سيتم الرد على بريدك الإلكتروني قريباً.',
    state: {
      ...state,
      supportTickets: [ticket, ...state.supportTickets],
      notices: [...mgmtNotices, ...state.notices],
    },
  };
}

export function markSupportTicketReviewedLocal(
  state: WalletStoreState,
  ticketId: string
): ActionResult {
  if (!canModerateUser(state)) {
    return { ok: false, message: 'ليست لديك صلاحية مراجعة تذاكر الدعم', state };
  }
  const exists = state.supportTickets.some((t) => t.id === ticketId);
  if (!exists) {
    return { ok: false, message: 'الرسالة غير موجودة', state };
  }
  return {
    ok: true,
    message: 'تم تحديد رسالة الدعم كمراجَعة',
    state: {
      ...state,
      supportTickets: state.supportTickets.map((t) =>
        t.id === ticketId ? { ...t, status: 'تمت المراجعة' } : t
      ),
    },
  };
}

// -----------------------------------------------------------------------------
// Company API Integrations (MTN, Syriatel, Utilities — Admin & Owner Managed)
// -----------------------------------------------------------------------------

function maskApiKey(rawKey: string): string {
  const trimmed = rawKey.trim();
  if (trimmed.length <= 4) return '••••';
  return `••••••••${trimmed.slice(-4)}`;
}

export function isValidCompanyApiEndpoint(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!/^https:\/\/.+/i.test(trimmed)) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      !host ||
      !host.includes('.') ||
      host === 'localhost' ||
      host.endsWith('.local') ||
      /^127\./.test(host) ||
      /^10\./.test(host) ||
      /^0\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function isValidCompanyApiIntegration(api: CompanyApiIntegration): boolean {
  return (
    api.active === true &&
    isValidCompanyApiEndpoint(api.endpointUrl) &&
    typeof api.apiKeyHash === 'string' &&
    api.apiKeyHash.length >= 16
  );
}

export function hasValidCompanyApiForCategory(
  state: WalletStoreState,
  category: CompanyApiCategory
): boolean {
  return state.companyApis.some(
    (api) => api.category === category && isValidCompanyApiIntegration(api)
  );
}

export function getActiveTelecomNetworks(state: WalletStoreState): TelecomNetwork[] {
  return TELECOM_NETWORKS.filter((network) =>
    hasValidCompanyApiForCategory(state, network)
  );
}

export function addCompanyApiIntegration(
  state: WalletStoreState,
  params: {
    companyName: string;
    category: CompanyApiCategory;
    endpointUrl: string;
    apiKey: string;
  },
  now: Date = new Date()
): ActionResult {
  if (!canModerateUser(state)) {
    return {
      ok: false,
      message: 'إضافة وربط API الشركات متاح للإدارة والمالك فقط.',
      state,
    };
  }

  const companyName = params.companyName.trim();
  const endpointUrl = params.endpointUrl.trim();
  const apiKey = params.apiKey.trim();

  if (companyName.length < 2) {
    return { ok: false, message: 'أدخل اسم الشركة بشكل صحيح.', state };
  }
  if (!isValidCompanyApiEndpoint(endpointUrl)) {
    return {
      ok: false,
      message: 'أدخل رابط API رسمياً وصالحاً يبدأ بـ https:// (غير محلي).',
      state,
    };
  }
  if (apiKey.length < 8 || /\s/.test(apiKey)) {
    return {
      ok: false,
      message: 'أدخل مفتاح API صالحاً (8 أحرف على الأقل وبدون مسافات).',
      state,
    };
  }

  const integration: CompanyApiIntegration = {
    id: makeId(now),
    companyName,
    category: params.category,
    endpointUrl,
    apiKeyMasked: maskApiKey(apiKey),
    apiKeyHash: sha256Hex(apiKey),
    active: true,
    createdAt: now.toISOString(),
  };

  return {
    ok: true,
    message: `تم ربط مفتاح API لشركة ${companyName} (${params.category}) بنجاح.`,
    state: {
      ...state,
      companyApis: [integration, ...state.companyApis],
    },
  };
}

export function toggleCompanyApiIntegration(
  state: WalletStoreState,
  id: string
): ActionResult {
  if (!canModerateUser(state)) {
    return { ok: false, message: 'هذه الصلاحية للإدارة والمالك فقط.', state };
  }
  const nextApis = state.companyApis.map((api) =>
    api.id === id ? { ...api, active: !api.active } : api
  );
  const nextStateBase: WalletStoreState = {
    ...state,
    companyApis: nextApis,
  };
  const stillHasTelecomApi = getActiveTelecomNetworks(nextStateBase).length > 0;
  const nextAvailability: ServiceAvailability = stillHasTelecomApi
    ? state.serviceAvailability
    : {
        ...state.serviceAvailability,
        phoneBalanceEnabled: false,
      };

  return {
    ok: true,
    message:
      !stillHasTelecomApi && state.serviceAvailability.phoneBalanceEnabled
        ? 'تم تحديث حالة الربط، وإيقاف خدمة رصيد الهاتف تلقائياً لعدم وجود API نشط لـ MTN أو سيريتل.'
        : 'تم تحديث حالة ربط API الشركة بنجاح.',
    state: {
      ...nextStateBase,
      serviceAvailability: nextAvailability,
    },
  };
}

export function removeCompanyApiIntegration(
  state: WalletStoreState,
  id: string
): ActionResult {
  if (!canModerateUser(state)) {
    return { ok: false, message: 'هذه الصلاحية للإدارة والمالك فقط.', state };
  }
  const nextApis = state.companyApis.filter((api) => api.id !== id);
  const nextStateBase: WalletStoreState = {
    ...state,
    companyApis: nextApis,
  };
  const stillHasTelecomApi = getActiveTelecomNetworks(nextStateBase).length > 0;
  const nextAvailability: ServiceAvailability = stillHasTelecomApi
    ? state.serviceAvailability
    : {
        ...state.serviceAvailability,
        phoneBalanceEnabled: false,
      };

  return {
    ok: true,
    message:
      !stillHasTelecomApi && state.serviceAvailability.phoneBalanceEnabled
        ? 'تمت إزالة ربط API وإيقاف خدمة رصيد الهاتف تلقائياً لعدم وجود API نشط لـ MTN أو سيريتل.'
        : 'تمت إزالة ربط API الشركة بنجاح.',
    state: {
      ...nextStateBase,
      serviceAvailability: nextAvailability,
    },
  };
}

export function setServiceAvailabilityLocal(
  state: WalletStoreState,
  service: 'phoneBalance' | 'billPayment',
  enabled: boolean
): ActionResult {
  if (!canModerateUser(state)) {
    return {
      ok: false,
      message: 'تفعيل وإيقاف الخدمات متاح للإدارة والمالك فقط.',
      state,
    };
  }

  if (service === 'phoneBalance') {
    if (enabled && getActiveTelecomNetworks(state).length === 0) {
      return {
        ok: false,
        message:
          'لا يمكن تفعيل خدمة رصيد الهاتف قبل إضافة مفتاح API صالح ونشط لشركة MTN أو شركة سيريتل أولاً.',
        state,
      };
    }
    return {
      ok: true,
      message: enabled
        ? 'تم تفعيل خدمة رصيد الهاتف للمستخدمين بنجاح.'
        : 'تم إيقاف خدمة رصيد الهاتف (خارج عن الخدمة مؤقتاً).',
      state: {
        ...state,
        serviceAvailability: {
          ...state.serviceAvailability,
          phoneBalanceEnabled: enabled,
        },
      },
    };
  }

  return {
    ok: true,
    message: enabled
      ? 'تم تفعيل خدمة دفع الفواتير للمستخدمين بنجاح.'
      : 'تم إيقاف خدمة دفع الفواتير (خارج عن الخدمة مؤقتاً).',
    state: {
      ...state,
      serviceAvailability: {
        ...state.serviceAvailability,
        billPaymentEnabled: enabled,
      },
    },
  };
}

// -----------------------------------------------------------------------------
// Wallet Operations: Transfer & Bills
// -----------------------------------------------------------------------------

export function transferFunds(
  state: WalletStoreState,
  recipientWallet: string,
  amount: number,
  now: Date = new Date()
): ActionResult {
  const sender = getCurrentUser(state);
  if (!sender) {
    return { ok: false, message: 'يرجى تسجيل الدخول أولاً', state };
  }
  if (!Number.isInteger(amount) || amount <= 0 || amount > sender.balance) {
    return {
      ok: false,
      message: 'تعذر تنفيذ العملية: تحقق من رقم المحفظة والرصيد',
      state,
    };
  }

  const targetUpper = recipientWallet.trim().toUpperCase();
  const recipient = Object.values(state.accounts).find(
    (a) => a.walletNumber.toUpperCase() === targetUpper
  );

  // Nobody can interact with or transfer to the Owner's private account.
  if (
    !recipient ||
    recipient.role === 'owner' ||
    recipient.email === sender.email ||
    recipient.blocked
  ) {
    return {
      ok: false,
      message: 'تعذر تنفيذ العملية: تحقق من رقم المحفظة المسجل والرصيد',
      state,
    };
  }

  const nowIso = now.toISOString();
  const updatedSender: WalletAccount = {
    ...sender,
    balance: sender.balance - amount,
    profile: {
      ...sender.profile,
      updatedAt: nowIso,
    },
  };
  const updatedRecipient: WalletAccount = {
    ...recipient,
    balance: recipient.balance + amount,
    profile: {
      ...recipient.profile,
      updatedAt: nowIso,
    },
  };
  const senderTx: WalletTransaction = {
    id: makeId(now),
    walletNumber: sender.walletNumber,
    title: `تحويل إلى ${recipient.displayName}`,
    details: `إلى المحفظة ${recipient.walletNumber}`,
    amount,
    incoming: false,
    createdAt: nowIso,
    status: 'مكتملة',
  };

  const recipientTx: WalletTransaction = {
    id: makeId(new Date(now.getTime() + 1)),
    walletNumber: recipient.walletNumber,
    title: `استلام من ${sender.role === 'owner' ? 'سوريا كاش' : sender.displayName}`,
    details:
      sender.role === 'owner'
        ? 'حوالة واردة'
        : `من المحفظة ${sender.walletNumber}`,
    amount,
    incoming: true,
    createdAt: nowIso,
    status: 'مكتملة',
  };

  const recipientNotice: WalletNotice = {
    id: makeId(now),
    email: recipient.email,
    title: 'حوالة واردة',
    message: `وصلت حوالة بقيمة ${formatMoney(amount)} ${CURRENCY_SHORT}`,
    createdAt: nowIso,
    read: false,
  };

  const senderNotice: WalletNotice = {
    id: makeId(new Date(now.getTime() + 1)),
    email: sender.email,
    title: 'تم تنفيذ الحوالة',
    message: `تم تحويل مبلغ ${formatMoney(amount)} ${CURRENCY_SHORT} إلى ${recipient.displayName}`,
    createdAt: nowIso,
    read: false,
  };

  return {
    ok: true,
    message: 'تم تنفيذ التحويل بنجاح',
    state: {
      ...state,
      accounts: {
        ...state.accounts,
        [sender.email]: updatedSender,
        [recipient.email]: updatedRecipient,
      },
      transactions: [recipientTx, senderTx, ...state.transactions],
      notices: [senderNotice, recipientNotice, ...state.notices],
    },
  };
}

export type BillService = 'الكهرباء' | 'المياه' | 'الإنترنت';
export const BILL_SERVICES: BillService[] = ['الكهرباء', 'المياه', 'الإنترنت'];

export function payBillLocal(
  state: WalletStoreState,
  params: { service: BillService; reference: string; amount: number },
  now: Date = new Date()
): ActionResult {
  if (!state.serviceAvailability.billPaymentEnabled) {
    return {
      ok: false,
      message: 'خدمة دفع الفواتير خارج عن الخدمة مؤقتاً حتى يتم تفعيلها من الإدارة.',
      state,
    };
  }
  const account = getCurrentUser(state);
  if (!account) {
    return { ok: false, message: 'يرجى تسجيل الدخول أولاً', state };
  }
  const ref = params.reference.trim();
  if (!ref || !Number.isInteger(params.amount) || params.amount <= 0) {
    return { ok: false, message: 'أدخل رقم الاشتراك والمبلغ بشكل صحيح', state };
  }
  if (params.amount > account.balance) {
    return { ok: false, message: 'الرصيد غير كافٍ أو المبلغ غير صحيح', state };
  }

  const nowIso = now.toISOString();
  const tx: WalletTransaction = {
    id: makeId(now),
    walletNumber: account.walletNumber,
    title: `دفع فاتورة ${params.service}`,
    details: `المرجع: ${ref}`,
    amount: params.amount,
    incoming: false,
    createdAt: nowIso,
    status: 'مكتملة',
  };

  const notice: WalletNotice = {
    id: makeId(now),
    email: account.email,
    title: 'تم دفع الفاتورة',
    message: `تم دفع فاتورة ${params.service} بقيمة ${formatMoney(params.amount)} ${CURRENCY_SHORT}.`,
    createdAt: nowIso,
    read: false,
  };

  return {
    ok: true,
    message: 'تم تنفيذ عملية الدفع بنجاح',
    state: {
      ...state,
      accounts: {
        ...state.accounts,
        [account.email]: {
          ...account,
          balance: account.balance - params.amount,
          profile: {
            ...account.profile,
            updatedAt: nowIso,
          },
        },
      },
      transactions: [tx, ...state.transactions],
      notices: [notice, ...state.notices],
    },
  };
}

export function topUpPhoneLocal(
  state: WalletStoreState,
  params: { phone: string; network: TelecomNetwork; amount: number },
  now: Date = new Date()
): ActionResult {
  if (!state.serviceAvailability.phoneBalanceEnabled) {
    return {
      ok: false,
      message: 'خدمة رصيد الهاتف خارج عن الخدمة مؤقتاً حتى يتم تفعيلها من الإدارة.',
      state,
    };
  }
  if (!hasValidCompanyApiForCategory(state, params.network)) {
    return {
      ok: false,
      message: `تعذر إتمام التعبئة: لم يتم ربط مفتاح API صالح ونشط لشركة ${params.network} بعد.`,
      state,
    };
  }
  const account = getCurrentUser(state);
  if (!account) {
    return { ok: false, message: 'يرجى تسجيل الدخول أولاً', state };
  }

  const cleanLine = normalizeLocalizedDigits(params.phone).replace(/\D/g, '');
  if (!/^09\d{8}$/.test(cleanLine)) {
    return {
      ok: false,
      message: 'أدخل رقم الخط المراد تعبئته بشكل صحيح (10 أرقام تبدأ بـ 09).',
      state,
    };
  }
  if (!Number.isInteger(params.amount) || params.amount <= 0) {
    return { ok: false, message: 'أدخل مبلغ تعبئة صحيحاً.', state };
  }
  if (params.amount > account.balance) {
    return { ok: false, message: 'الرصيد غير كافٍ لإتمام عملية تعبئة الرصيد.', state };
  }

  const nowIso = now.toISOString();
  const tx: WalletTransaction = {
    id: makeId(now),
    walletNumber: account.walletNumber,
    title: `تعبئة رصيد ${params.network}`,
    details: `الرقم: ${cleanLine}`,
    amount: params.amount,
    incoming: false,
    createdAt: nowIso,
    status: 'مكتملة',
  };

  const notice: WalletNotice = {
    id: makeId(now),
    email: account.email,
    title: 'تم شحن رصيد الهاتف',
    message: `تمت تعبئة رصيد ${params.network} للرقم ${cleanLine} بمبلغ ${formatMoney(params.amount)} ${CURRENCY_SHORT}.`,
    createdAt: nowIso,
    read: false,
  };

  return {
    ok: true,
    message: `تمت تعبئة رصيد ${params.network} بنجاح.`,
    state: {
      ...state,
      accounts: {
        ...state.accounts,
        [account.email]: {
          ...account,
          balance: account.balance - params.amount,
          profile: {
            ...account.profile,
            updatedAt: nowIso,
          },
        },
      },
      transactions: [tx, ...state.transactions],
      notices: [notice, ...state.notices],
    },
  };
}

export function markAllNoticesRead(state: WalletStoreState): WalletStoreState {
  if (!state.currentEmail) return state;
  return {
    ...state,
    notices: state.notices.map((n) =>
      n.email === state.currentEmail ? { ...n, read: true } : n
    ),
  };
}

// -----------------------------------------------------------------------------
// Owner & Admin Moderation (Admin Assignment Strictly Owner-Only)
// -----------------------------------------------------------------------------

export function addAdminRole(
  state: WalletStoreState,
  email: string,
  now: Date = new Date()
): ActionResult {
  if (!isOwnerUser(state)) {
    return { ok: false, message: 'تعيين الإداريين متاح للمالك فقط', state };
  }
  const normalized = normalizeEmail(email);
  const account = state.accounts[normalized];
  if (!account || normalized === OWNER_EMAIL || account.blocked) {
    return {
      ok: false,
      message: 'تعذر منح الصلاحية: تأكد من أن البريد لحساب مسجل وغير محظور',
      state,
    };
  }

  const notice: WalletNotice = {
    id: makeId(now),
    email: normalized,
    title: 'تحديث صلاحيات الحساب',
    message: 'تم تعيين حسابك كإداري من قبل المالك.',
    createdAt: now.toISOString(),
    read: false,
  };

  return {
    ok: true,
    message: `تم تعيين ${account.displayName} كإداري بنجاح`,
    state: {
      ...state,
      accounts: {
        ...state.accounts,
        [normalized]: {
          ...account,
          role: 'admin',
          profile: {
            ...account.profile,
            updatedAt: now.toISOString(),
          },
        },
      },
      notices: [notice, ...state.notices],
    },
  };
}

export function removeAdminRole(
  state: WalletStoreState,
  email: string
): ActionResult {
  if (!isOwnerUser(state)) {
    return { ok: false, message: 'هذه الصلاحية للمالك فقط', state };
  }
  const normalized = normalizeEmail(email);
  const account = state.accounts[normalized];
  if (!account || account.role !== 'admin') {
    return { ok: false, message: 'الحساب ليس إدارياً', state };
  }
  return {
    ok: true,
    message: `تمت إزالة صلاحية الإداري عن ${account.displayName}`,
    state: {
      ...state,
      accounts: {
        ...state.accounts,
        [normalized]: {
          ...account,
          role: 'user',
          profile: {
            ...account.profile,
            updatedAt: new Date().toISOString(),
          },
        },
      },
    },
  };
}

export function blockAccountLocal(
  state: WalletStoreState,
  email: string,
  now: Date = new Date()
): ActionResult {
  if (!canModerateUser(state)) {
    return { ok: false, message: 'ليست لديك صلاحية الحظر', state };
  }
  const normalized = normalizeEmail(email);
  if (normalized === OWNER_EMAIL || normalized === state.currentEmail) {
    return { ok: false, message: 'لا يمكن تنفيذ هذا الإجراء على هذا الحساب', state };
  }
  const account = state.accounts[normalized];
  if (!account) {
    return { ok: false, message: 'لم يتم العثور على حساب بهذا البريد', state };
  }

  const notice: WalletNotice = {
    id: makeId(now),
    email: normalized,
    title: 'حالة الحساب',
    message: 'تم إيقاف الحساب من قبل الإدارة.',
    createdAt: now.toISOString(),
    read: false,
  };

  return {
    ok: true,
    message: `تم حظر الحساب ${normalized}`,
    state: {
      ...state,
      accounts: {
        ...state.accounts,
        [normalized]: {
          ...account,
          blocked: true,
          role: 'user',
          profile: {
            ...account.profile,
            updatedAt: now.toISOString(),
          },
        },
      },
      notices: [notice, ...state.notices],
    },
  };
}

export function unblockAccountLocal(
  state: WalletStoreState,
  email: string
): ActionResult {
  if (!isOwnerUser(state)) {
    return { ok: false, message: 'إلغاء الحظر متاح للمالك فقط', state };
  }
  const normalized = normalizeEmail(email);
  const account = state.accounts[normalized];
  if (!account) {
    return { ok: false, message: 'الحساب غير موجود', state };
  }
  return {
    ok: true,
    message: `تم إلغاء الحظر عن ${normalized}`,
    state: {
      ...state,
      accounts: {
        ...state.accounts,
        [normalized]: {
          ...account,
          blocked: false,
          profile: {
            ...account.profile,
            updatedAt: new Date().toISOString(),
          },
        },
      },
    },
  };
}

export function publishAnnouncementLocal(
  state: WalletStoreState,
  value: string,
  now: Date = new Date()
): ActionResult {
  if (!isOwnerUser(state)) {
    return { ok: false, message: 'نشر الإعلانات للمالك فقط', state };
  }
  const trimmed = value.trim();
  const nowIso = now.toISOString();
  const broadcastNotices: WalletNotice[] = trimmed
    ? Object.values(state.accounts)
        .filter((a) => !a.blocked)
        .map((a, idx) => ({
          id: makeId(new Date(now.getTime() + idx)),
          email: a.email,
          title: 'إعلان جديد من سوريا كاش',
          message: trimmed,
          createdAt: nowIso,
          read: false,
        }))
    : [];

  return {
    ok: true,
    message: trimmed ? 'تم نشر الإعلان بنجاح' : 'تمت إزالة الإعلان',
    state: {
      ...state,
      announcement: trimmed,
      notices: [...broadcastNotices, ...state.notices],
    },
  };
}

// -----------------------------------------------------------------------------
// Persistence & Cryptographic Tamper Detection (Rules 29-31)
// -----------------------------------------------------------------------------

const STATE_INTEGRITY_PEPPER = 'SYRIACASH_INTEGRITY_V4';

interface SignedStateEnvelope {
  v: 4;
  state: WalletStoreState;
  checksum: string;
}

export function createSignedStateEnvelope(state: WalletStoreState): string {
  const payload = JSON.stringify(state);
  const checksum = sha256Hex(`${STATE_INTEGRITY_PEPPER}:${payload}`);
  const envelope: SignedStateEnvelope = {
    v: 4,
    state,
    checksum,
  };
  return JSON.stringify(envelope);
}

export function verifyPersistedEnvelope(
  raw: string
): { ok: true; state: Partial<WalletStoreState> } | { ok: false; tampered: boolean } {
  try {
    const parsed = JSON.parse(raw) as Partial<SignedStateEnvelope> & Partial<WalletStoreState>;
    if (parsed && parsed.v === 4 && typeof parsed.checksum === 'string' && parsed.state) {
      const expected = sha256Hex(`${STATE_INTEGRITY_PEPPER}:${JSON.stringify(parsed.state)}`);
      if (expected !== parsed.checksum) {
        return { ok: false, tampered: true };
      }
      return { ok: true, state: parsed.state };
    }
    if (parsed && typeof parsed === 'object' && 'accounts' in parsed) {
      // Legacy un-enveloped state migrates cleanly and will be signed on next save.
      return { ok: true, state: parsed };
    }
    return { ok: false, tampered: true };
  } catch {
    return { ok: false, tampered: true };
  }
}

export function loadPersistedState(): WalletStoreState {
  if (typeof window === 'undefined') {
    return createInitialState();
  }
  try {
    const raw =
      window.localStorage.getItem(STORAGE_KEY) ||
      window.localStorage.getItem('syria_cash_local_state_v2');
    if (!raw) return createInitialState();

    const verified = verifyPersistedEnvelope(raw);
    if (!verified.ok) {
      const fresh = createInitialState();
      return verified.tampered
        ? recordSecurityAlert(fresh, {
            type: 'محاولة تلاعب',
            email: 'النظام',
            details:
              'تم اكتشاف تعديل غير مصرح به في بيانات التخزين المحلي وتمت إعادة التهيئة لحماية الحسابات.',
          })
        : fresh;
    }

    const parsed = verified.state;
    const normalizedAccounts: Record<string, WalletAccount> = {};
    for (const [key, acc] of Object.entries(parsed.accounts ?? {})) {
      const {
        phone: _legacyPhone,
        phoneChangedOnce: _legacyPhoneChangedOnce,
        phoneChangedAt: _legacyPhoneChangedAt,
        ...cleanAcc
      } = acc as WalletAccount & {
        phone?: string;
        phoneChangedOnce?: boolean;
        phoneChangedAt?: string;
      };
      void _legacyPhone;
      void _legacyPhoneChangedOnce;
      void _legacyPhoneChangedAt;
      normalizedAccounts[key] = {
        ...cleanAcc,
        verified: Boolean(cleanAcc.verified),
        onboardingCompleted: cleanAcc.onboardingCompleted ?? true,
        profile: cleanAcc.profile ?? {},
      };
    }
    const hydratedApis = Array.isArray(parsed.companyApis) ? parsed.companyApis : [];
    const hasTelecom = hydratedApis.some(
      (api) =>
        (api.category === 'سيريتل' || api.category === 'MTN') &&
        isValidCompanyApiIntegration(api)
    );
    const hydrated: WalletStoreState = {
      accounts: normalizedAccounts,
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
      notices: Array.isArray(parsed.notices) ? parsed.notices : [],
      supportTickets: Array.isArray(parsed.supportTickets) ? parsed.supportTickets : [],
      securityAlerts: Array.isArray(parsed.securityAlerts) ? parsed.securityAlerts : [],
      companyApis: hydratedApis,
      registrationRequests: Array.isArray(parsed.registrationRequests)
        ? parsed.registrationRequests
        : [],
      recoveryRequests: Array.isArray(parsed.recoveryRequests)
        ? parsed.recoveryRequests
        : [],
      directMessages: Array.isArray(parsed.directMessages) ? parsed.directMessages : [],
      serviceAvailability: {
        phoneBalanceEnabled:
          hasTelecom && Boolean(parsed.serviceAvailability?.phoneBalanceEnabled),
        billPaymentEnabled: Boolean(parsed.serviceAvailability?.billPaymentEnabled),
      },
      currentEmail: typeof parsed.currentEmail === 'string' ? parsed.currentEmail : null,
      announcement: typeof parsed.announcement === 'string' ? parsed.announcement : '',
    };
    const withOwner = ensureOwnerAccount(hydrated);
    if (
      withOwner.currentEmail &&
      (!withOwner.accounts[withOwner.currentEmail] ||
        withOwner.accounts[withOwner.currentEmail].blocked)
    ) {
      withOwner.currentEmail = null;
    }
    return withOwner;
  } catch {
    return createInitialState();
  }
}

export function savePersistedState(state: WalletStoreState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, createSignedStateEnvelope(state));
  } catch {
    // Ignore storage quota errors in sandboxed contexts
  }
}
