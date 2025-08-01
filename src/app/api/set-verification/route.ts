
// src/app/api/set-verification/route.ts
import { config } from 'dotenv';
config();
import { NextResponse } from 'next/server';
import { getAuth } from 'firebase-admin/auth';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase/firestore';
import { initializeAdminApp } from '@/lib/firebase/admin';

async function verifyAdmin(uid: string) {
    const user = await getAuth().getUser(uid);
    return user.customClaims?.role === 'Admin';
}

export async function POST(request: Request) {
  try {
    await initializeAdminApp();
  } catch (error: any) {
    console.error('Error initializing admin app:', error);
    return NextResponse.json({ error: 'Failed to initialize server environment.' }, { status: 500 });
  }
  
  const { uid, isVerified, currentUserId } = await request.json();

  if (!uid || typeof isVerified !== 'boolean' || !currentUserId) {
    return NextResponse.json({ error: 'Missing required parameters: uid, isVerified, and currentUserId are required.' }, { status: 400 });
  }

  try {
    // 1. Verify the user making the request is an admin
    const isAdmin = await verifyAdmin(currentUserId);
    if (!isAdmin) {
      return NextResponse.json({ error: 'Unauthorized: User is not an admin.' }, { status: 403 });
    }
    
    // 2. Update the verified status in the Firestore document
    const userRef = doc(db, 'users', uid);
    await updateDoc(userRef, { verified: isVerified });
    
    return NextResponse.json({ message: `Verification status for user ${uid} updated to ${isVerified}` });

  } catch (error: any) {
    console.error('Error setting verification status:', error);
    return NextResponse.json({ error: 'Failed to set verification status.' }, { status: 500 });
  }
}
