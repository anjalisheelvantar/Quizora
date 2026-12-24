
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  BookOpen, ArrowLeft, Search, Play, Clock3,
  CircleCheck, Filter, RefreshCw
} from "lucide-react";
import "./MyQuizzes.css";

const API_URL = "http://localhost:5000/api";

function MyQuizzes() {
  const navigate = useNavigate();

  const [quizzes, setQuizzes] = useState([]);
  const [results, setResults] = useState([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All");
  const [difficulty, setDifficulty] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("quizoraToken");
    const storedUser = localStorage.getItem("quizoraUser");

    if (!token || !storedUser) {
      navigate("/");
      return;
    }

    try {
      if (JSON.parse(storedUser).role !== "student") {
        navigate("/");
        return;
      }
    } catch {
      navigate("/");
      return;
    }

    loadData(token);
  }, [navigate]);

  const loadData = async (token) => {
    try {
      setLoading(true);
      setError("");

      const headers = {
        Authorization: `Bearer ${token}`
      };

      const [quizResponse, resultResponse] = await Promise.all([
        fetch(`${API_URL}/student/quizzes`, { headers }),
        fetch(`${API_URL}/student/results`, { headers })
      ]);

      const quizData = await quizResponse.json();
      const resultData = await resultResponse.json();

      if (!quizResponse.ok) {
        throw new Error(quizData.message || "Unable to load quizzes.");
      }

      if (!resultResponse.ok) {
        throw new Error(resultData.message || "Unable to load results.");
      }

      setQuizzes(quizData.quizzes || []);
      setResults(resultData.results || []);
    } catch (err) {
      setError(err.message || "Unable to connect to the server.");
    } finally {
      setLoading(false);
    }
  };

  const completedIds = useMemo(
    () =>
      new Set(
        results
          .filter((item) => item.status === "completed")
          .map((item) => Number(item.quiz_id))
      ),
    [results]
  );

  const filteredQuizzes = useMemo(() => {
    return quizzes
      .filter((quiz) => {
        const completed = completedIds.has(Number(quiz.id));

        const searchMatch =
          `${quiz.title || ""} ${quiz.category || ""}`
            .toLowerCase()
            .includes(search.toLowerCase());

        const statusMatch =
          status === "All" ||
          (status === "Completed" && completed) ||
          (status === "Pending" && !completed);

        const level = String(
          quiz.difficulty || quiz.level || ""
        ).toLowerCase();

        const difficultyMatch =
          difficulty === "All" ||
          level === difficulty.toLowerCase();

        return searchMatch && statusMatch && difficultyMatch;
      })
      .sort(
        (a, b) =>
          new Date(b.created_at || 0) -
          new Date(a.created_at || 0)
      );
  }, [quizzes, completedIds, search, status, difficulty]);

  const completedCount = quizzes.filter((quiz) =>
    completedIds.has(Number(quiz.id))
  ).length;

  const pendingCount = quizzes.length - completedCount;

  return (
    <div className="my-quizzes-page">
      <header className="my-quizzes-header">
        <button
          className="my-quizzes-back"
          onClick={() => navigate("/student")}
        >
          <ArrowLeft size={18} /> Dashboard
        </button>

        <div className="my-quizzes-heading">
          <div className="my-quizzes-heading-icon">
            <BookOpen size={25} />
          </div>
          <div>
            <span>YOUR LEARNING COLLECTION</span>
            <h1>My Quizzes</h1>
            <p>Explore, practise and track your quiz progress.</p>
          </div>
        </div>
      </header>

      <section className="my-quizzes-stats">
        <div>
          <BookOpen size={22} />
          <span>Total quizzes</span>
          <strong>{quizzes.length}</strong>
        </div>

        <div>
          <CircleCheck size={22} />
          <span>Completed</span>
          <strong>{completedCount}</strong>
        </div>

        <div>
          <Clock3 size={22} />
          <span>Not completed</span>
          <strong>{pendingCount}</strong>
        </div>
      </section>

      <section className="my-quizzes-content">
        <div className="my-quizzes-toolbar">
          <div className="my-quizzes-search">
            <Search size={18} />
            <input
              placeholder="Search quizzes or categories..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="my-quizzes-filters">
            <Filter size={17} />

            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="All">All quizzes</option>
              <option value="Pending">Not completed</option>
              <option value="Completed">Completed</option>
            </select>

            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
            >
              <option value="All">All difficulties</option>
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="my-quizzes-message">
            Loading your quizzes...
          </div>
        ) : error ? (
          <div className="my-quizzes-message">
            <p>{error}</p>
            <button
              onClick={() =>
                loadData(localStorage.getItem("quizoraToken"))
              }
            >
              <RefreshCw size={16} /> Try again
            </button>
          </div>
        ) : filteredQuizzes.length === 0 ? (
          <div className="my-quizzes-message">
            <BookOpen size={32} />
            <h3>No quizzes found</h3>
            <p>Try changing your search or filters.</p>
          </div>
        ) : (
          <div className="my-quizzes-grid">
            {filteredQuizzes.map((quiz) => {
              const completed = completedIds.has(Number(quiz.id));
              const level = quiz.difficulty || quiz.level || "Beginner";

              return (
                <article className="my-quiz-card" key={quiz.id}>
                  <div className="my-quiz-card-top">
                    <div className="my-quiz-icon">
                      <BookOpen size={22} />
                    </div>

                    <span className={`my-quiz-level ${String(level).toLowerCase()}`}>
                      {level}
                    </span>
                  </div>

                  <span className="my-quiz-category">
                    {quiz.category || "General"}
                  </span>

                  <h3>{quiz.title}</h3>

                  <p className="my-quiz-description">
                    {quiz.description || "Test your knowledge and improve your skills."}
                  </p>

                  <div className="my-quiz-meta">
                    <span>
                      <BookOpen size={15} />
                      {quiz.questions ?? quiz.question_count ?? 0} questions
                    </span>

                    <span>
                      <Clock3 size={15} />
                      {quiz.duration || quiz.duration_minutes || 0} min
                    </span>
                  </div>

                  <div className={`my-quiz-status ${completed ? "completed" : "pending"}`}>
                    {completed ? (
                      <><CircleCheck size={15} /> Completed</>
                    ) : (
                      <><Clock3 size={15} /> Not completed</>
                    )}
                  </div>

                  <button
                    className="my-quiz-start"
                    onClick={() => navigate(`/quiz/${quiz.id}`)}
                  >
                    <Play size={15} fill="currentColor" />
                    {completed ? "Retake quiz" : "Start quiz"}
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

export default MyQuizzes;
