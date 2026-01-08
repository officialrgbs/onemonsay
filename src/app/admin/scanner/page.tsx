'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Navbar } from '@/components/Navbar';
import { Button } from '@/components/Button';
import { QRScanner } from '@/components/QRScanner';
import { ArrowLeft, CheckCircle2, XCircle, Clock } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { decryptQRData } from '@/lib/encryption';
import { getTodayAttendanceForStudent, createAttendanceRecord, createTimeoutRecord, checkExemption } from '@/lib/firestore';
import type { StudentQRData } from '@/lib/encryption';

export default function ScannerPage() {
    const router = useRouter();
    const { user, userRole, loading: authLoading } = useAuth();
    const [scanMessage, setScanMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);
    const [lastScannedStudent, setLastScannedStudent] = useState<StudentQRData | null>(null);
    const [isScanning, setIsScanning] = useState(true);
    const [cooldownActive, setCooldownActive] = useState(false);
    const [frameColor, setFrameColor] = useState<'default' | 'success'>('default');
    const [scanHistory, setScanHistory] = useState<Array<{ student: StudentQRData; status: 'in' | 'out'; time: Date }>>([]);

    useEffect(() => {
        if (!authLoading && (!user || userRole?.role !== 'admin')) {
            router.push('/login');
        }
    }, [user, userRole, authLoading, router]);

    const handleScan = async (data: string) => {
        if (!user || cooldownActive) return;

        try {
            const studentData = decryptQRData(data);
            setLastScannedStudent(studentData);

            const existingRecord = await getTodayAttendanceForStudent(studentData.studentId);

            if (existingRecord) {
                if (existingRecord.status === 'in') {
                    // Check for time restrictions based on strand
                    const now = new Date();
                    const currentMinutes = now.getHours() * 60 + now.getMinutes();

                    // Check if student is excused
                    const isExcused = await checkExemption(studentData.studentId);

                    if (!isExcused) {
                        // Time restrictions: STE = 3:50 PM (950 min), BEC/SPA = 1:30 PM (810 min)
                        const requiredMinutes = studentData.strand === 'STE' ? 950 : 810;

                        if (currentMinutes < requiredMinutes) {
                            const requiredTime = studentData.strand === 'STE' ? '3:50 PM' : '1:30 PM';
                            setScanMessage({
                                type: 'error',
                                text: `${studentData.name} cannot time out before ${requiredTime}`
                            });
                            triggerCooldown();
                            return;
                        }
                    }

                    // Time out the student
                    await createTimeoutRecord(existingRecord.id!, user.uid);
                    const message = isExcused
                        ? `Marked ${studentData.name} as OUT (Excused)`
                        : `Marked ${studentData.name} as OUT`;
                    setScanMessage({ type: 'success', text: message });

                    // Add to history
                    setScanHistory(prev => [
                        { student: studentData, status: 'out', time: new Date() },
                        ...prev.slice(0, 4)
                    ]);
                } else {
                    setScanMessage({ type: 'error', text: `${studentData.name} has already timed out today` });
                }
            } else {
                // Time in the student
                await createAttendanceRecord({
                    studentId: studentData.studentId,
                    studentName: studentData.name,
                    grade: studentData.grade,
                    strand: studentData.strand,
                    section: studentData.section,
                    lrn: studentData.lrn,
                    markedBy: user.uid
                });
                setScanMessage({ type: 'success', text: `Marked ${studentData.name} as IN` });

                // Add to history
                setScanHistory(prev => [
                    { student: studentData, status: 'in', time: new Date() },
                    ...prev.slice(0, 4)
                ]);
            }

            // Trigger success feedback
            triggerCooldown();
        } catch (error: any) {
            console.error('Scan error:', error);
            setScanMessage({ type: 'error', text: error.message || 'Invalid or corrupted QR code' });
            triggerCooldown();
        }
    };

    const triggerCooldown = () => {
        // Set frame to green
        setFrameColor('success');
        setCooldownActive(true);

        // Reset after 2 seconds
        setTimeout(() => {
            setFrameColor('default');
            setCooldownActive(false);
            setScanMessage(null);
        }, 2000);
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

    return (
        <main className="page-layout">
            <Navbar />

            <div className="dashboard-container">
                <header className="dashboard-header">
                    <div>
                        <h1 className="dashboard-title">QR Code Scanner</h1>
                        <p className="dashboard-subtitle">Scan student QR codes for attendance</p>
                    </div>
                    <Button variant="secondary" onClick={() => router.push('/admin')}>
                        <ArrowLeft size={20} className="mr-2" />
                        Back to Dashboard
                    </Button>
                </header>

                <div className="scanner-page-grid">
                    {/* Scanner Section */}
                    <div className="scanner-section">
                        {isScanning && (
                            <QRScanner
                                onScan={handleScan}
                                onClose={() => router.push('/admin')}
                                persistent={true}
                                frameColor={frameColor}
                                embedded={true}
                            />
                        )}

                        {/* Scan Message */}
                        {scanMessage && (
                            <div className={`scan-message ${scanMessage.type === 'success' ? 'success-message' : 'error-message'} animate-fade-in`}>
                                {scanMessage.type === 'success' ? (
                                    <CheckCircle2 size={20} className="mr-2" />
                                ) : (
                                    <XCircle size={20} className="mr-2" />
                                )}
                                <span>{scanMessage.text}</span>
                            </div>
                        )}

                        {/* Cooldown Indicator */}
                        {cooldownActive && (
                            <div className="cooldown-indicator">
                                <Clock size={16} className="mr-2" />
                                <span>Please wait 2 seconds before next scan...</span>
                            </div>
                        )}
                    </div>

                    {/* Scan History */}
                    <div className="scan-history-section">
                        <h3 className="text-lg font-semibold mb-4">Recent Scans</h3>
                        {scanHistory.length > 0 ? (
                            <div className="history-list">
                                {scanHistory.map((entry, index) => (
                                    <div key={index} className="history-item">
                                        <div className="history-icon">
                                            <CheckCircle2 size={20} />
                                        </div>
                                        <div className="history-content">
                                            <h4 className="history-title">{entry.student.name}</h4>
                                            <p className="history-subtitle">
                                                Grade {entry.student.grade} - {entry.student.strand} - {entry.student.section}
                                            </p>
                                            <p className="history-subtitle text-xs">
                                                {entry.time.toLocaleTimeString()}
                                            </p>
                                        </div>
                                        <div className={`status-badge ${entry.status === 'in' ? 'status-in' : 'status-out'}`}>
                                            {entry.status === 'in' ? 'Timed In' : 'Timed Out'}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="empty-state">
                                <p>No scans yet</p>
                                <p className="text-sm">Scan history will appear here</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </main>
    );
}
