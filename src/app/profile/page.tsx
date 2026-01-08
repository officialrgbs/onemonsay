'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Navbar } from '@/components/Navbar';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { useAuth } from '@/contexts/AuthContext';
import { getTeacherProfile, updateTeacherProfile, createTeacherProfile, TeacherProfile } from '@/lib/firestore';
import { User, Save, ArrowLeft } from 'lucide-react';

export default function ProfilePage() {
    const router = useRouter();
    const { user, userRole, loading: authLoading } = useAuth();
    const [profile, setProfile] = useState<TeacherProfile | null>(null);
    const [name, setName] = useState('');
    const [gender, setGender] = useState<'male' | 'female' | 'other' | ''>('');
    const [department, setDepartment] = useState('');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

    useEffect(() => {
        if (!authLoading && (!user || userRole?.role !== 'teacher')) {
            router.push('/login');
            return;
        }

        if (user && userRole?.role === 'teacher') {
            loadProfile();
        }
    }, [user, userRole, authLoading, router]);

    const loadProfile = async () => {
        if (!user) return;

        try {
            const teacherProfile = await getTeacherProfile(user.uid);
            if (teacherProfile) {
                setProfile(teacherProfile);
                setName(teacherProfile.name || '');
                setGender(teacherProfile.gender || '');
                setDepartment(teacherProfile.department || '');
            }
        } catch (error) {
            console.error('Error loading profile:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user) return;

        if (!name.trim()) {
            setMessage({ type: 'error', text: 'Name is required' });
            setTimeout(() => setMessage(null), 3000);
            return;
        }

        setSaving(true);
        try {
            const profileData = {
                name: name.trim(),
                ...(gender ? { gender } : {}),
                ...(department.trim() ? { department: department.trim() } : {})
            };

            if (profile) {
                await updateTeacherProfile(user.uid, profileData);
            } else {
                await createTeacherProfile(user.uid, profileData);
            }

            setMessage({ type: 'success', text: 'Profile saved successfully!' });
            setTimeout(() => {
                setMessage(null);
                router.push('/teacher');
            }, 1500);
        } catch (error) {
            console.error('Error saving profile:', error);
            setMessage({ type: 'error', text: 'Failed to save profile' });
            setTimeout(() => setMessage(null), 3000);
        } finally {
            setSaving(false);
        }
    };

    if (authLoading || loading) {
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

            <div className="dashboard-container">
                <header className="dashboard-header">
                    <div>
                        <h1 className="dashboard-title">Teacher Profile</h1>
                        <p className="dashboard-subtitle">Set up your profile information</p>
                    </div>
                    <Button variant="secondary" onClick={() => router.push('/teacher')}>
                        <ArrowLeft size={20} className="mr-2" />
                        Back to Dashboard
                    </Button>
                </header>

                {message && (
                    <div className={message.type === 'success' ? 'success-message animate-fade-in' : 'error-message animate-fade-in'}>
                        <span>{message.text}</span>
                    </div>
                )}

                <Card title="Profile Information">
                    <form onSubmit={handleSave} className="setup-form">
                        <div className="input-group">
                            <label htmlFor="name" className="input-label">
                                <User size={16} className="inline mr-1" />
                                Full Name *
                            </label>
                            <input
                                id="name"
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                placeholder="Enter your full name"
                                className="input-field"
                                style={{ textAlign: 'left', fontFamily: 'inherit', fontSize: '1rem' }}
                                required
                            />
                        </div>

                        <div className="input-group">
                            <label htmlFor="gender" className="input-label">
                                Gender (Optional)
                            </label>
                            <select
                                id="gender"
                                value={gender}
                                onChange={(e) => setGender(e.target.value as 'male' | 'female' | 'other' | '')}
                                className="input-field"
                                style={{ textAlign: 'left', fontFamily: 'inherit', fontSize: '1rem' }}
                            >
                                <option value="">Prefer not to say</option>
                                <option value="male">Male</option>
                                <option value="female">Female</option>
                                <option value="other">Other</option>
                            </select>
                        </div>

                        <div className="input-group">
                            <label htmlFor="department" className="input-label">
                                Department (Optional)
                            </label>
                            <input
                                id="department"
                                type="text"
                                value={department}
                                onChange={(e) => setDepartment(e.target.value)}
                                placeholder="e.g., Mathematics, Science, etc."
                                className="input-field"
                                style={{ textAlign: 'left', fontFamily: 'inherit', fontSize: '1rem' }}
                            />
                        </div>

                        <Button type="submit" disabled={saving} className="w-full">
                            <Save size={20} className="mr-2" />
                            {saving ? 'Saving...' : 'Save Profile'}
                        </Button>
                    </form>
                </Card>
            </div>
        </main>
    );
}
