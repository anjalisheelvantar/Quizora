
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  FileText,
  Download,
  Upload,
  Clock,
  CalendarDays,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  X,
  Award,
  MessageSquare,
  Send
} from "lucide-react";
import "./StudentAssignments.css";

const API_URL = "http://localhost:5000/api";
const SERVER_URL = "http://localhost:5000";

function StudentAssignments() {
  const navigate = useNavigate();
  const token = localStorage.getItem("quizoraToken");

  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [selectedAssignment, setSelectedAssignment] = useState(null);
  const [answerFile, setAnswerFile] = useState(null);
  const [submissionText, setSubmissionText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    if (!token) {
      navigate("/");
      return;
    }

    fetchAssignments();
  }, []);

  async function fetchAssignments() {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/student/assignments`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load assignments.");
      }

      setAssignments(data.assignments || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function openSubmission(assignment) {
    setSelectedAssignment(assignment);
    setAnswerFile(null);
    setSubmissionText("");
    setError("");
    setMessage("");
  }

  async function submitAssignment(event) {
    event.preventDefault();

    if (!selectedAssignment) return;

    if (!answerFile && !submissionText.trim()) {
      setError("Please upload your answer PDF or enter a written answer.");
      return;
    }

    if (answerFile) {
      if (answerFile.type !== "application/pdf") {
        setError("Only PDF answer sheets are allowed.");
        return;
      }

      if (answerFile.size > 15 * 1024 * 1024) {
        setError("Answer PDF must be smaller than 15 MB.");
        return;
      }
    }

    try {
      setSubmitting(true);
      setError("");
      setMessage("");

      const formData = new FormData();

      formData.append("submission_text", submissionText);

      if (answerFile) {
        formData.append("answer_pdf", answerFile);
      }

      const response = await fetch(
        `${API_URL}/student/assignments/${selectedAssignment.id}/submit`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`
          },
          body: formData
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Submission failed.");
      }

      setMessage("Assignment submitted successfully!");
      setSelectedAssignment(null);
      setAnswerFile(null);
      setSubmissionText("");

      await fetchAssignments();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  const filteredAssignments = assignments.filter(assignment => {
    const submitted = Boolean(assignment.submission_id);

    if (filter === "submitted") return submitted;
    if (filter === "pending") return !submitted;

    return true;
  });

  function getStatus(assignment) {
    if (assignment.status === "closed") return "Closed";
    if (assignment.submission_id) return "Submitted";

    return new Date(assignment.due_date) < new Date()
      ? "Overdue"
      : "Pending";
  }

  function getStatusClass(assignment) {
    const status = getStatus(assignment).toLowerCase();

    if (status === "submitted") return "submitted";
    if (status === "overdue") return "overdue";
    if (status === "closed") return "closed";

    return "pending";
  }

  function isPastDue(assignment) {
    return new Date(assignment.due_date) < new Date();
  }

  return (
    <div className="student-assignments-page">
      <header className="sa-header">
        <button
          className="sa-back-button"
          onClick={() => navigate("/student")}
        >
          <ArrowLeft size={18} />
          Dashboard
        </button>

        <button
          className="sa-refresh-button"
          onClick={fetchAssignments}
          title="Refresh assignments"
        >
          <RefreshCw size={18} />
        </button>
      </header>

      <main className="sa-container">
        <section className="sa-welcome">
          <div>
            <span className="sa-eyebrow">YOUR CLASSROOM WORKSPACE</span>
            <h1>My Assignments</h1>
            <p>
              View question papers, submit your answers and track your
              academic progress.
            </p>
          </div>

          <div className="sa-welcome-icon">
            <FileText size={43} />
          </div>
        </section>

        {error && (
          <div className="sa-alert error">
            <AlertCircle size={19} />
            {error}
            <button onClick={() => setError("")}>
              <X size={16} />
            </button>
          </div>
        )}

        {message && (
          <div className="sa-alert success">
            <CheckCircle2 size={19} />
            {message}
            <button onClick={() => setMessage("")}>
              <X size={16} />
            </button>
          </div>
        )}

        <section className="sa-stats">
          <div className="sa-stat">
            <FileText size={22} />
            <div>
              <span>Total Assignments</span>
              <strong>{assignments.length}</strong>
            </div>
          </div>

          <div className="sa-stat">
            <CheckCircle2 size={22} />
            <div>
              <span>Submitted</span>
              <strong>
                {assignments.filter(a => a.submission_id).length}
              </strong>
            </div>
          </div>

          <div className="sa-stat">
            <Clock size={22} />
            <div>
              <span>Pending</span>
              <strong>
                {assignments.filter(a => !a.submission_id).length}
              </strong>
            </div>
          </div>
        </section>

        <section className="sa-list-section">
          <div className="sa-list-heading">
            <div>
              <h2>Assignment List</h2>
              <p>All assignments published by your teachers.</p>
            </div>

            <select
              value={filter}
              onChange={event => setFilter(event.target.value)}
            >
              <option value="all">All Assignments</option>
              <option value="pending">Not Submitted</option>
              <option value="submitted">Submitted</option>
            </select>
          </div>

          {loading ? (
            <div className="sa-empty">
              <RefreshCw size={28} />
              <p>Loading assignments...</p>
            </div>
          ) : filteredAssignments.length === 0 ? (
            <div className="sa-empty">
              <FileText size={38} />
              <h3>No assignments found</h3>
              <p>
                {assignments.length === 0
                  ? "Your teachers haven't published any assignments yet."
                  : "No assignments match this filter."}
              </p>
            </div>
          ) : (
            <div className="sa-grid">
              {filteredAssignments.map(assignment => {
                const status = getStatus(assignment);
                const submitted = Boolean(assignment.submission_id);

                return (
                  <article className="sa-card" key={assignment.id}>
                    <div className="sa-card-top">
                      <div className="sa-file-icon">
                        <FileText size={24} />
                      </div>

                      <span className={`sa-status ${getStatusClass(assignment)}`}>
                        {status}
                      </span>
                    </div>

                    <span className="sa-subject">
                      {assignment.subject || "General"}
                    </span>

                    <h3>{assignment.title}</h3>

                    <p className="sa-description">
                      {assignment.description || "No instructions provided."}
                    </p>

                    <div className="sa-meta">
                      <span>
                        <CalendarDays size={16} />
                        {new Date(assignment.due_date).toLocaleString()}
                      </span>

                      <span>
                        <Award size={16} />
                        {assignment.total_marks} marks
                      </span>
                    </div>

                    {assignment.attachment_path && (
                      <a
                        className="sa-download-button"
                        href={`${SERVER_URL}${assignment.attachment_path}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <Download size={17} />
                        View / Download Question Paper
                      </a>
                    )}

                    {submitted ? (
                      <div className="sa-submission-info">
                        <div className="sa-submitted-label">
                          <CheckCircle2 size={17} />
                          Answer submitted
                        </div>

                        <p>
                          Submitted on:{" "}
                          {assignment.submitted_at
                            ? new Date(
                                assignment.submitted_at
                              ).toLocaleString()
                            : "—"}
                        </p>

                        {assignment.submission_file_path ? (
                          <a
                            className="sa-download-button"
                            href={`${SERVER_URL}${assignment.submission_file_path}`}
                            target="_blank"
                            rel="noreferrer"
                          >
                            <FileText size={17} />
                            View / Download Your Submitted PDF
                          </a>
                        ) : (
                          <p className="sa-no-answer-file">
                            No answer PDF was attached to this submission.
                          </p>
                        )}

                        <div className="sa-grade-box">
                          <span>Teacher's Result</span>
                          <strong>
                            {assignment.marks_obtained == null
                              ? "Awaiting evaluation"
                              : `${assignment.marks_obtained}/${assignment.total_marks}`}
                          </strong>
                        </div>

                        {assignment.feedback && (
                          <div className="sa-feedback">
                            <strong>
                              <MessageSquare size={16} />
                              Teacher Feedback
                            </strong>
                            <p>{assignment.feedback}</p>
                          </div>
                        )}
                      </div>
                    ) : (
                      <button
                        className="sa-submit-button"
                        disabled={
                          assignment.status === "closed" ||
                          isPastDue(assignment)
                        }
                        onClick={() => openSubmission(assignment)}
                      >
                        <Upload size={17} />
                        Submit Assignment
                      </button>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {selectedAssignment && (
        <div className="sa-modal-overlay">
          <div className="sa-modal">
            <div className="sa-modal-heading">
              <div>
                <span className="sa-eyebrow">ANSWER SUBMISSION</span>
                <h2>{selectedAssignment.title}</h2>
                <p>Upload your completed answer sheet.</p>
              </div>

              <button
                onClick={() => setSelectedAssignment(null)}
                className="sa-close"
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={submitAssignment}>
              <label>Upload Answer Sheet (PDF)</label>

              <div className="sa-upload-area">
                <Upload size={29} />
                <strong>Select your answer PDF</strong>
                <span>PDF only · Maximum 15 MB</span>

                <input
                  type="file"
                  accept=".pdf,application/pdf"
                  onChange={event => {
                    setAnswerFile(event.target.files[0] || null);
                    setError("");
                  }}
                />

                {answerFile && (
                  <p className="sa-selected-file">
                    <FileText size={16} />
                    {answerFile.name}
                  </p>
                )}
              </div>

              <label>Additional Written Answer (Optional)</label>

              <textarea
                rows={4}
                value={submissionText}
                onChange={event => setSubmissionText(event.target.value)}
                placeholder="Add any additional notes for your teacher..."
              />

              <div className="sa-modal-actions">
                <button
                  type="button"
                  className="sa-cancel"
                  onClick={() => setSelectedAssignment(null)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="sa-submit-button"
                  disabled={submitting}
                >
                  <Send size={17} />
                  {submitting ? "Submitting..." : "Submit Answer"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default StudentAssignments;
