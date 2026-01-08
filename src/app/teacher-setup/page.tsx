'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Navbar } from '@/components/Navbar';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { useAuth } from '@/contexts/AuthContext';
import { User, BookOpen, Users, Key, CheckCircle2 } from 'lucide-react';
import { createTeacherProfile, getTeacherProfile } from '@/lib/firestore';
import { SECTIONS, STRANDS_7_10, STRANDS_11_12, getSectionsForGradeAndStrand } from '@/lib/sections';

export default function TeacherSetupPage() {
    const router = useRouter();
    const { user, userRole, loading: authLoading } = useAuth();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const [formData, setFormData] = useState({
        name: '',
        gender: '' as 'male' | 'female' | 'other' | '',
        department: '',
        isAdviser: false,
        advisoryGrade: '',
        advisoryStrand: '',
        advisorySection: '',
        passCode: ''
    });

    useEffect(() => {
        if (!authLoading && (!user || userRole?.role !== 'teacher')) {
            router.push('/login');
        }
    }, [user, userRole, authLoading, router]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user) return;

        setLoading(true);
        setError('');

        try {
            await createTeacherProfile(user.uid, {
                name: formData.name,
                gender: formData.gender as any,
                department: formData.department,
                isAdviser: formData.isAdviser,
                ...(formData.isAdviser ? {
                    advisoryGrade: formData.advisoryGrade,
                    advisoryStrand: formData.advisoryStrand,
                    advisorySection: formData.advisorySection,
                    passCode: formData.passCode
                } : {})
            });

            router.push('/');
        } catch (err: any) {
            setError(err.message || 'Failed to save profile');
        } finally {
            setLoading(false);
        }
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const value = e.target.type === 'checkbox' ? (e.target as HTMLInputElement).checked : e.target.value;

        setFormData({
            ...formData,
            [e.target.name]: value
        });

        // Reset dependent fields
        if (e.target.name === 'advisoryGrade') {
            setFormData(prev => ({ ...prev, advisoryGrade: value as string, advisoryStrand: '', advisorySection: '' }));
        } else if (e.target.name === 'advisoryStrand') {
            setFormData(prev => ({ ...prev, advisoryStrand: value as string, advisorySection: '' }));
        }
    };

    const getStrands = () => {
        const grade = parseInt(formData.advisoryGrade);
        if (grade >= 7 && grade <= 10) return STRANDS_7_10;
        if (grade >= 11 && grade <= 12) return STRANDS_11_12;
        return [];
    };

    const sections = getSectionsForGradeAndStrand(formData.advisoryGrade, formData.advisoryStrand);

    if (authLoading) return null;

    return (
        <main className="page-layout">
            <Navbar />
            <div className="center-content">
                <div className="login-container animate-fade-in" style={{ maxWidth: '600px' }}>
                    <div className="text-center">
                        <h1 className="login-header">Complete Your Profile</h1>
                        <p className="login-subtitle">Tell us a bit about yourself to get started</p>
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
                                    <label className="input-label">Gender</label>
                                    <select
                                        name="gender"
                                        value={formData.gender}
                                        onChange={handleChange}
                                        className="input-field"
                                        required
                                    >
                                        <option value="">Select Gender</option>
                                        <option value="male">Male</option>
                                        <option value="female">Female</option>
                                        <option value="other">Prefer not to say</option>
                                    </select>
                                </div>

                                <div className="input-group">
                                    <label className="input-label">Department</label>
                                    <input
                                        type="text"
                                        name="department"
                                        value={formData.department}
                                        onChange={handleChange}
                                        placeholder="e.g. Science, Math, English"
                                        className="input-field"
                                        required
                                    />
                                </div>

                                <div className="input-group">
                                    <label className="flex items-center gap-2 cursor-pointer">
                                        <input
                                            type="checkbox"
                                            name="isAdviser"
                                            checked={formData.isAdviser}
                                            onChange={handleChange}
                                            className="w-4 h-4 text-primary rounded border-gray-300 focus:ring-primary"
                                        />
                                        <span className="font-medium">I am a Class Adviser</span>
                                    </label>
                                </div>

                                {formData.isAdviser && (
                                    <div className="pl-6 border-l-2 border-primary/20 space-y-4 animate-slide-down">
                                        <div className="input-group">
                                            <label className="input-label">Advisory Grade Level</label>
                                            <select
                                                name="advisoryGrade"
                                                value={formData.advisoryGrade}
                                                onChange={handleChange}
                                                className="input-field"
                                                required={formData.isAdviser}
                                            >
                                                <option value="">Select Grade</option>
                                                {['7', '8', '9', '10', '11', '12'].map(g => (
                                                    <option key={g} value={g}>Grade {g}</option>
                                                ))}
                                            </select>
                                        </div>

                                        <div className="input-group">
                                            <label className="input-label">Advisory Strand</label>
                                            <select
                                                name="advisoryStrand"
                                                value={formData.advisoryStrand}
                                                onChange={handleChange}
                                                className="input-field"
                                                required={formData.isAdviser}
                                                disabled={!formData.advisoryGrade}
                                            >
                                                <option value="">Select Strand</option>
                                                {getStrands().map(s => (
                                                    <option key={s} value={s}>{s}</option>
                                                ))}
                                            </select>
                                        </div>

                                        <div className="input-group">
                                            <label className="input-label">Advisory Section</label>
                                            <select
                                                name="advisorySection"
                                                value={formData.advisorySection}
                                                onChange={handleChange}
                                                className="input-field"
                                                required={formData.isAdviser}
                                                disabled={!formData.advisoryStrand}
                                            >
                                                <option value="">Select Section</option>
                                                {sections.map(s => (
                                                    <option key={s} value={s}>{s}</option>
                                                ))}
                                            </select>
                                        </div>

                                        <div className="input-group">
                                            <label className="input-label">
                                                <Key size={16} className="inline mr-1" />
                                                Class Pass Code
                                            </label>
                                            <p className="text-xs text-muted mb-2">
                                                Share this code with your students for excused exits.
                                            </p>
                                            <input
                                                type="text"
                                                name="passCode"
                                                value={formData.passCode}
                                                onChange={handleChange}
                                                placeholder="e.g. SECRET123"
                                                className="input-field font-mono"
                                                required={formData.isAdviser}
                                            />
                                        </div>
                                    </div>
                                )}

                                <Button
                                    type="submit"
                                    className="w-full mt-6"
                                    disabled={loading}
                                >
                                    {loading ? 'Saving Profile...' : 'Complete Setup'}
                                </Button>
                            </div>
                        </form>
                    </Card>
                </div>
            </div>
        </main>
    );
}
