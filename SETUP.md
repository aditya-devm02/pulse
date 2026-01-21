# Quick Setup Guide

## Prerequisites Installation

### 1. Install Node.js
- Download and install Node.js v18 or higher from [nodejs.org](https://nodejs.org/)
- Verify installation: `node --version`

### 2. Install MongoDB

**Option A: Local MongoDB**
- macOS: `brew install mongodb-community`
- Ubuntu: `sudo apt-get install mongodb`
- Windows: Download from [mongodb.com](https://www.mongodb.com/try/download/community)
- Start MongoDB: `mongod`

**Option B: MongoDB Atlas (Cloud)**
- Sign up at [mongodb.com/cloud/atlas](https://www.mongodb.com/cloud/atlas)
- Create a free cluster
- Get connection string

### 3. Install FFmpeg

**macOS:**
```bash
brew install ffmpeg
```

**Ubuntu/Debian:**
```bash
sudo apt-get update
sudo apt-get install ffmpeg
```

**Windows:**
- Download from [ffmpeg.org](https://ffmpeg.org/download.html)
- Add to system PATH

Verify installation: `ffmpeg -version`

## Project Setup

### Step 1: Clone/Navigate to Project
```bash
cd pulse
```

### Step 2: Backend Setup
```bash
cd backend
npm install
cp env.example .env
```

Edit `.env` and configure:
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/pulse  # Or your Atlas connection string
JWT_SECRET=your_super_secret_jwt_key_change_in_production
JWT_EXPIRE=7d
NODE_ENV=development
UPLOAD_DIR=./uploads/videos
FRONTEND_URL=http://localhost:5173
```

### Step 3: Frontend Setup
```bash
cd ../frontend
npm install
```

### Step 4: Start MongoDB (if using local)
```bash
mongod
# Or use brew services start mongodb-community on macOS
```

### Step 5: Start Backend
```bash
cd backend
npm run dev
```

Server should start on `http://localhost:5000`

### Step 6: Start Frontend (in new terminal)
```bash
cd frontend
npm run dev
```

Frontend should start on `http://localhost:5173`

## First-Time Usage

1. Open browser to `http://localhost:5173`
2. Register a new account:
   - Username: `admin`
   - Email: `admin@example.com`
   - Password: `password123`
   - Role: `admin`
   - Organization: `default`

3. Login with your credentials
4. Upload a video file (MP4, AVI, MOV, etc.)
5. Watch real-time processing progress
6. View video in library and stream it

## Troubleshooting

### MongoDB Connection Error
- Ensure MongoDB is running: `mongod` or check MongoDB Atlas connection string
- Check `.env` MONGODB_URI is correct

### FFmpeg Not Found
- Verify FFmpeg is installed: `ffmpeg -version`
- Ensure FFmpeg is in system PATH

### Port Already in Use
- Change PORT in backend `.env`
- Update FRONTEND_URL accordingly
- Or kill process using the port

### Video Upload Fails
- Check file size (max 500MB)
- Verify file is a valid video format
- Check `backend/uploads/videos` directory permissions

### Socket.io Connection Issues
- Ensure both frontend and backend are running
- Check FRONTEND_URL in backend `.env` matches frontend URL
- Clear browser cache and reload

## Development Tips

- Backend auto-reloads with `npm run dev` (uses nodemon)
- Frontend auto-reloads with `npm run dev` (Vite HMR)
- Check browser console for errors
- Check backend terminal for server logs
- MongoDB Compass recommended for database inspection

## Production Deployment

For production deployment:
1. Set `NODE_ENV=production`
2. Use strong `JWT_SECRET`
3. Use MongoDB Atlas or managed MongoDB
4. Use cloud storage (AWS S3) instead of local files
5. Set up HTTPS
6. Configure CORS properly
7. Build frontend: `cd frontend && npm run build`
8. Serve frontend build with a web server or CDN