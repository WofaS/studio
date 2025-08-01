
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
import { doc, setDoc, getDoc, serverTimestamp, onSnapshot } from 'firebase/firestore';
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
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Helper function to create a user profile in Firestore
const createUserProfileDocument = async (user: User, additionalData: Partial<UserProfile>) => {
    if (!user) return;

    const userRef = doc(db, 'users', user.uid);
    const { displayName, email, photoURL } = user;
    
    const dataToSet = {
        uid: user.uid,
        displayName,
        email,
        photoURL,
        createdAt: serverTimestamp(),
        phone: '', // Default empty phone
        verified: false, // Default to not verified
        ...additionalData,
    };

    try {
        await setDoc(userRef, dataToSet, { merge: true });
    } catch (error) {
        console.error("Error creating user profile", error);
        throw error;
    }
}

const fetchUserProfile = async (user: User): Promise<UserProfile | null> => {
    try {
        // Force refresh the token to get the latest custom claims.
        await user.getIdToken(true);
        
        const userRef = doc(db, 'users', user.uid);
        const snapshot = await getDoc(userRef);

        if (snapshot.exists()) {
            return snapshot.data() as UserProfile;
        } else {
             const tokenResult = await user.getIdTokenResult(true);
             const role = (tokenResult.claims.role || 'Shopper') as 'Shopper' | 'Agent' | 'Admin';
            // This case might happen if a user was created in Auth but not Firestore.
            // Let's create their profile now.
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

  useEffect(() => {
    // This listener handles the initial login state and any auth token changes.
    const unsubscribeFromAuth = onAuthStateChanged(auth, async (userAuth) => {
      if (userAuth) {
        setUser(userAuth);
        // The real-time listener will handle setting the profile and loading state.
      } else {
        setUser(null);
        setUserProfile(null);
        setLoading(false);
      }
    });

    return () => unsubscribeFromAuth();
  }, []);

  useEffect(() => {
    // This listener handles real-time updates to the user's Firestore document.
    let unsubscribeFromFirestore: () => void;
    
    if (user) {
        setLoading(true);
        const userRef = doc(db, 'users', user.uid);
        unsubscribeFromFirestore = onSnapshot(userRef, async (snapshot) => {
            if (snapshot.exists()) {
                // Force a token refresh BEFORE setting the profile state.
                // This ensures that any changes to custom claims (like role) on the backend
                // are immediately reflected in the user's ID token on the client.
                await user.getIdToken(true);

                const dbProfile = snapshot.data() as UserProfile;
                setUserProfile(dbProfile);

            } else {
                // This could happen if the user document is deleted from Firestore while they are logged in.
                setUserProfile(null);
            }
            setLoading(false);
        }, (error) => {
            console.error("Error listening to user profile:", error);
            setUserProfile(null);
            setLoading(false);
        });
    } else {
        // No user, so no need to listen.
        unsubscribeFromFirestore = () => {};
    }

    return () => unsubscribeFromFirestore();
}, [user]);


  const login = async (email: string, pass: string): Promise<UserProfile | null> => {
    const userCredential = await signInWithEmailAndPassword(auth, email, pass);
    await userCredential.user.getIdToken(true);
    const profile = await fetchUserProfile(userCredential.user);
    setUser(userCredential.user);
    setUserProfile(profile);
    return profile;
  };

  const signup = async (email: string, pass: string, name: string, role: 'Shopper' | 'Agent', phone: string = ''): Promise<UserProfile | null> => {
    const userCredential = await createUserWithEmailAndPassword(auth, email, pass);
    const { user } = userCredential;
    await updateProfile(user, { displayName: name });
    
    await createUserProfileDocument(user, { role, phone, verified: false });
    
    try {
        const response = await fetch('/api/set-role', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ uid: user.uid, newRole: role, currentUserId: user.uid }),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(`Account created, but failed to set role. Please contact support. Server said: ${errorData.error}`);
        }
    } catch (apiError: any) {
        throw apiError;
    }
    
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
    await user.getIdToken(true); // Force token refresh
    const userRef = doc(db, 'users', user.uid);
    const snapshot = await getDoc(userRef);

    if (!snapshot.exists()) {
        // Create user with default 'Shopper' role in Firestore
        await createUserProfileDocument(user, { role: 'Shopper', verified: false });
        // Set the custom claim on the server
        const response = await fetch('/api/set-role', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ uid: user.uid, newRole: 'Shopper', currentUserId: user.uid }),
        });
        if (!response.ok) {
             throw new Error("Failed to set user role during Google Sign-Up.");
        }
    }
    
    // After sign-in and potential profile creation, fetch the complete profile
    const profile = await fetchUserProfile(user);
    if (!profile) {
      throw new Error("Could not fetch user profile after Google sign-in.");
    }
    
    // Update the context state immediately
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
