
'use server';

import { getAdminDb } from '@/lib/firebase/admin';
import type { UserProfile, SupportTicket, ShoppingList } from '@/lib/types';

export async function getAdminUsers(): Promise<UserProfile[]> {
    const db = getAdminDb();
    const usersSnapshot = await db.collection('users').get();
    const users = usersSnapshot.docs.map(doc => {
        const data = doc.data();
        // Serialize Firestore Timestamps to numbers to pass from Server to Client components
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
        // Serialize Firestore Timestamps to numbers to pass from Server to Client components
        if (data.createdAt && typeof data.createdAt.toMillis === 'function') {
            data.createdAt = data.createdAt.toMillis();
        }
        // Also serialize timestamps within the nested responses array
        if (data.responses && Array.isArray(data.responses)) {
            data.responses = data.responses.map((res: any) => {
                if (res.createdAt && typeof res.createdAt.toMillis === 'function') {
                   return { ...res, createdAt: res.createdAt.toMillis() };
                }
                return res;
            });
        }
        return {
            id: doc.id,
            ...data
        } as SupportTicket;
    });
    return tickets;
}

export async function getAdminAllShoppingLists(): Promise<ShoppingList[]> {
    const db = getAdminDb();
    const listsSnapshot = await db.collection('lists').orderBy('createdAt', 'desc').get();
    const lists = listsSnapshot.docs.map(doc => {
        const data = doc.data();
        // Serialize Firestore Timestamps to numbers to pass from Server to Client components
        if (data.createdAt && typeof data.createdAt.toMillis === 'function') {
            data.createdAt = data.createdAt.toMillis();
        }
        return {
            id: doc.id,
            ...data
        } as ShoppingList;
    });
    return lists;
}
