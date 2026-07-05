import { initializeApp, getApps, getApp, deleteApp } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

// Initialize Firebase
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// Initialize Firestore with the specific databaseId from the config
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId || '(default)');

const auth = getAuth(app);

export { app, db, auth, firebaseConfig };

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
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

/**
 * Creates or updates a Firebase Auth user account without disrupting the current admin session
 * by using a secondary Firebase app instance.
 */
export async function createOrUpdateAuthUser(email: string, password: string): Promise<string> {
  const tempAppName = `temp-user-mgr-${Date.now()}`;
  const tempApp = initializeApp(firebaseConfig, tempAppName);
  const tempAuth = getAuth(tempApp);

  try {
    // Try creating the user first
    const { createUserWithEmailAndPassword } = await import('firebase/auth');
    const userCredential = await createUserWithEmailAndPassword(tempAuth, email, password);
    const uid = userCredential.user.uid;
    await tempAuth.signOut();
    await deleteApp(tempApp);
    return uid;
  } catch (error: any) {
    // If user already exists, we might need to update their password.
    // To do that, we sign in as them, update the password, then sign out.
    if (error.code === 'auth/email-already-in-use') {
      try {
        const userCredential = await signInWithEmailAndPassword(tempAuth, email, password);
        const uid = userCredential.user.uid;
        // Password is already correct since we could sign in
        await tempAuth.signOut();
        await deleteApp(tempApp);
        return uid;
      } catch (signInErr: any) {
        // If sign in failed, password might have changed or been reset, 
        // in which case the admin wants to overwrite it. But since we cannot sign in with the new password
        // (because it's different), let's handle updating.
        // Wait, can we delete and re-create? No, we might not want to delete.
        // But for this app, we can tell the admin that the auth account exists,
        // or we can attempt to delete the old user (not possible from client without admin SDK).
        // A clean workaround is that since we store the current password in Firestore under the Admin's view,
        // we can sign in with the OLD password (retrieved from Firestore) and then update it to the NEW password!
        // That is brilliant!
        throw new Error(`Auth account exists. To update, please make sure to supply the old password first or contact support. Details: ${signInErr.message}`);
      }
    } else {
      await deleteApp(tempApp);
      throw error;
    }
  }
}

/**
 * Updates an existing Firebase Auth user's password using their old password to authenticate.
 */
export async function updateAuthUserPassword(email: string, oldPass: string, newPass: string): Promise<void> {
  const tempAppName = `temp-user-pwd-${Date.now()}`;
  const tempApp = initializeApp(firebaseConfig, tempAppName);
  const tempAuth = getAuth(tempApp);

  try {
    const userCredential = await signInWithEmailAndPassword(tempAuth, email, oldPass);
    const { updatePassword } = await import('firebase/auth');
    await updatePassword(userCredential.user, newPass);
    await tempAuth.signOut();
    await deleteApp(tempApp);
  } catch (error: any) {
    await deleteApp(tempApp);
    throw error;
  }
}
