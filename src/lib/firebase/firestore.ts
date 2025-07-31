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

// Function to update a user's role
export async function updateUserRole(uid: string, role: 'Shopper' | 'Agent' | 'Admin') {
    const userRef = doc(db, 'users', uid);
    await updateDoc(userRef, {
        role: role
    });
}
