'use client';

import Link from 'next/link';
import { Button } from '@/components/Button';
import { Navbar } from '@/components/Navbar';
import { useAuth } from '@/contexts/AuthContext';
import { GraduationCap, BookOpen, QrCode, TrendingUp, Users, Calendar, Sparkles, ArrowRight, LogOut } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function Home() {
  const router = useRouter();
  const { user, userRole, loading, signOut } = useAuth();

  const handleSignOut = async () => {
    await signOut();
    router.push('/');
  };

  // Show loading state while checking authentication
  if (loading) {
    return (
      <main className="page-layout">
        <Navbar />
        <div className="center-content">
          <p>Loading...</p>
        </div>
      </main>
    );
  }

  // Student Home Page
  if (user && userRole?.role === 'student') {
    return (
      <main className="page-layout">
        <Navbar />

        <section className="home-section">
          <div className="home-glow student-glow" />

          <div className="home-container animate-fade-in">
            <div className="home-header">
              <div className="home-icon-wrapper student-icon">
                <GraduationCap size={48} />
              </div>
              <h1 className="home-title">
                Welcome Back, <span className="student-gradient">{user.displayName || user.email?.split('@')[0] || 'Student'}</span>
              </h1>
              <p className="home-subtitle">
                Ready to mark your attendance? Access your personalized dashboard to view your QR code and track your attendance history.
              </p>
            </div>

            <div className="home-features">
              <div className="feature-card student-feature">
                <div className="feature-icon student-icon">
                  <QrCode size={24} />
                </div>
                <h3 className="feature-title">Your QR Code</h3>
                <p className="feature-desc">Instant access to your unique attendance QR code</p>
              </div>

              <div className="feature-card student-feature">
                <div className="feature-icon student-icon">
                  <Calendar size={24} />
                </div>
                <h3 className="feature-title">Attendance History</h3>
                <p className="feature-desc">Track your attendance records and patterns</p>
              </div>

              <div className="feature-card student-feature">
                <div className="feature-icon student-icon">
                  <TrendingUp size={24} />
                </div>
                <h3 className="feature-title">Progress Insights</h3>
                <p className="feature-desc">View your attendance statistics at a glance</p>
              </div>
            </div>

            <div className="home-actions">
              <Link href="/student">
                <Button className="home-cta-btn">
                  Go to Dashboard
                  <ArrowRight size={20} className="ml-2" />
                </Button>
              </Link>
              <Button variant="secondary" onClick={handleSignOut}>
                <LogOut size={20} className="mr-2" />
                Sign Out
              </Button>
            </div>
          </div>
        </section>

        <footer className="footer">
          © 2025 OneMonsay. All rights reserved.
        </footer>
      </main>
    );
  }

  // Teacher Home Page
  if (user && userRole?.role === 'teacher') {
    return (
      <main className="page-layout">
        <Navbar />

        <section className="home-section">
          <div className="home-glow teacher-glow" />

          <div className="home-container animate-fade-in">
            <div className="home-header">
              <div className="home-icon-wrapper teacher-icon">
                <BookOpen size={48} />
              </div>
              <h1 className="home-title">
                Welcome, <span className="teacher-gradient">Professor {user.displayName || user.email?.split('@')[0] || 'Teacher'}</span>
              </h1>
              <p className="home-subtitle">
                Manage your classroom efficiently. Scan student QR codes, track attendance, and monitor class participation all in one place.
              </p>
            </div>

            <div className="home-features">
              <div className="feature-card teacher-feature">
                <div className="feature-icon teacher-icon">
                  <QrCode size={24} />
                </div>
                <h3 className="feature-title">QR Scanner</h3>
                <p className="feature-desc">Quick and easy student attendance marking</p>
              </div>

              <div className="feature-card teacher-feature">
                <div className="feature-icon teacher-icon">
                  <Users size={24} />
                </div>
                <h3 className="feature-title">Class Overview</h3>
                <p className="feature-desc">Real-time attendance tracking and analytics</p>
              </div>

              <div className="feature-card teacher-feature">
                <div className="feature-icon teacher-icon">
                  <Sparkles size={24} />
                </div>
                <h3 className="feature-title">Smart Insights</h3>
                <p className="feature-desc">Attendance patterns and student engagement</p>
              </div>
            </div>

            <div className="home-actions">
              <Link href="/teacher">
                <Button className="home-cta-btn">
                  Go to Dashboard
                  <ArrowRight size={20} className="ml-2" />
                </Button>
              </Link>
              <Button variant="secondary" onClick={handleSignOut}>
                <LogOut size={20} className="mr-2" />
                Sign Out
              </Button>
            </div>
          </div>
        </section>

        <footer className="footer">
          © 2025 OneMonsay. All rights reserved.
        </footer>
      </main>
    );
  }

  // Unauthenticated Hero Page
  return (
    <main className="page-layout">
      <Navbar />

      <section className="hero-section">
        {/* Background Glow */}
        <div className="hero-glow" />

        <div className="hero-content animate-fade-in">
          <h1 className="hero-title">
            <span className="title-gradient">Smart Attendance</span>
            <br />
            <span style={{ color: 'var(--text-main)' }}>Made Simple.</span>
          </h1>

          <p className="hero-subtitle">
            Streamline your classroom experience with instant QR code attendance tracking.
            Fast, secure, and effortless for both teachers and students.
          </p>

          <div className="hero-buttons">
            <Link href="/register">
              <Button className="w-full">
                Get Started
              </Button>
            </Link>
            <Link href="/login">
              <Button variant="secondary" className="w-full">
                Sign In
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <footer className="footer">
        © 2025 OneMonsay. All rights reserved.
      </footer>
    </main>
  );
}
