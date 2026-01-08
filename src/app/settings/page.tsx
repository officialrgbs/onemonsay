'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Navbar } from '@/components/Navbar';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { useAuth } from '@/contexts/AuthContext';
import { ArrowLeft, User, GraduationCap, BookOpen, Users, Hash, Save, X, Key } from 'lucide-react';
import { verifyAndUseAdminCode, getStudentProfile, updateStudentProfile, StudentProfile } from '@/lib/firestore';
import {
    GRADE_LEVELS,
    getStrandsForGrade,
    getSectionsForGradeAndStrand,
    isValidGrade,
    isValidStrandForGrade
} from '@/lib/sections';

export default function StudentSettingsPage() {
    const router = useRouter();
    const { user, userRole, loading: authLoading } = useAuth();

    // Profile Editing State
    const [loadingProfile, setLoadingProfile] = useState(true);
    const [profile, setProfile] = useState<StudentProfile | null>(null);
    const [isEditing, setIsEditing] = useState(false);
    const [editAdminCode, setEditAdminCode] = useState('');
    const [showEditCodeInput, setShowEditCodeInput] = useState(false);
    const [formData, setFormData] = useState({
        name: '',
        grade: '',
        strand: '',
        section: '',
        lrn: ''
    });
    const [availableStrands, setAvailableStrands] = useState<string[]>([]);
    const [availableSections, setAvailableSections] = useState<string[]>([]);

    const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

    useEffect(() => {
        if (!authLoading && (!user || userRole?.role !== 'student')) {
            router.push('/login');
            return;
        }

        if (user && userRole?.role === 'student') {
            loadProfile();
        }
    }, [user, userRole, authLoading, router]);

    // Update available strands when grade changes
    useEffect(() => {
        if (formData.grade) {
            const strands = getStrandsForGrade(formData.grade);
            setAvailableStrands(strands);
            // Only reset if changing grades, not on initial load
            if (isEditing && formData.grade !== profile?.grade) {
                setFormData(prev => ({ ...prev, strand: '', section: '' }));
                setAvailableSections([]);
            }
        } else {
            setAvailableStrands([]);
            setAvailableSections([]);
        }
    }, [formData.grade, isEditing, profile]);

    // Update available sections when strand changes
    useEffect(() => {
        if (formData.grade && formData.strand) {
            const sections = getSectionsForGradeAndStrand(formData.grade, formData.strand);
            setAvailableSections(sections);
            // Only reset if changing strands, not on initial load
            if (isEditing && formData.strand !== profile?.strand) {
                setFormData(prev => ({ ...prev, section: '' }));
            }
        } else {
            setAvailableSections([]);
        }
    }, [formData.grade, formData.strand, isEditing, profile]);

    const loadProfile = async () => {
        if (!user) return;
        try {
            const profileData = await getStudentProfile(user.uid);
            if (profileData) {
                setProfile(profileData);
                setFormData({
                    name: profileData.name,
                    grade: profileData.grade,
                    strand: profileData.strand,
                    section: profileData.section,
                    lrn: profileData.lrn
                });
            }
        } catch (error) {
            console.error('Error loading profile:', error);
        } finally {
            setLoadingProfile(false);
        }
    };

    const handleVerifyEditCode = async () => {
        if (!user || !editAdminCode.trim()) return;

        try {
            const isValid = await verifyAndUseAdminCode(editAdminCode, user.uid, 'profile_edit');
            if (isValid) {
                setIsEditing(true);
                setShowEditCodeInput(false);
                setEditAdminCode('');
                setMessage({ type: 'success', text: 'Edit mode unlocked' });
                setTimeout(() => setMessage(null), 3000);
            } else {
                setMessage({ type: 'error', text: 'Invalid or already used admin code' });
                setTimeout(() => setMessage(null), 3000);
            }
        } catch (error) {
            console.error('Error verifying code:', error);
            setMessage({ type: 'error', text: 'Error verifying code' });
        }
    };

    const handleSaveProfile = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user) return;

        // Validation
        if (!isValidGrade(formData.grade)) {
            setMessage({ type: 'error', text: 'Invalid grade level' });
            return;
        }
        if (!isValidStrandForGrade(formData.grade, formData.strand)) {
            setMessage({ type: 'error', text: 'Invalid strand for grade' });
            return;
        }
        if (!formData.section) {
            setMessage({ type: 'error', text: 'Section is required' });
            return;
        }

        try {
            await updateStudentProfile(user.uid, formData);
            setProfile({ ...profile!, ...formData });
            setIsEditing(false);
            setMessage({ type: 'success', text: 'Profile updated successfully' });
            setTimeout(() => setMessage(null), 3000);
        } catch (error) {
            console.error('Error updating profile:', error);
            setMessage({ type: 'error', text: 'Failed to update profile' });
        }
    };

    const handleCancelEdit = () => {
        setIsEditing(false);
        if (profile) {
            setFormData({
                name: profile.name,
                grade: profile.grade,
                strand: profile.strand,
                section: profile.section,
                lrn: profile.lrn
            });
        }
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };


    if (authLoading || loadingProfile) {
        return (
            <main className="page-layout">
                <Navbar />
                <div className="center-content">
                    <p>Loading...</p>
                </div>
            </main>
        );
    }

    if (!user || userRole?.role !== 'student') {
        return null;
    }

    return (
        <main className="page-layout">
            <Navbar />

            <div className="dashboard-container">
                <header className="dashboard-header">
                    <div>
                        <h1 className="dashboard-title">Account Settings</h1>
                        <p className="dashboard-subtitle">Manage your account preferences</p>
                    </div>
                    <Button variant="secondary" onClick={() => router.push('/student')}>
                        <ArrowLeft size={20} className="mr-2" />
                        Back to Dashboard
                    </Button>
                </header>

                {message && (
                    <div className={message.type === 'success' ? 'success-message animate-fade-in' : 'error-message animate-fade-in'}>
                        <span>{message.text}</span>
                    </div>
                )}

                <Card title="Account Information">
                    <div className="profile-info">
                        <div className="profile-item">
                            <div>
                                <p className="profile-label">Email</p>
                                <p className="profile-value">{user.email}</p>
                            </div>
                        </div>
                        <div className="profile-item">
                            <div>
                                <p className="profile-label">Account Type</p>
                                <p className="profile-value">Student</p>
                            </div>
                        </div>
                    </div>
                </Card>

                <Card title="Profile Information">
                    {!isEditing && !showEditCodeInput ? (
                        <div className="profile-view">
                            <div className="profile-info mb-6">
                                <div className="profile-item">
                                    <User size={18} className="profile-icon" />
                                    <div>
                                        <p className="profile-label">Name</p>
                                        <p className="profile-value">{profile?.name}</p>
                                    </div>
                                </div>
                                <div className="profile-item">
                                    <GraduationCap size={18} className="profile-icon" />
                                    <div>
                                        <p className="profile-label">Grade</p>
                                        <p className="profile-value">{profile?.grade}</p>
                                    </div>
                                </div>
                                <div className="profile-item">
                                    <BookOpen size={18} className="profile-icon" />
                                    <div>
                                        <p className="profile-label">Strand</p>
                                        <p className="profile-value">{profile?.strand}</p>
                                    </div>
                                </div>
                                <div className="profile-item">
                                    <Users size={18} className="profile-icon" />
                                    <div>
                                        <p className="profile-label">Section</p>
                                        <p className="profile-value">{profile?.section}</p>
                                    </div>
                                </div>
                                <div className="profile-item">
                                    <Hash size={18} className="profile-icon" />
                                    <div>
                                        <p className="profile-label">LRN</p>
                                        <p className="profile-value">{profile?.lrn}</p>
                                    </div>
                                </div>
                            </div>
                            <Button onClick={() => setShowEditCodeInput(true)}>
                                Edit Profile
                            </Button>
                        </div>
                    ) : showEditCodeInput ? (
                        <div className="setup-form animate-slide-up">
                            <p className="text-sm text-muted mb-4">Enter an admin code to unlock profile editing</p>
                            <div className="input-group">
                                <label className="input-label">
                                    <Key size={16} className="inline mr-1" />
                                    Admin Code
                                </label>
                                <div className="flex gap-2">
                                    <input
                                        type="text"
                                        value={editAdminCode}
                                        onChange={(e) => setEditAdminCode(e.target.value.toUpperCase())}
                                        placeholder="Enter code"
                                        className="input-field"
                                        autoFocus
                                    />
                                    <Button onClick={handleVerifyEditCode} disabled={!editAdminCode.trim()}>
                                        Verify
                                    </Button>
                                </div>
                            </div>
                            <Button variant="secondary" onClick={() => {
                                setShowEditCodeInput(false);
                                setEditAdminCode('');
                            }}>
                                Cancel
                            </Button>
                        </div>
                    ) : (
                        <form onSubmit={handleSaveProfile} className="setup-form animate-slide-up">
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
                                    className="input-field"
                                    required
                                />
                            </div>

                            <div className="input-group">
                                <label className="input-label">
                                    <GraduationCap size={16} className="inline mr-1" />
                                    Grade Level
                                </label>
                                <select
                                    name="grade"
                                    value={formData.grade}
                                    onChange={handleChange}
                                    className="input-field"
                                    required
                                >
                                    <option value="">Select Grade Level</option>
                                    {GRADE_LEVELS.map(grade => (
                                        <option key={grade} value={grade}>Grade {grade}</option>
                                    ))}
                                </select>
                            </div>

                            {formData.grade && (
                                <div className="input-group animate-fade-in">
                                    <label className="input-label">
                                        <BookOpen size={16} className="inline mr-1" />
                                        Strand
                                    </label>
                                    <select
                                        name="strand"
                                        value={formData.strand}
                                        onChange={handleChange}
                                        className="input-field"
                                        required
                                    >
                                        <option value="">Select Strand</option>
                                        {availableStrands.map(strand => (
                                            <option key={strand} value={strand}>{strand}</option>
                                        ))}
                                    </select>
                                </div>
                            )}

                            {formData.strand && availableSections.length > 0 && (
                                <div className="input-group animate-fade-in">
                                    <label className="input-label">
                                        <Users size={16} className="inline mr-1" />
                                        Section
                                    </label>
                                    <select
                                        name="section"
                                        value={formData.section}
                                        onChange={handleChange}
                                        className="input-field"
                                        required
                                    >
                                        <option value="">Select Section</option>
                                        {availableSections.map(section => (
                                            <option key={section} value={section}>{section}</option>
                                        ))}
                                    </select>
                                </div>
                            )}

                            <div className="input-group">
                                <label className="input-label">
                                    <Hash size={16} className="inline mr-1" />
                                    LRN
                                </label>
                                <input
                                    type="text"
                                    name="lrn"
                                    value={formData.lrn}
                                    onChange={handleChange}
                                    className="input-field"
                                    maxLength={12}
                                    required
                                />
                            </div>

                            <div className="flex gap-2 mt-4">
                                <Button type="submit" className="flex-1">
                                    <Save size={18} className="mr-2" />
                                    Save Changes
                                </Button>
                                <Button type="button" variant="secondary" onClick={handleCancelEdit} className="flex-1">
                                    <X size={18} className="mr-2" />
                                    Cancel
                                </Button>
                            </div>
                        </form>
                    )}
                </Card>
            </div>
        </main>
    );
}
