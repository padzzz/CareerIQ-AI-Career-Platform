
const express = require("express");
const cors = require("cors");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const pdfParse = require("pdf-parse");
const mammoth = require("mammoth");
const WordExtractor = require("word-extractor");

require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 5000;

// Gemini configuration
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";

app.use(cors());
app.use(express.json());

// Gemini AI helper with retry
async function generateAIResponse(prompt, temperature = 0.2) {
  if (!GEMINI_API_KEY) {
    throw new Error("Gemini API key is missing. Please check your .env file.");
  }

  const { GoogleGenAI } = await import("@google/genai");

  const ai = new GoogleGenAI({
    apiKey: GEMINI_API_KEY,
  });

  const maxAttempts = 3;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          temperature,
        },
      });

      if (!response.text) {
        throw new Error("Gemini returned an empty response.");
      }

      return JSON.parse(response.text);

    } catch (error) {
      console.error(
        `Gemini attempt ${attempt}/${maxAttempts} failed:`,
        error.message
      );

      const errorMessage = String(error.message || "").toLowerCase();
      const errorStatus = String(error.status || error.code || "");

      const temporaryError =
        errorStatus.includes("503") ||
        errorStatus.includes("429") ||
        errorStatus.includes("500") ||
        errorMessage.includes("503") ||
        errorMessage.includes("429") ||
        errorMessage.includes("500") ||
        errorMessage.includes("high demand") ||
        errorMessage.includes("unavailable") ||
        errorMessage.includes("resource exhausted") ||
        errorMessage.includes("overloaded") ||
        errorMessage.includes("temporarily");

      if (!temporaryError || attempt === maxAttempts) {
        throw error;
      }

      console.log(`Retrying Gemini in ${attempt * 2000} ms...`);

      await new Promise((resolve) =>
        setTimeout(resolve, attempt * 2000)
      );
    }
  }

  throw new Error("AI service is temporarily unavailable.");
}

// Create uploads folder
const uploadDir = path.join(__dirname, "uploads");

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// File storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },

  filename: (req, file, cb) => {
    const uniqueName =
      Date.now() + "-" + Math.round(Math.random() * 1e9);

    cb(
      null,
      uniqueName + path.extname(file.originalname).toLowerCase()
    );
  },
});

// Supported file types
const fileFilter = (req, file, cb) => {
  const allowedTypes = [
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ];

  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error("Only PDF, DOC and DOCX files are allowed."));
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
});

// Extract resume text
async function extractResumeText(file) {
  const extension = path.extname(file.originalname).toLowerCase();

  if (extension === ".pdf") {
    const buffer = fs.readFileSync(file.path);
    const result = await pdfParse(buffer);
    return result.text;
  }

  if (extension === ".docx") {
    const result = await mammoth.extractRawText({
      path: file.path,
    });

    return result.value;
  }

  if (extension === ".doc") {
    const extractor = new WordExtractor();
    const document = await extractor.extract(file.path);

    return document.getBody();
  }

  throw new Error("Unsupported resume format.");
}

// Resume Analysis
async function analyzeResume(resumeText) {
  const prompt = `
You are an expert AI resume analyst and career advisor.

Analyze the actual resume content provided below.

Identify:

1. Technical and soft skills actually present.
2. Candidate's genuine strengths.
3. Suitable career roles based on education, projects and skills.
4. Missing skills relevant to suitable career roles.
5. Practical skill improvement suggestions.
6. Resume improvement suggestions.

Important instructions:

- Support all career domains including IT, Data Analytics,
  Finance, Marketing, HR, Design, Testing and other fields.
- Recommend roles based on actual resume content.
- Do not recommend every role to every candidate.
- Do not invent qualifications, skills or experience.
- Do not treat a skill as missing without considering
  the candidate's actual career goals.
- Give practical and realistic recommendations.
- Return only valid JSON.

Return JSON using exactly these fields:

{
  "skills": ["identified skills"],
  "strengths": ["candidate strengths"],
  "missingSkills": ["skills to improve for suitable roles"],
  "suggestions": ["actionable resume and career suggestions"],
  "careerRecommendations": ["recommended career roles"],
  "analysisType": "Gemini AI-powered resume analysis"
}

RESUME CONTENT:

${resumeText.slice(0, 25000)}
`;

  const result = await generateAIResponse(prompt, 0.2);

  return {
    skills: Array.isArray(result.skills) ? result.skills : [],
    strengths: Array.isArray(result.strengths) ? result.strengths : [],
    missingSkills: Array.isArray(result.missingSkills)
      ? result.missingSkills
      : [],
    suggestions: Array.isArray(result.suggestions)
      ? result.suggestions
      : [],
    careerRecommendations: Array.isArray(result.careerRecommendations)
      ? result.careerRecommendations
      : [],
    analysisType: "Gemini AI-powered resume analysis",
  };
}

// JOB APPLICATION TRACKER

const applicationsFile = path.join(__dirname, "applications.json");

// Create application storage file if it does not exist
if (!fs.existsSync(applicationsFile)) {
  fs.writeFileSync(applicationsFile, JSON.stringify([], null, 2));
}

// Read applications
function readApplications() {
  try {
    return JSON.parse(fs.readFileSync(applicationsFile, "utf8"));
  } catch (error) {
    return [];
  }
}

// Save applications
function saveApplications(applications) {
  fs.writeFileSync(
    applicationsFile,
    JSON.stringify(applications, null, 2)
  );
}

// GET all applications
app.get("/api/applications", (req, res) => {
  try {
    const applications = readApplications();

    res.json({
      applications
    });
  } catch (error) {
    res.status(500).json({
      message: "Unable to fetch applications."
    });
  }
});

// ADD application
app.post("/api/applications", (req, res) => {
  try {
    const { company, role, appliedDate, status } = req.body;

    if (!company?.trim() || !role?.trim() || !appliedDate) {
      return res.status(400).json({
        message: "Company, job role and applied date are required."
      });
    }

    const allowedStatuses = [
      "Applied",
      "Interview Scheduled",
      "Selected",
      "Rejected"
    ];

    const applicationStatus = status || "Applied";

    if (!allowedStatuses.includes(applicationStatus)) {
      return res.status(400).json({
        message: "Invalid application status."
      });
    }

    const applications = readApplications();

    const newApplication = {
      id: Date.now().toString(),
      company: company.trim(),
      role: role.trim(),
      appliedDate,
      status: applicationStatus,
      createdAt: new Date().toISOString()
    };

    applications.push(newApplication);
    saveApplications(applications);

    res.status(201).json({
      message: "Job application added successfully!",
      application: newApplication
    });

  } catch (error) {
    res.status(500).json({
      message: "Unable to add application."
    });
  }
});

// UPDATE application
app.put("/api/applications/:id", (req, res) => {
  try {
    const { company, role, appliedDate, status } = req.body;

    const allowedStatuses = [
      "Applied",
      "Interview Scheduled",
      "Selected",
      "Rejected"
    ];

    if (
      !company?.trim() ||
      !role?.trim() ||
      !appliedDate ||
      !allowedStatuses.includes(status)
    ) {
      return res.status(400).json({
        message: "Please provide valid application details."
      });
    }

    const applications = readApplications();

    const index = applications.findIndex(
      (item) => item.id === req.params.id
    );

    if (index === -1) {
      return res.status(404).json({
        message: "Application not found."
      });
    }

    applications[index] = {
      ...applications[index],
      company: company.trim(),
      role: role.trim(),
      appliedDate,
      status
    };

    saveApplications(applications);

    res.json({
      message: "Application updated successfully!",
      application: applications[index]
    });

  } catch (error) {
    res.status(500).json({
      message: "Unable to update application."
    });
  }
});

// DELETE application
app.delete("/api/applications/:id", (req, res) => {
  try {
    const applications = readApplications();

    const updatedApplications = applications.filter(
      (item) => item.id !== req.params.id
    );

    if (updatedApplications.length === applications.length) {
      return res.status(404).json({
        message: "Application not found."
      });
    }

    saveApplications(updatedApplications);

    res.json({
      message: "Application deleted successfully!"
    });

  } catch (error) {
    res.status(500).json({
      message: "Unable to delete application."
    });
  }
});

// Home route
app.get("/", (req, res) => {
  res.json({
    message: "CareerIQ API is running successfully!",
  });
});

// Health check
app.get("/api/health", (req, res) => {
  res.json({
    status: "OK",
    message: "Backend is healthy",
  });
});

// Resume upload and analysis
app.post(
  "/api/resume/upload",
  upload.single("resume"),
  async (req, res) => {
    if (!req.file) {
      return res.status(400).json({
        message: "Please upload a resume.",
      });
    }

    try {
      const resumeText = await extractResumeText(req.file);

      if (!resumeText || !resumeText.trim()) {
        return res.status(400).json({
          message:
            "Could not extract text. Please upload a text-based resume.",
        });
      }

      const analysis = await analyzeResume(resumeText);

      return res.status(200).json({
        message: "Resume uploaded and analyzed successfully!",
        file: {
          originalName: req.file.originalname,
          size: req.file.size,
        },

        // Send extracted resume text to frontend for AI chat
        resumeText: resumeText.slice(0, 12000),

        analysis,
      });

    } catch (error) {
      console.error("Resume analysis error:", error);

      return res.status(500).json({
        message: error.message || "Unable to analyze resume. Please try again.",
      });

    } finally {
      if (req.file) {
        fs.unlink(req.file.path, (error) => {
          if (error) {
            console.error("Temporary file cleanup failed:", error.message);
          }
        });
      }
    }
  }
);

// Job Matching API
app.post("/api/jobs/match", async (req, res) => {
  try {
    const { skills, careerRecommendations } = req.body;

    if (!GEMINI_API_KEY) {
      return res.status(500).json({
        message: "Gemini API key is missing.",
      });
    }

    if (!Array.isArray(skills) || skills.length === 0) {
      return res.status(400).json({
        message: "Please analyze your resume first.",
      });
    }

    const prompt = `
You are an expert career and job matching assistant.

Based on these actual candidate skills:
${JSON.stringify(skills)}

Career recommendations:
${JSON.stringify(careerRecommendations || [])}

Suggest 5 suitable entry-level job roles.

Return only valid JSON in this format:

{
  "jobs": [
    {
      "title": "Job title",
      "matchPercentage": 90,
      "reason": "Why this role matches the candidate",
      "requiredSkills": ["skill1", "skill2"],
      "searchQuery": "Job title fresher jobs"
    }
  ]
}

Rules:
- Recommend realistic roles based on actual skills.
- Focus on fresher and entry-level opportunities.
- Do not invent actual company vacancies.
- Match percentage is an estimated skill match, not a hiring probability.
- Return exactly 5 roles.
`;

    const result = await generateAIResponse(prompt, 0.2);

    if (!Array.isArray(result.jobs) || result.jobs.length === 0) {
      throw new Error("AI could not generate job recommendations. Please try again.");
    }

    return res.json({
      message: "Job matching completed successfully!",
      jobs: result.jobs,
    });

  } catch (error) {
    console.error("Job matching error:", error);

    const errorMessage = String(error.message || "").toLowerCase();

    const isTemporary =
      errorMessage.includes("503") ||
      errorMessage.includes("429") ||
      errorMessage.includes("high demand") ||
      errorMessage.includes("unavailable") ||
      errorMessage.includes("resource exhausted") ||
      errorMessage.includes("overloaded") ||
      errorMessage.includes("temporarily");

    return res.status(isTemporary ? 503 : 500).json({
      message: isTemporary
        ? "AI service is currently busy. Please try Job Matching again in a few moments."
        : error.message || "Unable to match jobs.",
    });
  }
});

// INTERVIEW PREPARATION - GENERATE QUESTIONS
app.post("/api/interview/questions", async (req, res) => {
  try {
    const { skills, careerRecommendations } = req.body;

    if (!GEMINI_API_KEY) {
      return res.status(500).json({
        message: "Gemini API key is missing.",
      });
    }

    if (!Array.isArray(skills) || skills.length === 0) {
      return res.status(400).json({
        message: "Please provide your skills.",
      });
    }

    const prompt = `
You are an experienced technical interviewer.

Generate exactly 5 beginner-level technical interview questions
for a fresher based on these skills:
${skills.join(", ")}

Career interests:
${JSON.stringify(careerRecommendations || [])}

Return ONLY valid JSON in this format:
{
  "questions": [
    {
      "question": "Question text",
      "topic": "Topic name",
      "difficulty": "Easy"
    }
  ]
}
`;

    const result = await generateAIResponse(prompt, 0.5);

    res.json({
      message: "Interview questions generated successfully!",
      questions: result.questions || [],
    });

  } catch (error) {
    console.error("Interview questions error:", error);

    res.status(500).json({
      message: error.message || "Failed to generate interview questions.",
    });
  }
});

// INTERVIEW PREPARATION - EVALUATE ANSWER
app.post("/api/interview/evaluate", async (req, res) => {
  try {
    const { question, answer, skills } = req.body;

    if (!GEMINI_API_KEY) {
      return res.status(500).json({
        message: "Gemini API key is missing.",
      });
    }

    if (!question || !answer || !answer.trim()) {
      return res.status(400).json({
        message: "Question and answer are required.",
      });
    }

    const prompt = `
You are a friendly technical interview evaluator.

Evaluate this fresher's interview answer.

Question:
${question}

Candidate's answer:
${answer}

Candidate's skills:
${JSON.stringify(skills || [])}

Give constructive and beginner-friendly feedback.
Score the answer from 0 to 10.

Return ONLY valid JSON in this format:
{
  "score": 7,
  "feedback": "Overall feedback",
  "strengths": ["Strength 1", "Strength 2"],
  "improvements": ["Improvement 1", "Improvement 2"],
  "sampleAnswer": "A clear sample answer"
}
`;

    const result = await generateAIResponse(prompt, 0.3);

    res.json({
      message: "Answer evaluated successfully!",
      evaluation: result,
    });

  } catch (error) {
    console.error("Interview evaluation error:", error);

    res.status(500).json({
      message: error.message || "Failed to evaluate interview answer.",
    });
  }
});

// ATS RESUME SCORE API
app.post(
  "/api/resume/ats-score",
  upload.single("resume"),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          message: "Please upload a resume."
        });
      }

      const { jobDescription, targetRole } = req.body;

      const resumeText = await extractResumeText(req.file);

      if (!resumeText || !resumeText.trim()) {
        return res.status(400).json({
          message: "Could not extract resume text."
        });
      }

      const prompt = `
You are an expert Applicant Tracking System (ATS) resume evaluator.

Analyze the following resume carefully.

Target Job Role:
${targetRole || "Not specified"}

Job Description:
${jobDescription || "Not provided. Evaluate general resume quality."}

Resume Content:
${resumeText.slice(0, 25000)}

Evaluate these areas:
1. Skills relevance.
2. Relevant keywords.
3. Education and qualifications.
4. Work experience or projects.
5. Resume structure and readability.
6. Relevance to the target job.

Calculate an estimated ATS compatibility score from 0 to 100.

Return ONLY valid JSON in this exact format:

{
  "atsScore": 75,
  "scoreLabel": "Good",
  "matchedKeywords": ["JavaScript", "React"],
  "missingKeywords": ["SQL", "Python"],
  "skillsMatch": 80,
  "strengths": ["Relevant technical skills"],
  "improvements": ["Add relevant project details"],
  "summary": "Resume evaluation summary"
}

Important:
- Never invent candidate skills or qualifications.
- Only identify keywords actually relevant to the target role.
- Do not assume missing information is automatically a weakness.
- Give realistic scores.
- skillsMatch must be between 0 and 100.
- atsScore must be an integer between 0 and 100.
- Return valid JSON only.
`;

      const result = await generateAIResponse(prompt, 0.2);

      return res.status(200).json({
        message: "ATS resume evaluation completed successfully!",
        atsResult: {
          atsScore: Math.max(0, Math.min(100, Number(result.atsScore) || 0)),
          scoreLabel: result.scoreLabel || "Evaluated",
          matchedKeywords: Array.isArray(result.matchedKeywords)
            ? result.matchedKeywords : [],
          missingKeywords: Array.isArray(result.missingKeywords)
            ? result.missingKeywords : [],
          skillsMatch: Math.max(0, Math.min(100, Number(result.skillsMatch) || 0)),
          strengths: Array.isArray(result.strengths)
            ? result.strengths : [],
          improvements: Array.isArray(result.improvements)
            ? result.improvements : [],
          summary: result.summary || ""
        }
      });

    } catch (error) {
      console.error("ATS evaluation error:", error);

      return res.status(500).json({
        message: error.message || "Unable to evaluate ATS score."
      });

    } finally {
      if (req.file) {
        fs.unlink(req.file.path, (error) => {
          if (error) {
            console.error("ATS temporary file cleanup failed:", error.message);
          }
        });
      }
    }
  }
);

// CAREERIQ CONVERSATIONAL AI CHAT API

app.post("/api/chat", async (req, res) => {
  try {
    const {
      message,
      resumeText,
      skills,
      careerRecommendations,
      jobDescription,
      history
    } = req.body;

    if (!message || typeof message !== "string" || !message.trim()) {
      return res.status(400).json({
        message: "Please enter your question."
      });
    }

    if (message.length > 2000) {
      return res.status(400).json({
        message: "Your question is too long. Maximum 2000 characters."
      });
    }

    const safeSkills = Array.isArray(skills) ? skills.slice(0, 50) : [];
    const safeRoles = Array.isArray(careerRecommendations)
      ? careerRecommendations.slice(0, 20)
      : [];

    const safeHistory = Array.isArray(history)
      ? history.slice(-8).map(item => ({
          role: item.role === "assistant" ? "AI Assistant" : "User",
          content: String(item.content || "").slice(0, 1000)
        }))
      : [];

   
const prompt = `
You are CareerIQ, a friendly and accurate AI career assistant.

USER MESSAGE:
${message.trim()}

RESUME:
${String(resumeText || "No resume uploaded yet.").slice(0, 12000)}

SKILLS:
${JSON.stringify(safeSkills)}

CAREER RECOMMENDATIONS:
${JSON.stringify(safeRoles)}

JOB DESCRIPTION:
${String(jobDescription || "No job description provided.").slice(0, 5000)}

RECENT CHAT HISTORY:
${JSON.stringify(safeHistory)}

INSTRUCTIONS:

1. Answer career-related questions clearly and in beginner-friendly language.
2. Use the resume, skills, and chat history as context.
3. Never invent skills, projects, qualifications, or experience.
4. If the user asks about missing skills, compare their existing skills with the requested job role.
5. If the user asks for interview practice or submits an interview answer, evaluate it honestly.
6. Use recent chat history to identify the interview question when the user's latest message is an answer to a previous question.
7. For interview answer evaluation, include:
   - Score out of 10
   - Overall feedback
   - What the answer got right
   - Missing concepts or mistakes
   - Improved sample answer
   - Suggestions to improve
8. Do not give high scores just to encourage the user. Evaluate technical accuracy.
9. If the interview question is unclear, ask the user which question they are answering.
10. For normal career questions, respond conversationally without forcing an interview evaluation.

Keep your response clear, practical, and supportive.

Return ONLY valid JSON:
{
  "reply": "Your helpful career guidance response"
}
`;

    const result = await generateAIResponse(prompt, 0.5);

    if (!result.reply || typeof result.reply !== "string") {
      throw new Error("AI returned an invalid response.");
    }

    return res.status(200).json({
      message: "Career assistant response generated successfully!",
      reply: result.reply
    });

  } catch (error) {
    console.error("Career assistant error:", error);

    return res.status(500).json({
      message: "Career assistant is temporarily unavailable. Please try again."
    });
  }
});

// Global error handling
app.use((err, req, res, next) => {
  console.error("Server error:", err.message);

  res.status(400).json({
    message: err.message || "Something went wrong.",
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`CareerIQ server running on port ${PORT}`);
  console.log("AI Provider: Google Gemini");
  console.log(`AI Model: ${GEMINI_MODEL}`);
});
