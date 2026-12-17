import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  getAuth,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { AVATAR_OPTIONS } from '../shared/types';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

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
void testConnection();

const VALID_AVATAR_IDS = new Set<string>(AVATAR_OPTIONS.map((a) => a.id));

function sanitizeAvatarId(avatarId?: string): string {
  if (avatarId && VALID_AVATAR_IDS.has(avatarId)) return avatarId;
  return 'simba';
}

function sanitizeDisplayName(raw?: string | null): string {
  const trimmed = (raw || 'Player').trim().slice(0, 32);
  return trimmed.length >= 1 ? trimmed : 'Player';
}

export interface StoredGoogleProfile {
  uid: string;
  displayName: string;
  email: string;
  avatarId: string;
  authProvider: 'google';
  gamesPlayed: number;
  winsCount: number;
}

export async function signInWithGoogle(): Promise<User> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(auth, provider);
  return cred.user;
}

export async function signOutFirebase(): Promise<void> {
  await signOut(auth);
}

export async function ensureGoogleUserProfile(
  user: User,
  preferredAvatarId?: string
): Promise<StoredGoogleProfile | null> {
  if (!user.uid || !user.email || !user.emailVerified) {
    return null;
  }

  const docPath = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);

  let existingSnap;
  try {
    existingSnap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, docPath);
  }

  if (existingSnap.exists()) {
    const data = existingSnap.data();
    return {
      uid: user.uid,
      displayName: sanitizeDisplayName(typeof data.displayName === 'string' ? data.displayName : user.displayName),
      email: typeof data.email === 'string' ? data.email : user.email,
      avatarId: sanitizeAvatarId(typeof data.avatarId === 'string' ? data.avatarId : preferredAvatarId),
      authProvider: 'google',
      gamesPlayed: typeof data.gamesPlayed === 'number' ? data.gamesPlayed : 0,
      winsCount: typeof data.winsCount === 'number' ? data.winsCount : 0,
    };
  }

  const initialProfile: StoredGoogleProfile = {
    uid: user.uid,
    displayName: sanitizeDisplayName(user.displayName || user.email.split('@')[0]),
    email: user.email.slice(0, 160),
    avatarId: sanitizeAvatarId(preferredAvatarId),
    authProvider: 'google',
    gamesPlayed: 0,
    winsCount: 0,
  };

  try {
    await setDoc(ref, {
      ...initialProfile,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }

  return initialProfile;
}

export async function updateGoogleUserPreferences(
  user: User,
  displayName: string,
  avatarId: string
): Promise<StoredGoogleProfile> {
  if (!user.uid || !user.email || !user.emailVerified) {
    throw new Error('Verified Google session is required to save preferences.');
  }

  const cleanName = sanitizeDisplayName(displayName);
  const cleanAvatar = sanitizeAvatarId(avatarId);
  const docPath = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);

  try {
    await updateDoc(ref, {
      displayName: cleanName,
      avatarId: cleanAvatar,
      email: user.email.slice(0, 160),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }

  return {
    uid: user.uid,
    displayName: cleanName,
    email: user.email.slice(0, 160),
    avatarId: cleanAvatar,
    authProvider: 'google',
    gamesPlayed: 0,
    winsCount: 0,
  };
}
