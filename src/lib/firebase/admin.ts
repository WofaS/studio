'use server';

import admin from 'firebase-admin';

interface FirebaseAdminApp {
  db: admin.firestore.Firestore;
  auth: admin.auth.Auth;
}

// This is a "private" variable that is not exported.
// It will hold the initialized admin app.
let adminApp: FirebaseAdminApp | undefined;

function initializeAdminApp(): FirebaseAdminApp {
  // If the app is already initialized, return it.
  if (adminApp) {
    return adminApp;
  }

  // If there are already initialized apps, use the first one.
  if (admin.apps.length > 0) {
    adminApp = {
        db: admin.firestore(),
        auth: admin.auth(),
    };
    return adminApp;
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

    // Store the initialized app so we don't re-initialize.
    adminApp = {
        db: admin.firestore(),
        auth: admin.auth(),
    };
    
    return adminApp;
  } catch (error: any) {
    console.error("Failed to parse FIREBASE_SERVICE_ACCOUNT_KEY or initialize admin app", error);
    // Use a more specific error message if possible
    if (error.code === 'app/duplicate-app') {
        // This case should be handled by our checks, but as a safeguard:
        if (admin.apps[0]) {
             adminApp = {
                db: admin.firestore(),
                auth: admin.auth(),
            };
            return adminApp;
        }
    }
    throw new Error(`Invalid service account key or Firebase Admin initialization failed: ${error.message}`);
  }
}

// Export a function that returns the database instance
export const getAdminDb = () => initializeAdminApp().db;
// Export a function that returns the auth instance
export const getAdminAuth = () => initializeAdminApp().auth;
