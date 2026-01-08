'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { User, LogOut, Users, ChevronDown, ChevronRight } from 'lucide-react';
import { Button } from './Button';
import { getAllTeachers, getTeachersByDepartment, getDepartments, TeacherProfile } from '@/lib/firestore';

interface TeacherSidebarProps {
    isOpen: boolean;
    onClose: () => void;
    onSignOut: () => void;
}

export const TeacherSidebar: React.FC<TeacherSidebarProps> = ({ isOpen, onClose, onSignOut }) => {
    const router = useRouter();
    const [facultyOpen, setFacultyOpen] = useState(false);
    const [teachers, setTeachers] = useState<TeacherProfile[]>([]);
    const [departments, setDepartments] = useState<string[]>([]);
    const [selectedDepartment, setSelectedDepartment] = useState<string>('');
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (facultyOpen) {
            loadDepartments();
            loadTeachers();
        }
    }, [facultyOpen]);

    useEffect(() => {
        if (selectedDepartment) {
            loadTeachersByDepartment(selectedDepartment);
        } else if (facultyOpen) {
            loadTeachers();
        }
    }, [selectedDepartment]);

    const loadDepartments = async () => {
        try {
            const depts = await getDepartments();
            setDepartments(depts);
        } catch (error) {
            console.error('Error loading departments:', error);
        }
    };

    const loadTeachers = async () => {
        setLoading(true);
        try {
            const allTeachers = await getAllTeachers();
            setTeachers(allTeachers);
        } catch (error) {
            console.error('Error loading teachers:', error);
        } finally {
            setLoading(false);
        }
    };

    const loadTeachersByDepartment = async (department: string) => {
        setLoading(true);
        try {
            const filteredTeachers = await getTeachersByDepartment(department);
            setTeachers(filteredTeachers);
        } catch (error) {
            console.error('Error loading teachers:', error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            {/* Overlay */}
            {isOpen && (
                <div
                    className="sidebar-overlay"
                    onClick={onClose}
                />
            )}

            {/* Sidebar */}
            <div className={`teacher-sidebar ${isOpen ? 'open' : ''}`}>
                <div className="sidebar-content">
                    {/* Profile Button */}
                    <Button
                        onClick={() => router.push('/profile')}
                        className="w-full mb-3"
                    >
                        <User size={20} className="mr-2" />
                        Profile
                    </Button>

                    {/* Faculty Section */}
                    <div className="sidebar-section">
                        <button
                            className="sidebar-section-header"
                            onClick={() => setFacultyOpen(!facultyOpen)}
                        >
                            <Users size={20} />
                            <span>Faculty</span>
                            {facultyOpen ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                        </button>

                        {facultyOpen && (
                            <div className="sidebar-section-content">
                                {/* Department Filter */}
                                <div className="input-group mb-3">
                                    <label className="input-label text-xs">Department</label>
                                    <select
                                        value={selectedDepartment}
                                        onChange={(e) => setSelectedDepartment(e.target.value)}
                                        className="input-field text-sm"
                                    >
                                        <option value="">All Departments</option>
                                        {departments.map(dept => (
                                            <option key={dept} value={dept}>{dept}</option>
                                        ))}
                                    </select>
                                </div>

                                {/* Teachers List */}
                                {loading ? (
                                    <p className="text-sm text-muted">Loading...</p>
                                ) : (
                                    <div className="faculty-list">
                                        {teachers.length > 0 ? (
                                            teachers.map((teacher) => (
                                                <div key={teacher.userId} className="faculty-item">
                                                    <p className="faculty-name">{teacher.name}</p>
                                                    {teacher.department && (
                                                        <p className="faculty-dept">{teacher.department}</p>
                                                    )}
                                                    {teacher.gender && (
                                                        <p className="faculty-gender text-xs">
                                                            {teacher.gender === 'male' ? 'Sir' : teacher.gender === 'female' ? 'Ma\'am' : ''}
                                                        </p>
                                                    )}
                                                </div>
                                            ))
                                        ) : (
                                            <p className="text-sm text-muted">No teachers found</p>
                                        )}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Sign Out Button */}
                    <Button
                        variant="secondary"
                        onClick={onSignOut}
                        className="w-full mt-auto"
                    >
                        <LogOut size={20} className="mr-2" />
                        Sign Out
                    </Button>
                </div>
            </div>
        </>
    );
};
