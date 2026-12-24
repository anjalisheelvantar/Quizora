
import { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  Clock3,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Trophy,
  AlertCircle,
  LoaderCircle,
  BookOpen,
  XCircle,
  RotateCcw,
  Home,
  Target,
  CircleHelp,
} from "lucide-react";

const API_URL = "http://localhost:5000/api";

function Quiz() {
 const { id } = useParams();
const navigate = useNavigate();

const [searchParams] = useSearchParams();
const challengeId = searchParams.get("challengeId");

const currentUser = JSON.parse(
  localStorage.getItem("quizoraUser") || "{}"
);
const currentUserId = Number(currentUser.id);

  const [quiz, setQuiz] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [current, setCurrent] = useState(0);
  const [time, setTime] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [finished, setFinished] = useState(false);
  const [result, setResult] = useState(null);
  const [showReview, setShowReview] = useState(false);
  const [reviewIndex, setReviewIndex] = useState(0);

  const token = localStorage.getItem("quizoraToken");

  useEffect(() => {
    const loadQuiz = async () => {
      if (!token) {
        navigate("/");
        return;
      }

      try {
        setLoading(true);

        const response = await fetch(
          `${API_URL}/student/quizzes/${id}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load quiz.");
        }

        if (!data.questions || data.questions.length === 0) {
          throw new Error("This quiz has no questions yet.");
        }

        setQuiz(data.quiz);
        setQuestions(data.questions);

        const duration = Number(data.quiz.duration_minutes) || 1;
        setTime(duration * 60);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    loadQuiz();
  }, [id, navigate, token]);

  // TIMER
  useEffect(() => {
    if (loading || finished || submitting || time <= 0) return;

    const timer = setTimeout(() => {
      setTime((previous) => previous - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [time, loading, finished, submitting]);

  // AUTOMATIC SUBMISSION
  useEffect(() => {
    if (
      !loading &&
      time === 0 &&
      questions.length > 0 &&
      !finished &&
      !submitting
    ) {
      submitQuiz();
    }
  }, [time, loading, questions.length, finished, submitting]);

  const formatTime = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const remaining = seconds % 60;

    return `${String(minutes).padStart(2, "0")}:${String(
      remaining
    ).padStart(2, "0")}`;
  };

  const selectAnswer = (questionId, optionKey) => {
    setAnswers((previous) => ({
      ...previous,
      [questionId]: optionKey,
    }));
  };

  // SUBMIT QUIZ
  const submitQuiz = async () => {
    if (submitting || finished) return;

    setSubmitting(true);
    setError("");

    try {
      const response = await fetch(
        `${API_URL}/student/quizzes/${id}/submit`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
  answers,
  ...(challengeId ? { challengeId: Number(challengeId) } : {}),
}),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Submission failed.");
      }

setResult({
  ...data.result,
  challengeResult:
    data.challengeResult || data.result?.challengeResult || null,
});

setSubmitting(false);
setFinished(true);
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div style={styles.center}>
        <LoaderCircle size={34} />
        <p>Loading your quiz...</p>
      </div>
    );
  }

  if (error && !finished && !questions.length) {
    return (
      <div style={styles.center}>
        <AlertCircle size={35} color="#dc2626" />
        <h2>Unable to open quiz</h2>
        <p>{error}</p>
        <button
          style={styles.primaryButton}
          onClick={() => navigate("/student")}
        >
          Back to Dashboard
        </button>
      </div>
    );
  }

  if (submitting) {
    return (
      <div style={styles.center}>
        <LoaderCircle size={36} />
        <h2>Submitting your answers...</h2>
        <p>Please wait while we calculate your score.</p>
      </div>
    );
  }

  // FINAL RESULT SCREEN
  if (finished && result) {
    const review = result.review || [];

    const percentage = Number(result.percentage) || 0;

    const performance =
      percentage >= 90
        ? "Outstanding Performance!"
        : percentage >= 75
        ? "Excellent Work!"
        : percentage >= 50
        ? "Good Effort!"
        : "Keep Practicing!";

    if (showReview && review.length > 0) {
      const question = review[reviewIndex];

      const selectedOption = question.options.find(
        (option) => option.key === question.selectedAnswer
      );

      const correctOption = question.options.find(
        (option) => option.key === question.correctAnswer
      );

      return (
        <div style={styles.page}>
          <div style={styles.reviewContainer}>
            <div style={styles.reviewHeader}>
              <button
                style={styles.backButton}
                onClick={() => setShowReview(false)}
              >
                <ChevronLeft size={19} />
                Back to Result
              </button>

              <div style={styles.brand}>
                <BookOpen size={21} />
                QUIZORA
              </div>

              <h1>Smart Answer Review</h1>
              <p>Understand your performance question by question.</p>
            </div>

            <div style={styles.reviewProgress}>
              <span>
                Question {reviewIndex + 1} of {review.length}
              </span>

              <span>
                {question.earnedMarks} / {question.marks} marks
              </span>
            </div>

            <div style={styles.progressTrack}>
              <div
                style={{
                  ...styles.progressFill,
                  width: `${((reviewIndex + 1) / review.length) * 100}%`,
                }}
              />
            </div>

            <div style={styles.reviewCard}>
              <div style={styles.questionTop}>
                <span>QUESTION {reviewIndex + 1}</span>
                <span>{question.marks} Marks</span>
              </div>

              <h2>{question.question}</h2>

              <div style={styles.options}>
                {question.options.map((option) => {
                  const isCorrect =
                    option.key === question.correctAnswer;

                  const isSelected =
                    option.key === question.selectedAnswer;

                  let optionStyle = styles.option;
                  let letterStyle = styles.optionLetter;

                  if (isCorrect) {
                    optionStyle = {
                      ...styles.option,
                      ...styles.correctOption,
                    };
                    letterStyle = {
                      ...styles.optionLetter,
                      ...styles.correctLetter,
                    };
                  } else if (isSelected && !question.isCorrect) {
                    optionStyle = {
                      ...styles.option,
                      ...styles.wrongOption,
                    };
                    letterStyle = {
                      ...styles.optionLetter,
                      ...styles.wrongLetter,
                    };
                  }

                  return (
                    <div key={option.key} style={optionStyle}>
                      <span style={letterStyle}>
                        {option.key}
                      </span>

                      <span style={{ flex: 1 }}>
                        {option.text}
                      </span>

                      {isCorrect && (
                        <CheckCircle2 color="#16834b" size={20} />
                      )}

                      {isSelected && !question.isCorrect && (
                        <XCircle color="#dc2626" size={20} />
                      )}
                    </div>
                  );
                })}
              </div>

              <div
                style={
                  question.isCorrect
                    ? styles.correctFeedback
                    : styles.wrongFeedback
                }
              >
                {question.isCorrect ? (
                  <CheckCircle2 size={21} />
                ) : (
                  <AlertCircle size={21} />
                )}

                <div>
                  <strong>
                    {question.isCorrect
                      ? "Correct Answer!"
                      : question.isAnswered
                      ? "Incorrect Answer"
                      : "Not Attempted"}
                  </strong>

                  <p>
                    {question.isCorrect
                      ? "Great job! You selected the correct option."
                      : question.isAnswered
                      ? `Your answer: ${
                          selectedOption
                            ? `${selectedOption.key}. ${selectedOption.text}`
                            : question.selectedAnswer
                        }`
                      : "You did not select an answer for this question."}
                  </p>

                  {!question.isCorrect && (
                    <p>
                      Correct answer:{" "}
                      {correctOption
                        ? `${correctOption.key}. ${correctOption.text}`
                        : question.correctAnswer}
                    </p>
                  )}

                  <p>
                    Marks earned: {question.earnedMarks} /{" "}
                    {question.marks}
                  </p>
                </div>
              </div>
            </div>

            <div style={styles.reviewNavigation}>
              <button
                style={styles.secondaryButton}
                disabled={reviewIndex === 0}
                onClick={() =>
                  setReviewIndex((previous) => previous - 1)
                }
              >
                <ChevronLeft size={18} />
                Previous
              </button>

              {reviewIndex < review.length - 1 ? (
                <button
                  style={styles.primaryButton}
                  onClick={() =>
                    setReviewIndex((previous) => previous + 1)
                  }
                >
                  Next Question
                  <ChevronRight size={18} />
                </button>
              ) : (
                <button
                  style={styles.primaryButton}
                  onClick={() => setShowReview(false)}
                >
                  Finish Review
                  <CheckCircle2 size={18} />
                </button>
              )}
            </div>
          </div>
        </div>
      );
    }

    return (
      <div style={styles.page}>
        <div style={styles.resultCard}>
          <div style={styles.trophy}>
            <Trophy size={48} />
          </div>

          <h1>Quiz Completed!</h1>
          <p style={{ color: "#73798b" }}>{quiz?.title}</p>

          <div style={styles.scoreCircle}>
            <strong>{percentage}%</strong>
            <span>Your Score</span>
          </div>

          <h2>
            {result.score} / {result.totalMarks} marks
          </h2>

          <h3 style={{ color: "#5145cd" }}>
            {performance}
          </h3>

          <div style={styles.statsGrid}>
            <div style={styles.statBox}>
              <CheckCircle2 color="#16834b" size={23} />
              <strong>{result.correctCount ?? 0}</strong>
              <span>Correct</span>
            </div>

            <div style={styles.statBox}>
              <XCircle color="#dc2626" size={23} />
              <strong>{result.incorrectCount ?? 0}</strong>
              <span>Incorrect</span>
            </div>

            <div style={styles.statBox}>
              <CircleHelp color="#d18a00" size={23} />
              <strong>{result.unansweredCount ?? 0}</strong>
              <span>Skipped</span>
            </div>
          </div>

          <p style={styles.successText}>
            <CheckCircle2 size={18} />
            Your result has been saved successfully.
          </p>
{challengeId && result.challengeResult && (
  <div
    style={{
      background: "#f5f2ff",
      padding: "20px",
      borderRadius: "12px",
      marginBottom: "20px",
      textAlign: "center",
    }}
  >
    <h3 style={{ color: "#5145cd", marginTop: 0 }}>
      <Trophy size={20} style={{ verticalAlign: "middle" }} />
      {" "}Challenge Results
    </h3>

    {result.challengeResult.completed ? (
      <>
        <p style={{ color: "#555", fontSize: "14px" }}>
          Your challenge has been completed!
        </p>

        <div style={{ margin: "15px 0" }}>
          <strong>
            Your score: {percentage}%
          </strong>
        </div>

        <div style={{ fontWeight: "bold", color: "#5145cd" }}>
          {result.challengeResult.isTie
            ? "It's a tie! Both students performed equally."
            : Number(result.challengeResult.winnerId) === currentUserId
            ? "Congratulations! You won the challenge! 🏆"
            : "Your friend won this challenge. Better luck next time!"}
        </div>

        <p style={{ fontSize: "12px", color: "#777" }}>
          Challenger: {result.challengeResult.challengerPercentage}%
          {" | "}
          Opponent: {result.challengeResult.challengedPercentage}%
        </p>
      </>
    ) : (
      <p style={{ color: "#777", fontSize: "13px" }}>
        Your attempt is saved! Waiting for your friend to complete
        the challenge.
      </p>
    )}
  </div>
)}
          {review.length > 0 && (
            <button
              style={styles.reviewButton}
              onClick={() => {
                setReviewIndex(0);
                setShowReview(true);
              }}
            >
              <BookOpen size={19} />
              Review My Answers
              <ChevronRight size={18} />
            </button>
          )}

          <button
            style={styles.primaryButton}
            onClick={() => navigate("/student")}
          >
            <Home size={18} />
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const question = questions[current];
  const answeredCount = Object.keys(answers).length;

  return (
    <div style={styles.page}>
      <div style={styles.quizContainer}>
        <header style={styles.header}>
          <div>
            <div style={styles.brand}>
              <BookOpen size={21} />
              QUIZORA
            </div>

            <h2>{quiz?.title}</h2>

            <p>
              Question {current + 1} of {questions.length}
            </p>
          </div>

          <div style={styles.timer}>
            <Clock3 size={19} />
            {formatTime(time)}
          </div>
        </header>

        <div style={styles.progressTrack}>
          <div
            style={{
              ...styles.progressFill,
              width: `${((current + 1) / questions.length) * 100}%`,
            }}
          />
        </div>

        <div style={styles.questionCard}>
          <div style={styles.questionTop}>
            <span>QUESTION {current + 1}</span>
            <span>
              {question.marks}{" "}
              {question.marks === 1 ? "Mark" : "Marks"}
            </span>
          </div>

          <h2>{question.question}</h2>

          <div style={styles.options}>
            {question.options.map((option) => {
              const isSelected =
                answers[question.id] === option.key;

              return (
                <button
                  key={option.key}
                  onClick={() =>
                    selectAnswer(question.id, option.key)
                  }
                  style={{
                    ...styles.option,
                    ...(isSelected ? styles.selectedOption : {}),
                  }}
                >
                  <span
                    style={{
                      ...styles.optionLetter,
                      ...(isSelected
                        ? styles.selectedLetter
                        : {}),
                    }}
                  >
                    {option.key}
                  </span>

                  <span style={{ flex: 1 }}>
                    {option.text}
                  </span>

                  {isSelected && (
                    <CheckCircle2 size={19} />
                  )}
                </button>
              );
            })}
          </div>

          <div style={styles.navigation}>
            <button
              style={styles.secondaryButton}
              disabled={current === 0}
              onClick={() =>
                setCurrent((previous) => previous - 1)
              }
            >
              <ChevronLeft size={18} />
              Previous
            </button>

            {current < questions.length - 1 ? (
              <button
                style={styles.primaryButton}
                onClick={() =>
                  setCurrent((previous) => previous + 1)
                }
              >
                Next
                <ChevronRight size={18} />
              </button>
            ) : (
              <button
                style={styles.primaryButton}
                onClick={submitQuiz}
              >
                Submit Quiz
              </button>
            )}
          </div>
        </div>

        <div style={styles.footer}>
          <span>
            {answeredCount} of {questions.length} answered
          </span>

          <button
            onClick={submitQuiz}
            style={styles.finishButton}
          >
            Finish Quiz
          </button>
        </div>

        {error && (
          <p style={{ color: "#dc2626", textAlign: "center" }}>
            {error}
          </p>
        )}
      </div>
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    background: "#f4f6fb",
    padding: "35px 16px",
    fontFamily: "Arial, sans-serif",
  },

  center: {
    minHeight: "100vh",
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    alignItems: "center",
    gap: "12px",
    padding: "20px",
    textAlign: "center",
  },

  quizContainer: {
    maxWidth: "850px",
    margin: "auto",
  },

  reviewContainer: {
    maxWidth: "850px",
    margin: "auto",
  },

  reviewHeader: {
    textAlign: "center",
    marginBottom: "30px",
  },

  backButton: {
    display: "flex",
    alignItems: "center",
    gap: "5px",
    border: "none",
    background: "transparent",
    color: "#5145cd",
    cursor: "pointer",
    fontWeight: "bold",
    marginBottom: "25px",
  },

  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "15px",
    marginBottom: "25px",
  },

  brand: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "8px",
    color: "#5145cd",
    fontWeight: "bold",
    marginBottom: "12px",
  },

  timer: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    background: "#fff",
    color: "#dc2626",
    padding: "12px 18px",
    borderRadius: "10px",
    fontWeight: "bold",
  },

  progressTrack: {
    height: "7px",
    background: "#e2e5ef",
    borderRadius: "20px",
    overflow: "hidden",
    marginBottom: "22px",
  },

  progressFill: {
    height: "100%",
    background: "#6256d9",
    transition: "width 0.3s",
  },

  questionCard: {
    background: "#fff",
    padding: "35px",
    borderRadius: "16px",
    boxShadow: "0 8px 30px rgba(30,40,80,0.06)",
  },

  reviewCard: {
    background: "#fff",
    padding: "35px",
    borderRadius: "16px",
    boxShadow: "0 8px 30px rgba(30,40,80,0.06)",
  },

  questionTop: {
    display: "flex",
    justifyContent: "space-between",
    color: "#6256d9",
    fontSize: "13px",
    fontWeight: "bold",
    marginBottom: "25px",
  },

  options: {
    display: "grid",
    gap: "13px",
    marginTop: "30px",
  },

  option: {
    display: "flex",
    alignItems: "center",
    gap: "14px",
    width: "100%",
    padding: "16px",
    background: "#fff",
    border: "1px solid #e2e5ef",
    borderRadius: "10px",
    textAlign: "left",
    fontSize: "15px",
  },

  selectedOption: {
    border: "2px solid #6256d9",
    background: "#f5f3ff",
    color: "#5145cd",
    cursor: "pointer",
  },

  optionLetter: {
    width: "30px",
    height: "30px",
    display: "grid",
    placeItems: "center",
    background: "#f0f1f6",
    borderRadius: "8px",
    fontWeight: "bold",
    flexShrink: 0,
  },

  selectedLetter: {
    background: "#6256d9",
    color: "#fff",
  },

  correctOption: {
    border: "1px solid #86d6a8",
    background: "#effbf3",
    color: "#166534",
  },

  correctLetter: {
    background: "#16834b",
    color: "#fff",
  },

  wrongOption: {
    border: "1px solid #f3a0a0",
    background: "#fff1f1",
    color: "#b42318",
  },

  wrongLetter: {
    background: "#dc2626",
    color: "#fff",
  },

  correctFeedback: {
    display: "flex",
    alignItems: "flex-start",
    gap: "12px",
    padding: "18px",
    marginTop: "25px",
    background: "#effbf3",
    color: "#166534",
    borderRadius: "12px",
    lineHeight: 1.6,
  },

  wrongFeedback: {
    display: "flex",
    alignItems: "flex-start",
    gap: "12px",
    padding: "18px",
    marginTop: "25px",
    background: "#fff1f1",
    color: "#b42318",
    borderRadius: "12px",
    lineHeight: 1.6,
  },

  navigation: {
    display: "flex",
    justifyContent: "space-between",
    marginTop: "35px",
    gap: "12px",
  },

  reviewNavigation: {
    display: "flex",
    justifyContent: "space-between",
    marginTop: "22px",
    gap: "12px",
  },

  primaryButton: {
    display: "inline-flex",
    justifyContent: "center",
    alignItems: "center",
    gap: "8px",
    padding: "12px 22px",
    background: "#5145cd",
    color: "#fff",
    border: "none",
    borderRadius: "9px",
    cursor: "pointer",
    fontWeight: "bold",
  },

  secondaryButton: {
    display: "inline-flex",
    alignItems: "center",
    gap: "5px",
    padding: "12px 18px",
    background: "#f0f1f6",
    color: "#333",
    border: "none",
    borderRadius: "9px",
    cursor: "pointer",
  },

  footer: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: "20px",
    color: "#777",
    fontSize: "13px",
  },

  finishButton: {
    background: "transparent",
    border: "none",
    color: "#5145cd",
    fontWeight: "bold",
    cursor: "pointer",
  },

  resultCard: {
    maxWidth: "520px",
    margin: "45px auto",
    padding: "40px 25px",
    textAlign: "center",
    background: "#fff",
    borderRadius: "18px",
    boxShadow: "0 8px 30px rgba(30,40,80,0.08)",
  },

  trophy: {
    color: "#e5a400",
    marginBottom: "15px",
  },

  scoreCircle: {
    width: "150px",
    height: "150px",
    border: "8px solid #e5e0ff",
    borderRadius: "50%",
    margin: "25px auto",
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    alignItems: "center",
    color: "#5145cd",
  },

  statsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(3, 1fr)",
    gap: "10px",
    marginTop: "25px",
  },

  statBox: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "7px",
    padding: "15px 5px",
    background: "#f7f7fc",
    borderRadius: "12px",
  },

  successText: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "7px",
    color: "#16834b",
    margin: "25px 0",
  },

  reviewButton: {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    gap: "9px",
    width: "100%",
    padding: "14px",
    background: "#eeeaff",
    color: "#5145cd",
    border: "none",
    borderRadius: "10px",
    cursor: "pointer",
    fontWeight: "bold",
    marginBottom: "12px",
  },
};

export default Quiz;
