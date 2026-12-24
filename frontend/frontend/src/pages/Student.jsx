
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  BookOpen, LayoutDashboard, Trophy, UserRound, LogOut,
  Menu, X, Search, Bell, ArrowRight, Clock3, CircleCheck,
  ChartNoAxesColumnIncreasing, Flame, Play, Sparkles,
  SlidersHorizontal, Award, Swords, CalendarDays,FileQuestion,Megaphone
} from "lucide-react";
import "./Student.css";
import SmartRecommendations from "../components/SmartRecommendations";
import Announcements from "../components/Announcements";

const API_URL = "http://localhost:5000/api";

function Student() {
  const navigate = useNavigate();

  const [user, setUser] = useState({});
  const [quizzes, setQuizzes] = useState([]);
  const [results, setResults] = useState([]);
  const [search, setSearch] = useState("");
  const [difficultyFilter, setDifficultyFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [sortBy, setSortBy] = useState("latest");
  const [activeMenu, setActiveMenu] = useState("Dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [resultsLoading, setResultsLoading] = useState(true);

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [notificationLoading, setNotificationLoading] = useState(false);

  // Daily learning streak
  const [streakData, setStreakData] = useState({
    currentStreak: 0,
    longestStreak: 0,
    weeklyActivity: []
  });
  const [streakLoading, setStreakLoading] = useState(true);

  useEffect(() => {
    const storedUser = localStorage.getItem("quizoraUser");
    const token = localStorage.getItem("quizoraToken");

    if (!storedUser || !token) {
      navigate("/");
      return;
    }

    try {
      const parsedUser = JSON.parse(storedUser);

      if (parsedUser.role !== "student") {
        navigate(parsedUser.role === "admin" ? "/admin" : "/teacher");
        return;
      }

      setUser(parsedUser);
      fetchQuizzes(token);
      fetchResults(token);
      fetchNotifications();
      fetchStreak(token);
    } catch {
      localStorage.removeItem("quizoraUser");
      localStorage.removeItem("quizoraToken");
      navigate("/");
    }
  }, [navigate]);

  const fetchQuizzes = async (token) => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/student/quizzes`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load quizzes.");
      }

      setQuizzes(data.quizzes || []);
    } catch (err) {
      setError(err.message || "Unable to connect to the server.");
    } finally {
      setLoading(false);
    }
  };

  const fetchResults = async (token) => {
    try {
      setResultsLoading(true);

      const response = await fetch(`${API_URL}/student/results`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load results.");
      }

      setResults(data.results || []);
    } catch (err) {
      console.error("Results loading error:", err);
    } finally {
      setResultsLoading(false);
    }
  };

  // Fetch daily learning streak
  const fetchStreak = async (token) => {
    try {
      setStreakLoading(true);

      const response = await fetch(`${API_URL}/student/streak`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load learning streak.");
      }

      setStreakData({
        currentStreak: Number(data.currentStreak || 0),
        longestStreak: Number(data.longestStreak || 0),
        weeklyActivity: data.weeklyActivity || []
      });
    } catch (err) {
      console.error("Streak loading error:", err);
    } finally {
      setStreakLoading(false);
    }
  };

  // Fetch notifications
  const fetchNotifications = async () => {
    try {
      setNotificationLoading(true);

      const token = localStorage.getItem("quizoraToken");

      const response = await fetch(`${API_URL}/notifications`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to fetch notifications.");
      }

      setNotifications(data.notifications || []);
      setUnreadCount(Number(data.unreadCount || 0));
    } catch (error) {
      console.error("Notification error:", error);
    } finally {
      setNotificationLoading(false);
    }
  };

  // Mark one notification as read
  const markNotificationRead = async (notification) => {
    try {
      const token = localStorage.getItem("quizoraToken");

      if (Number(notification.is_read) === 0) {
        const response = await fetch(
          `${API_URL}/notifications/${notification.id}/read`,
          {
            method: "PATCH",
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to update notification.");
        }

        setNotifications((previous) =>
          previous.map((item) =>
            item.id === notification.id
              ? { ...item, is_read: 1 }
              : item
          )
        );

        setUnreadCount((previous) => Math.max(0, previous - 1));
      }

      setNotificationOpen(false);

      if (notification.link) {
        navigate(notification.link);
      }
    } catch (error) {
      console.error("Mark notification read error:", error);
    }
  };

  // Mark all notifications as read
  const markAllNotificationsRead = async () => {
    try {
      const token = localStorage.getItem("quizoraToken");

      const response = await fetch(
        `${API_URL}/notifications/read-all`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update notifications.");
      }

      setNotifications((previous) =>
        previous.map((item) => ({ ...item, is_read: 1 }))
      );

      setUnreadCount(0);
    } catch (error) {
      console.error("Mark all read error:", error);
    }
  };

  const logout = () => {
    localStorage.removeItem("quizoraToken");
    localStorage.removeItem("quizoraUser");
    localStorage.removeItem("name");
    localStorage.removeItem("email");
    navigate("/");
  };

  // Completed results and statistics
  const completedResults = results.filter(
    (item) => item.status === "completed"
  );

  const averageScore = completedResults.length
    ? Math.round(
        completedResults.reduce(
          (sum, item) => sum + Number(item.percentage || 0),
          0
        ) / completedResults.length
      )
    : 0;

  const recentResults = results.slice(0, 3);

  // Group completed quiz results by topic
  const topicAnalysis = Object.values(
    completedResults.reduce((groups, result) => {
      const topic = result.quiz_title || "General";

      if (!groups[topic]) {
        groups[topic] = {
          topic,
          totalScore: 0,
          attempts: 0
        };
      }

      groups[topic].totalScore += Number(result.percentage || 0);
      groups[topic].attempts += 1;

      return groups;
    }, {})
  )
    .map((item) => ({
      ...item,
      average: Math.round(item.totalScore / item.attempts)
    }))
    .sort((a, b) => a.average - b.average);

  const weakTopics = topicAnalysis.filter((item) => item.average < 50);
  const strongTopics = topicAnalysis.filter((item) => item.average >= 80);

  // Identify quizzes already completed
  const completedQuizIds = new Set(
    completedResults
      .map((item) => Number(item.quiz_id))
      .filter((id) => Number.isFinite(id) && id > 0)
  );

  // Search, filter and sort quizzes
  const filteredQuizzes = quizzes
    .filter((quiz) => {
      const searchText =
        `${quiz.title || ""} ${quiz.category || ""}`.toLowerCase();

      const searchMatch = searchText.includes(search.toLowerCase());

      const difficulty = String(
        quiz.difficulty || quiz.level || ""
      ).toLowerCase();

      const difficultyMatch =
        difficultyFilter === "All" ||
        difficulty === difficultyFilter.toLowerCase();

      const isCompleted = completedQuizIds.has(Number(quiz.id));

      const statusMatch =
        statusFilter === "All" ||
        (statusFilter === "Completed" && isCompleted) ||
        (statusFilter === "Available" && !isCompleted);

      return searchMatch && difficultyMatch && statusMatch;
    })
    .sort((a, b) => {
      if (sortBy === "alphabetical") {
        return (a.title || "").localeCompare(b.title || "");
      }

      return (
        new Date(b.created_at || 0).getTime() -
        new Date(a.created_at || 0).getTime()
      );
    });

  const menuItems = [
    { name: "Dashboard", icon: LayoutDashboard, path: "/student" },
    { name: "My Quizzes", icon: BookOpen, path: "/my-quizzes" },
    { name: "My Results", icon: Trophy, path: "/results" },
    { name: "Achievements", icon: Award, path: "/achievements" },
    { name: "My Profile", icon: UserRound, path: "/profile" },
    { name: "Challenge a Friend", icon: Swords, path: "/challenges" },
    {
      name: "AI Doubt Solver",
      icon: Sparkles,
      path: "/doubt-solver"
    },
    {
      name: "Study Planner",
      icon: CalendarDays,
      path: "/study-planner"
    },
    {
  name: "Assignments",
  icon: FileQuestion,
  path: "/student-assignments"
},
{
  name: "Announcements",
  icon: Megaphone
},
  ];

  const firstName = user.name
    ? user.name.trim().split(" ")[0]
    : "Student";

  return (
    <div className="student-layout">
      {sidebarOpen && (
        <div
          className="student-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`student-sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="student-brand">
          <div className="student-brand-icon">
            <BookOpen size={22} />
          </div>

          <span>QUIZ<span>ORA</span></span>

          <button
            className="close-sidebar"
            onClick={() => setSidebarOpen(false)}
          >
            <X size={20} />
          </button>
        </div>

        <div className="sidebar-section-label">MENU</div>

        <nav className="student-nav">
          {menuItems.map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.name}
                className={`student-nav-item ${
                  activeMenu === item.name ? "active" : ""
                }`}
                onClick={() => {
  setActiveMenu(item.name);
  setSidebarOpen(false);

  if (item.name !== "Announcements") {
    navigate(item.path);
  }
}}
              >
                <Icon size={19} />
                <span>{item.name}</span>

                {item.name === "Dashboard" && (
                  <span className="nav-active-dot" />
                )}
              </button>
            );
          })}

          <button
            className={`student-nav-item leaderboard-link ${
              activeMenu === "Leaderboard" ? "active" : ""
            }`}
            onClick={() => {
              setActiveMenu("Leaderboard");
              setSidebarOpen(false);
              navigate("/leaderboard");
            }}
          >
            <Trophy size={18} />
            <span>Leaderboard</span>
          </button>
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-help">
            <div className="help-sparkle">
              <Sparkles size={18} />
            </div>
            <strong>Keep learning!</strong>
            <p>
              Every quiz brings you one step closer to your goals.
            </p>
          </div>

          <button className="student-logout" onClick={logout}>
            <LogOut size={18} /> Sign out
          </button>
        </div>
      </aside>

      <main className="student-main">
        <header className="student-topbar">
          <div className="topbar-left">
            <button
              className="mobile-menu"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu size={22} />
            </button>

            <div>
              <span className="breadcrumb">Workspace /</span>
              <strong> Student Dashboard</strong>
            </div>
          </div>

          <div className="topbar-right">
            <div className="notification-wrapper">
              <button
                className="notification-button"
                aria-label="Notifications"
                onClick={() => {
                  setNotificationOpen((previous) => !previous);

                  if (!notificationOpen) {
                    fetchNotifications();
                  }
                }}
              >
                <Bell size={19} />

                {unreadCount > 0 && (
                  <span className="notification-badge">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </button>

              {notificationOpen && (
                <div className="notification-dropdown">
                  <div className="notification-header">
                    <div>
                      <strong>Notifications</strong>
                      <span>{unreadCount} unread</span>
                    </div>

                    {unreadCount > 0 && (
                      <button onClick={markAllNotificationsRead}>
                        Mark all read
                      </button>
                    )}
                  </div>

                  <div className="notification-list">
                    {notificationLoading ? (
                      <div className="notification-empty">
                        Loading notifications...
                      </div>
                    ) : notifications.length === 0 ? (
                      <div className="notification-empty">
                        <Bell size={25} />
                        <strong>You're all caught up!</strong>
                        <p>No notifications yet.</p>
                      </div>
                    ) : (
                      notifications.map((notification) => (
                        <button
                          key={notification.id}
                          className={`notification-item ${
                            Number(notification.is_read) === 0
                              ? "unread"
                              : ""
                          }`}
                          onClick={() =>
                            markNotificationRead(notification)
                          }
                        >
                          <span className="notification-item-icon">
                            <Bell size={17} />
                          </span>

                          <span className="notification-item-content">
                            <strong>{notification.title}</strong>
                            <span>{notification.message}</span>
                            <small>
                              {new Date(
                                notification.created_at
                              ).toLocaleString()}
                            </small>
                          </span>

                          {Number(notification.is_read) === 0 && (
                            <span className="notification-unread-dot" />
                          )}
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="topbar-user">
              <div className="user-avatar">
                {firstName.charAt(0).toUpperCase()}
              </div>
              <div className="topbar-user-info">
                <strong>{user.name || "Student"}</strong>
                <span>Student</span>
              </div>
            </div>
          </div>
        </header>

        <div className="student-content">
          {activeMenu === "Announcements" ? (
  <Announcements />
) : (
  <>
<section className="student-welcome">
  <div className="welcome-copy">
    <div className="welcome-date">
      <span className="welcome-live-dot"></span>
      YOUR LEARNING SPACE
    </div>

    <h1>
      Welcome back, <span>{firstName}!</span>
    </h1>

    <p>
      Every question you solve brings you one step closer
      to your goals. Ready to level up today?
    </p>

    <div className="welcome-bottom-line">
      <span className="welcome-status-dot"></span>
      Your next learning adventure starts here
    </div>
  </div>

  <div className="welcome-visual">
    <div className="welcome-orbit orbit-one"></div>
    <div className="welcome-orbit orbit-two"></div>
    <div className="welcome-orbit orbit-three"></div>

    <div className="welcome-glow"></div>

    <div className="welcome-decoration-icon">
      <BookOpen size={42} />
    </div>

    <div className="welcome-floating-card floating-card-top">
      <span>✦</span> KEEP LEARNING
    </div>

    <div className="welcome-floating-card floating-card-bottom">
      <span>↗</span> LEVEL UP
    </div>
  </div>
</section>

          <section className="student-stats">
            <div className="student-stat-card">
              <div className="stat-icon purple-stat">
                <BookOpen size={21} />
              </div>
              <div>
                <span>Available Quizzes</span>
                <strong>{quizzes.length}</strong>
                <small>Published quizzes</small>
              </div>
            </div>

            <div className="student-stat-card">
              <div className="stat-icon orange-stat">
                <Flame size={21} />
              </div>
              <div>
                <span>Learning Streak</span>
                <strong>
                  {streakLoading
                    ? "..."
                    : `${streakData.currentStreak} days`}
                </strong>
                <small>
                  {streakLoading
                    ? "Loading your streak..."
                    : streakData.currentStreak > 0
                    ? "Keep your momentum going!"
                    : "Complete a quiz to start"}
                </small>
              </div>
            </div>

            <div className="student-stat-card">
              <div className="stat-icon green-stat">
                <CircleCheck size={21} />
              </div>
              <div>
                <span>Completed Quizzes</span>
                <strong>
                  {resultsLoading ? "..." : completedResults.length}
                </strong>
                <small>Your completed attempts</small>
              </div>
            </div>

            <div className="student-stat-card">
              <div className="stat-icon blue-stat">
                <ChartNoAxesColumnIncreasing size={21} />
              </div>
              <div>
                <span>Average Score</span>
                <strong>
                  {resultsLoading
                    ? "..."
                    : completedResults.length
                    ? `${averageScore}%`
                    : "—"}
                </strong>
                <small>Based on completed quizzes</small>
              </div>
            </div>
          </section>

          <section className="student-section">
            <div className="section-heading">
              <div>
                <span className="section-eyebrow">
                  PICK YOUR CHALLENGE
                </span>
                <h2>Explore quizzes</h2>
                <p>Choose a topic and test what you know.</p>
              </div>
            </div>

            <div className="quiz-discovery-toolbar">
              <div className="quiz-search">
                <Search size={17} />
                <input
                  type="text"
                  placeholder="Search by quiz title or category..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />

                {search && (
                  <button
                    className="clear-quiz-search"
                    onClick={() => setSearch("")}
                    aria-label="Clear search"
                  >
                    <X size={15} />
                  </button>
                )}
              </div>

              <div className="quiz-filter-controls">
                <div className="filter-label">
                  <SlidersHorizontal size={16} />
                  <span>Filters</span>
                </div>

                <select
                  value={difficultyFilter}
                  onChange={(e) => setDifficultyFilter(e.target.value)}
                  aria-label="Filter by difficulty"
                >
                  <option value="All">All Difficulties</option>
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                </select>

                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  aria-label="Filter by completion status"
                >
                  <option value="All">All Quizzes</option>
                  <option value="Available">Available</option>
                  <option value="Completed">Completed</option>
                </select>

                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  aria-label="Sort quizzes"
                >
                  <option value="latest">Latest First</option>
                  <option value="alphabetical">A – Z</option>
                </select>
              </div>
            </div>

            <div className="quiz-results-count">
              Showing <strong>{filteredQuizzes.length}</strong> of{" "}
              <strong>{quizzes.length}</strong> quizzes
            </div>

            {loading ? (
              <div className="empty-quiz-state">
                Loading published quizzes...
              </div>
            ) : error ? (
              <div className="empty-quiz-state">
                <h3>Couldn't load quizzes</h3>
                <p>{error}</p>
                <button
                  onClick={() =>
                    fetchQuizzes(localStorage.getItem("quizoraToken"))
                  }
                >
                  Try again
                </button>
              </div>
            ) : filteredQuizzes.length === 0 ? (
              <div className="empty-quiz-state">
                <Search size={28} />
                <h3>
                  {quizzes.length === 0
                    ? "No published quizzes yet"
                    : "No matching quizzes found"}
                </h3>
                <p>
                  {quizzes.length === 0
                    ? "Ask your teacher to publish a quiz."
                    : "Try changing your search or filters."}
                </p>

                {quizzes.length > 0 && (
                  <button
                    onClick={() => {
                      setSearch("");
                      setDifficultyFilter("All");
                      setStatusFilter("All");
                      setSortBy("latest");
                    }}
                  >
                    Clear all filters
                  </button>
                )}
              </div>
            ) : (
              <div className="student-quiz-grid">
                {filteredQuizzes.map((quiz) => {
                  const level =
                    quiz.difficulty || quiz.level || "Beginner";

                  const color =
                    level.toLowerCase() === "easy"
                      ? "green"
                      : level.toLowerCase() === "hard"
                      ? "orange"
                      : "blue";

                  const isCompleted = completedQuizIds.has(
                    Number(quiz.id)
                  );

                  return (
                    <article
                      className="student-quiz-card"
                      key={quiz.id}
                    >
                      <div className="quiz-card-top">
                        <div className={`quiz-subject-icon ${color}`}>
                          <BookOpen size={22} />
                        </div>

                        <span className={`quiz-level ${level.toLowerCase()}`}>
                          {level}
                        </span>
                      </div>

                      <span className="quiz-category">
                        {quiz.category || "General"}
                      </span>

                      <h3>{quiz.title}</h3>

                      {quiz.description && (
                        <p className="quiz-description">
                          {quiz.description}
                        </p>
                      )}

                      <div className="quiz-card-meta">
                        <span>
                          <BookOpen size={15} />{" "}
                          {quiz.questions ?? quiz.question_count ?? 0} questions
                        </span>

                        <span>
                          <Clock3 size={15} />{" "}
                          {quiz.duration || quiz.duration_minutes || 0}
                          {typeof quiz.duration === "number" ||
                          !quiz.duration
                            ? " min"
                            : ""}
                        </span>
                      </div>

                      {isCompleted && (
                        <span className="quiz-completed-label">
                          <CircleCheck size={14} /> Previously completed
                        </span>
                      )}

                      <button
                        className="start-quiz-button"
                        onClick={() => navigate(`/quiz/${quiz.id}`)}
                      >
                        <Play size={15} fill="currentColor" />
                        {isCompleted ? "Retake quiz" : "Start quiz"}
                        <ArrowRight size={16} />
                      </button>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* DAILY LEARNING STREAK */}
          <section className="learning-streak-section">
            <div className="learning-streak-heading">
              <div>
                <span className="section-eyebrow">
                  BUILD YOUR CONSISTENCY
                </span>
                <h2>
                  <Flame size={23} /> Daily Learning Streak
                </h2>
                <p>
                  Complete at least one quiz each day to keep your streak alive.
                </p>
              </div>

              <div className="streak-best-badge">
                <Trophy size={18} />
                <div>
                  <span>Longest streak</span>
                  <strong>
                    {streakLoading
                      ? "..."
                      : `${streakData.longestStreak} days`}
                  </strong>
                </div>
              </div>
            </div>

            <div className="streak-calendar-card">
              <div className="streak-calendar-top">
                <div>
                  <span className="streak-calendar-label">
                    YOUR LAST 7 DAYS
                  </span>
                  <h3>Your activity</h3>
                </div>

                <div className="streak-current-count">
                  <Flame size={22} />
                  <strong>
                    {streakLoading
                      ? "..."
                      : streakData.currentStreak}
                  </strong>
                  <span>day streak</span>
                </div>
              </div>

              {streakLoading ? (
                <div className="streak-loading">
                  Loading your activity...
                </div>
              ) : (
                <div className="streak-week">
                  {streakData.weeklyActivity.map((day) => (
                    <div
                      className={`streak-day ${
                        day.active ? "active" : ""
                      }`}
                      key={day.date}
                      title={`${day.date}: ${
                        day.active ? "Quiz completed" : "No quiz completed"
                      }`}
                    >
                      <span className="streak-day-name">
                        {day.day}
                      </span>

                      <div className="streak-day-circle">
                        {day.active ? (
                          <CircleCheck size={20} />
                        ) : (
                          <span />
                        )}
                      </div>

                      <span className="streak-day-status">
                        {day.active ? "Done" : "—"}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <div className="streak-calendar-footer">
                <CalendarDays size={17} />
                <span>
                  {streakData.currentStreak > 0
                    ? "Great consistency! Come back tomorrow to continue."
                    : "Complete a quiz today to begin your learning streak."}
                </span>
              </div>
            </div>
          </section>
{/* SMART STUDY RECOMMENDATIONS */}
<SmartRecommendations
  quizzes={quizzes}
  results={results}
  onStart={(quizId) => navigate(`/quiz/${quizId}`)}
/>
          {/* STUDENT TOPIC ANALYSIS */}
          <section className="topic-analysis-section">
            <div className="topic-analysis-heading">
              <div>
                <span className="section-eyebrow">
                  SMART LEARNING INSIGHTS
                </span>
                <h2>Your Topic Analysis</h2>
                <p>
                  Understand your strengths and discover where to improve.
                </p>
              </div>

              <div className="topic-analysis-icon">
                <ChartNoAxesColumnIncreasing size={25} />
              </div>
            </div>

            {resultsLoading ? (
              <div className="topic-empty">
                Analysing your performance...
              </div>
            ) : topicAnalysis.length === 0 ? (
              <div className="topic-empty">
                <Sparkles size={30} />
                <h3>Your insights will appear here!</h3>
                <p>
                  Complete a few quizzes to discover your strong and weak topics.
                </p>
              </div>
            ) : (
              <>
                <div className="topic-summary-grid">
                  <div className="topic-summary-card">
                    <span>Total Topics</span>
                    <strong>{topicAnalysis.length}</strong>
                  </div>

                  <div className="topic-summary-card">
                    <span>Strong Topics</span>
                    <strong className="topic-strong-number">
                      {strongTopics.length}
                    </strong>
                  </div>

                  <div className="topic-summary-card">
                    <span>Needs Practice</span>
                    <strong className="topic-weak-number">
                      {weakTopics.length}
                    </strong>
                  </div>
                </div>

                {weakTopics.length > 0 && (
                  <div className="topic-insight weak-insight">
                    <Sparkles size={20} />
                    <div>
                      <strong>Focus on improving</strong>
                      <p>
                        Start practising{" "}
                        {weakTopics.map((item) => item.topic).join(", ")}.
                        Your average score in these topics is below 50%.
                      </p>
                    </div>
                  </div>
                )}

                {strongTopics.length > 0 && (
                  <div className="topic-insight strong-insight">
                    <CircleCheck size={20} />
                    <div>
                      <strong>Great work!</strong>
                      <p>
                        You're performing well in{" "}
                        {strongTopics.map((item) => item.topic).join(", ")}.
                        Keep it up!
                      </p>
                    </div>
                  </div>
                )}

                <div className="topic-performance-list">
                  {topicAnalysis.map((item) => {
                    const status =
                      item.average >= 80
                        ? "Strong"
                        : item.average < 50
                        ? "Needs Practice"
                        : "Improving";

                    return (
                      <div
                        className="topic-performance-card"
                        key={item.topic}
                      >
                        <div className="topic-performance-top">
                          <div>
                            <strong>{item.topic}</strong>
                            <span>
                              {item.attempts} completed attempt(s)
                            </span>
                          </div>

                          <div className="topic-score-details">
                            <strong>{item.average}%</strong>
                            <span
                              className={`topic-status ${
                                status === "Strong"
                                  ? "strong"
                                  : status === "Needs Practice"
                                  ? "weak"
                                  : "improving"
                              }`}
                            >
                              {status}
                            </span>
                          </div>
                        </div>

                        <div className="topic-progress-track">
                          <div
                            className={`topic-progress-fill ${
                              status === "Strong"
                                ? "strong"
                                : status === "Needs Practice"
                                ? "weak"
                                : "improving"
                            }`}
                            style={{ width: `${item.average}%` }}
                          />
                        </div>

                        {item.average < 50 && (
                          <button
                            className="topic-practice-btn"
                            onClick={() => {
                              setSearch(item.topic);
                              setStatusFilter("All");
                              setDifficultyFilter("All");
                              document
                                .querySelector(".student-section")
                                ?.scrollIntoView({ behavior: "smooth" });
                            }}
                          >
                            Find related quizzes <ArrowRight size={15} />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </section>

          <section className="student-bottom-grid">
            <div className="learning-card">
              <div className="learning-card-icon">
                <ChartNoAxesColumnIncreasing size={21} />
              </div>

              <div>
                <span className="section-eyebrow">YOUR PROGRESS</span>
                <h3>Your learning journey</h3>
                <p>
                  You have completed {completedResults.length} quiz attempt(s).
                  Keep practising to improve your performance.
                </p>
              </div>

              <div className="progress-track">
                <div
                  className="progress-fill"
                  style={{ width: `${Math.min(averageScore, 100)}%` }}
                />
              </div>

              <span className="progress-caption">
                {completedResults.length
                  ? `Your average score is ${averageScore}%`
                  : "Complete a quiz to start tracking progress"}
              </span>

              <button
                className="results-button"
                onClick={() => navigate("/results")}
              >
                <Trophy size={16} /> View My Results
                <ArrowRight size={16} />
              </button>
            </div>

            <div className="results-card">
              <div className="results-card-heading">
                <div>
                  <span className="section-eyebrow">PERFORMANCE</span>
                  <h3>Recent results</h3>
                </div>
                <Trophy size={22} />
              </div>

              {resultsLoading ? (
                <div className="empty-results">
                  <p>Loading recent results...</p>
                </div>
              ) : recentResults.length === 0 ? (
                <div className="empty-results">
                  <div className="empty-results-icon">
                    <Trophy size={23} />
                  </div>
                  <strong>No results yet</strong>
                  <p>
                    Complete your first quiz to see your results here.
                  </p>
                </div>
              ) : (
                <div className="recent-results-list">
                  {recentResults.map((item) => (
                    <div className="recent-result-item" key={item.id}>
                      <div className="recent-result-icon">
                        <CircleCheck size={18} />
                      </div>

                      <div className="recent-result-info">
                        <strong>{item.quiz_title}</strong>
                        <span>
                          {item.score}/{item.total_marks} marks
                        </span>
                      </div>

                      <div className="recent-result-score">
                        {Number(item.percentage).toFixed(0)}%
                      </div>
                    </div>
                  ))}

                  <button
                    className="results-button"
                    onClick={() => navigate("/results")}
                  >
                    View All Results <ArrowRight size={16} />
                  </button>
                </div>
              )}
            </div>
          </section>

          <footer className="student-footer">
            <span>© {new Date().getFullYear()} QUIZORA</span>
            <span>Learn. Practise. Achieve.</span>
          </footer>
            </>
)}
        </div>
      </main>
    </div>
  );
}

export default Student;
