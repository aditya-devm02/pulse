# Architecture Overview

## System Architecture

Pulse follows a clean, modular architecture with clear separation of concerns between frontend and backend.

## Backend Architecture

### Layer Structure

```
Backend/
├── Routes Layer (API Endpoints)
│   ├── auth.js       - Authentication routes
│   ├── videos.js     - Video CRUD operations
│   └── users.js      - User management
│
├── Middleware Layer
│   └── auth.js       - JWT authentication & RBAC
│
├── Models Layer
│   ├── User.js       - User schema & methods
│   └── Video.js      - Video schema & metadata
│
├── Utils Layer
│   ├── generateToken.js    - JWT token generation
│   └── videoProcessor.js   - Video processing logic
│
└── Socket Layer
    └── socket.js     - Real-time communication
```

### Request Flow

1. **Client Request** → Express Router
2. **Authentication Middleware** → Validates JWT token
3. **Authorization Middleware** → Checks user role/permissions
4. **Route Handler** → Processes request
5. **Model Layer** → Database operations
6. **Response** → JSON data to client

### Database Schema

#### User Model
```javascript
{
  username: String (unique, required),
  email: String (unique, required),
  password: String (hashed, required),
  role: Enum ['viewer', 'editor', 'admin'],
  organization: String (default: 'default'),
  createdAt: Date
}
```

#### Video Model
```javascript
{
  filename: String,
  originalName: String,
  path: String,
  size: Number,
  mimetype: String,
  duration: Number,
  status: Enum ['uploading', 'processing', 'completed', 'failed', 'flagged'],
  processingProgress: Number (0-100),
  sensitivityStatus: Enum ['safe', 'flagged'],
  sensitivityScore: Number (0-100),
  uploadedBy: ObjectId (ref: User),
  organization: String,
  metadata: {
    width: Number,
    height: Number,
    codec: String,
    bitrate: Number
  },
  createdAt: Date,
  updatedAt: Date
}
```

### Authentication & Authorization

#### Authentication Flow
1. User submits credentials
2. Server validates credentials
3. JWT token generated with user ID
4. Token returned to client
5. Client stores token in localStorage
6. Client includes token in Authorization header for subsequent requests

#### Authorization Strategy
- **Protect Middleware**: Verifies JWT token and loads user
- **Authorize Middleware**: Checks user role against required roles
- **Organization Access**: Ensures users only access their organization's data

### Video Processing Pipeline

1. **Upload Phase**
   - File validation (type, size)
   - Multer stores file to disk
   - Video document created in DB with 'uploading' status

2. **Processing Phase** (Async)
   - Status updated to 'processing'
   - Socket.io emits progress updates
   - FFmpeg extracts metadata
   - Sensitivity analysis performed (simulated)
   - Progress updates at 10%, 30%, 90%, 100%

3. **Completion Phase**
   - Status updated to 'completed' or 'flagged'
   - Metadata stored in database
   - Video ready for streaming

### Real-Time Communication

**Socket.io Architecture**:
- User joins user-specific room on connection
- Video processing emits updates to user's room
- Frontend listens for 'video:processing' events
- Updates UI in real-time without polling

## Frontend Architecture

### Component Hierarchy

```
App
├── AuthProvider
│   └── SocketProvider
│       └── Router
│           ├── Public Routes
│           │   ├── Login
│           │   └── Register
│           │
│           └── Private Routes
│               ├── Navbar
│               └── Main Content
│                   ├── Dashboard
│                   │   ├── VideoUpload
│                   │   └── VideoCard
│                   ├── VideoLibrary
│                   │   └── VideoCard (list)
│                   └── VideoPlayer
```

### State Management

#### Context API
- **AuthContext**: Manages authentication state, user info, login/logout
- **SocketContext**: Manages Socket.io connection and real-time updates

#### Local State
- Components manage their own UI state
- Fetch data on mount and update via props/context

### Routing Strategy

- **Public Routes**: `/login`, `/register`
- **Private Routes**: Protected by `PrivateRoute` component
- **Dynamic Routes**: `/videos/:id` for video details

### Data Flow

1. **Authentication**
   - User submits credentials
   - API returns token + user data
   - Token stored in localStorage
   - User data stored in AuthContext
   - Socket.io connection established

2. **Video Upload**
   - File selected → FormData created
   - Axios POST with progress tracking
   - On success, video added to local state
   - Socket.io listens for processing updates
   - UI updates in real-time

3. **Video Streaming**
   - Request video details
   - Video player requests stream endpoint
   - Backend handles range requests
   - Player supports seeking via range requests

## Multi-Tenant Architecture

### Organization Isolation

- Each user belongs to an organization
- Videos are tagged with organization
- Queries filter by organization by default
- Admins can access all organizations (future enhancement)

### Data Segregation Strategy

1. **Database Level**
   - Organization field in User and Video schemas
   - Indexes on organization for performance

2. **API Level**
   - Middleware ensures queries filter by user's organization
   - Direct organization access blocked for non-admins

3. **Application Level**
   - Users can only see videos from their organization
   - Uploads automatically tagged with user's organization

## Security Considerations

### Authentication Security
- Passwords hashed with bcrypt (12 rounds)
- JWT tokens with expiration
- Secure token storage (localStorage - consider httpOnly cookies for production)

### Authorization Security
- Role-based access control enforced at middleware level
- Organization-level isolation prevents cross-tenant access
- File upload validation (type, size)

### API Security
- CORS configured for specific frontend URL
- Input validation and sanitization
- Error messages don't leak sensitive information

## Performance Optimizations

### Backend
- Database indexes on frequently queried fields
- Async video processing to avoid blocking requests
- Efficient file serving with range requests

### Frontend
- Lazy loading components (can be implemented)
- Efficient re-renders with React Context
- Progress tracking for better UX

## Scalability Considerations

### Current Limitations
- File storage on local filesystem (not scalable)
- Single-threaded video processing
- No load balancing support

### Future Improvements
- Cloud storage (AWS S3, Google Cloud Storage)
- Queue-based video processing (Redis/Bull)
- Horizontal scaling with multiple server instances
- CDN for video streaming
- Database sharding for large datasets

## Error Handling

### Backend Error Handling
- Try-catch blocks in async functions
- Error middleware (can be added)
- Appropriate HTTP status codes
- Descriptive error messages

### Frontend Error Handling
- API errors caught and displayed to user
- Network errors handled gracefully
- Loading states for async operations
- User-friendly error messages

## Testing Strategy (Future)

### Backend Testing
- Unit tests for utility functions
- Integration tests for API endpoints
- Mock database for isolated testing

### Frontend Testing
- Component unit tests
- Integration tests for user flows
- E2E tests for critical paths

## Deployment Architecture

### Development
- Local MongoDB instance
- Local file storage
- Single server instance

### Production (Recommended)
- MongoDB Atlas or managed MongoDB
- Cloud storage (AWS S3, etc.)
- Multiple server instances behind load balancer
- CDN for static assets and video streaming
- Environment variables for configuration

## Design Decisions

1. **Why JWT over Sessions?**
   - Stateless authentication suitable for RESTful APIs
   - Scalable across multiple servers
   - Works well with modern frontend frameworks

2. **Why Socket.io?**
   - Real-time updates for video processing
   - Automatic fallback for older browsers
   - Easy integration with Express

3. **Why Context API over Redux?**
   - Simpler state management needs
   - Less boilerplate code
   - Built-in React solution

4. **Why Local File Storage?**
   - Simplicity for development/demo
   - Easy to migrate to cloud storage later
   - Sufficient for MVP

5. **Why Simulated Sensitivity Analysis?**
   - ML models require significant setup
   - Demonstrates architecture and real-time updates
   - Can be replaced with actual ML service later