
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Swords,
  Search,
  Send,
  Check,
  X,
  Trophy,
  Clock,
  Users,
  LoaderCircle,
  RefreshCw,
  Medal,
  Target,
  Sparkles,
  Crown,
  ChevronRight,
  UserRound,
  Zap,
  ShieldCheck,
} from "lucide-react";
import "./Challenges.css";

const API_URL = "http://localhost:5000/api";

function Challenge() {
  const navigate = useNavigate();
  const token = localStorage.getItem("quizoraToken");

  const [students, setStudents] = useState([]);
  const [quizzes, setQuizzes] = useState([]);
  const [challenges, setChallenges] = useState([]);

  const [search, setSearch] = useState("");
  const [selectedStudent, setSelectedStudent] = useState("");
  const [selectedQuiz, setSelectedQuiz] = useState("");

  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [sending, setSending] = useState(false);
  const [respondingId, setRespondingId] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  let currentUser = {};

  try {
    currentUser = JSON.parse(
      localStorage.getItem("quizoraUser") || "{}"
    );
  } catch {
    currentUser = {};
  }

  async function apiRequest(endpoint, options = {}) {
    const response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        ...options.headers,
      },
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Something went wrong.");
    }

    return data;
  }

  async function loadPage() {
    try {
      setLoading(true);
      setError("");

      const [quizData, challengeData] = await Promise.all([
        apiRequest("/student/quizzes"),
        apiRequest("/student/challenges"),
      ]);

      setQuizzes(quizData.quizzes || []);
      setChallenges(challengeData.challenges || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!token) {
      navigate("/");
      return;
    }

    loadPage();
  }, []);

  async function searchStudents(value) {
    setSearch(value);
    setSelectedStudent("");

    if (value.trim().length < 2) {
      setStudents([]);
      return;
    }

    try {
      setSearching(true);
      setError("");

      const data = await apiRequest(
        `/student/challenges/students?search=${encodeURIComponent(value)}`
      );

      setStudents(data.students || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setSearching(false);
    }
  }

  async function sendChallenge() {
    if (!selectedStudent || !selectedQuiz) {
      setError("Please select a student and a quiz.");
      return;
    }

    try {
      setSending(true);
      setError("");
      setMessage("");

      const data = await apiRequest("/student/challenges", {
        method: "POST",
        body: JSON.stringify({
          challenged_id: Number(selectedStudent),
          quiz_id: Number(selectedQuiz),
        }),
      });

      setMessage(data.message || "Challenge sent successfully!");
      setSearch("");
      setStudents([]);
      setSelectedStudent("");
      setSelectedQuiz("");

      await loadPage();
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  async function respondToChallenge(id, status) {
    try {
      setRespondingId(id);
      setError("");
      setMessage("");

      const data = await apiRequest(
        `/student/challenges/${id}/respond`,
        {
          method: "PATCH",
          body: JSON.stringify({ status }),
        }
      );

      setMessage(data.message);
      await loadPage();
    } catch (err) {
      setError(err.message);
    } finally {
      setRespondingId(null);
    }
  }

  function startChallenge(challenge) {
    navigate(
      `/quiz/${challenge.quiz_id}?challengeId=${challenge.id}`
    );
  }

  const selectedStudentData = students.find(
    student => Number(student.id) === Number(selectedStudent)
  );

  const incoming = challenges.filter(
    item => Number(item.challenged_id) === Number(currentUser.id)
  );

  const outgoing = challenges.filter(
    item => Number(item.challenger_id) === Number(currentUser.id)
  );

  const completed = challenges.filter(
    item => item.status === "completed"
  );

  const pending = challenges.filter(
    item => item.status === "pending"
  );

  const accepted = challenges.filter(
    item => item.status === "accepted"
  );

  if (loading) {
    return (
      <div className="challenge-loading">
        <div className="challenge-loading-icon">
          <Swords size={30} />
        </div>
        <LoaderCircle className="challenge-spin" size={28} />
        <h3>Preparing your arena</h3>
        <p>Loading your challenges...</p>
      </div>
    );
  }

  return (
    <div className="challenge-page">

      {/* HERO */}

      <section className="challenge-hero">
        <div className="challenge-hero-glow" />

        <div className="challenge-hero-content">
          <div className="challenge-eyebrow">
            <Sparkles size={14} />
            QUIZORA COMPETITION ARENA
          </div>

          <h1>
            Challenge a <span>Friend.</span>
          </h1>

          <p>
            Think you're the smartest? Invite your friends,
            compete in quizzes and prove your knowledge.
          </p>

          <div className="challenge-hero-tags">
            <span><Swords size={14} /> Compete</span>
            <span><Trophy size={14} /> Win</span>
            <span><Zap size={14} /> Improve</span>
          </div>
        </div>

<div className="challenge-hero-art">
  <div className="logo-orbit orbit-one" />
  <div className="logo-orbit orbit-two" />
  <div className="logo-glow" />

  <div className="challenge-art-circle">
    <Swords size={65} strokeWidth={2.5} />
  </div>

  <div className="challenge-art-crown">
    <Crown size={25} />
  </div>

  <div className="logo-floating-label">
    <span className="logo-live-dot" />
    1 VS 1 ARENA
  </div>

  <span className="logo-spark spark-one">✦</span>
  <span className="logo-spark spark-two">✧</span>
</div>
      </section>

      {/* ALERTS */}

      {error && (
        <div className="challenge-alert error">
          <X size={17} />
          <span>{error}</span>
          <button onClick={() => setError("")}>
            <X size={17} />
          </button>
        </div>
      )}

      {message && (
        <div className="challenge-alert success">
          <Check size={17} />
          <span>{message}</span>
          <button onClick={() => setMessage("")}>
            <X size={17} />
          </button>
        </div>
      )}

      {/* STATISTICS */}

      <section className="challenge-stats">
        <div className="challenge-stat">
          <div className="stat-icon purple">
            <Users size={22} />
          </div>
          <div>
            <strong>{challenges.length}</strong>
            <span>Total Challenges</span>
          </div>
          <div className="stat-decoration"><Users size={45} /></div>
        </div>

        <div className="challenge-stat">
          <div className="stat-icon orange">
            <Clock size={22} />
          </div>
          <div>
            <strong>{pending.length}</strong>
            <span>Pending</span>
          </div>
          <div className="stat-decoration"><Clock size={45} /></div>
        </div>

        <div className="challenge-stat">
          <div className="stat-icon blue">
            <Swords size={22} />
          </div>
          <div>
            <strong>{accepted.length}</strong>
            <span>Accepted</span>
          </div>
          <div className="stat-decoration"><Swords size={45} /></div>
        </div>

        <div className="challenge-stat">
          <div className="stat-icon green">
            <Trophy size={22} />
          </div>
          <div>
            <strong>{completed.length}</strong>
            <span>Completed</span>
          </div>
          <div className="stat-decoration"><Trophy size={45} /></div>
        </div>
      </section>

      {/* CREATE CHALLENGE */}

      <section className="challenge-main-grid">

        <div className="challenge-panel create-panel">
          <div className="panel-heading">
            <div className="panel-icon">
              <Swords size={22} />
            </div>

            <div>
              <span className="panel-eyebrow">START COMPETING</span>
              <h2>Create a Challenge</h2>
              <p>Choose a friend and challenge them to a quiz.</p>
            </div>
          </div>

          <div className="challenge-form-group">
            <label>
              <UserRound size={15} />
              Find your opponent
            </label>

            <div className="challenge-search">
              <Search size={18} />

              <input
                value={search}
                onChange={e => searchStudents(e.target.value)}
                placeholder="Search by student name or email..."
              />

              {searching && (
                <LoaderCircle
                  size={18}
                  className="challenge-spin"
                />
              )}
            </div>
          </div>

          {students.length > 0 && (
            <div className="student-search-results">
              {students.map(student => (
                <button
                  type="button"
                  key={student.id}
                  className={
                    Number(selectedStudent) === Number(student.id)
                      ? "student-option selected"
                      : "student-option"
                  }
                  onClick={() =>
                    setSelectedStudent(String(student.id))
                  }
                >
                  <div className="student-avatar">
                    {(student.name || "S").charAt(0).toUpperCase()}
                  </div>

                  <div className="student-option-details">
                    <strong>{student.name}</strong>
                    <span>{student.email}</span>
                  </div>

                  {Number(selectedStudent) === Number(student.id) && (
                    <Check size={19} />
                  )}
                </button>
              ))}
            </div>
          )}

          {search.trim().length >= 2 &&
            !searching &&
            students.length === 0 && (
              <div className="challenge-hint">
                <Users size={17} />
                No students found. Try another name or email.
              </div>
            )}

          {selectedStudentData && (
            <div className="selected-friend-card">
              <div className="student-avatar">
                {(selectedStudentData.name || "S")
                  .charAt(0)
                  .toUpperCase()}
              </div>

              <div>
                <span>YOUR OPPONENT</span>
                <strong>{selectedStudentData.name}</strong>
              </div>

              <Check size={19} />
            </div>
          )}

          <div className="challenge-form-group">
            <label>
              <Target size={15} />
              Choose your quiz
            </label>

            <select
              value={selectedQuiz}
              onChange={e => setSelectedQuiz(e.target.value)}
            >
              <option value="">Select a published quiz</option>

              {quizzes.map(quiz => (
                <option key={quiz.id} value={quiz.id}>
                  {quiz.title}
                </option>
              ))}
            </select>

            {quizzes.length === 0 && (
              <p className="challenge-hint">
                No available quizzes found.
              </p>
            )}
          </div>

          <button
            className="send-challenge-btn"
            onClick={sendChallenge}
            disabled={
              sending ||
              !selectedStudent ||
              !selectedQuiz
            }
          >
            {sending ? (
              <LoaderCircle
                className="challenge-spin"
                size={18}
              />
            ) : (
              <Send size={18} />
            )}

            {sending ? "Sending Challenge..." : "Send Challenge"}

            {!sending && <ChevronRight size={18} />}
          </button>

          <p className="challenge-form-note">
            <ShieldCheck size={14} />
            Your friend will receive a challenge invitation.
          </p>
        </div>

        {/* TIPS */}

        <div className="challenge-panel tips-panel">
          <div className="tips-top">
            <div className="tips-icon">
              <Target size={28} />
            </div>
            <span>HOW IT WORKS</span>
          </div>

          <h2>Ready to prove your skills?</h2>

          <p>
            A little competition makes learning more exciting.
            Challenge your classmates and improve together.
          </p>

          <div className="challenge-steps">
            <div className="challenge-step">
              <div className="step-number">01</div>
              <div>
                <strong>Find a friend</strong>
                <span>Search for another QUIZORA student.</span>
              </div>
            </div>

            <div className="challenge-step">
              <div className="step-number">02</div>
              <div>
                <strong>Choose a quiz</strong>
                <span>Select a quiz for both players.</span>
              </div>
            </div>

            <div className="challenge-step">
              <div className="step-number">03</div>
              <div>
                <strong>Compete and win</strong>
                <span>Complete your attempt and compare results.</span>
              </div>
            </div>
          </div>

          <div className="challenge-motivation">
            <Trophy size={22} />
            <div>
              <strong>Every challenge makes you better!</strong>
              <span>Learn more. Compete more. Grow more.</span>
            </div>
          </div>
        </div>
      </section>

      {/* INCOMING */}

      <section className="challenge-panel challenge-list-panel">
        <div className="challenge-section-heading">
          <div className="section-heading-left">
            <div className="list-heading-icon purple">
              <Users size={20} />
            </div>

            <div>
              <h2>Incoming Challenges</h2>
              <p>Invitations waiting for your response.</p>
            </div>
          </div>

          <span className="section-count">
            {incoming.filter(c => c.status === "pending").length} pending
          </span>
        </div>

        {incoming.length === 0 ? (
          <div className="challenge-empty">
            <div className="empty-icon">
              <Users size={27} />
            </div>
            <h3>No incoming challenges</h3>
            <p>When someone challenges you, their invitation will appear here.</p>
          </div>
        ) : (
          <div className="challenge-rows">
            {incoming.map(challenge => (
              <div className="challenge-row" key={challenge.id}>
                <div className="challenge-row-icon">
                  <Swords size={21} />
                </div>

                <div className="challenge-row-info">
                  <strong>{challenge.challenger_name}</strong>
                  <span>{challenge.quiz_title}</span>
                </div>

                {challenge.status === "pending" ? (
                  <div className="challenge-actions">
                    <button
                      className="accept-btn"
                      disabled={respondingId === challenge.id}
                      onClick={() =>
                        respondToChallenge(challenge.id, "accepted")
                      }
                    >
                      {respondingId === challenge.id ? (
                        <LoaderCircle size={15} className="challenge-spin" />
                      ) : (
                        <Check size={16} />
                      )}
                      Accept
                    </button>

                    <button
                      className="reject-btn"
                      disabled={respondingId === challenge.id}
                      onClick={() =>
                        respondToChallenge(challenge.id, "rejected")
                      }
                    >
                      <X size={16} />
                      Reject
                    </button>
                  </div>
                ) : challenge.status === "accepted" ? (
                  <button
                    className="attempt-btn"
                    onClick={() => startChallenge(challenge)}
                  >
                    Start Quiz <ChevronRight size={15} />
                  </button>
                ) : (
                  <span className={`challenge-status ${challenge.status}`}>
                    {challenge.status}
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* OUTGOING */}

      <section className="challenge-panel challenge-list-panel">
        <div className="challenge-section-heading">
          <div className="section-heading-left">
            <div className="list-heading-icon blue">
              <Send size={19} />
            </div>

            <div>
              <h2>Sent Challenges</h2>
              <p>Track the invitations you have sent.</p>
            </div>
          </div>

          <button
            className="refresh-btn"
            onClick={loadPage}
          >
            <RefreshCw size={15} />
            Refresh
          </button>
        </div>

        {outgoing.length === 0 ? (
          <div className="challenge-empty">
            <div className="empty-icon">
              <Send size={27} />
            </div>
            <h3>No sent challenges</h3>
            <p>Choose a friend above to send your first challenge.</p>
          </div>
        ) : (
          <div className="challenge-rows">
            {outgoing.map(challenge => (
              <div className="challenge-row" key={challenge.id}>
                <div className="challenge-row-icon">
                  <Send size={20} />
                </div>

                <div className="challenge-row-info">
                  <strong>{challenge.challenged_name}</strong>
                  <span>{challenge.quiz_title}</span>
                </div>

                {challenge.status === "accepted" &&
                !challenge.challenger_attempt_id ? (
                  <button
                    className="attempt-btn"
                    onClick={() => startChallenge(challenge)}
                  >
                    Start Quiz <ChevronRight size={15} />
                  </button>
                ) : (
                  <span className={`challenge-status ${challenge.status}`}>
                    {challenge.status}
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* RESULTS */}

      <section className="challenge-panel challenge-list-panel">
        <div className="challenge-section-heading">
          <div className="section-heading-left">
            <div className="list-heading-icon orange">
              <Trophy size={20} />
            </div>

            <div>
              <h2>Challenge Results</h2>
              <p>Your completed competitions and winners.</p>
            </div>
          </div>

          <Medal size={25} className="results-medal" />
        </div>

        {completed.length === 0 ? (
          <div className="challenge-empty">
            <div className="empty-icon">
              <Trophy size={27} />
            </div>
            <h3>No results yet</h3>
            <p>Complete a challenge to see your competition results here.</p>
          </div>
        ) : (
          <div className="challenge-results-grid">
            {completed.map(challenge => {
              const tie = !challenge.winner_id;

              const winnerName = tie
                ? "It's a tie!"
                : Number(challenge.winner_id) ===
                  Number(challenge.challenger_id)
                  ? challenge.challenger_name
                  : challenge.challenged_name;

              return (
                <div
                  className="challenge-result-card"
                  key={challenge.id}
                >
                  <div className="result-card-top">
                    <div className="result-card-icon">
                      <Swords size={18} />
                    </div>

                    <div>
                      <strong>{challenge.quiz_title}</strong>
                      <span>Completed challenge</span>
                    </div>

                    <Check size={18} className="result-completed-icon" />
                  </div>

                  <div className="result-players">
                    <div>
                      <span>{challenge.challenger_name}</span>
                      <strong>
                        {challenge.challenger_percentage ?? "—"}
                        {challenge.challenger_percentage != null ? "%" : ""}
                      </strong>
                    </div>

                    <b>VS</b>

                    <div>
                      <span>{challenge.challenged_name}</span>
                      <strong>
                        {challenge.challenged_percentage ?? "—"}
                        {challenge.challenged_percentage != null ? "%" : ""}
                      </strong>
                    </div>
                  </div>

                  <div className="winner-line">
                    <Crown size={17} />
                    {tie ? winnerName : `Winner: ${winnerName}`}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <footer className="challenge-footer">
        <div className="challenge-footer-logo">
          QUIZ<span>ORA</span>
        </div>
        <p>Learn. Compete. Conquer.</p>
      </footer>
    </div>
  );
}

export default Challenge;
