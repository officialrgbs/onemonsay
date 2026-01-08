import {
    collection,
    doc,
    setDoc,
    getDoc,
    getDocs,
    deleteDoc,
    query,
    where,
    orderBy,
    addDoc,
    onSnapshot,
    Timestamp,
    QueryConstraint,
    updateDoc
} from 'firebase/firestore';
import { db } from './firebase';

// Types
export interface UserRole {
    role: 'student' | 'teacher' | 'admin';
    email: string;
    createdAt: Timestamp;
}

export interface StudentProfile {
    userId: string;
    name: string;
    grade: string;
    strand: string;
    section: string;
    lrn: string;
    createdAt: Timestamp;
}


export interface TeacherProfile {
    userId: string;
    name: string;
    gender?: 'male' | 'female' | 'other';
    department?: string;
    isAdviser?: boolean;
    advisoryGrade?: string;
    advisoryStrand?: string;
    advisorySection?: string;
    passCode?: string;
    createdAt: Timestamp;
}

export interface ExemptionRecord {
    id?: string;
    studentId: string;
    date: Timestamp;
    reason: 'adviser_code';
    createdAt: Timestamp;
}

// ... (existing code)

// Exemption Functions
export const createExemption = async (studentId: string) => {
    const exemptionRef = collection(db, 'exemptions');
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    await addDoc(exemptionRef, {
        studentId,
        date: Timestamp.fromDate(today),
        reason: 'adviser_code',
        createdAt: Timestamp.now()
    });
};

export const checkExemption = async (studentId: string): Promise<boolean> => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const exemptionRef = collection(db, 'exemptions');
    const q = query(
        exemptionRef,
        where('studentId', '==', studentId),
        where('date', '>=', Timestamp.fromDate(today)),
        where('date', '<', Timestamp.fromDate(tomorrow))
    );

    const querySnapshot = await getDocs(q);
    return !querySnapshot.empty;
};

export const verifyAdviserCode = async (studentId: string, code: string): Promise<{ success: boolean; message: string }> => {
    // 1. Get student profile to find section
    const student = await getStudentProfile(studentId);
    if (!student) return { success: false, message: 'Student profile not found' };

    // 2. Find adviser for this section
    const teachersRef = collection(db, 'teachers');
    const q = query(
        teachersRef,
        where('isAdviser', '==', true),
        where('advisoryGrade', '==', student.grade),
        where('advisorySection', '==', student.section)
    );

    const querySnapshot = await getDocs(q);
    if (querySnapshot.empty) return { success: false, message: 'No adviser found for your section' };

    const adviser = querySnapshot.docs[0].data() as TeacherProfile;

    // 3. Verify code
    if (adviser.passCode === code) {
        await createExemption(studentId);
        return { success: true, message: 'Exemption granted for today' };
    } else {
        return { success: false, message: 'Invalid code' };
    }
};

export const getAllTeachers = async (): Promise<TeacherProfile[]> => {
    const teachersRef = collection(db, 'teachers');
    const querySnapshot = await getDocs(teachersRef);
    return querySnapshot.docs.map(doc => doc.data() as TeacherProfile);
};

export const getTeachersByDepartment = async (department: string): Promise<TeacherProfile[]> => {
    const teachersRef = collection(db, 'teachers');
    const q = query(teachersRef, where('department', '==', department));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => doc.data() as TeacherProfile);
};

export const getDepartments = async (): Promise<string[]> => {
    const teachers = await getAllTeachers();
    const departments = new Set<string>();
    teachers.forEach(teacher => {
        if (teacher.department) {
            departments.add(teacher.department);
        }
    });
    return Array.from(departments).sort();
};



export interface AttendanceRecord {
    id?: string;
    studentId: string;
    studentName: string;
    grade: string;
    strand: string;
    section: string;
    lrn: string;
    timeIn: Timestamp;
    timeOut?: Timestamp;
    status: 'in' | 'out';
    markedBy: string;
    markedOutBy?: string;
}

// Admin Code System
export interface AdminCode {
    id?: string;
    code: string;
    createdAt: Timestamp;
    createdBy: string;
    usedBy?: string;
    usedAt?: Timestamp;
    purpose: 'account_deletion' | 'profile_edit';
}


// User Role Functions
export const createUserRole = async (userId: string, role: 'student' | 'teacher' | 'admin', email: string) => {
    const userRef = doc(db, 'users', userId);
    await setDoc(userRef, {
        role,
        email,
        createdAt: Timestamp.now()
    });
};


export const getUserRole = async (userId: string): Promise<UserRole | null> => {
    const userRef = doc(db, 'users', userId);
    const userSnap = await getDoc(userRef);

    if (userSnap.exists()) {
        return userSnap.data() as UserRole;
    }
    return null;
};

// Student Profile Functions
export const createStudentProfile = async (userId: string, profileData: Omit<StudentProfile, 'userId' | 'createdAt'>) => {
    const studentRef = doc(db, 'students', userId);
    await setDoc(studentRef, {
        ...profileData,
        userId,
        createdAt: Timestamp.now()
    });
};

export const getStudentProfile = async (userId: string): Promise<StudentProfile | null> => {
    const studentRef = doc(db, 'students', userId);
    const studentSnap = await getDoc(studentRef);

    if (studentSnap.exists()) {
        return studentSnap.data() as StudentProfile;
    }
    return null;
};

export const updateStudentProfile = async (userId: string, profileData: Partial<StudentProfile>) => {
    const studentRef = doc(db, 'students', userId);
    await setDoc(studentRef, profileData, { merge: true });
};

// Teacher Profile Functions
export const createTeacherProfile = async (userId: string, profileData: Omit<TeacherProfile, 'userId' | 'createdAt'>) => {
    const teacherRef = doc(db, 'teachers', userId);
    await setDoc(teacherRef, {
        ...profileData,
        userId,
        createdAt: Timestamp.now()
    });
};

export const getTeacherProfile = async (userId: string): Promise<TeacherProfile | null> => {
    const teacherRef = doc(db, 'teachers', userId);
    const teacherSnap = await getDoc(teacherRef);

    if (teacherSnap.exists()) {
        return teacherSnap.data() as TeacherProfile;
    }
    return null;
};

export const updateTeacherProfile = async (userId: string, profileData: Partial<TeacherProfile>) => {
    const teacherRef = doc(db, 'teachers', userId);
    await setDoc(teacherRef, profileData, { merge: true });
};

// Delete Account Functions
export const deleteStudentAccount = async (userId: string) => {
    // Delete all attendance records for this student
    const attendanceRef = collection(db, 'attendance');
    const q = query(attendanceRef, where('studentId', '==', userId));
    const attendanceSnapshot = await getDocs(q);

    // Delete all attendance records
    const deletePromises = attendanceSnapshot.docs.map(doc => deleteDoc(doc.ref));
    await Promise.all(deletePromises);

    // Delete student profile
    const studentRef = doc(db, 'students', userId);
    await deleteDoc(studentRef);

    // Delete user role
    const userRef = doc(db, 'users', userId);
    await deleteDoc(userRef);
};

export const deleteTeacherAccount = async (userId: string) => {
    // Note: We don't delete attendance records marked by this teacher
    // as they are historical records that should be preserved

    // Delete teacher profile
    const teacherRef = doc(db, 'teachers', userId);
    await deleteDoc(teacherRef);

    // Delete user role
    const userRef = doc(db, 'users', userId);
    await deleteDoc(userRef);
};

// Attendance Functions
export const createAttendanceRecord = async (recordData: Omit<AttendanceRecord, 'id' | 'timeIn' | 'status'>) => {
    const attendanceRef = collection(db, 'attendance');
    const docRef = await addDoc(attendanceRef, {
        ...recordData,
        timeIn: Timestamp.now(),
        status: 'in' as const
    });
    return docRef.id;
};

// Get today's attendance record for a specific student
export const getTodayAttendanceForStudent = async (studentId: string): Promise<AttendanceRecord | null> => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const attendanceRef = collection(db, 'attendance');
    const q = query(
        attendanceRef,
        where('studentId', '==', studentId),
        where('timeIn', '>=', Timestamp.fromDate(today)),
        where('timeIn', '<', Timestamp.fromDate(tomorrow))
    );

    const querySnapshot = await getDocs(q);
    if (querySnapshot.empty) {
        return null;
    }

    const doc = querySnapshot.docs[0];
    return {
        id: doc.id,
        ...doc.data()
    } as AttendanceRecord;
};

// Create timeout record (update existing record)
export const createTimeoutRecord = async (attendanceId: string, markedOutBy: string) => {
    const attendanceRef = doc(db, 'attendance', attendanceId);
    await setDoc(attendanceRef, {
        timeOut: Timestamp.now(),
        status: 'out' as const,
        markedOutBy
    }, { merge: true });
};

export const getStudentAttendance = async (studentId: string): Promise<AttendanceRecord[]> => {
    const attendanceRef = collection(db, 'attendance');
    const q = query(
        attendanceRef,
        where('studentId', '==', studentId),
        orderBy('timeIn', 'desc')
    );

    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
    } as AttendanceRecord));
};

export const getAllAttendance = async (): Promise<AttendanceRecord[]> => {
    const attendanceRef = collection(db, 'attendance');
    const q = query(attendanceRef, orderBy('timeIn', 'desc'));

    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
    } as AttendanceRecord));
};

// Real-time Listeners
export const subscribeToStudentAttendance = (
    studentId: string,
    callback: (records: AttendanceRecord[]) => void
) => {
    const attendanceRef = collection(db, 'attendance');
    const q = query(
        attendanceRef,
        where('studentId', '==', studentId),
        orderBy('timeIn', 'desc')
    );

    return onSnapshot(q,
        (snapshot) => {
            const records = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            } as AttendanceRecord));
            callback(records);
        },
        (error) => {
            // Suppress permission-denied errors (happens during sign out)
            if (error.code !== 'permission-denied') {
                console.error('Error in attendance listener:', error);
            }
        }
    );
};

// Auto-timeout function for students who haven't timed out by midnight
export const autoTimeoutPendingRecords = async () => {
    const attendanceRef = collection(db, 'attendance');
    const q = query(
        attendanceRef,
        where('status', '==', 'in')
    );

    const querySnapshot = await getDocs(q);
    const now = new Date();
    const batch: Promise<void>[] = [];

    querySnapshot.docs.forEach((docSnapshot) => {
        const record = docSnapshot.data() as AttendanceRecord;
        const timeIn = record.timeIn?.toDate();

        if (timeIn) {
            // Check if timeIn was on a previous day (before today's midnight)
            const timeInDate = new Date(timeIn);
            timeInDate.setHours(0, 0, 0, 0);

            const todayDate = new Date(now);
            todayDate.setHours(0, 0, 0, 0);

            // If the time-in was before today, auto-timeout
            if (timeInDate < todayDate) {
                const recordRef = doc(db, 'attendance', docSnapshot.id);

                // Set timeout to midnight of the day they timed in
                const midnightTimeout = new Date(timeIn);
                midnightTimeout.setHours(23, 59, 59, 999);

                batch.push(
                    updateDoc(recordRef, {
                        status: 'out',
                        timeOut: Timestamp.fromDate(midnightTimeout),
                        markedOutBy: 'system_auto_timeout'
                    })
                );
            }
        }
    });

    await Promise.all(batch);
    return batch.length; // Return number of records auto-timed-out
};

export const subscribeToAllAttendance = (
    callback: (records: AttendanceRecord[]) => void
) => {
    const attendanceRef = collection(db, 'attendance');
    const q = query(attendanceRef, orderBy('timeIn', 'desc'));

    return onSnapshot(q,
        (snapshot) => {
            const records = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            } as AttendanceRecord));
            callback(records);
        },
        (error) => {
            // Suppress permission-denied errors (happens during sign out)
            if (error.code !== 'permission-denied') {
                console.error('Error in attendance listener:', error);
            }
        }
    );
};

// Get all students
export const getAllStudents = async (): Promise<StudentProfile[]> => {
    const studentsRef = collection(db, 'students');
    const querySnapshot = await getDocs(studentsRef);
    return querySnapshot.docs.map(doc => doc.data() as StudentProfile);
};

// Get students by grade and section
export const getStudentsBySection = async (grade: string, section: string): Promise<StudentProfile[]> => {
    const studentsRef = collection(db, 'students');
    const q = query(
        studentsRef,
        where('grade', '==', grade),
        where('section', '==', section)
    );

    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => doc.data() as StudentProfile);
};

// Get students by grade and strand
export const getStudentsByGradeAndStrand = async (grade: string, strand: string): Promise<StudentProfile[]> => {
    const studentsRef = collection(db, 'students');
    const q = query(
        studentsRef,
        where('grade', '==', grade),
        where('strand', '==', strand)
    );

    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => doc.data() as StudentProfile);
};

// Get attendance records for a specific date
export const getAttendanceByDate = async (date: Date): Promise<AttendanceRecord[]> => {
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    const attendanceRef = collection(db, 'attendance');
    const q = query(
        attendanceRef,
        where('timeIn', '>=', Timestamp.fromDate(startOfDay)),
        where('timeIn', '<=', Timestamp.fromDate(endOfDay)),
        orderBy('timeIn', 'asc')
    );

    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
    } as AttendanceRecord));
};

// Get attendance records for a specific date and filters
export const getAttendanceByDateAndFilters = async (
    date: Date,
    grade?: string,
    strand?: string,
    section?: string
): Promise<AttendanceRecord[]> => {
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    const attendanceRef = collection(db, 'attendance');
    const constraints: QueryConstraint[] = [
        where('timeIn', '>=', Timestamp.fromDate(startOfDay)),
        where('timeIn', '<=', Timestamp.fromDate(endOfDay))
    ];

    if (grade) constraints.push(where('grade', '==', grade));
    if (strand) constraints.push(where('strand', '==', strand));
    if (section) constraints.push(where('section', '==', section));

    constraints.push(orderBy('timeIn', 'asc'));

    const q = query(attendanceRef, ...constraints);

    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
    } as AttendanceRecord));
};

// Admin Code Functions

// Generate a random 6-character admin code
function generateRandomCode(): string {
    const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = '';
    for (let i = 0; i < 6; i++) {
        code += characters.charAt(Math.floor(Math.random() * characters.length));
    }
    return code;
}

// Create a new admin code
export const createAdminCode = async (adminId: string, purpose: AdminCode['purpose']): Promise<string> => {
    const code = generateRandomCode();
    const adminCodesRef = collection(db, 'adminCodes');

    await addDoc(adminCodesRef, {
        code,
        createdAt: Timestamp.now(),
        createdBy: adminId,
        purpose
    });

    return code;
};

// Verify and use an admin code
export const verifyAndUseAdminCode = async (code: string, userId: string, purpose: AdminCode['purpose']): Promise<boolean> => {
    const adminCodesRef = collection(db, 'adminCodes');
    const q = query(
        adminCodesRef,
        where('code', '==', code),
        where('purpose', '==', purpose)
    );

    const querySnapshot = await getDocs(q);

    if (querySnapshot.empty) {
        return false; // Code not found
    }

    const codeDoc = querySnapshot.docs[0];
    const codeData = codeDoc.data() as AdminCode;

    // Check if code has already been used
    if (codeData.usedBy) {
        return false; // Code already used
    }

    // Mark code as used
    await setDoc(doc(db, 'adminCodes', codeDoc.id), {
        ...codeData,
        usedBy: userId,
        usedAt: Timestamp.now()
    }, { merge: true });

    return true;
};

// Get all admin codes (for admin dashboard)
export const getAllAdminCodes = async (): Promise<AdminCode[]> => {
    const adminCodesRef = collection(db, 'adminCodes');
    const q = query(adminCodesRef, orderBy('createdAt', 'desc'));

    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
    } as AdminCode));
};

// Delete an admin code
export const deleteAdminCode = async (codeId: string) => {
    const codeRef = doc(db, 'adminCodes', codeId);
    await deleteDoc(codeRef);
};

// Teacher Management Functions

