'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Camera, X } from 'lucide-react';

interface QRScannerProps {
    onScan: (data: string) => void;
    onClose: () => void;
    persistent?: boolean;
    frameColor?: 'default' | 'success';
    embedded?: boolean;
}

export const QRScanner: React.FC<QRScannerProps> = ({ onScan, onClose, persistent = false, frameColor = 'default', embedded = false }) => {
    const scannerRef = useRef<Html5Qrcode | null>(null);
    const isStartingRef = useRef(false);
    const isMountedRef = useRef(true);
    const [error, setError] = useState<string>('');

    useEffect(() => {
        isMountedRef.current = true;
        startScanner();

        return () => {
            isMountedRef.current = false;
            stopScanner();
        };
    }, []);

    const startScanner = async () => {
        // Prevent multiple simultaneous start attempts
        if (isStartingRef.current || scannerRef.current) {
            return;
        }

        isStartingRef.current = true;

        try {
            const scanner = new Html5Qrcode("qr-reader");
            scannerRef.current = scanner;

            await scanner.start(
                { facingMode: "environment" },
                {
                    fps: 10,
                    qrbox: { width: 250, height: 250 } // QR code scanning frame
                },
                (decodedText) => {
                    if (isMountedRef.current) {
                        onScan(decodedText);
                        // Only stop scanner if not in persistent mode
                        if (!persistent) {
                            stopScanner();
                        }
                    }
                },
                (errorMessage) => {
                    // Ignore continuous scanning errors
                }
            );

        } catch (err) {
            if (isMountedRef.current) {
                setError('Failed to start camera. Please check permissions.');
                console.error(err);
            }
        } finally {
            isStartingRef.current = false;
        }
    };

    const stopScanner = async () => {
        const scanner = scannerRef.current;
        if (!scanner) {
            return;
        }

        try {
            // Check if scanner is actually running before stopping
            const state = scanner.getState();
            if (state === 2 || state === 3) { // 2 = SCANNING, 3 = PAUSED
                await scanner.stop();
            }
            scanner.clear();
        } catch (err) {
            console.error('Error stopping scanner:', err);
        } finally {
            scannerRef.current = null;
        }
    };

    const handleClose = async () => {
        await stopScanner();
        if (isMountedRef.current) {
            onClose();
        }
    };

    return (
        <div className={embedded ? "scanner-embedded" : "scanner-overlay"}>
            <div className="scanner-container">
                {!embedded && (
                    <div className="scanner-header">
                        <h3 className="scanner-title">
                            <Camera size={20} className="inline mr-2" />
                            Scan Student QR Code
                        </h3>
                        <button onClick={handleClose} className="scanner-close">
                            <X size={24} />
                        </button>
                    </div>
                )}

                <div className="scanner-content">
                    {error ? (
                        <div className="scanner-error">
                            <p>{error}</p>
                            <button onClick={handleClose} className="btn btn-secondary">
                                Close
                            </button>
                        </div>
                    ) : (
                        <>
                            <div
                                id="qr-reader"
                                className={`qr-reader ${frameColor === 'success' ? 'scan-success' : ''}`}
                            ></div>
                            <p className="scanner-hint">
                                Position the QR code within the frame
                            </p>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}
