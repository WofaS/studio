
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
    
    const projectId = process.env.FIREBASE_PROJECT_ID;
    const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
    const privateKey = process.env.FIREBASE_PRIVATE_KEY;
    const storageBucket = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET;

    if (!projectId || !clientEmail || !privateKey || !storageBucket) {
        throw new Error('Missing required Firebase environment variables.');
    }
    
    // Replace the escaped newlines with actual newlines
    const formattedPrivateKey = privateKey.replace(/\\n/g, '\n');

    try {
        const serviceAccount = {
            projectId,
            clientEmail,
            privateKey: formattedPrivateKey,
        };

        adminApp = admin.initializeApp({
            credential: admin.credential.cert(serviceAccount),
            storageBucket: storageBucket,
        });
        
        return adminApp;
    } catch (error: any) {
        console.error("Failed to initialize Firebase Admin app:", error);
        
        if (error.code === 'app/duplicate-app') {
            const existingApp = getApps()[0];
            if (existingApp) {
                adminApp = existingApp;
                return adminApp;
            }
        }
        throw new Error(`Firebase Admin initialization failed: ${error.message}`);
    }
}

// Export a function that returns the database instance
export const getAdminDb = () => admin.firestore(initializeAdminApp());
// Export a function that returns the auth instance
export const getAdminAuth = () => admin.auth(initializeAdminApp());
// Export a function that returns the storage instance
export const getAdminStorage = () => admin.storage(initializeAdminApp());
