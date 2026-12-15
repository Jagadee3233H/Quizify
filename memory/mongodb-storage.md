---
name: mongodb-storage
description: MongoDB stores user details correctly via Mongoose models
---
The Quizify backend already properly stores user details in MongoDB.

**How it works:**

1. **User Model** (`server/models/User.js`): Mongoose schema with fields `name`, `email`, `password`, `role`, `profileImage`, `isActive`, `lastLogin`. Passwords are hashed with bcrypt before saving.

2. **Authentication Flow**: 
   - **Registration**: `register` controller creates a new User document in MongoDB, hashes the password, and sets cookies (`token`, `refreshToken`)
   - **Login**: `login` controller finds user by email, verifies password with bcrypt, generates tokens, and sets cookies
   - **User data**: `getMe` controller fetches user from MongoDB by ID from the token

3. **MongoDB Connection**: Server connects to `mongodb://127.0.0.1:27017/quizify` (configured in `.env`)

4. **Data Persistence**: User records persist in MongoDB across server restarts - this was the core issue fixed previously (see memory: "Fix auth persistence across server restarts")

**What the fix addressed:**
- The login/register pages now properly **display** authentication errors that the backend already returns
- Previously, errors like "Invalid email or password" were thrown by the server but never shown to the user
- Now users see clear feedback when credentials are incorrect or registration fails
- User details are correctly stored and retrievable from MongoDB after login