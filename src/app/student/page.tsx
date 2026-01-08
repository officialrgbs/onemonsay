'use client';

import React, { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Navbar } from '@/components/Navbar';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { QRCodeSVG } from 'qrcode.react';
import { User, GraduationCap, Hash, Users, CheckCircle2, LogOut, Settings, BookOpen, X } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { getStudentProfile, subscribeToStudentAttendance, StudentProfile, AttendanceRecord } from '@/lib/firestore';
import { encryptQRData } from '@/lib/encryption';

export default function StudentDashboard() {
    const router = useRouter();
    const { user, userRole, loading: authLoading, signOut } = useAuth();
    const [profile, setProfile] = useState<StudentProfile | null>(null);
    const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
    const [loading, setLoading] = useState(true);
    const unsubscribeRef = useRef<(() => void) | null>(null);
    const qrRef = useRef<HTMLDivElement>(null);
    const [showExcusedModal, setShowExcusedModal] = useState(false);
    const [passCode, setPassCode] = useState('');
    const [excusedMessage, setExcusedMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);
    const [isExcused, setIsExcused] = useState(false);

    const handleExcusedSubmit = async () => {
        if (!user || !passCode) return;

        try {
            const { verifyAdviserCode } = await import('@/lib/firestore');
            const result = await verifyAdviserCode(user.uid, passCode);

            if (result.success) {
                setExcusedMessage({ type: 'success', text: result.message });
                checkExcusedStatus(); // Refresh exemption status
                setTimeout(() => {
                    setShowExcusedModal(false);
                    setExcusedMessage(null);
                    setPassCode('');
                }, 2000);
            } else {
                setExcusedMessage({ type: 'error', text: result.message });
            }
        } catch (error) {
            console.error('Error verifying code:', error);
            setExcusedMessage({ type: 'error', text: 'An error occurred. Please try again.' });
        }
    };

    useEffect(() => {
        if (!authLoading && (!user || userRole?.role !== 'student')) {
            router.push('/login');
            return;
        }

        if (user && userRole?.role === 'student') {
            loadProfile();
        }

        // Cleanup function
        return () => {
            if (unsubscribeRef.current) {
                unsubscribeRef.current();
                unsubscribeRef.current = null;
            }
        };
    }, [user, userRole, authLoading, router]);

    const loadProfile = async () => {
        if (!user) return;

        try {
            const profileData = await getStudentProfile(user.uid);

            if (!profileData) {
                router.push('/student-setup');
                return;
            }

            setProfile(profileData);

            // Subscribe to real-time attendance updates
            const unsubscribe = subscribeToStudentAttendance(user.uid, (records) => {
                setAttendance(records);
            });

            // Store unsubscribe function in ref
            unsubscribeRef.current = unsubscribe;

            // Check if student is excused for today
            checkExcusedStatus();

            setLoading(false);
        } catch (error) {
            console.error('Error loading profile:', error);
            setLoading(false);
        }
    };

    const checkExcusedStatus = async () => {
        if (!user) return;
        try {
            const { checkExemption } = await import('@/lib/firestore');
            const excused = await checkExemption(user.uid);
            setIsExcused(excused);
        } catch (error) {
            console.error('Error checking exemption:', error);
        }
    };

    const handleSignOut = async () => {
        // Clean up listener before signing out
        if (unsubscribeRef.current) {
            unsubscribeRef.current();
            unsubscribeRef.current = null;
        }
        await signOut();
        router.push('/');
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

    if (!profile) {
        return null;
    }

    // Encrypt QR data
    const qrData = encryptQRData({
        studentId: user?.uid || '',
        name: profile.name,
        grade: profile.grade,
        strand: profile.strand,
        section: profile.section,
        lrn: profile.lrn
    });

    return (
        <main className="page-layout">
            <Navbar />

            <div className="dashboard-container">
                <header className="dashboard-header">
                    <div>
                        <h1 className="dashboard-title">
                            Welcome Back, {profile.name}
                            {isExcused && (
                                <span className="ml-3 px-3 py-1 text-sm font-medium rounded-full" style={{
                                    backgroundColor: 'var(--success-bg)',
                                    color: 'var(--success-text)',
                                    fontSize: '0.875rem'
                                }}>
                                    ✓ Excused Today
                                </span>
                            )}
                        </h1>
                        <p className="dashboard-subtitle">Here is your student dashboard</p>
                    </div>
                    <div className="flex gap-2">
                        <Button onClick={() => router.push('/settings')}>
                            <Settings size={20} className="mr-2" />
                            Settings
                        </Button>
                        <Button variant="secondary" onClick={handleSignOut}>
                            <LogOut size={20} className="mr-2" />
                            Sign Out
                        </Button>
                    </div>
                </header>

                <div className="dashboard-grid">
                    {/* QR Code Display */}
                    <Card title="Your QR Code" className="h-full">
                        <div className="qr-container">
                            <div className="qr-wrapper" ref={qrRef}>
                                <QRCodeSVG value={qrData} size={240} level="H" />
                            </div>
                            <div className="text-center">
                                <p className="session-code-label mb-3">Present this code to your teacher</p>
                                <button
                                    onClick={() => setShowExcusedModal(true)}
                                    className="text-sm text-primary hover:underline font-medium"
                                >
                                    Excused?
                                </button>
                            </div>
                        </div>
                    </Card>

                    {/* Profile Information */}
                    <Card title="My Information" className="h-full">
                        <div className="profile-info">
                            <div className="profile-item">
                                <User size={18} className="profile-icon" />
                                <div>
                                    <p className="profile-label">Name</p>
                                    <p className="profile-value">{profile.name}</p>
                                </div>
                            </div>

                            <div className="profile-item">
                                <GraduationCap size={18} className="profile-icon" />
                                <div>
                                    <p className="profile-label">Grade</p>
                                    <p className="profile-value">{profile.grade}</p>
                                </div>
                            </div>

                            <div className="profile-item">
                                <BookOpen size={18} className="profile-icon" />
                                <div>
                                    <p className="profile-label">Strand</p>
                                    <p className="profile-value">{profile.strand}</p>
                                </div>
                            </div>

                            <div className="profile-item">
                                <Users size={18} className="profile-icon" />
                                <div>
                                    <p className="profile-label">Section</p>
                                    <p className="profile-value">{profile.section}</p>
                                </div>
                            </div>

                            <div className="profile-item">
                                <Hash size={18} className="profile-icon" />
                                <div>
                                    <p className="profile-label">LRN</p>
                                    <p className="profile-value">{profile.lrn}</p>
                                </div>
                            </div>
                        </div>
                    </Card>
                </div>

                {/* Attendance History */}
                <Card title="My Attendance History">
                    {attendance.length > 0 ? (
                        <div className="history-list">
                            {attendance.map((record) => (
                                <div key={record.id} className="history-item">
                                    <div className="history-icon">
                                        <CheckCircle2 size={20} />
                                    </div>
                                    <div className="history-content">
                                        <h4 className="history-title">
                                            {record.status === 'out' ? 'Timed Out' : 'Timed In'}
                                        </h4>
                                        <p className="history-subtitle">
                                            Time In: {record.timeIn?.toDate().toLocaleString()}
                                        </p>
                                        {record.timeOut && (
                                            <p className="history-subtitle">
                                                Time Out: {record.timeOut?.toDate().toLocaleString()}
                                            </p>
                                        )}
                                    </div>
                                    <div className="status-badge">
                                        {record.status === 'out' ? 'Timed Out' : 'Timed In'}
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="empty-state">
                            <p>No attendance records yet</p>
                            <p className="text-sm">Your attendance will appear here after being scanned</p>
                        </div>
                    )}
                </Card>
            </div>

            {/* Excused Modal */}
            {showExcusedModal && (
                <div className="scanner-overlay">
                    <div className="scanner-container" style={{ maxWidth: '500px' }}>
                        <div className="scanner-header">
                            <h3 className="scanner-title">Excused Exit</h3>
                            <button
                                onClick={() => {
                                    setShowExcusedModal(false);
                                    setExcusedMessage(null);
                                    setPassCode('');
                                }}
                                className="scanner-close"
                            >
                                <X size={24} />
                            </button>
                        </div>

                        <div className="scanner-content">
                            <p className="text-sm text-muted mb-4">
                                Enter the pass code provided by your class adviser to be excused from the time restriction for today.
                            </p>

                            {excusedMessage && (
                                <div className={excusedMessage.type === 'success' ? 'success-message animate-fade-in mb-4' : 'error-message animate-fade-in mb-4'}>
                                    <span>{excusedMessage.text}</span>
                                </div>
                            )}

                            <div className="input-group">
                                <label className="input-label">
                                    Adviser Pass Code
                                </label>
                                <input
                                    type="text"
                                    value={passCode}
                                    onChange={(e) => setPassCode(e.target.value)}
                                    className="input-field"
                                    placeholder="Enter code"
                                />
                            </div>

                            <div className="flex gap-2 justify-end mt-4">
                                <Button variant="secondary" onClick={() => {
                                    setShowExcusedModal(false);
                                    setExcusedMessage(null);
                                    setPassCode('');
                                }}>
                                    Cancel
                                </Button>
                                <Button onClick={handleExcusedSubmit} disabled={!passCode}>
                                    Submit
                                </Button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </main>
    );
}
