import { getFirestore, collection, getDocs, doc, updateDoc, addDoc, serverTimestamp } from "firebase/firestore";
import { app } from "./config";
import type { ShoppingRequest } from "@/lib/types";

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

// Function to create a new shopping request
export async function createShoppingRequest(requestData: Omit<ShoppingRequest, 'id' | 'createdAt'>) {
    const requestsCol = collection(db, 'requests');
    const docRef = await addDoc(requestsCol, {
        ...requestData,
        createdAt: serverTimestamp()
    });
    return docRef.id;
}
