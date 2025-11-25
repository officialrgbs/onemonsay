'use client';

import React, { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Navbar } from '@/components/Navbar';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { QRCodeSVG } from 'qrcode.react';
import { User, GraduationCap, Hash, Users, CheckCircle2, LogOut } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { getStudentProfile, subscribeToStudentAttendance, StudentProfile, AttendanceRecord } from '@/lib/firestore';

export default function StudentDashboard() {
    const router = useRouter();
    const { user, userRole, loading: authLoading, signOut } = useAuth();
    const [profile, setProfile] = useState<StudentProfile | null>(null);
    const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
    const [loading, setLoading] = useState(true);
    const unsubscribeRef = useRef<(() => void) | null>(null);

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

            setLoading(false);
        } catch (error) {
            console.error('Error loading profile:', error);
            setLoading(false);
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

    const qrData = JSON.stringify({
        studentId: user?.uid,
        name: profile.name,
        grade: profile.grade,
        section: profile.section,
        lrn: profile.lrn
    });

    return (
        <main className="page-layout">
            <Navbar />

            <div className="dashboard-container">
                <header className="dashboard-header">
                    <div>
                        <h1 className="dashboard-title">My QR Code</h1>
                        <p className="dashboard-subtitle">Show this to your teacher to mark attendance</p>
                    </div>
                    <Button variant="secondary" onClick={handleSignOut}>
                        <LogOut size={20} className="mr-2" />
                        Sign Out
                    </Button>
                </header>

                <div className="dashboard-grid">
                    {/* QR Code Display */}
                    <Card title="Your QR Code" className="h-full">
                        <div className="qr-container">
                            <div className="qr-wrapper">
                                <QRCodeSVG value={qrData} size={240} />
                            </div>
                            <div className="text-center">
                                <p className="session-code-label">Present this code to your teacher</p>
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
                                        <h4 className="history-title">Marked Present</h4>
                                        <p className="history-subtitle">
                                            {record.timestamp?.toDate().toLocaleString()}
                                        </p>
                                    </div>
                                    <div className="status-badge">
                                        Present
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
        </main>
    );
}
