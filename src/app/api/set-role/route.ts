// src/app/api/set-role/route.ts
import { NextResponse } from 'next/server';
import { getAuth } from 'firebase-admin/auth';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase/firestore';
import { initializeAdminApp } from '@/lib/firebase/admin';

export async function POST(request: Request) {
  await initializeAdminApp();
  
  const { uid, newRole, currentUserId } = await request.json();

  if (!uid || !newRole || !currentUserId) {
    return NextResponse.json({ error: 'Missing required parameters' }, { status: 400 });
  }

  try {
    // 1. Verify the user making the request is an admin
    const currentUserAuth = await getAuth().getUser(currentUserId);
    if (currentUserAuth.customClaims?.role !== 'Admin') {
      return NextResponse.json({ error: 'Unauthorized: User is not an admin.' }, { status: 403 });
    }

    // 2. Set the custom claim for the target user
    await getAuth().setCustomUserClaims(uid, { role: newRole });

    // 3. Update the role in the Firestore document (for display purposes)
    const userRef = doc(db, 'users', uid);
    await updateDoc(userRef, { role: newRole });
    
    return NextResponse.json({ message: `Role for user ${uid} updated to ${newRole}` });

  } catch (error: any) {
    console.error('Error setting custom role:', error);
    return NextResponse.json({ error: error.message || 'Failed to set user role.' }, { status: 500 });
  }
}
