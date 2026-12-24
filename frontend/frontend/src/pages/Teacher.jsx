
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  BookOpen,
  Plus,
  Users,
  FileQuestion,
  Clock,
  LogOut,
  Trash2,
  Send,
  X,
  Search,
  RefreshCw,
  GraduationCap,
  Sparkles,
  BarChart3,
  ArrowLeft,
  Eye,
  Mail,
  Trophy,
  Target,
  CalendarDays,
  TrendingUp,
  UserRound,
  Activity,
  CheckCircle2,
  AlertCircle,
  Download,
  Megaphone

} from "lucide-react";
import "./Teacher.css";
import Announcements from "../components/Announcements";

const API_URL = "http://localhost:5000/api";

function Teacher() {
  const navigate = useNavigate();
  const token = localStorage.getItem("quizoraToken");

  const [user, setUser] = useState(null);
  const [quizzes, setQuizzes] = useState([]);
  const [students, setStudents] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [analyticsQuizzes, setAnalyticsQuizzes] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [assignmentPdf, setAssignmentPdf] = useState(null);
const [assignmentsLoading, setAssignmentsLoading] = useState(false);
const [showAssignmentModal, setShowAssignmentModal] = useState(false);
const [selectedAssignment, setSelectedAssignment] = useState(null);
const [assignmentSubmissions, setAssignmentSubmissions] = useState([]);
const [submissionsLoading, setSubmissionsLoading] = useState(false);
const [gradingSubmission, setGradingSubmission] = useState(null);

const [assignmentForm, setAssignmentForm] = useState({
  title: "",
  description: "",
  subject: "",
  due_date: "",
  total_marks: 100
});

const [gradeForm, setGradeForm] = useState({
  marks_obtained: "",
  feedback: ""
});
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [studentAttempts, setStudentAttempts] = useState([]);
  const [studentSummary, setStudentSummary] = useState(null);

  const [loading, setLoading] = useState(true);
  const [studentsLoading, setStudentsLoading] = useState(false);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [activeView, setActiveView] = useState("dashboard");

  const [showCreate, setShowCreate] = useState(false);
  const [selectedQuiz, setSelectedQuiz] = useState(null);
  const [showQuestion, setShowQuestion] = useState(false);

  const [quizForm, setQuizForm] = useState({
    title: "",
    description: "",
    duration_minutes: 30,
    difficulty: "medium"
  });

  const [questionForm, setQuestionForm] = useState({
    question_text: "",
    option_a: "",
    option_b: "",
    option_c: "",
    option_d: "",
    correct_option: "A",
    marks: 1
  });

  const authHeaders = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`
  };

  useEffect(() => {
    const savedUser = localStorage.getItem("quizoraUser");

    if (!token || !savedUser) {
      navigate("/");
      return;
    }

    try {
      const parsedUser = JSON.parse(savedUser);

      if (parsedUser.role !== "teacher") {
        navigate(parsedUser.role === "admin" ? "/admin" : "/student");
        return;
      }

      setUser(parsedUser);
      fetchQuizzes();
    } catch {
      navigate("/");
    }
  }, []);

  async function fetchQuizzes() {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/teacher/quizzes`, {
        headers: authHeaders
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not load quizzes.");
      }

      setQuizzes(data.quizzes || []);
    } catch (err) {
      setError(err.message || "Cannot connect to the server.");
    } finally {
      setLoading(false);
    }
  }

  async function fetchStudents() {
    try {
      setStudentsLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/teacher/students`, {
        headers: authHeaders
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not load students.");
      }

      setStudents(data.students || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setStudentsLoading(false);
    }
  }

  async function fetchAnalytics() {
    try {
      setAnalyticsLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/teacher/analytics`, {
        headers: authHeaders
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not load analytics.");
      }

      setAnalytics(data.overview || {});
      setAnalyticsQuizzes(data.quizzes || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setAnalyticsLoading(false);
    }
  }

  async function fetchStudentProfile(studentId) {
    try {
      setProfileLoading(true);
      setError("");
      setSelectedStudent(null);
      setStudentAttempts([]);
      setStudentSummary(null);
      setActiveView("student-profile");

      const response = await fetch(
        `${API_URL}/teacher/students/${studentId}`,
        { headers: authHeaders }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not load student profile.");
      }

      setSelectedStudent(data.student);
      setStudentAttempts(data.attempts || []);
      setStudentSummary(data.summary || {});
    } catch (err) {
      setError(err.message);
    } finally {
      setProfileLoading(false);
    }
  }

  function openView(view) {
    setActiveView(view);
    setError("");
    setMessage("");
    setSearch("");

    if (view === "students") fetchStudents();
    if (view === "performance") fetchAnalytics();
    if (view === "assignments") fetchAssignments();
  }

  function goBack() {
    setActiveView("dashboard");
    setSelectedStudent(null);
    setStudentAttempts([]);
    setStudentSummary(null);
    setError("");
    setMessage("");
  }

  function updateQuizField(event) {
    const { name, value } = event.target;
    setQuizForm(previous => ({ ...previous, [name]: value }));
  }

  function updateQuestionField(event) {
    const { name, value } = event.target;
    setQuestionForm(previous => ({ ...previous, [name]: value }));
  }

  async function createQuiz(event) {
    event.preventDefault();
    setError("");
    setMessage("");

    try {
      const response = await fetch(`${API_URL}/teacher/quizzes`, {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify(quizForm)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not create quiz.");
      }

      setMessage("Quiz created successfully!");
      setQuizForm({
        title: "",
        description: "",
        duration_minutes: 30,
        difficulty: "medium"
      });

      setShowCreate(false);
      await fetchQuizzes();
    } catch (err) {
      setError(err.message);
    }
  }

  function openQuestionForm(quiz) {
    setSelectedQuiz(quiz);
    setQuestionForm({
      question_text: "",
      option_a: "",
      option_b: "",
      option_c: "",
      option_d: "",
      correct_option: "A",
      marks: 1
    });
    setShowQuestion(true);
    setError("");
    setMessage("");
  }

  async function addQuestion(event) {
    event.preventDefault();
    if (!selectedQuiz) return;

    try {
      setError("");
      setMessage("");

      const response = await fetch(
        `${API_URL}/teacher/quizzes/${selectedQuiz.id}/questions`,
        {
          method: "POST",
          headers: authHeaders,
          body: JSON.stringify(questionForm)
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not add question.");
      }

      setMessage("Question added successfully!");
      setQuestionForm({
        question_text: "",
        option_a: "",
        option_b: "",
        option_c: "",
        option_d: "",
        correct_option: "A",
        marks: 1
      });

      await fetchQuizzes();
    } catch (err) {
      setError(err.message);
    }
  }

  async function updateQuizStatus(quiz) {
    const newStatus =
      quiz.status === "published" ? "draft" : "published";

    try {
      setError("");
      setMessage("");

      const response = await fetch(
        `${API_URL}/teacher/quizzes/${quiz.id}/publish`,
        {
          method: "PATCH",
          headers: authHeaders,
          body: JSON.stringify({ status: newStatus })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not update quiz.");
      }

      setMessage(data.message || "Quiz status updated.");
      await fetchQuizzes();
    } catch (err) {
      setError(err.message);
    }
  }

  async function deleteQuiz(quiz) {
    if (!window.confirm(`Delete "${quiz.title}"?`)) return;

    try {
      setError("");
      setMessage("");

      const response = await fetch(
        `${API_URL}/teacher/quizzes/${quiz.id}`,
        {
          method: "DELETE",
          headers: authHeaders
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not delete quiz.");
      }

      setMessage("Quiz deleted successfully.");
      await fetchQuizzes();
    } catch (err) {
      setError(err.message);
    }
  }
async function fetchAssignments() {
  try {
    setAssignmentsLoading(true);

    const response = await fetch(`${API_URL}/teacher/assignments`, {
      headers: authHeaders
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Could not load assignments.");
    }

    setAssignments(data.assignments || []);
  } catch (err) {
    setError(err.message);
  } finally {
    setAssignmentsLoading(false);
  }
}

async function createAssignment(event) {
  event.preventDefault();

  try {
    setError("");
    setMessage("");

    const formData = new FormData();

    formData.append("title", assignmentForm.title);
    formData.append("description", assignmentForm.description);
    formData.append("subject", assignmentForm.subject);
    formData.append("due_date", assignmentForm.due_date);
    formData.append("total_marks", assignmentForm.total_marks);

    if (assignmentPdf) {
      formData.append("question_pdf", assignmentPdf);
    }

    const response = await fetch(`${API_URL}/teacher/assignments`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`
      },
      body: formData
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Could not create assignment.");
    }

    setMessage("Assignment and question paper uploaded successfully!");

    setAssignmentForm({
      title: "",
      description: "",
      subject: "",
      due_date: "",
      total_marks: 100
    });

    setAssignmentPdf(null);
    setShowAssignmentModal(false);

    await fetchAssignments();
  } catch (err) {
    setError(err.message);
  }
}

async function fetchAssignmentSubmissions(assignment) {
  try {
    setSelectedAssignment(assignment);
    setAssignmentSubmissions([]);
    setSubmissionsLoading(true);
    setActiveView("assignment-submissions");
    setError("");

    const response = await fetch(
      `${API_URL}/teacher/assignments/${assignment.id}/submissions`,
      { headers: authHeaders }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Could not load submissions.");
    }

    setAssignmentSubmissions(data.submissions || []);
  } catch (err) {
    setError(err.message);
  } finally {
    setSubmissionsLoading(false);
  }
}

async function submitGrade(event) {
  event.preventDefault();

  if (!gradingSubmission) return;

  try {
    setError("");
    setMessage("");

    const response = await fetch(
      `${API_URL}/teacher/submissions/${gradingSubmission.id}/grade`,
      {
        method: "PATCH",
        headers: authHeaders,
        body: JSON.stringify(gradeForm)
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Could not grade submission.");
    }

    setMessage("Submission graded successfully!");
    setGradingSubmission(null);

    setGradeForm({
      marks_obtained: "",
      feedback: ""
    });

    await fetchAssignmentSubmissions(selectedAssignment);
  } catch (err) {
    setError(err.message);
  }
}
  function logout() {
    localStorage.removeItem("quizoraToken");
    localStorage.removeItem("quizoraUser");
    localStorage.removeItem("quizoraName");
    localStorage.removeItem("quizoraEmail");
    navigate("/");
  }

  const publishedCount = quizzes.filter(
    quiz => quiz.status === "published"
  ).length;

  const totalQuestions = quizzes.reduce(
    (sum, quiz) => sum + Number(quiz.question_count || 0),
    0
  );

  const totalAttempts = quizzes.reduce(
    (sum, quiz) => sum + Number(quiz.attempt_count || 0),
    0
  );

  const filteredQuizzes = quizzes.filter(quiz =>
    (quiz.title || "").toLowerCase().includes(search.toLowerCase())
  );

  const filteredStudents = students.filter(student =>
    `${student.name || ""} ${student.email || ""}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const averageStudentScore = useMemo(() => {
    if (!students.length) return 0;
    return (
      students.reduce(
        (sum, student) =>
          sum + Number(student.average_percentage || 0),
        0
      ) / students.length
    ).toFixed(1);
  }, [students]);

  const topStudent = useMemo(() => {
    if (!students.length) return null;
    return [...students].sort(
      (a, b) =>
        Number(b.best_percentage || 0) -
        Number(a.best_percentage || 0)
    )[0];
  }, [students]);

  if (!user) {
    return <div className="teacher-loading">Loading dashboard...</div>;
  }

  const pageTitle = {
    dashboard: "Dashboard",
    quizzes: "My Quizzes",
    students: "My Students",
    assignments: "Assignments",
    announcements: "Announcements",
    "assignment-submissions": "Assignment Submissions",
    "student-profile": "Student Profile",
    performance: "Performance Reports"
  }[activeView] || "Dashboard";

  return (
    <div className="teacher-layout">
      <aside className="teacher-sidebar">
        <div className="teacher-brand">
          <div className="teacher-brand-icon">
            <GraduationCap size={25} />
          </div>
          <span>QUIZORA</span>
        </div>

        <div className="teacher-menu-label">WORKSPACE</div>

        <button
          className={`teacher-nav ${activeView === "dashboard" ? "active" : ""}`}
          onClick={goBack}
        >
          <LayoutDashboard size={19} />
          Dashboard
        </button>

        <button
          className={`teacher-nav ${activeView === "quizzes" ? "active" : ""}`}
          onClick={() => openView("quizzes")}
        >
          <BookOpen size={19} />
          My Quizzes
        </button>

        <button
          className={`teacher-nav ${activeView === "students" || activeView === "student-profile" ? "active" : ""}`}
          onClick={() => openView("students")}
        >
          <Users size={19} />
          My Students
        </button>

        <button
          className={`teacher-nav ${activeView === "performance" ? "active" : ""}`}
          onClick={() => openView("performance")}
        >
          <BarChart3 size={19} />
          Performance Reports
        </button>

        <button
  className={`teacher-nav ${
    activeView === "assignments" ||
    activeView === "assignment-submissions" ? "active" : ""
  }`}
  onClick={() => openView("assignments")}
>
  <FileQuestion size={19} />
  Assignments
</button>
<button
  className={`teacher-nav ${activeView === "announcements" ? "active" : ""}`}
  onClick={() => openView("announcements")}
>
  <Megaphone size={19} />
  Announcements
</button>

        <button
          className="teacher-nav"
          onClick={() => navigate("/ai-generator")}
        >
          <Sparkles size={19} />
          AI Quiz Generator
        </button>

        <div className="teacher-sidebar-bottom">
          <div className="teacher-user-card">
            <div className="teacher-avatar">
              {(user.name || "T").charAt(0).toUpperCase()}
            </div>
            <div>
              <strong>{user.name}</strong>
              <span>Teacher</span>
            </div>
          </div>

          <button className="teacher-logout" onClick={logout}>
            <LogOut size={18} />
            Sign out
          </button>
        </div>
      </aside>

      <main className="teacher-main">
        <header className="teacher-topbar">
          <div>
            <span className="teacher-top-label">TEACHER WORKSPACE</span>
            <h2>{pageTitle}</h2>
          </div>

          <div className="teacher-topbar-actions">
            {activeView !== "dashboard" && (
              <button className="teacher-back-btn" onClick={goBack}>
                <ArrowLeft size={18} />
                Back to Dashboard
              </button>
            )}

            <button
              className="teacher-create-btn"
              onClick={() => {
                setError("");
                setMessage("");
                setShowCreate(true);
              }}
            >
              <Plus size={18} />
              Create Quiz
            </button>
          </div>
        </header>

        <section className="teacher-content">
          {activeView === "dashboard" && (
           
<section className="teacher-welcome">
  <div className="welcome-copy">
    <div className="welcome-date">
      <span className="welcome-live-dot"></span>
      TEACHER WORKSPACE
    </div>

    <h1>
      Welcome back,{" "}
      <span>
        {user?.name?.split(" ")[0] || "Teacher"}!
      </span>
    </h1>

    <p>
      Manage your quizzes, monitor students and track learning progress.
    </p>

    <div className="welcome-bottom-line">
      <span className="welcome-status-dot"></span>
      Your teaching dashboard is ready
    </div>
  </div>

  <div className="welcome-visual">
    <div className="welcome-glow"></div>

    <div className="welcome-orbit orbit-one"></div>
    <div className="welcome-orbit orbit-two"></div>
    <div className="welcome-orbit orbit-three"></div>

    <div className="welcome-decoration-icon">
      <GraduationCap size={42} />
    </div>

    <div className="welcome-floating-card floating-card-top">
      <span>✦</span> QUIZ ANALYTICS
    </div>

    <div className="welcome-floating-card floating-card-bottom">
      <span>↗</span> STUDENT GROWTH
    </div>
  </div>
</section>

          )}

          {error && (
            <div className="teacher-alert error">
              <AlertCircle size={18} />
              {error}
              <button onClick={() => setError("")}>
                <X size={16} />
              </button>
            </div>
          )}

          {message && (
            <div className="teacher-alert success">
              <CheckCircle2 size={18} />
              {message}
              <button onClick={() => setMessage("")}>
                <X size={16} />
              </button>
            </div>
          )}

          {activeView === "dashboard" && (
            <>
              <div className="teacher-stats">
                <div className="teacher-stat-card">
                  <div className="teacher-stat-icon purple">
                    <BookOpen size={21} />
                  </div>
                  <div>
                    <span>Total Quizzes</span>
                    <strong>{quizzes.length}</strong>
                  </div>
                </div>

                <div className="teacher-stat-card">
                  <div className="teacher-stat-icon green">
                    <Send size={21} />
                  </div>
                  <div>
                    <span>Published</span>
                    <strong>{publishedCount}</strong>
                  </div>
                </div>

                <div className="teacher-stat-card">
                  <div className="teacher-stat-icon orange">
                    <FileQuestion size={21} />
                  </div>
                  <div>
                    <span>Total Questions</span>
                    <strong>{totalQuestions}</strong>
                  </div>
                </div>

                <div className="teacher-stat-card">
                  <div className="teacher-stat-icon blue">
                    <Users size={21} />
                  </div>
                  <div>
                    <span>Student Attempts</span>
                    <strong>{totalAttempts}</strong>
                  </div>
                </div>
              </div>

              <div className="teacher-feature-grid">
                <button
                  className="teacher-feature-card"
                  onClick={() => openView("quizzes")}
                >
                  <BookOpen size={25} />
                  <h3>Manage Quizzes</h3>
                  <p>Create, publish and manage your assessments.</p>
                  <span>Open quizzes <ArrowLeft size={15} /></span>
                </button>

                <button
                  className="teacher-feature-card"
                  onClick={() => openView("students")}
                >
                  <Users size={25} />
                  <h3>My Students</h3>
                  <p>View students who have attempted your quizzes.</p>
                  <span>View students <ArrowLeft size={15} /></span>
                </button>

                <button
                  className="teacher-feature-card"
                  onClick={() => openView("performance")}
                >
                  <BarChart3 size={25} />
                  <h3>Performance Reports</h3>
                  <p>Review scores and compare quiz performance.</p>
                  <span>View reports <ArrowLeft size={15} /></span>
                </button>

                <button
                  className="teacher-feature-card"
                  onClick={() => navigate("/ai-generator")}
                >
                  <Sparkles size={25} />
                  <h3>AI Quiz Generator</h3>
                  <p>Generate quiz questions with AI assistance.</p>
                  <span>Generate quiz <ArrowLeft size={15} /></span>
                </button>
              </div>

              <section className="teacher-quiz-section">
                <div className="teacher-section-heading">
                  <div>
                    <h2>Recent Quizzes</h2>
                    <p>Your latest assessments.</p>
                  </div>
                  <button
                    className="teacher-refresh"
                    onClick={fetchQuizzes}
                    title="Refresh"
                  >
                    <RefreshCw size={17} />
                  </button>
                </div>

                {loading ? (
                  <div className="teacher-empty">Loading quizzes...</div>
                ) : quizzes.length === 0 ? (
                  <div className="teacher-empty">
                    <BookOpen size={35} />
                    <h3>No quizzes created yet</h3>
                    <p>Create your first quiz to get started.</p>
                  </div>
                ) : (
                  <div className="teacher-quiz-grid">
                    {quizzes.slice(0, 3).map(quiz => (
                      <QuizCard
                        key={quiz.id}
                        quiz={quiz}
                        openQuestionForm={openQuestionForm}
                        updateQuizStatus={updateQuizStatus}
                        deleteQuiz={deleteQuiz}
                      />
                    ))}
                  </div>
                )}
              </section>
            </>
          )}

          {activeView === "quizzes" && (
            <section className="teacher-quiz-section">
              <div className="teacher-section-heading">
                <div>
                  <h2>All Your Quizzes</h2>
                  <p>Manage your assessments from one place.</p>
                </div>
                <button
                  className="teacher-refresh"
                  onClick={fetchQuizzes}
                  title="Refresh quizzes"
                >
                  <RefreshCw size={17} />
                </button>
              </div>

              <div className="teacher-search">
                <Search size={18} />
                <input
                  placeholder="Search your quizzes..."
                  value={search}
                  onChange={event => setSearch(event.target.value)}
                />
              </div>

              {loading ? (
                <div className="teacher-empty">Loading quizzes...</div>
              ) : filteredQuizzes.length === 0 ? (
                <div className="teacher-empty">
                  <BookOpen size={38} />
                  <h3>No quizzes found</h3>
                  <p>Try another search or create a new quiz.</p>
                </div>
              ) : (
                <div className="teacher-quiz-grid">
                  {filteredQuizzes.map(quiz => (
                    <QuizCard
                      key={quiz.id}
                      quiz={quiz}
                      openQuestionForm={openQuestionForm}
                      updateQuizStatus={updateQuizStatus}
                      deleteQuiz={deleteQuiz}
                    />
                  ))}
                </div>
              )}
            </section>
          )}

          {activeView === "students" && (
            <section className="teacher-panel">
              <div className="teacher-section-heading">
                <div>
                  <h2>My Students</h2>
                  <p>Students who have attempted your quizzes.</p>
                </div>
                <button
                  className="teacher-refresh"
                  onClick={fetchStudents}
                  title="Refresh students"
                >
                  <RefreshCw size={17} />
                </button>
              </div>

              <div className="teacher-stats teacher-student-stats">
                <div className="teacher-stat-card">
                  <div className="teacher-stat-icon purple">
                    <Users size={21} />
                  </div>
                  <div>
                    <span>Total Students</span>
                    <strong>{students.length}</strong>
                  </div>
                </div>

                <div className="teacher-stat-card">
                  <div className="teacher-stat-icon green">
                    <Target size={21} />
                  </div>
                  <div>
                    <span>Average Score</span>
                    <strong>{averageStudentScore}%</strong>
                  </div>
                </div>

                <div className="teacher-stat-card">
                  <div className="teacher-stat-icon orange">
                    <Trophy size={21} />
                  </div>
                  <div>
                    <span>Top Performer</span>
                    <strong className="teacher-small-stat">
                      {topStudent?.name || "—"}
                    </strong>
                  </div>
                </div>
              </div>

              <div className="teacher-search">
                <Search size={18} />
                <input
                  placeholder="Search student by name or email..."
                  value={search}
                  onChange={event => setSearch(event.target.value)}
                />
              </div>

              {studentsLoading ? (
                <div className="teacher-empty">Loading students...</div>
              ) : filteredStudents.length === 0 ? (
                <div className="teacher-empty">
                  <Users size={38} />
                  <h3>No students found</h3>
                  <p>Students will appear here after attempting your quizzes.</p>
                </div>
              ) : (
                <div className="teacher-table-wrap">
                  <table className="teacher-data-table">
                    <thead>
                      <tr>
                        <th>Student</th>
                        <th>Attempts</th>
                        <th>Quizzes</th>
                        <th>Average</th>
                        <th>Best Score</th>
                        <th>Profile</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredStudents.map(student => (
                        <tr key={student.id}>
                          <td>
                            <div className="teacher-table-user">
                              <div className="teacher-student-avatar">
                                {(student.name || "S").charAt(0).toUpperCase()}
                              </div>
                              <div>
                                <strong>{student.name}</strong>
                                <span>{student.email}</span>
                              </div>
                            </div>
                          </td>
                          <td>{student.total_attempts || 0}</td>
                          <td>{student.quizzes_attempted || 0}</td>
                          <td>
                            <strong>
                              {Number(student.average_percentage || 0).toFixed(1)}%
                            </strong>
                          </td>
                          <td>{Number(student.best_percentage || 0).toFixed(1)}%</td>
                          <td>
                            <button
                              className="teacher-view-btn"
                              onClick={() => fetchStudentProfile(student.id)}
                            >
                              <Eye size={15} />
                              View
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {activeView === "student-profile" && (
            <section className="teacher-panel">
              <button className="teacher-back-btn" onClick={() => openView("students")}>
                <ArrowLeft size={17} />
                Back to Students
              </button>

              {profileLoading ? (
                <div className="teacher-empty">Loading student profile...</div>
              ) : !selectedStudent ? (
                <div className="teacher-empty">
                  <AlertCircle size={35} />
                  <h3>Student profile unavailable</h3>
                  <p>Return to the student list and try again.</p>
                </div>
              ) : (
                <>
                  <div className="teacher-profile-header">
                    <div className="teacher-profile-avatar">
                      {(selectedStudent.name || "S").charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <h2>{selectedStudent.name}</h2>
                      <p><Mail size={15} /> {selectedStudent.email}</p>
                      <span>Student account</span>
                    </div>
                  </div>

                  <div className="teacher-stats">
                    <div className="teacher-stat-card">
                      <div className="teacher-stat-icon purple">
                        <Activity size={21} />
                      </div>
                      <div>
                        <span>Total Attempts</span>
                        <strong>{studentSummary?.total_attempts || 0}</strong>
                      </div>
                    </div>

                    <div className="teacher-stat-card">
                      <div className="teacher-stat-icon green">
                        <Target size={21} />
                      </div>
                      <div>
                        <span>Average Score</span>
                        <strong>{Number(studentSummary?.average_percentage || 0).toFixed(1)}%</strong>
                      </div>
                    </div>

                    <div className="teacher-stat-card">
                      <div className="teacher-stat-icon orange">
                        <Trophy size={21} />
                      </div>
                      <div>
                        <span>Best Score</span>
                        <strong>{Number(studentSummary?.best_percentage || 0).toFixed(1)}%</strong>
                      </div>
                    </div>

                    <div className="teacher-stat-card">
                      <div className="teacher-stat-icon blue">
                        <TrendingUp size={21} />
                      </div>
                      <div>
                        <span>Lowest Score</span>
                        <strong>{Number(studentSummary?.lowest_percentage || 0).toFixed(1)}%</strong>
                      </div>
                    </div>
                  </div>

                  <h3 className="teacher-subheading">Quiz Attempt History</h3>

                  {studentAttempts.length === 0 ? (
                    <div className="teacher-empty">No quiz attempts found.</div>
                  ) : (
                    <div className="teacher-table-wrap">
                      <table className="teacher-data-table">
                        <thead>
                          <tr>
                            <th>Quiz</th>
                            <th>Score</th>
                            <th>Percentage</th>
                            <th>Date</th>
                          </tr>
                        </thead>
                        <tbody>
                          {studentAttempts.map(attempt => (
                            <tr key={attempt.id}>
                              <td><strong>{attempt.quiz_title}</strong></td>
                              <td>{attempt.score ?? "—"}</td>
                              <td>
                                <span className="teacher-score-pill">
                                  {Number(attempt.percentage || 0).toFixed(1)}%
                                </span>
                              </td>
                              <td>
                                {attempt.created_at
                                  ? new Date(attempt.created_at).toLocaleDateString()
                                  : "—"}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </>
              )}
            </section>
          )}


{activeView === "assignments" && (
  <section className="teacher-panel">
    <div className="teacher-section-heading">
      <div>
        <h2>Assignment Management</h2>
        <p>Create assignments and monitor student submissions.</p>
      </div>

      <div className="teacher-topbar-actions">
        <button
          className="teacher-refresh"
          onClick={fetchAssignments}
          title="Refresh"
        >
          <RefreshCw size={17} />
        </button>

        <button
          className="teacher-create-btn"
          onClick={() => setShowAssignmentModal(true)}
        >
          <Plus size={18} />
          Create Assignment
        </button>
      </div>
    </div>

    <div className="teacher-stats">
      <div className="teacher-stat-card">
        <div className="teacher-stat-icon purple">
          <FileQuestion size={21} />
        </div>
        <div>
          <span>Total Assignments</span>
          <strong>{assignments.length}</strong>
        </div>
      </div>

      <div className="teacher-stat-card">
        <div className="teacher-stat-icon green">
          <CheckCircle2 size={21} />
        </div>
        <div>
          <span>Total Submissions</span>
          <strong>
            {assignments.reduce(
              (sum, item) => sum + Number(item.submission_count || 0), 0
            )}
          </strong>
        </div>
      </div>

      <div className="teacher-stat-card">
        <div className="teacher-stat-icon orange">
          <Clock size={21} />
        </div>
        <div>
          <span>Pending Grading</span>
          <strong>
            {assignments.reduce(
              (sum, item) => sum + Number(item.pending_count || 0), 0
            )}
          </strong>
        </div>
      </div>
    </div>

    {assignmentsLoading ? (
      <div className="teacher-empty">Loading assignments...</div>
    ) : assignments.length === 0 ? (
      <div className="teacher-empty">
        <FileQuestion size={38} />
        <h3>No assignments created</h3>
        <p>Create your first assignment for your students.</p>
      </div>
    ) : (
      <div className="teacher-quiz-grid">
        {assignments.map(assignment => (
          <article className="teacher-quiz-card" key={assignment.id}>
            <h3>{assignment.title}</h3>
            {assignment.attachment_path && (
  <div className="teacher-assignment-pdf">
    <div className="teacher-answer-pdf-info">
      <FileQuestion size={23} />
      <div>
        <strong>
          {assignment.attachment_name || "Question Paper.pdf"}
        </strong>
        <span>Original assignment question paper</span>
      </div>
    </div>

    <div className="teacher-answer-pdf-actions">
      <a
        href={`http://localhost:5000${assignment.attachment_path}`}
        target="_blank"
        rel="noreferrer"
      >
        <Eye size={16} />
        View PDF
      </a>

      <a
        href={`http://localhost:5000${assignment.attachment_path}`}
        download={assignment.attachment_name || "Question-Paper.pdf"}
      >
        <Download size={16} />
        Download
      </a>
    </div>
  </div>
)}
            <div className="teacher-quiz-card-top">
              <span className={`teacher-status ${assignment.status}`}>
                {assignment.status}
              </span>
              <span className="teacher-difficulty">
                {assignment.subject || "General"}
              </span>
            </div>

            <h3>{assignment.title}</h3>

            <p className="teacher-quiz-description">
              {assignment.description || "No description added."}
            </p>

            <div className="teacher-quiz-meta">
              <span>
                <CalendarDays size={15} />
                {new Date(assignment.due_date).toLocaleString()}
              </span>
            </div>

            <div className="teacher-quiz-meta">
              <span>
                <Target size={15} />
                {assignment.total_marks} marks
              </span>
              <span>
                <Users size={15} />
                {assignment.submission_count || 0} submissions
              </span>
            </div>

            <button
              className="teacher-add-question"
              onClick={() => fetchAssignmentSubmissions(assignment)}
            >
              <Eye size={16} />
              View Submissions
            </button>
          </article>
        ))}
      </div>
    )}
  </section>
)}

{activeView === "assignment-submissions" && (
  <section className="teacher-panel">
    <button
      className="teacher-back-btn"
      onClick={() => {
        setActiveView("assignments");
        setGradingSubmission(null);
        fetchAssignments();
      }}
    >
      <ArrowLeft size={17} />
      Back to Assignments
    </button>

    <div className="teacher-section-heading">
      <div>
        <h2>{selectedAssignment?.title || "Submissions"}</h2>
        <p>Review and grade student submissions.</p>
      </div>
      <button
        className="teacher-refresh"
        onClick={() => fetchAssignmentSubmissions(selectedAssignment)}
        title="Refresh submissions"
      >
        <RefreshCw size={17} />
      </button>
    </div>

    {submissionsLoading ? (
      <div className="teacher-empty">Loading submissions...</div>
    ) : assignmentSubmissions.length === 0 ? (
      <div className="teacher-empty">
        <Users size={38} />
        <h3>No submissions yet</h3>
        <p>Student submissions will appear here.</p>
      </div>
    ) : (
      <div className="teacher-table-wrap">
        <table className="teacher-data-table">
          <thead>
            <tr>
              <th>Student</th>
              <th>Submitted</th>
              <th>Status</th>
              <th>Marks</th>
              <th>Action</th>
            </tr>
          </thead>

          <tbody>
            {assignmentSubmissions.map(submission => (
              <tr key={submission.id}>
                <td>
                  <div className="teacher-table-user">
                    <div className="teacher-student-avatar">
                      {(submission.student_name || "S")
                        .charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <strong>{submission.student_name}</strong>
                      <span>{submission.student_email}</span>
                    </div>
                  </div>
                </td>

                <td>
                  {submission.submitted_at
                    ? new Date(submission.submitted_at).toLocaleString()
                    : "—"}
                </td>

                <td>
                  <span className={`teacher-status ${submission.status}`}>
                    {submission.status}
                  </span>
                </td>

                <td>
                  {submission.marks_obtained == null
                    ? "Not graded"
                    : `${submission.marks_obtained}/${selectedAssignment?.total_marks}`}
                </td>

                <td>
                  <button
                    className="teacher-view-btn"
                    onClick={() => {
                      setGradingSubmission(submission);
                      setGradeForm({
                        marks_obtained:
                          submission.marks_obtained ?? "",
                        feedback: submission.feedback || ""
                      });
                    }}
                  >
                    <Eye size={15} />
                    Review / Grade
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )}

    {gradingSubmission && (
      <div className="teacher-assignment-review">
        <div className="teacher-section-heading">
          <div>
            <h3>Review Submission</h3>
            <p>{gradingSubmission.student_name}</p>
          </div>
          <button
            className="teacher-refresh"
            onClick={() => setGradingSubmission(null)}
          >
            <X size={18} />
          </button>
        </div>


<div className="teacher-submission-content">
  <strong>Student's Answer</strong>

  {gradingSubmission.file_path ? (
    <div className="teacher-answer-pdf">
      <div className="teacher-answer-pdf-info">
        <FileQuestion size={25} />
        <div>
          <strong>
            {gradingSubmission.file_name || "Student Answer.pdf"}
          </strong>
          <span>Uploaded answer sheet</span>
        </div>
      </div>

      <div className="teacher-answer-pdf-actions">
        <a
          href={`http://localhost:5000${gradingSubmission.file_path}`}
          target="_blank"
          rel="noreferrer"
        >
          <Eye size={16} />
          View PDF
        </a>

        <a
          href={`http://localhost:5000${gradingSubmission.file_path}`}
          download={gradingSubmission.file_name || "Student-Answer.pdf"}
        >
          <Download size={16} />
          Download
        </a>
      </div>
    </div>
  ) : (
    <p>No answer PDF uploaded.</p>
  )}

  {gradingSubmission.submission_text && (
    <div className="teacher-written-answer">
      <strong>Written Answer</strong>
      <p>{gradingSubmission.submission_text}</p>
    </div>
  )}
</div>


        <form onSubmit={submitGrade}>
          <label>Marks obtained (out of {selectedAssignment?.total_marks})</label>
          <input
            type="number"
            min="0"
            max={selectedAssignment?.total_marks || 100}
            step="0.01"
            required
            value={gradeForm.marks_obtained}
            onChange={event =>
              setGradeForm(previous => ({
                ...previous,
                marks_obtained: event.target.value
              }))
            }
          />

          <label>Feedback for student</label>
          <textarea
            rows={4}
            value={gradeForm.feedback}
            onChange={event =>
              setGradeForm(previous => ({
                ...previous,
                feedback: event.target.value
              }))
            }
            placeholder="Write feedback and suggestions..."
          />

          <button type="submit" className="teacher-submit">
            <CheckCircle2 size={17} />
            Save Grade
          </button>
        </form>
      </div>
    )}
  </section>
)}

{activeView === "announcements" && (
  <section className="teacher-panel">
    <Announcements />
  </section>
)}
          {activeView === "performance" && (
            <section className="teacher-panel">
              <div className="teacher-section-heading">
                <div>
                  <h2>Performance Reports</h2>
                  <p>Understand how students perform across your quizzes.</p>
                </div>
                <button
                  className="teacher-refresh"
                  onClick={fetchAnalytics}
                  title="Refresh analytics"
                >
                  <RefreshCw size={17} />
                </button>
              </div>

              {analyticsLoading ? (
                <div className="teacher-empty">Loading performance reports...</div>
              ) : (
                <>
                  <div className="teacher-stats">
                    <div className="teacher-stat-card">
                      <div className="teacher-stat-icon purple">
                        <BookOpen size={21} />
                      </div>
                      <div>
                        <span>Total Quizzes</span>
                        <strong>{analytics?.total_quizzes || 0}</strong>
                      </div>
                    </div>

                    <div className="teacher-stat-card">
                      <div className="teacher-stat-icon blue">
                        <Users size={21} />
                      </div>
                      <div>
                        <span>Unique Students</span>
                        <strong>{analytics?.total_students || 0}</strong>
                      </div>
                    </div>

                    <div className="teacher-stat-card">
                      <div className="teacher-stat-icon green">
                        <Activity size={21} />
                      </div>
                      <div>
                        <span>Total Attempts</span>
                        <strong>{analytics?.total_attempts || 0}</strong>
                      </div>
                    </div>

                    <div className="teacher-stat-card">
                      <div className="teacher-stat-icon orange">
                        <Target size={21} />
                      </div>
                      <div>
                        <span>Average Score</span>
                        <strong>{Number(analytics?.average_percentage || 0).toFixed(1)}%</strong>
                      </div>
                    </div>
                  </div>

                  <div className="teacher-report-highlight">
                    <div>
                      <Trophy size={25} />
                      <div>
                        <span>Highest score recorded</span>
                        <strong>{Number(analytics?.highest_percentage || 0).toFixed(1)}%</strong>
                      </div>
                    </div>
                    <p>Based on attempts across your quizzes.</p>
                  </div>

                  <h3 className="teacher-subheading">Quiz-wise Analytics</h3>

                  {analyticsQuizzes.length === 0 ? (
                    <div className="teacher-empty">
                      <BarChart3 size={36} />
                      <h3>No analytics available</h3>
                      <p>Quiz performance will appear after students submit attempts.</p>
                    </div>
                  ) : (
                    <div className="teacher-analytics-list">
                      {analyticsQuizzes.map(quiz => (
                        <div className="teacher-analytics-card" key={quiz.id}>
                          <div className="teacher-analytics-top">
                            <div>
                              <h3>{quiz.title}</h3>
                              <span className={`teacher-status ${quiz.status}`}>
                                {quiz.status}
                              </span>
                            </div>
                            <strong>
                              {Number(quiz.average_percentage || 0).toFixed(1)}%
                              <small> average</small>
                            </strong>
                          </div>

                          <div className="teacher-progress-track">
                            <div
                              className="teacher-progress-fill"
                              style={{
                                width: `${Math.min(100, Math.max(0, Number(quiz.average_percentage || 0)))}%`
                              }}
                            />
                          </div>

                          <div className="teacher-analytics-meta">
                            <span><Users size={15} /> {quiz.students || 0} students</span>
                            <span><Activity size={15} /> {quiz.attempts || 0} attempts</span>
                            <span><Trophy size={15} /> Best: {Number(quiz.highest_percentage || 0).toFixed(1)}%</span>
                            <span>Lowest: {Number(quiz.lowest_percentage || 0).toFixed(1)}%</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </section>
          )}
        </section>
      </main>



      {showCreate && (
        <div className="teacher-modal-overlay">
          <div className="teacher-modal">
            <div className="teacher-modal-header">
              <div>
                <h2>Create New Quiz</h2>
                <p>Enter the basic details of your assessment.</p>
              </div>
              <button onClick={() => setShowCreate(false)}>
                <X size={21} />
              </button>
            </div>

            <form onSubmit={createQuiz}>
              <label>Quiz Title</label>
              <input
                name="title"
                value={quizForm.title}
                onChange={updateQuizField}
                placeholder="e.g. JavaScript Fundamentals"
                required
                minLength={3}
              />

              <label>Description</label>
              <textarea
                name="description"
                value={quizForm.description}
                onChange={updateQuizField}
                placeholder="Describe what students will learn..."
                rows={3}
              />

              <div className="teacher-form-row">
                <div>
                  <label>Duration (minutes)</label>
                  <input
                    type="number"
                    name="duration_minutes"
                    min="1"
                    max="300"
                    value={quizForm.duration_minutes}
                    onChange={updateQuizField}
                    required
                  />
                </div>

                <div>
                  <label>Difficulty</label>
                  <select
                    name="difficulty"
                    value={quizForm.difficulty}
                    onChange={updateQuizField}
                  >
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                </div>
              </div>

              <div className="teacher-modal-actions">
                <button
                  type="button"
                  className="teacher-cancel"
                  onClick={() => setShowCreate(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="teacher-submit">
                  Create Quiz
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showQuestion && selectedQuiz && (
        <div className="teacher-modal-overlay">
          <div className="teacher-modal teacher-question-modal">
            <div className="teacher-modal-header">
              <div>
                <h2>Add Question</h2>
                <p>{selectedQuiz.title}</p>
              </div>
              <button onClick={() => setShowQuestion(false)}>
                <X size={21} />
              </button>
            </div>

            <form onSubmit={addQuestion}>
              <label>Question</label>
              <textarea
                name="question_text"
                value={questionForm.question_text}
                onChange={updateQuestionField}
                placeholder="Enter your question..."
                rows={3}
                required
              />

              {["a", "b", "c", "d"].map(option => (
                <React.Fragment key={option}>
                  <label>Option {option.toUpperCase()}</label>
                  <input
                    name={`option_${option}`}
                    value={questionForm[`option_${option}`]}
                    onChange={updateQuestionField}
                    required
                    placeholder={`Enter option ${option.toUpperCase()}`}
                  />
                </React.Fragment>
              ))}

              <div className="teacher-form-row">
                <div>
                  <label>Correct Answer</label>
                  <select
                    name="correct_option"
                    value={questionForm.correct_option}
                    onChange={updateQuestionField}
                  >
                    <option value="A">Option A</option>
                    <option value="B">Option B</option>
                    <option value="C">Option C</option>
                    <option value="D">Option D</option>
                  </select>
                </div>

                <div>
                  <label>Marks</label>
                  <input
                    type="number"
                    name="marks"
                    min="1"
                    max="100"
                    value={questionForm.marks}
                    onChange={updateQuestionField}
                    required
                  />
                </div>
              </div>

              <div className="teacher-modal-actions">
                <button
                  type="button"
                  className="teacher-cancel"
                  onClick={() => setShowQuestion(false)}
                >
                  Close
                </button>
                <button type="submit" className="teacher-submit">
                  Save Question
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
            {showAssignmentModal && (
        <div className="teacher-modal-overlay">
          <div className="teacher-modal">
            <div className="teacher-modal-header">
              <div>
                <h2>Create Assignment</h2>
                <p>Provide assignment details for your students.</p>
              </div>
              <button
                type="button"
                onClick={() => setShowAssignmentModal(false)}
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={createAssignment}>
              <label>Assignment Title</label>
              <input
                value={assignmentForm.title}
                onChange={e =>
                  setAssignmentForm(prev => ({
                    ...prev,
                    title: e.target.value
                  }))
                }
                placeholder="Enter assignment title"
                required
              />

              <label>Description / Instructions</label>
              <textarea
                rows={4}
                value={assignmentForm.description}
                onChange={e =>
                  setAssignmentForm(prev => ({
                    ...prev,
                    description: e.target.value
                  }))
                }
                placeholder="Write assignment instructions..."
              />

              <label>Subject</label>
              <input
                value={assignmentForm.subject}
                onChange={e =>
                  setAssignmentForm(prev => ({
                    ...prev,
                    subject: e.target.value
                  }))
                }
                placeholder="e.g. Python, Java, DBMS"
              />

              <label>Upload Question Paper (PDF)</label>

<input
  type="file"
  accept=".pdf,application/pdf"
  onChange={event => {
    const file = event.target.files[0];

    if (file && file.type !== "application/pdf") {
      setError("Please select a valid PDF file.");
      event.target.value = "";
      setAssignmentPdf(null);
      return;
    }

    if (file && file.size > 15 * 1024 * 1024) {
      setError("PDF must be smaller than 15 MB.");
      event.target.value = "";
      setAssignmentPdf(null);
      return;
    }

    setError("");
    setAssignmentPdf(file || null);
  }}
/>

{assignmentPdf && (
  <p>Selected PDF: {assignmentPdf.name}</p>
)}

              <div className="teacher-form-row">
                <div>
                  <label>Due Date</label>
                  <input
                    type="datetime-local"
                    value={assignmentForm.due_date}
                    onChange={e =>
                      setAssignmentForm(prev => ({
                        ...prev,
                        due_date: e.target.value
                      }))
                    }
                    required
                  />
                </div>

                <div>
                  <label>Total Marks</label>
                  <input
                    type="number"
                    min="1"
                    value={assignmentForm.total_marks}
                    onChange={e =>
                      setAssignmentForm(prev => ({
                        ...prev,
                        total_marks: e.target.value
                      }))
                    }
                    required
                  />
                </div>
              </div>

              <div className="teacher-modal-actions">
                <button
                  type="button"
                  className="teacher-cancel"
                  onClick={() => setShowAssignmentModal(false)}
                >
                  Cancel
                </button>

                <button type="submit" className="teacher-submit">
                  <Plus size={17} />
                  Create Assignment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}




function QuizCard({
  quiz,
  openQuestionForm,
  updateQuizStatus,
  deleteQuiz
}) {
  return (
    <article className="teacher-quiz-card">
      <div className="teacher-quiz-card-top">
        <span className={`teacher-status ${quiz.status}`}>
          {quiz.status}
        </span>
        <span className="teacher-difficulty">{quiz.difficulty}</span>
      </div>

      <h3>{quiz.title}</h3>

      <p className="teacher-quiz-description">
        {quiz.description || "No description added."}
      </p>

      <div className="teacher-quiz-meta">
        <span>
          <FileQuestion size={15} />
          {quiz.question_count || 0} questions
        </span>
        <span>
          <Clock size={15} />
          {quiz.duration_minutes} min
        </span>
      </div>

      <div className="teacher-quiz-meta">
        <span>
          <Users size={15} />
          {quiz.attempt_count || 0} attempts
        </span>
      </div>

      <div className="teacher-card-actions">
        <button
          className="teacher-add-question"
          disabled={quiz.status !== "draft"}
          onClick={() => openQuestionForm(quiz)}
        >
          <Plus size={16} />
          Add Questions
        </button>

        <button
          className="teacher-publish"
          onClick={() => updateQuizStatus(quiz)}
        >
          <Send size={15} />
          {quiz.status === "published" ? "Unpublish" : "Publish"}
        </button>

        <button
          className="teacher-delete"
          onClick={() => deleteQuiz(quiz)}
          title="Delete quiz"
        >
          <Trash2 size={16} />
        </button>
      </div>
    </article>
  );
}

export default Teacher;
