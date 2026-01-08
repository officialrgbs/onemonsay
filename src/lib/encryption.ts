import CryptoJS from 'crypto-js';

// Encryption key - in production, this should be in environment variables
const ENCRYPTION_KEY = process.env.NEXT_PUBLIC_ENCRYPTION_KEY || 'OneMonsay2024SecureKey!@#';

export interface StudentQRData {
    studentId: string;
    name: string;
    grade: string;
    strand: string;
    section: string;
    lrn: string;
}

/**
 * Encrypts student data for QR code
 */
export function encryptQRData(data: StudentQRData): string {
    try {
        const jsonString = JSON.stringify(data);
        const encrypted = CryptoJS.AES.encrypt(jsonString, ENCRYPTION_KEY).toString();
        return encrypted;
    } catch (error) {
        console.error('Encryption error:', error);
        throw new Error('Failed to encrypt QR data');
    }
}

/**
 * Decrypts student data from QR code
 */
export function decryptQRData(encryptedData: string): StudentQRData {
    try {
        if (!encryptedData) {
            throw new Error('No data provided');
        }

        const decrypted = CryptoJS.AES.decrypt(encryptedData, ENCRYPTION_KEY);
        let jsonString: string;

        try {
            jsonString = decrypted.toString(CryptoJS.enc.Utf8);
        } catch (e) {
            throw new Error('Decryption failed - likely wrong key');
        }

        if (!jsonString) {
            throw new Error('Decryption resulted in empty data - wrong key?');
        }

        let data: any;
        try {
            data = JSON.parse(jsonString);
        } catch (e) {
            throw new Error('Decryption produced invalid JSON');
        }

        // Validate data structure
        const requiredFields = ['studentId', 'name', 'grade', 'strand', 'section', 'lrn'];
        const missingFields = requiredFields.filter(field => !data[field]);

        if (missingFields.length > 0) {
            throw new Error(`Invalid QR data structure. Missing: ${missingFields.join(', ')}`);
        }

        return data as StudentQRData;
    } catch (error: any) {
        console.error('Decryption error:', error);
        // Pass through the specific error message
        throw new Error(error.message || 'Failed to decrypt QR data');
    }
}
