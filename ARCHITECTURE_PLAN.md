# Quizify - Complete Architecture Plan

## 1. FINALIZED FEATURE LIST

### Core Features
- **User Authentication & Authorization**: Registration, login, JWT, role-based access (Student/Host/Admin)
- **Student Dashboard**: Overview, Explore Quizzes, Quiz Participation, Results, History, Analytics, Profile
- **Quiz Creator (Host) Dashboard**: Overview, Quiz Creation, Question Management, Quiz Management, Performance Monitoring
- **Live Quiz Competition**: PIN-based sessions, real-time participation, server-authoritative timers/scoring, leaderboards
- **Admin Dashboard**: Host management, platform statistics, user monitoring

### Technical Features
- RESTful API architecture with MVC pattern
- Socket.IO real-time communication
- MongoDB with Mongoose ODM
- JWT authentication with bcrypt password hashing
- Role-based route protection
- Server-side validation and sanitization
- Production-ready deployment configuration

---

## 2. SYSTEM ARCHITECTURE

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                           QUIZIFY ARCHITECTURE                               │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  ┌──────────────┐     HTTPS/WS      ┌──────────────┐     Mongoose      │
│  │   FRONTEND   │ ◄─────────────────► │   BACKEND    │ ◄──────────────► │
│  │  (React/Vite)│     REST + WS     │  (Node/Express)│   MongoDB Atlas   │
│  └──────────────┘                   └──────────────┘                   │
│        │                                    │                          │
│        │                                    │                          │
│   ┌────▼────┐                         ┌─────▼─────┐                    │
│   │ Vercel  │                         │  Render   │                    │
│   └─────────┘                         └───────────┘                    │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Frontend Architecture (React + Vite)
- **Pages**: Route-level components (Dashboard, Quiz, Live, Auth, Profile)
- **Layouts**: Role-based layout wrappers (StudentLayout, HostLayout, AdminLayout, AuthLayout)
- **Components**: Reusable UI components (Button, Card, Modal, Chart, Timer, QuestionCard)
- **Context**: AuthContext, SocketContext, ThemeContext
- **Hooks**: Custom hooks (useAuth, useSocket, useQuizzes, useQuizAttempt, useLiveSession)
- **Services**: API service layer (axios instances with interceptors)
- **Routes**: Protected routes with role-based guards

### Backend Architecture (Express.js MVC)
```
server/
├── config/           # DB, Socket.IO, env configuration
├── controllers/      # Request handlers (auth, quiz, live, admin, student)
├── middleware/       # Auth, validation, error handling, rate limiting
├── models/           # Mongoose schemas (User, Quiz, Question, Attempt, LiveSession, LiveParticipant)
├── routes/           # API route definitions
├── services/         # Business logic (scoring, PIN generation, email, notifications)
├── sockets/          # Socket.IO event handlers and room management
├── validators/       # Joi/Zod validation schemas
├── utils/            # Helpers (jwt, encryption, date, pagination)
├── app.js            # Express app setup
└── server.js         # Entry point
```

---

## 3. DATABASE SCHEMA DESIGN

### 3.1 User Model
```javascript
{
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, minlength: 8, select: false },
  role: { type: String, enum: ['student', 'host', 'admin'], default: 'student' },
  profileImage: { type: String, default: '' },
  isActive: { type: Boolean, default: true },
  lastLogin: { type: Date },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
}
```
**Indexes**: email (unique), role

### 3.2 Quiz Model
```javascript
{
  title: { type: String, required: true, trim: true, maxlength: 200 },
  description: { type: String, trim: true, maxlength: 2000 },
  subject: { type: String, required: true, trim: true },
  category: { type: String, required: true, trim: true },
  difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'medium' },
  duration: { type: Number, required: true, min: 1 }, // minutes
  totalMarks: { type: Number, default: 0 }, // computed from questions
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  questions: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Question' }],
  isPublished: { type: Boolean, default: false },
  visibility: { type: String, enum: ['public', 'private', 'invite'], default: 'public' },
  attemptRestriction: { type: String, enum: ['unlimited', 'single', 'double'], default: 'unlimited' },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
}
```
**Indexes**: createdBy, isPublished, subject, category

### 3.3 Question Model
```javascript
{
  quizId: { type: mongoose.Schema.Types.ObjectId, ref: 'Quiz', required: true },
  questionText: { type: String, required: true, trim: true },
  options: [{
    text: { type: String, required: true, trim: true },
    isCorrect: { type: Boolean, default: false }
  }],
  correctAnswer: { type: Number, required: true, min: 0, max: 3 }, // index of correct option
  marks: { type: Number, required: true, min: 1, default: 1 },
  difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'medium' },
  order: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
}
```
**Indexes**: quizId, order

### 3.4 QuizAttempt Model
```javascript
{
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  quizId: { type: mongoose.Schema.Types.ObjectId, ref: 'Quiz', required: true },
  selectedAnswers: [{
    questionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Question', required: true },
    selectedOptionIndex: { type: Number, min: 0, max: 3 },
    isCorrect: { type: Boolean },
    marksObtained: { type: Number, default: 0 }
  }],
  totalQuestions: { type: Number, required: true },
  correctAnswers: { type: Number, default: 0 },
  incorrectAnswers: { type: Number, default: 0 },
  unanswered: { type: Number, default: 0 },
  marksObtained: { type: Number, default: 0 },
  totalMarks: { type: Number, required: true },
  percentage: { type: Number, default: 0 },
  timeTaken: { type: Number, default: 0 }, // seconds
  submittedAt: { type: Date, default: Date.now },
  status: { type: String, enum: ['in_progress', 'completed', 'expired'], default: 'in_progress' }
}
```
**Indexes**: studentId, quizId, submittedAt

### 3.5 LiveSession Model
```javascript
{
  quizId: { type: mongoose.Schema.Types.ObjectId, ref: 'Quiz', required: true },
  hostId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  gamePin: { type: String, required: true, unique: true, length: 6 },
  invitationLink: { type: String, unique: true },
  accessPolicy: { type: String, enum: ['unlimited', 'single', 'double'], default: 'unlimited' },
  status: { type: String, enum: ['waiting', 'active', 'paused', 'completed', 'ended'], default: 'waiting' },
  currentQuestionIndex: { type: Number, default: -1 },
  questionStartTime: { type: Date },
  questionTimeLimit: { type: Number }, // seconds per question (from quiz duration)
  startedAt: { type: Date },
  endedAt: { type: Date },
  settings: {
    showLeaderboard: { type: Boolean, default: true },
    showCorrectAnswer: { type: Boolean, default: false },
    allowLateJoin: { type: Boolean, default: true }
  },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
}
```
**Indexes**: gamePin (unique), hostId, status, quizId

### 3.6 LiveParticipant Model
```javascript
{
  sessionId: { type: mongoose.Schema.Types.ObjectId, ref: 'LiveSession', required: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // null for guests
  guestName: { type: String, trim: true }, // for guests
  score: { type: Number, default: 0 },
  correctAnswers: { type: Number, default: 0 },
  attempts: { type: Number, default: 0 },
  rank: { type: Number },
  answers: [{
    questionIndex: { type: Number, required: true },
    selectedOptionIndex: { type: Number },
    isCorrect: { type: Boolean },
    marksObtained: { type: Number },
    submittedAt: { type: Date },
    timeTaken: { type: Number } // seconds
  }],
  joinedAt: { type: Date, default: Date.now },
  leftAt: { type: Date },
  isConnected: { type: Boolean, default: true },
  socketId: { type: String }
}
```
**Indexes**: sessionId, userId, guestName (partial)

---

## 4. API ENDPOINT PLAN

### Authentication
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | /api/auth/register | Student registration | Public |
| POST | /api/auth/login | Login (all roles) | Public |
| POST | /api/auth/logout | Logout | Private |
| GET | /api/auth/me | Get current user | Private |
| PUT | /api/auth/profile | Update profile | Private |
| PUT | /api/auth/password | Change password | Private |

### Student APIs
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | /api/student/dashboard | Dashboard overview | Student |
| GET | /api/student/quizzes | List quizzes (filter/search) | Student |
| GET | /api/student/quizzes/:id | Quiz details | Student |
| POST | /api/student/quizzes/:id/start | Start attempt | Student |
| POST | /api/student/attempts/:id/submit | Submit answers | Student |
| GET | /api/student/attempts/:id/result | Get result | Student |
| GET | /api/student/history | Attempt history | Student |
| GET | /api/student/analytics | Performance analytics | Student |

### Host APIs
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | /api/host/dashboard | Host dashboard | Host |
| POST | /api/host/quizzes | Create quiz | Host |
| GET | /api/host/quizzes | List own quizzes | Host |
| GET | /api/host/quizzes/:id | Quiz details | Host |
| PUT | /api/host/quizzes/:id | Update quiz | Host |
| DELETE | /api/host/quizzes/:id | Delete quiz | Host |
| POST | /api/host/quizzes/:id/publish | Publish/unpublish | Host |
| POST | /api/host/quizzes/:id/questions | Add question | Host |
| PUT | /api/host/questions/:id | Update question | Host |
| DELETE | /api/host/questions/:id | Delete question | Host |
| PUT | /api/host/quizzes/:id/questions/reorder | Reorder questions | Host |
| GET | /api/host/quizzes/:id/performance | Quiz performance | Host |
| GET | /api/host/performance | Overall performance | Host |

### Live Quiz APIs
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | /api/live/create | Create live session | Host |
| POST | /api/live/join | Join session (PIN/link) | Student/Public |
| GET | /api/live/:pin | Session details | Student/Public |
| POST | /api/live/:id/start | Start session | Host |
| POST | /api/live/:id/next | Next question | Host |
| POST | /api/live/:id/pause | Pause session | Host |
| POST | /api/live/:id/resume | Resume session | Host |
| POST | /api/live/:id/end | End session | Host |
| GET | /api/live/:id/leaderboard | Get leaderboard | Host/Participant |
| GET | /api/live/:id/participants | List participants | Host |

### Admin APIs
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | /api/admin/dashboard | Admin dashboard stats | Admin |
| GET | /api/admin/users | List all users | Admin |
| GET | /api/admin/hosts | List all hosts | Admin |
| POST | /api/admin/hosts | Create host account | Admin |
| PUT | /api/admin/hosts/:id | Update host (activate/deactivate) | Admin |
| DELETE | /api/admin/hosts/:id | Delete host | Admin |
| GET | /api/admin/statistics | Platform statistics | Admin |
| GET | /api/admin/live-sessions | Monitor live sessions | Admin |

---

## 5. SOCKET.IO EVENT ARCHITECTURE

### Connection & Rooms
- **Namespace**: `/live`
- **Rooms**: `session:{sessionId}` for each live quiz
- **Authentication**: JWT token in handshake auth

### Host → Server Events
| Event | Payload | Description |
|-------|---------|-------------|
| `create-session` | `{ quizId, settings }` | Create new live session |
| `start-session` | `{ sessionId }` | Start the competition |
| `next-question` | `{ sessionId }` | Advance to next question |
| `pause-session` | `{ sessionId }` | Pause current question |
| `resume-session` | `{ sessionId }` | Resume paused session |
| `end-session` | `{ sessionId }` | End competition |

### Student → Server Events
| Event | Payload | Description |
|-------|---------|-------------|
| `join-session` | `{ pin, name, userId? }` | Join waiting room |
| `submit-answer` | `{ sessionId, questionIndex, optionIndex }` | Submit answer |
| `leave-session` | `{ sessionId }` | Leave competition |

### Server → Client Events (Broadcast)
| Event | Payload | Recipients |
|-------|---------|------------|
| `session-created` | `{ sessionId, pin, invitationLink }` | Host |
| `participant-joined` | `{ participant, count }` | Session room |
| `participant-left` | `{ participantId, count }` | Session room |
| `session-started` | `{ totalQuestions, duration }` | Session room |
| `question-started` | `{ index, question, options, timeLimit, startTime }` | Session room |
| `timer-update` | `{ remainingTime, serverTime }` | Session room |
| `answer-received` | `{ participantId, questionIndex }` | Host only |
| `leaderboard-updated` | `{ leaderboard }` | Session room |
| `question-ended` | `{ correctAnswer, leaderboard }` | Session room |
| `session-ended` | `{ finalLeaderboard, winner }` | Session room |
| `session-paused` | `{ questionIndex }` | Session room |
| `session-resumed` | `{ questionIndex, remainingTime }` | Session room |
| `error` | `{ code, message }` | Specific client |

### Server-Authoritative Logic
- **Timer**: Server tracks `questionStartTime` + `timeLimit`, emits `timer-update` every second
- **Scoring**: Server validates answer, calculates marks, updates leaderboard
- **State**: Server maintains `currentQuestionIndex`, `status`, participant answers
- **Anti-cheat**: Validate `questionIndex` matches current, prevent duplicate submissions

---

## 6. COMPLETE DEVELOPMENT ROADMAP

### Phase 1: Project Initialization (Week 1)
- [ ] Initialize MERN project structure
- [ ] Install dependencies (client & server)
- [ ] Configure ESLint, Prettier, Husky
- [ ] Set up environment configuration
- [ ] Configure MongoDB Atlas connection
- [ ] Basic Express server with middleware

### Phase 2: Database Development (Week 1-2)
- [ ] Create all Mongoose models with validation
- [ ] Set up indexes and relationships
- [ ] Create database seed scripts
- [ ] Test model operations

### Phase 3: Authentication System (Week 2)
- [ ] Implement JWT utilities (sign, verify, refresh)
- [ ] Build auth controllers (register, login, logout, me)
- [ ] Create auth middleware (protect, authorize roles)
- [ ] Build auth routes
- [ ] Password hashing with bcrypt
- [ ] Frontend: Auth context, login/register pages, protected routes

### Phase 4: Student Core Features (Week 2-3)
- [ ] Quiz listing with search/filter
- [ ] Quiz details page
- [ ] Quiz attempt interface (timer, navigation, progress)
- [ ] Auto-submit on timer expiry
- [ ] Result calculation & display
- [ ] Quiz history with pagination
- [ ] Performance analytics with Recharts
- [ ] Profile management

### Phase 5: Host Dashboard (Week 3-4)
- [ ] Host dashboard overview
- [ ] Quiz creation form (multi-step)
- [ ] Question management (CRUD, reorder)
- [ ] Quiz list with publish/unpublish
- [ ] Performance monitoring
- [ ] Participant statistics

### Phase 6: Live Quiz System (Week 4-5)
- [ ] Socket.IO server setup with rooms
- [ ] Session creation with PIN generation
- [ ] Join session (PIN + link)
- [ ] Waiting room with participant list
- [ ] Real-time question display
- [ ] Server-authoritative timer
- [ ] Answer submission & validation
- [ ] Real-time leaderboard
- [ ] Host controls (start, next, pause, end)
- [ ] Reconnection handling

### Phase 7: Admin Dashboard (Week 5)
- [ ] Admin dashboard statistics
- [ ] Host management (CRUD, activate/deactivate)
- [ ] Platform monitoring
- [ ] User management

### Phase 8: Frontend Integration & Polish (Week 5-6)
- [ ] Connect all frontend to backend APIs
- [ ] Error handling & loading states
- [ ] Responsive design for all screen sizes
- [ ] Accessibility improvements
- [ ] Toast notifications
- [ ] Form validation

### Phase 9: Testing & Security (Week 6)
- [ ] Unit tests for critical logic
- [ ] Integration tests for APIs
- [ ] Socket.IO event testing
- [ ] Security audit (XSS, CSRF, injection)
- [ ] Rate limiting
- [ ] Penetration testing basics

### Phase 10: Deployment (Week 6-7)
- [ ] Production environment variables
- [ ] Frontend build & Vercel deployment
- [ ] Backend deployment to Render
- [ ] MongoDB Atlas production config
- [ ] Socket.IO production config (Redis adapter)
- [ ] CORS & security headers
- [ ] Health checks & monitoring

### Phase 11: Documentation (Week 7)
- [ ] README with setup instructions
- [ ] API documentation (Postman/OpenAPI)
- [ ] Database schema documentation
- [ ] Architecture diagrams
- [ ] User guides
- [ ] Project report for university

---

## 7. PROJECT FOLDER STRUCTURE

```
quizify/
├── client/
│   ├── public/
│   │   ├── favicon.ico
│   │   └── manifest.json
│   ├── src/
│   │   ├── assets/
│   │   │   ├── images/
│   │   │   └── styles/
│   │   │       ├── globals.css
│   │   │       └── tailwind.css
│   │   ├── components/
│   │   │   ├── ui/                    # Base UI components
│   │   │   │   ├── Button.jsx
│   │   │   │   ├── Card.jsx
│   │   │   │   ├── Input.jsx
│   │   │   │   ├── Select.jsx
│   │   │   │   ├── Modal.jsx
│   │   │   │   ├── Toast.jsx
│   │   │   │   ├── Loader.jsx
│   │   │   │   ├── Avatar.jsx
│   │   │   │   ├── Badge.jsx
│   │   │   │   ├── Table.jsx
│   │   │   │   ├── Pagination.jsx
│   │   │   │   └── Chart.jsx
│   │   │   ├── layout/                # Layout components
│   │   │   │   ├── Header.jsx
│   │   │   │   ├── Sidebar.jsx
│   │   │   │   ├── Footer.jsx
│   │   │   │   ├── StudentLayout.jsx
│   │   │   │   ├── HostLayout.jsx
│   │   │   │   ├── AdminLayout.jsx
│   │   │   │   └── AuthLayout.jsx
│   │   │   ├── quiz/                  # Quiz-specific components
│   │   │   │   ├── QuizCard.jsx
│   │   │   │   ├── QuizFilters.jsx
│   │   │   │   ├── QuestionCard.jsx
│   │   │   │   ├── QuestionNavigation.jsx
│   │   │   │   ├── Timer.jsx
│   │   │   │   ├── ProgressBar.jsx
│   │   │   │   └── ResultSummary.jsx
│   │   │   ├── live/                  # Live quiz components
│   │   │   │   ├── WaitingRoom.jsx
│   │   │   │   ├── LiveQuestion.jsx
│   │   │   │   ├── LiveTimer.jsx
│   │   │   │   ├── LiveLeaderboard.jsx
│   │   │   │   ├── HostControls.jsx
│   │   │   │   └── ParticipantList.jsx
│   │   │   ├── charts/                # Chart components
│   │   │   │   ├── PerformanceChart.jsx
│   │   │   │   ├── SubjectRadarChart.jsx
│   │   │   │   ├── AccuracyTrendChart.jsx
│   │   │   │   └── ParticipationChart.jsx
│   │   │   └── forms/                 # Form components
│   │   │       ├── QuizForm.jsx
│   │   │       ├── QuestionForm.jsx
│   │   │       └── ProfileForm.jsx
│   │   ├── pages/
│   │   │   ├── auth/
│   │   │   │   ├── Login.jsx
│   │   │   │   ├── Register.jsx
│   │   │   │   └── ForgotPassword.jsx
│   │   │   ├── student/
│   │   │   │   ├── StudentDashboard.jsx
│   │   │   │   ├── ExploreQuizzes.jsx
│   │   │   │   ├── QuizDetail.jsx
│   │   │   │   ├── QuizAttempt.jsx
│   │   │   │   ├── QuizResult.jsx
│   │   │   │   ├── QuizHistory.jsx
│   │   │   │   ├── PerformanceAnalytics.jsx
│   │   │   │   └── StudentProfile.jsx
│   │   │   ├── host/
│   │   │   │   ├── HostDashboard.jsx
│   │   │   │   ├── CreateQuiz.jsx
│   │   │   │   ├── EditQuiz.jsx
│   │   │   │   ├── ManageQuestions.jsx
│   │   │   │   ├── QuizList.jsx
│   │   │   │   ├── QuizPerformance.jsx
│   │   │   │   └── HostProfile.jsx
│   │   │   ├── live/
│   │   │   │   ├── CreateLiveSession.jsx
│   │   │   │   ├── JoinLiveSession.jsx
│   │   │   │   ├── LiveWaitingRoom.jsx
│   │   │   │   ├── LiveQuizInterface.jsx
│   │   │   │   └── LiveResult.jsx
│   │   │   ├── admin/
│   │   │   │   ├── AdminDashboard.jsx
│   │   │   │   ├── HostManagement.jsx
│   │   │   │   ├── PlatformStatistics.jsx
│   │   │   │   └── UserManagement.jsx
│   │   │   └── Landing.jsx
│   │   ├── hooks/
│   │   │   ├── useAuth.js
│   │   │   ├── useSocket.js
│   │   │   ├── useQuizzes.js
│   │   │   ├── useQuizAttempt.js
│   │   │   ├── useLiveSession.js
│   │   │   ├── useAnalytics.js
│   │   │   └── useDebounce.js
│   │   ├── context/
│   │   │   ├── AuthContext.jsx
│   │   │   ├── SocketContext.jsx
│   │   │   └── ThemeContext.jsx
│   │   ├── services/
│   │   │   ├── api.js                 # Axios instance with interceptors
│   │   │   ├── authApi.js
│   │   │   ├── studentApi.js
│   │   │   ├── hostApi.js
│   │   │   ├── liveApi.js
│   │   │   └── adminApi.js
│   │   ├── routes/
│   │   │   ├── AppRoutes.jsx
│   │   │   ├── ProtectedRoute.jsx
│   │   │   └── roleGuards.js
│   │   ├── utils/
│   │   │   ├── formatters.js
│   │   │   ├── validators.js
│   │   │   ├── constants.js
│   │   │   ├── helpers.js
│   │   │   └── dateUtils.js
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   ├── .eslintrc.json
│   └── .prettierrc
│
├── server/
│   ├── config/
│   │   ├── database.js
│   │   ├── socket.js
│   │   ├── cors.js
│   │   └── env.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── studentController.js
│   │   ├── hostController.js
│   │   ├── liveController.js
│   │   └── adminController.js
│   ├── middleware/
│   │   ├── authMiddleware.js
│   │   ├── roleMiddleware.js
│   │   ├── validationMiddleware.js
│   │   ├── errorMiddleware.js
│   │   ├── rateLimiter.js
│   │   └── sanitizeMiddleware.js
│   ├── models/
│   │   ├── User.js
│   │   ├── Quiz.js
│   │   ├── Question.js
│   │   ├── QuizAttempt.js
│   │   ├── LiveSession.js
│   │   ├── LiveParticipant.js
│   │   └── index.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── studentRoutes.js
│   │   ├── hostRoutes.js
│   │   ├── liveRoutes.js
│   │   └── adminRoutes.js
│   ├── services/
│   │   ├── authService.js
│   │   ├── quizService.js
│   │   ├── scoringService.js
│   │   ├── pinGenerator.js
│   │   ├── emailService.js
│   │   └── notificationService.js
│   ├── sockets/
│   │   ├── connectionHandler.js
│   │   ├── sessionHandler.js
│   │   ├── participantHandler.js
│   │   ├── questionHandler.js
│   │   ├── leaderboardHandler.js
│   │   └── index.js
│   ├── validators/
│   │   ├── authValidator.js
│   │   ├── quizValidator.js
│   │   ├── questionValidator.js
│   │   ├── liveValidator.js
│   │   └── adminValidator.js
│   ├── utils/
│   │   ├── jwt.js
│   │   ├── bcrypt.js
│   │   ├── ApiError.js
│   │   ├── ApiResponse.js
│   │   ├── pagination.js
│   │   └── helpers.js
│   ├── app.js
│   ├── server.js
│   ├── package.json
│   └── .env.example
│
├── .gitignore
├── README.md
├── package.json
├── docker-compose.yml
└── docs/
    ├── architecture.md
    ├── api-documentation.md
    ├── database-design.md
    ├── deployment-guide.md
    └── user-guide.md
```

---

## 8. DEVELOPMENT MILESTONES

| Milestone | Deliverable | Target Week |
|-----------|-------------|-------------|
| M1 | Project initialized, DB connected, basic server running | Week 1 |
| M2 | All models created, migrations/seeds ready | Week 1-2 |
| M3 | Auth system complete (register, login, JWT, roles) | Week 2 |
| M4 | Student quiz browsing, attempt, results working | Week 3 |
| M5 | Student history, analytics, profile complete | Week 3 |
| M6 | Host quiz creation, question management complete | Week 4 |
| M7 | Host dashboard, performance monitoring complete | Week 4 |
| M8 | Live quiz system (PIN, join, timer, leaderboard) | Week 5 |
| M9 | Host live controls, reconnection handling | Week 5 |
| M10 | Admin dashboard, host management complete | Week 5-6 |
| M11 | Full frontend-backend integration, responsive UI | Week 6 |
| M12 | Testing complete, security audit passed | Week 6 |
| M13 | Deployed to Vercel/Render/MongoDB Atlas | Week 6-7 |
| M14 | Documentation complete, project ready for demo | Week 7 |

---

## 9. KEY ARCHITECTURAL DECISIONS

### Security
1. **Never trust client**: All scoring, timers, answer validation on server
2. **JWT in httpOnly cookies**: Prevents XSS token theft
3. **Rate limiting**: Auth endpoints (5/min), API (100/min)
4. **Input sanitization**: All user inputs validated server-side
5. **Password policy**: Min 8 chars, uppercase, lowercase, number, special
6. **CORS**: Restricted to frontend domain only
7. **Helmet**: Security headers enabled

### Performance
1. **Pagination**: All list endpoints paginated (default 10, max 50)
2. **Indexing**: Strategic indexes on query fields
3. **Lean queries**: Select only needed fields
4. **Socket.IO rooms**: Isolate sessions, broadcast only to participants
5. **Redis adapter**: For horizontal scaling of Socket.IO (production)

### Real-time Reliability
1. **Server-authoritative state**: Single source of truth
2. **Reconnection handling**: Store participant state, resume on reconnect
3. **Duplicate prevention**: Track answered questions per participant
4. **Graceful degradation**: Fallback to polling if WebSocket fails

### Scalability Considerations
1. **Stateless backend**: Horizontal scaling ready
2. **MongoDB aggregation**: For analytics queries
3. **Service separation**: Auth, Quiz, Live, Admin as separate modules
4. **Environment-based config**: Easy deployment to different environments

---

## 10. TECHNOLOGY VERSIONS (Stable)

### Frontend
- React 18.2+
- Vite 5.x
- Tailwind CSS 3.4+
- React Router DOM 6.22+
- Axios 1.6+
- Lucide React 0.344+
- Recharts 2.12+
- React Hot Toast 2.4+
- Socket.IO Client 4.7+

### Backend
- Node.js 20.x LTS
- Express.js 4.18+
- Mongoose 8.x
- Socket.IO 4.7+
- JSONWebToken 9.0+
- bcryptjs 2.4+
- Joi 17.12+ / Zod 3.22+
- Helmet 7.1+
- CORS 2.8+
- express-rate-limit 7.1+
- dotenv 16.4+

### Development
- ESLint 8.56+
- Prettier 3.2+
- Husky 9.0+
- Concurrently 8.2+

---

## APPROVAL REQUEST

This architecture plan covers:
1. ✅ Finalized feature list
2. ✅ System architecture (frontend + backend + database)
3. ✅ Database schema design (6 models with indexes)
4. ✅ API endpoint plan (40+ endpoints across 5 groups)
5. ✅ Socket.IO event architecture (20+ events)
6. ✅ Complete development roadmap (14 phases, 7 weeks)
7. ✅ Project folder structure (detailed)
8. ✅ Development milestones (14 milestones)

**Please review and approve this architecture before I begin implementation with Phase 1 (Project Initialization).**

Any modifications or clarifications needed?