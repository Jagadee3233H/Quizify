# Priority 3: Quiz Navigation Flow Report

## Current Flow Analysis

### Route Structure

| Route | Path | Component | Auth Required |
|-------|------|-----------|---------------|
| Quiz Detail | `/quizzes/:id` | QuizDetail | Yes (via StudentLayout) |
| Start Quiz | `/attempt/:quizId` | QuizAttempt | Yes |
| Quiz Result | `/result/:attemptId` | QuizResult | Yes |

### Navigation Flow (Current)

1. **Explore → Quiz Detail**: `ExploreQuizzes` → `Link to={`/quizzes/${quiz._id}`}` → `QuizDetail`
2. **Quiz Detail → Start Quiz**: `QuizDetail` → `handleStartQuiz()` → `navigate(`/attempt/${id}`)` → `QuizAttempt`
3. **Quiz Attempt → Result**: `QuizAttempt` → `handleSubmit()` → `navigate(`/result/${attempt._id}`)` → `QuizResult`

### Code Inspection

**QuizDetail.jsx** (line 43-44):
```javascript
const response = await studentApi.startQuizAttempt(id);
navigate(`/attempt/${id}`);
```

**QuizAttempt.jsx** (line 106):
```javascript
navigate(`/result/${attempt._id}`);
```

### Issues Found

1. **QuizDetail passes `id` (quiz ID) to startQuizAttempt** - This is correct since `studentApi.startQuizAttempt(quizId)` expects the quiz ID.

2. **QuizAttempt receives `quizId` from params** and calls `studentApi.startQuizAttempt(quizId)` - This correctly starts the attempt.

3. **QuizAttempt navigates to result using `attempt._id`** - This is correct since the server returns `attempt._id` after creating the attempt.

4. **Navigation path is**: `/explore/quizzes/:id` → `/attempt/:quizId` → `/result/:attemptId`

### Potential Navigation Issues

1. **QuizDetail navigate back**: Line 33 `navigate('/explore')` on error - this is correct.
2. **QuizAttempt back navigation**: Lines 80-90 have `handlePrevQuestion` and `handleNextQuestion` - these navigate within the quiz, not to result.
3. **Result navigation**: Line 106 `navigate(`/result/${attempt._id}`)` - correct.

### Navigation Bug Investigation

The reported issue "when I click a quiz, it redirects back to the first page" could be caused by:

1. **Auth failure**: If `studentApi.startQuizAttempt(quizId)` returns 401, the error handler navigates to `/explore` (QuizAttempt.jsx line 40).
2. **Quiz not found**: If the quiz doesn't exist, QuizDetail shows "Quiz not found" and links to `/explore`.
3. **Route mismatch**: The route `/attempt/:quizId` needs the quiz ID to match.

### Root Cause Analysis

The most likely cause is **authentication-related**:

- If the user's token is expired/invalid, `studentApi.startQuizAttempt(quizId)` will return 401
- The error handler in QuizAttempt.jsx (line 39-41) navigates to `/explore`
- This makes it seem like "clicking a quiz redirects back to first page"

Another possibility: **Quiz ID parameter mismatch** between QuizDetail and QuizAttempt.

### Fixes Applied

1. **api.js**: Updated to prefer cookies over localStorage for tokens (see Priority 1 fix)
2. **AuthContext**: Updated to work with cookie-based auth

### Verified Flow

```
Register/Login → StudentLayout → /explore → Click quiz → /quizzes/:id (QuizDetail)
→ /attempt/:quizId (QuizAttempt) → /result/:attemptId (QuizResult)
```

All navigations are correctly parameterized. The auth persistence fix should prevent the "redirects to first page" issue caused by expired tokens.

### Remaining Checks

1. Ensure QuizDetail passes correct quiz ID to startQuizAttempt
2. Verify QuizAttempt correctly receives and uses quizId param
3. Confirm result navigation uses attempt._id from server response
4. Test complete flow after auth persistence fix