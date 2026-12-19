import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  getAuth,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  initializeFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { AVATAR_OPTIONS } from '../shared/types';
import {
  generateMatchId,
  sanitizeMatchInput,
  type MatchMode,
  type MatchRecordInput,
  type MatchRecordView,
} from './matchHistory';

const app = initializeApp(firebaseConfig);
// Long-polling prevents WebChannel streaming handshake failures ([code=unavailable]) inside
// sandboxed preview iframes, reverse proxies, and patchy mobile/pub networks.
export const db = initializeFirestore(
  app,
  {
    experimentalForceLongPolling: true,
    experimentalLongPollingOptions: { timeoutSeconds: 20 },
  },
  firebaseConfig.firestoreDatabaseId
);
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

let connectionCheckInFlight = false;
let onlineRetryAttached = false;

function scheduleConnectionRetryOnOnline() {
  if (typeof window === 'undefined' || onlineRetryAttached) return;
  onlineRetryAttached = true;
  window.addEventListener(
    'online',
    () => {
      onlineRetryAttached = false;
      void testConnection();
    },
    { once: true }
  );
}

async function testConnection() {
  if (typeof window === 'undefined' || connectionCheckInFlight) return;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    scheduleConnectionRetryOnOnline();
    return;
  }

  connectionCheckInFlight = true;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code)
        : '';
    const message = error instanceof Error ? error.message : String(error);

    // Default-deny rules reject /test/connection with permission-denied, which confirms reachability.
    if (code === 'permission-denied') {
      return;
    }

    if (code === 'unavailable') {
      scheduleConnectionRetryOnOnline();
      return;
    }

    if (message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  } finally {
    connectionCheckInFlight = false;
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

export async function saveMatchRecord(
  user: User,
  input: MatchRecordInput
): Promise<{ matchId: string; gamesPlayed: number; winsCount: number }> {
  if (!user.uid || !user.email || !user.emailVerified) {
    throw new Error('Verified Google session is required to sync match history.');
  }

  const clean = sanitizeMatchInput(input);
  const matchId = generateMatchId();
  const matchPath = `users/${user.uid}/matches/${matchId}`;
  const matchRef = doc(db, 'users', user.uid, 'matches', matchId);

  try {
    await setDoc(matchRef, {
      id: matchId,
      uid: user.uid,
      mode: clean.mode,
      packId: clean.packId,
      packTitle: clean.packTitle,
      locale: clean.locale,
      score: clean.score,
      rank: clean.rank,
      playerCount: clean.playerCount,
      correctCount: clean.correctCount,
      answeredCount: clean.answeredCount,
      isWin: clean.isWin,
      durationSeconds: clean.durationSeconds,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, matchPath);
  }

  const profilePath = `users/${user.uid}`;
  const profileRef = doc(db, 'users', user.uid);
  let gamesPlayed = 1;
  let winsCount = clean.isWin ? 1 : 0;

  try {
    const snap = await getDoc(profileRef);
    if (snap.exists()) {
      const data = snap.data();
      const prevGames = typeof data.gamesPlayed === 'number' ? data.gamesPlayed : 0;
      const prevWins = typeof data.winsCount === 'number' ? data.winsCount : 0;
      gamesPlayed = prevGames + 1;
      winsCount = prevWins + (clean.isWin ? 1 : 0);
      await updateDoc(profileRef, {
        gamesPlayed,
        winsCount,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, profilePath);
  }

  return { matchId, gamesPlayed, winsCount };
}

export async function loadUserMatchHistory(
  uid: string,
  maxItems = 50
): Promise<MatchRecordView[]> {
  if (!uid) return [];
  const safeLimit = Math.max(1, Math.min(50, Math.round(maxItems)));
  const colPath = `users/${uid}/matches`;
  const q = query(
    collection(db, 'users', uid, 'matches'),
    orderBy('createdAt', 'desc'),
    limit(safeLimit)
  );

  let snap;
  try {
    snap = await getDocs(q);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }

  return snap.docs.map((docSnap) => {
    const data = docSnap.data();
    const createdAtRaw = data.createdAt;
    const createdAtMs =
      createdAtRaw instanceof Timestamp
        ? createdAtRaw.toMillis()
        : typeof createdAtRaw === 'number'
        ? createdAtRaw
        : Date.now();

    return {
      id: typeof data.id === 'string' ? data.id : docSnap.id,
      mode: (typeof data.mode === 'string' ? data.mode : 'pass_and_play') as MatchMode,
      packId: typeof data.packId === 'string' ? data.packId : 'all_star',
      packTitle: typeof data.packTitle === 'string' ? data.packTitle : 'All-Star Mix',
      locale: typeof data.locale === 'string' ? data.locale : 'en',
      score: typeof data.score === 'number' ? data.score : 0,
      rank: typeof data.rank === 'number' ? data.rank : 1,
      playerCount: typeof data.playerCount === 'number' ? data.playerCount : 1,
      correctCount: typeof data.correctCount === 'number' ? data.correctCount : 0,
      answeredCount: typeof data.answeredCount === 'number' ? data.answeredCount : 0,
      isWin: Boolean(data.isWin),
      durationSeconds: typeof data.durationSeconds === 'number' ? data.durationSeconds : 0,
      createdAtMs,
      syncedToCloud: true,
    };
  });
}

