# EduRights — Setup Guide

## Prerequisites
- Node.js (v18+)
- A MongoDB Atlas connection string (get from Chinmay)

## Backend Setup
```
cd backend
npm install
cp .env.example .env   # fill in MONGO_URI, JWT_SECRET
npm run dev
```
Runs on http://localhost:5000 — check http://localhost:5000/api/health

## Frontend Setup
```
cd frontend
npm install
cp .env.example .env
npm run dev
```
Runs on http://localhost:5173

## Branching
- Never push to `main` directly.
- Branch naming: `feature/<yourname>-<short-task>` e.g. `feature/aditya-modules-api`
- Open a PR, get one review, then merge.

## API Endpoint Log
As you finish an endpoint, add a line here so the frontend team isn't guessing:
GET  /api/modules                              all topics with story cards, public
GET  /api/modules/:idOrKey                     one topic, e.g. education, public
GET  /api/modules/:topicKey/:slug              one story, public
GET  /api/quizzes/:moduleId/:storySlug         questions without answers, public
POST /api/quizzes/:moduleId/:storySlug/answer  feedback for one question, login needed
POST /api/quizzes/:moduleId/:storySlug/submit  score and points: the first completion pays in full, a replay pays only the improvement, login needed
