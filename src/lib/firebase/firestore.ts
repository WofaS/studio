
import { getFirestore, collection, getDocs, doc, updateDoc, addDoc, serverTimestamp, query, where, deleteDoc } from "firebase/firestore";
import { app } from "./config";
import type { ShoppingList } from "@/lib/types";

const db = getFirestore(app);

export { db };


// Function to get all users
export async function getUsers() {
    const usersCol = collection(db, 'users');
    const userSnapshot = await getDocs(usersCol);
    const userList = userSnapshot.docs.map(doc => ({ uid: doc.id, ...doc.data()}));
    return userList;
}

// THIS FUNCTION IS NOW DEPRECATED AND HANDLED BY THE /api/set-role ENDPOINT
// It is kept here to avoid breaking other parts of the app that might still reference it.
export async function updateUserRole(uid: string, role: 'Shopper' | 'Agent' | 'Admin') {
    console.warn("updateUserRole is deprecated. Role updates should be handled by the /api/set-role endpoint.");
    const userRef = doc(db, 'users', uid);
    await updateDoc(userRef, {
        role: role
    });
}

// Function to update a user's profile data
export async function updateUserProfile(uid: string, data: { displayName?: string, phone?: string }) {
    const userRef = doc(db, 'users', uid);
    await updateDoc(userRef, data);
}

// Function to create a new shopping list
export async function createShoppingList(listData: Omit<ShoppingList, 'id' | 'createdAt'>) {
    const listsCol = collection(db, 'lists');
    const docRef = await addDoc(listsCol, {
        ...listData,
        createdAt: serverTimestamp()
    });
    return docRef.id;
}

// Function to update an existing shopping list
export async function updateShoppingList(listId: string, data: Partial<ShoppingList>) {
    const listRef = doc(db, 'lists', listId);
    await updateDoc(listRef, data);
}

// Function to delete a shopping list
export async function deleteShoppingList(listId: string) {
    const listRef = doc(db, 'lists', listId);
    await deleteDoc(listRef);
}


// Function to get all shopping lists for a specific shopper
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
