import { initializeApp } from 'firebase/app';
import {
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import {
  sanitizeSavedProjectPayload,
  sanitizeUserProfilePayload,
  type CloudUserProgress,
} from './engine/cloudSync';
import type { SavedCircuitProject } from './types/hardware';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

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
  path: string | null,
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

// Validate Firestore connectivity on app boot per Firebase SDK skill guidelines
async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export async function signInWithGoogle(): Promise<User | null> {
  try {
    const cred = await signInWithPopup(auth, googleProvider);
    return cred.user;
  } catch (err) {
    const code = (err as { code?: string })?.code ?? '';
    if (code === 'auth/popup-blocked') {
      await signInWithRedirect(auth, googleProvider);
      return null;
    }
    throw err;
  }
}

export async function consumeGoogleRedirectResult(): Promise<User | null> {
  const cred = await getRedirectResult(auth);
  return cred?.user ?? null;
}

export function formatFirebaseAuthError(
  err: unknown,
  isHi: boolean,
  hostname = typeof window !== 'undefined' ? window.location.hostname : '',
): string | null {
  const code = (err as { code?: string })?.code ?? '';
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return null;
  }
  if (code === 'auth/unauthorized-domain') {
    return isHi
      ? `Is domain (${hostname || 'current host'}) ko Firebase Console → Authentication → Settings → Authorized domains me add karna hoga. Tab tak local save active hai.`
      : `Add "${hostname || 'this domain'}" to Firebase Console → Authentication → Settings → Authorized domains. Local auto-save stays active.`;
  }
  if (code === 'auth/operation-not-allowed') {
    return isHi
      ? 'Firebase Console → Authentication → Sign-in method me Google provider enable karein.'
      : 'Enable Google Sign-In provider in Firebase Console → Authentication → Sign-in method.';
  }
  if (code === 'auth/popup-blocked') {
    return isHi
      ? 'Browser ne login popup block kar diya — Google Login page par redirect kar rahe hain.'
      : 'Browser blocked the login popup — redirecting to Google Sign-In.';
  }
  if (code === 'auth/network-request-failed') {
    return isHi
      ? 'Network error — internet connection check karke phir try karein.'
      : 'Network error — check your connection and try again.';
  }
  const msg = err instanceof Error ? err.message : String(err);
  return isHi ? `Cloud Login fail hua: ${msg}` : `Cloud Login failed: ${msg}`;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

export async function fetchUserCloudProfile(userId: string): Promise<CloudUserProgress | null> {
  const path = `users/${userId}`;
  try {
    const snap = await getDoc(doc(db, 'users', userId));
    if (!snap.exists()) return null;
    const data = snap.data();
    return sanitizeUserProfilePayload({
      uid: userId,
      displayName: data.displayName,
      photoURL: data.photoURL,
      preferredLang: data.preferredLang,
      preferredTheme: data.preferredTheme,
      completedMissionIds: data.completedMissionIds,
      completedCodeIds: data.completedCodeIds,
      bestArcadeScore: data.bestArcadeScore,
      bestArcadeWave: data.bestArcadeWave,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserCloudProfile(profile: CloudUserProgress): Promise<void> {
  const clean = sanitizeUserProfilePayload(profile);
  const path = `users/${clean.uid}`;
  const ref = doc(db, 'users', clean.uid);
  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await setDoc(
        ref,
        {
          ...clean,
          createdAt: existingSnap.data().createdAt ?? serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
        { merge: false },
      );
    } else {
      await setDoc(ref, {
        ...clean,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeUserCloudProfile(
  userId: string,
  onChange: (profile: CloudUserProgress | null) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const path = `users/${userId}`;
  return onSnapshot(
    doc(db, 'users', userId),
    (snap) => {
      if (!snap.exists()) {
        onChange(null);
        return;
      }
      const data = snap.data();
      onChange(
        sanitizeUserProfilePayload({
          uid: userId,
          displayName: data.displayName,
          photoURL: data.photoURL,
          preferredLang: data.preferredLang,
          preferredTheme: data.preferredTheme,
          completedMissionIds: data.completedMissionIds,
          completedCodeIds: data.completedCodeIds,
          bestArcadeScore: data.bestArcadeScore,
          bestArcadeWave: data.bestArcadeWave,
        }),
      );
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    },
  );
}

export async function fetchUserCloudProjects(userId: string): Promise<SavedCircuitProject[]> {
  const path = `users/${userId}/projects`;
  try {
    const q = query(collection(db, 'users', userId, 'projects'), where('ownerId', '==', userId));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id ?? d.id),
        name: String(data.name ?? 'Saved Circuit'),
        boardId: String(data.boardId ?? 'arduino-uno'),
        boardName: String(data.boardName ?? 'Arduino Uno'),
        components: Array.isArray(data.components) ? data.components : [],
        wires: Array.isArray(data.wires) ? data.wires : [],
        activeGpioPins: Array.isArray(data.activeGpioPins) ? data.activeGpioPins : [],
        codeLanguage: String(data.codeLanguage ?? 'Arduino C++'),
        codeSnippet: String(data.codeSnippet ?? ''),
        savedAt: Number(data.savedAt) || Date.now(),
      } as SavedCircuitProject;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function subscribeUserCloudProjects(
  userId: string,
  onChange: (projects: SavedCircuitProject[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const path = `users/${userId}/projects`;
  const q = query(collection(db, 'users', userId, 'projects'), where('ownerId', '==', userId));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => {
          const data = d.data();
          return {
            id: String(data.id ?? d.id),
            name: String(data.name ?? 'Saved Circuit'),
            boardId: String(data.boardId ?? 'arduino-uno'),
            boardName: String(data.boardName ?? 'Arduino Uno'),
            components: Array.isArray(data.components) ? data.components : [],
            wires: Array.isArray(data.wires) ? data.wires : [],
            activeGpioPins: Array.isArray(data.activeGpioPins) ? data.activeGpioPins : [],
            codeLanguage: String(data.codeLanguage ?? 'Arduino C++'),
            codeSnippet: String(data.codeSnippet ?? ''),
            savedAt: Number(data.savedAt) || Date.now(),
          } as SavedCircuitProject;
        })
        .sort((a, b) => b.savedAt - a.savedAt);
      onChange(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    },
  );
}

export async function saveUserCloudProject(
  userId: string,
  project: SavedCircuitProject,
): Promise<void> {
  const clean = sanitizeSavedProjectPayload(project, userId);
  const path = `users/${userId}/projects/${clean.id}`;
  const ref = doc(db, 'users', userId, 'projects', clean.id);
  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await setDoc(ref, {
        ...clean,
        createdAt: existingSnap.data().createdAt ?? serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...clean,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteUserCloudProject(userId: string, projectId: string): Promise<void> {
  const path = `users/${userId}/projects/${projectId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'projects', projectId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
