import {
    collection,
    doc,
    setDoc,
    getDoc,
    getDocs,
    query,
    where,
    orderBy,
    addDoc,
    onSnapshot,
    Timestamp,
    QueryConstraint
} from 'firebase/firestore';
import { db } from './firebase';

// Types
export interface UserRole {
    role: 'student' | 'teacher';
    email: string;
    createdAt: Timestamp;
}

export interface StudentProfile {
    userId: string;
    name: string;
    grade: string;
    section: string;
    lrn: string;
    createdAt: Timestamp;
}

export interface AttendanceRecord {
    id?: string;
    studentId: string;
    studentName: string;
    grade: string;
    section: string;
    lrn: string;
    timestamp: Timestamp;
    markedBy: string;
}

// User Role Functions
export const createUserRole = async (userId: string, role: 'student' | 'teacher', email: string) => {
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

// Attendance Functions
export const createAttendanceRecord = async (recordData: Omit<AttendanceRecord, 'id'>) => {
    const attendanceRef = collection(db, 'attendance');
    const docRef = await addDoc(attendanceRef, {
        ...recordData,
        timestamp: Timestamp.now()
    });
    return docRef.id;
};

export const getStudentAttendance = async (studentId: string): Promise<AttendanceRecord[]> => {
    const attendanceRef = collection(db, 'attendance');
    const q = query(
        attendanceRef,
        where('studentId', '==', studentId),
        orderBy('timestamp', 'desc')
    );

    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
    } as AttendanceRecord));
};

export const getAllAttendance = async (): Promise<AttendanceRecord[]> => {
    const attendanceRef = collection(db, 'attendance');
    const q = query(attendanceRef, orderBy('timestamp', 'desc'));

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
        orderBy('timestamp', 'desc')
    );

    return onSnapshot(q, (snapshot) => {
        const records = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        } as AttendanceRecord));
        callback(records);
    });
};

export const subscribeToAllAttendance = (
    callback: (records: AttendanceRecord[]) => void
) => {
    const attendanceRef = collection(db, 'attendance');
    const q = query(attendanceRef, orderBy('timestamp', 'desc'));

    return onSnapshot(q, (snapshot) => {
        const records = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        } as AttendanceRecord));
        callback(records);
    });
};
