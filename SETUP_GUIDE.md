# OneMonsay - Firebase Setup & Deployment Guide

## 🚀 Quick Start

### Prerequisites
- Node.js installed
- Firebase account (free tier is fine)
- Modern web browser

---

## Step 1: Firebase Project Setup

### 1.1 Create Firebase Project
1. Go to https://console.firebase.google.com/
2. Click **"Add project"**
3. Project name: `onemonsay-attendance`
4. Disable Google Analytics (optional)
5. Click **"Create project"**

### 1.2 Enable Authentication
1. Click **"Authentication"** → **"Get started"**
2. Click **"Sign-in method"** tab
3. Enable **"Email/Password"**
4. Click **"Save"**

### 1.3 Create Firestore Database
1. Click **"Firestore Database"** → **"Create database"**
2. Select **"Start in production mode"**
3. Choose location: **asia-southeast1** (Singapore)
4. Click **"Enable"**

### 1.4 Set Security Rules
1. In Firestore, click **"Rules"** tab
2. Copy content from `firestore.rules` file in your project
3. Paste into the rules editor
4. Click **"Publish"**

### 1.5 Get Firebase Config
1. Click ⚙️ → **"Project settings"**
2. Scroll to **"Your apps"**
3. Click web icon `</>`
4. App nickname: **"OneMonsay Web"**
5. Click **"Register app"**
6. Copy the config values

---

## Step 2: Configure Your App

### 2.1 Create Environment File
1. In your project root, create `.env.local`
2. Copy from `env.template` and fill in your Firebase values:

```env
NEXT_PUBLIC_FIREBASE_API_KEY=AIza...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=onemonsay-attendance.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=onemonsay-attendance
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=onemonsay-attendance.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=123456789
NEXT_PUBLIC_FIREBASE_APP_ID=1:123456789:web:abc123
```

### 2.2 Install Dependencies (if not done)
```bash
npm install
```

### 2.3 Start Development Server
```bash
npm run dev
```

---

## Step 3: Test the Application

### 3.1 Register as Student
1. Go to http://localhost:3000
2. Click **"I'm a Student"** or navigate to `/register`
3. Enter email and password
4. Select **"Student"** role
5. Click **"Create Account"**
6. Fill in student details (Name, Grade, Section, LRN)
7. Your QR code will be generated

### 3.2 Register as Teacher
1. Open new incognito/private window
2. Go to http://localhost:3000/register
3. Enter different email and password
4. Select **"Teacher"** role
5. Click **"Create Account"**

### 3.3 Test QR Scanning
1. As teacher, click **"Scan Student QR"**
2. Allow camera access
3. Point camera at student's QR code (from another device/screen)
4. Verify attendance is recorded
5. Check both dashboards for real-time updates

---

## 📱 Mobile Testing

### Test on Mobile Devices
1. Find your local IP: `ipconfig` (Windows) or `ifconfig` (Mac/Linux)
2. On mobile, go to `http://YOUR_IP:3000`
3. Test all features:
   - Registration
   - Login
   - QR code display (student)
   - QR scanner (teacher)
   - Touch interactions

### Responsive Breakpoints
- **Mobile**: < 640px
- **Tablet**: 640px - 1024px
- **Desktop**: > 1024px

---

## 🔒 Security Features

### Firestore Rules Implemented
- ✅ Students can only read/write their own profiles
- ✅ Teachers can create attendance records
- ✅ Students can only see their own attendance
- ✅ Teachers can see all attendance records
- ✅ No unauthorized access to data

---

## 🎨 Mobile Optimizations

### Implemented Features
- ✅ Touch-friendly buttons (44px minimum)
- ✅ Responsive grids and layouts
- ✅ Optimized QR code sizing
- ✅ Mobile-friendly forms (prevents zoom on iOS)
- ✅ Full-screen scanner on mobile
- ✅ Reduced motion support
- ✅ High DPI display support

---

## 🐛 Troubleshooting

### "Firebase: Error (auth/configuration-not-found)"
**Solution**: Check `.env.local` exists and has correct values. Restart dev server.

### "Missing or insufficient permissions"
**Solution**: Verify Firestore rules are published correctly.

### Camera not working
**Solution**: 
- Use HTTPS or localhost
- Grant camera permissions
- Check browser compatibility

### QR code not scanning
**Solution**:
- Ensure good lighting
- Hold camera steady
- Try different distance from screen

---

## 📦 Deployment

### Deploy to Vercel (Recommended)
1. Push code to GitHub
2. Go to https://vercel.com
3. Import your repository
4. Add environment variables in Vercel dashboard
5. Deploy!

### Deploy to Firebase Hosting
```bash
npm install -g firebase-tools
firebase login
firebase init hosting
npm run build
firebase deploy
```

---

## 🔄 Data Structure

### Collections in Firestore

**users/** - User roles
```javascript
{
  role: "student" | "teacher",
  email: "user@example.com",
  createdAt: Timestamp
}
```

**students/** - Student profiles
```javascript
{
  userId: "uid123",
  name: "Juan Dela Cruz",
  grade: "10",
  section: "A",
  lrn: "123456789012",
  createdAt: Timestamp
}
```

**attendance/** - Attendance records
```javascript
{
  studentId: "uid123",
  studentName: "Juan Dela Cruz",
  grade: "10",
  section: "A",
  lrn: "123456789012",
  timestamp: Timestamp,
  markedBy: "teacher_uid"
}
```

---

## ✅ Features Checklist

- [x] Firebase Authentication (Email/Password)
- [x] Firestore Database
- [x] Real-time data synchronization
- [x] Student QR code generation
- [x] Teacher QR scanner
- [x] Attendance tracking
- [x] Mobile-responsive design
- [x] Touch-friendly interactions
- [x] Security rules
- [x] Sign out functionality

---

## 📞 Support

For issues or questions:
1. Check Firebase Console for errors
2. Check browser console for errors
3. Verify environment variables
4. Ensure Firebase rules are correct

---

**Built with ❤️ using Next.js, Firebase, and Vanilla CSS**
