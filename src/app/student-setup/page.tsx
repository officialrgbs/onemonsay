'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Navbar } from '@/components/Navbar';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { User, GraduationCap, Hash, Users, BookOpen } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { createStudentProfile } from '@/lib/firestore';
import {
    GRADE_LEVELS,
    getStrandsForGrade,
    getSectionsForGradeAndStrand,
    isValidGrade,
    isValidStrandForGrade
} from '@/lib/sections';

export default function StudentSetup() {
    const router = useRouter();
    const { user, userRole, loading: authLoading } = useAuth();
    const [formData, setFormData] = useState({
        name: '',
        grade: '',
        strand: '',
        section: '',
        lrn: ''
    });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [availableStrands, setAvailableStrands] = useState<string[]>([]);
    const [availableSections, setAvailableSections] = useState<string[]>([]);

    useEffect(() => {
        if (!authLoading && (!user || userRole?.role !== 'student')) {
            router.push('/login');
        }
    }, [user, userRole, authLoading, router]);

    // Update available strands when grade changes
    useEffect(() => {
        if (formData.grade) {
            const strands = getStrandsForGrade(formData.grade);
            setAvailableStrands(strands);
            // Reset strand and section when grade changes
            setFormData(prev => ({ ...prev, strand: '', section: '' }));
            setAvailableSections([]);
        } else {
            setAvailableStrands([]);
            setAvailableSections([]);
        }
    }, [formData.grade]);

    // Update available sections when strand changes
    useEffect(() => {
        if (formData.grade && formData.strand) {
            const sections = getSectionsForGradeAndStrand(formData.grade, formData.strand);
            setAvailableSections(sections);
            // Reset section when strand changes
            setFormData(prev => ({ ...prev, section: '' }));
        } else {
            setAvailableSections([]);
        }
    }, [formData.grade, formData.strand]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        // Validation
        if (!isValidGrade(formData.grade)) {
            setError('Please select a valid grade level (7-12)');
            return;
        }

        if (!isValidStrandForGrade(formData.grade, formData.strand)) {
            setError('Please select a valid strand for your grade level');
            return;
        }

        if (!formData.section) {
            setError('Please select a section');
            return;
        }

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

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    const isFormValid = formData.name && formData.grade && formData.strand && formData.section && formData.lrn;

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

                                {formData.strand && availableSections.length === 0 && (
                                    <div className="error-message animate-fade-in">
                                        <span>No sections available for Grade {formData.grade} - {formData.strand}</span>
                                    </div>
                                )}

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
