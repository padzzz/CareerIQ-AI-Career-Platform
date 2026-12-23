
import { useState, useEffect } from 'react'
import './App.css'

const API = import.meta.env.VITE_API_URL ||'http://localhost:5000/api'

function App() {
  const [resume, setResume] = useState(null)
  const [resumeForATS, setResumeForATS] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [message, setMessage] = useState('')
  const [messageType, setMessageType] = useState('')
  const [analysis, setAnalysis] = useState(null)
  const [resumeText, setResumeText] = useState('')

  // ATS
  const [targetRole, setTargetRole] = useState('')
  const [jobDescription, setJobDescription] = useState('')
  const [atsResult, setAtsResult] = useState(null)
  const [loadingATS, setLoadingATS] = useState(false)
  const [atsMessage, setAtsMessage] = useState('')

  // Job Matching
  const [jobs, setJobs] = useState([])
  const [loadingJobs, setLoadingJobs] = useState(false)
  const [jobMessage, setJobMessage] = useState('')

  // Skills
  const [skillMessage, setSkillMessage] = useState('')

  // Interview
  const [interviewQuestions, setInterviewQuestions] = useState([])
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0)
  const [interviewAnswer, setInterviewAnswer] = useState('')
  const [loadingQuestions, setLoadingQuestions] = useState(false)
  const [evaluating, setEvaluating] = useState(false)
  const [evaluation, setEvaluation] = useState(null)
  const [interviewMessage, setInterviewMessage] = useState('')
  const [interviewCompleted, setInterviewCompleted] = useState(0)

  // Job Application Tracker
  const [applications, setApplications] = useState([])
  const [loadingApplications, setLoadingApplications] = useState(false)
  const [applicationMessage, setApplicationMessage] = useState('')
  const [company, setCompany] = useState('')
  const [jobRole, setJobRole] = useState('')
  const [appliedDate, setAppliedDate] = useState(
    new Date().toISOString().split('T')[0]
  )

  const [applicationStatus, setApplicationStatus] = useState('Applied')

  // CareerIQ AI Chat
  const [chatOpen, setChatOpen] = useState(false)
  const [chatInput, setChatInput] = useState('')
  const [chatMessages, setChatMessages] = useState([])
  const [chatLoading, setChatLoading] = useState(false)
  const [chatError, setChatError] = useState('')

  useEffect(() => {
    fetchApplications()
  }, [])

  const fetchApplications = async () => {
    try {
      setLoadingApplications(true)
      const response = await fetch(`${API}/applications`)
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to fetch applications.')
      }

      setApplications(data.applications || [])
    } catch (error) {
      setApplicationMessage(error.message)
    } finally {
      setLoadingApplications(false)
    }
  }

  // Add Application
  const handleAddApplication = async (e) => {
    e.preventDefault()

    if (!company.trim() || !jobRole.trim() || !appliedDate) {
      setApplicationMessage('Please fill in all application details.')
      return
    }

    try {
      setApplicationMessage('')

      const response = await fetch(`${API}/applications`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          company,
          role: jobRole,
          appliedDate,
          status: applicationStatus,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to add application.')
      }

      setApplications((previous) => [...previous, data.application])
      setCompany('')
      setJobRole('')
      setAppliedDate(new Date().toISOString().split('T')[0])
      setApplicationStatus('Applied')
      setApplicationMessage('Application added successfully!')
    } catch (error) {
      setApplicationMessage(error.message)
    }
  }

  // Update Application
  const handleUpdateApplication = async (application, newStatus) => {
    try {
      setApplicationMessage('')

      const response = await fetch(
        `${API}/applications/${application.id}`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            company: application.company,
            role: application.role,
            appliedDate: application.appliedDate,
            status: newStatus,
          }),
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to update status.')
      }

      setApplications((previous) =>
        previous.map((item) =>
          item.id === application.id ? data.application : item
        )
      )

      setApplicationMessage('Application status updated!')
    } catch (error) {
      setApplicationMessage(error.message)
    }
  }

  // Delete Application
  const handleDeleteApplication = async (id) => {
    if (!window.confirm('Are you sure you want to delete this application?')) {
      return
    }

    try {
      const response = await fetch(`${API}/applications/${id}`, {
        method: 'DELETE',
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to delete application.')
      }

      setApplications((previous) =>
        previous.filter((item) => item.id !== id)
      )

      setApplicationMessage('Application deleted successfully!')
    } catch (error) {
      setApplicationMessage(error.message)
    }
  }

  // Dashboard Progress
  const completedFeatures =
    (analysis ? 1 : 0) +
    (jobs.length > 0 ? 1 : 0) +
    (analysis ? 1 : 0) +
    (
      interviewQuestions.length > 0 &&
      interviewCompleted === interviewQuestions.length ? 1 : 0
    )

  const overallProgress = Math.round((completedFeatures / 4) * 100)

  // Resume Upload
  const handleUpload = async (e) => {
    e.preventDefault()

    if (!resume) {
      setMessage('Please select your resume.')
      setMessageType('error')
      return
    }

    if (resume.size > 5 * 1024 * 1024) {
      setMessage('File size must be less than 5 MB.')
      setMessageType('error')
      return
    }

    const formData = new FormData()
    formData.append('resume', resume)

    try {
      setUploading(true)
      setMessage('')
      setAnalysis(null)
      setResumeText('')
      setAtsResult(null)
      setChatMessages([])
setChatError('')
setChatInput('')
      setAtsMessage('')
      setJobs([])
      setJobMessage('')
      setSkillMessage('')
      setInterviewQuestions([])
      setCurrentQuestionIndex(0)
      setEvaluation(null)
      setInterviewCompleted(0)
      setInterviewMessage('')

      const response = await fetch(`${API}/resume/upload`, {
        method: 'POST',
        body: formData,
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Upload failed.')
      }

      setMessage(data.message)
      setMessageType('success')
      setAnalysis(data.analysis)

      // Save extracted resume text for CareerIQ AI Chat
      setResumeText(
        data.extractedText || data.resumeText || data.text || ''
      )

      setResumeForATS(resume)
      setResume(null)
      e.target.reset()
    } catch (error) {
      setMessage(error.message || 'Unable to connect to server.')
      setMessageType('error')
    } finally {
      setUploading(false)
    }
  }

  // ATS Score
  const handleATSCheck = async () => {
    if (!resumeForATS) {
      setAtsMessage('Please upload and analyze your resume first.')
      return
    }

    try {
      setLoadingATS(true)
      setAtsMessage('')
      setAtsResult(null)

      const formData = new FormData()
      formData.append('resume', resumeForATS)
      formData.append('targetRole', targetRole)
      formData.append('jobDescription', jobDescription)

      const response = await fetch(`${API}/resume/ats-score`, {
        method: 'POST',
        body: formData,
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'ATS evaluation failed.')
      }

      setAtsResult(data.atsResult)
      setAtsMessage(data.message || 'ATS evaluation completed successfully!')

      setTimeout(() => {
        document.getElementById('ats-results')?.scrollIntoView({
          behavior: 'smooth',
        })
      }, 100)
    } catch (error) {
      setAtsMessage(error.message || 'Unable to calculate ATS score.')
    } finally {
      setLoadingATS(false)
    }
  }

  // Job Matching
  const handleFindJobs = async () => {
    if (!analysis) {
      setJobMessage('Please analyze your resume first.')
      return
    }

    try {
      setLoadingJobs(true)
      setJobMessage('')
      setJobs([])

      const response = await fetch(`${API}/jobs/match`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          skills: analysis.skills,
          careerRecommendations: analysis.careerRecommendations,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Job matching failed.')
      }

      setJobs(data.jobs || [])
      setJobMessage(data.message || 'Job matching completed successfully!')

      setTimeout(() => {
        document.getElementById('job-results')?.scrollIntoView({
          behavior: 'smooth',
        })
      }, 100)
    } catch (error) {
      setJobMessage(error.message || 'Unable to match jobs.')
    } finally {
      setLoadingJobs(false)
    }
  }

  // Skill Gap Analysis
  const handleExploreSkills = () => {
    if (!analysis) {
      setSkillMessage('Please upload and analyze your resume first.')
      document.getElementById('resume')?.scrollIntoView({
        behavior: 'smooth',
      })
      return
    }

    setSkillMessage('Skill gap analysis completed successfully!')

    document.getElementById('skill-gap-results')?.scrollIntoView({
      behavior: 'smooth',
    })
  }

  // Interview Questions
  const handleStartPractice = async () => {
    if (!analysis) {
      setInterviewMessage('Please upload and analyze your resume first.')
      document.getElementById('resume')?.scrollIntoView({
        behavior: 'smooth',
      })
      return
    }

    try {
      setLoadingQuestions(true)
      setInterviewMessage('')
      setInterviewQuestions([])
      setCurrentQuestionIndex(0)
      setInterviewAnswer('')
      setEvaluation(null)
      setInterviewCompleted(0)

      const response = await fetch(`${API}/interview/questions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          skills: analysis.skills,
          careerRecommendations: analysis.careerRecommendations,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to generate questions.')
      }

      if (!data.questions || data.questions.length === 0) {
        throw new Error('No interview questions were generated.')
      }

      setInterviewQuestions(data.questions)
      setInterviewMessage(data.message || 'Interview questions generated!')

      setTimeout(() => {
        document.getElementById('interview-results')?.scrollIntoView({
          behavior: 'smooth',
        })
      }, 100)
    } catch (error) {
      setInterviewMessage(error.message || 'Unable to generate questions.')
    } finally {
      setLoadingQuestions(false)
    }
  }

  // Evaluate Interview Answer
  const handleEvaluateAnswer = async () => {
    if (!interviewAnswer.trim()) {
      setInterviewMessage('Please enter your answer first.')
      return
    }

    const currentQuestion = interviewQuestions[currentQuestionIndex]

    try {
      setEvaluating(true)
      setInterviewMessage('')
      setEvaluation(null)

      const response = await fetch(`${API}/interview/evaluate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: currentQuestion.question,
          answer: interviewAnswer,
          skills: analysis?.skills || [],
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Answer evaluation failed.')
      }

      setEvaluation(data.evaluation)
      setInterviewCompleted((previous) => previous + 1)
      setInterviewMessage(data.message || 'Answer evaluated successfully!')
    } catch (error) {
      setInterviewMessage(error.message || 'Unable to evaluate answer.')
    } finally {
      setEvaluating(false)
    }
  }

  const handleNextQuestion = () => {
    setCurrentQuestionIndex((previous) => previous + 1)
    setInterviewAnswer('')
    setEvaluation(null)
    setInterviewMessage('')
  }

  // CareerIQ AI Chat
  const handleSendChat = async (e) => {
    e.preventDefault()

    const userMessage = chatInput.trim()

    if (!userMessage || chatLoading) return

    const previousHistory = chatMessages.map((item) => ({
      role: item.role,
      content: item.content,
    }))

    setChatMessages((previous) => [
      ...previous,
      { role: 'user', content: userMessage },
    ])

    setChatInput('')
    setChatError('')
    setChatLoading(true)

    try {
      const response = await fetch(`${API}/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: userMessage,

          // Send uploaded resume text to AI Chat
          resumeText: resumeText,

          skills: analysis?.skills || [],
          careerRecommendations: analysis?.careerRecommendations || [],
          jobDescription,
          history: previousHistory,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to get AI response.')
      }

      if (!data.reply) {
        throw new Error('AI returned an empty response.')
      }

      setChatMessages((previous) => [
        ...previous,
        { role: 'assistant', content: data.reply },
      ])
    } catch (error) {
      setChatError(error.message || 'Unable to connect to CareerIQ AI.')
    } finally {
      setChatLoading(false)
    }
  }

  // Reusable list
  const renderList = (items, emptyMessage) => (
    items?.length > 0
      ? <ul>{items.map((item, index) => <li key={index}>{item}</li>)}</ul>
      : <p>{emptyMessage}</p>
  )

  return (
    <div className="app">

      {/* SIDEBAR */}
      <aside className="sidebar">

        <h2 className="logo">
          Career<span>IQ</span>
        </h2>

        <p className="menu-title">YOUR WORKSPACE</p>

        <nav>
          <a className="active" href="#dashboard">▦ Dashboard</a>
          <a href="#resume">▤ Resume Analysis</a>
          <a href="#ats">◎ ATS Score</a>
          <a href="#jobs">⌕ Job Matching</a>
          <a href="#skills">✧ Skill Gap Analysis</a>
          <a href="#interview">▣ Interview Prep</a>
          <a href="#applications">▣ Job Application Tracker</a>
        </nav>

        <div className="sidebar-bottom">
          <p>CAREER UNIVERSE</p>
          <span>Your next opportunity is waiting.</span>
        </div>

      </aside>

      {/* MAIN CONTENT */}
      <main className="main-content" id="dashboard">

        {/* TOPBAR */}
        <header className="topbar">
          <div>
            <p className="greeting">AI CAREER INTELLIGENCE</p>
            <h2>Your Dashboard</h2>
          </div>
          <div className="profile">PK</div>
        </header>

        {/* HERO */}
        <section className="welcome">

          <div className="welcome-content">
            <p className="welcome-tag">
              WELCOME TO YOUR CAREER UNIVERSE
            </p>

            <h1>
              Your Career.<br />
              <span>Our AI Power.</span>
            </h1>

            <p>
              Analyze your resume, discover your potential and
              navigate your next career opportunity with AI.
            </p>

            <button
              onClick={() =>
                document.getElementById('resume')?.scrollIntoView({
                  behavior: 'smooth',
                })
              }
            >
              Explore Your Universe →
            </button>
          </div>

          {/* ANIMATED AI UNIVERSE */}
          <div className="career-universe">

            <div className="orbit orbit-one"></div>
            <div className="orbit orbit-two"></div>
            <div className="orbit orbit-three"></div>

            <div className="universe-planet planet-one"></div>
            <div className="universe-planet planet-two"></div>

            <div className="ai-core">
              <span>✦</span>
            </div>

            <div className="universe-star star-one">✦</div>
            <div className="universe-star star-two">✧</div>
            <div className="universe-star star-three">✦</div>

            <div className="universe-caption">
              AI POWERED CAREER INTELLIGENCE
            </div>

          </div>

        </section>

        {/* DASHBOARD STATS */}
        <section className="stats">

          <div className="stat-card">
            <span>◈</span>
            <p>Resume Analysis</p>
            <h2>{analysis ? 'Completed' : 'Pending'}</h2>
            <small>
              {analysis ? 'Resume analyzed successfully' : 'Upload your resume'}
            </small>
          </div>

          <div className="stat-card">
            <span>◎</span>
            <p>ATS Score</p>
            <h2>{atsResult ? `${atsResult.atsScore}/100` : 'Pending'}</h2>
            <small>Resume compatibility score</small>
          </div>

          <div className="stat-card">
            <span>⌕</span>
            <p>Jobs Matched</p>
            <h2>{jobs.length}</h2>
            <small>Relevant job opportunities</small>
          </div>

          <div className="stat-card">
            <span>✧</span>
            <p>Skills to Improve</p>
            <h2>{analysis ? analysis.missingSkills?.length || 0 : 0}</h2>
            <small>Recommended skills</small>
          </div>

        </section>

        {/* CAREER JOURNEY */}
        <section className="career-journey">

          <div className="journey-heading">
            <p className="greeting">YOUR NEXT CHAPTER</p>
            <h2>Explore Your Career Universe<span>.</span></h2>
            <p>Every step takes you closer to your dream career.</p>
          </div>

          <div className="journey-path">

            <a href="#resume" className="journey-step">
              <div className="journey-icon">▤</div>
              <h3>Discover</h3>
              <p>Analyze Resume</p>
            </a>

            <a href="#ats" className="journey-step">
              <div className="journey-icon">◎</div>
              <h3>Evaluate</h3>
              <p>Check ATS Score</p>
            </a>

            <a href="#jobs" className="journey-step">
              <div className="journey-icon">⌕</div>
              <h3>Explore</h3>
              <p>Find Opportunities</p>
            </a>

            <a href="#interview" className="journey-step">
              <div className="journey-icon">✧</div>
              <h3>Prepare</h3>
              <p>Practice Interviews</p>
            </a>

            <a href="#applications" className="journey-step">
              <div className="journey-icon">🚀</div>
              <h3>Achieve</h3>
              <p>Grow Your Career</p>
            </a>

          </div>

        </section>

        {/* OVERALL PROGRESS */}
        <section className="tool-card progress-section">

          <p className="greeting">YOUR CAREER PROGRESS</p>
          <h3>Overall Progress</h3>
          <h2>{overallProgress}%</h2>

          <div className="progress-track">
            <div
              className="progress-fill"
              style={{ width: `${overallProgress}%` }}
            />
          </div>

          <small>
            Complete all career tools to reach 100% progress.
          </small>

        </section>

        {/* CAREER TOOLS */}
        <section className="tools-section">

          <div className="section-heading">
            <div>
              <p className="greeting">POWERED BY AI</p>
              <h2>Explore Career Tools</h2>
            </div>
          </div>

          <div className="tools-grid">

            {/* RESUME */}
            <article className="tool-card" id="resume">

              <div className="tool-icon">▤</div>
              <h3>Resume Analysis</h3>
              <p>Upload your resume to get started with career analysis.</p>

              <form onSubmit={handleUpload}>

                <input
                  type="file"
                  accept=".pdf,.doc,.docx"
                  onChange={(e) => {
                    setResume(e.target.files[0] || null)
                    setMessage('')
                    setMessageType('')
                    setAnalysis(null)
                    setResumeText('')
                    setChatMessages([])
setChatError('')
setChatInput('')
                    setResumeForATS(null)
                    setAtsResult(null)
                    setAtsMessage('')
                    setJobs([])
                    setJobMessage('')
                    setSkillMessage('')
                    setInterviewQuestions([])
                    setEvaluation(null)
                    setInterviewCompleted(0)
                    setInterviewMessage('')
                  }}
                />

                <small>Supported: PDF, DOC, DOCX (Max 5 MB)</small>

                <button type="submit" disabled={uploading}>
                  {uploading ? 'Analyzing Resume...' : 'Upload Resume →'}
                </button>

                {message && (
                  <p className={messageType === 'success' ? 'upload-success' : 'upload-error'}>
                    {message}
                  </p>
                )}

              </form>
            </article>

            {/* ATS */}
            <article className="tool-card" id="ats">

              <div className="tool-icon">◎</div>
              <h3>ATS Resume Score</h3>
              <p>
                Check your resume compatibility with Applicant Tracking
                Systems and identify missing job-related keywords.
              </p>

              <label>Target Job Role</label>
              <input
                type="text"
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                placeholder="Example: Data Analyst"
              />

              <label>Job Description (Optional)</label>
              <textarea
                rows="4"
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Paste the job description here..."
              />

              <button
                type="button"
                onClick={handleATSCheck}
                disabled={loadingATS || !resumeForATS}
              >
                {loadingATS ? 'Calculating ATS Score...' : 'Check ATS Score →'}
              </button>

              {!resumeForATS && (
                <small>Upload and analyze your resume first.</small>
              )}

              {atsMessage && (
                <p className={atsResult ? 'upload-success' : 'upload-error'}>
                  {atsMessage}
                </p>
              )}

            </article>

            {/* JOB MATCHING */}
            <article className="tool-card" id="jobs">

              <div className="tool-icon">⌕</div>
              <h3>Job Matching</h3>
              <p>Find job opportunities based on your skills and experience.</p>

              <button type="button" onClick={handleFindJobs} disabled={loadingJobs}>
                {loadingJobs ? 'Finding Jobs...' : 'Find Jobs →'}
              </button>

              {jobMessage && <p className="upload-success">{jobMessage}</p>}

            </article>

            {/* SKILL GAP */}
            <article className="tool-card" id="skills">

              <div className="tool-icon">✧</div>
              <h3>Skill Gap Analysis</h3>
              <p>Discover missing skills and improve your career readiness.</p>

              <button type="button" onClick={handleExploreSkills}>
                Explore Skills →
              </button>

              {skillMessage && <p className="upload-success">{skillMessage}</p>}

            </article>

            {/* INTERVIEW */}
            <article className="tool-card" id="interview">

              <div className="tool-icon">▣</div>
              <h3>Interview Preparation</h3>
              <p>Prepare for interviews with intelligent practice questions.</p>

              <button
                type="button"
                onClick={handleStartPractice}
                disabled={loadingQuestions}
              >
                {loadingQuestions ? 'Generating Questions...' : 'Start Practice →'}
              </button>

              {interviewMessage && !interviewQuestions.length && (
                <p className="upload-error">{interviewMessage}</p>
              )}

            </article>

          </div>
        </section>

        {/* JOB APPLICATION TRACKER */}
        <section className="tools-section" id="applications">

          <div className="section-heading">
            <div>
              <p className="greeting">TRACK YOUR CAREER JOURNEY</p>
              <h2>Job Application Tracker</h2>
              <small>Manage and track your job applications.</small>
            </div>
          </div>

          <section className="stats">

            <div className="stat-card">
              <span>▣</span>
              <p>Total Applications</p>
              <h2>{applications.length}</h2>
            </div>

            <div className="stat-card">
              <span>◷</span>
              <p>Applied</p>
              <h2>{applications.filter((item) => item.status === 'Applied').length}</h2>
            </div>

            <div className="stat-card">
              <span>◎</span>
              <p>Interviews</p>
              <h2>{applications.filter((item) => item.status === 'Interview Scheduled').length}</h2>
            </div>

            <div className="stat-card">
              <span>✓</span>
              <p>Selected</p>
              <h2>{applications.filter((item) => item.status === 'Selected').length}</h2>
            </div>

          </section>

          {/* ADD APPLICATION */}
          <article className="tool-card application-form">

            <h3>Add Job Application</h3>

            <form onSubmit={handleAddApplication}>

              <label>Company Name</label>
              <input
                type="text"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="Enter company name"
                required
              />

              <label>Job Role</label>
              <input
                type="text"
                value={jobRole}
                onChange={(e) => setJobRole(e.target.value)}
                placeholder="Example: Junior Software Developer"
                required
              />

              <label>Applied Date</label>
              <input
                type="date"
                value={appliedDate}
                onChange={(e) => setAppliedDate(e.target.value)}
                required
              />

              <label>Application Status</label>
              <select
                value={applicationStatus}
                onChange={(e) => setApplicationStatus(e.target.value)}
              >
                <option value="Applied">Applied</option>
                <option value="Interview Scheduled">Interview Scheduled</option>
                <option value="Selected">Selected</option>
                <option value="Rejected">Rejected</option>
              </select>

              <button type="submit">Add Application →</button>

            </form>

            {applicationMessage && (
              <p className="upload-success">{applicationMessage}</p>
            )}

          </article>

          {/* APPLICATION LIST */}
          <div className="section-heading">
            <h2>Your Applications</h2>
          </div>

          {loadingApplications ? (
            <p>Loading applications...</p>
          ) : applications.length === 0 ? (
            <article className="tool-card">
              <h3>No Applications Yet</h3>
              <p>Add your first job application using the form above.</p>
            </article>
          ) : (

            <div className="tools-grid">

              {applications.map((application) => (

                <article className="tool-card" key={application.id}>

                  <h3>{application.company}</h3>
                  <p>{application.role}</p>
                  <p>Applied Date: {application.appliedDate}</p>

                  <label>Update Status</label>

                  <select
                    value={application.status}
                    onChange={(e) =>
                      handleUpdateApplication(application, e.target.value)
                    }
                  >
                    <option value="Applied">Applied</option>
                    <option value="Interview Scheduled">Interview Scheduled</option>
                    <option value="Selected">Selected</option>
                    <option value="Rejected">Rejected</option>
                  </select>

                  <button
                    type="button"
                    className="delete-button"
                    onClick={() => handleDeleteApplication(application.id)}
                  >
                    Delete Application
                  </button>

                </article>

              ))}

            </div>
          )}

        </section>

        {/* ATS RESULTS */}
        {atsResult && (
          <section className="tools-section" id="ats-results">

            <div className="section-heading">
              <p className="greeting">AI POWERED RESUME EVALUATION</p>
              <h2>ATS Score Results</h2>
              <small>Estimated resume compatibility evaluation</small>
            </div>

            <div className="tools-grid">

              <article className="tool-card">
                <div className="tool-icon">◎</div>
                <h3>Overall ATS Score</h3>
                <h1 className="result-score">{atsResult.atsScore}/100</h1>
                <h3>{atsResult.scoreLabel}</h3>
                <p>{atsResult.summary}</p>
                <small>
                  This is an AI-estimated compatibility score,
                  not an actual employer ATS result.
                </small>
              </article>

              <article className="tool-card">
                <div className="tool-icon">✓</div>
                <h3>Skills Match</h3>
                <h2 className="result-score">{atsResult.skillsMatch}%</h2>
                <div className="progress-track">
                  <div className="progress-fill" style={{ width: `${atsResult.skillsMatch}%` }} />
                </div>
              </article>

              <article className="tool-card">
                <div className="tool-icon">✓</div>
                <h3>Matched Keywords</h3>
                {renderList(atsResult.matchedKeywords, 'No matched keywords identified.')}
              </article>

              <article className="tool-card">
                <div className="tool-icon">!</div>
                <h3>Missing Keywords</h3>
                {renderList(atsResult.missingKeywords, 'No missing keywords identified.')}
              </article>

              <article className="tool-card">
                <div className="tool-icon">✦</div>
                <h3>Resume Strengths</h3>
                {renderList(atsResult.strengths, 'No strengths identified.')}
              </article>

              <article className="tool-card">
                <div className="tool-icon">↗</div>
                <h3>Improvement Suggestions</h3>
                {renderList(atsResult.improvements, 'No improvements suggested.')}
              </article>

            </div>
          </section>
        )}

        {/* RESUME ANALYSIS RESULTS */}
        {analysis && (
          <section className="tools-section" id="analysis-results">

            <div className="section-heading">
              <p className="greeting">YOUR RESUME INSIGHTS</p>
              <h2>Resume Analysis Results</h2>
              <small>{analysis.analysisType}</small>
            </div>

            <div className="tools-grid">

              <article className="tool-card">
                <div className="tool-icon">✦</div>
                <h3>Skills Identified</h3>
                {renderList(analysis.skills, 'No recognized skills found.')}
              </article>

              <article className="tool-card">
                <div className="tool-icon">✓</div>
                <h3>Strengths</h3>
                {renderList(analysis.strengths, 'No strengths identified.')}
              </article>

              <article className="tool-card" id="skill-gap-results">
                <div className="tool-icon">◎</div>
                <h3>Skills to Improve</h3>
                {renderList(analysis.missingSkills, 'No recommended skill gaps found.')}
              </article>

              <article className="tool-card">
                <div className="tool-icon">↗</div>
                <h3>Improvement Suggestions</h3>
                {renderList(analysis.suggestions, 'No suggestions available.')}
              </article>

              <article className="tool-card">
                <div className="tool-icon">⌘</div>
                <h3>Career Recommendations</h3>
                {renderList(analysis.careerRecommendations, 'No career recommendations available.')}
              </article>

            </div>
          </section>
        )}

        {/* JOB MATCHING RESULTS */}
        {jobs.length > 0 && (
          <section className="tools-section" id="job-results">

            <div className="section-heading">
              <p className="greeting">AI POWERED RECOMMENDATIONS</p>
              <h2>Jobs Matched For You</h2>
            </div>

            <div className="tools-grid">

              {jobs.map((job, index) => (
                <article className="tool-card" key={index}>

                  <h3>{job.title}</h3>
                  <h2 className="result-score">{job.matchPercentage}% Match</h2>
                  <p>{job.reason}</p>

                  <h4>Required Skills</h4>

                  {renderList(job.requiredSkills, 'No skills listed.')}

                  <a
                    href={`https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(
                      job.searchQuery || job.title
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Search Jobs →
                  </a>

                </article>
              ))}

            </div>
          </section>
        )}

        {/* INTERVIEW RESULTS */}
        {interviewQuestions.length > 0 && (
          <section className="tools-section" id="interview-results">

            <div className="section-heading">
              <p className="greeting">AI POWERED PRACTICE</p>
              <h2>Interview Preparation</h2>
              <small>
                Question {currentQuestionIndex + 1} of {interviewQuestions.length}
              </small>
            </div>

            <article className="tool-card">

              <p className="greeting">
                {interviewQuestions[currentQuestionIndex]?.topic}
              </p>

              <h3>{interviewQuestions[currentQuestionIndex]?.question}</h3>

              <p>
                Difficulty: {interviewQuestions[currentQuestionIndex]?.difficulty}
              </p>

              <label>Your Answer</label>

              <textarea
                rows="6"
                value={interviewAnswer}
                onChange={(e) => setInterviewAnswer(e.target.value)}
                placeholder="Type your answer here..."
                disabled={evaluating || !!evaluation}
              />

              {!evaluation && (
                <button
                  type="button"
                  onClick={handleEvaluateAnswer}
                  disabled={evaluating}
                >
                  {evaluating ? 'Evaluating Answer...' : 'Submit Answer →'}
                </button>
              )}

              {interviewMessage && (
                <p className="upload-success">{interviewMessage}</p>
              )}

              {evaluation && (
                <div className="interview-feedback">

                  <h3>AI Feedback</h3>
                  <h2>Score: {evaluation.score}/10</h2>

                  <h4>Overall Feedback</h4>
                  <p>{evaluation.feedback}</p>

                  <h4>Strengths</h4>
                  {renderList(evaluation.strengths, 'No strengths listed.')}

                  <h4>Areas to Improve</h4>
                  {renderList(evaluation.improvements, 'No improvements listed.')}

                  <h4>Sample Answer</h4>
                  <p>{evaluation.sampleAnswer}</p>

                  {currentQuestionIndex < interviewQuestions.length - 1 ? (
                    <button type="button" onClick={handleNextQuestion}>
                      Next Question →
                    </button>
                  ) : (
                    <div>
                      <h3>Practice Completed!</h3>
                      <p>You have completed all interview questions.</p>
                      <button type="button" onClick={handleStartPractice}>
                        Practice Again →
                      </button>
                    </div>
                  )}

                </div>
              )}

            </article>
          </section>
        )}

        {/* CAREERIQ AI CHATBOX */}
        <div
          style={{
            position: 'fixed',
            right: '30px',
            bottom: '25px',
            zIndex: 9999,
          }}
        >
          {chatOpen && (
            <div
              style={{
                width: '350px',
                maxWidth: 'calc(100vw - 35px)',
                height: '480px',
                maxHeight: 'calc(100vh - 120px)',
                background: '#111522',
                border: '1px solid #8967ff',
                borderRadius: '18px',
                boxShadow: '0 10px 45px rgba(137,103,255,0.25)',
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden',
                marginBottom: '15px',
              }}
            >
              {/* CHAT HEADER */}
              <div
                style={{
                  padding: '17px',
                  background: 'linear-gradient(135deg,#7048db,#34205f)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <div>
                  <h3 style={{ margin: 0, color: 'white' }}>
                    ✦ CareerIQ AI
                  </h3>
                  <small style={{ color: '#ded3ff' }}>
                    Your personal career assistant
                  </small>
                </div>

                <button
                  type="button"
                  onClick={() => setChatOpen(false)}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: 'white',
                    fontSize: '23px',
                    cursor: 'pointer',
                  }}
                >
                  ×
                </button>
              </div>

              {/* CHAT MESSAGES */}
              <div
                style={{
                  flex: 1,
                  padding: '15px',
                  overflowY: 'auto',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                }}
              >
                {chatMessages.length === 0 && (
                  <div
                    style={{
                      background: '#1b2032',
                      padding: '15px',
                      borderRadius: '12px',
                      color: '#e5e1f5',
                    }}
                  >
                    <h4 style={{ marginTop: 0 }}>
                      Hello! 👋
                    </h4>

                    <p style={{ fontSize: '13px', lineHeight: 1.6 }}>
                      I'm your CareerIQ AI assistant.
                      Ask me about resumes, ATS scores, skills,
                      interviews and career opportunities.
                    </p>
                  </div>
                )}

                {chatMessages.map((item, index) => (
                  <div
                    key={index}
                    style={{
                      alignSelf:
                        item.role === 'user' ? 'flex-end' : 'flex-start',
                      maxWidth: '85%',
                      background:
                        item.role === 'user' ? '#7048db' : '#22283b',
                      color: 'white',
                      padding: '11px 13px',
                      borderRadius: '12px',
                      fontSize: '13px',
                      lineHeight: 1.6,
                      whiteSpace: 'pre-wrap',
                      overflowWrap: 'anywhere',
                    }}
                  >
                    {item.content}
                  </div>
                ))}

                {chatLoading && (
                  <div
                    style={{
                      alignSelf: 'flex-start',
                      background: '#22283b',
                      padding: '12px',
                      borderRadius: '12px',
                      color: '#c7b6ff',
                      fontSize: '13px',
                    }}
                  >
                    ✦ CareerIQ is thinking...
                  </div>
                )}

                {chatError && (
                  <p
                    style={{
                      color: '#ff7777',
                      fontSize: '12px',
                    }}
                  >
                    {chatError}
                  </p>
                )}
              </div>

              {/* CHAT INPUT */}
              <form
                onSubmit={handleSendChat}
                style={{
                  padding: '12px',
                  borderTop: '1px solid #292d40',
                  display: 'flex',
                  gap: '8px',
                }}
              >
                <textarea
                  rows="2"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Ask CareerIQ anything..."
                  maxLength={2000}
                  disabled={chatLoading}
                  style={{
                    flex: 1,
                    resize: 'none',
                    background: '#202538',
                    color: 'white',
                    border: '1px solid #393d55',
                    borderRadius: '9px',
                    padding: '10px',
                    outline: 'none',
                    fontSize: '13px',
                    minWidth: 0,
                  }}
                />

                <button
                  type="submit"
                  disabled={chatLoading || !chatInput.trim()}
                  style={{
                    background: '#8967ff',
                    color: 'white',
                    border: 'none',
                    borderRadius: '9px',
                    padding: '0 14px',
                    cursor: 'pointer',
                    opacity: chatLoading || !chatInput.trim() ? 0.5 : 1,
                  }}
                >
                  ➤
                </button>
              </form>
            </div>
          )}

          {/* FLOATING CHAT BUTTON */}
          <button
            type="button"
            onClick={() => setChatOpen((previous) => !previous)}
            style={{
              width: '62px',
              height: '62px',
              borderRadius: '50%',
              border: '2px solid #b6a0ff',
              background: 'linear-gradient(135deg,#8967ff,#5229b8)',
              color: 'white',
              fontSize: '26px',
              cursor: 'pointer',
              boxShadow: '0 5px 25px rgba(137,103,255,0.45)',
              float: 'right',
            }}
            title="Chat with CareerIQ AI"
          >
            ✦
          </button>
        </div>

        {/* FOOTER */}
        <footer>
          © 2026 CareerIQ. AI-powered career intelligence.
        </footer>

      </main>
    </div>
  )
}

export default App
