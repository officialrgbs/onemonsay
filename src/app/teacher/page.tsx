'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Navbar } from '@/components/Navbar';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { TeacherSidebar } from '@/components/TeacherSidebar';
import { Users, Calendar, CheckCircle2, Menu, BookOpen, GraduationCap, Clock } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { subscribeToAllAttendance, AttendanceRecord, getTeacherProfile, TeacherProfile, getAllStudents, StudentProfile, getAttendanceByDate, getAttendanceByDateAndFilters } from '@/lib/firestore';
import { SECTIONS } from '@/lib/sections';

export default function TeacherDashboard() {
    const router = useRouter();
    const { user, userRole, loading: authLoading, signOut } = useAuth();
    const [recentScans, setRecentScans] = useState<AttendanceRecord[]>([]);
    const [teacherProfile, setTeacherProfile] = useState<TeacherProfile | null>(null);
    const [allStudents, setAllStudents] = useState<StudentProfile[]>([]);
    const [selectedGrade, setSelectedGrade] = useState<string>('');
    const [selectedStrand, setSelectedStrand] = useState<string>('');
    const [selectedSection, setSelectedSection] = useState<string>('');
    const [viewCategory, setViewCategory] = useState<'masterlist' | 'attendance'>('masterlist');
    const [attendanceSubView, setAttendanceSubView] = useState<'timein' | 'timeout'>('timein');
    const [selectedDate, setSelectedDate] = useState<Date>(new Date());
    const [dateAttendance, setDateAttendance] = useState<AttendanceRecord[]>([]);
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [exemptedStudents, setExemptedStudents] = useState<Set<string>>(new Set());
    const unsubscribeRef = useRef<(() => void) | null>(null);

    useEffect(() => {
        if (!authLoading && (!user || userRole?.role !== 'teacher')) {
            router.push('/login');
            return;
        }

        if (user && userRole?.role === 'teacher') {
            // Load teacher profile
            getTeacherProfile(user.uid).then(profile => {
                setTeacherProfile(profile);
            });

            // Load all students
            getAllStudents().then(students => {
                setAllStudents(students);
            });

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

    // Load attendance data when date or filters change (for attendance view)
    useEffect(() => {
        if (viewCategory === 'attendance' && user) {
            const loadAttendance = async () => {
                try {
                    const records = await getAttendanceByDateAndFilters(
                        selectedDate,
                        selectedGrade || undefined,
                        selectedStrand || undefined,
                        selectedSection || undefined
                    );
                    setDateAttendance(records);

                    // Load exemptions for the filtered students
                    await loadExemptions();
                } catch (error) {
                    console.error('Error loading attendance:', error);
                    setDateAttendance([]);
                }
            };
            loadAttendance();
        }
    }, [viewCategory, selectedDate, selectedGrade, selectedStrand, selectedSection, user]);

    const loadExemptions = async () => {
        try {
            const { checkExemption } = await import('@/lib/firestore');
            const exemptedSet = new Set<string>();

            // Check exemption for each filtered student
            await Promise.all(
                filteredStudents.map(async (student) => {
                    const isExempted = await checkExemption(student.userId);
                    if (isExempted) {
                        exemptedSet.add(student.userId);
                    }
                })
            );

            setExemptedStudents(exemptedSet);
        } catch (error) {
            console.error('Error loading exemptions:', error);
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

    // Filter students by selected grade, strand, and section
    const filteredStudents = allStudents.filter(student => {
        if (selectedGrade && student.grade !== selectedGrade) return false;
        if (selectedStrand && student.strand !== selectedStrand) return false;
        if (selectedSection && student.section !== selectedSection) return false;
        return true;
    });

    // Get available strands for selected grade
    const availableStrands = selectedGrade && SECTIONS[selectedGrade]
        ? Object.keys(SECTIONS[selectedGrade])
        : [];

    // Get available sections for selected grade and strand
    const availableSections = selectedGrade && selectedStrand && SECTIONS[selectedGrade]?.[selectedStrand]
        ? SECTIONS[selectedGrade][selectedStrand]
        : [];

    // Sort students alphabetically for masterlist view
    const sortedStudents = [...filteredStudents].sort((a, b) =>
        a.name.localeCompare(b.name)
    );

    // Categorize students for Time In view (Absent/Late/Present)
    const categorizeTimeIn = () => {
        const absent: StudentProfile[] = [];
        const late: StudentProfile[] = [];
        const present: StudentProfile[] = [];

        filteredStudents.forEach(student => {
            const studentRecord = dateAttendance.find(record => record.studentId === student.userId);

            if (!studentRecord) {
                // No scan for the day = Absent
                absent.push(student);
            } else {
                const scanTime = studentRecord.timeIn.toDate();
                const cutoffTime = new Date(scanTime);
                cutoffTime.setHours(7, 0, 0, 0);

                if (scanTime < cutoffTime) {
                    // Scanned before 7:00 AM = Present
                    present.push(student);
                } else {
                    // Scanned at or after 7:00 AM = Late
                    late.push(student);
                }
            }
        });

        return { absent, late, present };
    };

    // Categorize students for Time Out view (In RMCHS/Already Left School)
    const categorizeTimeOut = () => {
        const inRMCHS: Array<{ student: StudentProfile; record: AttendanceRecord }> = [];
        const leftSchool: Array<{ student: StudentProfile; record: AttendanceRecord }> = [];

        filteredStudents.forEach(student => {
            const studentRecord = dateAttendance.find(record => record.studentId === student.userId);

            if (studentRecord) {
                if (studentRecord.status === 'out') {
                    // Student has timed out
                    leftSchool.push({ student, record: studentRecord });
                } else {
                    // Student has timed in but not out yet
                    inRMCHS.push({ student, record: studentRecord });
                }
            }
        });

        return { inRMCHS, leftSchool };
    };

    const { absent, late, present } = categorizeTimeIn();
    const { inRMCHS, leftSchool } = categorizeTimeOut();

    return (
        <main className="page-layout">
            <Navbar />

            <div className="dashboard-container">
                <header className="dashboard-header">
                    <div>
                        <h1 className="dashboard-title">
                            {teacherProfile?.name
                                ? `Welcome, ${teacherProfile.gender === 'male'
                                    ? `Sir ${teacherProfile.name}`
                                    : teacherProfile.gender === 'female'
                                        ? `Ma'am ${teacherProfile.name}`
                                        : teacherProfile.name
                                }`
                                : 'Teacher Dashboard'
                            }
                        </h1>
                        <p className="dashboard-subtitle">View student classes and attendance records</p>
                    </div>
                    <button
                        className="sidebar-toggle-btn"
                        onClick={() => setSidebarOpen(true)}
                        aria-label="Open sidebar"
                    >
                        <Menu size={24} />
                    </button>
                </header>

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

                    {/* Total Students */}
                    <Card title="Total Students" className="h-full">
                        <div className="stats-container">
                            <div className="stat-item">
                                <Calendar size={32} className="stat-icon" />
                                <div>
                                    <p className="stat-value">{allStudents.length}</p>
                                    <p className="stat-label">Enrolled Students</p>
                                </div>
                            </div>
                        </div>
                    </Card>
                </div>

                {/* Class Viewer */}
                <Card title="View Classes">
                    <div className="setup-form">
                        {/* View Category Toggle */}
                        <div className="view-toggle">
                            <button
                                className={`view-toggle-btn ${viewCategory === 'masterlist' ? 'active' : ''}`}
                                onClick={() => setViewCategory('masterlist')}
                            >
                                Masterlist
                            </button>
                            <button
                                className={`view-toggle-btn ${viewCategory === 'attendance' ? 'active' : ''}`}
                                onClick={() => setViewCategory('attendance')}
                            >
                                Attendance
                            </button>
                        </div>

                        {/* Date Picker (only for Attendance view) */}
                        {viewCategory === 'attendance' && (
                            <div className="input-group mb-4">
                                <label className="input-label">
                                    <Calendar size={16} className="inline mr-1" />
                                    Select Date
                                </label>
                                <input
                                    type="date"
                                    value={selectedDate.toISOString().split('T')[0]}
                                    onChange={(e) => setSelectedDate(new Date(e.target.value))}
                                    className="date-picker-input"
                                />
                            </div>
                        )}

                        {/* Filters */}
                        <div className="filter-grid">
                            <div className="input-group">
                                <label className="input-label">
                                    <GraduationCap size={16} className="inline mr-1" />
                                    Grade Level
                                </label>
                                <select
                                    value={selectedGrade}
                                    onChange={(e) => {
                                        setSelectedGrade(e.target.value);
                                        setSelectedStrand('');
                                        setSelectedSection('');
                                    }}
                                    className="input-field"
                                >
                                    <option value="">All Grades</option>
                                    {Object.keys(SECTIONS).map(grade => (
                                        <option key={grade} value={grade}>Grade {grade}</option>
                                    ))}
                                </select>
                            </div>

                            <div className="input-group">
                                <label className="input-label">
                                    <BookOpen size={16} className="inline mr-1" />
                                    Strand
                                </label>
                                <select
                                    value={selectedStrand}
                                    onChange={(e) => {
                                        setSelectedStrand(e.target.value);
                                        setSelectedSection('');
                                    }}
                                    className="input-field"
                                    disabled={!selectedGrade}
                                >
                                    <option value="">All Strands</option>
                                    {availableStrands.map(strand => (
                                        <option key={strand} value={strand}>{strand}</option>
                                    ))}
                                </select>
                            </div>

                            <div className="input-group">
                                <label className="input-label">
                                    <Users size={16} className="inline mr-1" />
                                    Section
                                </label>
                                <select
                                    value={selectedSection}
                                    onChange={(e) => setSelectedSection(e.target.value)}
                                    className="input-field"
                                    disabled={!selectedStrand}
                                >
                                    <option value="">All Sections</option>
                                    {availableSections.map(section => (
                                        <option key={section} value={section}>{section}</option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        {/* Masterlist View */}
                        {viewCategory === 'masterlist' && (
                            <div className="mt-4">
                                <h3 className="text-lg font-semibold mb-4">
                                    Students ({sortedStudents.length})
                                </h3>
                                {sortedStudents.length > 0 ? (
                                    <div className="session-list">
                                        {sortedStudents.map((student) => (
                                            <div key={student.userId} className="session-item">
                                                <div className="session-info">
                                                    <h4 className="session-subject">{student.name}</h4>
                                                    <div className="session-meta">
                                                        <span className="meta-item">
                                                            Grade {student.grade} - {student.strand} - {student.section}
                                                        </span>
                                                        <span className="meta-item">
                                                            LRN: {student.lrn}
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="empty-state">
                                        <p>No students found</p>
                                        <p className="text-sm">Try adjusting your filters</p>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Attendance View */}
                        {viewCategory === 'attendance' && (
                            <>
                                {/* Time In / Time Out Toggle */}
                                <div className="view-toggle mb-4">
                                    <button
                                        className={`view-toggle-btn ${attendanceSubView === 'timein' ? 'active' : ''}`}
                                        onClick={() => setAttendanceSubView('timein')}
                                    >
                                        Time In
                                    </button>
                                    <button
                                        className={`view-toggle-btn ${attendanceSubView === 'timeout' ? 'active' : ''}`}
                                        onClick={() => setAttendanceSubView('timeout')}
                                    >
                                        Time Out
                                    </button>
                                </div>

                                {/* Time In View - Absent/Late/Present */}
                                {attendanceSubView === 'timein' && (
                                    <div className="attendance-grid">
                                        {/* Absent Column */}
                                        <div className="attendance-column">
                                            <div className="attendance-column-header absent">
                                                Absent ({absent.length})
                                            </div>
                                            {absent.map((student) => (
                                                <div key={student.userId} className="attendance-student-card">
                                                    <div className="attendance-student-name">{student.name}</div>
                                                    <div className="attendance-student-info">
                                                        Grade {student.grade} - {student.strand} - {student.section}
                                                    </div>
                                                    <div className="attendance-student-info">LRN: {student.lrn}</div>
                                                </div>
                                            ))}
                                            {absent.length === 0 && (
                                                <div className="empty-state">
                                                    <p className="text-sm">No absent students</p>
                                                </div>
                                            )}
                                        </div>

                                        {/* Late Column */}
                                        <div className="attendance-column">
                                            <div className="attendance-column-header late">
                                                Late ({late.length})
                                            </div>
                                            {late.map((student) => {
                                                const record = dateAttendance.find(r => r.studentId === student.userId);
                                                return (
                                                    <div key={student.userId} className="attendance-student-card">
                                                        <div className="attendance-student-name">{student.name}</div>
                                                        <div className="attendance-student-info">
                                                            Grade {student.grade} - {student.strand} - {student.section}
                                                        </div>
                                                        <div className="attendance-student-info">LRN: {student.lrn}</div>
                                                        {record && (
                                                            <div className="attendance-student-info text-xs" style={{ color: 'var(--primary)' }}>
                                                                Scanned: {record.timeIn?.toDate().toLocaleTimeString()}
                                                            </div>
                                                        )}
                                                    </div>
                                                );
                                            })}
                                            {late.length === 0 && (
                                                <div className="empty-state">
                                                    <p className="text-sm">No late students</p>
                                                </div>
                                            )}
                                        </div>

                                        {/* Present Column */}
                                        <div className="attendance-column">
                                            <div className="attendance-column-header present">
                                                Present ({present.length})
                                            </div>
                                            {present.map((student) => {
                                                const record = dateAttendance.find(r => r.studentId === student.userId);
                                                return (
                                                    <div key={student.userId} className="attendance-student-card">
                                                        <div className="attendance-student-name">{student.name}</div>
                                                        <div className="attendance-student-info">
                                                            Grade {student.grade} - {student.strand} - {student.section}
                                                        </div>
                                                        <div className="attendance-student-info">LRN: {student.lrn}</div>
                                                        {record && (
                                                            <div className="attendance-student-info text-xs" style={{ color: 'var(--primary)' }}>
                                                                Scanned: {record.timeIn?.toDate().toLocaleTimeString()}
                                                            </div>
                                                        )}
                                                    </div>
                                                );
                                            })}
                                            {present.length === 0 && (
                                                <div className="empty-state">
                                                    <p className="text-sm">No present students</p>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )}

                                {/* Time Out View - In RMCHS/Already Left School */}
                                {attendanceSubView === 'timeout' && (
                                    <div className="attendance-grid" style={{ gridTemplateColumns: 'repeat(2, 1fr)' }}>
                                        {/* In RMCHS Column */}
                                        <div className="attendance-column">
                                            <div className="attendance-column-header late">
                                                In RMCHS ({inRMCHS.length})
                                            </div>
                                            {inRMCHS.map(({ student, record }) => (
                                                <div key={student.userId} className="attendance-student-card">
                                                    <div className="attendance-student-name">
                                                        {student.name}
                                                        {exemptedStudents.has(student.userId) && (
                                                            <span className="ml-2 px-2 py-0.5 text-xs font-medium rounded-full" style={{
                                                                backgroundColor: 'var(--success-bg)',
                                                                color: 'var(--success-text)'
                                                            }}>
                                                                Excused
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="attendance-student-info">
                                                        Grade {student.grade} - {student.strand} - {student.section}
                                                    </div>
                                                    <div className="attendance-student-info">LRN: {student.lrn}</div>
                                                    <div className="attendance-student-info text-xs" style={{ color: 'var(--text-muted)' }}>
                                                        Time In: {record.timeIn?.toDate().toLocaleTimeString()}
                                                    </div>
                                                </div>
                                            ))}
                                            {inRMCHS.length === 0 && (
                                                <div className="empty-state">
                                                    <p className="text-sm">All students have left</p>
                                                </div>
                                            )}
                                        </div>

                                        {/* Already Left School Column */}
                                        <div className="attendance-column">
                                            <div className="attendance-column-header absent">
                                                Already Left School ({leftSchool.length})
                                            </div>
                                            {leftSchool.map(({ student, record }) => (
                                                <div key={student.userId} className="attendance-student-card">
                                                    <div className="attendance-student-name">{student.name}</div>
                                                    <div className="attendance-student-info">
                                                        Grade {student.grade} - {student.strand} - {student.section}
                                                    </div>
                                                    <div className="attendance-student-info">LRN: {student.lrn}</div>
                                                    <div className="attendance-student-info text-xs" style={{ color: 'var(--primary)' }}>
                                                        Time Out: {record.timeOut?.toDate().toLocaleTimeString()}
                                                    </div>
                                                </div>
                                            ))}
                                            {leftSchool.length === 0 && (
                                                <div className="empty-state">
                                                    <p className="text-sm">No students have left yet</p>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                </Card>

                {/* Recent Scans */}
                <Card title="Recent Attendance">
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
                            <p>No attendance records yet</p>
                            <p className="text-sm">Attendance records will appear here</p>
                        </div>
                    )}
                </Card>
            </div>

            <TeacherSidebar
                isOpen={sidebarOpen}
                onClose={() => setSidebarOpen(false)}
                onSignOut={handleSignOut}
            />
        </main>
    );
}
