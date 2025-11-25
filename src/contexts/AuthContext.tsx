'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import {
    User,
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut as firebaseSignOut,
    onAuthStateChanged
} from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { getUserRole, createUserRole, UserRole } from '@/lib/firestore';

interface AuthContextType {
    user: User | null;
    userRole: UserRole | null;
    loading: boolean;
    signUp: (email: string, password: string, role: 'student' | 'teacher') => Promise<void>;
    signIn: (email: string, password: string) => Promise<void>;
    signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
    user: null,
    userRole: null,
    loading: true,
    signUp: async () => { },
    signIn: async () => { },
    signOut: async () => { },
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [user, setUser] = useState<User | null>(null);
    const [userRole, setUserRole] = useState<UserRole | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            setUser(user);

            if (user) {
                try {
                    // Fetch user role from Firestore
                    const role = await getUserRole(user.uid);
                    setUserRole(role);
                } catch (error) {
                    console.error('Error fetching user role:', error);
                    // Set userRole to null if there's an error
                    setUserRole(null);
                }
            } else {
                setUserRole(null);
            }

            setLoading(false);
        });

        return unsubscribe;
    }, []);

    const signUp = async (email: string, password: string, role: 'student' | 'teacher') => {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        await createUserRole(userCredential.user.uid, role, email);
        // Manually set the role after creation
        setUserRole({ role, email, createdAt: new Date() as any });
    };

    const signIn = async (email: string, password: string) => {
        await signInWithEmailAndPassword(auth, email, password);
    };

    const signOut = async () => {
        setUserRole(null);
        await firebaseSignOut(auth);
    };

    const value = {
        user,
        userRole,
        loading,
        signUp,
        signIn,
        signOut,
    };

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
