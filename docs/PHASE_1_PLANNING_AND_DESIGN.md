# Phase 1: Planning and Design

**Project:** Quizify – Making Learning Interactive Through Quizzes  
**Phase Coverage:** Week 1 (Problem Statement, Requirements, User Roles, UI Design & Database Design)

---

## 1. Activities Performed
- Analyzed challenges in conventional manual/paper-based assessments and defined Quizify's centralized quiz & live competition workflows.
- Identified functional and non-functional requirements across Student, Host, Guest, and Administrator roles.
- Designed responsive UI layouts for authentication, student dashboards, quiz exploration, quiz attempt/results, host quiz builder, live waiting room/quiz/leaderboard, and admin console.
- Designed MongoDB schemas (`User`, `Quiz`, `Question`, `QuizAttempt`, `LiveSession`, `LiveParticipant`) with indexes, virtuals, and relationships.

---

## 2. System Architecture Diagram

```mermaid
flowchart LR
  Client["React 18 + Vite + Tailwind CSS"] -->|REST API / Axios| API["Node.js + Express.js"]
  Client -->|WebSocket / Socket.IO Client| WS["Socket.IO Server"]
  API --> Controllers["Controllers & Joi Validators"]
  WS --> LiveEngine["Live Timer & Leaderboard Engine"]
  Controllers --> ODM["Mongoose ODM"]
  LiveEngine --> ODM
  ODM --> DB[("MongoDB")]
```

---

## 3. Database Entity-Relationship Diagram

```mermaid
erDiagram
  User ||--o{ Quiz : creates
  User ||--o{ QuizAttempt : attempts
  User ||--o{ LiveSession : hosts
  User ||--o{ LiveParticipant : joins
  Quiz ||--|{ Question : contains
  Quiz ||--o{ QuizAttempt : receives
  Quiz ||--o{ LiveSession : powers
  LiveSession ||--o{ LiveParticipant : has
```

---

## 4. User Flow Diagram

```mermaid
flowchart TD
  Start([Landing Page]) --> Auth{Role?}
  Auth -->|Student| SD[Student Dashboard]
  SD --> Explore[Explore Quizzes] --> Detail[Quiz Detail] --> Attempt[Timed Attempt] --> Result[Instant Result & Review]
  Auth -->|Host| HD[Host Dashboard]
  HD --> Create[Create Quiz & MCQs] --> Publish[Publish Quiz] --> HostLive[Create Live Session / 6-digit PIN]
  HostLive --> Waiting[Waiting Room] --> LiveQuiz[Live Quiz + Controls] --> LiveRes[Final Leaderboard]
  Start -->|Guest / Student via PIN| Join["/live/join/:pin"] --> Waiting
  Auth -->|Admin| AD[Admin Dashboard] --> AdminOps[Host Mgmt / Users / Stats / Live Sessions]
```

---

## 5. Milestones Completed & Expected Outcomes
- ✅ SRS document ([SRS_DOCUMENT.md](./SRS_DOCUMENT.md)) finalized.
- ✅ Complete UI route hierarchy and reusable component architecture planned.
- ✅ Normalized MongoDB schemas with indexing and referential integrity designed.
