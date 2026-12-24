
import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Trophy,
  Medal,
  Award,
  ArrowLeft,
  Crown,
  RefreshCw,
  Users,
  Target,
  TrendingUp,
  Sparkles,
  Star,
  Zap,
  ChartNoAxesColumnIncreasing
} from "lucide-react";
import "./Leaderboard.css";

const API_URL = "http://localhost:5000/api";

function Leaderboard() {
  const navigate = useNavigate();

  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const token = localStorage.getItem("quizoraToken");

  let user = {};
  try {
    user = JSON.parse(localStorage.getItem("quizoraUser") || "{}");
  } catch {
    user = {};
  }

  const fetchLeaderboard = useCallback(async (isRefresh = false) => {
    try {
      if (!token) {
        navigate("/");
        return;
      }

      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const response = await fetch(`${API_URL}/student/leaderboard`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load leaderboard.");
      }

      setStudents(data.leaderboard || []);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token, navigate]);

  useEffect(() => {
    fetchLeaderboard();
  }, [fetchLeaderboard]);

  const getMedal = (rank) => {
    if (Number(rank) === 1) {
      return <Crown size={21} />;
    }

    if (Number(rank) === 2) {
      return <Medal size={21} />;
    }

    if (Number(rank) === 3) {
      return <Medal size={21} />;
    }

    return <span className="lb-rank-number">{rank}</span>;
  };

  const getRankClass = (rank) => {
    if (Number(rank) === 1) return "gold";
    if (Number(rank) === 2) return "silver";
    if (Number(rank) === 3) return "bronze";
    return "normal";
  };

  const isCurrentUser = (student) => {
    return (
      (student.id && user.id && String(student.id) === String(user.id)) ||
      (student.name && user.name &&
        student.name.toLowerCase() === user.name.toLowerCase())
    );
  };

  const sortedStudents = [...students].sort(
    (a, b) => Number(a.rank) - Number(b.rank)
  );

  const topThree = sortedStudents.slice(0, 3);

  // Display second, first, third for a podium layout.
  const podiumStudents = [
    topThree.find(student => Number(student.rank) === 2),
    topThree.find(student => Number(student.rank) === 1),
    topThree.find(student => Number(student.rank) === 3)
  ].filter(Boolean);

  const averageClassScore = students.length
    ? Math.round(
        students.reduce(
          (sum, student) => sum + Number(student.average_score || 0),
          0
        ) / students.length
      )
    : 0;

  const totalQuizzes = students.reduce(
    (sum, student) => sum + Number(student.quizzes_completed || 0),
    0
  );

  const currentStudent = students.find(isCurrentUser);

  return (
    <div className="leaderboard-page">

      {/* TOP NAVIGATION */}
      <header className="lb-header">
        <button
          className="lb-back-button"
          onClick={() => navigate("/student")}
        >
          <ArrowLeft size={18} />
          <span>Dashboard</span>
        </button>

        

        <button
          className="lb-refresh-button"
          onClick={() => fetchLeaderboard(true)}
          disabled={refreshing}
        >
          <RefreshCw
            size={16}
            className={refreshing ? "lb-spinning" : ""}
          />
          <span>{refreshing ? "Refreshing" : "Refresh"}</span>
        </button>
      </header>

      <main className="lb-container">

        {/* HERO */}
        <section className="lb-hero">
          <div className="lb-hero-content">
            <div className="lb-eyebrow">
              <span className="lb-live-dot" />
              QUIZORA COMPETITION ARENA
            </div>

            <h1>
              Global <span>Leaderboard</span>
            </h1>

            <p>
              Every quiz is an opportunity to rise.
              Challenge yourself, earn your place and celebrate your progress.
            </p>

            <div className="lb-hero-note">
              <Sparkles size={16} />
              Keep learning. Keep climbing.
            </div>
          </div>

          <div className="lb-hero-art">
            <div className="lb-orbit lb-orbit-one" />
            <div className="lb-orbit lb-orbit-two" />

            <div className="lb-trophy-glow">
              <Trophy size={65} strokeWidth={1.5} />
            </div>

            <div className="lb-floating-star star-one">
              <Star size={17} />
            </div>

            <div className="lb-floating-star star-two">
              <Sparkles size={19} />
            </div>

            <div className="lb-floating-label">
              <Crown size={15} />
              TOP PERFORMERS
            </div>
          </div>
        </section>

        {/* ERROR */}
        {error && (
          <div className="lb-error">
            <span>{error}</span>
            <button onClick={() => fetchLeaderboard()}>
              Try again
            </button>
          </div>
        )}

        {/* SUMMARY STATS */}
        <section className="lb-stats">
          <div className="lb-stat-card">
            <div className="lb-stat-icon purple">
              <Users size={21} />
            </div>
            <div>
              <span>Participants</span>
              <strong>{loading ? "—" : students.length}</strong>
              <small>Ranked students</small>
            </div>
          </div>

          <div className="lb-stat-card">
            <div className="lb-stat-icon blue">
              <Target size={21} />
            </div>
            <div>
              <span>Class Average</span>
              <strong>{loading ? "—" : `${averageClassScore}%`}</strong>
              <small>Average performance</small>
            </div>
          </div>

          <div className="lb-stat-card">
            <div className="lb-stat-icon green">
              <ChartNoAxesColumnIncreasing size={21} />
            </div>
            <div>
              <span>Quizzes Completed</span>
              <strong>{loading ? "—" : totalQuizzes}</strong>
              <small>Total attempts completed</small>
            </div>
          </div>

          <div className="lb-stat-card">
            <div className="lb-stat-icon orange">
              <Trophy size={21} />
            </div>
            <div>
              <span>Your Position</span>
              <strong>
                {loading
                  ? "—"
                  : currentStudent
                    ? `#${currentStudent.rank}`
                    : "—"}
              </strong>
              <small>
                {currentStudent ? "Your current rank" : "Complete a quiz to rank"}
              </small>
            </div>
          </div>
        </section>

        {loading ? (
          <div className="lb-loading">
            <div className="lb-loading-icon">
              <Trophy size={34} />
            </div>
            <h3>Preparing the rankings</h3>
            <p>Gathering everyone's quiz achievements...</p>
            <div className="lb-loading-bar">
              <span />
            </div>
          </div>
        ) : !error && students.length === 0 ? (
          <div className="lb-empty">
            <div className="lb-empty-icon">
              <Award size={38} />
            </div>
            <h2>The competition starts here!</h2>
            <p>
              No rankings are available yet. Complete your first quiz
              to make your way onto the leaderboard.
            </p>
            <button onClick={() => navigate("/student")}>
              Explore Quizzes
            </button>
          </div>
        ) : !error ? (
          <>
            {/* PODIUM */}
            <section className="lb-podium-section">
              <div className="lb-section-heading">
                <div>
                  <span className="lb-section-eyebrow">
                    THE BEST OF THE BEST
                  </span>
                  <h2>Top Performers</h2>
                  <p>Celebrating the highest average quiz scores.</p>
                </div>

                <div className="lb-heading-decoration">
                  <Trophy size={23} />
                </div>
              </div>

              <div className={`lb-podium-grid count-${podiumStudents.length}`}>
                {podiumStudents.map((student) => {
                  const rankClass = getRankClass(student.rank);

                  return (
                    <article
                      className={`lb-podium-card ${rankClass}`}
                      key={student.id || student.rank}
                    >
                      <div className="lb-podium-top">
                        <div className="lb-podium-medal">
                          {getMedal(student.rank)}
                        </div>

                        <span className="lb-place-label">
                          {Number(student.rank) === 1
                            ? "CHAMPION"
                            : Number(student.rank) === 2
                              ? "RUNNER UP"
                              : "THIRD PLACE"}
                        </span>
                      </div>

                      <div className="lb-podium-avatar">
                        {(student.name || "S").charAt(0).toUpperCase()}
                      </div>

                      <h3>{student.name || "Student"}</h3>

                      {isCurrentUser(student) && (
                        <span className="lb-you-badge">YOU</span>
                      )}

                      <div className="lb-podium-score">
                        {Number(student.average_score || 0)}%
                      </div>

                      <span className="lb-average-label">
                        Average score
                      </span>

                      <div className="lb-podium-details">
                        <span>
                          <Award size={14} />
                          Best: {Number(student.best_score || 0)}%
                        </span>
                        <span>
                          <Zap size={14} />
                          {student.quizzes_completed || 0} quizzes
                        </span>
                      </div>

                      <div className="lb-podium-base">
                        #{student.rank}
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>

            {/* ALL RANKINGS */}
            <section className="lb-table-section">
              <div className="lb-table-heading">
                <div>
                  <span className="lb-section-eyebrow">
                    THE COMPLETE STANDINGS
                  </span>
                  <h2>All Rankings</h2>
                  <p>See how every student is performing.</p>
                </div>

                <div className="lb-participant-count">
                  <Users size={16} />
                  {students.length} Participants
                </div>
              </div>

              <div className="lb-table-wrapper">
                <table className="lb-table">
                  <thead>
                    <tr>
                      <th>Rank</th>
                      <th>Student</th>
                      <th>Quizzes</th>
                      <th>Average Score</th>
                      <th>Best Score</th>
                    </tr>
                  </thead>

                  <tbody>
                    {sortedStudents.map((student) => {
                      const rankClass = getRankClass(student.rank);
                      const mine = isCurrentUser(student);

                      return (
                        <tr
                          key={student.id || student.rank}
                          className={mine ? "lb-my-row" : ""}
                        >
                          <td>
                            <div className={`lb-table-rank ${rankClass}`}>
                              {getMedal(student.rank)}
                            </div>
                          </td>

                          <td>
                            <div className="lb-table-student">
                              <div className={`lb-table-avatar ${rankClass}`}>
                                {(student.name || "S")
                                  .charAt(0)
                                  .toUpperCase()}
                              </div>

                              <div>
                                <strong>
                                  {student.name || "Student"}
                                </strong>
                                {mine && (
                                  <span className="lb-table-you">YOU</span>
                                )}
                              </div>
                            </div>
                          </td>

                          <td>
                            <span className="lb-quiz-count">
                              {student.quizzes_completed || 0}
                            </span>
                          </td>

                          <td>
                            <div className="lb-score-cell">
                              <strong>
                                {Number(student.average_score || 0)}%
                              </strong>
                              <div className="lb-score-track">
                                <span
                                  style={{
                                    width: `${Math.min(
                                      100,
                                      Math.max(
                                        0,
                                        Number(student.average_score || 0)
                                      )
                                    )}%`
                                  }}
                                />
                              </div>
                            </div>
                          </td>

                          <td>
                            <span className="lb-best-score">
                              {Number(student.best_score || 0)}%
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="lb-table-footer">
                <span>
                  <Sparkles size={14} />
                  Your next achievement is one quiz away.
                </span>
                <button onClick={() => navigate("/student")}>
                  Continue Learning
                </button>
              </div>
            </section>
          </>
        ) : null}

        <footer className="lb-footer">
          <span>QUIZORA · LEARN. COMPETE. ACHIEVE.</span>
          <span>Every learner has a chance to shine.</span>
        </footer>
      </main>
    </div>
  );
}

export default Leaderboard;
