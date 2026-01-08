'use client';

import React, { Suspense, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Navbar } from '@/components/Navbar';
import { Mail, Lock } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

function ForgotPasswordContent({ onBack }: { onBack: () => void }) {
    const { resetPassword } = useAuth();
    const [email, setEmail] = useState('');
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setMessage(null);
        setLoading(true);

        try {
            await resetPassword(email);
            setMessage({ type: 'success', text: 'Password reset link sent! Check your email.' });
            setEmail('');
        } catch (err: any) {
            console.error('Reset password error:', err);
            setMessage({ type: 'error', text: err.message || 'Failed to send reset link' });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="login-container animate-fade-in">
            <div className="text-center">
                <h1 className="login-header">Reset Password</h1>
                <p className="login-subtitle">Enter your email to receive a reset link</p>
            </div>

            <Card>
                <form onSubmit={handleSubmit}>
                    <div className="setup-form">
                        {message && (
                            <div className={message.type === 'success' ? 'success-message animate-fade-in' : 'error-message animate-fade-in'}>
                                <span>{message.text}</span>
                            </div>
                        )}

                        <div className="input-group">
                            <label className="input-label">
                                <Mail size={16} className="inline mr-1" />
                                Email Address
                            </label>
                            <input
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="juan@example.com"
                                className="input-field"
                                required
                            />
                        </div>

                        <Button
                            type="submit"
                            className="w-full"
                            disabled={loading || !email}
                        >
                            {loading ? 'Sending Link...' : 'Send Reset Link'}
                        </Button>

                        <div className="text-center text-sm">
                            <a
                                onClick={onBack}
                                className="text-primary hover:underline cursor-pointer"
                            >
                                Back to Sign In
                            </a>
                        </div>
                    </div>
                </form>
            </Card>
        </div>
    );
}

function LoginContent() {
    const router = useRouter();
    const { signIn, user, userRole, loading: authLoading } = useAuth();
    const [view, setView] = useState<'login' | 'forgot-password'>('login');
    const [formData, setFormData] = useState({
        email: '',
        password: ''
    });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    // Redirect when user is authenticated and role is loaded
    useEffect(() => {
        if (!authLoading && user && userRole) {
            // Always redirect to homepage after login
            router.push('/');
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

    if (view === 'forgot-password') {
        return <ForgotPasswordContent onBack={() => setView('login')} />;
    }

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
                            <div className="text-right mt-1">
                                <a
                                    onClick={() => setView('forgot-password')}
                                    className="text-xs text-primary hover:underline cursor-pointer"
                                >
                                    Forgot Password?
                                </a>
                            </div>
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
