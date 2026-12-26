
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  LayoutDashboard, Users, GraduationCap, UserCheck, UserX,
  Search, LogOut, RefreshCw, ShieldCheck, Clock,
  CheckCircle2, XCircle, Menu, X, UserRound, Eye,
  ArrowLeft, BookOpen, Trophy, Target, CalendarDays,
  Mail, Activity, BarChart3, Megaphone, Trash2,
  Send, Plus, Bell
} from "lucide-react";
import "./Admin.css";

const API_URL = "https://quizora-backend-s42u.onrender.com/api";
function Admin() {
  const navigate = useNavigate();

  const [user] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("quizoraUser") || "null");
    } catch {
      return null;
    }
  });

  const token = localStorage.getItem("quizoraToken");

  const authHeaders = {
    Authorization: `Bearer ${token}`
  };

  const jsonHeaders = {
    ...authHeaders,
    "Content-Type": "application/json"
  };

  const [users, setUsers] = useState([]);
  const [pendingTeachers, setPendingTeachers] = useState([]);
  const [studentProfiles, setStudentProfiles] = useState([]);

  const [selectedStudent, setSelectedStudent] = useState(null);
  const [studentAttempts, setStudentAttempts] = useState([]);

  const [announcements, setAnnouncements] = useState([]);

  const [announcementTitle, setAnnouncementTitle] = useState("");
  const [announcementMessage, setAnnouncementMessage] = useState("");
  const [announcementAudience, setAnnouncementAudience] = useState("All");

  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("overview");

  const [loading, setLoading] = useState(true);
  const [studentLoading, setStudentLoading] = useState(false);
  const [announcementLoading, setAnnouncementLoading] = useState(false);

  const [publishing, setPublishing] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const clearMessages = () => {
    setError("");
    setSuccess("");
  };

  // LOAD ADMIN DATA
  const fetchAdminData = async () => {
    setLoading(true);
    setError("");

    try {
      const [
        usersResponse,
        teachersResponse,
        studentsResponse
      ] = await Promise.all([
        fetch(`${API_URL}/admin/users`, { headers: authHeaders }),
        fetch(`${API_URL}/admin/teachers/pending`, { headers: authHeaders }),
        fetch(`${API_URL}/admin/students`, { headers: authHeaders })
      ]);

      const usersData = await usersResponse.json();
      const teachersData = await teachersResponse.json();
      const studentsData = await studentsResponse.json();

      if (
        usersResponse.status === 401 ||
        usersResponse.status === 403
      ) {
        throw new Error("Your admin session is invalid. Please log in again.");
      }

      if (!usersResponse.ok || !usersData.success) {
        throw new Error(usersData.message || "Could not load users.");
      }

      if (!teachersResponse.ok || !teachersData.success) {
        throw new Error(teachersData.message || "Could not load teacher requests.");
      }

      if (!studentsResponse.ok || !studentsData.success) {
        throw new Error(studentsData.message || "Could not load student profiles.");
      }

      setUsers(usersData.users || []);
      setPendingTeachers(teachersData.teachers || []);
      setStudentProfiles(studentsData.students || []);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  // LOAD ANNOUNCEMENTS
  const fetchAnnouncements = async () => {
    setAnnouncementLoading(true);
    setError("");

    try {
      const response = await fetch(
        `${API_URL}/admin/announcements`,
        { headers: authHeaders }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Could not load announcements.");
      }

      setAnnouncements(data.announcements || []);
    } catch (err) {
      setError(err.message || "Could not load announcements.");
    } finally {
      setAnnouncementLoading(false);
    }
  };

  useEffect(() => {
    if (!token || !user) {
      navigate("/");
      return;
    }

    if (user.role !== "admin") {
      navigate(user.role === "teacher" ? "/teacher" : "/student");
      return;
    }

    fetchAdminData();
  }, []);

  // NAVIGATION
  const changeTab = (tab) => {
    setActiveTab(tab);
    setSearch("");
    setSidebarOpen(false);
    setSelectedStudent(null);
    clearMessages();

    if (tab === "announcements") {
      fetchAnnouncements();
    }
  };

  // COUNTS
  const students = users.filter((item) => item.role === "student");
  const teachers = users.filter((item) => item.role === "teacher");

  // SEARCH USERS
  const filteredUsers = useMemo(() => {
    const value = search.toLowerCase().trim();

    return users.filter((item) =>
      (item.name || "").toLowerCase().includes(value) ||
      (item.email || "").toLowerCase().includes(value) ||
      (item.role || "").toLowerCase().includes(value)
    );
  }, [users, search]);

  // SEARCH STUDENTS
  const filteredStudents = useMemo(() => {
    const value = search.toLowerCase().trim();

    return studentProfiles.filter((student) =>
      (student.name || "").toLowerCase().includes(value) ||
      (student.email || "").toLowerCase().includes(value)
    );
  }, [studentProfiles, search]);

  // CREATE ANNOUNCEMENT
  const createAnnouncement = async (event) => {
    event.preventDefault();
    clearMessages();

    if (!announcementTitle.trim() || !announcementMessage.trim()) {
      setError("Please enter an announcement title and message.");
      return;
    }

    setPublishing(true);

    try {
      const response = await fetch(
        `${API_URL}/admin/announcements`,
        {
          method: "POST",
          headers: jsonHeaders,
          body: JSON.stringify({
            title: announcementTitle.trim(),
            message: announcementMessage.trim(),
            audience: announcementAudience
          })
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Could not publish announcement.");
      }

      setAnnouncementTitle("");
      setAnnouncementMessage("");
      setAnnouncementAudience("All");

      setSuccess("Announcement published successfully!");
      await fetchAnnouncements();
    } catch (err) {
      setError(err.message || "Could not publish announcement.");
    } finally {
      setPublishing(false);
    }
  };

  // DELETE ANNOUNCEMENT
  const deleteAnnouncement = async (id) => {
    if (!window.confirm("Are you sure you want to delete this announcement?")) {
      return;
    }

    clearMessages();

    try {
      const response = await fetch(
        `${API_URL}/admin/announcements/${id}`,
        {
          method: "DELETE",
          headers: authHeaders
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Could not delete announcement.");
      }

      setAnnouncements((previous) =>
        previous.filter((item) => item.id !== id)
      );

      setSuccess("Announcement deleted successfully.");
    } catch (err) {
      setError(err.message || "Could not delete announcement.");
    }
  };

  // OPEN STUDENT PROFILE
  const fetchStudentProfile = async (studentId) => {
    setStudentLoading(true);
    setError("");
    setSelectedStudent(null);
    setStudentAttempts([]);

    try {
      const response = await fetch(
        `${API_URL}/admin/students/${studentId}`,
        { headers: authHeaders }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Could not load student profile.");
      }

      setSelectedStudent(data.student);
      setStudentAttempts(data.attempts || []);
      setActiveTab("student-profile");
      setSidebarOpen(false);
    } catch (err) {
      setError(err.message || "Could not load student profile.");
    } finally {
      setStudentLoading(false);
    }
  };

  // TEACHER APPROVAL
  const updateTeacher = async (teacherId, status) => {
    const action = status === "approved" ? "approve" : "reject";

    if (
      status === "rejected" &&
      !window.confirm("Are you sure you want to reject this teacher?")
    ) {
      return;
    }

    setUpdatingId(teacherId);
    clearMessages();

    try {
      const response = await fetch(
        `${API_URL}/admin/teachers/${teacherId}/status`,
        {
          method: "PATCH",
          headers: jsonHeaders,
          body: JSON.stringify({ status })
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || `Could not ${action} teacher.`);
      }

      setSuccess(data.message || `Teacher ${action}d successfully.`);
      await fetchAdminData();
    } catch (err) {
      setError(err.message || "Could not update teacher.");
    } finally {
      setUpdatingId(null);
    }
  };

  // LOGOUT
  const logout = () => {
    localStorage.removeItem("quizoraToken");
    localStorage.removeItem("quizoraUser");
    localStorage.removeItem("quizoraName");
    localStorage.removeItem("quizoraEmail");
    navigate("/");
  };

  // DATE FORMAT
  const formatDate = (date) => {
    if (!date) return "—";

    const parsed = new Date(date);
    if (Number.isNaN(parsed.getTime())) return "—";

    return parsed.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });
  };

  const formatDateTime = (date) => {
    if (!date) return "—";

    const parsed = new Date(date);
    if (Number.isNaN(parsed.getTime())) return "—";

    return parsed.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  };

  // SCORE FORMAT
  const formatScore = (score) => {
    const value = Number(score);

    return Number.isFinite(value) ? `${Math.round(value)}%` : "—";
  };

  const profileAverage = Number(selectedStudent?.average_percentage) || 0;

  const getTabTitle = () => {
    const titles = {
      overview: "Dashboard overview",
      users: "User management",
      students: "Student profiles",
      "student-profile": "Student details",
      teachers: "Teacher approvals",
      announcements: "Announcements"
    };

    return titles[activeTab] || "Admin dashboard";
  };

  return (
    <div className="admin-layout">
      {sidebarOpen && (
        <div
          className="admin-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* SIDEBAR */}
      <aside className={`admin-sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="admin-brand">
          <div className="admin-brand-icon">
            <GraduationCap size={25} />
          </div>

          <div>
            <h2>QUIZORA</h2>
            <span>Admin workspace</span>
          </div>

          <button
            className="admin-close-sidebar"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X size={21} />
          </button>
        </div>

        <div className="admin-sidebar-label">WORKSPACE</div>

        <nav className="admin-navigation">
          <button
            className={activeTab === "overview" ? "active" : ""}
            onClick={() => changeTab("overview")}
          >
            <LayoutDashboard size={19} />
            Overview
          </button>

          <button
            className={activeTab === "users" ? "active" : ""}
            onClick={() => changeTab("users")}
          >
            <Users size={19} />
            All users
          </button>

          <button
            className={
              activeTab === "students" || activeTab === "student-profile"
                ? "active"
                : ""
            }
            onClick={() => changeTab("students")}
          >
            <UserRound size={19} />
            Student profiles
          </button>

          <button
            className={activeTab === "teachers" ? "active" : ""}
            onClick={() => changeTab("teachers")}
          >
            <UserCheck size={19} />
            Teacher requests

            {pendingTeachers.length > 0 && (
              <span className="admin-nav-count">
                {pendingTeachers.length}
              </span>
            )}
          </button>

          <div className="admin-sidebar-label admin-extra-label">
            COMMUNICATION
          </div>

          <button
            className={activeTab === "announcements" ? "active" : ""}
            onClick={() => changeTab("announcements")}
          >
            <Megaphone size={19} />
            Announcements
          </button>
        </nav>

        <div className="admin-sidebar-bottom">
          <div className="admin-profile-mini">
            <div className="admin-avatar">
              {(user?.name || "A").charAt(0).toUpperCase()}
            </div>

            <div>
              <strong>{user?.name || "Administrator"}</strong>
              <span>Administrator</span>
            </div>
          </div>

          <button className="admin-logout" onClick={logout}>
            <LogOut size={18} />
            Sign out
          </button>
        </div>
      </aside>

      {/* MAIN */}
      <main className="admin-main">
        <header className="admin-topbar">
          <div className="admin-topbar-left">
            <button
              className="admin-menu-button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={22} />
            </button>

            <div>
              <span className="admin-breadcrumb">
                QUIZORA / ADMINISTRATION
              </span>
              <h1>{getTabTitle()}</h1>
            </div>
          </div>

          <button
            className="admin-refresh-button"
            onClick={() => {
              if (activeTab === "announcements") fetchAnnouncements();
              else fetchAdminData();
            }}
            disabled={loading || announcementLoading}
          >
            <RefreshCw
              size={16}
              className={
                loading || announcementLoading ? "spinning" : ""
              }
            />
            Refresh
          </button>
        </header>

        <section className="admin-content">
          {/* WELCOME */}
          <div className="admin-welcome">
            <div>
              <span className="admin-eyebrow">ADMIN CONTROL CENTER</span>
              <h2>
                Welcome back, {user?.name?.split(" ")[0] || "Admin"}!
              </h2>
              <p>
                Manage your learning community and keep track of platform activity.
              </p>
            </div>

            <div className="admin-welcome-icon">
              <ShieldCheck size={38} />
            </div>
          </div>

          {error && (
            <div className="admin-alert error">
              <XCircle size={18} />
              {error}
            </div>
          )}

          {success && (
            <div className="admin-alert success">
              <CheckCircle2 size={18} />
              {success}
            </div>
          )}

          {loading ? (
            <div className="admin-loading">
              <RefreshCw size={25} className="spinning" />
              <p>Loading dashboard data...</p>
            </div>
          ) : (
            <>
              {/* OVERVIEW */}
              {activeTab === "overview" && (
                <>
                  <div className="admin-section-heading">
                    <div>
                      <h3>Platform overview</h3>
                      <p>Current user registration statistics</p>
                    </div>
                  </div>

                  <div className="admin-stats-grid">
                    <div className="admin-stat-card">
                      <div className="admin-stat-icon purple">
                        <Users size={22} />
                      </div>
                      <span>Total users</span>
                      <h2>{users.length}</h2>
                      <small>Registered accounts</small>
                    </div>

                    <div className="admin-stat-card">
                      <div className="admin-stat-icon blue">
                        <GraduationCap size={22} />
                      </div>
                      <span>Students</span>
                      <h2>{students.length}</h2>
                      <small>Student accounts</small>
                    </div>

                    <div className="admin-stat-card">
                      <div className="admin-stat-icon green">
                        <UserCheck size={22} />
                      </div>
                      <span>Teachers</span>
                      <h2>{teachers.length}</h2>
                      <small>All teacher accounts</small>
                    </div>

                    <div className="admin-stat-card">
                      <div className="admin-stat-icon orange">
                        <Clock size={22} />
                      </div>
                      <span>Pending requests</span>
                      <h2>{pendingTeachers.length}</h2>
                      <small>Awaiting approval</small>
                    </div>
                  </div>

                  <div className="admin-section-heading">
                    <div>
                      <h3>Student activity</h3>
                      <p>Quick view of student learning progress</p>
                    </div>

                    <button
                      className="admin-text-button"
                      onClick={() => changeTab("students")}
                    >
                      View students
                    </button>
                  </div>

                  <div className="admin-table-wrap">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Student</th>
                          <th>Completed quizzes</th>
                          <th>Average score</th>
                          <th>Best score</th>
                          <th>Profile</th>
                        </tr>
                      </thead>

                      <tbody>
                        {studentProfiles.slice(0, 5).map((student) => (
                          <tr key={student.id}>
                            <td>
                              <div className="admin-person">
                                <div className="admin-person-avatar">
                                  {(student.name || "S").charAt(0).toUpperCase()}
                                </div>
                                <strong>{student.name}</strong>
                              </div>
                            </td>
                            <td>{student.completed_quizzes || 0}</td>
                            <td>{formatScore(student.average_percentage)}</td>
                            <td>{formatScore(student.best_percentage)}</td>
                            <td>
                              <button
                                className="admin-text-button"
                                onClick={() => fetchStudentProfile(student.id)}
                              >
                                <Eye size={15} /> View
                              </button>
                            </td>
                          </tr>
                        ))}

                        {studentProfiles.length === 0 && (
                          <tr>
                            <td colSpan="5" className="admin-no-results">
                              No student accounts found.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>

                  <div className="admin-section-heading admin-request-heading">
                    <div>
                      <h3>Pending teacher requests</h3>
                      <p>Review teacher registrations</p>
                    </div>

                    <button
                      className="admin-text-button"
                      onClick={() => changeTab("teachers")}
                    >
                      View all
                    </button>
                  </div>

                  {pendingTeachers.length === 0 ? (
                    <div className="admin-empty">
                      <CheckCircle2 size={30} />
                      <h3>All caught up!</h3>
                      <p>There are no pending teacher requests.</p>
                    </div>
                  ) : (
                    <div className="admin-table-wrap">
                      <table className="admin-table">
                        <thead>
                          <tr>
                            <th>Teacher</th>
                            <th>Email</th>
                            <th>Registered</th>
                            <th>Action</th>
                          </tr>
                        </thead>

                        <tbody>
                          {pendingTeachers.slice(0, 5).map((teacher) => (
                            <tr key={teacher.id}>
                              <td>
                                <div className="admin-person">
                                  <div className="admin-person-avatar">
                                    {(teacher.name || "T").charAt(0).toUpperCase()}
                                  </div>
                                  <strong>{teacher.name}</strong>
                                </div>
                              </td>
                              <td>{teacher.email}</td>
                              <td>{formatDate(teacher.created_at)}</td>
                              <td>
                                <div className="admin-actions">
                                  <button
                                    className="admin-approve-button"
                                    disabled={updatingId === teacher.id}
                                    onClick={() => updateTeacher(teacher.id, "approved")}
                                  >
                                    <CheckCircle2 size={15} /> Approve
                                  </button>

                                  <button
                                    className="admin-reject-button"
                                    disabled={updatingId === teacher.id}
                                    onClick={() => updateTeacher(teacher.id, "rejected")}
                                  >
                                    <XCircle size={15} /> Reject
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  <div className="admin-section-heading admin-request-heading">
                    <div>
                      <h3>Announcements</h3>
                      <p>Manage updates for students and teachers.</p>
                    </div>
                  </div>

                  <div className="admin-stats-grid">
                    <div className="admin-stat-card">
                      <div className="admin-stat-icon purple">
                        <Megaphone size={22} />
                      </div>
                      <span>Announcements</span>
                      <h2>Manage</h2>
                      <button
                        className="admin-text-button"
                        onClick={() => changeTab("announcements")}
                      >
                        Open announcements
                      </button>
                    </div>
                  </div>
                </>
              )}

              {/* ALL USERS */}
              {activeTab === "users" && (
                <>
                  <div className="admin-section-heading">
                    <div>
                      <h3>Registered users</h3>
                      <p>View all student and teacher accounts</p>
                    </div>
                  </div>

                  <div className="admin-search">
                    <Search size={19} />
                    <input
                      type="text"
                      placeholder="Search by name, email or role..."
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                    />
                  </div>

                  <div className="admin-table-wrap">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>User</th>
                          <th>Email</th>
                          <th>Role</th>
                          <th>Status</th>
                          <th>Joined</th>
                        </tr>
                      </thead>

                      <tbody>
                        {filteredUsers.map((item) => (
                          <tr key={item.id}>
                            <td>
                              <div className="admin-person">
                                <div className="admin-person-avatar">
                                  {(item.name || "U").charAt(0).toUpperCase()}
                                </div>
                                <strong>{item.name}</strong>
                              </div>
                            </td>
                            <td>{item.email}</td>
                            <td>
                              <span className="admin-role">{item.role}</span>
                            </td>
                            <td>
                              <span className={`admin-status ${item.status || "approved"}`}>
                                {item.status || "approved"}
                              </span>
                            </td>
                            <td>{formatDate(item.created_at)}</td>
                          </tr>
                        ))}

                        {filteredUsers.length === 0 && (
                          <tr>
                            <td colSpan="5" className="admin-no-results">
                              No matching users found.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </>
              )}

              {/* STUDENT DIRECTORY */}
              {activeTab === "students" && (
                <>
                  <div className="admin-section-heading">
                    <div>
                      <h3>Student directory</h3>
                      <p>View student accounts and their learning performance.</p>
                    </div>
                  </div>

                  <div className="admin-stats-grid">
                    <div className="admin-stat-card">
                      <div className="admin-stat-icon purple">
                        <Users size={22} />
                      </div>
                      <span>Total students</span>
                      <h2>{studentProfiles.length}</h2>
                      <small>Registered students</small>
                    </div>

                    <div className="admin-stat-card">
                      <div className="admin-stat-icon blue">
                        <BookOpen size={22} />
                      </div>
                      <span>Quiz participants</span>
                      <h2>
                        {studentProfiles.filter(
                          (student) => Number(student.completed_quizzes) > 0
                        ).length}
                      </h2>
                      <small>Students with completed quizzes</small>
                    </div>

                    <div className="admin-stat-card">
                      <div className="admin-stat-icon green">
                        <Trophy size={22} />
                      </div>
                      <span>Average score</span>
                      <h2>
                        {studentProfiles.length
                          ? formatScore(
                              studentProfiles.reduce(
                                (sum, student) =>
                                  sum + (Number(student.average_percentage) || 0),
                                0
                              ) / studentProfiles.length
                            )
                          : "0%"}
                      </h2>
                      <small>Across student averages</small>
                    </div>

                    <div className="admin-stat-card">
                      <div className="admin-stat-icon orange">
                        <Activity size={22} />
                      </div>
                      <span>Search results</span>
                      <h2>{filteredStudents.length}</h2>
                      <small>Matching students</small>
                    </div>
                  </div>

                  <div className="admin-search">
                    <Search size={19} />
                    <input
                      type="text"
                      placeholder="Search students by name or email..."
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                    />
                  </div>

                  <div className="admin-table-wrap">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Student</th>
                          <th>Email</th>
                          <th>Quizzes completed</th>
                          <th>Average score</th>
                          <th>Best score</th>
                          <th>Joined</th>
                          <th>Profile</th>
                        </tr>
                      </thead>

                      <tbody>
                        {filteredStudents.map((student) => (
                          <tr key={student.id}>
                            <td>
                              <div className="admin-person">
                                <div className="admin-person-avatar">
                                  {(student.name || "S").charAt(0).toUpperCase()}
                                </div>
                                <strong>{student.name}</strong>
                              </div>
                            </td>
                            <td>{student.email}</td>
                            <td>{student.completed_quizzes || 0}</td>
                            <td>{formatScore(student.average_percentage)}</td>
                            <td>{formatScore(student.best_percentage)}</td>
                            <td>{formatDate(student.created_at)}</td>
                            <td>
                              <button
                                className="admin-text-button"
                                onClick={() => fetchStudentProfile(student.id)}
                              >
                                <Eye size={15} /> View profile
                              </button>
                            </td>
                          </tr>
                        ))}

                        {filteredStudents.length === 0 && (
                          <tr>
                            <td colSpan="7" className="admin-no-results">
                              No matching students found.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </>
              )}

              {/* STUDENT PROFILE */}
              {activeTab === "student-profile" && (
                <>
                  <button
                    className="admin-text-button"
                    onClick={() => {
                      setActiveTab("students");
                      setSelectedStudent(null);
                    }}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 7,
                      marginTop: 25
                    }}
                  >
                    <ArrowLeft size={17} />
                    Back to student directory
                  </button>

                  {studentLoading ? (
                    <div className="admin-loading">
                      <RefreshCw size={25} className="spinning" />
                      <p>Loading student profile...</p>
                    </div>
                  ) : selectedStudent ? (
                    <>
                      <div className="admin-teacher-card" style={{ marginTop: 22 }}>
                        <div className="admin-person">
                          <div
                            className="admin-teacher-avatar"
                            style={{ width: 65, height: 65, fontSize: 24 }}
                          >
                            {(selectedStudent.name || "S").charAt(0).toUpperCase()}
                          </div>

                          <div>
                            <h3 style={{ margin: 0, fontSize: 20 }}>
                              {selectedStudent.name}
                            </h3>
                            <p style={{ marginTop: 6 }}>Student account</p>
                          </div>
                        </div>

                        <div className="admin-teacher-date">
                          <Mail size={16} /> {selectedStudent.email}
                        </div>

                        <div className="admin-teacher-date">
                          <CalendarDays size={16} />
                          Joined {formatDate(selectedStudent.created_at)}
                        </div>

                        <div className="admin-teacher-date">
                          <ShieldCheck size={16} />
                          Status: {selectedStudent.status || "approved"}
                        </div>
                      </div>

                      <div className="admin-section-heading">
                        <div>
                          <h3>Learning performance</h3>
                          <p>Summary of completed quiz attempts</p>
                        </div>
                      </div>

                      <div className="admin-stats-grid">
                        <div className="admin-stat-card">
                          <div className="admin-stat-icon purple">
                            <BookOpen size={22} />
                          </div>
                          <span>Completed quizzes</span>
                          <h2>{selectedStudent.completed_quizzes || 0}</h2>
                          <small>Total completed attempts</small>
                        </div>

                        <div className="admin-stat-card">
                          <div className="admin-stat-icon blue">
                            <BarChart3 size={22} />
                          </div>
                          <span>Average score</span>
                          <h2>{formatScore(profileAverage)}</h2>
                          <small>Average performance</small>
                        </div>

                        <div className="admin-stat-card">
                          <div className="admin-stat-icon green">
                            <Trophy size={22} />
                          </div>
                          <span>Best score</span>
                          <h2>{formatScore(selectedStudent.best_percentage)}</h2>
                          <small>Highest quiz percentage</small>
                        </div>

                        <div className="admin-stat-card">
                          <div className="admin-stat-icon orange">
                            <Target size={22} />
                          </div>
                          <span>Recorded attempts</span>
                          <h2>{studentAttempts.length}</h2>
                          <small>All quiz attempts</small>
                        </div>
                      </div>

                      <div className="admin-section-heading">
                        <div>
                          <h3>Quiz history</h3>
                          <p>Quizzes attempted by this student</p>
                        </div>
                      </div>

                      <div className="admin-table-wrap">
                        <table className="admin-table">
                          <thead>
                            <tr>
                              <th>Quiz</th>
                              <th>Score</th>
                              <th>Percentage</th>
                              <th>Attempt date</th>
                            </tr>
                          </thead>

                          <tbody>
                            {studentAttempts.map((attempt) => (
                              <tr key={attempt.id}>
                                <td>
                                  <strong>{attempt.quiz_title || "Quiz"}</strong>
                                </td>
                                <td>{attempt.score ?? "—"}</td>
                                <td>{formatScore(attempt.percentage)}</td>
                                <td>{formatDate(attempt.created_at)}</td>
                              </tr>
                            ))}

                            {studentAttempts.length === 0 && (
                              <tr>
                                <td colSpan="4" className="admin-no-results">
                                  This student has not attempted any quizzes yet.
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </>
                  ) : (
                    <div className="admin-empty">
                      <UserRound size={30} />
                      <h3>No student selected</h3>
                      <p>Return to the student directory and select a student.</p>
                    </div>
                  )}
                </>
              )}

              {/* TEACHER REQUESTS */}
              {activeTab === "teachers" && (
                <>
                  <div className="admin-section-heading">
                    <div>
                      <h3>Teacher approval requests</h3>
                      <p>
                        Approve registrations before teachers can access their accounts.
                      </p>
                    </div>
                  </div>

                  {pendingTeachers.length === 0 ? (
                    <div className="admin-empty">
                      <CheckCircle2 size={30} />
                      <h3>No pending requests</h3>
                      <p>New teacher registrations will appear here.</p>
                    </div>
                  ) : (
                    <div className="admin-teacher-grid">
                      {pendingTeachers.map((teacher) => (
                        <div className="admin-teacher-card" key={teacher.id}>
                          <div className="admin-teacher-card-top">
                            <div className="admin-teacher-avatar">
                              {(teacher.name || "T").charAt(0).toUpperCase()}
                            </div>
                            <span className="admin-status pending">Pending</span>
                          </div>

                          <h3>{teacher.name}</h3>
                          <p>{teacher.email}</p>

                          <div className="admin-teacher-date">
                            <Clock size={15} />
                            Registered {formatDate(teacher.created_at)}
                          </div>

                          <div className="admin-teacher-actions">
                            <button
                              className="admin-approve-button"
                              disabled={updatingId === teacher.id}
                              onClick={() => updateTeacher(teacher.id, "approved")}
                            >
                              <CheckCircle2 size={16} /> Approve
                            </button>

                            <button
                              className="admin-reject-button"
                              disabled={updatingId === teacher.id}
                              onClick={() => updateTeacher(teacher.id, "rejected")}
                            >
                              <UserX size={16} /> Reject
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}

              {/* ANNOUNCEMENTS */}
              {activeTab === "announcements" && (
                <>
                  <div className="admin-section-heading">
                    <div>
                      <h3>Announcement center</h3>
                      <p>Publish important updates to your QUIZORA community.</p>
                    </div>
                  </div>

                  <div className="admin-stats-grid">
                    <div className="admin-stat-card">
                      <div className="admin-stat-icon purple">
                        <Megaphone size={22} />
                      </div>
                      <span>Total announcements</span>
                      <h2>{announcements.length}</h2>
                      <small>Published notices</small>
                    </div>

                    <div className="admin-stat-card">
                      <div className="admin-stat-icon blue">
                        <Users size={22} />
                      </div>
                      <span>All audience</span>
                      <h2>
                        {announcements.filter((item) => item.audience === "All").length}
                      </h2>
                      <small>Visible to everyone</small>
                    </div>

                    <div className="admin-stat-card">
                      <div className="admin-stat-icon green">
                        <GraduationCap size={22} />
                      </div>
                      <span>Student notices</span>
                      <h2>
                        {announcements.filter((item) => item.audience === "Students").length}
                      </h2>
                      <small>Student audience</small>
                    </div>

                    <div className="admin-stat-card">
                      <div className="admin-stat-icon orange">
                        <UserCheck size={22} />
                      </div>
                      <span>Teacher notices</span>
                      <h2>
                        {announcements.filter((item) => item.audience === "Teachers").length}
                      </h2>
                      <small>Teacher audience</small>
                    </div>
                  </div>

                  <div className="admin-announcement-form">
                    <div className="admin-form-heading">
                      <div className="admin-form-icon">
                        <Plus size={21} />
                      </div>
                      <div>
                        <h3>Create announcement</h3>
                        <p>Share an update with students and teachers.</p>
                      </div>
                    </div>

                    <form onSubmit={createAnnouncement}>
                      <div className="admin-form-group">
                        <label>Announcement title</label>
                        <input
                          type="text"
                          placeholder="Enter announcement title"
                          value={announcementTitle}
                          onChange={(event) => setAnnouncementTitle(event.target.value)}
                          maxLength={200}
                          required
                        />
                      </div>

                      <div className="admin-form-group">
                        <label>Message</label>
                        <textarea
                          placeholder="Write your announcement here..."
                          value={announcementMessage}
                          onChange={(event) => setAnnouncementMessage(event.target.value)}
                          rows={5}
                          required
                        />
                      </div>

                      <div className="admin-form-group">
                        <label>Publish to</label>
                        <select
                          value={announcementAudience}
                          onChange={(event) => setAnnouncementAudience(event.target.value)}
                        >
                          <option value="All">Everyone</option>
                          <option value="Students">Students only</option>
                          <option value="Teachers">Teachers only</option>
                        </select>
                      </div>

                      <button
                        type="submit"
                        className="admin-primary-button"
                        disabled={publishing}
                      >
                        {publishing ? (
                          <RefreshCw size={17} className="spinning" />
                        ) : (
                          <Send size={17} />
                        )}
                        {publishing ? "Publishing..." : "Publish announcement"}
                      </button>
                    </form>
                  </div>

                  <div className="admin-section-heading admin-request-heading">
                    <div>
                      <h3>Published announcements</h3>
                      <p>Previously published notices</p>
                    </div>

                    <button
                      className="admin-text-button"
                      onClick={fetchAnnouncements}
                    >
                      <RefreshCw size={15} /> Refresh list
                    </button>
                  </div>

                  {announcementLoading ? (
                    <div className="admin-loading">
                      <RefreshCw size={24} className="spinning" />
                      <p>Loading announcements...</p>
                    </div>
                  ) : announcements.length === 0 ? (
                    <div className="admin-empty">
                      <Bell size={30} />
                      <h3>No announcements yet</h3>
                      <p>Your published announcements will appear here.</p>
                    </div>
                  ) : (
                    <div className="admin-announcement-list">
                      {announcements.map((announcement) => (
                        <div className="admin-announcement-card" key={announcement.id}>
                          <div className="admin-announcement-top">
                            <div className="admin-announcement-symbol">
                              <Megaphone size={21} />
                            </div>

                            <span className={`admin-audience-badge ${announcement.audience?.toLowerCase()}`}>
                              {announcement.audience}
                            </span>
                          </div>

                          <h3>{announcement.title}</h3>
                          <p className="admin-announcement-message">
                            {announcement.message}
                          </p>

                          <div className="admin-announcement-footer">
                            <span>
                              <CalendarDays size={15} />
                              {formatDateTime(announcement.created_at)}
                            </span>

                            <button
                              className="admin-delete-button"
                              onClick={() => deleteAnnouncement(announcement.id)}
                            >
                              <Trash2 size={15} />
                              Delete
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </section>
      </main>
    </div>
  );
}

export default Admin;
