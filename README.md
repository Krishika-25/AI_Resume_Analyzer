# AI Resume Analyzer

An AI-powered full-stack web application that analyzes resumes, calculates ATS scores, extracts candidate information, and provides intelligent improvement suggestions using Google's Gemini API.

---
<img width="1917" height="865" alt="image" src="https://github.com/user-attachments/assets/8bd91060-2000-4515-a256-8c49d928f28f" />
<img width="1897" height="870" alt="image" src="https://github.com/user-attachments/assets/2f0fdda4-1e42-481b-ae1b-c66c1eaa8796" />

## Features

- User Authentication (JWT)
- Secure Login & Registration
- Resume Upload (PDF)
- Automatic Resume Parsing
- Skill Extraction
- Education & Experience Detection
- Project Extraction
- ATS Score Generation
- Resume Completeness Score
- AI-powered Resume Review
- Personalized Improvement Suggestions
- Suggested Job Roles
- Recommended Certifications
- Resume Dashboard
- Analysis History
- Responsive UI

---

## Tech Stack

### Frontend

- React
- Vite
- Tailwind CSS
- Axios
- React Router

### Backend

- Node.js
- Express.js
- MongoDB Atlas
- Mongoose
- JWT Authentication
- Multer
- PDF Parse

### AI

- Google Gemini API

---

## Project Structure

```
client/
server/
```

---

## Installation

Clone the repository

```bash
git clone https://github.com/Krishika-25/AI_Resume_Analyzer
```

Install frontend

```bash
cd client
npm install
npm run dev
```

Install backend

```bash
cd server
npm install
npm run dev
```

---

## Environment Variables

Create

```
server/.env
```

using

```
server/.env.example
```

Required variables

```
PORT
MONGO_URI
JWT_SECRET
GEMINI_API_KEY
CLIENT_URL
```

---

## API Endpoints

### Authentication

- POST /api/auth/register
- POST /api/auth/login
- GET /api/auth/me

### Resume

- POST /api/resumes/upload
- GET /api/resumes
- GET /api/resumes/:id

### Analysis

- POST /api/analysis/:resumeId
- GET /api/analysis
- GET /api/analysis/:resumeId

---

## Future Improvements

- Resume Versioning
- Multiple Resume Templates
- Job Description Matching
- Interview Question Generator
- Cover Letter Generator
- AI Chat Assistant
- Resume Keyword Optimizer
