
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  BookOpen,
  GraduationCap,
  ShieldCheck,
  Eye,
  EyeOff,
  Mail,
  Lock,
  UserRound,
  Sparkles,
  BrainCircuit,
  Trophy,
  ArrowRight,
  ShieldCheck as SecurityIcon
} from "lucide-react";
import "./App.css";

const API_URL = "http://localhost:5000/api";

function App() {
  const navigate = useNavigate();

  const [mode, setMode] = useState("login");
  const [role, setRole] = useState("student");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const [message, setMessage] = useState({
    type: "",
    text: ""
  });

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: ""
  });

  const isAdmin = mode === "admin";
  const isRegister = mode === "register";

  const updateField = (e) => {
    setForm((previous) => ({
      ...previous,
      [e.target.name]: e.target.value
    }));
  };

  const switchMode = (newMode) => {
    setMode(newMode);
    setMessage({ type: "", text: "" });
    setShowPassword(false);
    setForm({
      name: "",
      email: "",
      password: ""
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setMessage({ type: "", text: "" });

    if (isRegister && !form.name.trim()) {
      setMessage({
        type: "error",
        text: "Please enter your full name."
      });
      return;
    }

    setLoading(true);

    try {
      const endpoint = isRegister
        ? `${API_URL}/register`
        : `${API_URL}/login`;

      const requestBody = isRegister
        ? {
            name: form.name.trim(),
            email: form.email.trim(),
            password: form.password,
            role
          }
        : {
            email: form.email.trim(),
            password: form.password
          };

      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(requestBody)
      });

      const data = await response.json();

      if (!response.ok || data.success === false) {
        throw new Error(data.message || "Something went wrong.");
      }

      if (isRegister) {
        setMessage({
          type: "success",
          text:
            role === "teacher"
              ? "Registration successful! Your account is waiting for admin approval."
              : "Account created successfully! Please sign in."
        });

        setForm({
          name: "",
          email: "",
          password: ""
        });

        return;
      }

      const user = data.user;
      const token = data.token;

      if (!user || !token) {
        throw new Error("Invalid login response from server.");
      }

      if (isAdmin && user.role !== "admin") {
        throw new Error("This account is not an administrator account.");
      }

      if (!isAdmin && user.role === "admin") {
        throw new Error("Please use Admin Login for this account.");
      }

      if (user.status === "pending") {
        throw new Error("Your account is waiting for admin approval.");
      }

      if (user.status === "rejected") {
        throw new Error("Your account has been rejected by the administrator.");
      }

      localStorage.setItem("quizoraToken", token);
      localStorage.setItem("quizoraUser", JSON.stringify(user));
      localStorage.setItem("name", user.name || "");
      localStorage.setItem("email", user.email || "");

      if (user.role === "admin") {
        navigate("/admin");
      } else if (user.role === "teacher") {
        navigate("/teacher");
      } else {
        navigate("/student");
      }
    } catch (error) {
      setMessage({
        type: "error",
        text: error.message || "Unable to connect to the server."
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-glow auth-glow-one"></div>
      <div className="auth-glow auth-glow-two"></div>
      <div className="auth-grid"></div>

      {/* HEADER */}
      <header className="auth-header">
        <div className="auth-brand">
          <div className="auth-brand-icon">
            <BookOpen size={25} />
          </div>

          <div>
            <h2>QUIZORA</h2>
            <span>Learn. Practice. Achieve.</span>
          </div>
        </div>

        <div className="auth-header-right">
          <span className="online-dot"></span>
          Smart Learning Platform
        </div>
      </header>

      {/* MAIN */}
      <main className="auth-main">

        {/* LEFT CONTENT */}
        <section className="auth-intro">
          <div className="intro-label">
            <Sparkles size={15} />
            THE FUTURE OF LEARNING
          </div>

          <h1>
            Unlock Your
            <br />
            <span>Learning Potential.</span>
          </h1>

          <p className="intro-description">
            A smarter way to learn, practice and grow.
            Test your knowledge, track your performance
            and achieve more with QUIZORA.
          </p>

          <div className="intro-features">
            <div className="intro-feature">
              <div className="feature-icon purple">
                <BrainCircuit size={21} />
              </div>
              <div>
                <h4>AI-Powered Learning</h4>
                <p>Get smarter learning assistance.</p>
              </div>
            </div>

            <div className="intro-feature">
              <div className="feature-icon blue">
                <Trophy size={21} />
              </div>
              <div>
                <h4>Track Your Progress</h4>
                <p>Monitor your achievements.</p>
              </div>
            </div>

            <div className="intro-feature">
              <div className="feature-icon green">
                <GraduationCap size={21} />
              </div>
              <div>
                <h4>Learn Without Limits</h4>
                <p>Practice and improve every day.</p>
              </div>
            </div>
          </div>

          

          <div className="intro-bottom">
            <div className="intro-line"></div>
            <span>YOUR JOURNEY. YOUR SUCCESS.</span>
          </div>
        </section>

        {/* AUTH CARD */}
        <section className="auth-card">

          <div className="card-top-line"></div>

          <div className="auth-card-heading">
            <div className={`auth-card-icon ${isAdmin ? "admin-icon" : ""}`}>
              {isAdmin ? (
                <ShieldCheck size={27} />
              ) : (
                <BookOpen size={27} />
              )}
            </div>

            <h2>
              {isRegister
                ? "Create Your Account"
                : isAdmin
                ? "Admin Portal"
                : "Welcome Back!"}
            </h2>

            <p>
              {isRegister
                ? "Start your learning journey with us."
                : isAdmin
                ? "Sign in to your administrator account."
                : "Enter your details to continue."}
            </p>
          </div>

          {/* TABS */}
          <div className="auth-tabs">
            <button
              type="button"
              className={mode === "login" ? "active" : ""}
              onClick={() => switchMode("login")}
            >
              <UserRound size={16} />
              <span>Login</span>
            </button>

            <button
              type="button"
              className={mode === "register" ? "active" : ""}
              onClick={() => switchMode("register")}
            >
              <GraduationCap size={16} />
              <span>Register</span>
            </button>

            <button
              type="button"
              className={mode === "admin" ? "active admin-active" : ""}
              onClick={() => switchMode("admin")}
            >
              <ShieldCheck size={16} />
              <span>Admin</span>
            </button>
          </div>

          {/* ADMIN INFORMATION */}
          {isAdmin && (
            <div className="admin-notice">
              <ShieldCheck size={17} />
              <span>Restricted access for authorized administrators.</span>
            </div>
          )}

          {/* FORM */}
          <form className="auth-form" onSubmit={handleSubmit}>

            {isRegister && (
              <>
                <label>Full Name</label>

                <div className="auth-input-wrapper">
                  <UserRound size={18} />

                  <input
                    type="text"
                    name="name"
                    placeholder="Enter your full name"
                    value={form.name}
                    onChange={updateField}
                    required
                  />
                </div>

                <label>Account Type</label>

                <div className="role-selector">
                  <button
                    type="button"
                    className={`role-option ${
                      role === "student" ? "selected" : ""
                    }`}
                    onClick={() => setRole("student")}
                  >
                    <GraduationCap size={20} />
                    Student
                  </button>

                  <button
                    type="button"
                    className={`role-option ${
                      role === "teacher" ? "selected" : ""
                    }`}
                    onClick={() => setRole("teacher")}
                  >
                    <BookOpen size={20} />
                    Teacher
                  </button>
                </div>

                {role === "teacher" && (
                  <p className="teacher-note">
                    Teacher accounts require administrator approval.
                  </p>
                )}
              </>
            )}

            <label>Email Address</label>

            <div className="auth-input-wrapper">
              <Mail size={18} />

              <input
                type="email"
                name="email"
                placeholder="Enter your email address"
                value={form.email}
                onChange={updateField}
                required
              />
            </div>

            <label>Password</label>

            <div className="auth-input-wrapper">
              <Lock size={18} />

              <input
                type={showPassword ? "text" : "password"}
                name="password"
                placeholder="Enter your password"
                value={form.password}
                onChange={updateField}
                required
              />

              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
                aria-label="Toggle password visibility"
              >
                {showPassword ? (
                  <EyeOff size={18} />
                ) : (
                  <Eye size={18} />
                )}
              </button>
            </div>

            {message.text && (
              <div className={`auth-message ${message.type}`}>
                {message.text}
              </div>
            )}

            <button
              type="submit"
              className={`auth-submit ${isAdmin ? "admin-submit" : ""}`}
              disabled={loading}
            >
              {loading
                ? "Please wait..."
                : isRegister
                ? "Create Account"
                : isAdmin
                ? "Login as Administrator"
                : "Sign In"}

              {!loading && <ArrowRight size={18} />}
            </button>
          </form>

          {/* BOTTOM LINKS */}
          {mode === "login" && (
            <div className="auth-switch">
              New to QUIZORA?
              <button onClick={() => switchMode("register")}>
                Create an account
              </button>
            </div>
          )}

          {isRegister && (
            <div className="auth-switch">
              Already have an account?
              <button onClick={() => switchMode("login")}>
                Sign in
              </button>
            </div>
          )}

          {isAdmin && (
            <div className="auth-switch">
              Not an administrator?
              <button onClick={() => switchMode("login")}>
                User Login
              </button>
            </div>
          )}

          <div className="auth-security">
            <SecurityIcon size={16} />
            Secure and protected account access
          </div>
        </section>
      </main>

      <footer className="auth-footer">
        <span>© {new Date().getFullYear()} QUIZORA</span>
        <span>Designed for smarter learning.</span>
      </footer>
    </div>
  );
}

export default App;
