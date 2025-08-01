'use server';

import { getAdminDb } from '@/lib/firebase/admin';
import type { UserProfile, SupportTicket } from '@/lib/types';

export async function getAdminUsers(): Promise<UserProfile[]> {
    const db = getAdminDb();
    const usersSnapshot = await db.collection('users').get();
    const users = usersSnapshot.docs.map(doc => {
        const data = doc.data();
        // Serialize Firestore Timestamps to numbers
        if (data.createdAt && typeof data.createdAt.toMillis === 'function') {
            data.createdAt = data.createdAt.toMillis();
        }
        return {
            uid: doc.id,
            ...data
        } as UserProfile;
    });
    return users;
}

export async function getAdminAllTickets(): Promise<SupportTicket[]> {
    const db = getAdminDb();
    const ticketsSnapshot = await db.collection('tickets').orderBy('createdAt', 'desc').get();
    const tickets = ticketsSnapshot.docs.map(doc => {
        const data = doc.data();
        // Serialize Firestore Timestamps to numbers
        if (data.createdAt && typeof data.createdAt.toMillis === 'function') {
            data.createdAt = data.createdAt.toMillis();
        }
        return {
            id: doc.id,
            ...data
        } as SupportTicket;
    });
    return tickets;
}
