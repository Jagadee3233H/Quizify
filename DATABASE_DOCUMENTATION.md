# Quizify Database Documentation

**Database:** MongoDB  
**ODM:** Mongoose 8.1.0  
**Last Updated:** December 15, 2026

---

## Collections Overview

| Collection | Document Count (Est.) | Primary Purpose |
|------------|----------------------|-----------------|
| users | ~1000 | Authentication, profiles, roles |
| quizzes | ~500 | Quiz metadata, settings |
| questions | ~5000 | Quiz questions with options |
| quizattempts | ~10000 | Student quiz submissions |
| livesessions | ~200 | Live quiz competitions |
| liveparticipants | ~2000 | Live session participants |

---

## Collection Schemas

### 1. users

```javascript
{
  _id: ObjectId,
  name: String,                    // Required, max 100 chars
  email: String,                   // Required, unique, lowercase, email format
  password: String,                // Required, min 8 chars, select: false (hidden by default)
  role: String,                    // Enum: ['student', 'host', 'admin'], default: 'student'
  profileImage: String,            // Default: ''
  isActive: Boolean,               // Default: true
  lastLogin: Date,                 // Optional
  createdAt: Date,                 // Auto timestamp
  updatedAt: Date                  // Auto timestamp
}
```

#### Indexes
| Index | Type | Purpose |
|-------|------|---------|
| email | Unique | Fast login lookup, prevent duplicates |
| role | Single | Filter users by role |

#### Virtuals
| Virtual | Ref Collection | Local Field | Foreign Field |
|---------|----------------|-------------|---------------|
| quizAttempts | QuizAttempt | _id | studentId |
| liveParticipants | LiveParticipant | _id | userId |

#### Instance Methods
- `comparePassword(candidatePassword)` - bcrypt comparison
- `toJSON()` - Excludes password from output

#### Pre-save Hook
- Hashes password with bcrypt (12 rounds) if modified

---

### 2. quizzes

```javascript
{
  _id: ObjectId,
  title: String,                   // Required, max 200 chars
  description: String,             // Optional, max 2000 chars
  subject: String,                 // Required, max 100 chars
  category: String,                // Required, max 100 chars
  difficulty: String,              // Enum: ['easy', 'medium', 'hard'], default: 'medium'
  duration: Number,                // Required, minutes (1-300)
  totalMarks: Number,              // Default: 0, auto-calculated from questions
  createdBy: ObjectId,             // Required, ref: 'User'
  questions: [ObjectId],           // Array of refs to Question
  isPublished: Boolean,            // Default: false
  visibility: String,              // Enum: ['public', 'private', 'invite'], default: 'public'
  attemptRestriction: String,      // Enum: ['unlimited', 'single', 'double'], default: 'unlimited'
  createdAt: Date,                 // Auto timestamp
  updatedAt: Date                  // Auto timestamp
}
```

#### Indexes
| Index | Type | Purpose |
|-------|------|---------|
| createdBy | Single | Host's quiz list |
| isPublished | Single | Student explore filter |
| subject | Single | Subject filter |
| category | Single | Category filter |
| difficulty | Single | Difficulty filter |
| createdAt | Single (-1) | Sort by newest |
| title + description | Text | Full-text search |

#### Virtuals
| Virtual | Ref Collection | Local Field | Foreign Field | Options |
|---------|----------------|-------------|---------------|---------|
| questionCount | Question | _id | quizId | count: true |
| attempts | QuizAttempt | _id | quizId | - |
| liveSessions | LiveSession | _id | quizId | - |

#### Instance Methods
- `updateTotalMarks()` - Recalculates totalMarks from questions

---

### 3. questions

```javascript
{
  _id: ObjectId,
  quizId: ObjectId,                // Required, ref: 'Quiz'
  questionText: String,            // Required, max 2000 chars
  options: [{                      // Array of option objects (2-6)
    text: String,                  // Required, max 500 chars
    isCorrect: Boolean             // Default: false
  }],
  correctAnswer: Number,           // Required, index 0-5
  marks: Number,                   // Required, 1-100, default: 1
  difficulty: String,              // Enum: ['easy', 'medium', 'hard'], default: 'medium'
  order: Number,                   // Default: 0, for display ordering
  createdAt: Date,                 // Auto timestamp
  updatedAt: Date                  // Auto timestamp
}
```

#### Option Sub-schema
```javascript
{
  text: { type: String, required: true, trim: true, maxlength: 500 },
  isCorrect: { type: Boolean, default: false }
}
```

#### Indexes
| Index | Type | Purpose |
|-------|------|---------|
| quizId | Single | Fetch questions for quiz |
| quizId + order | Compound | Ordered question retrieval |
| createdAt | Single (-1) | Sort by newest |

#### Validation Hooks
- **pre('save')**: Syncs `options[i].isCorrect` with `correctAnswer` index
- **pre('validate')**: Validates `correctAnswer` is within options array bounds

---

### 4. quizattempts

```javascript
{
  _id: ObjectId,
  studentId: ObjectId,             // Required, ref: 'User'
  quizId: ObjectId,                // Required, ref: 'Quiz'
  selectedAnswers: [{              // Array of answer objects
    questionId: ObjectId,          // Required, ref: 'Question'
    selectedOptionIndex: Number,   // 0-5, undefined if unanswered
    isCorrect: Boolean,            // Default: false
    marksObtained: Number          // Default: 0
  }],
  totalQuestions: Number,          // Required, min 1
  correctAnswers: Number,          // Default: 0
  incorrectAnswers: Number,        // Default: 0
  unanswered: Number,              // Default: 0
  marksObtained: Number,           // Default: 0
  totalMarks: Number,              // Required, min 1
  percentage: Number,              // Default: 0, 0-100
  timeTaken: Number,               // Default: 0, seconds
  submittedAt: Date,               // Default: now
  status: String,                  // Enum: ['in_progress', 'completed', 'expired'], default: 'in_progress'
  createdAt: Date,                 // Auto timestamp
  updatedAt: Date                  // Auto timestamp
}
```

#### Answer Sub-schema
```javascript
{
  questionId: { type: ObjectId, ref: 'Question', required: true },
  selectedOptionIndex: { type: Number, min: 0, max: 5 },
  isCorrect: { type: Boolean, default: false },
  marksObtained: { type: Number, default: 0 }
}
```

#### Indexes
| Index | Type | Purpose |
|-------|------|---------|
| studentId | Single | Student's attempt history |
| quizId | Single | Quiz attempt analytics |
| studentId + quizId | Compound | Attempt restriction check |
| submittedAt | Single (-1) | Recent attempts |
| status | Single | Filter in_progress/completed |

#### Virtuals
| Virtual | Ref Collection | Local Field | Foreign Field | Options |
|---------|----------------|-------------|---------------|---------|
| quiz | Quiz | quizId | _id | justOne: true |
| student | User | studentId | _id | justOne: true |

#### Instance Methods
- `calculateResults()` - Computes correct/incorrect/unanswered, marks, percentage, sets status='completed'

---

### 5. livesessions

```javascript
{
  _id: ObjectId,
  quizId: ObjectId,                // Required, ref: 'Quiz'
  hostId: ObjectId,                // Required, ref: 'User'
  gamePin: String,                 // Required, unique, 6 digits (^\d{6}$)
  invitationLink: String,          // Unique, sparse, auto-generated
  accessPolicy: String,            // Enum: ['unlimited', 'single', 'double'], default: 'unlimited'
  status: String,                  // Enum: ['waiting', 'active', 'paused', 'completed', 'ended'], default: 'waiting'
  currentQuestionIndex: Number,    // Default: -1
  questionStartTime: Date,         // When current question started
  questionTimeLimit: Number,       // Default: 30 seconds per question
  startedAt: Date,                 // When session started
  endedAt: Date,                   // When session ended
  settings: {                      // Session configuration
    showLeaderboard: Boolean,      // Default: true
    showCorrectAnswer: Boolean,    // Default: false
    allowLateJoin: Boolean,        // Default: true
    shuffleQuestions: Boolean,     // Default: false
    shuffleOptions: Boolean        // Default: false
  },
  createdAt: Date,                 // Auto timestamp
  updatedAt: Date                  // Auto timestamp
}
```

#### Settings Sub-schema
```javascript
{
  showLeaderboard: { type: Boolean, default: true },
  showCorrectAnswer: { type: Boolean, default: false },
  allowLateJoin: { type: Boolean, default: true },
  shuffleQuestions: { type: Boolean, default: false },
  shuffleOptions: { type: Boolean, default: false }
}
```

#### Indexes
| Index | Type | Purpose |
|-------|------|---------|
| hostId | Single | Host's session list |
| status | Single | Filter active/ended sessions |
| quizId | Single | Sessions for a quiz |
| createdAt | Single (-1) | Sort by newest |

#### Virtuals
| Virtual | Ref Collection | Local Field | Foreign Field | Options |
|---------|----------------|-------------|---------------|---------|
| participants | LiveParticipant | _id | sessionId | - |
| quiz | Quiz | quizId | _id | justOne: true |
| host | User | hostId | _id | justOne: true |

#### Static Methods
- `generateUniquePin()` - Generates unique 6-digit PIN (max 10 attempts)
- `generateInvitationLink(gamePin)` - Creates join URL

---

### 6. liveparticipants

```javascript
{
  _id: ObjectId,
  sessionId: ObjectId,             // Required, ref: 'LiveSession'
  userId: ObjectId,                // Optional, ref: 'User' (null for guests)
  guestName: String,               // Optional, max 50 chars (for guests)
  score: Number,                   // Default: 0
  correctAnswers: Number,          // Default: 0
  attempts: Number,                // Default: 0
  rank: Number,                    // Calculated at end
  answers: [{                      // Array of answer objects
    questionIndex: Number,         // Required, 0-based index
    selectedOptionIndex: Number,   // 0-5
    isCorrect: Boolean,            // Default: false
    marksObtained: Number,         // Default: 0
    submittedAt: Date,             // Default: now
    timeTaken: Number              // Default: 0, seconds
  }],
  joinedAt: Date,                  // Default: now
  leftAt: Date,                    // When participant left
  isConnected: Boolean,            // Default: true
  socketId: String,                // Socket.IO connection ID
  createdAt: Date,                 // Auto timestamp
  updatedAt: Date                  // Auto timestamp
}
```

#### Answer Sub-schema
```javascript
{
  questionIndex: { type: Number, required: true },
  selectedOptionIndex: { type: Number, min: 0, max: 5 },
  isCorrect: { type: Boolean, default: false },
  marksObtained: { type: Number, default: 0 },
  submittedAt: { type: Date, default: Date.now },
  timeTaken: { type: Number, default: 0, min: 0 }
}
```

#### Indexes
| Index | Type | Purpose |
|-------|------|---------|
| sessionId | Single | All participants in session |
| userId | Single | User's participation history |
| sessionId + userId | Compound | Prevent duplicate joins |
| sessionId + guestName | Compound | Guest duplicate check |
| sessionId + score | Compound (-1) | Leaderboard queries |

#### Virtuals
| Virtual | Ref Collection | Local Field | Foreign Field | Options |
|---------|----------------|-------------|---------------|---------|
| session | LiveSession | sessionId | _id | justOne: true |
| user | User | userId | _id | justOne: true |
| displayName | - | - | - | getter: guestName || user.name |
| isGuest | - | - | - | getter: !userId |

#### Instance Methods
- `updateScore(points)` - Increments score and correctAnswers
- `addAnswer(answerData)` - Adds answer, updates score
- `markDisconnected()` - Sets isConnected=false, clears socketId
- `markReconnected(socketId)` - Sets isConnected=true, updates socketId
- `markLeft()` - Sets leftAt, isConnected=false, clears socketId

---

## Entity Relationship Diagram

```
┌─────────────┐       ┌─────────────┐       ┌─────────────┐
│   users     │       │   quizzes   │       │  questions  │
├─────────────┤       ├─────────────┤       ├─────────────┤
│ _id         │◄──────│ createdBy   │       │ quizId      │
│ name        │       │ _id         │──────►│ _id         │
│ email       │       │ title       │       │ questionText│
│ password    │       │ subject     │       │ options     │
│ role        │       │ category    │       │ correctAns  │
│ isActive    │       │ difficulty  │       │ marks       │
│ lastLogin   │       │ duration    │       │ order       │
└─────────────┘       │ totalMarks  │       └─────────────┘
       │              │ isPublished │              │
       │              │ questions[] │──┐           │
       │              └─────────────┘  │           │
       │                     │         │           │
       ▼                     ▼         ▼           ▼
┌─────────────┐       ┌─────────────┐       ┌─────────────┐
│ quizattempts│       │livesessions │       │liveparticip.│
├─────────────┤       ├─────────────┤       ├─────────────┤
│ studentId   │       │ hostId      │       │ sessionId   │
│ quizId      │       │ quizId      │       │ userId      │
│ selectedAns │       │ gamePin     │       │ guestName   │
│ status      │       │ status      │       │ score       │
└─────────────┘       │ questionIdx │       │ answers     │
                      │ settings    │       │ isConnected │
                      └─────────────┘       └─────────────┘
```

---

## Common Queries & Patterns

### 1. Student Dashboard Data
```javascript
// Get attempts for student
const attempts = await QuizAttempt.find({ studentId }).lean();

// Get published quiz count
const totalQuizzes = await Quiz.countDocuments({ isPublished: true });

// Recent activity with quiz details
const recentAttempts = await QuizAttempt.find({ studentId })
  .sort({ submittedAt: -1 })
  .limit(5)
  .populate('quizId', 'title subject category');
```

### 2. Host Dashboard Data
```javascript
// Quiz IDs created by host
const quizIds = await Quiz.find({ createdBy: hostId }).distinct('_id');

// Total questions across quizzes
const totalQuestions = await Question.countDocuments({ quizId: { $in: quizIds } });

// Completed attempts for host's quizzes
const totalAttempts = await QuizAttempt.countDocuments({ 
  quizId: { $in: quizIds }, 
  status: 'completed' 
});
```

### 3. Quiz with Questions (Host View)
```javascript
const quiz = await Quiz.findOne({ _id: id, createdBy: hostId })
  .populate({
    path: 'questions',
    select: 'questionText options correctAnswer marks difficulty order',
    options: { sort: { order: 1 } }
  });
```

### 4. Quiz for Student (No Correct Answers)
```javascript
const questions = await Question.find({ quizId: id })
  .select('questionText options marks difficulty order')
  .sort({ order: 1 })
  .lean();

const questionsForStudent = questions.map(q => ({
  _id: q._id,
  questionText: q.questionText,
  options: q.options.map(opt => ({ text: opt.text })),
  marks: q.marks,
  difficulty: q.difficulty,
  order: q.order
}));
```

### 5. Live Session Leaderboard
```javascript
const participants = await LiveParticipant.find({ sessionId })
  .populate('userId', 'name')
  .sort({ score: -1, correctAnswers: -1, joinedAt: 1 })
  .lean();

const leaderboard = participants.map((p, index) => ({
  rank: index + 1,
  id: p._id,
  displayName: p.displayName,
  isGuest: p.isGuest,
  score: p.score,
  correctAnswers: p.correctAnswers,
  attempts: p.attempts
}));
```

### 6. Admin Platform Statistics (Aggregation)
```javascript
// User growth by month
const userGrowth = await User.aggregate([
  { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } }, count: { $sum: 1 } } },
  { $sort: { _id: 1 } }
]);

// Attempt trends with average score
const attemptTrends = await QuizAttempt.aggregate([
  { $match: { status: 'completed' } },
  { $group: { 
    _id: { $dateToString: { format: '%Y-%m', date: '$submittedAt' } },
    count: { $sum: 1 },
    avgScore: { $avg: '$percentage' }
  }},
  { $sort: { _id: 1 } }
]);
```

---

## Missing Indexes (Recommended)

| Collection | Index | Reason |
|------------|-------|--------|
| users | compound: (role, isActive) | Admin user filtering |
| quizzes | compound: (createdBy, isPublished) | Host dashboard |
| quizattempts | compound: (studentId, status) | In-progress attempt check |
| livesessions | compound: (hostId, status) | Host session management |
| liveparticipants | compound: (sessionId, isConnected) | Active participant count |

---

## Data Integrity Rules

### Cascading Deletes (Handled in Controllers)
1. **Delete User (host)** → Delete Quizzes → Delete Questions → Delete Attempts → Delete Live Sessions → Delete Live Participants
2. **Delete Quiz** → Delete Questions → Delete Attempts → Delete Live Sessions → Delete Live Participants
3. **Delete Live Session** → Delete Live Participants

### Validation Rules
- **User:** Email unique, password min 8 chars, role enum
- **Quiz:** Title required, duration 1-300, difficulty enum, createdBy ref exists
- **Question:** quizId ref exists, 2-6 options, correctAnswer index valid, marks 1-100
- **QuizAttempt:** studentId + quizId refs exist, status enum
- **LiveSession:** quizId + hostId refs exist, gamePin unique 6-digit, status enum
- **LiveParticipant:** sessionId ref exists, userId or guestName required

---

## Migration Notes

### Version History
| Version | Changes |
|---------|---------|
| 1.0 | Initial schema design |

### Future Schema Considerations
1. **Add `emailVerified` field** to users for email verification flow
2. **Add `quizTemplate` boolean** to quizzes for template system
3. **Add `questionType` field** to questions for multiple question types
4. **Add `negativeMarks` field** to questions for negative marking
5. **Add `scheduledAt` field** to quizzes for scheduling
6. **Add `department` field** to users for department leaderboards
7. **Add `settings` object** to quizzes for per-quiz configuration (shuffle, etc.)

---

## Backup & Recovery

### Recommended Backup Strategy
- **Frequency:** Daily automated backups
- **Retention:** 30 days daily, 12 months monthly
- **Tool:** MongoDB Atlas automated backups or mongodump
- **Point-in-time Recovery:** Enable oplog for PITR

### Critical Collections for Recovery Priority
1. users (authentication)
2. quizzes (content)
3. questions (content)
4. quizattempts (student data)
5. livesessions (live quiz data)
6. liveparticipants (live quiz data)

---

*End of Database Documentation*