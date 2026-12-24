
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  UserRound,
  Mail,
  ShieldCheck,
  GraduationCap,
  LogOut,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Sparkles,
  CircleUserRound,
  Shield,
  Activity,
  RefreshCw,
} from "lucide-react";
import "./Profile.css";

const API_URL = "http://localhost:5000/api";

function Profile() {
  const navigate = useNavigate();

  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("quizoraUser") || "null");
    } catch {
      return null;
    }
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("quizoraToken");

    if (!token) {
      navigate("/");
      return;
    }

    const loadProfile = async () => {
      try {
        setError("");

        const response = await fetch(`${API_URL}/auth/me`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Unable to load profile.");
        }

        const profileUser = data.user || data;

        setUser(profileUser);
        localStorage.setItem(
          "quizoraUser",
          JSON.stringify(profileUser)
        );
      } catch (err) {
        setError(err.message || "Unable to load profile.");
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, [navigate]);

  const goBack = () => {
    if (user?.role === "admin") {
      navigate("/admin");
    } else if (user?.role === "teacher") {
      navigate("/teacher");
    } else {
      navigate("/student");
    }
  };

  const logout = () => {
    localStorage.removeItem("quizoraToken");
    localStorage.removeItem("quizoraUser");
    localStorage.removeItem("quizoraName");
    localStorage.removeItem("quizoraEmail");
    navigate("/");
  };

  const displayName = user?.name || "QUIZORA User";
  const initial = displayName.charAt(0).toUpperCase();
  const status = user?.status || "approved";
  const role = user?.role || "User";
  const isApproved = status.toLowerCase() === "approved";

  if (loading) {
    return (
      <div className="profile-loading-screen">
        <div className="profile-loader">
          <div className="profile-loader-icon">
            <GraduationCap size={30} />
          </div>
          <div className="profile-spinner" />
          <h3>Loading your profile</h3>
          <p>Getting your account information ready...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="profile-page">
      <header className="profile-header">
        <button className="profile-back-btn" onClick={goBack}>
          <ArrowLeft size={18} />
          <span>Back to Dashboard</span>
        </button>
<div className="profile-brand">
  QUIZ<span>ORA</span>
</div>

        <button className="profile-logout-btn" onClick={logout}>
          <LogOut size={17} />
          <span>Logout</span>
        </button>
      </header>

      <main className="profile-main">
        <section className="profile-heading">
          <div>
            <div className="profile-eyebrow">
              <Sparkles size={14} />
              ACCOUNT OVERVIEW
            </div>

            <h1>My Profile</h1>
            <p>
              Manage your account identity and view your personal details.
            </p>
          </div>

          <div className="profile-heading-icon">
            <CircleUserRound size={35} />
          </div>
        </section>

        {error && (
          <div className="profile-error">
            <ShieldCheck size={19} />
            <span>{error}</span>
            <button onClick={() => window.location.reload()}>
              <RefreshCw size={15} />
              Retry
            </button>
          </div>
        )}

        <section className="profile-hero-card">
          <div className="profile-hero-glow" />

          <div className="profile-hero-content">
            <div className="profile-avatar">
              <span>{initial}</span>
              <div className="profile-avatar-status" />
            </div>

            <div className="profile-hero-details">
              <span className="profile-small-label">
                WELCOME TO YOUR ACCOUNT
              </span>

              <h2>{displayName}</h2>

              <p className="profile-hero-email">
                <Mail size={15} />
                {user?.email || "Email not available"}
              </p>

              <div className="profile-badges">
                <span className="profile-role-badge">
                  <GraduationCap size={14} />
                  {role}
                </span>

                <span
                  className={`profile-account-badge ${
                    isApproved ? "approved" : "pending"
                  }`}
                >
                  {isApproved ? (
                    <CheckCircle2 size={14} />
                  ) : (
                    <Clock3 size={14} />
                  )}
                  {status}
                </span>
              </div>
            </div>
          </div>

          <div className="profile-hero-decoration">
            <ShieldCheck size={105} />
          </div>
        </section>

        <section className="profile-section">
          <div className="profile-section-heading">
            <div>
              <span className="profile-section-label">YOUR ACCOUNT</span>
              <h2>Personal Information</h2>
              <p>Your registered account information.</p>
            </div>

            <div className="profile-section-icon">
              <UserRound size={21} />
            </div>
          </div>

          <div className="profile-info-grid">
            <div className="profile-info-card">
              <div className="profile-info-icon purple">
                <UserRound size={21} />
              </div>

              <div className="profile-info-content">
                <span>Full Name</span>
                <strong>{user?.name || "Not available"}</strong>
              </div>
            </div>

            <div className="profile-info-card">
              <div className="profile-info-icon blue">
                <Mail size={21} />
              </div>

              <div className="profile-info-content">
                <span>Email Address</span>
                <strong>{user?.email || "Not available"}</strong>
              </div>
            </div>

            <div className="profile-info-card">
              <div className="profile-info-icon orange">
                <GraduationCap size={21} />
              </div>

              <div className="profile-info-content">
                <span>Account Role</span>
                <strong className="capitalize">{role}</strong>
              </div>
            </div>

            <div className="profile-info-card">
              <div className="profile-info-icon green">
                <CalendarDays size={21} />
              </div>

              <div className="profile-info-content">
                <span>Account Status</span>
                <strong className="capitalize">{status}</strong>
              </div>
            </div>
          </div>
        </section>

        <section className="profile-security-card">
          <div className="profile-security-icon">
            <Shield size={25} />
          </div>

          <div className="profile-security-content">
            <span>ACCOUNT SECURITY</span>
            <h3>
              {isApproved ? "Your account is active" : "Account approval pending"}
            </h3>
            <p>
              {isApproved
                ? "Your QUIZORA account is active. You can access the features available for your account role."
                : "Your account access may be limited until the approval process is complete."}
            </p>
          </div>

          <div className="profile-security-status">
            {isApproved ? (
              <CheckCircle2 size={23} />
            ) : (
              <Clock3 size={23} />
            )}
          </div>
        </section>

        <section className="profile-account-summary">
          <div className="profile-summary-item">
            <div className="profile-summary-icon">
              <CircleUserRound size={20} />
            </div>
            <div>
              <span>Account Type</span>
              <strong className="capitalize">{role}</strong>
            </div>
          </div>

          <div className="profile-summary-divider" />

          <div className="profile-summary-item">
            <div className="profile-summary-icon">
              <Activity size={20} />
            </div>
            <div>
              <span>Account Access</span>
              <strong>{isApproved ? "Active" : "Pending"}</strong>
            </div>
          </div>
        </section>

        <footer className="profile-footer">
<div className="profile-footer-brand">
  QUIZ<span>ORA</span>
</div>
          <p>Learn, practice and grow.</p>
          <span>© 2026 QUIZORA. All rights reserved.</span>
        </footer>
      </main>
    </div>
  );
}

export default Profile;
