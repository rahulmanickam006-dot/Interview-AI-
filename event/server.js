// server.js - Express Backend for AI Technical Interviewer
require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");
const { ROLES } = require("./rolesData");
const { 
  generateFirstQuestion, 
  evaluateCandidateAnswer, 
  clarifyTechnicalQuestion 
} = require("./aiService");

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// In-memory session store (can be extended to Redis/Database)
const sessions = new Map();

/**
 * Health check endpoint
 */
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    rolesAvailable: ROLES.length,
    geminiKeyConfigured: Boolean(process.env.GEMINI_API_KEY)
  });
});

/**
 * Get available roles list
 */
app.get("/api/roles", (req, res) => {
  res.json({
    success: true,
    roles: ROLES
  });
});

/**
 * Start Interview: generates the first technical question
 */
app.post("/api/interview/start", async (req, res) => {
  try {
    const { 
      roleId, 
      customRoleTitle, 
      customRoleDetails, 
      seniority = "Senior", 
      focusTopic, 
      candidateName = "Candidate",
      apiKey
    } = req.body;

    const clientApiKey = apiKey || req.headers["x-gemini-api-key"];

    const interviewData = await generateFirstQuestion({
      roleId,
      customRoleTitle,
      customRoleDetails,
      seniority,
      focusTopic,
      candidateName,
      apiKey: clientApiKey
    });

    // Save session in memory
    sessions.set(interviewData.sessionId, {
      ...interviewData,
      createdAt: Date.now(),
      history: [
        {
          type: "interviewer_question",
          questionNumber: 1,
          question: interviewData.question,
          timestamp: Date.now()
        }
      ]
    });

    res.json({
      success: true,
      data: interviewData
    });
  } catch (error) {
    console.error("Error starting interview:", error);
    res.status(500).json({
      success: false,
      error: error.message || "Failed to initiate technical interview"
    });
  }
});

/**
 * Submit Answer & Receive Real-Time Feedback + Follow-up Question
 */
app.post("/api/interview/answer", async (req, res) => {
  try {
    const {
      sessionId,
      roleTitle,
      seniority,
      questionTitle,
      scenario,
      technicalQuestion,
      evaluationPoints = [],
      candidateAnswer,
      apiKey
    } = req.body;

    if (!candidateAnswer || candidateAnswer.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: "Candidate answer cannot be empty."
      });
    }

    const clientApiKey = apiKey || req.headers["x-gemini-api-key"];

    const evaluation = await evaluateCandidateAnswer({
      roleTitle,
      seniority,
      questionTitle,
      scenario,
      technicalQuestion,
      evaluationPoints,
      candidateAnswer,
      apiKey: clientApiKey
    });

    // Record into session history if active session exists
    if (sessionId && sessions.has(sessionId)) {
      const session = sessions.get(sessionId);
      session.history.push({
        type: "candidate_answer",
        answer: candidateAnswer,
        evaluation,
        timestamp: Date.now()
      });
    }

    res.json({
      success: true,
      data: evaluation
    });
  } catch (error) {
    console.error("Error evaluating answer:", error);
    res.status(500).json({
      success: false,
      error: error.message || "Failed to evaluate candidate response"
    });
  }
});

/**
 * Ask clarification question
 */
app.post("/api/interview/clarify", async (req, res) => {
  try {
    const {
      roleTitle,
      interviewerName,
      questionTitle,
      scenario,
      technicalQuestion,
      candidateInquiry,
      apiKey
    } = req.body;

    if (!candidateInquiry || candidateInquiry.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: "Clarification inquiry cannot be empty."
      });
    }

    const clientApiKey = apiKey || req.headers["x-gemini-api-key"];

    const result = await clarifyTechnicalQuestion({
      roleTitle,
      interviewerName,
      questionTitle,
      scenario,
      technicalQuestion,
      candidateInquiry,
      apiKey: clientApiKey
    });

    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    console.error("Error clarifying question:", error);
    res.status(500).json({
      success: false,
      error: error.message || "Failed to process clarification request"
    });
  }
});

// Fallback to index.html for client-side navigation (Express 5 compatible)
app.use((req, res, next) => {
  if (req.method === "GET" && !req.path.startsWith("/api/")) {
    return res.sendFile(path.join(__dirname, "public", "index.html"));
  }
  next();
});

// Start listening
app.listen(PORT, () => {
  console.log(`🚀 AI Technical Interviewer Server running at: http://localhost:${PORT}`);
});
