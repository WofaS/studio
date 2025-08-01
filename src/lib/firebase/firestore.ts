
import { getFirestore, collection, getDocs, doc, updateDoc, addDoc, serverTimestamp, query, where, deleteDoc, onSnapshot, orderBy, limit, Timestamp, arrayUnion, runTransaction } from "firebase/firestore";
import { app } from "./config";
import type { ShoppingList, SupportTicket, ChatMessage, UserProfile } from "@/lib/types";

const db = getFirestore(app);

export { db };


// ===== USER FUNCTIONS =====
export async function getUsers() {
    const usersCol = collection(db, 'users');
    const userSnapshot = await getDocs(usersCol);
    const userList = userSnapshot.docs.map(doc => ({ uid: doc.id, ...doc.data()}));
    return userList as UserProfile[];
}

export async function updateUserProfile(uid: string, data: { displayName?: string, phone?: string }) {
    const userRef = doc(db, 'users', uid);
    await updateDoc(userRef, data);
}

export async function updateUserVerification(uid: string, isVerified: boolean) {
    const userRef = doc(db, 'users', uid);
    await updateDoc(userRef, { verified: isVerified });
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

export async function updateShoppingListStatus(listId: string, status: ShoppingList['status']) {
    const listRef = doc(db, 'lists', listId);
    await updateDoc(listRef, { status });
}


export async function deleteShoppingList(listId: string) {
    const listRef = doc(db, 'lists', listId);
    await deleteDoc(listRef);
}

export function getShoppingListsForShopper(
  shopperId: string,
  callback: (lists: ShoppingList[]) => void,
  onError: (error: Error) => void
) {
  const listsCol = collection(db, 'lists');
  const q = query(
    listsCol,
    where('shopperId', '==', shopperId),
    orderBy('createdAt', 'desc')
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const lists = snapshot.docs.map(
        (doc) =>
          ({
            id: doc.id,
            ...doc.data(),
          } as ShoppingList)
      );
      callback(lists);
    },
    (err) => {
      console.error('Error in getShoppingListsForShopper snapshot:', err);
      onError(err);
    }
  );
}

export function getPendingShoppingLists(
    callback: (lists: ShoppingList[]) => void,
    onError: (error: Error) => void
) {
    const listsCol = collection(db, 'lists');
    const q = query(
        listsCol,
        where('status', '==', 'Pending'),
        orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
        const lists = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        } as ShoppingList));
        callback(lists);
    }, (err) => {
        console.error('Error getting pending shopping lists:', err);
        onError(err);
    });
    return unsubscribe;
}

export function getShoppingListsForAgent(
    agentId: string,
    callback: (lists: ShoppingList[]) => void,
    onError: (error: Error) => void
) {
    const listsCol = collection(db, 'lists');
    const q = query(
        listsCol,
        where('agentId', '==', agentId),
        orderBy('createdAt', 'desc')
    );

     const unsubscribe = onSnapshot(q, (snapshot) => {
        const lists = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        } as ShoppingList));
        callback(lists);
    }, (err) => {
        console.error('Error getting agent shopping lists:', err);
        onError(err);
    });
    return unsubscribe;
}

export async function acceptShoppingList(listId: string, agentId: string, agentName: string) {
    const listRef = doc(db, 'lists', listId);
    
    await runTransaction(db, async (transaction) => {
        const listDoc = await transaction.get(listRef);
        if (!listDoc.exists() || listDoc.data().status !== 'Pending') {
            throw new Error("This job is no longer available.");
        }
        
        transaction.update(listRef, {
            agentId,
            agentName,
            status: 'Assigned'
        });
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

export function getTicketsForUser(
    userId: string,
    callback: (tickets: SupportTicket[]) => void,
    onError: (error: Error) => void
) {
    const ticketsCol = collection(db, 'tickets');
    const q = query(ticketsCol, where("userId", "==", userId), orderBy('createdAt', 'desc'));

    const unsubscribe = onSnapshot(q, (snapshot) => {
        const tickets = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        } as SupportTicket));
        callback(tickets);
    }, (err) => {
        console.error("Error in getTicketsForUser snapshot:", err);
        onError(err);
    });
    return unsubscribe;
}


export async function getAllTickets(): Promise<SupportTicket[]> {
    const ticketsCol = collection(db, 'tickets');
    const q = query(ticketsCol, orderBy('createdAt', 'desc'));
    const ticketSnapshot = await getDocs(q);
    const tickets = ticketSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
    } as SupportTicket));
    return tickets;
}

export async function updateTicketStatus(ticketId: string, status: SupportTicket['status']) {
    const ticketRef = doc(db, 'tickets', ticketId);
    await updateDoc(ticketRef, { status });
}

export async function addTicketResponse(ticketId: string, responseData: { senderId: string; senderName: string; message: string; }) {
    const ticketRef = doc(db, 'tickets', ticketId);
    await updateDoc(ticketRef, {
        responses: arrayUnion({
            ...responseData,
            createdAt: serverTimestamp()
        })
    });
}


// ===== CHAT FUNCTIONS =====
export function getChatMessages(listId: string, callback: (messages: ChatMessage[]) => void) {
    const messagesCol = collection(db, 'chats', listId, 'messages');
    const q = query(messagesCol, orderBy('timestamp', 'asc'), limit(50));

    const unsubscribe = onSnapshot(q, (querySnapshot) => {
        const messages = querySnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
        } as ChatMessage));
        callback(messages);
    });
    return unsubscribe;
}

export async function sendChatMessage(listId: string, messageData: { text: string; senderId: string; senderName: string; photoURL: string; }) {
    const messagesCol = collection(db, 'chats', listId, 'messages');
    await addDoc(messagesCol, {
        ...messageData,
        timestamp: serverTimestamp(),
    });
}
