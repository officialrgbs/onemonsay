'use client';

import Link from 'next/link';
import React from 'react';
import { useAuth } from '@/contexts/AuthContext';

export const Navbar = () => {
    const { user } = useAuth();

    return (
        <nav className="navbar">
            <div className="container navbar-content">
                <Link href="/" className="nav-brand title-gradient">
                    OneMonsay
                </Link>

                <div className="nav-links">
                    {!user && (
                        <Link href="/login" className="nav-link">
                            Login
                        </Link>
                    )}
                </div>
            </div>
        </nav>
    );
};
