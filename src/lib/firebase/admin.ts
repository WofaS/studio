
import 'dotenv/config';
import admin from 'firebase-admin';
import { getApps } from 'firebase-admin/app';

// This is a "private" variable that is not exported.
// It will hold the initialized admin app.
let adminApp: admin.app.App | undefined;

function initializeAdminApp(): admin.app.App {
    // If the app is already initialized, return it.
    if (adminApp) {
        return adminApp;
    }

    // If there are already initialized apps, use the first one.
    if (getApps().length > 0) {
        adminApp = getApps()[0];
        if (adminApp) {
            return adminApp;
        }
    }
    
    const serviceAccountString = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;
    
    if (!serviceAccountString) {
        throw new Error('Missing FIREBASE_SERVICE_ACCOUNT_KEY environment variable. Cannot initialize admin app.');
    }

    try {
        const serviceAccount = JSON.parse(serviceAccountString);

        // This is the critical fix. The storageBucket URL must be provided.
        adminApp = admin.initializeApp({
            credential: admin.credential.cert(serviceAccount),
            storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
        });
        
        return adminApp;
    } catch (error: any) {
        console.error("Failed to parse FIREBASE_SERVICE_ACCOUNT_KEY or initialize admin app", error);
        // Use a more specific error message if possible
        if (error.code === 'app/duplicate-app') {
            // This case should be handled by our checks, but as a safeguard:
            const existingApp = getApps()[0];
            if (existingApp) {
                adminApp = existingApp;
                return adminApp;
            }
        }
        throw new Error(`Invalid service account key or Firebase Admin initialization failed: ${error.message}`);
    }
}

// Export a function that returns the database instance
export const getAdminDb = () => admin.firestore(initializeAdminApp());
// Export a function that returns the auth instance
export const getAdminAuth = () => admin.auth(initializeAdminApp());
// Export a function that returns the storage instance
export const getAdminStorage = () => admin.storage(initializeAdminApp());

