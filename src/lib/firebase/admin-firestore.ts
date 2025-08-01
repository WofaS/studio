:'use server';

import { getAdminDb } from '@/lib/firebase/admin';
import type { UserProfile, SupportTicket } from '@/lib/types';

export async function getAdminUsers(): Promise<UserProfile[]> {
    const db = getAdminDb();
    const usersSnapshot = await db.collection('users').get();
    const users = usersSnapshot.docs.map(doc => ({
        uid: doc.id,
        ...doc.data()
    } as UserProfile));
    return users;
}

export async function getAdminAllTickets(): Promise<SupportTicket[]> {
    const db = getAdminDb();
    const ticketsSnapshot = await db.collection('tickets').orderBy('createdAt', 'desc').get();
    const tickets = ticketsSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
    } as SupportTicket));
    return tickets;
}
