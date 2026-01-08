'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Navbar } from '@/components/Navbar';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { Camera, Users, Calendar, CheckCircle2, LogOut, Shield, Key, Copy } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { subscribeToAllAttendance, AttendanceRecord, createAdminCode, getAllAdminCodes, AdminCode, deleteAdminCode } from '@/lib/firestore';

export default function AdminDashboard() {
    const router = useRouter();
    const { user, userRole, loading: authLoading, signOut } = useAuth();
    const [recentScans, setRecentScans] = useState<AttendanceRecord[]>([]);
    const [scanMessage, setScanMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);
    const [adminCodes, setAdminCodes] = useState<AdminCode[]>([]);
    const [copyMessage, setCopyMessage] = useState<string | null>(null);
    const unsubscribeRef = useRef<(() => void) | null>(null);

    useEffect(() => {
        if (!authLoading && (!user || userRole?.role !== 'admin')) {
            router.push('/login');
            return;
        }

        if (user && userRole?.role === 'admin') {
            // Subscribe to real-time attendance updates
            const unsubscribe = subscribeToAllAttendance((records) => {
                setRecentScans(records.slice(0, 10));
            });

            // Store unsubscribe function in ref
            unsubscribeRef.current = unsubscribe;

            // Load admin codes
            loadAdminCodes();

            // Auto-timeout any pending records from previous days
            autoTimeoutRecords();
        }

        // Cleanup function
        return () => {
            if (unsubscribeRef.current) {
                unsubscribeRef.current();
                unsubscribeRef.current = null;
            }
        };
    }, [user, userRole, authLoading, router]);

    const loadAdminCodes = async () => {
        try {
            const codes = await getAllAdminCodes();
            setAdminCodes(codes);
        } catch (error) {
            console.error('Error loading admin codes:', error);
        }
    };

    const autoTimeoutRecords = async () => {
        try {
            const { autoTimeoutPendingRecords } = await import('@/lib/firestore');
            const count = await autoTimeoutPendingRecords();
            if (count > 0) {
                console.log(`Auto-timed out ${count} pending records from previous days`);
            }
        } catch (error) {
            console.error('Error auto-timing out records:', error);
        }
    };

    const handleGenerateCode = async (purpose: AdminCode['purpose']) => {
        if (!user) return;

        try {
            const code = await createAdminCode(user.uid, purpose);
            setScanMessage({ type: 'success', text: `Code generated: ${code}` });
            setTimeout(() => setScanMessage(null), 5000);
            await loadAdminCodes();
        } catch (error) {
            console.error('Error generating code:', error);
            setScanMessage({ type: 'error', text: 'Failed to generate code' });
            setTimeout(() => setScanMessage(null), 3000);
        }
    };

    const handleCopyCode = (code: string) => {
        navigator.clipboard.writeText(code);
        setCopyMessage(code);
        setTimeout(() => setCopyMessage(null), 2000);
    };

    const handleDeleteCode = async (codeId: string) => {
        try {
            await deleteAdminCode(codeId);
            await loadAdminCodes();
        } catch (error) {
            console.error('Error deleting code:', error);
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
        return r.timeIn?.toDate().toDateString() === today;
    });

    return (
        <main className="page-layout">
            <Navbar />

            <div className="dashboard-container">
                <header className="dashboard-header">
                    <div>
                        <h1 className="dashboard-title">
                            <Shield size={28} className="inline mr-2" />
                            Admin Dashboard
                        </h1>
                        <p className="dashboard-subtitle">Scan student QR codes to mark attendance</p>
                    </div>
                    <div className="flex gap-2">
                        <Button onClick={() => router.push('/admin/scanner')}>
                            <Camera size={20} className="mr-2" />
                            Scan QR Code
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
                                    <p className="stat-label">Recent Scans</p>
                                </div>
                            </div>
                        </div>
                    </Card>
                </div>

                {/* Admin Code Management */}
                <Card title="Admin Code Management" className="animate-slide-up">
                    <div className="setup-form">
                        <p className="text-sm text-muted mb-4">Generate codes for students to perform secure operations</p>

                        <div className="dashboard-grid" style={{ gridTemplateColumns: 'repeat(2, 1fr)' }}>
                            <Button onClick={() => handleGenerateCode('account_deletion')}>
                                <Key size={16} className="mr-2" />
                                Account Deletion
                            </Button>
                            <Button onClick={() => handleGenerateCode('profile_edit')}>
                                <Key size={16} className="mr-2" />
                                Profile Edit
                            </Button>
                        </div>

                        {copyMessage && (
                            <div className="success-message animate-fade-in mt-4">
                                <CheckCircle2 size={16} />
                                <span>Code "{copyMessage}" copied to clipboard!</span>
                            </div>
                        )}

                        <div className="mt-6">
                            <h3 className="text-lg font-semibold mb-4">Generated Codes</h3>
                            {adminCodes.length > 0 ? (
                                <div className="session-list">
                                    {adminCodes.map((adminCode) => (
                                        <div key={adminCode.id} className="session-item">
                                            <div className="session-info">
                                                <h4 className="session-subject font-mono">{adminCode.code}</h4>
                                                <div className="session-meta">
                                                    <span className="meta-item">
                                                        Purpose: {adminCode.purpose.replace('_', ' ')}
                                                    </span>
                                                    <span className="meta-item">
                                                        Created: {adminCode.createdAt?.toDate().toLocaleDateString()}
                                                    </span>
                                                    {adminCode.usedBy && (
                                                        <span className="meta-item" style={{ color: 'var(--primary)' }}>
                                                            Used by: {adminCode.usedBy}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                            <div className="flex gap-2">
                                                {!adminCode.usedBy && (
                                                    <Button
                                                        variant="secondary"
                                                        onClick={() => handleCopyCode(adminCode.code)}
                                                        style={{ padding: '0.5rem' }}
                                                    >
                                                        <Copy size={16} />
                                                    </Button>
                                                )}
                                                <Button
                                                    variant="secondary"
                                                    onClick={() => adminCode.id && handleDeleteCode(adminCode.id)}
                                                    style={{ padding: '0.5rem' }}
                                                >
                                                    Delete
                                                </Button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="empty-state">
                                    <p>No codes generated yet</p>
                                    <p className="text-sm">Click a button above to generate a code</p>
                                </div>
                            )}
                        </div>
                    </div>
                </Card>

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
                                                Grade {record.grade} - {record.strand} - {record.section}
                                            </span>
                                            <span className="meta-item">
                                                LRN: {record.lrn}
                                            </span>
                                            <span className="meta-item">
                                                <Calendar size={12} /> {record.timeIn?.toDate().toLocaleString()}
                                            </span>
                                        </div>
                                    </div>
                                    <div className="session-attendees">
                                        <CheckCircle2 size={14} />
                                        {record.status === 'out' ? 'Timed Out' : 'Timed In'}
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="empty-state">
                            <p>No scans yet</p>
                            <p className="text-sm">Click "Scan QR Code" to start marking attendance</p>
                        </div>
                    )}
                </Card>
            </div>
        </main>
    );
}