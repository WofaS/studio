
// src/app/api/set-role/route.ts
import { config } from 'dotenv';
config();
import { NextResponse } from 'next/server';
import { getAuth } from 'firebase-admin/auth';
import { doc, updateDoc, getDoc } from 'firebase/firestore';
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
    // Do not expose internal error details to the client
    return NextResponse.json({ error: 'Failed to initialize server environment.' }, { status: 500 });
  }
  
  const { uid, newRole, currentUserId } = await request.json();

  if (!uid || !newRole || !currentUserId) {
    return NextResponse.json({ error: 'Missing required parameters: uid, newRole, and currentUserId are required.' }, { status: 400 });
  }

  const validRoles = ['Shopper', 'Agent', 'Admin'];
  if (!validRoles.includes(newRole)) {
      return NextResponse.json({ error: 'Invalid role specified.' }, { status: 400 });
  }

  const isSignup = uid === currentUserId;

  try {
    // 1. Verify the user making the request is an admin, UNLESS it's a new signup.
    if (!isSignup) {
      const isAdmin = await verifyAdmin(currentUserId);
      if (!isAdmin) {
        return NextResponse.json({ error: 'Unauthorized: User is not an admin.' }, { status: 403 });
      }
    }
    
    // Prevent the last admin from being demoted
    if (newRole !== 'Admin') {
        const adminUsers = await getAuth().listUsers(1000).then(res => res.users.filter(u => u.customClaims?.role === 'Admin'));
        const targetUserIsAdmin = adminUsers.some(admin => admin.uid === uid);

        if (adminUsers.length <= 1 && targetUserIsAdmin) {
            return NextResponse.json({ error: 'Cannot demote the last admin.' }, { status: 400 });
        }
    }


    // 2. Set the custom claim for the target user
    await getAuth().setCustomUserClaims(uid, { role: newRole });

    // 3. Update the role in the Firestore document (for display purposes)
    const userRef = doc(db, 'users', uid);
    // Check if the document exists before trying to update it
    const userDoc = await getDoc(userRef);
    if (userDoc.exists()) {
        await updateDoc(userRef, { role: newRole });
    }
    
    return NextResponse.json({ message: `Role for user ${uid} updated to ${newRole}` });

  } catch (error: any) {
    console.error('Error setting custom role:', error);
    const errorMessage = error.code === 'auth/user-not-found' ? 'The specified user was not found.' : 'Failed to set user role.';
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}
