'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Navbar } from '@/components/Navbar';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { useAuth } from '@/contexts/AuthContext';
import { Shield, Mail, Lock } from 'lucide-react';

const ADMIN_CODE = process.env.NEXT_PUBLIC_ADMIN_CODE || 'ADMIN2024';

export default function AdminRegisterPage() {
    const router = useRouter();
    const { signUp } = useAuth();
    const [formData, setFormData] = useState({
        email: '',
        password: '',
        confirmPassword: '',
        adminCode: ''
    });

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        if (formData.password !== formData.confirmPassword) {
            setError('Passwords do not match');
            return;
        }

        // Validate admin code
        if (formData.adminCode !== ADMIN_CODE) {
            setError('Invalid admin access code');
            return;
        }

        setLoading(true);

        try {
            await signUp(formData.email, formData.password, 'admin');
            router.push('/');
        } catch (err: any) {
            setError(err.message || 'Failed to create account');
        } finally {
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
        <main className="page-layout">
            <Navbar />

            <div className="center-content">
                <div className="login-container animate-fade-in">
                    <div className="text-center">
                        <div className="flex justify-center mb-4">
                            <div className="login-icon-wrapper" style={{ padding: '1.5rem' }}>
                                <Shield size={48} />
                            </div>
                        </div>
                        <h1 className="login-header">Admin Registration</h1>
                        <p className="login-subtitle">Create an admin account for OneMonsay</p>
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
                                        placeholder="admin@example.com"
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
                                        minLength={6}
                                    />
                                </div>

                                <div className="input-group">
                                    <label className="input-label">
                                        <Lock size={16} className="inline mr-1" />
                                        Confirm Password
                                    </label>
                                    <input
                                        type="password"
                                        name="confirmPassword"
                                        value={formData.confirmPassword}
                                        onChange={handleChange}
                                        placeholder="••••••••"
                                        className="input-field"
                                        required
                                        minLength={6}
                                    />
                                </div>

                                <div className="input-group">
                                    <label className="input-label">
                                        <Shield size={16} className="inline mr-1" />
                                        Admin Access Code
                                    </label>
                                    <input
                                        type="password"
                                        name="adminCode"
                                        value={formData.adminCode}
                                        onChange={handleChange}
                                        placeholder="Enter admin code"
                                        className="input-field"
                                        required
                                    />
                                </div>

                                <Button
                                    type="submit"
                                    className="w-full"
                                    disabled={loading || !formData.email || !formData.password || !formData.adminCode}
                                >
                                    {loading ? 'Creating Account...' : 'Create Admin Account'}
                                </Button>

                                <div className="text-center text-sm">
                                    <span className="login-subtitle">Not an admin? </span>
                                    <Link href="/register" className="text-primary hover:underline">
                                        Register as Student/Teacher
                                    </Link>
                                </div>
                            </div>
                        </form>
                    </Card>
                </div>
            </div>
        </main>
    );
}
