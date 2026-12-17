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
  doc,
  getDocFromServer,
  getFirestore,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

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
