


import { getFirestore, collection, getDocs, doc, updateDoc, addDoc, serverTimestamp, query, where, deleteDoc, onSnapshot, orderBy, limit } from "firebase/firestore";
import { app } from "./config";
import type { ShoppingList, SupportTicket, ChatMessage } from "@/lib/types";

const db = getFirestore(app);

export { db };


// ===== USER FUNCTIONS =====
export async function getUsers() {
    const usersCol = collection(db, 'users');
    const userSnapshot = await getDocs(usersCol);
    const userList = userSnapshot.docs.map(doc => ({ uid: doc.id, ...doc.data()}));
    return userList;
}

// THIS FUNCTION IS NOW DEPRECATED AND HANDLED BY THE /api/set-role ENDPOINT
export async function updateUserRole(uid: string, role: 'Shopper' | 'Agent' | 'Admin') {
    console.warn("updateUserRole is deprecated. Role updates should be handled by the /api/set-role endpoint.");
    const userRef = doc(db, 'users', uid);
    await updateDoc(userRef, {
        role: role
    });
}

export async function updateUserProfile(uid: string, data: { displayName?: string, phone?: string }) {
    const userRef = doc(db, 'users', uid);
    await updateDoc(userRef, data);
}


// ===== SHOPPING LIST FUNCTIONS =====
export async function createShoppingList(listData: Omit<ShoppingList, 'id' | 'createdAt'>) {
    const listsCol = collection(db, 'lists');
    const docRef = await addDoc(listsCol, {
        ...listData,
        createdAt: serverTimestamp()
    });
    return docRef.id;
}

export async function updateShoppingList(listId: string, data: Partial<ShoppingList>) {
    const listRef = doc(db, 'lists', listId);
    await updateDoc(listRef, data);
}

export async function deleteShoppingList(listId: string) {
    const listRef = doc(db, 'lists', listId);
    await deleteDoc(listRef);
}

export async function getShoppingListsForShopper(shopperId: string): Promise<ShoppingList[]> {
    const listsCol = collection(db, 'lists');
    const q = query(listsCol, where("shopperId", "==", shopperId));
    const listSnapshot = await getDocs(q);
    const lists = listSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
    } as ShoppingList));
    // Sort by creation date, most recent first
    return lists.sort((a, b) => {
        const aTime = (a.createdAt as any)?.seconds ?? a.createdAt;
        const bTime = (b.createdAt as any)?.seconds ?? b.createdAt;
        return bTime - aTime;
    });
}


// ===== SUPPORT TICKET FUNCTIONS =====

export async function createSupportTicket(ticketData: Omit<SupportTicket, 'id' | 'createdAt'>) {
    const ticketsCol = collection(db, 'tickets');
    const docRef = await addDoc(ticketsCol, {
        ...ticketData,
        createdAt: serverTimestamp()
    });
    return docRef.id;
}

export async function getTicketsForUser(userId: string): Promise<SupportTicket[]> {
    const ticketsCol = collection(db, 'tickets');
    const q = query(ticketsCol, where("userId", "==", userId));
    const ticketSnapshot = await getDocs(q);
    const tickets = ticketSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
    } as SupportTicket));
    return tickets.sort((a, b) => {
        const aTime = (a.createdAt as any)?.seconds ?? a.createdAt;
        const bTime = (b.createdAt as any)?.seconds ?? b.createdAt;
        return bTime - aTime;
    });
}

export async function getAllTickets(): Promise<SupportTicket[]> {
    const ticketsCol = collection(db, 'tickets');
    const ticketSnapshot = await getDocs(ticketsCol);
    const tickets = ticketSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
    } as SupportTicket));
     return tickets.sort((a, b) => {
        const aTime = (a.createdAt as any)?.seconds ?? a.createdAt;
        const bTime = (b.createdAt as any)?.seconds ?? b.createdAt;
        return bTime - aTime;
    });
}

export async function updateTicketStatus(ticketId: string, status: SupportTicket['status']) {
    const ticketRef = doc(db, 'tickets', ticketId);
    await updateDoc(ticketRef, { status });
}


// ===== CHAT FUNCTIONS =====
export function getChatMessages(listId: string, callback: (messages: ChatMessage[]) => void) {
    const messagesCol = collection(db, 'chats', listId, 'messages');
    const q = query(messagesCol, orderBy('timestamp', 'asc'), limit(50));

    return onSnapshot(q, (querySnapshot) => {
        const messages = querySnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
        } as ChatMessage));
        callback(messages);
    });
}

export async function sendChatMessage(listId: string, messageData: { text: string; senderId: string; senderName: string; photoURL: string; }) {
    const messagesCol = collection(db, 'chats', listId, 'messages');
    await addDoc(messagesCol, {
        ...messageData,
        timestamp: serverTimestamp(),
    });
}
