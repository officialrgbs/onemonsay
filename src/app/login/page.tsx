'use client';

import React, { Suspense, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Navbar } from '@/components/Navbar';
import { Mail, Lock } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

function LoginContent() {
    const router = useRouter();
    const { signIn, user, userRole, loading: authLoading } = useAuth();
    const [formData, setFormData] = useState({
        email: '',
        password: ''
    });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    // Redirect when user is authenticated and role is loaded
    useEffect(() => {
        if (!authLoading && user && userRole) {
            if (userRole.role === 'student') {
                router.push('/student');
            } else if (userRole.role === 'teacher') {
                router.push('/teacher');
            }
        }
    }, [user, userRole, authLoading, router]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            await signIn(formData.email, formData.password);
            // Redirect will happen via useEffect when userRole is loaded
        } catch (err: any) {
            setError(err.message || 'Failed to sign in');
            setLoading(false);
        }
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    return (
        <div className="login-container animate-fade-in">
            <div className="text-center">
                <h1 className="login-header">Welcome Back</h1>
                <p className="login-subtitle">Sign in to your account</p>
            </div>

            <Card>
                <form onSubmit={handleSubmit}>
                    <div className="setup-form">
                        {error && (
                            <div className="error-message">
                                <span>{error}</span>
                            </div>
                        )}

                        <div className="input-group">
                            <label className="input-label">
                                <Mail size={16} className="inline mr-1" />
                                Email Address
                            </label>
                            <input
                                type="email"
                                name="email"
                                value={formData.email}
                                onChange={handleChange}
                                placeholder="juan@example.com"
                                className="input-field"
                                required
                            />
                        </div>

                        <div className="input-group">
                            <label className="input-label">
                                <Lock size={16} className="inline mr-1" />
                                Password
                            </label>
                            <input
                                type="password"
                                name="password"
                                value={formData.password}
                                onChange={handleChange}
                                placeholder="••••••••"
                                className="input-field"
                                required
                            />
                        </div>

                        <Button
                            type="submit"
                            className="w-full"
                            disabled={loading || !formData.email || !formData.password}
                        >
                            {loading ? 'Signing In...' : 'Sign In'}
                        </Button>

                        <div className="text-center text-sm">
                            <span className="login-subtitle">Don't have an account? </span>
                            <Link href="/register" className="text-primary hover:underline">
                                Register
                            </Link>
                        </div>
                    </div>
                </form>
            </Card>
        </div>
    );
}

export default function LoginPage() {
    return (
        <main className="page-layout">
            <Navbar />
            <div className="center-content">
                <Suspense fallback={<div>Loading...</div>}>
                    <LoginContent />
                </Suspense>
            </div>
        </main>
    );
}
