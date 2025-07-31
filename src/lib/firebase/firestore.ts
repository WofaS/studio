import { getFirestore, collection, getDocs, doc, updateDoc } from "firebase/firestore";
import { app } from "./config";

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
