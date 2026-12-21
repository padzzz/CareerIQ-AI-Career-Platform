# CareerIQ – AI-Powered Career Guidance Platform

CareerIQ is a full-stack web application designed to help students and job seekers improve their career opportunities using AI-powered tools.

The platform provides resume analysis, ATS score checking, job recommendations, and an AI career assistant in one place.

## 🚀 Features

- **Resume Upload:** Upload your resume for analysis.
- **AI Resume Analysis:** Get insights and suggestions to improve your resume.
- **ATS Score Checker:** Evaluate your resume for ATS compatibility.
- **Job Recommendations:** Discover relevant job opportunities based on your profile.
- **AI Career Assistant:** Interact with an AI chatbot for career-related guidance.
- **Career Tracking:** Manage and track your career development journey.

## 🛠️ Tech Stack

### Frontend
- React.js
- JavaScript
- HTML5
- CSS3
- Vite

### Backend
- Node.js
- Express.js
- REST API

### AI Integration
- Google Gemini API

## 📁 Project Structure

```text
CareerIQ/
├── client/
│   ├── public/
│   ├── src/
│   ├── package.json
│   └── index.html
│
├── server/
│   ├── server.js
│   ├── package.json
│   └── .env.example
│
└── README.md
```

## ⚙️ Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/NP-Assignments-Labs/fde-padma-k-b21caf36.git
cd fde-padma-k-b21caf36
```

### 2. Setup Backend

```bash
cd server
npm install
```

Create a `.env` file and configure the required environment variables.

```env
PORT=5000
GEMINI_API_KEY=your_api_key
```

Start the backend:

```bash
npm start
```

### 3. Setup Frontend

Open another terminal:

```bash
cd client
npm install
npm run dev
```

Open the local URL displayed by Vite in your browser.

## 🔐 Environment Variables

Keep API keys and sensitive credentials inside the `.env` file.

Never upload your actual `.env` file to GitHub.

## 👩‍💻 Developer

**Padma K.**

B.E. Computer Science and Engineering

GitHub: https://github.com/padzzz

## 📌 Project Status

Developed as a full-stack AI-powered career guidance project.

