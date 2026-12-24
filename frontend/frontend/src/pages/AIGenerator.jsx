
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Sparkles,
  WandSparkles,
  LoaderCircle,
  Trash2,
  ArrowLeft,
  Save,
  BookOpen,
  BrainCircuit,
  CircleCheck,
  Lightbulb,
  ListChecks,
  Clock3,
  ChevronDown
} from "lucide-react";
import "./AIGenerator.css";

const API_URL = "http://localhost:5000/api";

function AIGenerator() {
  const navigate = useNavigate();

  const [topic, setTopic] = useState("");
  const [difficulty, setDifficulty] = useState("medium");
  const [numberOfQuestions, setNumberOfQuestions] = useState(5);
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const token = localStorage.getItem("quizoraToken");

  const authHeaders = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`
  };

  const generateQuestions = async () => {
    setError("");
    setMessage("");
    setQuestions([]);

    if (!topic.trim()) {
      setError("Please enter a topic before generating questions.");
      return;
    }

    if (!token) {
      setError("Please log in again.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/teacher/ai-generate`, {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify({
          topic: topic.trim(),
          difficulty,
          numberOfQuestions: Number(numberOfQuestions)
        })
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Question generation failed.");
      }

      if (!Array.isArray(data.questions) || data.questions.length === 0) {
        throw new Error("No questions were generated.");
      }

      setQuestions(
        data.questions.map((q) => ({
          ...q,
          options: {
            A: q.options?.A || "",
            B: q.options?.B || "",
            C: q.options?.C || "",
            D: q.options?.D || ""
          }
        }))
      );

      setMessage("Your questions have been generated successfully!");
    } catch (err) {
      setError(err.message || "Unable to generate questions.");
    } finally {
      setLoading(false);
    }
  };

  const updateQuestion = (index, field, value) => {
    setQuestions((previous) =>
      previous.map((q, i) =>
        i === index ? { ...q, [field]: value } : q
      )
    );
  };

  const updateOption = (index, key, value) => {
    setQuestions((previous) =>
      previous.map((q, i) =>
        i === index
          ? {
              ...q,
              options: {
                ...q.options,
                [key]: value
              }
            }
          : q
      )
    );
  };

  const deleteQuestion = (index) => {
    setQuestions((previous) =>
      previous.filter((_, i) => i !== index)
    );
    setMessage("Question removed from your generated quiz.");
  };

  const saveQuestions = async () => {
    setError("");
    setMessage("");

    if (!token) {
      setError("Your login session has expired. Please log in again.");
      return;
    }

    if (questions.length === 0) {
      setError("Generate at least one question before saving.");
      return;
    }

    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];

      if (
        !q.question?.trim() ||
        !q.options?.A?.trim() ||
        !q.options?.B?.trim() ||
        !q.options?.C?.trim() ||
        !q.options?.D?.trim() ||
        !["A", "B", "C", "D"].includes(q.correctAnswer)
      ) {
        setError(`Please complete Question ${i + 1} and all its options.`);
        return;
      }
    }

    setSaving(true);

    let savedCount = 0;
    let quizId = null;

    try {
      const quizResponse = await fetch(`${API_URL}/teacher/quizzes`, {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify({
          title: topic.trim(),
          description: `AI-generated ${difficulty} difficulty quiz on ${topic.trim()}.`,
          duration_minutes: 30,
          difficulty
        })
      });

      const quizData = await quizResponse.json();

      if (!quizResponse.ok || quizData.success === false) {
        throw new Error(quizData.message || "Could not create the quiz.");
      }

      quizId =
        quizData.quiz?.id ??
        quizData.quizId ??
        quizData.id ??
        quizData.insertId;

      if (!quizId) {
        throw new Error("Quiz was created, but its ID was not returned.");
      }

      for (let i = 0; i < questions.length; i++) {
        const q = questions[i];

        const questionResponse = await fetch(
          `${API_URL}/teacher/quizzes/${quizId}/questions`,
          {
            method: "POST",
            headers: authHeaders,
            body: JSON.stringify({
              question_text: q.question.trim(),
              option_a: q.options.A.trim(),
              option_b: q.options.B.trim(),
              option_c: q.options.C.trim(),
              option_d: q.options.D.trim(),
              correct_option: q.correctAnswer,
              marks: 1
            })
          }
        );

        const questionData = await questionResponse.json();

        if (!questionResponse.ok || questionData.success === false) {
          throw new Error(
            `Question ${i + 1} could not be saved: ${
              questionData.message || "Unknown error"
            }`
          );
        }

        savedCount++;
      }

      setMessage(
        `Quiz "${topic}" and all ${savedCount} questions saved successfully!`
      );

      setQuestions([]);

      setTimeout(() => {
        navigate("/teacher");
      }, 1800);

    } catch (err) {
      if (savedCount > 0) {
        setError(
          `${err.message} ${savedCount} question(s) were saved. Check My Quizzes before retrying.`
        );
      } else {
        setError(err.message || "Unable to save quiz.");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="ai-generator-page">

      {/* HEADER */}
      <header className="ai-generator-header">
        <button
          className="ai-back-btn"
          onClick={() => navigate("/teacher")}
        >
          <ArrowLeft size={18} />
          Back to Dashboard
        </button>

        <div className="ai-heading">
          <div className="ai-heading-icon">
            <Sparkles size={28} />
          </div>

          <div>
            <span className="ai-eyebrow">QUIZORA INTELLIGENCE</span>
            <h1>AI Quiz Generator</h1>
            <p>Create smart assessments in seconds with artificial intelligence.</p>
          </div>
        </div>

        <div className="ai-header-decoration">
          <BrainCircuit size={115} />
        </div>
      </header>

      <main className="ai-generator-content">

        {/* INTRO */}
        <div className="ai-intro">
          <div>
            <span className="ai-section-label">CREATE WITH AI</span>
            <h2>What would you like to teach today?</h2>
            <p>
              Enter a topic, choose your difficulty and let AI build
              a quiz ready for your students.
            </p>
          </div>

          <div className="ai-intro-icon">
            <WandSparkles size={32} />
          </div>
        </div>

        {/* SETTINGS */}
        <section className="ai-settings-card">

          <div className="ai-card-heading">
            <div className="ai-card-icon">
              <WandSparkles size={21} />
            </div>

            <div>
              <h2>Quiz Configuration</h2>
              <p>Customize your quiz before generating.</p>
            </div>
          </div>

          <div className="ai-form-group">
            <label htmlFor="ai-topic">Topic or Subject</label>

            <div className="ai-input-wrapper">
              <BookOpen size={19} />

              <input
                id="ai-topic"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Example: JavaScript, Python, DBMS..."
                maxLength={150}
                disabled={loading || saving}
              />
            </div>

            <span className="ai-field-hint">
              Enter any academic subject or specific concept.
            </span>
          </div>

          <div className="ai-settings-row">

            <div className="ai-form-group">
              <label htmlFor="ai-difficulty">Difficulty Level</label>

              <div className="ai-select-wrapper">
                <select
                  id="ai-difficulty"
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value)}
                  disabled={loading || saving}
                >
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </select>

                <ChevronDown size={17} />
              </div>

              <span className={`ai-difficulty-tag ${difficulty}`}>
                {difficulty.toUpperCase()} LEVEL
              </span>
            </div>

            <div className="ai-form-group">
              <label htmlFor="ai-count">Number of Questions</label>

              <div className="ai-select-wrapper">
                <select
                  id="ai-count"
                  value={numberOfQuestions}
                  onChange={(e) =>
                    setNumberOfQuestions(Number(e.target.value))
                  }
                  disabled={loading || saving}
                >
                  {[3, 5, 7, 10].map((n) => (
                    <option key={n} value={n}>
                      {n} Questions
                    </option>
                  ))}
                </select>

                <ChevronDown size={17} />
              </div>

              <span className="ai-field-hint">
                Choose how many questions AI should create.
              </span>
            </div>

          </div>

          <div className="ai-generation-info">
            <div>
              <Clock3 size={17} />
              <span>Estimated generation time depends on your AI model.</span>
            </div>

            <div>
              <CircleCheck size={17} />
              <span>Review and edit before saving.</span>
            </div>
          </div>

          <button
            className="ai-generate-btn"
            onClick={generateQuestions}
            disabled={loading || saving}
          >
            {loading ? (
              <>
                <LoaderCircle className="ai-spinner" size={20} />
                Generating Your Quiz...
              </>
            ) : (
              <>
                <Sparkles size={20} />
                Generate Questions
              </>
            )}
          </button>

          {loading && (
            <div className="ai-loading-panel">
              <div className="ai-loading-orbit">
                <BrainCircuit size={27} />
              </div>
              <div>
                <strong>AI is thinking...</strong>
                <p>Creating questions based on your selected topic and difficulty.</p>
              </div>
            </div>
          )}

          {error && (
            <div className="ai-alert ai-error">
              <span>!</span>
              {error}
            </div>
          )}

          {message && (
            <div className="ai-alert ai-success">
              <CircleCheck size={19} />
              {message}
            </div>
          )}

        </section>

        {/* GENERATED QUESTIONS */}
        {questions.length > 0 && (
          <section className="ai-results-section">

            <div className="ai-results-heading">
              <div>
                <span className="ai-section-label">YOUR AI CONTENT</span>
                <h2>Generated Questions</h2>
                <p>Review, edit or remove questions before saving.</p>
              </div>

              <div className="ai-question-count">
                <ListChecks size={20} />
                {questions.length} Questions
              </div>
            </div>

            <div className="ai-review-tip">
              <Lightbulb size={20} />
              <p>
                <strong>Review tip:</strong> Check the question wording,
                options and correct answer before adding the quiz to My Quizzes.
              </p>
            </div>

            {questions.map((q, index) => (
              <article className="ai-question-card" key={index}>

                <div className="ai-question-top">
                  <div className="ai-question-number">
                    <span>{String(index + 1).padStart(2, "0")}</span>
                    <div>
                      <h3>Question {index + 1}</h3>
                      <p>Multiple choice question</p>
                    </div>
                  </div>

                  <button
                    className="ai-delete-question"
                    onClick={() => deleteQuestion(index)}
                    title="Delete question"
                    disabled={saving}
                  >
                    <Trash2 size={17} />
                    <span>Remove</span>
                  </button>
                </div>

                <div className="ai-form-group">
                  <label>Question</label>

                  <textarea
                    className="ai-question-input"
                    value={q.question || ""}
                    onChange={(e) =>
                      updateQuestion(index, "question", e.target.value)
                    }
                    disabled={saving}
                    placeholder="Enter your question..."
                  />
                </div>

                <div className="ai-options-heading">
                  <label>Answer Options</label>
                  <span>4 options required</span>
                </div>

                <div className="ai-options-grid">
                  {["A", "B", "C", "D"].map((key) => (
                    <div
                      className={`ai-option-field ${
                        q.correctAnswer === key ? "correct" : ""
                      }`}
                      key={key}
                    >
                      <label>
                        <span className="ai-option-letter">{key}</span>
                        Option {key}
                        {q.correctAnswer === key && (
                          <span className="ai-correct-label">Correct</span>
                        )}
                      </label>

                      <input
                        value={q.options?.[key] || ""}
                        onChange={(e) =>
                          updateOption(index, key, e.target.value)
                        }
                        disabled={saving}
                        placeholder={`Enter option ${key}`}
                      />
                    </div>
                  ))}
                </div>

                <div className="ai-answer-section">
                  <div className="ai-form-group">
                    <label>Correct Answer</label>

                    <div className="ai-select-wrapper">
                      <select
                        value={q.correctAnswer || "A"}
                        onChange={(e) =>
                          updateQuestion(index, "correctAnswer", e.target.value)
                        }
                        disabled={saving}
                      >
                        {["A", "B", "C", "D"].map((key) => (
                          <option key={key} value={key}>
                            Option {key}
                          </option>
                        ))}
                      </select>
                      <ChevronDown size={17} />
                    </div>
                  </div>
                </div>

                <div className="ai-form-group">
                  <label>Explanation</label>

                  <textarea
                    className="ai-explanation-input"
                    value={q.explanation || ""}
                    onChange={(e) =>
                      updateQuestion(index, "explanation", e.target.value)
                    }
                    disabled={saving}
                    placeholder="Explain why this answer is correct..."
                  />
                </div>

              </article>
            ))}

            <div className="ai-save-container">
              <div>
                <h3>Ready to publish your quiz?</h3>
                <p>
                  Your quiz will be saved as a draft in your teacher dashboard.
                </p>
              </div>

              <button
                className="ai-save-btn"
                onClick={saveQuestions}
                disabled={saving || loading || questions.length === 0}
              >
                {saving ? (
                  <>
                    <LoaderCircle className="ai-spinner" size={19} />
                    Saving Quiz...
                  </>
                ) : (
                  <>
                    <Save size={19} />
                    Save Quiz to My Quizzes
                  </>
                )}
              </button>
            </div>

          </section>
        )}

      </main>
    </div>
  );
}

export default AIGenerator;
