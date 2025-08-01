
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
  phone: string | null;
  role: 'Shopper' | 'Agent' | 'Admin';
}

interface AuthContextType {
  user: User | null;
  userProfile: UserProfile | null;
  loading: boolean;
  login: (email: string, pass: string) => Promise<UserProfile>;
  signup: (email: string, pass: string, name: string, role: 'Shopper' | 'Agent', phone?: string) => Promise<any>;
  logout: () => Promise<any>;
  sendPasswordReset: (email: string) => Promise<any>;
  loginWithGoogle: () => Promise<UserProfile>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Helper function to create a user profile in Firestore
const createUserProfileDocument = async (user: User, additionalData: Partial<UserProfile>) => {
    if (!user) return;

    const userRef = doc(db, 'users', user.uid);
    const { displayName, email, photoURL } = user;
    const createdAt = new Date();

    const dataToSet = {
        uid: user.uid,
        displayName,
        email,
        photoURL,
        createdAt,
        phone: '', // Default empty phone
        ...additionalData,
    };

    try {
        await setDoc(userRef, dataToSet, { merge: true });
    } catch (error) {
        console.error("Error creating user profile", error);
        throw error;
    }
}

const fetchUserProfile = async (user: User): Promise<UserProfile> => {
    const userRef = doc(db, 'users', user.uid);
    const snapshot = await getDoc(userRef);
    if (snapshot.exists()) {
        const dbProfile = snapshot.data();
        const tokenResult = await user.getIdTokenResult(true); // Force refresh token
        const role = (tokenResult.claims.role || 'Shopper') as 'Shopper' | 'Agent' | 'Admin';
        return { ...dbProfile, role } as UserProfile;
    } else {
        // This case should ideally not be hit if profiles are created on signup.
        // But as a fallback, create a profile.
        await createUserProfileDocument(user, { role: 'Shopper' });
        // After creating, fetch again to get the full profile with the default role
        const tokenResult = await user.getIdTokenResult(true);
        const role = (tokenResult.claims.role || 'Shopper') as 'Shopper' | 'Agent' | 'Admin';
        const newSnapshot = await getDoc(userRef);
        const dbProfile = newSnapshot.data()
        return { ...dbProfile, role } as UserProfile;
    }
}


export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const handleAuthChange = useCallback(async (userAuth: User | null) => {
    setLoading(true);
    if (userAuth) {
      const profile = await fetchUserProfile(userAuth);
      setUserProfile(profile);
      setUser(userAuth);
    } else {
      setUserProfile(null);
      setUser(null);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, handleAuthChange);
    return () => unsubscribe();
  }, [handleAuthChange]);

  const login = async (email: string, pass: string): Promise<UserProfile> => {
    const userCredential = await signInWithEmailAndPassword(auth, email, pass);
    // onAuthStateChanged will handle setting the user and profile state.
    // We still fetch here to return the profile to the login page for redirection.
    const profile = await fetchUserProfile(userCredential.user);
    return profile;
  };

  const signup = async (email: string, pass: string, name: string, role: 'Shopper' | 'Agent', phone: string = '') => {
    const userCredential = await createUserWithEmailAndPassword(auth, email, pass);
    const { user } = userCredential;
    await updateProfile(user, { displayName: name });
    // IMPORTANT: Create profile *before* setting role to avoid race conditions
    await createUserProfileDocument(user, { role, phone });
    
    // For a new signup, the user sets their own role.
    const response = await fetch('/api/set-role', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ uid: user.uid, newRole: role, currentUserId: user.uid }),
    });

    if (!response.ok) {
        const errorData = await response.json();
        // Clean up created user if role setting fails
        await user.delete();
        throw new Error(errorData.error || 'Failed to set user role during signup.');
    }

    // `onAuthStateChanged` will be triggered by `createUserWithEmailAndPassword`
    // and will handle setting the correct user state.
    return userCredential;
  };

  const logout = () => {
    return signOut(auth);
  };

  const sendPasswordReset = (email: string) => {
    return sendPasswordResetEmail(auth, email);
  }

  const loginWithGoogle = async (): Promise<UserProfile> => {
    auth.useDeviceLanguage();
    const provider = new GoogleAuthProvider();
    const userCredential = await signInWithPopup(auth, provider);
    const { user } = userCredential;
    const userRef = doc(db, 'users', user.uid);
    const snapshot = await getDoc(userRef);

    if (!snapshot.exists()) {
        await createUserProfileDocument(user, { role: 'Shopper' });
        // Set the role for the new Google user
        await fetch('/api/set-role', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ uid: user.uid, newRole: 'Shopper', currentUserId: user.uid }),
        });
    }
    
    // `onAuthStateChanged` will be triggered by `signInWithPopup`
    // and will set the user state. We fetch here to return to the login page.
    const profile = await fetchUserProfile(user);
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
