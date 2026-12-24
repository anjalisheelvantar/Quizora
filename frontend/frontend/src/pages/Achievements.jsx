
import { useEffect, useState } from "react";
import {
  Award,
  Trophy,
  Crown,
  Flame,
  Footprints,
  Lock,
  Sparkles,
  Target,
  ArrowLeft,
  RefreshCw,
  Star,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import "./Achievements.css";

const API_URL = "http://localhost:5000/api";

const iconMap = {
  footprints: Footprints,
  trophy: Trophy,
  crown: Crown,
  flame: Flame,
};

function Achievements() {
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchAchievements = async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("quizoraToken");

      if (!token) {
        navigate("/");
        return;
      }

      const response = await fetch(`${API_URL}/student/achievements`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to load achievements.");
      }

      setData(result);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAchievements();
  }, []);

  if (loading) {
    return (
      <div className="achievements-loading">
        <div className="achievement-spinner"></div>
        <p>Loading your achievements...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="achievements-error">
        <Award size={42} />
        <h2>Couldn't load achievements</h2>
        <p>{error}</p>
        <button onClick={fetchAchievements}>
          <RefreshCw size={16} /> Try Again
        </button>
      </div>
    );
  }

  const badges = data?.achievements || [];
  const earnedCount = badges.filter(
    (badge) => Number(badge.earned) === 1
  ).length;

  const progress =
    badges.length > 0 ? (earnedCount / badges.length) * 100 : 0;

  return (
    <div className="achievements-page">
      <div className="achievements-header">
        <button
          className="achievement-back"
          onClick={() => navigate("/student")}
        >
          <ArrowLeft size={18} />
          Back to Dashboard
        </button>

        <div className="achievement-heading">
          <div className="achievement-heading-icon">
            <Award size={28} />
          </div>

          <div>
            <h1>Achievements</h1>
            <p>Every quiz you complete brings you one step forward.</p>
          </div>
        </div>
      </div>

      <div className="achievement-stats">
        <div className="achievement-stat-card points-card">
          <div className="stat-icon">
            <Star size={22} />
          </div>
          <div>
            <span>Total Points</span>
            <h2>{data?.totalPoints ?? 0}</h2>
          </div>
        </div>

        <div className="achievement-stat-card">
          <div className="stat-icon">
            <Award size={22} />
          </div>
          <div>
            <span>Badges Earned</span>
            <h2>
              {earnedCount} / {badges.length}
            </h2>
          </div>
        </div>

        <div className="achievement-stat-card">
          <div className="stat-icon">
            <Target size={22} />
          </div>
          <div>
            <span>Quizzes Completed</span>
            <h2>{data?.completedQuizzes ?? 0}</h2>
          </div>
        </div>

        <div className="achievement-stat-card">
          <div className="stat-icon">
            <Trophy size={22} />
          </div>
          <div>
            <span>Best Score</span>
            <h2>{data?.bestScore ?? 0}%</h2>
          </div>
        </div>
      </div>

      <section className="achievement-progress-section">
        <div className="achievement-progress-top">
          <div>
            <h2>Your Achievement Journey</h2>
            <p>Keep learning and unlock every badge!</p>
          </div>

          <strong>{Math.round(progress)}%</strong>
        </div>

        <div className="achievement-progress-track">
          <div
            className="achievement-progress-fill"
            style={{ width: `${progress}%` }}
          ></div>
        </div>

        <span className="achievement-progress-caption">
          {earnedCount} of {badges.length} achievements unlocked
        </span>
      </section>

      <section className="achievement-badges-section">
        <div className="achievement-section-heading">
          <div>
            <h2>Your Badges</h2>
            <p>Earn rewards by reaching learning milestones.</p>
          </div>

          <span className="badge-count">
            {earnedCount} Unlocked
          </span>
        </div>

        <div className="achievement-grid">
          {badges.map((badge) => {
            const Icon = iconMap[badge.icon] || Sparkles;
            const earned = Number(badge.earned) === 1;

            return (
              <div
                className={`achievement-badge-card ${
                  earned ? "earned" : "locked"
                }`}
                key={badge.id}
              >
                <div className="badge-icon-wrapper">
                  {earned ? (
                    <Icon size={32} />
                  ) : (
                    <Lock size={29} />
                  )}
                </div>

                <div className="badge-status">
                  {earned ? (
                    <>
                      <Sparkles size={13} /> Earned
                    </>
                  ) : (
                    <>
                      <Lock size={12} /> Locked
                    </>
                  )}
                </div>

                <h3>{badge.title}</h3>
                <p>{badge.description}</p>

                <div className="badge-points">
                  <Star size={15} />
                  {badge.points} Points
                </div>

                {earned && badge.earned_at && (
                  <span className="badge-earned-date">
                    Earned on{" "}
                    {new Date(badge.earned_at).toLocaleDateString()}
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {badges.length === 0 && (
          <div className="no-achievements">
            <Award size={42} />
            <h3>No achievements available yet</h3>
            <p>Complete quizzes to start your achievement journey.</p>
          </div>
        )}
      </section>

      <div className="achievement-motivation">
        <div>
          <Sparkles size={22} />
        </div>
        <section>
          <h3>Keep going. Your next badge is waiting!</h3>
          <p>
            Stay consistent, challenge yourself, and celebrate every
            learning milestone.
          </p>
        </section>
      </div>
    </div>
  );
}

export default Achievements;
