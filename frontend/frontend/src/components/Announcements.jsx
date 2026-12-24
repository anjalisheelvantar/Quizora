
import { useEffect, useState } from "react";
import { Megaphone, RefreshCw, CalendarDays, Bell } from "lucide-react";
import "./Announcements.css";

const API_URL = "http://localhost:5000/api";

export default function Announcements() {
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchAnnouncements = async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("quizoraToken");

      const response = await fetch(`${API_URL}/announcements`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load announcements");
      }

      setAnnouncements(data.announcements || []);
    } catch (err) {
      setError(err.message || "Failed to load announcements");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnnouncements();
  }, []);

  const formatDate = (date) => {
    if (!date) return "";

    return new Date(date).toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  };

  return (
    <section className="announcement-section">
      <div className="announcement-heading">
        <div className="announcement-heading-icon">
          <Megaphone size={22} />
        </div>

        <div className="announcement-heading-text">
          <h2>Announcements</h2>
          <p>Latest updates and notices from your administration</p>
        </div>

        <button
          className="announcement-refresh"
          onClick={fetchAnnouncements}
          disabled={loading}
          title="Refresh announcements"
        >
          <RefreshCw size={17} className={loading ? "announcement-spin" : ""} />
        </button>
      </div>

      {loading ? (
        <div className="announcement-message">
          Loading announcements...
        </div>
      ) : error ? (
        <div className="announcement-message announcement-error">
          {error}
          <button onClick={fetchAnnouncements}>Try again</button>
        </div>
      ) : announcements.length === 0 ? (
        <div className="announcement-empty">
          <Bell size={30} />
          <h3>No announcements yet</h3>
          <p>New announcements from Admin will appear here.</p>
        </div>
      ) : (
        <div className="announcement-list">
          {announcements.map((item) => (
            <article className="announcement-item" key={item.id}>
              <div className="announcement-item-top">
                <span className="announcement-tag">
                  <Megaphone size={13} />
                  Announcement
                </span>

                <span className="announcement-audience">
                  {item.audience === "all"
                    ? "Everyone"
                    : item.audience}
                </span>
              </div>

              <h3>{item.title}</h3>
              <p className="announcement-content">{item.message}</p>

              <div className="announcement-date">
                <CalendarDays size={14} />
                {formatDate(item.created_at)}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
