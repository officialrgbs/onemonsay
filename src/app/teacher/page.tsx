'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Navbar } from '@/components/Navbar';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { QRScanner } from '@/components/QRScanner';
import { Camera, Users, Calendar, CheckCircle2, LogOut } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { createAttendanceRecord, subscribeToAllAttendance, AttendanceRecord } from '@/lib/firestore';

export default function TeacherDashboard() {
    const router = useRouter();
    const { user, userRole, loading: authLoading, signOut } = useAuth();
    const [showScanner, setShowScanner] = useState(false);
    const [recentScans, setRecentScans] = useState<AttendanceRecord[]>([]);
    const [scanMessage, setScanMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);
    const unsubscribeRef = useRef<(() => void) | null>(null);

    useEffect(() => {
        if (!authLoading && (!user || userRole?.role !== 'teacher')) {
            router.push('/login');
            return;
        }

        if (user && userRole?.role === 'teacher') {
            // Subscribe to real-time attendance updates
            const unsubscribe = subscribeToAllAttendance((records) => {
                setRecentScans(records.slice(0, 10));
            });

            // Store unsubscribe function in ref
            unsubscribeRef.current = unsubscribe;
        }

        // Cleanup function
        return () => {
            if (unsubscribeRef.current) {
                unsubscribeRef.current();
                unsubscribeRef.current = null;
            }
        };
    }, [user, userRole, authLoading, router]);

    const handleScan = async (data: string) => {
        try {
            const studentData = JSON.parse(data);

            // Validate data structure
            if (!studentData.studentId || !studentData.name || !studentData.lrn) {
                setScanMessage({ type: 'error', text: 'Invalid QR code format' });
                setShowScanner(false);
                setTimeout(() => setScanMessage(null), 3000);
                return;
            }

            if (!user) {
                setScanMessage({ type: 'error', text: 'Not authenticated' });
                setShowScanner(false);
                setTimeout(() => setScanMessage(null), 3000);
                return;
            }

            // Create attendance record in Firestore
            await createAttendanceRecord({
                studentId: studentData.studentId,
                studentName: studentData.name,
                grade: studentData.grade,
                section: studentData.section,
                lrn: studentData.lrn,
                timestamp: new Date() as any,
                markedBy: user.uid
            });

            setScanMessage({
                type: 'success',
                text: `${studentData.name} marked present!`
            });
            setShowScanner(false);

            setTimeout(() => setScanMessage(null), 3000);
        } catch (error) {
            console.error('Error processing scan:', error);
            setScanMessage({ type: 'error', text: 'Failed to process QR code' });
            setShowScanner(false);
            setTimeout(() => setScanMessage(null), 3000);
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

    const todayScans = recentScans.filter(r => {
        const today = new Date().toDateString();
        return r.timestamp?.toDate().toDateString() === today;
    });

    return (
        <main className="page-layout">
            <Navbar />

            <div className="dashboard-container">
                <header className="dashboard-header">
                    <div>
                        <h1 className="dashboard-title">Teacher Dashboard</h1>
                        <p className="dashboard-subtitle">Scan student QR codes to mark attendance</p>
                    </div>
                    <div className="flex gap-2">
                        <Button onClick={() => setShowScanner(true)}>
                            <Camera size={20} className="mr-2" />
                            Scan Student QR
                        </Button>
                        <Button variant="secondary" onClick={handleSignOut}>
                            <LogOut size={20} className="mr-2" />
                            Sign Out
                        </Button>
                    </div>
                </header>

                {scanMessage && (
                    <div className={scanMessage.type === 'success' ? 'success-message animate-fade-in' : 'error-message animate-fade-in'}>
                        <CheckCircle2 size={20} />
                        <span>{scanMessage.text}</span>
                    </div>
                )}

                <div className="dashboard-grid">
                    {/* Today's Attendance */}
                    <Card title="Today's Attendance" className="h-full">
                        <div className="stats-container">
                            <div className="stat-item">
                                <Users size={32} className="stat-icon" />
                                <div>
                                    <p className="stat-value">{todayScans.length}</p>
                                    <p className="stat-label">Students Present</p>
                                </div>
                            </div>
                        </div>
                    </Card>

                    {/* Total Records */}
                    <Card title="Total Records" className="h-full">
                        <div className="stats-container">
                            <div className="stat-item">
                                <Calendar size={32} className="stat-icon" />
                                <div>
                                    <p className="stat-value">{recentScans.length}</p>
                                    <p className="stat-label">All Time Scans</p>
                                </div>
                            </div>
                        </div>
                    </Card>
                </div>

                {/* Recent Scans */}
                <Card title="Recent Scans">
                    {recentScans.length > 0 ? (
                        <div className="session-list">
                            {recentScans.map((record) => (
                                <div key={record.id} className="session-item">
                                    <div className="session-info">
                                        <h4 className="session-subject">{record.studentName}</h4>
                                        <div className="session-meta">
                                            <span className="meta-item">
                                                Grade {record.grade} - {record.section}
                                            </span>
                                            <span className="meta-item">
                                                LRN: {record.lrn}
                                            </span>
                                            <span className="meta-item">
                                                <Calendar size={12} /> {record.timestamp?.toDate().toLocaleString()}
                                            </span>
                                        </div>
                                    </div>
                                    <div className="session-attendees">
                                        <CheckCircle2 size={14} />
                                        Present
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="empty-state">
                            <p>No scans yet</p>
                            <p className="text-sm">Click "Scan Student QR" to start marking attendance</p>
                        </div>
                    )}
                </Card>
            </div>

            {showScanner && (
                <QRScanner
                    onScan={handleScan}
                    onClose={() => setShowScanner(false)}
                />
            )}
        </main>
    );
}
