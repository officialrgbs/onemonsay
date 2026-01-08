'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Navbar } from '@/components/Navbar';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { useAuth } from '@/contexts/AuthContext';
import { User, GraduationCap, Mail, Lock } from 'lucide-react';

export default function RegisterPage() {
    const router = useRouter();
    const { signUp } = useAuth();
    const [formData, setFormData] = useState({
        email: '',
        password: '',
        confirmPassword: '',
        role: '' as 'student' | 'teacher' | ''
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

        if (!formData.role) {
            setError('Please select a role');
            return;
        }

        setLoading(true);

        try {
            await signUp(formData.email, formData.password, formData.role);

            // Redirect based on role
            if (formData.role === 'student') {
                // Students need to complete their profile first
                router.push('/student-setup');
            } else {
                // Teachers also need to complete their profile
                router.push('/teacher-setup');
            }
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

    const selectRole = (role: 'student' | 'teacher') => {
        setFormData({ ...formData, role });
    };


    return (
        <main className="page-layout">
            <Navbar />

            <div className="center-content">
                <div className="login-container animate-fade-in">
                    <div className="text-center">
                        <h1 className="login-header">Create Account</h1>
                        <p className="login-subtitle">Register for OneMonsay</p>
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

                                <div>
                                    <label className="input-label mb-2">Select Your Role</label>
                                    <div className="login-grid" style={{ gridTemplateColumns: '1fr' }}>
                                        <Card
                                            className={`login-card teacher group ${formData.role === 'teacher' ? 'selected' : ''}`}
                                            onClick={() => selectRole('teacher')}
                                        >
                                            <div className="login-icon-wrapper">
                                                <User size={24} />
                                            </div>
                                            <div className="login-card-content">
                                                <h3 className="login-card-title">Teacher</h3>
                                                <p className="login-card-desc">View student classes</p>
                                            </div>
                                        </Card>

                                        <Card
                                            className={`login-card student group ${formData.role === 'student' ? 'selected' : ''}`}
                                            onClick={() => selectRole('student')}
                                        >
                                            <div className="login-icon-wrapper">
                                                <GraduationCap size={24} />
                                            </div>
                                            <div className="login-card-content">
                                                <h3 className="login-card-title">Student</h3>
                                                <p className="login-card-desc">Generate your QR code</p>
                                            </div>
                                        </Card>
                                    </div>

                                    <div className="text-center" style={{ marginTop: '2rem' }}>
                                        <Link href="/register/admin" className="text-sm text-muted hover:text-primary transition-colors">
                                            Want to be an <span className="text-primary font-bold">admin</span>?
                                        </Link>
                                    </div>
                                </div>

                                <Button
                                    type="submit"
                                    className="w-full"
                                    disabled={loading || !formData.email || !formData.password || !formData.role}
                                >
                                    {loading ? 'Creating Account...' : 'Create Account'}
                                </Button>

                                <div className="text-center text-sm">
                                    <span className="login-subtitle">Already have an account? </span>
                                    <Link href="/login" className="text-primary hover:underline">
                                        Sign In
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
