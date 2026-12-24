
import { useEffect, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  BookOpen,
  LayoutDashboard,
  FileQuestion,
  ChartNoAxesColumnIncreasing,
  Award,
  UserRound,
  Swords,
  Sparkles,
  CalendarDays,
  ClipboardList,
  Trophy,
  Menu,
  X,
  LogOut,
} from "lucide-react";
import "./StudentLayout.css";

const menuItems = [
  { label: "Dashboard", path: "/student", icon: LayoutDashboard },
  { label: "My Quizzes", path: "/my-quizzes", icon: BookOpen },
  { label: "My Results", path: "/results", icon: ChartNoAxesColumnIncreasing },
  { label: "Achievements", path: "/achievements", icon: Award },
  { label: "My Profile", path: "/profile", icon: UserRound },
  { label: "Challenge a Friend", path: "/challenges", icon: Swords },
  { label: "AI Doubt Solver", path: "/doubt-solver", icon: Sparkles },
  { label: "Study Planner", path: "/study-planner", icon: CalendarDays },
  { label: "Assignments", path: "/student-assignments", icon: ClipboardList },
  { label: "Leaderboard", path: "/leaderboard", icon: Trophy },
];

function StudentLayout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const user = JSON.parse(localStorage.getItem("quizoraUser") || "{}");
  const userName = user.name || localStorage.getItem("name") || "Student";

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    localStorage.removeItem("quizoraToken");
    localStorage.removeItem("quizoraUser");
    localStorage.removeItem("name");
    localStorage.removeItem("email");
    navigate("/");
  };

  return (
    <div className="student-shell">
      {sidebarOpen && (
        <button
          type="button"
          className="student-shell-overlay"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close navigation menu"
        />
      )}

      <aside
        className={`student-shell-sidebar ${
          sidebarOpen ? "open" : ""
        }`}
      >
        <div className="student-shell-brand">
          <div className="student-shell-brand-icon">
            <BookOpen size={23} />
          </div>

          <span>
            QUIZ<span>ORA</span>
          </span>

          <button
            type="button"
            className="student-shell-close"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close menu"
          >
            <X size={21} />
          </button>
        </div>

        <div className="student-shell-section-label">
          MAIN MENU
        </div>

        <nav className="student-shell-nav">
          {menuItems.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === "/student"}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `student-shell-nav-item ${isActive ? "active" : ""}`
                }
              >
                <Icon size={19} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="student-shell-bottom">
          <div className="student-shell-help">
            <div className="student-shell-help-icon">
              <Sparkles size={18} />
            </div>
            <strong>Keep Learning!</strong>
            <p>Every quiz brings you one step closer to your goals.</p>
          </div>

          <button
            type="button"
            className="student-shell-logout"
            onClick={handleLogout}
          >
            <LogOut size={19} />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      <main className="student-shell-main">
        <header className="student-shell-topbar">
          <div className="student-shell-topbar-left">
            <button
              type="button"
              className="student-shell-menu-button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={sidebarOpen}
            >
              <Menu size={25} />
            </button>

            <div>
              <span className="student-shell-breadcrumb">
                QUIZORA / STUDENT
              </span>
              <strong>
                {menuItems.find(
                  (item) => item.path === location.pathname
                )?.label || "Learning"}
              </strong>
            </div>
          </div>

          <div className="student-shell-user">
            <div className="student-shell-avatar">
              {userName.charAt(0).toUpperCase()}
            </div>
            <div className="student-shell-user-info">
              <strong>{userName}</strong>
              <span>Student</span>
            </div>
          </div>
        </header>

        <div className="student-shell-page">
          {children}
        </div>
      </main>
    </div>
  );
}

export default StudentLayout;
