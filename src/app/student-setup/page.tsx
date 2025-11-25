'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Navbar } from '@/components/Navbar';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { User, GraduationCap, Hash, Users } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { createStudentProfile } from '@/lib/firestore';

export default function StudentSetup() {
    const router = useRouter();
    const { user, userRole, loading: authLoading } = useAuth();
    const [formData, setFormData] = useState({
        name: '',
        grade: '',
        section: '',
        lrn: ''
    });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (!authLoading && (!user || userRole?.role !== 'student')) {
            router.push('/login');
        }
    }, [user, userRole, authLoading, router]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            if (!user) throw new Error('Not authenticated');

            await createStudentProfile(user.uid, formData);
            router.push('/student');
        } catch (err: any) {
            setError(err.message || 'Failed to create profile');
            setLoading(false);
        }
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    const isFormValid = formData.name && formData.grade && formData.section && formData.lrn;

    if (authLoading) {
        return (
            <main className="page-layout">
                <Navbar />
                <div className="center-content">
                    <p>Loading...</p>
                </div>
            </main>
        );
    }

    return (
        <main className="page-layout">
            <Navbar />

            <div className="center-content">
                <div className="login-container animate-fade-in">
                    <div className="text-center">
                        <h1 className="login-header">Student Setup</h1>
                        <p className="login-subtitle">Enter your details to generate your QR code</p>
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
                                        <User size={16} className="inline mr-1" />
                                        Full Name
                                    </label>
                                    <input
                                        type="text"
                                        name="name"
                                        value={formData.name}
                                        onChange={handleChange}
                                        placeholder="Juan Dela Cruz"
                                        className="input-field"
                                        required
                                    />
                                </div>

                                <div className="input-group">
                                    <label className="input-label">
                                        <GraduationCap size={16} className="inline mr-1" />
                                        Grade Level
                                    </label>
                                    <input
                                        type="text"
                                        name="grade"
                                        value={formData.grade}
                                        onChange={handleChange}
                                        placeholder="10"
                                        className="input-field"
                                        required
                                    />
                                </div>

                                <div className="input-group">
                                    <label className="input-label">
                                        <Users size={16} className="inline mr-1" />
                                        Section
                                    </label>
                                    <input
                                        type="text"
                                        name="section"
                                        value={formData.section}
                                        onChange={handleChange}
                                        placeholder="A"
                                        className="input-field"
                                        required
                                    />
                                </div>

                                <div className="input-group">
                                    <label className="input-label">
                                        <Hash size={16} className="inline mr-1" />
                                        LRN (Learner Reference Number)
                                    </label>
                                    <input
                                        type="text"
                                        name="lrn"
                                        value={formData.lrn}
                                        onChange={handleChange}
                                        placeholder="123456789012"
                                        className="input-field"
                                        maxLength={12}
                                        required
                                    />
                                </div>

                                <Button
                                    type="submit"
                                    className="w-full"
                                    disabled={!isFormValid || loading}
                                >
                                    {loading ? 'Creating Profile...' : 'Generate My QR Code'}
                                </Button>
                            </div>
                        </form>
                    </Card>
                </div>
            </div>
        </main>
    );
}
