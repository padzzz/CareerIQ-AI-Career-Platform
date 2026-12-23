# CareerIQ – AI-Powered Career Intelligence Assistant

CareerIQ is an AI-powered career intelligence platform that helps users understand their resume, identify skill gaps, evaluate resume compatibility with job descriptions, explore relevant career roles, and prepare for interviews.

The application uses Google's Gemini AI model to provide resume insights, career recommendations, interview practice, and conversational career guidance.

## Features

### 1. Resume Analysis
- Upload resumes in PDF, DOC, and DOCX formats.
- Extract text from uploaded documents.
- Identify technical skills and strengths.
- Highlight missing or recommended skills.
- Generate career recommendations and improvement suggestions.

### 2. ATS Resume Evaluation
- Evaluate resume compatibility against a target job role.
- Optionally provide a job description for comparison.
- Display an estimated ATS score.
- Identify matched and missing keywords.
- Provide resume improvement suggestions.

### 3. AI Job Matching
- Generate relevant entry-level job-role recommendations based on resume skills.
- Display estimated skill-match percentages.
- Show required skills and reasons for each recommendation.
- Provide links to search for matching roles on LinkedIn.

*Note: Job matching generates suggested job roles. It does not represent verified live vacancies.*

### 4. Skill Gap Analysis
- Identify skills that may need improvement.
- Display recommendations based on resume analysis.

### 5. Interview Preparation
- Generate technical interview questions based on skills and career interests.
- Allow users to submit answers.
- Evaluate answers using AI.
- Display scores, feedback, strengths, improvement areas, and sample answers.

### 6. Job Application Tracker
- Add job applications with company, role, date, and status.
- Update application status.
- Delete applications.
- View application statistics.

### 7. CareerIQ AI Chat Assistant
- Ask career-related questions through a conversational interface.
- Provide resume text, identified skills, career recommendations, and job description as context.
- Maintain recent conversation history during chat requests.

### 8. Career Dashboard
- Display resume analysis, ATS score, job matching, and skill-gap statistics.
- Show a career journey section.
- Display an overall progress indicator.

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React.js |
| Build Tool | Vite |
| Programming Language | JavaScript |
| Styling | CSS |
| Backend | Node.js, Express.js |
| AI Model | Google Gemini 2.5 Flash |
| AI SDK | Google GenAI SDK |
| File Upload | Multer |
| PDF Extraction | pdf-parse |
| DOCX Extraction | Mammoth |
| DOC Extraction | word-extractor |
| Configuration | dotenv |
| Application Storage | Local JSON file |

## Project Architecture

CareerIQ follows a frontend-backend architecture.

```text
                User
                 |
                 v
        React + Vite Frontend
                 |
          REST API Requests
                 |
                 v
        Node.js + Express API
                 |
        +--------+---------+
        |                  |
        v                  v
   Resume Processing   Application Tracker
        |                  |
        v                  v
  Text Extraction      applications.json
        |
        v
  Gemini 2.5 Flash API
        |
        v
  AI-Generated Results
        |
        v
  React Dashboard
```

## Project Structure

```text
fde-padma-k-b21caf36/
|
|-- client/
|   |-- src/
|   |   |-- App.jsx
|   |   |-- App.css
|   |
|   |-- package.json
|
|-- server/
|   |-- server.js
|   |-- package.json
|   |-- applications.json
|   |-- uploads/
|
|-- README.md
```

## Installation and Setup

### Prerequisites

- Node.js and npm
- Google Gemini API key
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/NP-Assignments-Labs/fde-padma-k-b21caf36.git
cd fde-padma-k-b21caf36
```

### 2. Configure the Backend

```bash
cd server
npm install
```

Create a `.env` file inside the `server` folder:

```env
PORT=5000
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-2.5-flash
```

Start the backend:

```bash
npm start
```

The backend runs at:

`http://localhost:5000`

### 3. Configure the Frontend

Open a second terminal:

```bash
cd client
npm install
npm run dev
```

The Vite development server will provide a local URL, usually:

`http://localhost:5173`

Keep both frontend and backend servers running while using the application.

## AI / LLM Approach and Technical Decisions

### LLM Selection

CareerIQ uses Google's Gemini 2.5 Flash model through the Google GenAI SDK.

It was selected for its ability to process contextual prompts and generate structured responses for resume analysis, job matching, ATS evaluation, interview preparation, and career conversations.

### Embedding Model

No embedding model is currently implemented. The application uses extracted resume text and other relevant information directly as prompt context.

### Vector Database

No vector database is currently implemented. The current version does not store or retrieve vector embeddings.

### RAG Approach

A dedicated Retrieval-Augmented Generation (RAG) pipeline is not implemented in the current version.

Instead, CareerIQ uses a direct context-based LLM approach:
- Extract relevant text from uploaded resumes.
- Pass resume information and user-provided job descriptions to the AI.
- Include skills, career recommendations, and recent chat history where relevant.
- Generate responses using task-specific prompts.

### Orchestration Framework

The application uses direct Google GenAI SDK calls from the Express backend. Frameworks such as LangChain and LlamaIndex are not currently used.

### Prompt and Context Management

Separate prompts are used for:
- Resume analysis
- Job-role matching
- ATS evaluation
- Interview question generation
- Interview answer evaluation
- CareerIQ chatbot responses

Context is limited to relevant resume text, skills, career recommendations, job descriptions, and recent conversation history to keep requests focused.

### Guardrails and Validation

- Accept only PDF, DOC, and DOCX resume formats.
- Limit uploaded resume size to 5 MB.
- Validate required request fields and input lengths.
- Request structured JSON responses from the AI model.
- Validate important response fields before returning results.
- Include prompt instructions to avoid inventing qualifications or guaranteeing job selection.
- Treat uploaded resume and job-description content as data rather than instructions.

These are basic application-level safeguards, not a complete production security system.

### AI Response Quality and Error Handling

- Parse AI responses as JSON.
- Validate expected response structures.
- Retry certain temporary Gemini API errors.
- Display error messages when requests fail.
- Use estimated scores and recommendations rather than presenting AI evaluations as guaranteed outcomes.

### Observability

The current implementation uses basic server-side console logging and error messages. Centralized logging, distributed tracing, and monitoring dashboards are not yet implemented.

## Key Technical Decisions

1. **React and Vite:** Used to build a responsive and interactive frontend with a fast development workflow.
2. **Express REST API:** Used to separate frontend interactions from backend processing.
3. **Gemini 2.5 Flash:** Used for AI-powered analysis and conversational responses.
4. **Document extraction libraries:** Used to support multiple resume formats.
5. **JSON response format:** Used to make AI-generated results easier to validate and display.
6. **Temporary file handling:** Uploaded resume files are processed on the backend and cleaned up after processing.
7. **Local JSON application storage:** Used for the current job application tracker implementation.

## Engineering Standards

### Implemented
- Environment variables for sensitive API configuration.
- Input validation and file type restrictions.
- Temporary upload cleanup.
- Error handling for API requests.
- Basic retry handling for temporary AI service failures.
- Separation between frontend and backend responsibilities.

### Not Yet Implemented
- Automated unit and integration tests.
- User authentication and authorization.
- Rate limiting and advanced abuse protection.
- A production database for application records.
- Centralized monitoring and structured logging.
- Automated CI/CD pipelines.

## Productionisation and Cloud Deployment

To prepare CareerIQ for production, the following improvements would be required:

### Infrastructure
- Deploy the React frontend using a suitable hosting service.
- Deploy the Express backend using a managed application or container service.
- Use HTTPS and secure domain configuration.
- Configure environment-specific API URLs.

### Cloud Platform Options
The application could be deployed using:
- AWS: S3 and CloudFront for frontend hosting, with an appropriate backend hosting service.
- Google Cloud: Cloud Run and Cloud Storage.
- Azure: Azure App Service and Azure Blob Storage.
- Cloudflare: Cloudflare Pages and an appropriate backend hosting solution.

### Data and File Storage
- Replace local JSON storage with PostgreSQL or another managed database.
- Use secure cloud object storage for uploaded resumes.
- Define file retention and deletion policies.
- Add database backups and recovery procedures.

### Security
- Implement authentication and role-based authorization.
- Add API rate limiting.
- Validate uploaded files and scan for malicious content.
- Store API keys in a cloud secrets manager.
- Apply secure CORS and HTTP security configurations.
- Protect personal resume information with appropriate access controls.

### Scalability and Monitoring
- Add structured logging, metrics, and distributed tracing.
- Configure health checks and alerting.
- Add automated testing and CI/CD.
- Consider background jobs for lengthy AI processing.
- Monitor AI API usage, latency, and failures.

These are proposed production improvements; they are not all implemented in the current assessment version.

## Use of AI Tools During Development

AI assistance was used as a development aid for understanding implementation requirements, exploring code solutions, debugging issues, and improving documentation.

The application logic, feature integration, testing, and final implementation were reviewed during development.

*Please edit this section to accurately describe the AI tools you personally used and the specific ways you used them.*

## What I Would Improve With More Time

- Implement a proper RAG pipeline with embeddings and a vector database.
- Add user authentication and individual user accounts.
- Replace local JSON storage with a production database.
- Add automated tests for frontend and backend functionality.
- Improve resume parsing and support more document formats.
- Add more detailed progress tracking and analytics.
- Improve monitoring, security, and cloud deployment readiness.

## Limitations

- AI-generated scores and recommendations are estimates and may not match employer evaluation systems.
- Job-role recommendations are not verified live job vacancies.
- The current application uses local JSON storage for job application records.
- The current implementation does not include authentication or a dedicated RAG pipeline.
- A valid Gemini API key and internet connectivity are required for AI features.

## Author

**Padma K.**

GitHub: https://github.com/padzzz
live link :https://career-iq-ai-career-platform.vercel.app/?utm_source
project demo:https://drive.google.com/file/d/1z7UStOv7BPHB1Jk3zZ6ee1u-JQ2SHqP7/view?usp=drivesdk
---

CareerIQ – AI-Powered Career Intelligence Assistant
