// src/app/api/set-role/route.ts
import { NextResponse } from 'next/server';
import { getAuth } from 'firebase-admin/auth';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase/firestore';
import { initializeAdminApp } from '@/lib/firebase/admin';

export async function POST(request: Request) {
  try {
    await initializeAdminApp();
  } catch (error: any) {
    console.error('Error initializing admin app:', error);
    return NextResponse.json({ error: 'Failed to initialize server environment.' }, { status: 500 });
  }
  
  const { uid, newRole, currentUserId } = await request.json();

  if (!uid || !newRole || !currentUserId) {
    return NextResponse.json({ error: 'Missing required parameters' }, { status: 400 });
  }

  // Self-assignment during signup is a special case.
  // The user is creating themselves, so their uid is the same as currentUserId.
  const isSignup = uid === currentUserId;

  try {
    // 1. Verify the user making the request is an admin, UNLESS it's a new signup.
    if (!isSignup) {
      const currentUserAuth = await getAuth().getUser(currentUserId);
      if (currentUserAuth.customClaims?.role !== 'Admin') {
        return NextResponse.json({ error: 'Unauthorized: User is not an admin.' }, { status: 403 });
      }
    }

    // 2. Set the custom claim for the target user
    await getAuth().setCustomUserClaims(uid, { role: newRole });

    // 3. Update the role in the Firestore document (for display purposes)
    const userRef = doc(db, 'users', uid);
    await updateDoc(userRef, { role: newRole });
    
    return NextResponse.json({ message: `Role for user ${uid} updated to ${newRole}` });

  } catch (error: any) {
    console.error('Error setting custom role:', error);
    const errorMessage = error.code === 'auth/user-not-found' ? 'The specified user was not found.' : error.message;
    return NextResponse.json({ error: errorMessage || 'Failed to set user role.' }, { status: 500 });
  }
}
