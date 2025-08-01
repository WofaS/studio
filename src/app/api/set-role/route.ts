
// src/app/api/set-role/route.ts
'use server';

import { NextResponse } from 'next/server';
import { getAdminAuth, getAdminDb } from '@/lib/firebase/admin';

async function verifyAdmin(uid: string) {
    const auth = getAdminAuth();
    try {
        const user = await auth.getUser(uid);
        return user.customClaims?.role === 'Admin';
    } catch (error) {
        console.error(`Error verifying admin status for UID: ${uid}`, error);
        return false;
    }
}

export async function POST(request: Request) {
  const auth = getAdminAuth();
  const db = getAdminDb();
  
  const { uid, newRole, currentUserId } = await request.json();

  if (!uid || !newRole || !currentUserId) {
    return NextResponse.json({ error: 'Missing required parameters: uid, newRole, and currentUserId are required.' }, { status: 400 });
  }

  const validRoles = ['Shopper', 'Agent', 'Admin'];
  if (!validRoles.includes(newRole)) {
      return NextResponse.json({ error: 'Invalid role specified.' }, { status: 400 });
  }

  // A user signing up is allowed to set their own initial role.
  const isSelfRoleSet = uid === currentUserId;

  try {
    // 1. Verify the user making the request is an admin, UNLESS it's a new signup.
    if (!isSelfRoleSet) {
      const isAdmin = await verifyAdmin(currentUserId);
      if (!isAdmin) {
        return NextResponse.json({ error: 'Unauthorized: User is not an admin.' }, { status: 403 });
      }
    }
    
    // Prevent the last admin from being demoted
    if (newRole !== 'Admin') {
        const userToDemote = await auth.getUser(uid);
        if(userToDemote.customClaims?.role === 'Admin') {
            const adminUsersList = await auth.listUsers(1000);
            const adminUsers = adminUsersList.users.filter(u => u.customClaims?.role === 'Admin');
            
            if (adminUsers.length <= 1) {
                return NextResponse.json({ error: 'Cannot demote the last admin.' }, { status: 400 });
            }
        }
    }


    // 2. Set the custom claim for the target user. This is the source of truth for security.
    await auth.setCustomUserClaims(uid, { role: newRole });

    // 3. Update the role in the Firestore document (for display purposes)
    const userRef = db.collection('users').doc(uid);
    // Use set with merge to create the doc if it doesn't exist, or update if it does.
    // This is safer for new signups.
    await userRef.set({ role: newRole }, { merge: true });
    
    return NextResponse.json({ message: `Role for user ${uid} updated to ${newRole}` });

  } catch (error: any) {
    console.error('Error setting custom role:', error);
    const errorMessage = error.code === 'auth/user-not-found' ? 'The specified user was not found.' : 'Failed to set user role.';
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}
