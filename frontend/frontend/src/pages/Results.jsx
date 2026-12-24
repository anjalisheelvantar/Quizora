
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Trophy,
  ClipboardCheck,
  Target,
  CalendarDays,
  RefreshCw,
  TrendingUp,
  Award,
  ChartNoAxesColumnIncreasing,
  BookOpen,
  Search,
  CheckCircle2,
  Clock3
} from "lucide-react";
import "./Results.css";

const API_URL = "http://localhost:5000/api";

export default function Results() {
  const navigate = useNavigate();

  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const fetchResults = async (isRefresh = false) => {
    const token = localStorage.getItem("quizoraToken");

    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    setError("");

    try {
      const response = await fetch(`${API_URL}/student/results`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load results");
      }

      setResults(data.results || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    const token = localStorage.getItem("quizoraToken");
    const user = JSON.parse(
      localStorage.getItem("quizoraUser") || "null"
    );

    if (!token || user?.role !== "student") {
      navigate("/");
      return;
    }

    fetchResults();
  }, [navigate]);

  const average = results.length
    ? Math.round(
        results.reduce(
          (sum, item) => sum + Number(item.percentage || 0),
          0
        ) / results.length
      )
    : 0;

  const bestScore = results.length
    ? Math.max(...results.map(item => Number(item.percentage || 0)))
    : 0;

  const passed = results.filter(
    item => Number(item.percentage || 0) >= 40
  ).length;

  const filteredResults = results.filter(item =>
    (item.quiz_title || "")
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const recentResults = [...results]
    .sort(
      (a, b) =>
        new Date(a.submitted_at) - new Date(b.submitted_at)
    )
    .slice(-7);

  const scoreChange =
    recentResults.length >= 2
      ? Number(
          recentResults[recentResults.length - 1].percentage || 0
        ) - Number(recentResults[0].percentage || 0)
      : 0;

  const highestRecentScore = recentResults.length
    ? Math.max(
        ...recentResults.map(item => Number(item.percentage || 0))
      )
    : 0;

  const getScoreClass = percentage => {
    if (percentage >= 80) return "excellent";
    if (percentage >= 60) return "good";
    if (percentage >= 40) return "average";
    return "poor";
  };

  const getScoreLabel = percentage => {
    if (percentage >= 80) return "Excellent";
    if (percentage >= 60) return "Good";
    if (percentage >= 40) return "Average";
    return "Needs Improvement";
  };

  const formatDate = date => {
    if (!date) return "Date unavailable";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });
  };

  return (
    <div className="results-page">
      <div className="results-container">

        {/* Top navigation */}
        <div className="results-topbar">
          <button
            className="results-back-button"
            onClick={() => navigate("/student")}
          >
            <ArrowLeft size={17} />
            Dashboard
          </button>

          <button
            className="results-refresh-button"
            onClick={() => fetchResults(true)}
            disabled={refreshing}
          >
            <RefreshCw
              size={16}
              className={refreshing ? "refresh-spinning" : ""}
            />
            Refresh
          </button>
        </div>

        {/* Hero */}
        <div className="results-hero">
          <div className="results-hero-content">
            <div className="results-eyebrow">
              <ChartNoAxesColumnIncreasing size={15} />
              PERFORMANCE CENTER
            </div>

            <h1>My Results</h1>

            <p>
              Every attempt brings you one step closer to your goals.
              Track your progress and celebrate your improvement.
            </p>
          </div>

          <div className="results-hero-icon">
            <Trophy size={36} />
          </div>
        </div>

        {loading ? (
          <div className="results-loading">
            <RefreshCw size={27} className="refresh-spinning" />
            <p>Loading your performance...</p>
          </div>
        ) : error ? (
          <div className="results-error">
            <p>{error}</p>
            <button onClick={() => fetchResults()}>
              Try Again
            </button>
          </div>
        ) : (
          <>
            {/* Statistics */}
            <div className="results-stats-grid">
              <StatCard
                icon={<ClipboardCheck size={22} />}
                label="Quizzes Attempted"
                value={results.length}
                description="Total completed attempts"
                color="purple"
              />

              <StatCard
                icon={<Target size={22} />}
                label="Average Score"
                value={`${average}%`}
                description="Your overall performance"
                color="blue"
              />

              <StatCard
                icon={<Trophy size={22} />}
                label="Best Score"
                value={`${bestScore}%`}
                description="Your highest achievement"
                color="orange"
              />

              <StatCard
                icon={<Award size={22} />}
                label="Successful Attempts"
                value={passed}
                description="Scored 40% or above"
                color="green"
              />
            </div>

            {/* Performance Overview */}
            <section className="results-panel">
              <div className="results-section-heading">
                <div>
                  <h2>Performance Overview</h2>
                  <p>A quick look at your learning progress.</p>
                </div>
                <TrendingUp size={25} />
              </div>

              <div className="overview-progress-grid">
                <div className="overview-progress-item">
                  <div className="overview-progress-heading">
                    <span>Average performance</span>
                    <strong>{average}%</strong>
                  </div>

                  <div className="overview-track">
                    <div
                      className="overview-fill average-fill"
                      style={{ width: `${average}%` }}
                    />
                  </div>
                </div>

                <div className="overview-progress-item">
                  <div className="overview-progress-heading">
                    <span>Best performance</span>
                    <strong>{bestScore}%</strong>
                  </div>

                  <div className="overview-track">
                    <div
                      className="overview-fill best-fill"
                      style={{ width: `${bestScore}%` }}
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* Performance Journey */}
            <section className="results-panel performance-journey">
              <div className="performance-header">
                <div>
                  <div className="performance-eyebrow">
                    YOUR GROWTH STORY
                  </div>
                  <h2>Performance Journey</h2>
                  <p>Your score progression across recent attempts.</p>
                </div>

                <div className="personal-best">
                  <span>PERSONAL BEST</span>
                  <strong>{bestScore}%</strong>
                </div>
              </div>

              {recentResults.length === 0 ? (
                <div className="journey-empty">
                  Complete a quiz to begin your performance journey.
                </div>
              ) : (
                <>
                  <div className="performance-chart">
                    {recentResults.map((item, index) => {
                      const score = Math.min(
                        100,
                        Math.max(0, Number(item.percentage || 0))
                      );

                      const isBest = score === highestRecentScore;

                      return (
                        <div
                          className="performance-bar-item"
                          key={item.id || index}
                        >
                          <strong className="performance-score">
                            {score}%
                          </strong>

                          <div
                            className={`performance-bar ${
                              isBest ? "best" : ""
                            }`}
                            style={{
                              height: `${Math.max(score, 3)}%`,
                              animationDelay: `${index * 0.08}s`
                            }}
                          />
                        </div>
                      );
                    })}
                  </div>

                  <div className="performance-labels">
                    {recentResults.map((item, index) => (
                      <div
                        className="performance-label"
                        key={item.id || index}
                      >
                        Attempt {index + 1}
                      </div>
                    ))}
                  </div>

                  <div className="performance-insight">
                    <div className="performance-insight-icon">
                      <TrendingUp size={20} />
                    </div>

                    <div className="performance-insight-content">
                      <strong>
                        {recentResults.length < 2
                          ? "Your journey has started!"
                          : scoreChange > 0
                          ? "You're moving upwards!"
                          : scoreChange < 0
                          ? "Every attempt is a new opportunity!"
                          : "You're maintaining your performance!"}
                      </strong>

                      <span>
                        {recentResults.length < 2
                          ? "Complete another quiz to see your score progression."
                          : `Your latest score is ${Math.abs(
                              scoreChange
                            ).toFixed(1)} percentage points ${
                              scoreChange > 0
                                ? "higher"
                                : scoreChange < 0
                                ? "lower"
                                : "the same"
                            } than your first score in this chart.`}
                      </span>
                    </div>

                    <strong
                      className={`performance-change ${
                        scoreChange > 0
                          ? "change-positive"
                          : scoreChange < 0
                          ? "change-negative"
                          : ""
                      }`}
                    >
                      {recentResults.length < 2
                        ? "—"
                        : `${scoreChange > 0 ? "+" : ""}${scoreChange.toFixed(1)}%`}
                    </strong>
                  </div>
                </>
              )}
            </section>

            {/* Compact Attempt History */}
            <section className="results-panel attempt-history">
              <div className="results-section-heading history-heading">
                <div>
                  <div className="history-eyebrow">
                    <ClipboardCheck size={14} />
                    YOUR ACTIVITY
                  </div>
                  <h2>Attempt History</h2>
                  <p>
                    A quick view of your completed quizzes and scores.
                  </p>
                </div>

                <span className="attempt-count">
                  {results.length} Attempts
                </span>
              </div>

              {results.length > 0 && (
                <div className="results-toolbar">
                  <div className="results-search">
                    <Search size={17} />
                    <input
                      type="text"
                      placeholder="Search quiz by name..."
                      value={search}
                      onChange={e => setSearch(e.target.value)}
                    />
                  </div>
                </div>
              )}

              {results.length === 0 ? (
                <div className="results-empty">
                  <div className="results-empty-icon">
                    <BookOpen size={32} />
                  </div>
                  <h3>No results yet</h3>
                  <p>
                    Your quiz attempts will appear here once you complete
                    your first quiz.
                  </p>
                  <button
                    className="results-primary-button"
                    onClick={() => navigate("/my-quizzes")}
                  >
                    Explore Quizzes
                  </button>
                </div>
              ) : filteredResults.length === 0 ? (
                <div className="results-empty-search">
                  No quizzes found matching "{search}".
                </div>
              ) : (
                <div className="attempt-list">
                  {[...filteredResults]
                    .sort(
                      (a, b) =>
                        new Date(b.submitted_at) -
                        new Date(a.submitted_at)
                    )
                    .map((item, index) => {
                      const percentage = Math.min(
                        100,
                        Math.max(0, Number(item.percentage || 0))
                      );

                      const scoreClass = getScoreClass(percentage);

                      return (
                        <div
                          className="attempt-row"
                          key={item.id || index}
                        >
                          <div className="attempt-main">
                            <div className="attempt-quiz-icon">
                              <BookOpen size={19} />
                            </div>

                            <div className="attempt-quiz-info">
                              <strong>
                                {item.quiz_title || "Untitled Quiz"}
                              </strong>
                              <span>
                                Attempt #{filteredResults.length - index}
                              </span>
                            </div>
                          </div>

                          <div className="attempt-score">
                            <strong>
                              {item.score} / {item.total_marks}
                            </strong>
                            <span>Score</span>
                          </div>

                          <div className="attempt-progress">
                            <div className="attempt-progress-heading">
                              <strong className={scoreClass}>
                                {percentage.toFixed(1)}%
                              </strong>
                              <span>Performance</span>
                            </div>

                            <div className="attempt-progress-track">
                              <div
                                className={`attempt-progress-fill ${scoreClass}`}
                                style={{ width: `${percentage}%` }}
                              />
                            </div>
                          </div>

                          <span className={`attempt-status ${scoreClass}`}>
                            <CheckCircle2 size={13} />
                            {getScoreLabel(percentage)}
                          </span>

                          <div className="attempt-date">
                            <CalendarDays size={14} />
                            {formatDate(item.submitted_at)}
                          </div>
                        </div>
                      );
                    })}
                </div>
              )}
            </section>

            {/* Bottom message */}
            {results.length > 0 && (
              <div className="results-bottom-message">
                <div className="results-bottom-icon">
                  <Trophy size={22} />
                </div>

                <div className="results-bottom-text">
                  <strong>Keep moving forward!</strong>
                  <p>
                    Consistent practice is the key to better results.
                    Challenge yourself with another quiz.
                  </p>
                </div>

                <button
                  className="results-take-quiz-button"
                  onClick={() => navigate("/my-quizzes")}
                >
                  Take a Quiz
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, description, color }) {
  return (
    <div className="results-stat-card">
      <div className={`results-stat-icon ${color}`}>
        {icon}
      </div>
      <p>{label}</p>
      <h2>{value}</h2>
      <span>{description}</span>
    </div>
  );
}
