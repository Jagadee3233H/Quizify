# Quizify - Interactive Quiz and Learning Management Platform

A full-stack MERN application for creating, managing, and participating in interactive quizzes with real-time live competitions.

## Features

### Student Features
- Browse and search quizzes by subject, category, difficulty
- Take timed quizzes with instant results
- View detailed quiz results and review answers
- Track performance with analytics and history
- Participate in live quiz competitions via PIN

### Quiz Creator (Host) Features
- Create and manage quizzes with multiple choice questions
- Configure quiz settings (duration, difficulty, visibility, attempt limits)
- Monitor student performance and quiz analytics
- Host live quiz competitions with real-time leaderboards
- Generate unique 6-digit PINs for live sessions

### Admin Features
- Manage host accounts (create, activate, deactivate, delete)
- View platform statistics and analytics
- Monitor live quiz sessions
- User management

### Live Quiz Competition
- Real-time multiplayer quiz sessions using Socket.IO
- Server-authoritative timers and scoring
- Live leaderboards
- Configurable access policies (unlimited, single, double attempts)
- Reconnection handling

## Tech Stack

### Frontend
- React 18 with Vite
- Tailwind CSS for styling
- React Router for navigation
- Socket.IO Client for real-time communication
- Recharts for analytics visualization
- React Hot Toast for notifications
- Lucide React for icons

### Backend
- Node.js with Express.js
- MongoDB with Mongoose ODM
- Socket.IO for real-time communication
- JWT Authentication with bcrypt
- Joi for validation
- Helmet for security headers
- Rate limiting

## Project Structure

```
quizify/
├── client/                 # React frontend
│   ├── public/
│   └── src/
│       ├── assets/
│       ├── components/
│       │   ├── ui/         # Base UI components
│       │   ├── layout/     # Layout components
│       │   ├── quiz/       # Quiz-specific components
│       │   ├── live/       # Live quiz components
│       │   ├── charts/     # Chart components
│       │   └── forms/      # Form components
│       ├── pages/
│       │   ├── auth/       # Login, Register, Forgot Password
│       │   ├── student/    # Student dashboard pages
│       │   ├── host/       # Host dashboard pages
│       │   ├── live/       # Live quiz pages
│       │   └── admin/      # Admin dashboard pages
│       ├── layouts/        # Role-based layouts
│       ├── hooks/          # Custom React hooks
│       ├── context/        # React contexts (Auth, Socket, Theme)
│       ├── services/       # API service layer
│       ├── routes/         # Routing configuration
│       └── utils/          # Utility functions
├── server/                 # Express backend
│   ├── config/             # Configuration files
│   ├── controllers/        # Route controllers
│   ├── middleware/         # Custom middleware
│   ├── models/             # Mongoose models
│   ├── routes/             # API routes
│   ├── services/           # Business logic services
│   ├── sockets/            # Socket.IO handlers
│   ├── validators/         # Joi validation schemas
│   └── utils/              # Utility functions
└── package.json            # Root package.json with workspaces
```

## Getting Started

### Prerequisites
- Node.js 20+
- MongoDB (local or MongoDB Atlas)
- npm or yarn

### Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   npm run install:all
   ```

3. Set up environment variables:
   ```bash
   cp server/.env.example server/.env
   # Edit server/.env with your configuration
   ```

4. Start development servers:
   ```bash
   npm run dev
   ```

This will start both the frontend (port 5173) and backend (port 5000) concurrently.

### Environment Variables

Create a `.env` file in the `server` directory:

```env
NODE_ENV=development
PORT=5000
CLIENT_URL=http://localhost:5173
MONGODB_URI=mongodb://127.0.0.1:27017/quizify
JWT_SECRET=your-super-secret-jwt-key
JWT_EXPIRE=7d
JWT_COOKIE_EXPIRE=7
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX=500
DEFAULT_ADMIN_EMAIL=admin@quizify.com
DEFAULT_ADMIN_PASSWORD=AdminQuizify@2026
DEFAULT_ADMIN_NAME=Platform Administrator
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new student
- `POST /api/auth/login` - Login (all roles)
- `POST /api/auth/logout` - Logout
- `GET /api/auth/me` - Get current user
- `PUT /api/auth/profile` - Update profile
- `PUT /api/auth/password` - Change password

### Student
- `GET /api/student/dashboard` - Dashboard overview
- `GET /api/student/quizzes` - List quizzes with filters
- `GET /api/student/quizzes/:id` - Get quiz details
- `POST /api/student/quizzes/:id/start` - Start quiz attempt
- `POST /api/student/attempts/:id/submit` - Submit quiz
- `GET /api/student/attempts/:id/result` - Get quiz result
- `GET /api/student/history` - Quiz history
- `GET /api/student/analytics` - Performance analytics
- `GET /api/student/leaderboard` - Global and per-quiz student leaderboard

### Host
- `GET /api/host/dashboard` - Host dashboard
- `POST /api/host/quizzes` - Create quiz
- `GET /api/host/quizzes` - List own quizzes
- `GET /api/host/quizzes/:id` - Get quiz details
- `PUT /api/host/quizzes/:id` - Update quiz
- `DELETE /api/host/quizzes/:id` - Delete quiz
- `POST /api/host/quizzes/:id/publish` - Publish/unpublish
- `POST /api/host/quizzes/:id/questions` - Add question
- `PUT /api/host/questions/:id` - Update question
- `DELETE /api/host/questions/:id` - Delete question
- `GET /api/host/quizzes/:id/performance` - Quiz performance
- `GET /api/host/performance` - Overall performance

### Live Quiz
- `POST /api/live/create` - Create live session
- `POST /api/live/join` - Join session
- `GET /api/live/:pin` - Get session info
- `POST /api/live/:id/start` - Start session
- `POST /api/live/:id/next` - Next question
- `POST /api/live/:id/pause` - Pause session
- `POST /api/live/:id/resume` - Resume session
- `POST /api/live/:id/end` - End session
- `GET /api/live/:id/leaderboard` - Get leaderboard

### Admin
- `GET /api/admin/dashboard` - Admin dashboard
- `GET /api/admin/users` - List all users
- `GET /api/admin/hosts` - List all hosts
- `POST /api/admin/hosts` - Create host
- `PUT /api/admin/hosts/:id` - Update host
- `DELETE /api/admin/hosts/:id` - Delete host
- `GET /api/admin/statistics` - Platform statistics
- `GET /api/admin/live-sessions` - Monitor live sessions

## Socket.IO Events

### Client to Server
- `join-session` - Join a live session room
- `submit-answer` - Submit answer to current question
- `start-session` - Host starts the session
- `next-question` - Host advances to next question
- `pause-session` - Host pauses the session
- `resume-session` - Host resumes the session
- `end-session` - Host ends the session
- `reconnect-session` - Reconnect to session

### Server to Client
- `session-created` - New session created
- `participant-joined` - New participant joined
- `participant-left` - Participant left
- `session-started` - Session started
- `question-started` - New question broadcast
- `timer-update` - Timer countdown
- `answer-received` - Answer received (host only)
- `leaderboard-updated` - Updated leaderboard
- `question-ended` - Question time ended
- `session-ended` - Session completed
- `session-paused` - Session paused
- `session-resumed` - Session resumed
- `error` - Error messages

## Deployment

### Frontend (Vercel)
1. Connect GitHub repository to Vercel
2. Set build command: `npm run build`
3. Set output directory: `client/dist`
4. Add environment variable: `VITE_API_URL=https://your-api-url.com`

### Backend (Render)
1. Connect GitHub repository to Render
2. Set build command: `npm install`
3. Set start command: `npm start`
4. Add environment variables from `.env.example`
5. Enable WebSockets for Socket.IO

### Database (MongoDB Atlas)
1. Create MongoDB Atlas cluster
2. Get connection string
3. Add to `MONGODB_URI` environment variable
4. Configure network access and database user

## Security Features

- JWT tokens in httpOnly cookies
- Password hashing with bcrypt (12 rounds)
- Role-based access control
- Input validation and sanitization
- Rate limiting on auth endpoints
- Helmet security headers
- CORS configuration
- Server-authoritative game state (no client trust)

## Documentation & Demonstration

- **SRS Document:** [docs/SRS_DOCUMENT.md](./docs/SRS_DOCUMENT.md)
- **Phase 1 (Planning & Design):** [docs/PHASE_1_PLANNING_AND_DESIGN.md](./docs/PHASE_1_PLANNING_AND_DESIGN.md)
- **Phase 2 (Development):** [docs/PHASE_2_DEVELOPMENT.md](./docs/PHASE_2_DEVELOPMENT.md)
- **Phase 3 (Testing, Screenshots & Demonstration):** [docs/PHASE_3_TESTING_AND_DEMONSTRATION.md](./docs/PHASE_3_TESTING_AND_DEMONSTRATION.md)
- **API & Database Docs:** [API_DOCUMENTATION.md](./API_DOCUMENTATION.md), [DATABASE_DOCUMENTATION.md](./DATABASE_DOCUMENTATION.md), [docs/Quizify.postman_collection.json](./docs/Quizify.postman_collection.json)
- **Application Screenshots (29 screens):** [docs/screenshots/](./docs/screenshots/)
- **Demonstration Video:** [docs/demo/quizify-demonstration.webm](./docs/demo/quizify-demonstration.webm)

## License

MIT License - feel free to use for educational purposes.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run tests and linting
5. Submit a pull request

## Support

For issues and questions, please open a GitHub issue.