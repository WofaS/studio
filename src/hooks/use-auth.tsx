'use client';
import {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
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
} from 'firebase/auth';
import { auth } from '@/lib/firebase/auth';
import { db } from '@/lib/firebase/firestore';
import { doc, setDoc, getDoc } from 'firebase/firestore';

// Define a type for our custom user data, including the role
export interface UserProfile {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  role: 'Shopper' | 'Agent' | 'Admin';
}

interface AuthContextType {
  user: User | null;
  userProfile: UserProfile | null;
  loading: boolean;
  login: (email: string, pass: string) => Promise<any>;
  signup: (email: string, pass: string, name: string, role: 'Shopper' | 'Agent') => Promise<any>;
  logout: () => Promise<any>;
  sendPasswordReset: (email: string) => Promise<any>;
  loginWithGoogle: () => Promise<any>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Helper function to create a user profile in Firestore
const createUserProfileDocument = async (user: User, additionalData: Partial<UserProfile>) => {
    if (!user) return;

    const userRef = doc(db, 'users', user.uid);
    const { displayName, email, photoURL } = user;
    const createdAt = new Date();

    try {
        // We use setDoc here to either create a new document or overwrite an existing one.
        // This is useful for Google Sign-in where the user might already exist.
        await setDoc(userRef, {
            displayName,
            email,
            photoURL,
            createdAt,
            ...additionalData,
        }, { merge: true }); // Merge true prevents overwriting fields if they exist
    } catch (error) {
        console.error("Error creating user profile", error);
    }
}


export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (userAuth) => {
      if (userAuth) {
        const userRef = doc(db, 'users', userAuth.uid);
        const snapshot = await getDoc(userRef);
        if (snapshot.exists()) {
          setUserProfile(snapshot.data() as UserProfile);
        } else {
           // If the user is authenticated but has no profile, create one.
           // This can happen if they signed up but the profile creation failed.
           // We'll default to 'Shopper' role here.
           await createUserProfileDocument(userAuth, { role: 'Shopper' });
           const newSnapshot = await getDoc(userRef);
           if (newSnapshot.exists()){
             setUserProfile(newSnapshot.data() as UserProfile);
           }
        }
      } else {
        setUserProfile(null);
      }
      setUser(userAuth);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const login = (email: string, pass: string) => {
    return signInWithEmailAndPassword(auth, email, pass);
  };

  const signup = async (email: string, pass: string, name: string, role: 'Shopper' | 'Agent') => {
    const userCredential = await createUserWithEmailAndPassword(auth, email, pass);
    const { user } = userCredential;
    await updateProfile(user, { displayName: name });
    await createUserProfileDocument(user, { role });
    // Manually set the user profile after signup to ensure it's available immediately
    const userRef = doc(db, 'users', user.uid);
    const snapshot = await getDoc(userRef);
    if (snapshot.exists()) {
      setUserProfile(snapshot.data() as UserProfile);
    }
    return userCredential;
  };

  const logout = () => {
    return signOut(auth);
  };

  const sendPasswordReset = (email: string) => {
    return sendPasswordResetEmail(auth, email);
  }

  const loginWithGoogle = async () => {
    const provider = new GoogleAuthProvider();
    const userCredential = await signInWithPopup(auth, provider);
    const { user } = userCredential;
    const userRef = doc(db, 'users', user.uid);
    const snapshot = await getDoc(userRef);

    // If it's a new user (no document in Firestore), create one with Shopper role.
    if (!snapshot.exists()) {
        await createUserProfileDocument(user, { role: 'Shopper' });
    }
    // Manually set the user profile after google login to ensure it's available immediately
    const updatedSnapshot = await getDoc(userRef);
     if (updatedSnapshot.exists()) {
      setUserProfile(updatedSnapshot.data() as UserProfile);
    }

    return userCredential;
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
