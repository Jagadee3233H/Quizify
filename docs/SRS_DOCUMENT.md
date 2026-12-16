# Software Requirement Specification (SRS) — Quizify

**Project:** Quizify – Making Learning Interactive Through Quizzes  
**Stack:** MERN (MongoDB, Express.js, React.js + Vite, Node.js) + Socket.IO  
**Date:** December 16, 2026  

---

## 1. Purpose & Problem Statement
Traditional paper-based and manual assessments limit student engagement, delay feedback, and create administrative overhead for educators when managing question banks, grading answers, and conducting live competitions. Quizify provides a centralized, interactive digital quiz and learning management platform with separate interfaces for **Students**, **Quiz Creators (Hosts)**, and **Administrators**, alongside real-time PIN-based live competitions.

---

## 2. Project Objectives
1. Develop an interactive web-based quiz platform enabling students to participate in subject-wise and category-based multiple-choice assessments.
2. Implement secure user registration and login functionality with separate access interfaces for students, quiz creators (hosts), and administrators.
3. Develop a quiz creation and question management module enabling hosts to create quizzes, add questions, configure answer options, assign marks, and define difficulty levels.
4. Implement an automated quiz evaluation system that calculates student scores, correct answers, total marks, and performance percentages while generating instant results.
5. Develop a performance tracking module that maintains student quiz history, previous attempts, scores, and leaderboards to monitor learning progress.
6. Implement a real-time quiz competition feature using Socket.IO that supports PIN-based participation, configurable attempt restrictions, server-managed timers, automatic question progression, and live leaderboards.

---

## 3. User Roles & Permissions

| Role | Capabilities & Permissions |
| :--- | :--- |
| **Student** | Register/login, browse & filter published quizzes (subject, category, difficulty), attempt timed quizzes, receive instant automated evaluation & answer review, view quiz history & performance analytics, join live quiz sessions via 6-digit PIN or invite link. |
| **Guest (Live Only)** | Join live quiz sessions via 6-digit PIN or shareable invite link with a display name (subject to session access policy), submit live answers, view live/final leaderboards. |
| **Host (Quiz Creator)** | Register/login, create/edit/delete/publish quizzes, add/edit/delete/reorder MCQs (2–6 options, marks, difficulty, question randomization), view quiz/overall student performance & export CSV, host live quiz sessions (6-digit PIN, invite link, access policies, start/pause/resume/next/end controls). |
| **Administrator** | Login, view platform-wide statistics & growth trends, create/activate/deactivate/delete host accounts, manage all users, monitor & control/delete live quiz sessions. |

---

## 4. Functional Requirements
- **FR-1 Authentication & RBAC:** Registration (`student` and `host`), login with JWT + httpOnly cookies, profile update, password change, forgot/reset password flow, role-based route & API guards.
- **FR-2 Quiz Library & Filtering:** Centralized published quiz listing with search, subject, category, difficulty filters, sorting, and pagination.
- **FR-3 Quiz & Question Management:** Two-step quiz creation, editing (while unpublished), MCQ options (2–6), single correct answer index, marks per question, automatic `totalMarks` aggregation, question reordering, question randomization (`shuffleQuestions`), publish/unpublish toggle.
- **FR-4 Quiz Participation & Automated Evaluation:** Attempt restriction enforcement (`unlimited`, `single`, `double`), countdown timer with auto-submit, server-side answer grading against stored answer key, instant result breakdown (total questions, correct/incorrect/unanswered, marks, percentage, time taken).
- **FR-5 Performance Tracking:** Student dashboard, paginated/sortable quiz history, CSV/JSON export, subject-wise analytics & accuracy trend charts.
- **FR-6 Real-Time Live Quiz (Socket.IO):** Unique 6-digit game PIN & invitation link, waiting room participant list, configurable access policies (`unlimited`, `single`, `double`), configurable settings (`showLeaderboard`, `showCorrectAnswer`, `allowLateJoin`, `shuffleQuestions`, `shuffleOptions`), server-managed per-question timers, automatic question progression, host controls, real-time score updates, and live/final leaderboards.
- **FR-7 Admin Console:** Platform KPIs, user growth/attempt/live-session aggregations, host account lifecycle management, user management, and live session monitoring/moderation.

---

## 5. Non-Functional Requirements
- **Security:** `bcryptjs` password hashing (12 salt rounds), JWT signing/verification, Helmet CSP & security headers, CORS allowlist, API & auth rate limiting, Joi request validation (`stripUnknown: true`), no answer keys leaked to students before submission.
- **Performance & Scalability:** MongoDB indexes on `email`, `role`, `createdBy`, `isPublished`, `subject`, `category`, `gamePin`, `sessionId + score`; pagination across list endpoints.
- **Usability & Responsiveness:** Responsive React + Tailwind CSS layouts across desktop and mobile viewports with dark/light theme toggle and toast feedback.
