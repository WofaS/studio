
import { getFirestore, collection, getDocs, doc, updateDoc, addDoc, serverTimestamp, query, where, deleteDoc, onSnapshot, orderBy, limit, Timestamp, arrayUnion, runTransaction, getDoc, writeBatch, increment } from "firebase/firestore";
import { app } from "./config";
import type { ShoppingList, SupportTicket, ChatMessage, UserProfile, TicketResponse, Notification, AgentPaymentDetails, ShopperPaymentProof, DisputeMessage, Rating } from "@/lib/types";
import { uploadFileWithProgress } from "./storage";
import { getCommissionRate } from "./settings";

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
export async function createShoppingList(listData: Omit<ShoppingList, 'id' | 'createdAt' | 'commissionRate' | 'budgetPaid' | 'commissionPaid' | 'disputeOpen' | 'dispute'>) {
    const listsCol = collection(db, 'lists');
    const commissionRate = await getCommissionRate();

    const docRef = await addDoc(listsCol, {
        ...listData,
        commissionRate: commissionRate,
        budgetPayment: { requested: false, paid: false, confirmed: false },
        commissionPayment: { requested: false, paid: false, confirmed: false },
        disputeOpen: false, // For legacy queries
        createdAt: serverTimestamp(),
        // Legacy fields for safety
        budgetPaid: false, 
        commissionPaid: false,
    });
    return docRef.id;
}

export async function updateShoppingList(listId: string, data: Partial<ShoppingList>) {
    const listRef = doc(db, 'lists', listId);
    await updateDoc(listRef, data);
}

export async function updateShoppingListStatus(listId: string, status: ShoppingList['status']) {
    const listRef = doc(db, 'lists', listId);
    const listSnap = await getDoc(listRef);
    if (!listSnap.exists()) {
        throw new Error(`List with id ${listId} does not exist.`);
    }
    const listData = listSnap.data() as ShoppingList;

    const updateData: any = { status };

    // If an agent cancels a job AFTER the shopper has paid the budget, automatically open a dispute
    if (status === 'Cancelled' && listData.budgetPayment?.paid) {
        updateData.disputeOpen = true;
        updateData.dispute = {
            raisedBy: 'Agent',
            reason: 'Agent cancelled the job after shopper paid the budget.',
            status: 'Awaiting Admin',
            createdAt: Timestamp.now(),
            history: [{
                status: 'Awaiting Admin',
                updatedAt: Timestamp.now(),
                updatedBy: 'system'
            }]
        };
    }

    await updateDoc(listRef, updateData);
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
  if (!shopperId) {
    onError(new Error("Shopper ID is not provided."));
    return () => {};
  }
  const listsCol = collection(db, 'lists');
  const q = query(
    listsCol,
    where('shopperId', '==', shopperId),
    orderBy('createdAt', 'desc')
  );

  const unsubscribe = onSnapshot(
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
  return unsubscribe;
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
    if (!agentId) {
        onError(new Error("Agent ID is not provided."));
        return () => {};
    }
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

// ===== PAYMENT, RATING & DISPUTE FUNCTIONS =====

export async function requestPayment(listId: string, type: 'budget' | 'commission', details: AgentPaymentDetails) {
    const listRef = doc(db, 'lists', listId);
    const key = type === 'budget' ? 'budgetPayment' : 'commissionPayment';
    
    await updateDoc(listRef, {
        [`${key}.requested`]: true,
        [`${key}.agentPaymentDetails`]: details,
    });
}


export async function submitPaymentProof(
    listId: string, 
    type: 'budget' | 'commission', 
    proof: ShopperPaymentProof,
    onProgress: (progress: number) => void
) {
    const listRef = doc(db, 'lists', listId);
    
    let finalProofValue: string;

    if (proof.type === 'image' && typeof proof.value !== 'string') {
        const file = (proof.value as unknown as FileList)[0];
        if (file) {
            finalProofValue = await uploadFileWithProgress(file, `paymentProofs/${listId}`, onProgress);
        } else {
            throw new Error("Image file not provided for upload.");
        }
    } else {
        finalProofValue = proof.value as string;
    }

    const key = type === 'budget' ? 'budgetPayment' : 'commissionPayment';

    const proofData: ShopperPaymentProof = {
        type: proof.type,
        value: finalProofValue,
        createdAt: Timestamp.now(),
    }

    await updateDoc(listRef, { 
        [`${key}.paid`]: true,
        [`${key}.shopperProof`]: proofData,
        ...(type === 'budget' && { budgetPaid: true }), 
        ...(type === 'commission' && { commissionPaid: true }),
    });
}


export async function confirmPayment(listId: string, type: 'budget' | 'commission') {
    const listRef = doc(db, 'lists', listId);
    const key = type === 'budget' ? 'budgetPayment.confirmed' : 'commissionPayment.confirmed';
    await updateDoc(listRef, { [key]: true });
}

export async function submitRating(listId: string, fromRole: 'Shopper' | 'Agent', ratingData: Omit<Rating, 'from' | 'createdAt'>) {
    const listRef = doc(db, 'lists', listId);

    await runTransaction(db, async (transaction) => {
        const listDoc = await transaction.get(listRef);
        if (!listDoc.exists()) {
            throw new Error("List does not exist.");
        }
        const listData = listDoc.data() as ShoppingList;

        const isShopperRating = fromRole === 'Shopper';
        const userToRateId = isShopperRating ? listData.agentId : listData.shopperId;
        if (!userToRateId) throw new Error("Could not find user to rate.");

        const ratingField = isShopperRating ? 'shopperHasRated' : 'agentHasRated';
        if (listData[ratingField]) {
            throw new Error("You have already rated for this transaction.");
        }

        const userToRateRef = doc(db, 'users', userToRateId);
        const userToRateDoc = await transaction.get(userToRateRef);
        const userToRateData = userToRateDoc.exists() ? userToRateDoc.data() as UserProfile : null;
        
        const oldRating = userToRateData?.rating?.average ?? 0;
        const oldRatingCount = userToRateData?.rating?.count ?? 0;
        const newRatingCount = oldRatingCount + 1;
        const newAverageRating = ((oldRating * oldRatingCount) + ratingData.rating) / newRatingCount;

        // Update the user's average rating
        transaction.set(userToRateRef, {
            rating: {
                average: newAverageRating,
                count: increment(1)
            }
        }, { merge: true });

        // Update the list to show that a rating has been submitted
        transaction.update(listRef, { [ratingField]: true });

        // Save the rating details in a subcollection for history
        const ratingRef = doc(collection(db, 'lists', listId, 'ratings'));
        transaction.set(ratingRef, { ...ratingData, from: fromRole, createdAt: Timestamp.now() });
    });
}


export async function raiseDispute(listId: string, reason: string, raisedBy: 'Shopper' | 'Agent') {
    const listRef = doc(db, 'lists', listId);
    const listDoc = await getDoc(listRef);

    if (!listDoc.exists()) {
        throw new Error("List does not exist.");
    }
    const listData = listDoc.data() as ShoppingList;

    if (listData.dispute) {
        throw new Error("A dispute has already been raised for this list.");
    }

    const now = Timestamp.now();
    const disputeData = {
        raisedBy,
        reason,
        status: 'Negotiating',
        createdAt: now,
        history: [{
            status: 'Negotiating',
            updatedAt: now,
            updatedBy: raisedBy,
        }]
    };

    const batch = writeBatch(db);

    // Update the list with dispute info
    batch.update(listRef, { 
        disputeOpen: true,
        dispute: disputeData 
    });

    // Notify Admins
    const usersRef = collection(db, 'users');
    const adminQuery = query(usersRef, where('role', '==', 'Admin'));
    const adminSnapshot = await getDocs(adminQuery);
    
    if (!adminSnapshot.empty) {
        adminSnapshot.forEach(adminDoc => {
            const notifRef = doc(collection(db, 'notifications'));
            batch.set(notifRef, {
                recipientId: adminDoc.id,
                message: `New dispute raised for "${listData.listName}" by ${raisedBy}.`,
                link: `/admin/disputes`,
                read: false,
                createdAt: serverTimestamp(),
            });
        });
    }

    // Notify the other party
    const otherPartyId = raisedBy === 'Shopper' ? listData.agentId : listData.shopperId;
    const otherPartyRole = raisedBy === 'Shopper' ? 'agent' : 'shopper';

    if (otherPartyId) {
        const notifRef = doc(collection(db, 'notifications'));
        batch.set(notifRef, {
            recipientId: otherPartyId,
            message: `A dispute has been raised on the list "${listData.listName}".`,
            link: `/${otherPartyRole}`,
            read: false,
            createdAt: serverTimestamp(),
        });
    }

    await batch.commit();
}


export async function updateDisputeStatus(listId: string, status: 'Negotiating' | 'Awaiting Admin' | 'Resolved', updatedBy: string) {
    const listRef = doc(db, 'lists', listId);
    const now = Timestamp.now();
    const historyEntry = {
        status,
        updatedAt: now,
        updatedBy: updatedBy,
    };
    const updateData: any = {
        'dispute.status': status,
        'dispute.history': arrayUnion(historyEntry)
    };
    if (status === 'Resolved') {
        updateData['dispute.resolvedAt'] = now;
        updateData['disputeOpen'] = false;
    }
    await updateDoc(listRef, updateData);
}

export async function resolveDispute(listId: string, resolution: string) {
    const listRef = doc(db, 'lists', listId);
    const now = Timestamp.now();
    await updateDoc(listRef, {
        'dispute.status': 'Resolved',
        'dispute.resolution': resolution,
        'dispute.resolvedAt': now,
        disputeOpen: false,
        'dispute.history': arrayUnion({
            status: 'Resolved',
            updatedAt: now,
            updatedBy: 'admin' // Assume admin is resolving
        })
    });
}

export function getDisputedLists(
  callback: (lists: ShoppingList[]) => void,
  onError: (error: Error) => void
) {
  const listsCol = collection(db, 'lists');
  const q = query(
    listsCol,
    where('dispute', '!=', null),
    orderBy('dispute.createdAt', 'desc')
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
      console.error('Error in getDisputedLists snapshot:', err);
      onError(err);
    }
  );
}

export function getDisputeMessages(listId: string, callback: (messages: DisputeMessage[]) => void, onError: (error: Error) => void) {
    const messagesCol = collection(db, 'disputes', listId, 'messages');
    const q = query(messagesCol, orderBy('createdAt', 'asc'), limit(50));

    return onSnapshot(q, (snapshot) => {
        const messages = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
        } as DisputeMessage));
        callback(messages);
    }, onError);
}

export async function sendDisputeMessage(listId: string, messageData: Omit<DisputeMessage, 'id' |'createdAt'>) {
    const messagesCol = collection(db, 'disputes', listId, 'messages');
    await addDoc(messagesCol, {
        ...messageData,
        createdAt: serverTimestamp(),
    });
}


// ===== SUPPORT TICKET FUNCTIONS =====

export async function createSupportTicket(ticketData: Omit<SupportTicket, 'id' | 'createdAt' | 'responses' | 'mediaUrls'>, files: FileList | null, onProgress: (progress: number) => void) {
    const mediaUrls: string[] = [];
    if (files && files.length > 0) {
       let totalProgress = 0;
       const fileProgress: { [key: string]: number } = {};
       const filesArray = Array.from(files);

       const updateOverallProgress = () => {
           const progresses = Object.values(fileProgress);
           totalProgress = progresses.reduce((acc, p) => acc + p, 0) / progresses.length;
           onProgress(totalProgress);
       };

       const uploadPromises = filesArray.map(file => {
           fileProgress[file.name] = 0;
           return uploadFileWithProgress(file, `tickets/${ticketData.userId}`, (progress) => {
               fileProgress[file.name] = progress;
               updateOverallProgress();
           });
       });
       const urls = await Promise.all(uploadPromises);
       mediaUrls.push(...urls);
    }

    const ticketsCol = collection(db, 'tickets');
    const docRef = await addDoc(ticketsCol, {
        ...ticketData,
        mediaUrls,
        responses: [],
        createdAt: serverTimestamp()
    });

    const usersRef = collection(db, 'users');
    const q = query(usersRef, where('role', '==', 'Admin'));
    const adminSnapshot = await getDocs(q);
    
    if (!adminSnapshot.empty) {
        const batch = writeBatch(db);
        adminSnapshot.forEach(adminDoc => {
            const notifRef = doc(collection(db, 'notifications'));
            batch.set(notifRef, {
                recipientId: adminDoc.id,
                message: `New support ticket: "${ticketData.subject}"`,
                link: `/admin/support`,
                read: false,
                createdAt: serverTimestamp(),
            });
        });
        await batch.commit();
    }
    return docRef.id;
}


export function getTicketsForUser(
    userId: string,
    callback: (tickets: SupportTicket[]) => void,
    onError: (error: Error) => void
) {
     if (!userId) {
        onError(new Error("User ID is not provided."));
        return () => {};
    }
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


export function getAdminAllTicketsRT(
    callback: (tickets: SupportTicket[]) => void,
    onError: (error: Error) => void
) {
    const ticketsCol = collection(db, 'tickets');
    const q = query(ticketsCol, orderBy('createdAt', 'desc'));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
        const tickets = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        } as SupportTicket));
        callback(tickets);
    }, (err) => {
        console.error("Error in getAdminAllTicketsRT snapshot:", err);
        onError(err);
    });

    return unsubscribe;
}


export async function updateTicketStatus(ticketId: string, status: SupportTicket['status']) {
    const ticketRef = doc(db, 'tickets', ticketId);
    await updateDoc(ticketRef, { status });
}

export async function addTicketResponse(
    ticketId: string,
    responseData: Omit<TicketResponse, 'createdAt' | 'mediaUrls' | 'message'>,
    message: string,
    files: FileList | null,
    onProgress: (progress: number) => void
) {
    const mediaUrls: string[] = [];
    if (files && files.length > 0) {
        const filesArray = Array.from(files);
        const fileProgress: { [key: string]: number } = {};

        const updateOverallProgress = () => {
            const progresses = Object.values(fileProgress);
            const totalProgress = progresses.reduce((acc, p) => acc + p, 0) / progresses.length;
            onProgress(totalProgress);
        };
        
        const uploadPromises = filesArray.map(file => {
            fileProgress[file.name] = 0;
            return uploadFileWithProgress(file, `tickets/${ticketId}`, (progress) => {
                fileProgress[file.name] = progress;
                updateOverallProgress();
            });
        });

        const urls = await Promise.all(uploadPromises);
        mediaUrls.push(...urls);
    }

    const ticketRef = doc(db, 'tickets', ticketId);
    
    const ticketDocBeforeUpdate = await getDoc(ticketRef);
    if (!ticketDocBeforeUpdate.exists()) {
        throw new Error("Ticket not found.");
    }
    const ticketDataBeforeUpdate = ticketDocBeforeUpdate.data() as SupportTicket;
    
    await updateDoc(ticketRef, {
        responses: arrayUnion({
            ...responseData,
            message,
            mediaUrls,
            createdAt: Timestamp.now()
        }),
        status: ticketDataBeforeUpdate.status === 'Closed' ? 'Open' : ticketDataBeforeUpdate.status,
    });
    
    const ticketDoc = await getDoc(ticketRef);
    if(!ticketDoc.exists()) return;

    const ticketData = ticketDoc.data() as SupportTicket;
    const isFromAdmin = responseData.senderRole === 'Admin';
    const batch = writeBatch(db);

    if (isFromAdmin) {
        const notifRef = doc(collection(db, 'notifications'));
        batch.set(notifRef, {
            recipientId: ticketData.userId,
            message: `You have a new reply on your ticket: "${ticketData.subject}"`,
            link: `/${ticketData.userRole?.toLowerCase()}/support`,
            read: false,
            createdAt: serverTimestamp(),
        });
    } else {
        const usersRef = collection(db, 'users');
        const q = query(usersRef, where('role', '==', 'Admin'));
        const adminSnapshot = await getDocs(q);
        
        if (!adminSnapshot.empty) {
            adminSnapshot.forEach(adminDoc => {
                const notifRef = doc(collection(db, 'notifications'));
                batch.set(notifRef, {
                    recipientId: adminDoc.id,
                    message: `New reply from ${responseData.senderName} on ticket: "${ticketData.subject}"`,
                    link: `/admin/support`,
                    read: false,
                    createdAt: serverTimestamp(),
                });
            });
        }
    }
    
    await batch.commit();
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

// ===== NOTIFICATION FUNCTIONS =====

export function getNotificationsForUser(
    userId: string,
    callback: (notifications: Notification[]) => void,
    onError: (error: Error) => void
) {
    if (!userId) {
        onError(new Error("User ID is not provided."));
        return () => {};
    }
    const notifsCol = collection(db, 'notifications');
    const q = query(
        notifsCol,
        where('recipientId', '==', userId),
        orderBy('createdAt', 'desc'),
        limit(10)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
        const notifications = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        } as Notification));
        callback(notifications);
    }, (err) => {
        console.error('Error getting notifications:', err);
        onError(err);
    });

    return unsubscribe;
}

export async function markNotificationsAsRead(userId: string) {
    const notifsCol = collection(db, 'notifications');
    const q = query(
        notifsCol,
        where('recipientId', '==', userId),
        where('read', '==', false)
    );
    const snapshot = await getDocs(q);
    if (snapshot.empty) return;

    const batch = writeBatch(db);
    snapshot.docs.forEach(doc => {
        batch.update(doc.ref, { read: true });
    });
    await batch.commit();
}
