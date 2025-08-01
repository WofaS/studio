// src/lib/firebase/admin.ts
import * as admin from 'firebase-admin';

function isFirebaseAdminSDKInitialized() {
    return admin.apps.length > 0;
}

export async function initializeAdminApp() {
  if (isFirebaseAdminSDKInitialized()) {
    return;
  }
  
  const serviceAccountString = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;

  if (!serviceAccountString) {
    throw new Error('Missing FIREBASE_SERVICE_ACCOUNT_KEY environment variable. Cannot initialize admin app.');
  }

  try {
    const serviceAccount = JSON.parse(serviceAccountString);
    admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
    });
  } catch (error) {
    console.error("Failed to parse FIREBASE_SERVICE_ACCOUNT_KEY or initialize admin app", error);
    throw new Error("Invalid service account key.");
  }
}
