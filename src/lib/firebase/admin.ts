// src/lib/firebase/admin.ts
import * as admin from 'firebase-admin';

const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT_KEY
  ? JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_KEY)
  : undefined;

export async function initializeAdminApp() {
  if (admin.apps.length > 0) {
    return;
  }

  if (!serviceAccount) {
    throw new Error('Missing FIREBASE_SERVICE_ACCOUNT_KEY environment variable');
  }

  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
}
