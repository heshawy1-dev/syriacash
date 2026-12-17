import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  type User,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  Timestamp,
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type {
  CloudRegistrationRecord,
  PendingRegistrationRequest,
} from './walletState';

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

// CRITICAL: Pass firestoreDatabaseId explicitly to connect to the provisioned Enterprise database.
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export const CLOUD_PROJECT_ID = firebaseConfig.projectId;
export const CLOUD_DATABASE_ID = firebaseConfig.firestoreDatabaseId;

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

if (typeof window !== 'undefined') {
  void testConnection();
}

export function subscribeCloudAuth(cb: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, cb);
}

export async function signInWithFirebase(): Promise<User> {
  const provider = new GoogleAuthProvider();
  const result = await signInWithPopup(auth, provider);
  return result.user;
}

export async function signOutFirebase(): Promise<void> {
  await signOut(auth);
}

export async function syncWalletSnapshotToCloud(payload: {
  email: string;
  displayName: string;
  walletNumber: string;
  balance: number;
  verified: boolean;
  hasRecoveryCode: boolean;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const path = `cloud_wallets/${user.uid}`;
  try {
    const ref = doc(db, 'cloud_wallets', user.uid);
    const existing = await getDocFromServer(ref).catch(() => null);
    if (existing && existing.exists()) {
      await updateDoc(ref, {
        displayName: payload.displayName.slice(0, 120),
        hasRecoveryCode: Boolean(payload.hasRecoveryCode),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerUid: user.uid,
        email: payload.email.slice(0, 160),
        displayName: payload.displayName.slice(0, 120),
        walletNumber: payload.walletNumber.slice(0, 32),
        balance: 0,
        verified: false,
        hasRecoveryCode: Boolean(payload.hasRecoveryCode),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function pushSupportTicketToCloud(payload: {
  id: string;
  senderEmail: string;
  senderName: string;
  subject: string;
  message: string;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const safeId = payload.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120) || `t_${Date.now()}`;
  const path = `support_tickets/${safeId}`;
  try {
    await setDoc(doc(db, 'support_tickets', safeId), {
      senderUid: user.uid,
      senderEmail: payload.senderEmail.slice(0, 160),
      senderName: payload.senderName.slice(0, 120),
      subject: payload.subject.slice(0, 160),
      message: payload.message.slice(0, 3000),
      status: 'جديدة',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function pushRecoveryRequestToCloud(payload: {
  id: string;
  email: string;
  submittedCodeHash: string;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const safeId = payload.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120) || `r_${Date.now()}`;
  const path = `recovery_requests/${safeId}`;
  try {
    await setDoc(doc(db, 'recovery_requests', safeId), {
      requesterUid: user.uid,
      email: payload.email.slice(0, 160),
      submittedCodeHash: payload.submittedCodeHash.slice(0, 128),
      status: 'قيد المراجعة',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function pushDirectMessageToCloud(payload: {
  id: string;
  threadUserEmail: string;
  senderRole: 'admin' | 'user';
  senderName: string;
  text: string;
  isDocumentRequest: boolean;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const safeId = payload.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120) || `m_${Date.now()}`;
  const path = `direct_messages/${safeId}`;
  try {
    await setDoc(doc(db, 'direct_messages', safeId), {
      threadUserUid: user.uid,
      threadUserEmail: payload.threadUserEmail.slice(0, 160),
      senderUid: user.uid,
      senderRole: payload.senderRole,
      senderName: payload.senderName.slice(0, 120),
      text: payload.text.slice(0, 2000),
      isDocumentRequest: Boolean(payload.isDocumentRequest),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

function toIsoString(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

export async function isCurrentCloudAdmin(): Promise<boolean> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return false;
  if (user.email === 'heshawy1@gmail.com') return true;
  try {
    const adminSnap = await getDoc(doc(db, 'admins', user.uid));
    return adminSnap.exists();
  } catch {
    return false;
  }
}

export async function pushRegistrationRequestToCloud(
  req: PendingRegistrationRequest
): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;
  const safeId =
    req.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120) || `reg_${Date.now()}`;
  const path = `registration_requests/${safeId}`;
  const cleanNational = (req.profile.nationalNumber || '').replace(/\D/g, '').slice(0, 20);
  if (cleanNational.length < 6) return;

  try {
    await setDoc(doc(db, 'registration_requests', safeId), {
      requesterUid: user.uid,
      email: req.email.slice(0, 160),
      displayName: req.displayName.slice(0, 120),
      nationalNumber: cleanNational,
      city: (req.profile.city || 'غير محدد').slice(0, 80),
      birthDate: (req.profile.birthDate || '2000-01-01').slice(0, 20),
      gender: req.profile.gender === 'أنثى' ? 'أنثى' : 'ذكر',
      documentType: req.profile.documentType === 'civil_extract' ? 'civil_extract' : 'id_card',
      hasIdDocuments: Boolean(req.profile.idFrontImage && req.profile.idBackImage),
      hasCivilDocuments: Boolean(
        req.profile.civilExtractFrontImage && req.profile.civilExtractBackImage
      ),
      salt: req.salt.slice(0, 64),
      passwordHash: req.passwordHash.slice(0, 128),
      recoveryCodeSalt: req.recoveryCodeSalt.slice(0, 64),
      recoveryCodeHash: req.recoveryCodeHash.slice(0, 128),
      status: 'قيد المراجعة',
      rejectionReason: '',
      reviewedBy: '',
      walletNumber: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateRegistrationDecisionInCloud(params: {
  requestId: string;
  status: 'مقبول' | 'مرفوض';
  rejectionReason?: string;
  reviewedBy: string;
  walletNumber?: string;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;
  const isAdmin = await isCurrentCloudAdmin();
  if (!isAdmin) return;

  const safeId = params.requestId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  if (!safeId) return;
  const path = `registration_requests/${safeId}`;
  try {
    await updateDoc(doc(db, 'registration_requests', safeId), {
      status: params.status,
      rejectionReason: (params.rejectionReason || '').slice(0, 300),
      reviewedBy: params.reviewedBy.slice(0, 120),
      walletNumber: (params.walletNumber || '').slice(0, 32),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeRegistrationRequestsFromCloud(options: {
  asAdmin: boolean;
  onData: (records: CloudRegistrationRecord[]) => void;
}): () => void {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    return () => {};
  }

  let active = true;
  let unsubscribeSnapshot: (() => void) | null = null;

  const start = async () => {
    const canListAll = options.asAdmin ? await isCurrentCloudAdmin() : false;
    if (!active) return;

    const q = canListAll
      ? query(
          collection(db, 'registration_requests'),
          orderBy('createdAt', 'desc'),
          limit(50)
        )
      : query(
          collection(db, 'registration_requests'),
          where('requesterUid', '==', user.uid),
          limit(20)
        );

    unsubscribeSnapshot = onSnapshot(
      q,
      (snap) => {
        const records: CloudRegistrationRecord[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            email: String(data.email || ''),
            displayName: String(data.displayName || ''),
            nationalNumber: String(data.nationalNumber || ''),
            city: String(data.city || ''),
            birthDate: String(data.birthDate || ''),
            gender: data.gender === 'أنثى' ? 'أنثى' : 'ذكر',
            documentType: data.documentType === 'civil_extract' ? 'civil_extract' : 'id_card',
            hasIdDocuments: Boolean(data.hasIdDocuments),
            hasCivilDocuments: Boolean(data.hasCivilDocuments),
            salt: String(data.salt || ''),
            passwordHash: String(data.passwordHash || ''),
            recoveryCodeSalt: String(data.recoveryCodeSalt || ''),
            recoveryCodeHash: String(data.recoveryCodeHash || ''),
            status:
              data.status === 'مقبول'
                ? 'مقبول'
                : data.status === 'مرفوض'
                ? 'مرفوض'
                : 'قيد المراجعة',
            rejectionReason: String(data.rejectionReason || ''),
            reviewedBy: String(data.reviewedBy || ''),
            walletNumber: String(data.walletNumber || ''),
            createdAt: toIsoString(data.createdAt),
          };
        });
        options.onData(records);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'registration_requests');
      }
    );
  };

  void start();

  return () => {
    active = false;
    if (unsubscribeSnapshot) unsubscribeSnapshot();
  };
}
