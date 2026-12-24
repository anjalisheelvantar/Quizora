
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft, BookOpen, CalendarDays, CheckCircle2, Clock3,
  Plus, Trash2, Target, ListTodo, AlertCircle, RefreshCw,
  X, ChevronLeft, ChevronRight
} from "lucide-react";
import "./StudyPlanner.css";

const API_URL = "http://localhost:5000/api";

const todayString = () => {
  const date = new Date();
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60000)
    .toISOString().split("T")[0];
};

function StudyPlanner() {
  const navigate = useNavigate();
  const token = localStorage.getItem("quizoraToken");

  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [filter, setFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [view, setView] = useState("Calendar");
  const [selectedDate, setSelectedDate] = useState(todayString());
  const [currentMonth, setCurrentMonth] = useState(() => {
    const today = new Date();
    return new Date(today.getFullYear(), today.getMonth(), 1);
  });

  const [form, setForm] = useState({
    title: "",
    subject: "",
    description: "",
    due_date: todayString(),
    priority: "Medium"
  });

  useEffect(() => {
    const storedUser = localStorage.getItem("quizoraUser");

    if (!token || !storedUser) {
      navigate("/");
      return;
    }

    try {
      const user = JSON.parse(storedUser);
      if (user.role !== "student") {
        navigate(user.role === "admin" ? "/admin" : "/teacher");
        return;
      }
      fetchTasks();
    } catch {
      navigate("/");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigate]);

  const fetchTasks = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/student/study-tasks`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to load tasks.");

      setTasks(data.tasks || []);
    } catch (err) {
      setError(err.message || "Unable to connect to the server.");
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (event) => {
    const { name, value } = event.target;
    setForm(previous => ({ ...previous, [name]: value }));
  };

  const addTask = async (event) => {
    event.preventDefault();

    if (!form.title.trim() || !form.due_date) {
      setError("Please enter a task title and due date.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const response = await fetch(`${API_URL}/student/study-tasks`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          title: form.title.trim(),
          subject: form.subject.trim() || "General",
          description: form.description.trim(),
          due_date: form.due_date,
          priority: form.priority
        })
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to create task.");

      setSelectedDate(form.due_date);
      const due = new Date(`${form.due_date}T00:00:00`);
      setCurrentMonth(new Date(due.getFullYear(), due.getMonth(), 1));

      setForm({
        title: "",
        subject: "",
        description: "",
        due_date: todayString(),
        priority: "Medium"
      });

      setShowForm(false);
      setSuccess("Your study task has been added!");
      await fetchTasks();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const updateTaskStatus = async (task) => {
    const newStatus = task.status === "Completed" ? "Pending" : "Completed";

    try {
      setError("");
      setSuccess("");

      const response = await fetch(
        `${API_URL}/student/study-tasks/${task.id}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ status: newStatus })
        }
      );

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to update task.");

      setTasks(previous => previous.map(item =>
        item.id === task.id ? { ...item, status: newStatus } : item
      ));

      setSuccess(newStatus === "Completed"
        ? "Task marked as completed!"
        : "Task moved back to pending.");
    } catch (err) {
      setError(err.message);
    }
  };

  const deleteTask = async (taskId) => {
    if (!window.confirm("Are you sure you want to delete this task?")) return;

    try {
      setError("");
      setSuccess("");

      const response = await fetch(
        `${API_URL}/student/study-tasks/${taskId}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to delete task.");

      setTasks(previous => previous.filter(task => task.id !== taskId));
      setSuccess("Task deleted successfully.");
    } catch (err) {
      setError(err.message);
    }
  };

  const isOverdue = task =>
    task.status !== "Completed" && String(task.due_date).slice(0, 10) < todayString();

  const completedTasks = tasks.filter(task => task.status === "Completed");
  const pendingTasks = tasks.filter(task => task.status !== "Completed");
  const overdueTasks = pendingTasks.filter(isOverdue);

  const progress = tasks.length
    ? Math.round(completedTasks.length / tasks.length * 100)
    : 0;

  const formatDate = dateValue => {
    if (!dateValue) return "No date";
    return new Date(`${String(dateValue).slice(0, 10)}T00:00:00`)
      .toLocaleDateString("en-IN", {
        day: "numeric", month: "short", year: "numeric"
      });
  };

  const getDueLabel = task => {
    if (task.status === "Completed") return "Completed";
    if (isOverdue(task)) return "Overdue";
    if (String(task.due_date).slice(0, 10) === todayString()) return "Due today";
    return `Due ${formatDate(task.due_date)}`;
  };

  const filteredTasks = useMemo(() => {
    let result = [...tasks];

    if (filter === "Pending") result = result.filter(task => task.status !== "Completed");
    if (filter === "Completed") result = result.filter(task => task.status === "Completed");
    if (filter === "Overdue") result = result.filter(isOverdue);

    return result.sort((a, b) => {
      if (a.status !== b.status) return a.status === "Completed" ? 1 : -1;
      return String(a.due_date).localeCompare(String(b.due_date));
    });
  }, [tasks, filter]);

  const getTasksForDate = date =>
    tasks.filter(task => String(task.due_date).slice(0, 10) === date);

  const calendarDays = useMemo(() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();
    const previousMonthDays = new Date(year, month, 0).getDate();

    const cells = [];

    for (let i = 0; i < firstDay; i++) {
      cells.push({
        day: previousMonthDays - firstDay + i + 1,
        date: "",
        outside: true
      });
    }

    for (let day = 1; day <= totalDays; day++) {
      const date = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      cells.push({ day, date, outside: false });
    }

    let nextDay = 1;
    while (cells.length < 42) {
      cells.push({ day: nextDay++, date: "", outside: true });
    }

    return cells;
  }, [currentMonth]);

  const changeMonth = amount => {
    setCurrentMonth(previous =>
      new Date(previous.getFullYear(), previous.getMonth() + amount, 1)
    );
  };

  const monthLabel = currentMonth.toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric"
  });

  const visibleDateTasks = getTasksForDate(selectedDate);

  const renderTask = task => (
    <article
      className={`planner-task-card ${task.status === "Completed" ? "task-completed" : ""}`}
      key={task.id}
    >
      <button
        className="planner-task-check"
        onClick={() => updateTaskStatus(task)}
        title={task.status === "Completed" ? "Mark as pending" : "Mark as completed"}
      >
        <CheckCircle2 size={22} />
      </button>

      <div className="planner-task-content">
        <div className="planner-task-title-row">
          <h3>{task.title}</h3>
          <span className={`planner-priority ${String(task.priority || "Medium").toLowerCase()}`}>
            {task.priority || "Medium"} priority
          </span>
        </div>

        <div className="planner-task-meta">
          <span><BookOpen size={14} /> {task.subject || "General"}</span>
          <span className={isOverdue(task) ? "planner-overdue-text" : ""}>
            <CalendarDays size={14} /> {getDueLabel(task)}
          </span>
        </div>

        {task.description && (
          <p className="planner-task-description">{task.description}</p>
        )}
      </div>

      <button
        className="planner-delete-button"
        onClick={() => deleteTask(task.id)}
        title="Delete task"
        aria-label="Delete task"
      >
        <Trash2 size={18} />
      </button>
    </article>
  );

  return (
    <div className="planner-page">
      <header className="planner-topbar">
        <button className="planner-back-button" onClick={() => navigate("/student")}>
          <ArrowLeft size={18} /> Back to Dashboard
        </button>
        <div className="planner-brand">
          <BookOpen size={21} /><span>QUIZORA</span>
        </div>
      </header>

      <main className="planner-container">
        <section className="planner-hero">
          <div>
            <span className="planner-eyebrow">PLAN • FOCUS • ACHIEVE</span>
            <h1>My Study Planner</h1>
            <p>Organise your learning, stay on track, and make every study session count.</p>
          </div>
          <div className="planner-hero-icon"><CalendarDays size={42} /></div>
        </section>

        {error && (
          <div className="planner-alert planner-error">
            <AlertCircle size={18} /><span>{error}</span>
            <button onClick={() => setError("")} aria-label="Dismiss"><X size={17} /></button>
          </div>
        )}

        {success && (
          <div className="planner-alert planner-success">
            <CheckCircle2 size={18} /><span>{success}</span>
            <button onClick={() => setSuccess("")} aria-label="Dismiss"><X size={17} /></button>
          </div>
        )}

        <section className="planner-stats">
          <article className="planner-stat-card">
            <div className="planner-stat-icon purple"><ListTodo size={22} /></div>
            <div><span>Total Tasks</span><strong>{tasks.length}</strong><small>All your study tasks</small></div>
          </article>
          <article className="planner-stat-card">
            <div className="planner-stat-icon orange"><Clock3 size={22} /></div>
            <div><span>Pending</span><strong>{pendingTasks.length}</strong><small>Tasks to complete</small></div>
          </article>
          <article className="planner-stat-card">
            <div className="planner-stat-icon green"><CheckCircle2 size={22} /></div>
            <div><span>Completed</span><strong>{completedTasks.length}</strong><small>Tasks finished</small></div>
          </article>
          <article className="planner-stat-card">
            <div className="planner-stat-icon red"><AlertCircle size={22} /></div>
            <div><span>Overdue</span><strong>{overdueTasks.length}</strong><small>Past due tasks</small></div>
          </article>
        </section>

        <section className="planner-progress-card">
          <div className="planner-progress-heading">
            <div className="planner-progress-icon"><Target size={22} /></div>
            <div><h2>Your study progress</h2><p>Track how much of your task list you have completed.</p></div>
            <strong>{progress}%</strong>
          </div>
          <div className="planner-progress-track">
            <div className="planner-progress-fill" style={{ width: `${progress}%` }} />
          </div>
          <div className="planner-progress-footer">
            <span>{completedTasks.length} completed</span>
            <span>{pendingTasks.length} remaining</span>
          </div>
        </section>

        <section className="planner-tasks-section">
          <div className="planner-section-heading">
            <div>
              <span className="planner-eyebrow">YOUR PERSONAL WORKSPACE</span>
              <h2>Study tasks</h2>
              <p>Keep all your learning goals organised in one place.</p>
            </div>
            <button
              className="planner-add-button"
              onClick={() => {
                setShowForm(previous => !previous);
                setError("");
                setSuccess("");
              }}
            >
              {showForm ? <X size={18} /> : <Plus size={18} />}
              {showForm ? "Close" : "Add new task"}
            </button>
          </div>

          {showForm && (
            <form className="planner-form" onSubmit={addTask}>
              <h3>Create a study task</h3>
              <div className="planner-form-grid">
                <label className="planner-field planner-field-full">
                  Task title *
                  <input name="title" value={form.title} onChange={handleInputChange}
                    placeholder="e.g. Revise database normalisation" maxLength={255} required />
                </label>
                <label className="planner-field">
                  Subject
                  <input name="subject" value={form.subject} onChange={handleInputChange}
                    placeholder="e.g. DBMS" maxLength={100} />
                </label>
                <label className="planner-field">
                  Due date *
                  <input type="date" name="due_date" value={form.due_date}
                    onChange={handleInputChange} required />
                </label>
                <label className="planner-field">
                  Priority
                  <select name="priority" value={form.priority} onChange={handleInputChange}>
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                  </select>
                </label>
                <label className="planner-field planner-field-full">
                  Description
                  <textarea name="description" value={form.description} onChange={handleInputChange}
                    placeholder="Add notes or details about this task..." rows={3} maxLength={5000} />
                </label>
              </div>
              <div className="planner-form-actions">
                <button type="button" className="planner-cancel-button" onClick={() => setShowForm(false)}>
                  Cancel
                </button>
                <button type="submit" className="planner-submit-button" disabled={saving}>
                  <Plus size={17} /> {saving ? "Saving..." : "Create task"}
                </button>
              </div>
            </form>
          )}

          <div className="planner-view-toolbar">
            <div className="planner-view-switch">
              <button className={view === "Calendar" ? "active" : ""} onClick={() => setView("Calendar")}>
                <CalendarDays size={17} /> Calendar View
              </button>
              <button className={view === "List" ? "active" : ""} onClick={() => setView("List")}>
                <ListTodo size={17} /> List View
              </button>
            </div>
            <button className="planner-refresh-button" onClick={fetchTasks} title="Refresh tasks">
              <RefreshCw size={17} />
            </button>
          </div>

          {loading ? (
            <div className="planner-empty-state">
              <RefreshCw size={28} className="planner-loading-icon" />
              <h3>Loading your tasks...</h3>
            </div>
          ) : view === "Calendar" ? (
            <div className="planner-calendar-layout">
              <div className="planner-calendar">
                <div className="planner-calendar-header">
                  <div>
                    <h3>{monthLabel}</h3>
                    <p>Choose a date to view your study tasks.</p>
                  </div>
                  <div className="planner-month-controls">
                    <button onClick={() => changeMonth(-1)} aria-label="Previous month">
                      <ChevronLeft size={20} />
                    </button>
                    <button onClick={() => {
                      const today = new Date();
                      setCurrentMonth(new Date(today.getFullYear(), today.getMonth(), 1));
                      setSelectedDate(todayString());
                    }}>Today</button>
                    <button onClick={() => changeMonth(1)} aria-label="Next month">
                      <ChevronRight size={20} />
                    </button>
                  </div>
                </div>

                <div className="planner-calendar-grid">
                  {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(day => (
                    <div className="planner-weekday" key={day}>{day}</div>
                  ))}

                  {calendarDays.map((cell, index) => {
                    const dayTasks = cell.date ? getTasksForDate(cell.date) : [];
                    const hasPending = dayTasks.some(task => task.status !== "Completed");
                    const hasCompleted = dayTasks.some(task => task.status === "Completed");
                    const hasOverdue = dayTasks.some(isOverdue);

                    return (
                      <button
                        key={index}
                        disabled={cell.outside}
                        className={[
                          "planner-calendar-day",
                          cell.outside ? "outside-month" : "",
                          cell.date === todayString() ? "today" : "",
                          cell.date === selectedDate ? "selected-day" : ""
                        ].join(" ")}
                        onClick={() => setSelectedDate(cell.date)}
                      >
                        <span className="planner-day-number">{cell.day}</span>
                        {dayTasks.length > 0 && (
                          <>
                            <span className="planner-day-count">{dayTasks.length} task{dayTasks.length > 1 ? "s" : ""}</span>
                            <span className="planner-day-dots">
                              {hasPending && <i className="pending-dot" />}
                              {hasCompleted && <i className="completed-dot" />}
                              {hasOverdue && <i className="overdue-dot" />}
                            </span>
                          </>
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="planner-calendar-legend">
                  <span><i className="pending-dot" /> Pending</span>
                  <span><i className="completed-dot" /> Completed</span>
                  <span><i className="overdue-dot" /> Overdue</span>
                </div>
              </div>

              <aside className="planner-selected-date">
                <span className="planner-eyebrow">SELECTED DATE</span>
                <h3>{formatDate(selectedDate)}</h3>
                <p>{visibleDateTasks.length} task{visibleDateTasks.length !== 1 ? "s" : ""} scheduled</p>

                {visibleDateTasks.length === 0 ? (
                  <div className="planner-date-empty">
                    <CalendarDays size={28} />
                    <p>No tasks scheduled for this date.</p>
                    <button
                      className="planner-submit-button"
                      onClick={() => {
                        setForm(previous => ({ ...previous, due_date: selectedDate }));
                        setShowForm(true);
                      }}
                    >
                      <Plus size={16} /> Add task
                    </button>
                  </div>
                ) : (
                  <div className="planner-date-task-list">
                    {visibleDateTasks.map(task => (
                      <div className="planner-date-task" key={task.id}>
                        <div className="planner-date-task-heading">
                          <strong>{task.title}</strong>
                          <span className={task.status === "Completed" ? "date-completed" : isOverdue(task) ? "date-overdue" : "date-pending"}>
                            {task.status === "Completed" ? "Completed" : isOverdue(task) ? "Overdue" : "Pending"}
                          </span>
                        </div>
                        <small>{task.subject || "General"} • {task.priority || "Medium"} priority</small>
                        <div className="planner-date-task-actions">
                          <button onClick={() => updateTaskStatus(task)}>
                            <CheckCircle2 size={15} />
                            {task.status === "Completed" ? "Undo" : "Complete"}
                          </button>
                          <button onClick={() => deleteTask(task.id)} aria-label="Delete task">
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </aside>
            </div>
          ) : (
            <>
              <div className="planner-filter-row">
                <div className="planner-filter-tabs">
                  {["All", "Pending", "Completed", "Overdue"].map(item => (
                    <button key={item} className={filter === item ? "selected" : ""}
                      onClick={() => setFilter(item)}>
                      {item}{item === "All" && <span>{tasks.length}</span>}
                    </button>
                  ))}
                </div>
              </div>

              {filteredTasks.length === 0 ? (
                <div className="planner-empty-state">
                  <div className="planner-empty-icon"><CalendarDays size={30} /></div>
                  <h3>{filter === "All" ? "Your study planner is empty" : `No ${filter.toLowerCase()} tasks`}</h3>
                  <p>{filter === "All"
                    ? "Add your first study task and start organising your learning."
                    : "Tasks matching this filter will appear here."}</p>
                  {filter === "All" && (
                    <button className="planner-submit-button" onClick={() => setShowForm(true)}>
                      <Plus size={17} /> Add your first task
                    </button>
                  )}
                </div>
              ) : (
                <div className="planner-task-list">
                  {filteredTasks.map(renderTask)}
                </div>
              )}
            </>
          )}
        </section>

        <footer className="planner-footer">
          <span>© {new Date().getFullYear()} QUIZORA</span>
          <span>Small steps every day lead to big achievements.</span>
        </footer>
      </main>
    </div>
  );
}

export default StudyPlanner;
