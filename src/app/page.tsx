'use client';

import Link from 'next/link';
import { useState, useEffect } from 'react';
import { Button } from '@/components/Button';
import { Navbar } from '@/components/Navbar';
import { useAuth } from '@/contexts/AuthContext';
import { GraduationCap, BookOpen, QrCode, TrendingUp, Users, Calendar, Sparkles, ArrowRight, LogOut } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { getTeacherProfile, TeacherProfile, getStudentProfile, StudentProfile } from '@/lib/firestore';

export default function Home() {
  const router = useRouter();
  const { user, userRole, loading, signOut } = useAuth();
  const [teacherProfile, setTeacherProfile] = useState<TeacherProfile | null>(null);
  const [studentProfile, setStudentProfile] = useState<StudentProfile | null>(null);

  useEffect(() => {
    if (user && userRole?.role === 'teacher') {
      getTeacherProfile(user.uid)
        .then(profile => {
          if (!profile) {
            router.push('/teacher-setup');
          } else {
            setTeacherProfile(profile);
          }
        })
        .catch(error => {
          console.log('Error loading teacher profile:', error);
        });
    } else if (user && userRole?.role === 'student') {
      getStudentProfile(user.uid)
        .then(profile => {
          setStudentProfile(profile);
        })
        .catch(error => {
          console.log('Error loading student profile:', error);
        });
    } else {
      setTeacherProfile(null);
      setStudentProfile(null);
    }
  }, [user, userRole]);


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
                Welcome Back, <span className="student-gradient">{studentProfile?.name || user.displayName || user.email?.split('@')[0] || 'Student'}</span>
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
    // Determine the appropriate title based on gender
    const getTitle = () => {
      if (!teacherProfile?.name) {
        return `Professor ${user.displayName || user.email?.split('@')[0] || 'Teacher'}`;
      }

      if (teacherProfile.gender === 'male') {
        return `Sir ${teacherProfile.name}`;
      } else if (teacherProfile.gender === 'female') {
        return `Ma'am ${teacherProfile.name}`;
      } else {
        return `Professor ${teacherProfile.name}`;
      }
    };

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
                Welcome, <span className="teacher-gradient">
                  {getTitle()}
                </span>
              </h1>
              <p className="home-subtitle">
                Manage your classroom efficiently. View student rosters, track attendance records, and monitor class participation all in one place.
              </p>
            </div>

            <div className="home-features">
              <div className="feature-card teacher-feature">
                <div className="feature-icon teacher-icon">
                  <Users size={24} />
                </div>
                <h3 className="feature-title">Class Roster</h3>
                <p className="feature-desc">View students by grade, strand, and section</p>
              </div>

              <div className="feature-card teacher-feature">
                <div className="feature-icon teacher-icon">
                  <Calendar size={24} />
                </div>
                <h3 className="feature-title">Attendance Records</h3>
                <p className="feature-desc">View all attendance records and history</p>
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

  // Admin Home Page
  if (user && userRole?.role === 'admin') {
    return (
      <main className="page-layout">
        <Navbar />

        <section className="home-section">
          <div className="home-glow teacher-glow" />

          <div className="home-container animate-fade-in">
            <div className="home-header">
              <div className="home-icon-wrapper teacher-icon">
                <Users size={48} />
              </div>
              <h1 className="home-title">
                Welcome, <span className="teacher-gradient">Admin</span>
              </h1>
              <p className="home-subtitle">
                Manage attendance efficiently. Scan student QR codes and track attendance records in real-time.
              </p>
            </div>

            <div className="home-features">
              <div className="feature-card teacher-feature">
                <div className="feature-icon teacher-icon">
                  <QrCode size={24} />
                </div>
                <h3 className="feature-title">QR Scanner</h3>
                <p className="feature-desc">Scan encrypted student QR codes instantly</p>
              </div>

              <div className="feature-card teacher-feature">
                <div className="feature-icon teacher-icon">
                  <Calendar size={24} />
                </div>
                <h3 className="feature-title">Attendance Tracking</h3>
                <p className="feature-desc">Real-time attendance monitoring and records</p>
              </div>

              <div className="feature-card teacher-feature">
                <div className="feature-icon teacher-icon">
                  <Sparkles size={24} />
                </div>
                <h3 className="feature-title">Instant Feedback</h3>
                <p className="feature-desc">Visual confirmation for each scan</p>
              </div>
            </div>

            <div className="home-actions">
              <Link href="/admin">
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

  // Unauthenticated Landing Page with Scroll Snap
  return (
    <main className="snap-container">
      <Navbar />

      {/* Section 1: Hero */}
      <section className="snap-section hero-snap">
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

        {/* Scroll Indicator */}
        <div className="scroll-indicator animate-bounce">
          <span className="text-sm text-gray-500 mb-2">Scroll to explore</span>
          <ArrowRight className="rotate-90 text-gray-400" size={24} />
        </div>
      </section>

      {/* Section 2: Featured Partner */}
      <section className="snap-section partner-snap">
        <div className="partner-container animate-slide-up" style={{ animationDelay: '0.2s' }}>
          <h2 className="text-3xl font-bold text-gray-800 partner-title">Featured Partners</h2>

          <div className="partners-grid">
            {/* Research Club Gradient Bento Card */}
            <div className="research-club-card group w-full">
              {/* Animated Gradient Background */}
              <div className="research-club-gradient" />

              {/* Glassmorphism Overlay */}
              <div className="research-club-glass" />

              {/* Animated Border Glow */}
              <div className="research-club-border" />

              {/* Card Content */}
              <div className="research-club-content">
                {/* Floating Animated Badge */}
                <div className="research-club-badge">
                  <span className="research-club-badge-sparkle">✨</span>
                  <span className="text-xs font-bold tracking-widest uppercase">Featured Partner</span>
                </div>

                {/* Gradient Title */}
                <h4 className="research-club-title">
                  RMCHS Research Club
                </h4>

                {/* Description */}
                <p className="research-club-description">
                  Join a vibrant community of young scholars exploring innovative projects, groundbreaking research, and academic excellence.
                </p>

                {/* Gradient Button CTA */}
                <a
                  href="https://rmchsresearchclub.my.canva.site/#page-0"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="research-club-cta"
                >
                  <span className="relative z-10 flex items-center gap-2">
                    Explore Research Club
                    <ArrowRight size={20} className="transition-transform group-hover:translate-x-1" />
                  </span>
                  <div className="research-club-cta-gradient" />
                </a>
              </div>
            </div>

            {/* RMCHS SSLG Gradient Bento Card */}
            <div className="research-club-card group w-full">
              {/* Animated Gradient Background */}
              <div className="sslg-gradient" />

              {/* Glassmorphism Overlay */}
              <div className="research-club-glass" />

              {/* Animated Border Glow */}
              <div className="research-club-border" />

              {/* Card Content */}
              <div className="research-club-content">
                {/* Floating Animated Badge */}
                <div className="research-club-badge">
                  <span className="research-club-badge-sparkle">🏛️</span>
                  <span className="text-xs font-bold tracking-widest uppercase">Official Student Government</span>
                </div>

                {/* Gradient Title */}
                <h4 className="research-club-title">
                  RMCHS SSLG
                </h4>

                {/* Description */}
                <p className="research-club-description">
                  The official Supreme Secondary Learner Government page. Stay updated with school activities, announcements, and student leadership initiatives.
                </p>

                {/* Gradient Button CTA */}
                <a
                  href="https://www.facebook.com/RMCHS.SSLG"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="research-club-cta"
                >
                  <span className="relative z-10 flex items-center gap-2">
                    Visit Facebook Page
                    <ArrowRight size={20} className="transition-transform group-hover:translate-x-1" />
                  </span>
                  <div className="research-club-cta-gradient" />
                </a>
              </div>
            </div>
          </div>
        </div>

        <footer className="footer absolute bottom-0 w-full">
          © 2025 OneMonsay. All rights reserved.
        </footer>
      </section>
    </main>
  );
}

