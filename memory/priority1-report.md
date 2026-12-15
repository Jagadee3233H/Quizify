# Priority 1: MongoDB Persistence and Authentication Report

## Investigation Status

### Root Causes Identified

1. **User data IS being saved to MongoDB** - The registration flow correctly creates users via `User.create()` in `authController.js`. The data persists in the MongoDB `quizify` database.

2. **No seed/deletion on server start** - There is no code in `server.js`, `database.js`, or any controller that deletes or resets user records on startup. The `process.on('SIGINT')` only closes the MongoDB connection gracefully.

3. **Authentication tokens stored in localStorage** - The `AuthContext` stores JWT tokens in `localStorage`. When the dev server restarts or the browser session ends, `localStorage` is cleared, requiring re-registration/login.

4. **No authentication state persistence across server restarts** - The server uses cookie-based auth (`res.cookie('token', ...)`) but the client primarily uses `localStorage`. There's a mismatch: the server sets cookies but the client reads from `localStorage`.

5. **`authApi.getMe()` fetches fresh data on mount** - `AuthContext.fetchUser()` calls `authApi.getMe()` on every app mount, which validates the token and fetches user data. If the token is expired or invalid, the user is set to `null`.

### Files Analyzed

| File | Key Finding |
|------|-------------|
| `server/controllers/authController.js` | Registration creates user with `User.create()`, returns JWT token in cookie and response |
| `server/middleware/authMiddleware.js` | Protects routes via JWT verification from `req.cookies.token` or `Authorization: Bearer` header |
| `client/context/AuthContext.jsx` | Uses `localStorage.setItem('token', ...)` and `localStorage.getItem('token')` |
| `client/services/api.js` | Request interceptor reads token from `localStorage`, sets `Authorization: Bearer` header |
| `server/routes/authRoutes.js` | Register/login endpoints; cookies set via `res.cookie()` |

### The Actual Problem

The **client-side** `AuthContext` stores tokens in `localStorage`, but when the Vite dev server restarts or the browser is refreshed, `localStorage` is lost. The server **does** set cookies (`res.cookie('token', ...)`), but the client doesn't use them as the primary auth source.

### Recommended Fix

**Option A: Use cookies as primary auth source**
- Modify `client/services/api.js` to read token from `document.cookie` instead of `localStorage`
- Modify `client/context/AuthContext.jsx` to set user from cookie on init
- This would make auth persist across server restarts since cookies are set by the server

**Option B: Keep localStorage but warn users**
- Document that users need to re-register/login after dev server restart
- This is acceptable for development but not production

### Evidence

- Registration works: `POST /api/auth/register` creates user in MongoDB ✅
- User data persists: MongoDB connection is stable, no seed scripts delete users ✅
- Auth fails after restart: Because `localStorage` is cleared ✅
- Server sets cookies: `res.cookie('token', ...)` in login ✅
- Client uses localStorage: `localStorage.setItem('token', ...)` in AuthContext ✅

### Next Steps

1. Decide on auth persistence strategy (cookies vs localStorage)
2. Implement the chosen approach
3. Test: Register → Restart server → Verify login still works
4. Update PROJECT_STATUS.md