# Pulse - Video Upload, Processing, and Streaming Application

A comprehensive full-stack application that enables users to upload videos, processes them for content sensitivity analysis, and provides seamless video streaming capabilities with real-time progress tracking.

## Features

### Core Functionality
- ✅ Full-Stack Architecture (Node.js + Express + MongoDB backend, React + Vite frontend)
- ✅ Video Upload with secure storage and metadata handling
- ✅ Content Sensitivity Analysis (safe/flagged classification)
- ✅ Real-Time Processing Updates via Socket.io
- ✅ Video Streaming with HTTP Range Request support
- ✅ Multi-Tenant Architecture with user isolation
- ✅ Role-Based Access Control (Viewer, Editor, Admin)
- ✅ Video Library with filtering capabilities
- ✅ Responsive Design for cross-platform compatibility

### User Roles
- **Viewer**: Read-only access to assigned videos
- **Editor**: Upload, edit, and manage video content
- **Admin**: Full system access including user management

## Technology Stack

### Backend
- **Runtime**: Node.js (Latest LTS)
- **Framework**: Express.js
- **Database**: MongoDB with Mongoose ODM
- **Real-Time**: Socket.io
- **Authentication**: JWT (JSON Web Tokens)
- **File Handling**: Multer
- **Video Processing**: FFmpeg (fluent-ffmpeg)

### Frontend
- **Build Tool**: Vite
- **Framework**: React 18
- **Routing**: React Router DOM
- **State Management**: Context API
- **HTTP Client**: Axios
- **Real-Time**: Socket.io Client

## Project Structure

```
pulse/
├── backend/
│   ├── models/          # Mongoose models (User, Video)
│   ├── routes/          # API routes (auth, videos, users)
│   ├── middleware/      # Authentication & authorization
│   ├── utils/           # Utilities (token generation, video processing)
│   ├── socket/          # Socket.io configuration
│   ├── uploads/         # Video storage directory
│   ├── server.js        # Main server file
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/  # Reusable components
│   │   ├── contexts/    # React contexts (Auth, Socket)
│   │   ├── pages/       # Page components
│   │   ├── App.jsx      # Main app component
│   │   └── main.jsx     # Entry point
│   └── package.json
└── README.md
```

## Installation & Setup

### Prerequisites
- Node.js (v18 or higher)
- MongoDB (local or MongoDB Atlas)
- FFmpeg (for video processing)

#### Install FFmpeg
- **macOS**: `brew install ffmpeg`
- **Ubuntu/Debian**: `sudo apt-get install ffmpeg`
- **Windows**: Download from [FFmpeg website](https://ffmpeg.org/download.html)

### Backend Setup

1. Navigate to backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Create `.env` file (copy from `.env.example`):
```bash
cp .env.example .env
```

4. Configure environment variables in `.env`:
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/pulse
JWT_SECRET=your_super_secret_jwt_key_change_in_production
JWT_EXPIRE=7d
NODE_ENV=development
UPLOAD_DIR=./uploads/videos
FRONTEND_URL=http://localhost:5173
```

5. Start MongoDB (if running locally):
```bash
mongod
```

6. Start the backend server:
```bash
# Development mode with auto-reload
npm run dev

# Production mode
npm start
```

The backend server will run on `http://localhost:5000`

### Frontend Setup

1. Navigate to frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm run dev
```

The frontend will run on `http://localhost:5173`

## Usage

### 1. Register/Login
- Navigate to the application
- Register a new account with username, email, password, role, and organization
- Or login with existing credentials

### 2. Upload Video
- **Editor/Admin**: Use the upload interface on the Dashboard
- Select a video file (max 500MB)
- Monitor upload progress
- Real-time processing updates will appear automatically

### 3. View Processing Status
- Dashboard shows recent videos with real-time status updates
- Processing progress is displayed with progress bars
- Sensitivity status (safe/flagged) is shown when processing completes

### 4. Browse Video Library
- Navigate to "Video Library"
- Filter videos by status or sensitivity
- View video details and metadata

### 5. Stream Videos
- Click "View Video" on completed videos
- Video player supports seeking and range requests
- Full video details are displayed below the player

## API Documentation

### Authentication Endpoints

#### POST `/api/auth/register`
Register a new user
```json
{
  "username": "john_doe",
  "email": "john@example.com",
  "password": "password123",
  "role": "editor",
  "organization": "default"
}
```

#### POST `/api/auth/login`
Login with credentials
```json
{
  "email": "john@example.com",
  "password": "password123"
}
```

#### GET `/api/auth/me`
Get current user info (requires authentication)

### Video Endpoints

#### POST `/api/videos/upload`
Upload a video file (requires Editor/Admin role)
- **Content-Type**: `multipart/form-data`
- **Field**: `video` (file)
- **Max Size**: 500MB

#### GET `/api/videos`
Get all videos (filtered by organization)
- **Query Parameters**:
  - `status`: Filter by status (uploading, processing, completed, flagged, failed)
  - `sensitivityStatus`: Filter by sensitivity (safe, flagged)
  - `page`: Page number (default: 1)
  - `limit`: Items per page (default: 10)

#### GET `/api/videos/:id`
Get video details by ID

#### GET `/api/videos/:id/stream`
Stream video with range request support
- Supports HTTP Range requests for seeking

#### DELETE `/api/videos/:id`
Delete a video (requires Editor/Admin role)

### User Management Endpoints (Admin only)

#### GET `/api/users`
Get all users

#### GET `/api/users/:id`
Get user by ID

#### PATCH `/api/users/:id/role`
Update user role
```json
{
  "role": "editor"
}
```

## Real-Time Events (Socket.io)

### Client → Server
- `user:join`: Join user-specific room for updates
  ```javascript
  socket.emit('user:join', userId)
  ```

### Server → Client
- `video:processing`: Real-time processing updates
  ```javascript
  {
    videoId: "video_id",
    status: "processing",
    progress: 50,
    message: "Analyzing content...",
    sensitivityStatus: "safe",
    sensitivityScore: 45
  }
  ```

## Video Processing Pipeline

1. **Upload Validation**: File type, size, and format verification
2. **Storage**: Secure file storage with unique naming
3. **Metadata Extraction**: Extract duration, resolution, codec, bitrate
4. **Sensitivity Analysis**: Automated content screening (simulated)
5. **Status Updates**: Real-time progress communication via Socket.io
6. **Streaming Ready**: Video is ready for streaming after completion

## Multi-Tenant Architecture

- Users are isolated by organization
- Each user can only access videos from their organization
- Admins can access all organizations
- Data is segregated at the database level

## Security Features

- JWT-based authentication
- Password hashing with bcrypt
- Role-based access control
- Multi-tenant data isolation
- Secure file upload validation
- Protected API endpoints

## Development

### Backend Development
```bash
cd backend
npm run dev  # Uses nodemon for auto-reload
```

### Frontend Development
```bash
cd frontend
npm run dev  # Vite dev server with HMR
```

### Building for Production

**Frontend**:
```bash
cd frontend
npm run build
```

**Backend**:
```bash
cd backend
npm start
```

## Environment Variables

### Backend (.env)
- `PORT`: Server port (default: 5000)
- `MONGODB_URI`: MongoDB connection string
- `JWT_SECRET`: Secret key for JWT tokens
- `JWT_EXPIRE`: Token expiration time (default: 7d)
- `NODE_ENV`: Environment (development/production)
- `UPLOAD_DIR`: Video storage directory
- `FRONTEND_URL`: Frontend URL for CORS and Socket.io

## Troubleshooting

### Video Processing Fails
- Ensure FFmpeg is installed and accessible in PATH
- Check video file format is supported
- Verify file permissions on upload directory

### MongoDB Connection Issues
- Verify MongoDB is running
- Check connection string in .env
- Ensure network access if using MongoDB Atlas

### Socket.io Connection Issues
- Verify FRONTEND_URL matches frontend URL
- Check CORS configuration
- Ensure user is authenticated before connecting

## Future Enhancements

- [ ] Advanced ML-based content analysis
- [ ] Video compression and transcoding
- [ ] CDN integration for streaming
- [ ] Video thumbnail generation
- [ ] Advanced search and filtering
- [ ] Video comments and annotations
- [ ] Batch video upload
- [ ] Video sharing and permissions

## License

ISC

## Author

Developed as part of a full-stack application assignment.

## Support

For issues and questions, please refer to the documentation or contact the development team.