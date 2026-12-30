import { getAnalytics, isSupported } from 'firebase/analytics';
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

export const firebaseConfig = {
  apiKey: 'AIzaSyDXfbxB9cM_1GoI9ZjB-XaaxrkgRW1yX1o',
  authDomain: 'sspbd-admin.firebaseapp.com',
  projectId: 'sspbd-admin',
  storageBucket: 'sspbd-admin.firebasestorage.app',
  messagingSenderId: '945218087245',
  appId: '1:945218087245:web:69ad5484351a6b737caf04',
  measurementId: 'G-7HGYVEPESZ',
};

// Initialize Firebase
export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

// Initialize Analytics only in supported browser environments
if (typeof window !== 'undefined') {
  isSupported()
    .then((supported) => {
      if (supported) {
        getAnalytics(app);
      }
    })
    .catch(() => {
      // Analytics is optional; ignore blocked/unsupported environments
    });
}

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
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
  };
}

export function formatFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): string {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
    },
    operationType,
    path,
  };

  console.error('Firestore Error:', JSON.stringify(errInfo));

  const msg = errInfo.error.toLowerCase();
  if (msg.includes('permission') || msg.includes('insufficient')) {
    return 'Firestore অনুমতি পাওয়া যায়নি (Permission Denied)। Firebase Console-এ firestore.rules আপডেট করা আছে কি না যাচাই করুন।';
  }
  if (msg.includes('offline') || msg.includes('unavailable')) {
    return 'নেটওয়ার্ক সমস্যার কারণে Firestore-এ সংযোগ করা যায়নি। ইন্টারনেট সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।';
  }
  return errInfo.error;
}
