
'use client';
import {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
  useCallback,
} from 'react';
import {
  onAuthStateChanged,
  User,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  sendPasswordResetEmail,
  GoogleAuthProvider,
  signInWithPopup,
  UserCredential,
} from 'firebase/auth';
import { auth } from '@/lib/firebase/auth';
import { db } from '@/lib/firebase/firestore';
import { doc, setDoc, getDoc, serverTimestamp, onSnapshot, DocumentSnapshot } from 'firebase/firestore';
import type { UserProfile } from '@/lib/types';

interface AuthContextType {
  user: User | null;
  userProfile: UserProfile | null;
  loading: boolean;
  login: (email: string, pass: string) => Promise<UserProfile | null>;
  signup: (email: string, pass: string, name: string, role: 'Shopper' | 'Agent', phone?: string) => Promise<UserProfile | null>;
  logout: () => Promise<any>;
  sendPasswordReset: (email: string) => Promise<any>;
  loginWithGoogle: () => Promise<UserProfile | null>;
  forceRefresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Helper function to create a user profile in Firestore
const createUserProfileDocument = async (user: User, additionalData: Partial<UserProfile>) => {
    if (!user) return;

    const userRef = doc(db, 'users', user.uid);
    const { displayName, email, photoURL } = user;
    
    // Check if the document already exists
    const snapshot = await getDoc(userRef);

    const dataToSet = {
        uid: user.uid,
        displayName,
        email,
        photoURL,
        createdAt: serverTimestamp(),
        phone: '', // Default empty phone
        verified: additionalData.role === 'Admin', // Admins are auto-verified
        ...additionalData,
    };

    if (!snapshot.exists()) {
       await setDoc(userRef, dataToSet);
    } else {
        // If it exists, merge the new data, but don't overwrite creation timestamp
        delete (dataToSet as any).createdAt;
        await setDoc(userRef, dataToSet, { merge: true });
    }
}

const fetchUserProfile = async (user: User): Promise<UserProfile | null> => {
    try {
        await user.getIdToken(true); // Always force refresh token before fetching profile
        const userRef = doc(db, 'users', user.uid);
        const snapshot = await getDoc(userRef);

        if (snapshot.exists()) {
            return snapshot.data() as UserProfile;
        } else {
            console.warn(`User document for ${user.uid} not found. Creating one.`);
            const tokenResult = await user.getIdTokenResult(true);
            const role = (tokenResult.claims.role || 'Shopper') as 'Shopper' | 'Agent' | 'Admin';
            await createUserProfileDocument(user, { role });
            const newSnapshot = await getDoc(userRef);
            if (!newSnapshot.exists()) {
                throw new Error("Failed to create and then fetch user profile.");
            }
            return newSnapshot.data() as UserProfile;
        }
    } catch(error) {
        console.error("Error fetching user profile:", error);
        return null;
    }
}


export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

   const forceRefresh = useCallback(async () => {
    const currentUser = auth.currentUser;
    if (currentUser) {
      await currentUser.getIdToken(true);
      const profile = await fetchUserProfile(currentUser);
      setUserProfile(profile);
    }
  }, []);


  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (userAuth) => {
      setLoading(true);
      if (userAuth) {
        const profile = await fetchUserProfile(userAuth);
        setUser(userAuth);
        setUserProfile(profile);
      } else {
        setUser(null);
        setUserProfile(null);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);
  

  const login = async (email: string, pass: string): Promise<UserProfile | null> => {
    const userCredential = await signInWithEmailAndPassword(auth, email, pass);
    await userCredential.user.getIdToken(true);
    const profile = await fetchUserProfile(userCredential.user);
    // State will be set by the onAuthStateChanged listener, but we return profile for immediate use.
    setUser(userCredential.user);
    setUserProfile(profile);
    return profile;
  };

  const signup = async (email: string, pass: string, name: string, role: 'Shopper' | 'Agent', phone: string = ''): Promise<UserProfile | null> => {
    const userCredential = await createUserWithEmailAndPassword(auth, email, pass);
    const { user } = userCredential;
    await updateProfile(user, { displayName: name });
    
    // First, set the custom claim. This is the secure source of truth.
    const response = await fetch('/api/set-role', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ uid: user.uid, newRole: role, currentUserId: user.uid }),
    });

    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(`Account created, but failed to set role. Please contact support. Server said: ${errorData.error}`);
    }
    
    // Second, create the firestore document for display purposes.
    await createUserProfileDocument(user, { role, phone });
    
    // After setting the role, fetch the full profile to ensure claims are included
    const profile = await fetchUserProfile(user);
    setUser(user);
    setUserProfile(profile);
    return profile;
  };

  const logout = () => {
    return signOut(auth);
  };

  const sendPasswordReset = (email: string) => {
    return sendPasswordResetEmail(auth, email);
  }

  const loginWithGoogle = async (): Promise<UserProfile | null> => {
    auth.useDeviceLanguage();
    const provider = new GoogleAuthProvider();
    const userCredential = await signInWithPopup(auth, provider);
    const { user } = userCredential;
    const userRef = doc(db, 'users', user.uid);
    const snapshot = await getDoc(userRef);

    if (!snapshot.exists()) {
        // New user: default to 'Shopper'
        await createUserProfileDocument(user, { role: 'Shopper' });
        // Set the custom claim on the server
        await fetch('/api/set-role', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ uid: user.uid, newRole: 'Shopper', currentUserId: user.uid }),
        });
    }
    
    // After sign-in and potential profile creation, fetch the complete profile
    const profile = await fetchUserProfile(user);
    setUser(user);
    setUserProfile(profile);
    return profile;
  }

  const value = {
    user,
    userProfile,
    loading,
    login,
    signup,
    logout,
    sendPasswordReset,
    loginWithGoogle,
    forceRefresh,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
