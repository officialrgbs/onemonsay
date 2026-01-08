'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import {
    User,
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut as firebaseSignOut,
    deleteUser,
    onAuthStateChanged,
    sendPasswordResetEmail
} from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { getUserRole, createUserRole, UserRole, deleteStudentAccount, deleteTeacherAccount } from '@/lib/firestore';

interface AuthContextType {
    user: User | null;
    userRole: UserRole | null;
    loading: boolean;
    signUp: (email: string, password: string, role: 'student' | 'teacher' | 'admin') => Promise<void>;
    signIn: (email: string, password: string) => Promise<void>;
    signOut: () => Promise<void>;
    deleteAccount: (password?: string) => Promise<void>;
    resetPassword: (email: string) => Promise<void>;
}


const AuthContext = createContext<AuthContextType>({
    user: null,
    userRole: null,
    loading: true,
    signUp: async () => { },
    signIn: async () => { },
    signOut: async () => { },
    deleteAccount: async () => { },
    resetPassword: async () => { },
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

    const signUp = async (email: string, password: string, role: 'student' | 'teacher' | 'admin') => {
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

    const deleteAccount = async (password?: string) => {
        if (!user || !userRole) {
            throw new Error('No user logged in');
        }

        try {
            // Re-authenticate if password is provided (recommended for security)
            if (password && user.email) {
                await signInWithEmailAndPassword(auth, user.email, password);
            }

            // Delete Firestore data first
            if (userRole.role === 'student') {
                await deleteStudentAccount(user.uid);
            } else if (userRole.role === 'teacher') {
                await deleteTeacherAccount(user.uid);
            }

            // Delete Firebase Auth account immediately after re-auth
            await deleteUser(user);

            // Clear local state
            setUser(null);
            setUserRole(null);
        } catch (error: any) {
            console.error('Error deleting account:', error);

            // If it's a re-auth error, provide helpful message
            if (error.code === 'auth/requires-recent-login') {
                throw new Error('For security, please try again. Make sure you entered the correct password.');
            }

            throw error;
        }
    };

    const resetPassword = async (email: string) => {
        await sendPasswordResetEmail(auth, email);
    };

    const value = {
        user,
        userRole,
        loading,
        signUp,
        signIn,
        signOut,
        deleteAccount,
        resetPassword,
    };

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
