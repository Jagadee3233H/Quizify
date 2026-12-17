# Quizify API Documentation

**Base URL:** `http://localhost:5000/api` (development)  
**Version:** 1.0  
**Last Updated:** December 15, 2026

---

## Authentication

All protected endpoints require a valid JWT token in one of:
- **Cookie:** `token` (httpOnly, set by server)
- **Header:** `Authorization: Bearer <token>`

### Token Types
| Token | Expiry | Storage |
|-------|--------|---------|
| Access Token | 7 days | httpOnly cookie + localStorage fallback |
| Refresh Token | 30 days | httpOnly cookie + localStorage fallback |

### Cookie Options
```javascript
{
  httpOnly: true,
  secure: true (production),
  sameSite: 'lax' (dev) / 'none' (prod),
  maxAge: 7 days (access) / 30 days (refresh)
}
```

---

## Standard Response Format

### Success Response
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Operation successful",
  "data": { ... },
  "errors": []
}
```

### Error Response
```json
{
  "success": false,
  "statusCode": 400,
  "message": "Validation Error",
  "data": null,
  "errors": [
    { "field": "email", "message": "Email is required" }
  ]
}
```

### Paginated Response
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Quizzes fetched successfully",
  "data": {
    "docs": [...],
    "totalDocs": 100,
    "limit": 10,
    "totalPages": 10,
    "page": 1,
    "pagingCounter": 1,
    "hasPrevPage": false,
    "hasNextPage": true,
    "prevPage": null,
    "nextPage": 2
  },
  "errors": []
}
```

---

## Authentication Endpoints

### POST `/auth/register`
**Public** - Register new student account

**Request Body:**
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "SecurePass123!",
  "role": "student"  // Optional, forced to 'student' for public endpoint
}
```

**Response (201):**
```json
{
  "success": true,
  "statusCode": 201,
  "message": "Registration successful",
  "data": {
    "user": {
      "_id": "ObjectId",
      "name": "John Doe",
      "email": "john@example.com",
      "role": "student",
      "profileImage": "",
      "isActive": true,
      "createdAt": "ISODate",
      "updatedAt": "ISODate"
    },
    "token": "JWT_ACCESS_TOKEN"
  }
}
```

### POST `/auth/login`
**Public** - User login

**Request Body:**
```json
{
  "email": "john@example.com",
  "password": "SecurePass123!",
  "rememberMe": false  // Optional, extends cookie expiry
}
```

**Response (200):**
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Login successful",
  "data": {
    "user": { ... },
    "token": "JWT_ACCESS_TOKEN"
  }
}
```

### POST `/auth/logout`
**Protected** - User logout

**Response (200):**
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Logged out successfully",
  "data": null
}
```

### POST `/auth/refresh`
**Public** - Refresh access token (uses refreshToken cookie)

**Response (200):**
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Token refreshed",
  "data": { "token": "NEW_JWT_ACCESS_TOKEN" }
}
```

### GET `/auth/me`
**Protected** - Get current user profile

**Response (200):**
```json
{
  "success": true,
  "statusCode": 200,
  "message": "User fetched successfully",
  "data": { "user": { ... } }
}
```

### PUT `/auth/profile`
**Protected** - Update profile

**Request Body:**
```json
{
  "name": "John Updated",
  "email": "john@new.com",
  "profileImage": "https://..."
}
```

### PUT `/auth/password`
**Protected** - Change password

**Request Body:**
```json
{
  "currentPassword": "OldPass123!",
  "newPassword": "NewPass456!"
}
```

---

## Student Endpoints

*All endpoints require `student` role*

### GET `/student/dashboard`
**Get dashboard statistics**

**Response (200):**
```json
{
  "success": true,
  "data": {
    "totalQuizzesAvailable": 50,
    "quizzesAttempted": 12,
    "averageScore": 78,
    "bestPerformance": 95,
    "totalAttempts": 15,
    "recentActivity": [
      {
        "_id": "ObjectId",
        "quizId": { "_id": "...", "title": "Quiz 1", "subject": "Math", "category": "Algebra" },
        "percentage": 85,
        "submittedAt": "ISODate"
      }
    ]
  }
}
```

### GET `/student/quizzes`
**List published quizzes with filters**

**Query Parameters:**
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| page | integer | 1 | Page number |
| limit | integer | 10 | Items per page (max 50) |
| search | string | | Text search (title, description) |
| subject | string | | Filter by subject |
| category | string | | Filter by category |
| difficulty | enum | | easy, medium, hard |
| sortBy | string | createdAt | createdAt, title, subject, difficulty, totalMarks |
| sortOrder | string | desc | asc, desc |

**Response (200):** Paginated response with quiz documents containing:
- `_id`, `title`, `description`, `subject`, `category`, `difficulty`
- `duration`, `totalMarks`, `createdBy` (name), `questionCount`
- `attemptRestriction`, `isPublished`

### GET `/student/quizzes/:id`
**Get quiz details (questions without correct answers)**

**Response (200):**
```json
{
  "success": true,
  "data": {
    "quiz": {
      "_id": "ObjectId",
      "title": "Quiz Title",
      "description": "...",
      "subject": "Math",
      "category": "Algebra",
      "difficulty": "medium",
      "duration": 30,
      "totalMarks": 20,
      "createdBy": { "_id": "...", "name": "Host Name" },
      "questions": [
        {
          "_id": "ObjectId",
          "questionText": "Question?",
          "options": [{ "text": "Option A" }, { "text": "Option B" }, ...],
          "marks": 2,
          "difficulty": "medium",
          "order": 0
        }
      ],
      "questionCount": 10,
      "attemptRestriction": "unlimited"
    },
    "canAttempt": true,
    "attemptsUsed": 0
  }
}
```

### POST `/student/quizzes/:id/start`
**Start a new quiz attempt**

**Response (200):**
```json
{
  "success": true,
  "data": {
    "attempt": {
      "_id": "ObjectId",
      "studentId": "ObjectId",
      "quizId": "ObjectId",
      "selectedAnswers": [{}],
      "totalQuestions": 10,
      "totalMarks": 20,
      "status": "in_progress"
    },
    "questions": [
      { "_id": "...", "questionText": "...", "options": [{ "text": "..." }], "marks": 2, ... }
    ]
  }
}
```

### POST `/student/attempts/:id/submit`
**Submit quiz answers**

**Request Body:**
```json
{
  "selectedAnswers": [
    { "questionId": "ObjectId", "selectedOptionIndex": 0 },
    { "questionId": "ObjectId", "selectedOptionIndex": 2 },
    ...
  ]
}
```

**Response (200):**
```json
{
  "success": true,
  "message": "Quiz submitted successfully",
  "data": { "attemptId": "ObjectId" }
}
```

### GET `/student/attempts/:id/result`
**Get detailed quiz result**

**Response (200):**
```json
{
  "success": true,
  "data": {
    "attemptId": "ObjectId",
    "quiz": { "_id": "...", "title": "...", "subject": "...", "category": "...", "duration": 30, "totalMarks": 20 },
    "totalQuestions": 10,
    "correctAnswers": 8,
    "incorrectAnswers": 1,
    "unanswered": 1,
    "marksObtained": 16,
    "totalMarks": 20,
    "percentage": 80,
    "timeTaken": 1200,
    "submittedAt": "ISODate",
    "answers": [
      {
        "questionId": "ObjectId",
        "questionText": "Question?",
        "options": [{ "text": "A", "isCorrect": true }, { "text": "B", "isCorrect": false }, ...],
        "correctAnswerIndex": 0,
        "selectedOptionIndex": 0,
        "isCorrect": true,
        "marks": 2,
        "marksObtained": 2
      }
    ]
  }
}
```

### GET `/student/history`
**Get quiz attempt history**

**Query Parameters:** `page`, `limit` (same as quizzes)

**Response (200):** Paginated quiz attempts with quiz details

### GET `/student/analytics`
**Get performance analytics**

**Response (200):**
```json
{
  "success": true,
  "data": {
    "averageScore": 78,
    "totalAttempts": 15,
    "subjectWisePerformance": [
      { "subject": "Math", "averageScore": 82, "attempts": 5 },
      { "subject": "Science", "averageScore": 75, "attempts": 4 }
    ],
    "accuracyTrend": [
      { "date": "ISODate", "percentage": 80, "quizTitle": "Quiz 1" }
    ],
    "participationHistory": [
      { "month": "2026-11", "attempts": 3 }
    ],
    "recentPerformance": [
      { "date": "ISODate", "score": 80, "quiz": "Quiz 1", "subject": "Math" }
    ]
  }
}
```

### GET `/student/leaderboard`
**Get global or per-quiz student leaderboard**

**Query Parameters:** `quizId` (optional ObjectId for per-quiz rankings), `limit` (optional, 1–50, default 20)

**Response (200):**
```json
{
  "success": true,
  "data": {
    "scope": "global",
    "quiz": null,
    "totalParticipants": 25,
    "myEntry": { "rank": 3, "name": "Aarav Sharma", "averageScore": 84, "bestScore": 95, "isCurrentUser": true },
    "leaderboard": [
      { "rank": 1, "studentId": "ObjectId", "name": "Top Learner", "averageScore": 92, "bestScore": 98, "quizzesCompleted": 4, "totalAttempts": 5 }
    ],
    "quizzes": [
      { "_id": "ObjectId", "title": "Python Basics", "subject": "Python", "category": "Programming" }
    ]
  }
}
```

---

## Host Endpoints

*All endpoints require `host` role*

### GET `/host/dashboard`
**Get host dashboard statistics**

**Response (200):**
```json
{
  "success": true,
  "data": {
    "totalQuizzes": 10,
    "publishedQuizzes": 7,
    "totalQuestions": 150,
    "totalParticipants": 45,
    "totalAttempts": 120,
    "activeLiveSessions": 2,
    "recentQuizzes": [...],
    "recentActivity": [...]
  }
}
```

### POST `/host/quizzes`
**Create new quiz**

**Request Body:**
```json
{
  "title": "New Quiz",
  "description": "Quiz description",
  "subject": "Mathematics",
  "category": "Calculus",
  "difficulty": "medium",
  "duration": 45,
  "visibility": "public",
  "attemptRestriction": "unlimited"
}
```

### GET `/host/quizzes`
**List own quizzes**

**Query Parameters:** `page`, `limit`, `search`, `isPublished`, `sortBy`, `sortOrder`

### GET `/host/quizzes/:id`
**Get quiz with questions (including correct answers)**

### PUT `/host/quizzes/:id`
**Update quiz**

**Request Body:** Same as create (all fields optional)

### DELETE `/host/quizzes/:id`
**Delete quiz (cascades to questions)**

### POST `/host/quizzes/:id/publish`
**Toggle publish status**

**Response (200):**
```json
{
  "success": true,
  "data": { "isPublished": true },
  "message": "Quiz published successfully"
}
```

### POST `/host/quizzes/:id/questions`
**Add question to quiz**

**Request Body:**
```json
{
  "questionText": "What is 2+2?",
  "options": [
    { "text": "3", "isCorrect": false },
    { "text": "4", "isCorrect": true },
    { "text": "5", "isCorrect": false },
    { "text": "6", "isCorrect": false }
  ],
  "correctAnswer": 1,
  "marks": 2,
  "difficulty": "easy"
}
```

### PUT `/host/questions/:id`
**Update question**

### DELETE `/host/questions/:id`
**Delete question (reorders remaining)**

### PUT `/host/quizzes/:id/questions/reorder`
**Reorder questions**

**Request Body:**
```json
{
  "questionOrders": [
    { "id": "ObjectId", "order": 0 },
    { "id": "ObjectId", "order": 1 }
  ]
}
```

### GET `/host/quizzes/:id/performance`
**Get quiz performance analytics**

**Response (200):**
```json
{
  "success": true,
  "data": {
    "totalAttempts": 50,
    "averageScore": 72,
    "passRate": 68,
    "attempts": [...],
    "pagination": { "totalDocs": 50, "totalPages": 3, "page": 1, "limit": 20 }
  }
}
```

### GET `/host/performance`
**Get overall performance across all quizzes**

**Response (200):**
```json
{
  "success": true,
  "data": {
    "totalAttempts": 200,
    "uniqueStudents": 80,
    "averageScore": 75,
    "topPerformers": [
      { "student": { "_id": "...", "name": "Student 1", "email": "..." }, "averageScore": 92, "attempts": 8 }
    ],
    "subjectPerformance": [
      { "subject": "Math", "averageScore": 78, "attempts": 80 }
    ]
  }
}
```

---

## Live Quiz Endpoints

### POST `/live/create`
**Create live session (Host only)**

**Request Body:**
```json
{
  "quizId": "ObjectId",
  "accessPolicy": "unlimited",
  "settings": {
    "showLeaderboard": true,
    "showCorrectAnswer": false,
    "allowLateJoin": true,
    "shuffleQuestions": false,
    "shuffleOptions": false
  }
}
```

**Response (201):**
```json
{
  "success": true,
  "data": {
    "_id": "ObjectId",
    "gamePin": "123456",
    "invitationLink": "http://localhost:5173/live/join/123456",
    "status": "waiting",
    "quizId": { "_id": "...", "title": "...", "subject": "...", "duration": 30, "totalMarks": 20 },
    "settings": { ... },
    "questionTimeLimit": 30
  }
}
```

### POST `/live/join`
**Join live session (Public)**

**Request Body:**
```json
{
  "pin": "123456",
  "guestName": "Player One",  // Required if no userId
  "userId": "ObjectId"        // Optional for authenticated users
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "_id": "ObjectId",
    "gamePin": "123456",
    "status": "waiting",
    "quiz": { ... },
    "host": { "_id": "...", "name": "Host Name" },
    "settings": { ... },
    "currentQuestionIndex": -1,
    "questions": [ ... ], // Without correct answers
    "participant": {
      "id": "ObjectId",
      "displayName": "Player One",
      "isGuest": true,
      "score": 0
    },
    "participantCount": 5
  }
}
```

### GET `/live/:pin`
**Get session info by PIN (Public)**

### POST `/live/:sessionId/start`
**Start session (Host only)**

### POST `/live/:sessionId/next`
**Next question (Host only)**

**Request Body:**
```json
{ "sessionId": "ObjectId", "questionIndex": 2 }  // Optional, defaults to next
```

### POST `/live/:sessionId/pause`
**Pause session (Host only)**

### POST `/live/:sessionId/resume`
**Resume session (Host only)**

### POST `/live/:sessionId/end`
**End session (Host only)**

### GET `/live/:sessionId/leaderboard`
**Get leaderboard (Host only)**

### GET `/live/:sessionId/participants`
**Get participants (Host only)**

### POST `/live/submit-answer`
**Submit answer (Authenticated student)**

**Request Body:**
```json
{
  "sessionId": "ObjectId",
  "questionIndex": 0,
  "optionIndex": 1
}
```

**Response (200):**
```json
{
  "success": true,
  "data": { "isCorrect": true, "marksObtained": 2 },
  "message": "Answer submitted"
}
```

---

## Admin Endpoints

*All endpoints require `admin` role*

### GET `/admin/dashboard`
**Get admin dashboard statistics**

### GET `/admin/users`
**List all users**

**Query Parameters:** `page`, `limit`, `search`, `role`, `isActive`, `sortBy`, `sortOrder`

### DELETE `/admin/users/:id`
**Delete user (cascades if host)**

### GET `/admin/hosts`
**List hosts with quiz counts**

### POST `/admin/hosts`
**Create host account**

**Request Body:**
```json
{
  "name": "Host Name",
  "email": "host@example.com",
  "password": "SecurePass123!",
  "isActive": true
}
```

### PUT `/admin/hosts/:id`
**Update host**

**Request Body:** `name`, `email`, `isActive`, `password` (all optional)

### DELETE `/admin/hosts/:id`
**Delete host and all associated data**

### GET `/admin/statistics`
**Get platform analytics**

**Query Parameters:** `startDate`, `endDate` (ISO format)

**Response (200):**
```json
{
  "success": true,
  "data": {
    "userGrowth": [{ "_id": "2026-11", "count": 50 }],
    "quizGrowth": [{ "_id": "2026-11", "count": 20 }],
    "attemptTrends": [{ "_id": "2026-11", "count": 100, "avgScore": 75 }],
    "liveSessionTrends": [{ "_id": "2026-11", "count": 10 }],
    "topSubjects": [{ "_id": "Math", "quizCount": 15 }],
    "topCategories": [{ "_id": "Algebra", "quizCount": 8 }],
    "difficultyDistribution": [{ "_id": "medium", "count": 30 }],
    "activeHosts": [
      { "name": "Host 1", "email": "...", "quizCount": 10, "publishedQuizCount": 7 }
    ]
  }
}
```

### GET `/admin/live-sessions`
**List all live sessions**

**Query Parameters:** `page`, `limit`, `status`, `sortBy`, `sortOrder`

---

## Health Check

### GET `/health`
**Public health check**

**Response (200):**
```json
{
  "success": true,
  "message": "Quizify API is healthy",
  "timestamp": "ISODate",
  "uptime": 3600
}
```

---

## Error Codes

| Code | HTTP Status | Description |
|------|-------------|-------------|
| VALIDATION_ERROR | 400 | Request validation failed |
| UNAUTHORIZED | 401 | Missing or invalid token |
| FORBIDDEN | 403 | Insufficient permissions |
| NOT_FOUND | 404 | Resource not found |
| CONFLICT | 409 | Duplicate resource |
| INTERNAL_ERROR | 500 | Server error |

---

## Rate Limits

| Endpoint Group | Window | Max Requests |
|----------------|--------|--------------|
| General API | 15 min | 100 |
| Auth endpoints | 15 min | 10 |

---

## WebSocket Events (Socket.IO)

### Connection
```javascript
const socket = io('http://localhost:5000', {
  auth: { token: 'JWT_TOKEN' }
});
```

### Client → Server Events
| Event | Payload | Description |
|-------|---------|-------------|
| `join-session` | `{ sessionId, participantId }` | Join session room |
| `submit-answer` | `{ sessionId, participantId, questionIndex, optionIndex }` | Submit answer |
| `start-session` | `{ sessionId }` | Host: start session |
| `next-question` | `{ sessionId }` | Host: next question |
| `pause-session` | `{ sessionId }` | Host: pause |
| `resume-session` | `{ sessionId }` | Host: resume |
| `end-session` | `{ sessionId }` | Host: end |
| `reconnect-session` | `{ sessionId, participantId }` | Reconnect with state |

### Server → Client Events
| Event | Payload | Description |
|-------|---------|-------------|
| `session-state` | `{ status, currentQuestionIndex, questionTimeLimit }` | Current session state |
| `session-started` | `{ totalQuestions, duration }` | Session began |
| `question-started` | `{ index, questionText, options, marks, difficulty, timeLimit, startTime }` | New question |
| `timer-update` | `{ remainingTime, serverTime }` | Timer tick (every second) |
| `session-paused` | `{ questionIndex }` | Session paused |
| `session-resumed` | `{ questionIndex, remainingTime }` | Session resumed |
| `session-ended` | `{ finalLeaderboard }` | Session ended |
| `question-ended` | `{ questionIndex, correctAnswer }` | Time's up for question |
| `leaderboard-updated` | `{ leaderboard }` | Real-time rankings |
| `answer-received` | `{ participantId, questionIndex, isCorrect, displayName }` | Host: answer notification |
| `answer-confirmed` | `{ questionIndex, isCorrect, marksObtained }` | Student: answer accepted |
| `participant-joined` | `{ participant, count }` | New participant |
| `participant-left` | `{ participantId, displayName }` | Participant left |
| `error` | `{ code, message }` | Error notification |

---

*End of API Documentation*