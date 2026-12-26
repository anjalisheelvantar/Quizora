
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const mysql = require("mysql2/promise");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const multer = require("multer");
const path = require("path");
const fs = require("fs");


const app = express();
// Assignment PDF upload configuration

const assignmentUploadDir = path.join(
  __dirname,
  "uploads",
  "assignments"
);

if (!fs.existsSync(assignmentUploadDir)) {
  fs.mkdirSync(assignmentUploadDir, { recursive: true });
}

const assignmentStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, assignmentUploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueName =
      `assignment-${Date.now()}-${Math.round(Math.random() * 1e9)}.pdf`;

    cb(null, uniqueName);
  }
});

const assignmentPdfUpload = multer({
  storage: assignmentStorage,
  limits: {
    fileSize: 15 * 1024 * 1024
  },
  fileFilter: (req, file, cb) => {
    if (
      file.mimetype !== "application/pdf" ||
      path.extname(file.originalname).toLowerCase() !== ".pdf"
    ) {
      return cb(new Error("Only PDF files are allowed."));
    }

    cb(null, true);
  }
});

const submissionUploadDir = path.join(
  __dirname,
  "uploads",
  "submissions"
);

if (!fs.existsSync(submissionUploadDir)) {
  fs.mkdirSync(submissionUploadDir, { recursive: true });
}

const submissionStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, submissionUploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueName =
      `answer-${Date.now()}-${Math.round(Math.random() * 1e9)}.pdf`;

    cb(null, uniqueName);
  }
});

const submissionPdfUpload = multer({
  storage: submissionStorage,
  limits: { fileSize: 15 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (
      file.mimetype !== "application/pdf" ||
      path.extname(file.originalname).toLowerCase() !== ".pdf"
    ) {
      return cb(new Error("Only PDF files are allowed."));
    }

    cb(null, true);
  }
});

app.use(
  "/uploads/submissions",
  express.static(submissionUploadDir)
);


app.use(
  "/uploads/assignments",
  express.static(assignmentUploadDir)
);


const allowedOrigins = [
  "http://localhost:5173",
  "http://localhost:4173",
  "https://quizora-ten-beta.vercel.app",
  "https://quizora-q5gd4tszg-anjali-s-n-s-projects.vercel.app"
];

app.use(cors({
  origin: function (origin, callback) {
    const isVercelPreview =
      origin &&
      /^https:\/\/quizora-[a-z0-9-]+-anjali-s-n-s-projects\.vercel\.app$/.test(origin);

    if (
      !origin ||
      allowedOrigins.includes(origin) ||
      isVercelPreview
    ) {
      callback(null, true);
    } else {
      callback(new Error("Not allowed by CORS"));
    }
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"]
}));


app.use(express.json({ limit: "100mb" }));
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET || JWT_SECRET === "replace_this_with_a_long_random_secret") {
  console.error("Please set a private JWT_SECRET in your .env file.");
  process.exit(1);
}
const db = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,

  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,

  ssl: {
    rejectUnauthorized: false
  }
});

// ==========================================
// AUTHENTICATION AND COMMON HELPERS
// ==========================================

function createToken(user) {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      role: user.role
    },
    JWT_SECRET,
    { expiresIn: "7d" }
  );
}

function publicUser(user) {
  return {
    id: user.id,
    name: user.name || user.email.split("@")[0],
    email: user.email,
    role: user.role,
    status: user.status || "approved"
  };
}

function authenticateToken(req, res, next) {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Authentication required."
    });
  }

  jwt.verify(token, JWT_SECRET, async (error, decoded) => {
    if (error) {
      return res.status(403).json({
        success: false,
        message: "Invalid or expired token."
      });
    }

    try {
      const [rows] = await db.execute(
        "SELECT id, email, role, status, name FROM users WHERE id = ?",
        [decoded.id]
      );

      if (rows.length === 0) {
        return res.status(401).json({
          success: false,
          message: "User account not found."
        });
      }

      req.user = rows[0];
      next();
    } catch (dbError) {
      console.error("Authentication error:", dbError);

      res.status(500).json({
        success: false,
        message: "Authentication failed."
      });
    }
  });
}

function requireAdmin(req, res, next) {
  if (req.user.role !== "admin") {
    return res.status(403).json({
      success: false,
      message: "Admin access required."
    });
  }

  next();
}

function requireTeacher(req, res, next) {
  if (req.user.role !== "teacher" || req.user.status !== "approved") {
    return res.status(403).json({
      success: false,
      message: "Approved teacher access required."
    });
  }

  next();
}

function validId(value) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

// Create a notification for a user

// Create a notification for a user
async function createNotification(
  userId,
  type,
  title,
  message,
  link = null
) {
  try {
    await db.execute(
      `INSERT INTO notifications
       (user_id, type, title, message, link)
       VALUES (?, ?, ?, ?, ?)`,
      [userId, type, title, message, link]
    );
  } catch (error) {
    console.error("Notification creation error:", error.message);
  }
}

// Automatically send Study Planner reminders
async function sendStudyTaskReminders() {
  try {
    const [tasks] = await db.execute(`
      SELECT
        id,
        user_id,
        title,
        due_date,
        CASE
          WHEN DATE(due_date) = CURDATE() THEN 'due_today'
          ELSE 'overdue'
        END AS reminder_type
      FROM study_tasks
      WHERE status = 'Pending'
        AND DATE(due_date) <= CURDATE()
    `);

    for (const task of tasks) {
      const connection = await db.getConnection();

      try {
        await connection.beginTransaction();

        const [existing] = await connection.execute(
          `SELECT id
           FROM study_task_notification_logs
           WHERE task_id = ?
             AND notification_type = ?
             AND notification_date = CURDATE()
           FOR UPDATE`,
          [task.id, task.reminder_type]
        );

        if (existing.length > 0) {
          await connection.commit();
          continue;
        }

        const isDueToday = task.reminder_type === "due_today";

        const title = isDueToday
          ? "Study Task Due Today"
          : "Study Task Overdue";

        const message = isDueToday
          ? `Your study task "${task.title}" is due today. Open your Study Planner to complete it.`
          : `Your study task "${task.title}" is overdue. Please check your Study Planner.`;

        await connection.execute(
          `INSERT INTO notifications
           (user_id, type, title, message, link)
           VALUES (?, ?, ?, ?, ?)`,
          [
            task.user_id,
            "study_reminder",
            title,
            message,
            "/study-planner"
          ]
        );

        await connection.execute(
          `INSERT INTO study_task_notification_logs
           (task_id, user_id, notification_type, notification_date)
           VALUES (?, ?, ?, CURDATE())`,
          [
            task.id,
            task.user_id,
            task.reminder_type
          ]
        );

        await connection.commit();

      } catch (error) {
        await connection.rollback();
        console.error("Study reminder error:", error.message);
      } finally {
        connection.release();
      }
    }

    console.log(
      `Study Planner reminders checked: ${tasks.length} pending task(s).`
    );

  } catch (error) {
    console.error(
      "Study Planner reminder check failed:",
      error.message
    );
  }
}


// Add a column only when it does not already exist.
async function ensureColumn(columnName, definition) {
  const [columns] = await db.execute(
    `SELECT COLUMN_NAME
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'users'
       AND COLUMN_NAME = ?`,
    [columnName]
  );

  if (columns.length === 0) {
    await db.query(
      `ALTER TABLE users ADD COLUMN ${columnName} ${definition}`
    );

    console.log(`Added users.${columnName}`);
  }
}

// ==========================================
// DATABASE PREPARATION
// ==========================================


async function prepareDatabase() {
  await db.query(`
    CREATE TABLE IF NOT EXISTS users (
      id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
      email VARCHAR(100) NOT NULL UNIQUE,
      password VARCHAR(100) NOT NULL,
      role VARCHAR(20) NOT NULL DEFAULT 'student'
    )
  `);

  await ensureColumn("name", "VARCHAR(100) NULL");

  await ensureColumn(
    "status",
    "VARCHAR(20) NOT NULL DEFAULT 'approved'"
  );

  await ensureColumn(
    "created_at",
    "TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP"
  );

  // ACHIEVEMENTS TABLE
  await db.query(`
    CREATE TABLE IF NOT EXISTS achievements (
      id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
      code VARCHAR(50) NOT NULL UNIQUE,
      title VARCHAR(100) NOT NULL,
      description VARCHAR(255) NOT NULL,
      icon VARCHAR(50) NOT NULL,
      points INT NOT NULL DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB
  `);

  // USER ACHIEVEMENTS TABLE
  await db.query(`
    CREATE TABLE IF NOT EXISTS user_achievements (
      id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      achievement_id INT NOT NULL,
      earned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

      UNIQUE KEY unique_user_achievement (
        user_id,
        achievement_id
      ),

      CONSTRAINT fk_user_achievement_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE,

      CONSTRAINT fk_user_achievement_badge
        FOREIGN KEY (achievement_id)
        REFERENCES achievements(id)
        ON DELETE CASCADE
    ) ENGINE=InnoDB
  `);

  // DEFAULT ACHIEVEMENTS
  await db.query(`
    INSERT IGNORE INTO achievements
      (code, title, description, icon, points)
    VALUES
      ('FIRST_STEP', 'First Step',
       'Complete your first quiz.', 'footprints', 10),

      ('PERFECT_SCORE', 'Perfect Score',
       'Score 100% in a quiz.', 'trophy', 25),

      ('QUIZ_MASTER', 'Quiz Master',
       'Complete 10 quizzes.', 'crown', 50),

      ('CONSISTENCY_STAR', 'Consistency Star',
       'Complete quizzes on 5 consecutive days.', 'flame', 30),

      ('WEEK_WARRIOR', 'Week Warrior',
       'Complete quizzes on 7 consecutive days.', 'calendar-check', 50)
  `);

  // STUDY PLANNER TABLE
  await db.query(`
    CREATE TABLE IF NOT EXISTS study_tasks (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      title VARCHAR(255) NOT NULL,
      subject VARCHAR(100) DEFAULT 'General',
      description TEXT,
      due_date DATE NOT NULL,
      priority ENUM('Low', 'Medium', 'High') DEFAULT 'Medium',
      status ENUM('Pending', 'Completed') DEFAULT 'Pending',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_study_tasks_user (user_id),
      INDEX idx_study_tasks_due_date (due_date)
    ) ENGINE=InnoDB
  `);


  // STUDY TASK NOTIFICATION TRACKING
  await db.query(`
    CREATE TABLE IF NOT EXISTS study_task_notification_logs (
      id INT AUTO_INCREMENT PRIMARY KEY,
      task_id INT NOT NULL,
      user_id INT NOT NULL,
      notification_type VARCHAR(30) NOT NULL,
      notification_date DATE NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

      UNIQUE KEY unique_task_reminder (
        task_id,
        notification_type,
        notification_date
      ),

      INDEX idx_reminder_user (user_id)
    ) ENGINE=InnoDB
  `);

  // ADMIN ANNOUNCEMENTS TABLE
  await db.query(`
    CREATE TABLE IF NOT EXISTS announcements (
      id INT AUTO_INCREMENT PRIMARY KEY,
      title VARCHAR(200) NOT NULL,
      message TEXT NOT NULL,
      audience ENUM('All', 'Students', 'Teachers') DEFAULT 'All',
      created_by INT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_announcement_date (created_at)
    ) ENGINE=InnoDB
  `);

  // REPORTS AND SUPPORT TICKETS TABLE
  await db.query(`
    CREATE TABLE IF NOT EXISTS support_tickets (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      subject VARCHAR(200) NOT NULL,
      category VARCHAR(100) DEFAULT 'General',
      description TEXT NOT NULL,
      status ENUM('Open', 'In Progress', 'Resolved')
        DEFAULT 'Open',
      admin_reply TEXT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_ticket_user (user_id),
      INDEX idx_ticket_status (status)
    ) ENGINE=InnoDB
  `);


// ANNOUNCEMENTS TABLE
await db.execute(`
  CREATE TABLE IF NOT EXISTS announcements (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    audience ENUM('all', 'students', 'teachers') DEFAULT 'all',
    created_by INT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )
`);

// SUPPORT TICKETS TABLE
await db.execute(`
  CREATE TABLE IF NOT EXISTS support_tickets (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    subject VARCHAR(200) NOT NULL,
    category VARCHAR(100) DEFAULT 'General',
    message TEXT NOT NULL,
    status ENUM('open', 'in-progress', 'resolved') DEFAULT 'open',
    admin_reply TEXT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  )
`);


  console.log("Announcements database is ready.");
  console.log("Reports and Support database is ready.");


  console.log("QUIZORA database is ready.");
  console.log("Achievement system database is ready.");
  console.log("Study Planner database is ready.");
  console.log("Study Planner reminder database is ready.");
}


// ==========================================
// HEALTH CHECK
// ==========================================

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "QUIZORA backend is running."
  });
});

// ==========================================
// AI QUIZ GENERATOR - OLLAMA
// ==========================================

app.post(
  "/api/teacher/ai-generate",
  authenticateToken,
  async (req, res) => {
    try {
      if (
        req.user.role !== "teacher" &&
        req.user.role !== "admin"
      ) {
        return res.status(403).json({
          success: false,
          message: "Teacher access only."
        });
      }

      const {
        topic,
        difficulty,
        numberOfQuestions
      } = req.body;

      const count = Number(numberOfQuestions);

      if (
        !topic ||
        !topic.trim() ||
        topic.trim().length > 150 ||
        !["easy", "medium", "hard"].includes(difficulty) ||
        !Number.isInteger(count) ||
        count < 1 ||
        count > 10
      ) {
        return res.status(400).json({
          success: false,
          message: "Enter a valid topic, difficulty and question count (1–10)."
        });
      }

      const prompt = `
Generate exactly ${count} multiple-choice quiz questions.

Topic: ${topic.trim()}
Difficulty: ${difficulty}

Return ONLY valid JSON in this exact format:
{
  "questions": [
    {
      "question": "Question text",
      "options": {
        "A": "Option one",
        "B": "Option two",
        "C": "Option three",
        "D": "Option four"
      },
      "correctAnswer": "A",
      "explanation": "Short explanation"
    }
  ]
}

Rules:
- Exactly ${count} questions.
- Four options per question.
- Only one correct answer.
- correctAnswer must be A, B, C or D.
- Do not include markdown or text outside JSON.
`;

      const response = await fetch(
        "http://127.0.0.1:11434/api/chat",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            model: "qwen2.5:1.5b",
            messages: [
              {
                role: "user",
                content: prompt
              }
            ],
            stream: false,
            format: "json",
            options: {
              temperature: 0.3
            }
          }),
          signal: AbortSignal.timeout(120000)
        }
      );

      if (!response.ok) {
        throw new Error("Ollama could not generate questions.");
      }

      const data = await response.json();
      const parsed = JSON.parse(data.message.content);

      if (
        !Array.isArray(parsed.questions) ||
        parsed.questions.length !== count
      ) {
        throw new Error("AI returned an invalid number of questions.");
      }

      const validQuestions = parsed.questions.every((q) => {
        return (
          typeof q.question === "string" &&
          q.question.trim() &&
          q.options &&
          ["A", "B", "C", "D"].every(
            (key) =>
              typeof q.options[key] === "string" &&
              q.options[key].trim()
          ) &&
          ["A", "B", "C", "D"].includes(q.correctAnswer) &&
          typeof q.explanation === "string"
        );
      });

      if (!validQuestions) {
        throw new Error("AI returned invalid question data.");
      }

      res.json({
        success: true,
        questions: parsed.questions
      });
    } catch (error) {
      console.error("AI quiz generation error:", error);

      res.status(500).json({
        success: false,
        message:
          error.name === "TimeoutError"
            ? "AI generation took too long. Please try fewer questions."
            : "Unable to generate questions. Check whether Ollama is running."
      });
    }
  }
);

// ==========================================
// AUTHENTICATION APIs
// ==========================================

async function registerUser(req, res) {
  try {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password || !role) {
      return res.status(400).json({
        success: false,
        message: "Please provide name, email, password and role."
      });
    }

    const cleanName = String(name).trim();
    const cleanEmail = String(email).trim().toLowerCase();

    if (cleanName.length < 2 || cleanName.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Name must be between 2 and 100 characters."
      });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address."
      });
    }

    if (String(password).length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 8 characters."
      });
    }

    if (!["student", "teacher"].includes(role)) {
      return res.status(400).json({
        success: false,
        message: "Only student and teacher registration is allowed."
      });
    }

    const [existingUsers] = await db.execute(
      "SELECT id FROM users WHERE email = ?",
      [cleanEmail]
    );

    if (existingUsers.length > 0) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists."
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const status = role === "teacher" ? "pending" : "approved";

    const [result] = await db.execute(
      `INSERT INTO users
       (name, email, password, role, status)
       VALUES (?, ?, ?, ?, ?)`,
      [cleanName, cleanEmail, hashedPassword, role, status]
    );

    const user = {
      id: result.insertId,
      name: cleanName,
      email: cleanEmail,
      role,
      status
    };

    return res.status(201).json({
      success: true,
      message:
        role === "teacher"
          ? "Teacher registration submitted. Wait for admin approval."
          : "Student account created successfully.",
      user: publicUser(user)
    });
  } catch (error) {
    console.error("Registration error:", error);

    res.status(500).json({
      success: false,
      message: "Registration failed. Please try again."
    });
  }
}

app.post("/api/register", registerUser);
app.post("/api/auth/register", registerUser);

async function loginUser(req, res) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required."
      });
    }

    const cleanEmail = String(email).trim().toLowerCase();

    const [rows] = await db.execute(
      "SELECT * FROM users WHERE email = ?",
      [cleanEmail]
    );

    if (rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password."
      });
    }

    const user = rows[0];
    let passwordMatches = false;

    if (
      typeof user.password === "string" &&
      user.password.startsWith("$2")
    ) {
      passwordMatches = await bcrypt.compare(
        password,
        user.password
      );
    } else {
      passwordMatches = password === user.password;

      if (passwordMatches) {
        const newHash = await bcrypt.hash(password, 12);

        await db.execute(
          "UPDATE users SET password = ? WHERE id = ?",
          [newHash, user.id]
        );
      }
    }

    if (!passwordMatches) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password."
      });
    }

    if (user.status === "pending") {
      return res.status(403).json({
        success: false,
        message: "Your teacher account is waiting for admin approval."
      });
    }

    if (user.status === "rejected") {
      return res.status(403).json({
        success: false,
        message: "Your teacher registration was rejected."
      });
    }

    const token = createToken(user);

    res.json({
      success: true,
      message: "Login successful.",
      token,
      user: publicUser(user)
    });
  } catch (error) {
    console.error("Login error:", error);

    res.status(500).json({
      success: false,
      message: "Login failed. Please try again."
    });
  }
}

app.post("/api/login", loginUser);
app.post("/api/auth/login", loginUser);

app.get("/api/auth/me", authenticateToken, (req, res) => {
  res.json({
    success: true,
    user: publicUser(req.user)
  });
});

// ==========================================
// ADMIN APIs
// ==========================================

app.get(
  "/api/admin/users",
  authenticateToken,
  requireAdmin,
  async (req, res) => {
    try {
      const [users] = await db.execute(
        `SELECT id, name, email, role, status, created_at
         FROM users
         ORDER BY id DESC`
      );

      res.json({
        success: true,
        users
      });
    } catch (error) {
      console.error("User list error:", error);

      res.status(500).json({
        success: false,
        message: "Could not retrieve users."
      });
    }
  }
);

app.get(
  "/api/admin/teachers/pending",
  authenticateToken,
  requireAdmin,
  async (req, res) => {
    try {
      const [teachers] = await db.execute(
        `SELECT id, name, email, role, status, created_at
         FROM users
         WHERE role = 'teacher' AND status = 'pending'
         ORDER BY created_at ASC`
      );

      res.json({
        success: true,
        teachers
      });
    } catch (error) {
      console.error("Pending teachers error:", error);

      res.status(500).json({
        success: false,
        message: "Could not retrieve pending teachers."
      });
    }
  }
);

async function updateTeacherStatus(req, res) {
  try {
    const teacherId = Number(req.params.id);
    const { status } = req.body;

    if (!Number.isInteger(teacherId) || teacherId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid teacher ID."
      });
    }

    if (!["approved", "rejected"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Status must be approved or rejected."
      });
    }

    const [result] = await db.execute(
      `UPDATE users
       SET status = ?
       WHERE id = ? AND role = 'teacher'`,
      [status, teacherId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Teacher account not found."
      });
    }

    res.json({
      success: true,
      message: `Teacher account ${status}.`
    });
  } catch (error) {
    console.error("Teacher status update error:", error);

    res.status(500).json({
      success: false,
      message: "Could not update teacher status."
    });
  }
}

app.patch(
  "/api/admin/teachers/:id/status",
  authenticateToken,
  requireAdmin,
  updateTeacherStatus
);

app.patch(
  "/api/admin/teachers/:id/approve",
  authenticateToken,
  requireAdmin,
  (req, res) => {
    req.body.status = "approved";
    updateTeacherStatus(req, res);
  }
);

app.patch(
  "/api/admin/teachers/:id/reject",
  authenticateToken,
  requireAdmin,
  (req, res) => {
    req.body.status = "rejected";
    updateTeacherStatus(req, res);
  }
);


// ==========================================
// ADMIN - STUDENT PROFILES & PLATFORM INSIGHTS
// ==========================================

// 1. PLATFORM OVERVIEW
app.get(
  "/api/admin/overview",
  authenticateToken,
  requireAdmin,
  async (req, res) => {
    try {
      const [
        [userStats],
        [quizStats],
        [attemptStats]
      ] = await Promise.all([
        db.execute(
          `SELECT
             COUNT(*) AS total_users,
             SUM(role = 'student') AS total_students,
             SUM(role = 'teacher') AS total_teachers,
             SUM(role = 'teacher' AND status = 'pending') AS pending_teachers
           FROM users`
        ),
        db.execute(
          `SELECT COUNT(*) AS total_quizzes
           FROM quizzes`
        ),
        db.execute(
          `SELECT
             COUNT(*) AS total_attempts,
             SUM(status = 'completed') AS completed_attempts,
             ROUND(AVG(
               CASE WHEN status = 'completed' THEN percentage END
             ), 2) AS average_percentage
           FROM quiz_attempts`
        )
      ]);

      res.json({
        success: true,
        overview: {
          totalUsers: Number(userStats[0].total_users || 0),
          totalStudents: Number(userStats[0].total_students || 0),
          totalTeachers: Number(userStats[0].total_teachers || 0),
          pendingTeachers: Number(userStats[0].pending_teachers || 0),
          totalQuizzes: Number(quizStats[0].total_quizzes || 0),
          totalAttempts: Number(attemptStats[0].total_attempts || 0),
          completedAttempts: Number(attemptStats[0].completed_attempts || 0),
          averagePercentage: Number(attemptStats[0].average_percentage || 0)
        }
      });
    } catch (error) {
      console.error("Admin overview error:", error);

      res.status(500).json({
        success: false,
        message: "Could not load platform overview."
      });
    }
  }
);


// 2. ALL STUDENT PROFILES WITH PERFORMANCE SUMMARY
app.get(
  "/api/admin/students",
  authenticateToken,
  requireAdmin,
  async (req, res) => {
    try {
      const [students] = await db.execute(
        `SELECT
           u.id,
           u.name,
           u.email,
           u.status,
           u.created_at,
           COUNT(
             CASE WHEN qa.status = 'completed' THEN qa.id END
           ) AS completed_quizzes,
           ROUND(
             AVG(
               CASE WHEN qa.status = 'completed'
               THEN qa.percentage END
             ), 2
           ) AS average_percentage,
           MAX(
             CASE WHEN qa.status = 'completed'
             THEN qa.percentage END
           ) AS best_percentage,
           MAX(
             CASE WHEN qa.status = 'completed'
             THEN qa.submitted_at END
           ) AS last_activity
         FROM users u
         LEFT JOIN quiz_attempts qa
           ON qa.student_id = u.id
         WHERE u.role = 'student'
         GROUP BY
           u.id, u.name, u.email, u.status, u.created_at
         ORDER BY u.created_at DESC`
      );

      res.json({
        success: true,
        students: students.map((student) => ({
          ...student,
          completed_quizzes: Number(student.completed_quizzes || 0),
          average_percentage: Number(student.average_percentage || 0),
          best_percentage: Number(student.best_percentage || 0)
        }))
      });
    } catch (error) {
      console.error("Admin student list error:", error);

      res.status(500).json({
        success: false,
        message: "Could not retrieve student profiles."
      });
    }
  }
);


// 3. INDIVIDUAL STUDENT PROFILE AND QUIZ HISTORY
app.get(
  "/api/admin/students/:id",
  authenticateToken,
  requireAdmin,
  async (req, res) => {
    try {
      const studentId = validId(req.params.id);

      if (!studentId) {
        return res.status(400).json({
          success: false,
          message: "Invalid student ID."
        });
      }

      const [studentRows] = await db.execute(
        `SELECT
           u.id,
           u.name,
           u.email,
           u.role,
           u.status,
           u.created_at,
           COUNT(
             CASE WHEN qa.status = 'completed' THEN qa.id END
           ) AS completed_quizzes,
           ROUND(
             AVG(
               CASE WHEN qa.status = 'completed'
               THEN qa.percentage END
             ), 2
           ) AS average_percentage,
           MAX(
             CASE WHEN qa.status = 'completed'
             THEN qa.percentage END
           ) AS best_percentage
         FROM users u
         LEFT JOIN quiz_attempts qa
           ON qa.student_id = u.id
         WHERE u.id = ? AND u.role = 'student'
         GROUP BY
           u.id, u.name, u.email, u.role, u.status, u.created_at`,
        [studentId]
      );

      if (studentRows.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Student not found."
        });
      }

const [attempts] = await db.execute(
  `SELECT
      qa.id,
      qa.quiz_id,
      q.title AS quiz_title,
      qa.score,
      qa.percentage,
      COALESCE(qa.submitted_at, qa.started_at) AS created_at
   FROM quiz_attempts qa
   JOIN quizzes q ON q.id = qa.quiz_id
   WHERE qa.student_id = ?
   AND q.teacher_id = ?
   ORDER BY COALESCE(qa.submitted_at, qa.started_at) DESC`,
  [studentId, req.user.id]
);

      const student = studentRows[0];

      res.json({
        success: true,
        student: {
          ...student,
          completed_quizzes: Number(student.completed_quizzes || 0),
          average_percentage: Number(student.average_percentage || 0),
          best_percentage: Number(student.best_percentage || 0)
        },
        attempts
      });
    } catch (error) {
      console.error("Admin student profile error:", error);

      res.status(500).json({
        success: false,
        message: "Could not load student profile."
      });
    }
  }
);


// ==========================================
// TEACHER STUDENT MANAGEMENT & ANALYTICS
// ==========================================

// Get students who attempted this teacher's quizzes

app.get(
  "/api/teacher/students",
  authenticateToken,
  requireTeacher,
  async (req, res) => {
    try {
      const [students] = await db.execute(
        `SELECT
            u.id,
            u.name,
            u.email,
            COUNT(DISTINCT qa.id) AS total_attempts,
            COUNT(DISTINCT qa.quiz_id) AS quizzes_attempted,
            COALESCE(ROUND(AVG(qa.percentage), 2), 0) AS average_percentage,
            COALESCE(MAX(qa.percentage), 0) AS best_percentage,
            MAX(COALESCE(qa.submitted_at, qa.started_at)) AS last_activity
         FROM users u
         LEFT JOIN quiz_attempts qa
            ON qa.student_id = u.id
         LEFT JOIN quizzes q
            ON q.id = qa.quiz_id
            AND q.teacher_id = ?
         WHERE u.role = 'student'
           AND u.status = 'approved'
         GROUP BY u.id, u.name, u.email
         ORDER BY u.name ASC`,
        [req.user.id]
      );

      res.json({
        success: true,
        students
      });
    } catch (error) {
      console.error("Teacher students error:", error);
      res.status(500).json({
        success: false,
        message: "Could not load students."
      });
    }
  }
);


// Get an individual student's profile and quiz history
app.get(
  "/api/teacher/students/:id",
  authenticateToken,
  requireTeacher,
  async (req, res) => {
    try {
      const studentId = Number(req.params.id);

      if (!Number.isInteger(studentId) || studentId <= 0) {
        return res.status(400).json({
          success: false,
          message: "Invalid student ID."
        });
      }

      const [students] = await db.execute(
        `SELECT
            u.id,
            u.name,
            u.email,
            u.created_at
         FROM users u
         WHERE u.id = ? AND u.role = 'student'
         AND EXISTS (
           SELECT 1
           FROM quiz_attempts qa
           JOIN quizzes q ON q.id = qa.quiz_id
           WHERE qa.student_id = u.id
           AND q.teacher_id = ?
         )`,
        [studentId, req.user.id]
      );

      if (!students.length) {
        return res.status(404).json({
          success: false,
          message: "Student not found in your quiz records."
        });
      }

const [attempts] = await db.execute(
  `SELECT
      qa.id,
      qa.quiz_id,
      q.title AS quiz_title,
      qa.score,
      qa.percentage,
      COALESCE(qa.submitted_at, qa.started_at) AS created_at
   FROM quiz_attempts qa
   JOIN quizzes q ON q.id = qa.quiz_id
   WHERE qa.student_id = ?
   AND q.teacher_id = ?
   ORDER BY COALESCE(qa.submitted_at, qa.started_at) DESC`,
  [studentId, req.user.id]
);

      const [summary] = await db.execute(
        `SELECT
            COUNT(*) AS total_attempts,
            ROUND(AVG(qa.percentage), 2) AS average_percentage,
            MAX(qa.percentage) AS best_percentage,
            MIN(qa.percentage) AS lowest_percentage
         FROM quiz_attempts qa
         JOIN quizzes q ON q.id = qa.quiz_id
         WHERE qa.student_id = ?
         AND q.teacher_id = ?`,
        [studentId, req.user.id]
      );

      res.json({
        success: true,
        student: students[0],
        summary: summary[0],
        attempts
      });
    } catch (error) {
      console.error("Teacher student profile error:", error);
      res.status(500).json({
        success: false,
        message: "Could not load student profile."
      });
    }
  }
);

// Get performance analytics for the teacher's quizzes
app.get(
  "/api/teacher/analytics",
  authenticateToken,
  requireTeacher,
  async (req, res) => {
    try {
      const [overview] = await db.execute(
        `SELECT
            COUNT(DISTINCT q.id) AS total_quizzes,
            COUNT(qa.id) AS total_attempts,
            COUNT(DISTINCT qa.student_id) AS total_students,
            ROUND(AVG(qa.percentage), 2) AS average_percentage,
            MAX(qa.percentage) AS highest_percentage
         FROM quizzes q
         LEFT JOIN quiz_attempts qa ON qa.quiz_id = q.id
         WHERE q.teacher_id = ?`,
        [req.user.id]
      );

      const [quizAnalytics] = await db.execute(
        `SELECT
            q.id,
            q.title,
            q.status,
            COUNT(qa.id) AS attempts,
            COUNT(DISTINCT qa.student_id) AS students,
            ROUND(AVG(qa.percentage), 2) AS average_percentage,
            MAX(qa.percentage) AS highest_percentage,
            MIN(qa.percentage) AS lowest_percentage
         FROM quizzes q
         LEFT JOIN quiz_attempts qa ON qa.quiz_id = q.id
         WHERE q.teacher_id = ?
         GROUP BY q.id, q.title, q.status
         ORDER BY attempts DESC`,
        [req.user.id]
      );

      res.json({
        success: true,
        overview: overview[0],
        quizzes: quizAnalytics
      });
    } catch (error) {
      console.error("Teacher analytics error:", error);
      res.status(500).json({
        success: false,
        message: "Could not load performance analytics."
      });
    }
  }
);


/* ==========================================
   QUIZORA SMART ASSIGNMENT SYSTEM
========================================== */

// =====================================================
// ASSIGNMENT SYSTEM - TEACHER, STUDENT AND ADMIN APIs
// =====================================================


// Helper: safely remove an uploaded file
function removeUploadedFile(file) {
  if (file && file.path) {
    fs.unlink(file.path, (error) => {
      if (error) {
        console.error("File cleanup error:", error.message);
      }
    });
  }
}


// =====================================================
// TEACHER: CREATE ASSIGNMENT
// =====================================================

app.post(
  "/api/teacher/assignments",
  authenticateToken,
  requireTeacher,
  assignmentPdfUpload.single("question_pdf"),
  async (req, res) => {
    try {
      const {
        title,
        description,
        subject,
        due_date,
        total_marks
      } = req.body;

      if (!title || !title.trim() || !due_date) {
        removeUploadedFile(req.file);

        return res.status(400).json({
          success: false,
          message: "Assignment title and due date are required."
        });
      }

      const marks = Number(total_marks || 100);

      if (!Number.isFinite(marks) || marks <= 0) {
        removeUploadedFile(req.file);

        return res.status(400).json({
          success: false,
          message: "Total marks must be greater than zero."
        });
      }

      const attachmentName = req.file
        ? req.file.originalname
        : null;

      const attachmentPath = req.file
        ? `/uploads/assignments/${req.file.filename}`
        : null;

      const [result] = await db.execute(
        `INSERT INTO assignments (
          teacher_id,
          title,
          description,
          subject,
          due_date,
          total_marks,
          status,
          attachment_name,
          attachment_path
        )
        VALUES (?, ?, ?, ?, ?, ?, 'published', ?, ?)`,
        [
          req.user.id,
          title.trim(),
          description || "",
          subject || "",
          due_date,
          marks,
          attachmentName,
          attachmentPath
        ]
      );

      return res.status(201).json({
        success: true,
        message: "Assignment created successfully!",
        assignmentId: result.insertId,
        attachmentName,
        attachmentPath
      });

    } catch (error) {
      console.error("Create assignment error:", error);

      removeUploadedFile(req.file);

      return res.status(500).json({
        success: false,
        message: "Could not create assignment."
      });
    }
  }
);


// =====================================================
// TEACHER: VIEW OWN ASSIGNMENTS
// =====================================================

app.get(
  "/api/teacher/assignments",
  authenticateToken,
  requireTeacher,
  async (req, res) => {
    try {
      const [assignments] = await db.execute(
        `SELECT
          a.*,
          COUNT(s.id) AS total_submissions,
          COUNT(DISTINCT s.student_id) AS submitted_students
        FROM assignments a
        LEFT JOIN assignment_submissions s
          ON s.assignment_id = a.id
        WHERE a.teacher_id = ?
        GROUP BY a.id
        ORDER BY a.created_at DESC`,
        [req.user.id]
      );

      return res.json({
        success: true,
        assignments
      });

    } catch (error) {
      console.error("Fetch teacher assignments error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to load assignments."
      });
    }
  }
);


// =====================================================
// TEACHER: VIEW STUDENT SUBMISSIONS
// =====================================================

app.get(
  "/api/teacher/assignments/:id/submissions",
  authenticateToken,
  requireTeacher,
  async (req, res) => {
    try {
      const assignmentId = req.params.id;

      // Verify assignment ownership
      const [assignment] = await db.execute(
        `SELECT id, title, total_marks, due_date
         FROM assignments
         WHERE id = ? AND teacher_id = ?`,
        [assignmentId, req.user.id]
      );

      if (!assignment.length) {
        return res.status(404).json({
          success: false,
          message: "Assignment not found."
        });
      }

      // Fetch student submissions and PDF details
      const [submissions] = await db.execute(
        `SELECT
          s.id,
          s.assignment_id,
          s.student_id,
          s.submission_text,
          s.file_name,
          s.file_path,
          s.submitted_at,
          s.marks_obtained,
          s.feedback,
          s.status,
          s.graded_at,
          u.name AS student_name,
          u.email AS student_email
        FROM assignment_submissions s
        JOIN users u
          ON u.id = s.student_id
        WHERE s.assignment_id = ?
        ORDER BY s.submitted_at DESC`,
        [assignmentId]
      );

      return res.json({
        success: true,
        assignment: assignment[0],
        submissions
      });

    } catch (error) {
      console.error("Fetch assignment submissions error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to load submissions."
      });
    }
  }
);


// =====================================================
// TEACHER: GRADE STUDENT SUBMISSION
// =====================================================

app.patch(
  "/api/teacher/submissions/:id/grade",
  authenticateToken,
  requireTeacher,
  async (req, res) => {
    try {
      const submissionId = req.params.id;
      const { marks_obtained, feedback } = req.body;

      if (
        marks_obtained === undefined ||
        marks_obtained === null ||
        marks_obtained === ""
      ) {
        return res.status(400).json({
          success: false,
          message: "Please enter marks."
        });
      }

      const marks = Number(marks_obtained);

      if (!Number.isFinite(marks) || marks < 0) {
        return res.status(400).json({
          success: false,
          message: "Enter valid marks."
        });
      }

      // Confirm submission belongs to this teacher
      const [rows] = await db.execute(
        `SELECT
          s.id,
          s.student_id,
          a.teacher_id,
          a.title,
          a.total_marks
        FROM assignment_submissions s
        JOIN assignments a
          ON a.id = s.assignment_id
        WHERE s.id = ? AND a.teacher_id = ?`,
        [submissionId, req.user.id]
      );

      if (!rows.length) {
        return res.status(404).json({
          success: false,
          message: "Submission not found."
        });
      }

      const submission = rows[0];

      if (marks > Number(submission.total_marks)) {
        return res.status(400).json({
          success: false,
          message: `Marks cannot exceed ${submission.total_marks}.`
        });
      }

      await db.execute(
        `UPDATE assignment_submissions
         SET
           marks_obtained = ?,
           feedback = ?,
           status = 'graded',
           graded_at = NOW()
         WHERE id = ?`,
        [
          marks,
          feedback || "",
          submissionId
        ]
      );

      await createNotification(
        submission.student_id,
        "assignment_graded",
        "Assignment graded",
        `Your assignment "${submission.title}" has been graded. You scored ${marks}/${submission.total_marks}.`,
        "/student-assignments"
      );

      return res.json({
        success: true,
        message: "Assignment graded successfully."
      });

    } catch (error) {
      console.error("Grade submission error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to grade submission."
      });
    }
  }
);


// =====================================================
// STUDENT: VIEW AVAILABLE ASSIGNMENTS
// =====================================================

app.get(
  "/api/student/assignments",
  authenticateToken,
  async (req, res) => {
    try {
      const [assignments] = await db.execute(
        `SELECT
          a.id,
          a.teacher_id,
          a.title,
          a.description,
          a.subject,
          a.due_date,
          a.total_marks,
          a.status,
          a.created_at,

          -- Teacher question PDF
          a.attachment_name,
          a.attachment_path,

          u.name AS teacher_name,

          -- Student submission information
          s.id AS submission_id,
          s.submitted_at,
          s.marks_obtained,
          s.feedback,
          s.status AS submission_status,
          s.submission_text,

          -- Student answer PDF
          s.file_name AS submission_file_name,
          s.file_path AS submission_file_path

        FROM assignments a

        JOIN users u
          ON u.id = a.teacher_id

        LEFT JOIN assignment_submissions s
          ON s.assignment_id = a.id
          AND s.student_id = ?

        WHERE a.status = 'published'

        ORDER BY a.due_date ASC`,
        [req.user.id]
      );

      return res.json({
        success: true,
        assignments
      });

    } catch (error) {
      console.error("Fetch student assignments error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to load assignments."
      });
    }
  }
);


// =====================================================
// STUDENT: SUBMIT ANSWER PDF OR WRITTEN ANSWER
// =====================================================

app.post(
  "/api/student/assignments/:id/submit",
  authenticateToken,
  submissionPdfUpload.single("answer_pdf"),
  async (req, res) => {
    try {
      const assignmentId = req.params.id;
      const studentId = req.user.id;
      const { submission_text } = req.body;

      if (
        !req.file &&
        (!submission_text || !submission_text.trim())
      ) {
        return res.status(400).json({
          success: false,
          message: "Upload an answer PDF or enter a written answer."
        });
      }

      // Check assignment and deadline
      const [assignments] = await db.execute(
        `SELECT
          id,
          title,
          teacher_id,
          due_date
        FROM assignments
        WHERE id = ?
          AND status = 'published'
          AND due_date >= NOW()`,
        [assignmentId]
      );

      if (!assignments.length) {
        removeUploadedFile(req.file);

        return res.status(400).json({
          success: false,
          message: "Assignment is unavailable or its deadline has passed."
        });
      }

      const assignment = assignments[0];

      // Prevent duplicate submissions
      const [existing] = await db.execute(
        `SELECT id
         FROM assignment_submissions
         WHERE assignment_id = ? AND student_id = ?`,
        [assignmentId, studentId]
      );

      if (existing.length) {
        removeUploadedFile(req.file);

        return res.status(409).json({
          success: false,
          message: "You have already submitted this assignment."
        });
      }

      const fileName = req.file
        ? req.file.originalname
        : null;

      const filePath = req.file
        ? `/uploads/submissions/${req.file.filename}`
        : null;

      await db.execute(
        `INSERT INTO assignment_submissions (
          assignment_id,
          student_id,
          submission_text,
          file_name,
          file_path,
          status
        )
        VALUES (?, ?, ?, ?, ?, 'submitted')`,
        [
          assignmentId,
          studentId,
          submission_text ? submission_text.trim() : "",
          fileName,
          filePath
        ]
      );

      await createNotification(
        assignment.teacher_id,
        "assignment_submission",
        "New assignment submission",
        `A student submitted "${assignment.title}".`,
        "/teacher"
      );

      return res.status(201).json({
        success: true,
        message: "Assignment submitted successfully!",
        file_name: fileName,
        file_path: filePath
      });

    } catch (error) {
      console.error("Submit assignment error:", error);

      removeUploadedFile(req.file);

      // Handle duplicate submission race condition
      if (error.code === "ER_DUP_ENTRY") {
        return res.status(409).json({
          success: false,
          message: "You have already submitted this assignment."
        });
      }

      return res.status(500).json({
        success: false,
        message: "Unable to submit assignment."
      });
    }
  }
);


// =====================================================
// STUDENT: VIEW OWN SUBMISSION AND GRADE
// =====================================================

app.get(
  "/api/student/assignments/:id/submission",
  authenticateToken,
  async (req, res) => {
    try {
      const [rows] = await db.execute(
        `SELECT
          s.*,
          a.title,
          a.total_marks,
          a.due_date,
          a.attachment_name,
          a.attachment_path
        FROM assignment_submissions s
        JOIN assignments a
          ON a.id = s.assignment_id
        WHERE s.assignment_id = ?
          AND s.student_id = ?`,
        [req.params.id, req.user.id]
      );

      return res.json({
        success: true,
        submission: rows[0] || null
      });

    } catch (error) {
      console.error("Fetch student submission error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to load submission."
      });
    }
  }
);


// =====================================================
// ADMIN: VIEW ALL ASSIGNMENTS
// =====================================================

app.get(
  "/api/admin/assignments",
  authenticateToken,
  requireAdmin,
  async (req, res) => {
    try {
      const [assignments] = await db.execute(
        `SELECT
          a.*,
          u.name AS teacher_name,
          COUNT(s.id) AS total_submissions,
          COUNT(DISTINCT s.student_id) AS submitted_students
        FROM assignments a
        JOIN users u
          ON u.id = a.teacher_id
        LEFT JOIN assignment_submissions s
          ON s.assignment_id = a.id
        GROUP BY a.id
        ORDER BY a.created_at DESC`
      );

      return res.json({
        success: true,
        assignments
      });

    } catch (error) {
      console.error("Admin assignments error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to load assignment overview."
      });
    }
  }
);

// ==========================================
// TEACHER QUIZ MANAGEMENT APIs
// ==========================================

async function getOwnedQuiz(quizId, teacherId) {
  const [rows] = await db.execute(
    "SELECT * FROM quizzes WHERE id = ? AND teacher_id = ?",
    [quizId, teacherId]
  );

  return rows[0] || null;
}

// CREATE QUIZ
app.post(
  "/api/teacher/quizzes",
  authenticateToken,
  requireTeacher,
  async (req, res) => {
    try {
      const {
        title,
        description = "",
        duration_minutes = 30,
        difficulty = "medium"
      } = req.body;

      const duration = Number(duration_minutes);

      if (!title || String(title).trim().length < 3) {
        return res.status(400).json({
          success: false,
          message: "Quiz title must contain at least 3 characters."
        });
      }

      if (!Number.isInteger(duration) || duration < 1 || duration > 300) {
        return res.status(400).json({
          success: false,
          message: "Duration must be between 1 and 300 minutes."
        });
      }

      if (!["easy", "medium", "hard"].includes(difficulty)) {
        return res.status(400).json({
          success: false,
          message: "Invalid difficulty."
        });
      }

      const [result] = await db.execute(
        `INSERT INTO quizzes
         (teacher_id, title, description, duration_minutes, difficulty)
         VALUES (?, ?, ?, ?, ?)`,
        [
          req.user.id,
          String(title).trim(),
          String(description),
          duration,
          difficulty
        ]
      );

      res.status(201).json({
        success: true,
        message: "Quiz created successfully.",
        quizId: result.insertId
      });
    } catch (error) {
      console.error("Create quiz error:", error);

      res.status(500).json({
        success: false,
        message: "Could not create quiz."
      });
    }
  }
);

// GET TEACHER QUIZZES
app.get(
  "/api/teacher/quizzes",
  authenticateToken,
  requireTeacher,
  async (req, res) => {
    try {
      const [quizzes] = await db.execute(
        `SELECT q.*,
          (SELECT COUNT(*) FROM questions WHERE quiz_id = q.id) AS question_count,
          (SELECT COUNT(*) FROM quiz_attempts WHERE quiz_id = q.id) AS attempt_count
         FROM quizzes q
         WHERE q.teacher_id = ?
         ORDER BY q.created_at DESC`,
        [req.user.id]
      );

      res.json({
        success: true,
        quizzes
      });
    } catch (error) {
      console.error("Get teacher quizzes error:", error);

      res.status(500).json({
        success: false,
        message: "Could not retrieve quizzes."
      });
    }
  }
);

// GET ONE QUIZ WITH QUESTIONS
app.get(
  "/api/teacher/quizzes/:id",
  authenticateToken,
  requireTeacher,
  async (req, res) => {
    try {
      const quizId = validId(req.params.id);

      if (!quizId) {
        return res.status(400).json({
          success: false,
          message: "Invalid quiz ID."
        });
      }

      const quiz = await getOwnedQuiz(quizId, req.user.id);

      if (!quiz) {
        return res.status(404).json({
          success: false,
          message: "Quiz not found."
        });
      }

      const [questions] = await db.execute(
        `SELECT id, quiz_id, question_text, option_a, option_b,
                option_c, option_d, marks
         FROM questions
         WHERE quiz_id = ?
         ORDER BY id ASC`,
        [quizId]
      );

      res.json({
        success: true,
        quiz,
        questions
      });
    } catch (error) {
      console.error("Get quiz error:", error);

      res.status(500).json({
        success: false,
        message: "Could not retrieve quiz."
      });
    }
  }
);

// UPDATE QUIZ
app.put(
  "/api/teacher/quizzes/:id",
  authenticateToken,
  requireTeacher,
  async (req, res) => {
    try {
      const quizId = validId(req.params.id);

      if (!quizId) {
        return res.status(400).json({
          success: false,
          message: "Invalid quiz ID."
        });
      }

      const quiz = await getOwnedQuiz(quizId, req.user.id);

      if (!quiz) {
        return res.status(404).json({
          success: false,
          message: "Quiz not found."
        });
      }

      const {
        title,
        description = "",
        duration_minutes,
        difficulty
      } = req.body;

      const duration = Number(duration_minutes);

      if (!title || String(title).trim().length < 3) {
        return res.status(400).json({
          success: false,
          message: "Enter a valid quiz title."
        });
      }

      if (!Number.isInteger(duration) || duration < 1 || duration > 300) {
        return res.status(400).json({
          success: false,
          message: "Duration must be between 1 and 300 minutes."
        });
      }

      if (!["easy", "medium", "hard"].includes(difficulty)) {
        return res.status(400).json({
          success: false,
          message: "Invalid difficulty."
        });
      }

      await db.execute(
        `UPDATE quizzes
         SET title = ?, description = ?, duration_minutes = ?, difficulty = ?
         WHERE id = ? AND teacher_id = ?`,
        [
          String(title).trim(),
          String(description),
          duration,
          difficulty,
          quizId,
          req.user.id
        ]
      );

      res.json({
        success: true,
        message: "Quiz updated successfully."
      });
    } catch (error) {
      console.error("Update quiz error:", error);

      res.status(500).json({
        success: false,
        message: "Could not update quiz."
      });
    }
  }
);

// PUBLISH OR UNPUBLISH QUIZ
app.patch(
  "/api/teacher/quizzes/:id/publish",
  authenticateToken,
  requireTeacher,
  async (req, res) => {
    try {
      const quizId = validId(req.params.id);
      const { status } = req.body;

      if (!quizId || !["published", "draft"].includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid quiz ID or status."
        });
      }

      const quiz = await getOwnedQuiz(quizId, req.user.id);

      if (!quiz) {
        return res.status(404).json({
          success: false,
          message: "Quiz not found."
        });
      }

      if (status === "published") {
        const [[count]] = await db.execute(
          "SELECT COUNT(*) AS total FROM questions WHERE quiz_id = ?",
          [quizId]
        );

        if (count.total < 1) {
          return res.status(400).json({
            success: false,
            message: "Add at least one question before publishing."
          });
        }
      }

      await db.execute(
        "UPDATE quizzes SET status = ? WHERE id = ? AND teacher_id = ?",
        [status, quizId, req.user.id]
      );

      res.json({
        success: true,
        message:
          status === "published"
            ? "Quiz published successfully."
            : "Quiz moved to draft."
      });
    } catch (error) {
      console.error("Publish quiz error:", error);

      res.status(500).json({
        success: false,
        message: "Could not update quiz status."
      });
    }
  }
);

// DELETE QUIZ
app.delete(
  "/api/teacher/quizzes/:id",
  authenticateToken,
  requireTeacher,
  async (req, res) => {
    try {
      const quizId = validId(req.params.id);

      if (!quizId) {
        return res.status(400).json({
          success: false,
          message: "Invalid quiz ID."
        });
      }

      const quiz = await getOwnedQuiz(quizId, req.user.id);

      if (!quiz) {
        return res.status(404).json({
          success: false,
          message: "Quiz not found."
        });
      }

      const [[attempts]] = await db.execute(
        "SELECT COUNT(*) AS total FROM quiz_attempts WHERE quiz_id = ?",
        [quizId]
      );

      if (attempts.total > 0) {
        return res.status(409).json({
          success: false,
          message: "This quiz has student attempts. Archive it instead of deleting it."
        });
      }

      await db.execute(
        "DELETE FROM quizzes WHERE id = ? AND teacher_id = ?",
        [quizId, req.user.id]
      );

      res.json({
        success: true,
        message: "Quiz deleted successfully."
      });
    } catch (error) {
      console.error("Delete quiz error:", error);

      res.status(500).json({
        success: false,
        message: "Could not delete quiz."
      });
    }
  }
);

// ADD QUESTION
app.post(
  "/api/teacher/quizzes/:id/questions",
  authenticateToken,
  requireTeacher,
  async (req, res) => {
    try {
      const quizId = validId(req.params.id);

      if (!quizId) {
        return res.status(400).json({
          success: false,
          message: "Invalid quiz ID."
        });
      }

      const quiz = await getOwnedQuiz(quizId, req.user.id);

      if (!quiz) {
        return res.status(404).json({
          success: false,
          message: "Quiz not found."
        });
      }

      if (quiz.status !== "draft") {
        return res.status(400).json({
          success: false,
          message: "Move the quiz to draft before editing questions."
        });
      }

      const {
        question_text,
        option_a,
        option_b,
        option_c,
        option_d,
        correct_option,
        marks = 1
      } = req.body;

      if (
        !question_text ||
        !option_a ||
        !option_b ||
        !option_c ||
        !option_d ||
        !correct_option
      ) {
        return res.status(400).json({
          success: false,
          message: "Please provide the question, all four options and correct answer."
        });
      }

      if (!["A", "B", "C", "D"].includes(correct_option)) {
        return res.status(400).json({
          success: false,
          message: "Correct option must be A, B, C or D."
        });
      }

      const questionMarks = Number(marks);

      if (
        !Number.isInteger(questionMarks) ||
        questionMarks < 1 ||
        questionMarks > 100
      ) {
        return res.status(400).json({
          success: false,
          message: "Marks must be between 1 and 100."
        });
      }

      const [result] = await db.execute(
        `INSERT INTO questions
         (quiz_id, question_text, option_a, option_b, option_c,
          option_d, correct_option, marks)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          quizId,
          String(question_text).trim(),
          String(option_a).trim(),
          String(option_b).trim(),
          String(option_c).trim(),
          String(option_d).trim(),
          correct_option,
          questionMarks
        ]
      );

      res.status(201).json({
        success: true,
        message: "Question added successfully.",
        questionId: result.insertId
      });
    } catch (error) {
      console.error("Add question error:", error);

      res.status(500).json({
        success: false,
        message: "Could not add question."
      });
    }
  }
);

// UPDATE QUESTION
app.put(
  "/api/teacher/questions/:questionId",
  authenticateToken,
  requireTeacher,
  async (req, res) => {
    try {
      const questionId = validId(req.params.questionId);

      if (!questionId) {
        return res.status(400).json({
          success: false,
          message: "Invalid question ID."
        });
      }

      const [rows] = await db.execute(
        `SELECT q.*, z.teacher_id, z.status AS quiz_status
         FROM questions q
         JOIN quizzes z ON z.id = q.quiz_id
         WHERE q.id = ? AND z.teacher_id = ?`,
        [questionId, req.user.id]
      );

      if (!rows.length) {
        return res.status(404).json({
          success: false,
          message: "Question not found."
        });
      }

      if (rows[0].quiz_status !== "draft") {
        return res.status(400).json({
          success: false,
          message: "Move the quiz to draft before editing questions."
        });
      }

      const {
        question_text,
        option_a,
        option_b,
        option_c,
        option_d,
        correct_option,
        marks = 1
      } = req.body;

      if (
        !question_text ||
        !option_a ||
        !option_b ||
        !option_c ||
        !option_d ||
        !["A", "B", "C", "D"].includes(correct_option)
      ) {
        return res.status(400).json({
          success: false,
          message: "Provide a valid question, four options and correct answer."
        });
      }

      const questionMarks = Number(marks);

      if (
        !Number.isInteger(questionMarks) ||
        questionMarks < 1 ||
        questionMarks > 100
      ) {
        return res.status(400).json({
          success: false,
          message: "Marks must be between 1 and 100."
        });
      }

      await db.execute(
        `UPDATE questions
         SET question_text = ?, option_a = ?, option_b = ?,
             option_c = ?, option_d = ?, correct_option = ?, marks = ?
         WHERE id = ?`,
        [
          String(question_text).trim(),
          String(option_a).trim(),
          String(option_b).trim(),
          String(option_c).trim(),
          String(option_d).trim(),
          correct_option,
          questionMarks,
          questionId
        ]
      );

      res.json({
        success: true,
        message: "Question updated successfully."
      });
    } catch (error) {
      console.error("Update question error:", error);

      res.status(500).json({
        success: false,
        message: "Could not update question."
      });
    }
  }
);

// DELETE QUESTION
app.delete(
  "/api/teacher/questions/:questionId",
  authenticateToken,
  requireTeacher,
  async (req, res) => {
    try {
      const questionId = validId(req.params.questionId);

      if (!questionId) {
        return res.status(400).json({
          success: false,
          message: "Invalid question ID."
        });
      }

      const [rows] = await db.execute(
        `SELECT q.id, z.status AS quiz_status
         FROM questions q
         JOIN quizzes z ON z.id = q.quiz_id
         WHERE q.id = ? AND z.teacher_id = ?`,
        [questionId, req.user.id]
      );

      if (!rows.length) {
        return res.status(404).json({
          success: false,
          message: "Question not found."
        });
      }

      if (rows[0].quiz_status !== "draft") {
        return res.status(400).json({
          success: false,
          message: "Move the quiz to draft before deleting questions."
        });
      }

      await db.execute(
        "DELETE FROM questions WHERE id = ?",
        [questionId]
      );

      res.json({
        success: true,
        message: "Question deleted successfully."
      });
    } catch (error) {
      console.error("Delete question error:", error);

      res.status(500).json({
        success: false,
        message: "Could not delete question."
      });
    }
  }
);

// ==========================================
// STUDENT QUIZ ROUTES
// ==========================================

app.get(
  "/api/student/quizzes",
  authenticateToken,
  async (req, res) => {
    try {
      if (req.user.role !== "student") {
        return res.status(403).json({
          success: false,
          message: "Only students can access published quizzes."
        });
      }

      const [quizzes] = await db.execute(`
        SELECT
          q.id,
          q.title,
          q.description,
          q.duration_minutes,
          q.difficulty,
          COUNT(ques.id) AS questions
        FROM quizzes q
        LEFT JOIN questions ques ON ques.quiz_id = q.id
        WHERE q.status = 'published'
        GROUP BY
          q.id,
          q.title,
          q.description,
          q.duration_minutes,
          q.difficulty
        ORDER BY q.created_at DESC
      `);

      res.json({
        success: true,
        quizzes: quizzes.map((quiz) => ({
          ...quiz,
          questions: Number(quiz.questions),
          duration: `${quiz.duration_minutes} min`,
          category: "General",
          level:
            quiz.difficulty.charAt(0).toUpperCase() +
            quiz.difficulty.slice(1)
        }))
      });
    } catch (error) {
      console.error("Student quizzes error:", error);

      res.status(500).json({
        success: false,
        message: "Unable to load quizzes."
      });
    }
  }
);

// Get one published quiz with its questions
app.get(
  "/api/student/quizzes/:id",
  authenticateToken,
  async (req, res) => {
    try {
      if (req.user.role !== "student") {
        return res.status(403).json({
          success: false,
          message: "Student access only."
        });
      }

      const quizId = Number(req.params.id);

      if (!Number.isInteger(quizId) || quizId <= 0) {
        return res.status(400).json({
          success: false,
          message: "Invalid quiz ID."
        });
      }

      const [quizRows] = await db.execute(
        `SELECT id, title, description, duration_minutes, difficulty
         FROM quizzes
         WHERE id = ? AND status = 'published'`,
        [quizId]
      );

      if (!quizRows.length) {
        return res.status(404).json({
          success: false,
          message: "Published quiz not found."
        });
      }

      const [questions] = await db.execute(
        `SELECT id, question_text, option_a, option_b, option_c,
                option_d, marks
         FROM questions
         WHERE quiz_id = ?
         ORDER BY id ASC`,
        [quizId]
      );

      res.json({
        success: true,
        quiz: quizRows[0],
        questions: questions.map((q) => ({
          id: q.id,
          question: q.question_text,
          options: [
            { key: "A", text: q.option_a },
            { key: "B", text: q.option_b },
            { key: "C", text: q.option_c },
            { key: "D", text: q.option_d }
          ],
          marks: Number(q.marks)
        }))
      });
    } catch (error) {
      console.error("Quiz details error:", error);

      res.status(500).json({
        success: false,
        message: "Unable to load quiz."
      });
    }
  }
);

// ==========================================
// ACHIEVEMENT AWARDING
// ==========================================

async function awardStudentAchievements(userId, percentage) {
  const [stats] = await db.execute(
    `SELECT COUNT(*) AS total
     FROM quiz_attempts
     WHERE student_id = ? AND status = 'completed'`,
    [userId]
  );

  const completedCount = Number(stats[0].total);

  const [activityDays] = await db.execute(
    `SELECT DISTINCT DATE_FORMAT(submitted_at, '%Y-%m-%d') AS activity_date
     FROM quiz_attempts
     WHERE student_id = ? AND status = 'completed'
     ORDER BY activity_date DESC`,
    [userId]
  );

  let streak = activityDays.length > 0 ? 1 : 0;

  for (let i = 1; i < activityDays.length; i++) {
    const newer = new Date(
      `${activityDays[i - 1].activity_date}T00:00:00Z`
    );

    const older = new Date(
      `${activityDays[i].activity_date}T00:00:00Z`
    );

    const difference =
      (newer - older) / (1000 * 60 * 60 * 24);

    if (difference === 1) {
      streak++;
    } else {
      break;
    }
  }

  const earnedCodes = [];

  if (completedCount >= 1) {
    earnedCodes.push("FIRST_STEP");
  }

  if (Number(percentage) === 100) {
    earnedCodes.push("PERFECT_SCORE");
  }

  if (completedCount >= 10) {
    earnedCodes.push("QUIZ_MASTER");
  }

  if (streak >= 5) {
    earnedCodes.push("CONSISTENCY_STAR");
  }

  if (streak >= 7) {
    earnedCodes.push("WEEK_WARRIOR");
  }

  const newlyEarned = [];

  for (const code of earnedCodes) {
    const [badgeRows] = await db.execute(
      "SELECT id FROM achievements WHERE code = ?",
      [code]
    );

    if (!badgeRows.length) continue;

    const [insertResult] = await db.execute(
      `INSERT IGNORE INTO user_achievements
       (user_id, achievement_id)
       VALUES (?, ?)`,
      [userId, badgeRows[0].id]
    );

    if (insertResult.affectedRows > 0) {
      newlyEarned.push(code);
    }
  }

  return newlyEarned;
}

// ==========================================
// SUBMIT QUIZ AND SAVE RESULTS
// ==========================================

app.post(
  "/api/student/quizzes/:id/submit",
  authenticateToken,
  async (req, res) => {
    try {
      if (req.user.role !== "student") {
        return res.status(403).json({
          success: false,
          message: "Student access only."
        });
      }

      const quizId = validId(req.params.id);
      const answers = req.body.answers;

      const challengeId =
        req.body.challengeId !== undefined &&
        req.body.challengeId !== null &&
        req.body.challengeId !== ""
          ? validId(req.body.challengeId)
          : null;

      if (req.body.challengeId && !challengeId) {
        return res.status(400).json({
          success: false,
          message: "Invalid challenge ID."
        });
      }

      if (
        !quizId ||
        !answers ||
        typeof answers !== "object" ||
        Array.isArray(answers)
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid quiz submission."
        });
      }

      const [quizRows] = await db.execute(
        "SELECT id FROM quizzes WHERE id = ? AND status = 'published'",
        [quizId]
      );

      if (!quizRows.length) {
        return res.status(404).json({
          success: false,
          message: "Published quiz not found."
        });
      }

      const [questions] = await db.execute(
        `SELECT id, question_text, option_a, option_b,
                option_c, option_d, correct_option, marks
         FROM questions
         WHERE quiz_id = ?
         ORDER BY id ASC`,
        [quizId]
      );

      if (!questions.length) {
        return res.status(400).json({
          success: false,
          message: "This quiz has no questions."
        });
      }

      let score = 0;
      let totalMarks = 0;
      let correctCount = 0;
      let incorrectCount = 0;
      let unansweredCount = 0;

      const review = questions.map((question) => {
        const marks = Number(question.marks) || 0;
        const selectedAnswer = answers[question.id] || null;
        const correctAnswer = question.correct_option;

        const isCorrect = selectedAnswer === correctAnswer;
        const isAnswered = Boolean(selectedAnswer);
        const earnedMarks = isCorrect ? marks : 0;

        totalMarks += marks;
        score += earnedMarks;

        if (isCorrect) {
          correctCount++;
        } else if (isAnswered) {
          incorrectCount++;
        } else {
          unansweredCount++;
        }

        return {
          questionId: question.id,
          question: question.question_text,
          options: [
            { key: "A", text: question.option_a },
            { key: "B", text: question.option_b },
            { key: "C", text: question.option_c },
            { key: "D", text: question.option_d }
          ],
          selectedAnswer,
          correctAnswer,
          isCorrect,
          isAnswered,
          marks,
          earnedMarks
        };
      });

      const percentage =
        totalMarks > 0
          ? Number(((score / totalMarks) * 100).toFixed(2))
          : 0;

      // Validate optional challenge
      let activeChallenge = null;

      if (challengeId) {
        const [challengeRows] = await db.execute(
          `SELECT *
           FROM challenges
           WHERE id = ?
             AND quiz_id = ?
             AND status = 'accepted'
             AND (
               (challenger_id = ? AND challenger_attempt_id IS NULL)
               OR
               (challenged_id = ? AND challenged_attempt_id IS NULL)
             )`,
          [
            challengeId,
            quizId,
            req.user.id,
            req.user.id
          ]
        );

        if (!challengeRows.length) {
          return res.status(400).json({
            success: false,
            message: "This challenge is unavailable or already attempted."
          });
        }

        activeChallenge = challengeRows[0];
      }

      // Save completed attempt
      const [result] = await db.execute(
        `INSERT INTO quiz_attempts
         (quiz_id, student_id, score, total_marks,
          percentage, status, started_at, submitted_at)
         VALUES (?, ?, ?, ?, ?, 'completed', NOW(), NOW())`,
        [
          quizId,
          req.user.id,
          score,
          totalMarks,
          percentage
        ]
      );

      // Attach attempt to challenge
      let challengeResult = null;

      if (activeChallenge) {
        const isChallenger =
          Number(activeChallenge.challenger_id) ===
          Number(req.user.id);

        const attemptColumn = isChallenger
          ? "challenger_attempt_id"
          : "challenged_attempt_id";

        const [updateResult] = await db.execute(
          `UPDATE challenges
           SET ${attemptColumn} = ?
           WHERE id = ?
             AND status = 'accepted'
             AND ${attemptColumn} IS NULL`,
          [result.insertId, challengeId]
        );

        if (updateResult.affectedRows === 0) {
          return res.status(409).json({
            success: false,
            message: "This challenge attempt has already been submitted."
          });
        }

        const [updatedChallenges] = await db.execute(
          `SELECT
             c.*,
             a.percentage AS challenger_percentage,
             b.percentage AS challenged_percentage
           FROM challenges c
           LEFT JOIN quiz_attempts a
             ON a.id = c.challenger_attempt_id
           LEFT JOIN quiz_attempts b
             ON b.id = c.challenged_attempt_id
           WHERE c.id = ?`,
          [challengeId]
        );

        const updatedChallenge = updatedChallenges[0];

        if (
          updatedChallenge.challenger_attempt_id &&
          updatedChallenge.challenged_attempt_id
        ) {
          const challengerScore =
            Number(updatedChallenge.challenger_percentage);

          const challengedScore =
            Number(updatedChallenge.challenged_percentage);

          let winnerId = null;

          if (challengerScore > challengedScore) {
            winnerId = updatedChallenge.challenger_id;
          } else if (challengedScore > challengerScore) {
            winnerId = updatedChallenge.challenged_id;
          }

          await db.execute(
            `UPDATE challenges
             SET status = 'completed', winner_id = ?
             WHERE id = ?`,
            [winnerId, challengeId]
          );

          challengeResult = {
            completed: true,
            winnerId,
            isTie: winnerId === null,
            challengerPercentage: challengerScore,
            challengedPercentage: challengedScore
          };
        } else {
          challengeResult = {
            completed: false,
            message: "Waiting for the other student to finish."
          };
        }
      }

      // Award achievements
      let newlyEarnedAchievements = [];

      try {
        newlyEarnedAchievements =
          await awardStudentAchievements(
            req.user.id,
            percentage
          );
      } catch (achievementError) {
        console.error(
          "Achievement awarding error:",
          achievementError
        );
      }

      res.status(201).json({
        success: true,
        message: "Quiz submitted successfully.",
        result: {
          attemptId: result.insertId,
          score,
          totalMarks,
          percentage,
          correctCount,
          incorrectCount,
          unansweredCount,
          totalQuestions: questions.length,
          review,
          newlyEarnedAchievements,
          challengeResult
        }
      });
    } catch (error) {
      console.error("Quiz submission error:", error);

      res.status(500).json({
        success: false,
        message: "Unable to submit quiz."
      });
    }
  }
);

// ==========================================
// STUDENT RESULTS
// ==========================================

app.get(
  "/api/student/results",
  authenticateToken,
  async (req, res) => {
    try {
      if (req.user.role !== "student") {
        return res.status(403).json({
          success: false,
          message: "Student access only"
        });
      }

      const [results] = await db.execute(
        `SELECT
          qa.id,
          qa.quiz_id,
          q.title AS quiz_title,
          qa.score,
          qa.total_marks,
          qa.percentage,
          qa.status,
          qa.submitted_at
         FROM quiz_attempts qa
         JOIN quizzes q ON qa.quiz_id = q.id
         WHERE qa.student_id = ?
         ORDER BY qa.submitted_at DESC`,
        [req.user.id]
      );

      res.json({
        success: true,
        results
      });
    } catch (error) {
      console.error("Student results error:", error);

      res.status(500).json({
        success: false,
        message: "Failed to load results"
      });
    }
  }
);

// ==========================================
// STUDENT LEADERBOARD
// ==========================================

app.get(
  "/api/student/leaderboard",
  authenticateToken,
  async (req, res) => {
    try {
      if (!["student", "teacher", "admin"].includes(req.user.role)) {
        return res.status(403).json({
          success: false,
          message: "Access denied"
        });
      }

      const [students] = await db.execute(
        `SELECT
          u.id,
          u.name,
          COUNT(qa.id) AS quizzes_completed,
          ROUND(AVG(qa.percentage), 1) AS average_score,
          MAX(qa.percentage) AS best_score
         FROM users u
         INNER JOIN quiz_attempts qa
           ON qa.student_id = u.id
         WHERE u.role = 'student'
           AND qa.status = 'completed'
         GROUP BY u.id, u.name
         ORDER BY average_score DESC,
                  quizzes_completed DESC,
                  best_score DESC,
                  u.id ASC
         LIMIT 100`
      );

      res.json({
        success: true,
        leaderboard: students.map((student, index) => ({
          ...student,
          rank: index + 1
        }))
      });
    } catch (error) {
      console.error("Leaderboard error:", error);

      res.status(500).json({
        success: false,
        message: "Unable to load leaderboard"
      });
    }
  }
);

// ==========================================
// CHALLENGE A FRIEND APIs
// ==========================================

// Search registered students
app.get(
  "/api/student/challenges/students",
  authenticateToken,
  async (req, res) => {
    try {
      if (req.user.role !== "student") {
        return res.status(403).json({
          success: false,
          message: "Student access only."
        });
      }

      const search = String(req.query.search || "").trim();

      if (search.length < 2) {
        return res.json({
          success: true,
          students: []
        });
      }

      const [students] = await db.execute(
        `SELECT id, name, email
         FROM users
         WHERE role = 'student'
           AND status = 'approved'
           AND id != ?
           AND (name LIKE ? OR email LIKE ?)
         ORDER BY name ASC
         LIMIT 20`,
        [
          req.user.id,
          `%${search}%`,
          `%${search}%`
        ]
      );

      res.json({
        success: true,
        students
      });
    } catch (error) {
      console.error("Student search error:", error);

      res.status(500).json({
        success: false,
        message: "Unable to search students."
      });
    }
  }
);

// Send a quiz challenge and notify receiver
app.post(
  "/api/student/challenges",
  authenticateToken,
  async (req, res) => {
    try {
      if (req.user.role !== "student") {
        return res.status(403).json({
          success: false,
          message: "Student access only."
        });
      }

      const challengedId = validId(req.body.challenged_id);
      const quizId = validId(req.body.quiz_id);

      if (!challengedId || !quizId) {
        return res.status(400).json({
          success: false,
          message: "Valid student and quiz IDs are required."
        });
      }

      if (challengedId === Number(req.user.id)) {
        return res.status(400).json({
          success: false,
          message: "You cannot challenge yourself."
        });
      }

      const [students] = await db.execute(
        `SELECT id, name
         FROM users
         WHERE id = ?
           AND role = 'student'
           AND status = 'approved'`,
        [challengedId]
      );

      if (!students.length) {
        return res.status(404).json({
          success: false,
          message: "Student not found."
        });
      }

      const [quizzes] = await db.execute(
        `SELECT id, title
         FROM quizzes
         WHERE id = ? AND status = 'published'`,
        [quizId]
      );

      if (!quizzes.length) {
        return res.status(404).json({
          success: false,
          message: "Published quiz not found."
        });
      }

      const [existing] = await db.execute(
        `SELECT id
         FROM challenges
         WHERE challenger_id = ?
           AND challenged_id = ?
           AND quiz_id = ?
           AND status IN ('pending', 'accepted')`,
        [req.user.id, challengedId, quizId]
      );

      if (existing.length) {
        return res.status(409).json({
          success: false,
          message: "An active challenge already exists."
        });
      }

      const [result] = await db.execute(
        `INSERT INTO challenges
         (challenger_id, challenged_id, quiz_id, status)
         VALUES (?, ?, ?, 'pending')`,
        [req.user.id, challengedId, quizId]
      );

      await createNotification(
        challengedId,
        "challenge",
        "New Quiz Challenge!",
        `${req.user.name || "A student"} challenged you to "${quizzes[0].title}".`,
        "/challenges"
      );

      res.status(201).json({
        success: true,
        message: "Challenge sent successfully!",
        challengeId: result.insertId
      });
    } catch (error) {
      console.error("Send challenge error:", error);

      res.status(500).json({
        success: false,
        message: "Unable to send challenge."
      });
    }
  }
);

// Get sent and received challenges
app.get(
  "/api/student/challenges",
  authenticateToken,
  async (req, res) => {
    try {
      if (req.user.role !== "student") {
        return res.status(403).json({
          success: false,
          message: "Student access only."
        });
      }

      const [challenges] = await db.execute(
        `SELECT
          c.id,
          c.quiz_id,
          c.status,
          c.created_at,
          c.updated_at,

          c.challenger_id,
          sender.name AS challenger_name,

          c.challenged_id,
          receiver.name AS challenged_name,

          q.title AS quiz_title,

          c.challenger_attempt_id,
          sender_attempt.score AS challenger_score,
          sender_attempt.total_marks AS challenger_total_marks,
          sender_attempt.percentage AS challenger_percentage,

          c.challenged_attempt_id,
          receiver_attempt.score AS challenged_score,
          receiver_attempt.total_marks AS challenged_total_marks,
          receiver_attempt.percentage AS challenged_percentage,

          c.winner_id

         FROM challenges c

         JOIN users sender
           ON sender.id = c.challenger_id

         JOIN users receiver
           ON receiver.id = c.challenged_id

         JOIN quizzes q
           ON q.id = c.quiz_id

         LEFT JOIN quiz_attempts sender_attempt
           ON sender_attempt.id = c.challenger_attempt_id

         LEFT JOIN quiz_attempts receiver_attempt
           ON receiver_attempt.id = c.challenged_attempt_id

         WHERE c.challenger_id = ?
            OR c.challenged_id = ?

         ORDER BY c.created_at DESC`,
        [req.user.id, req.user.id]
      );

      res.json({
        success: true,
        challenges
      });
    } catch (error) {
      console.error("Get challenges error:", error);

      res.status(500).json({
        success: false,
        message: "Unable to load challenges."
      });
    }
  }
);

// Accept or reject incoming challenge and notify challenger
app.patch(
  "/api/student/challenges/:id/respond",
  authenticateToken,
  async (req, res) => {
    try {
      if (req.user.role !== "student") {
        return res.status(403).json({
          success: false,
          message: "Student access only."
        });
      }

      const challengeId = validId(req.params.id);
      const { status } = req.body;

      if (!challengeId || !["accepted", "rejected"].includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid challenge ID or response."
        });
      }

      const [challenges] = await db.execute(
        `SELECT
           c.id,
           c.challenger_id,
           c.challenged_id,
           c.quiz_id,
           q.title AS quiz_title
         FROM challenges c
         JOIN quizzes q ON q.id = c.quiz_id
         WHERE c.id = ?
           AND c.challenged_id = ?
           AND c.status = 'pending'`,
        [challengeId, req.user.id]
      );

      if (!challenges.length) {
        return res.status(404).json({
          success: false,
          message: "Pending challenge not found."
        });
      }

      const challenge = challenges[0];

      const [updateResult] = await db.execute(
        `UPDATE challenges
         SET status = ?
         WHERE id = ?
           AND challenged_id = ?
           AND status = 'pending'`,
        [status, challengeId, req.user.id]
      );

      if (updateResult.affectedRows === 0) {
        return res.status(409).json({
          success: false,
          message: "This challenge has already been answered."
        });
      }

      const notificationTitle =
        status === "accepted"
          ? "Challenge Accepted!"
          : "Challenge Rejected";

      const notificationMessage =
        status === "accepted"
          ? `${req.user.name || "A student"} accepted your challenge for "${challenge.quiz_title}".`
          : `${req.user.name || "A student"} rejected your challenge for "${challenge.quiz_title}".`;

      await createNotification(
        challenge.challenger_id,
        "challenge_response",
        notificationTitle,
        notificationMessage,
        "/challenges"
      );

      res.json({
        success: true,
        message:
          status === "accepted"
            ? "Challenge accepted! Good luck."
            : "Challenge rejected."
      });
    } catch (error) {
      console.error("Challenge response error:", error);

      res.status(500).json({
        success: false,
        message: "Unable to respond to challenge."
      });
    }
  }
);

// ==========================================
// STUDENT ACHIEVEMENTS API
// ==========================================

app.get(
  "/api/student/achievements",
  authenticateToken,
  async (req, res) => {
    try {
      if (req.user.role !== "student") {
        return res.status(403).json({
          success: false,
          message: "Student access only."
        });
      }

      const [badges] = await db.execute(
        `SELECT
          a.id,
          a.code,
          a.title,
          a.description,
          a.icon,
          a.points,
          ua.earned_at,
          CASE
            WHEN ua.id IS NOT NULL THEN 1
            ELSE 0
          END AS earned
         FROM achievements a
         LEFT JOIN user_achievements ua
           ON ua.achievement_id = a.id
           AND ua.user_id = ?
         ORDER BY earned DESC, a.id ASC`,
        [req.user.id]
      );

      const [summary] = await db.execute(
        `SELECT
          COUNT(*) AS completed_quizzes,
          COALESCE(MAX(percentage), 0) AS best_score
         FROM quiz_attempts
         WHERE student_id = ?
           AND status = 'completed'`,
        [req.user.id]
      );

      const totalPoints = badges
        .filter((badge) => Number(badge.earned) === 1)
        .reduce(
          (total, badge) => total + Number(badge.points),
          0
        );

      res.json({
        success: true,
        achievements: badges,
        totalPoints,
        completedQuizzes: Number(summary[0].completed_quizzes),
        bestScore: Number(summary[0].best_score)
      });
    } catch (error) {
      console.error("Achievements error:", error);

      res.status(500).json({
        success: false,
        message: "Unable to load achievements."
      });
    }
  }
);

// ==========================================
// DAILY LEARNING STREAK API
// ==========================================

app.get(
  "/api/student/streak",
  authenticateToken,
  async (req, res) => {
    try {
      if (req.user.role !== "student") {
        return res.status(403).json({
          success: false,
          message: "Student access only."
        });
      }

      // Get today's date from MySQL
      const [todayRows] = await db.execute(
        "SELECT DATE_FORMAT(CURDATE(), '%Y-%m-%d') AS today"
      );

      const today = todayRows[0].today;

      // Get all completed quiz activity dates
      const [activityRows] = await db.execute(
        `SELECT DISTINCT
           DATE_FORMAT(submitted_at, '%Y-%m-%d') AS activity_date
         FROM quiz_attempts
         WHERE student_id = ?
           AND status = 'completed'
         ORDER BY activity_date DESC`,
        [req.user.id]
      );

      const dates = activityRows.map(
        (row) => row.activity_date
      );

      // Calculate difference between dates
      const daysBetween = (newer, older) => {
        const a = new Date(`${newer}T00:00:00Z`);
        const b = new Date(`${older}T00:00:00Z`);

        return Math.round(
          (a - b) / (1000 * 60 * 60 * 24)
        );
      };

      // Current streak
      let currentStreak = 0;

      if (
        dates.length > 0 &&
        daysBetween(today, dates[0]) >= 0 &&
        daysBetween(today, dates[0]) <= 1
      ) {
        currentStreak = 1;

        for (let i = 1; i < dates.length; i++) {
          if (daysBetween(dates[i - 1], dates[i]) === 1) {
            currentStreak++;
          } else {
            break;
          }
        }
      }

      // Longest streak across all activity dates
      let longestStreak = 0;
      let runningStreak = 0;

      for (let i = 0; i < dates.length; i++) {
        if (
          i === 0 ||
          daysBetween(dates[i - 1], dates[i]) === 1
        ) {
          runningStreak++;
        } else {
          runningStreak = 1;
        }

        longestStreak = Math.max(
          longestStreak,
          runningStreak
        );
      }

      // Weekly activity: last seven days including today
      const weeklyActivity = [];

      for (let i = 6; i >= 0; i--) {
        const date = new Date(`${today}T00:00:00Z`);

        date.setUTCDate(date.getUTCDate() - i);

        const dateString = date.toISOString().slice(0, 10);

        weeklyActivity.push({
          date: dateString,
          day: date.toLocaleDateString("en-US", {
            weekday: "short",
            timeZone: "UTC"
          }),
          active: dates.includes(dateString)
        });
      }

      res.json({
        success: true,
        currentStreak,
        longestStreak,
        weeklyActivity
      });
    } catch (error) {
      console.error("Daily streak error:", error);

      res.status(500).json({
        success: false,
        message: "Unable to load learning streak."
      });
    }
  }
);


// ==========================================
// PERSONAL STUDY PLANNER APIs
// ==========================================

// Get all study tasks for the logged-in student
app.get(
  "/api/student/study-tasks",
  authenticateToken,
  async (req, res) => {
    try {
      if (req.user.role !== "student") {
        return res.status(403).json({
          success: false,
          message: "Student access only."
        });
      }

      const [tasks] = await db.execute(
        `SELECT id, title, subject, description, due_date,
                priority, status, created_at, updated_at
         FROM study_tasks
         WHERE user_id = ?
         ORDER BY
           CASE WHEN status = 'Pending' THEN 0 ELSE 1 END,
           due_date ASC,
           created_at DESC`,
        [req.user.id]
      );

      res.json({
        success: true,
        tasks
      });
    } catch (error) {
      console.error("Fetch study tasks error:", error);

      res.status(500).json({
        success: false,
        message: "Unable to load study tasks."
      });
    }
  }
);

// Create a study task
app.post(
  "/api/student/study-tasks",
  authenticateToken,
  async (req, res) => {
    try {
      if (req.user.role !== "student") {
        return res.status(403).json({
          success: false,
          message: "Student access only."
        });
      }

      const {
        title,
        subject = "General",
        description = "",
        due_date,
        priority = "Medium"
      } = req.body;

      if (
        typeof title !== "string" ||
        !title.trim() ||
        title.trim().length > 255
      ) {
        return res.status(400).json({
          success: false,
          message: "Enter a task title (maximum 255 characters)."
        });
      }

      if (
        typeof due_date !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(due_date) ||
        !Number.isFinite(Date.parse(`${due_date}T00:00:00Z`)) ||
        new Date(`${due_date}T00:00:00Z`).toISOString().slice(0, 10) !== due_date
      ) {
        return res.status(400).json({
          success: false,
          message: "Select a valid due date."
        });
      }

      if (!["Low", "Medium", "High"].includes(priority)) {
        return res.status(400).json({
          success: false,
          message: "Invalid task priority."
        });
      }

      const cleanSubject = String(subject || "General").trim();
      const cleanDescription = String(description || "");

      if (cleanSubject.length > 100 || cleanDescription.length > 5000) {
        return res.status(400).json({
          success: false,
          message: "Subject or description is too long."
        });
      }

      const [result] = await db.execute(
        `INSERT INTO study_tasks
         (user_id, title, subject, description, due_date, priority)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          req.user.id,
          title.trim(),
          cleanSubject || "General",
          cleanDescription,
          due_date,
          priority
        ]
      );

      res.status(201).json({
        success: true,
        message: "Study task created successfully.",
        taskId: result.insertId
      });
    } catch (error) {
      console.error("Create study task error:", error);

      res.status(500).json({
        success: false,
        message: "Unable to create study task."
      });
    }
  }
);

// Update a study task
app.put(
  "/api/student/study-tasks/:id",
  authenticateToken,
  async (req, res) => {
    try {
      if (req.user.role !== "student") {
        return res.status(403).json({
          success: false,
          message: "Student access only."
        });
      }

      const taskId = validId(req.params.id);

      if (!taskId) {
        return res.status(400).json({
          success: false,
          message: "Invalid task ID."
        });
      }

      const {
        title,
        subject = "General",
        description = "",
        due_date,
        priority
      } = req.body;

      if (
        typeof title !== "string" ||
        !title.trim() ||
        title.trim().length > 255 ||
        typeof due_date !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(due_date) ||
        !Number.isFinite(Date.parse(`${due_date}T00:00:00Z`)) ||
        new Date(`${due_date}T00:00:00Z`).toISOString().slice(0, 10) !== due_date ||
        !["Low", "Medium", "High"].includes(priority)
      ) {
        return res.status(400).json({
          success: false,
          message: "Please provide valid task details."
        });
      }

      const cleanSubject = String(subject || "General").trim();
      const cleanDescription = String(description || "");

      if (cleanSubject.length > 100 || cleanDescription.length > 5000) {
        return res.status(400).json({
          success: false,
          message: "Subject or description is too long."
        });
      }

      const [result] = await db.execute(
        `UPDATE study_tasks
         SET title = ?, subject = ?, description = ?,
             due_date = ?, priority = ?
         WHERE id = ? AND user_id = ?`,
        [
          title.trim(),
          cleanSubject || "General",
          cleanDescription,
          due_date,
          priority,
          taskId,
          req.user.id
        ]
      );

      if (result.affectedRows === 0) {
        const [existing] = await db.execute(
          "SELECT id FROM study_tasks WHERE id = ? AND user_id = ?",
          [taskId, req.user.id]
        );

        if (!existing.length) {
          return res.status(404).json({
            success: false,
            message: "Study task not found."
          });
        }
      }

      res.json({
        success: true,
        message: "Study task updated successfully."
      });
    } catch (error) {
      console.error("Update study task error:", error);

      res.status(500).json({
        success: false,
        message: "Unable to update study task."
      });
    }
  }
);

// Mark a task as completed or pending
app.patch(
  "/api/student/study-tasks/:id/status",
  authenticateToken,
  async (req, res) => {
    try {
      if (req.user.role !== "student") {
        return res.status(403).json({
          success: false,
          message: "Student access only."
        });
      }

      const taskId = validId(req.params.id);
      const { status } = req.body;

      if (
        !taskId ||
        !["Pending", "Completed"].includes(status)
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid task ID or status."
        });
      }

      const [result] = await db.execute(
        `UPDATE study_tasks
         SET status = ?
         WHERE id = ? AND user_id = ?`,
        [status, taskId, req.user.id]
      );

      if (result.affectedRows === 0) {
        return res.status(404).json({
          success: false,
          message: "Study task not found."
        });
      }

      res.json({
        success: true,
        message: `Task marked as ${status.toLowerCase()}.`
      });
    } catch (error) {
      console.error("Update study task status error:", error);

      res.status(500).json({
        success: false,
        message: "Unable to update task status."
      });
    }
  }
);

// Delete a study task
app.delete(
  "/api/student/study-tasks/:id",
  authenticateToken,
  async (req, res) => {
    try {
      if (req.user.role !== "student") {
        return res.status(403).json({
          success: false,
          message: "Student access only."
        });
      }

      const taskId = validId(req.params.id);

      if (!taskId) {
        return res.status(400).json({
          success: false,
          message: "Invalid task ID."
        });
      }

      const [result] = await db.execute(
        "DELETE FROM study_tasks WHERE id = ? AND user_id = ?",
        [taskId, req.user.id]
      );

      if (result.affectedRows === 0) {
        return res.status(404).json({
          success: false,
          message: "Study task not found."
        });
      }

      res.json({
        success: true,
        message: "Study task deleted successfully."
      });
    } catch (error) {
      console.error("Delete study task error:", error);

      res.status(500).json({
        success: false,
        message: "Unable to delete study task."
      });
    }
  }
);


// ==========================================
// NOTIFICATION APIs
// ==========================================

// Get notifications for logged-in user
app.get(
  "/api/notifications",
  authenticateToken,
  async (req, res) => {
    try {
      const [notifications] = await db.execute(
        `SELECT id, type, title, message, link, is_read, created_at
         FROM notifications
         WHERE user_id = ?
         ORDER BY created_at DESC
         LIMIT 50`,
        [req.user.id]
      );

      const [unreadRows] = await db.execute(
        `SELECT COUNT(*) AS unreadCount
         FROM notifications
         WHERE user_id = ? AND is_read = 0`,
        [req.user.id]
      );

      res.json({
        success: true,
        notifications,
        unreadCount: Number(unreadRows[0].unreadCount)
      });
    } catch (error) {
      console.error("Fetch notifications error:", error);

      res.status(500).json({
        success: false,
        message: "Failed to fetch notifications."
      });
    }
  }
);





// ==========================================
// AI DOUBT SOLVER - OLLAMA
// Reads complete extracted document and selects
// relevant passages for the AI model.
// ==========================================

function splitDocumentIntoChunks(text, chunkSize = 2200, overlap = 250) {
  const clean = String(text || "").replace(/\r/g, "").trim();
  if (!clean) return [];

  const chunks = [];
  let start = 0;

  while (start < clean.length) {
    let end = Math.min(start + chunkSize, clean.length);

    if (end < clean.length) {
      const paragraphBreak = clean.lastIndexOf("\n", end);
      const sentenceBreak = clean.lastIndexOf(". ", end);
      const boundary = Math.max(paragraphBreak, sentenceBreak);

      if (boundary > start + chunkSize * 0.6) {
        end = boundary + 1;
      }
    }

    chunks.push(clean.slice(start, end).trim());

    if (end >= clean.length) break;

    start = Math.max(end - overlap, start + 1);
  }

  return chunks.filter(Boolean);
}

function selectRelevantDocumentChunks(
  chunks,
  question,
  maxChunks = 8
) {
  if (chunks.length <= maxChunks) return chunks;

  const stopWords = new Set([
    "the", "and", "for", "that", "with", "this", "from",
    "what", "when", "where", "which", "who", "why", "how",
    "are", "was", "were", "will", "would", "could", "should",
    "can", "does", "did", "have", "has", "had", "about",
    "into", "explain", "please", "document", "tell", "give"
  ]);

  const terms = String(question || "")
    .toLowerCase()
    .match(/[a-z0-9]{3,}/g) || [];

  const keywords = [
    ...new Set(terms.filter(word => !stopWords.has(word)))
  ];

  if (keywords.length === 0) {
    const indexes = [
      0,
      Math.floor((chunks.length - 1) / 3),
      Math.floor(2 * (chunks.length - 1) / 3),
      chunks.length - 1
    ];

    return [...new Set(indexes)].map(index => chunks[index]);
  }

  const ranked = chunks.map((chunk, index) => {
    const lower = chunk.toLowerCase();
    let score = 0;

    for (const keyword of keywords) {
      const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const matches = lower.match(
        new RegExp(`\\b${escaped}\\b`, "g")
      );

      if (matches) {
        score += Math.min(matches.length, 5);
      }
    }

    return { chunk, index, score };
  });

  ranked.sort(
    (a, b) => b.score - a.score || a.index - b.index
  );

  return ranked
    .slice(0, maxChunks)
    .sort((a, b) => a.index - b.index)
    .map(item => item.chunk);
}

app.post(
  "/api/student/doubt-solver",
  authenticateToken,
  async (req, res) => {
    try {
      if (req.user.role !== "student") {
        return res.status(403).json({
          success: false,
          message: "Student access only."
        });
      }

      const {
        question,
        subject = "General",
        documentText = ""
      } = req.body || {};

      if (
        typeof question !== "string" ||
        !question.trim() ||
        question.trim().length > 10000
      ) {
        return res.status(400).json({
          success: false,
          message: "Enter a valid question."
        });
      }

      if (typeof documentText !== "string") {
        return res.status(400).json({
          success: false,
          message: "The extracted document text is invalid."
        });
      }

      const cleanQuestion = question.trim();
      const cleanSubject = String(subject || "General").slice(0, 100);
      const cleanDocument = documentText.trim();

      // Process the complete extracted document.
      const chunks = splitDocumentIntoChunks(cleanDocument);

      // Select passages relevant to the student's question.
      const selectedChunks = selectRelevantDocumentChunks(
        chunks,
        cleanQuestion,
        4
      );

      const documentContext = selectedChunks.length
        ? selectedChunks.map((chunk, index) =>
            `REFERENCE PASSAGE ${index + 1}:\n${chunk}`
          ).join("\n\n")
        : "No document was uploaded.";

      const prompt = `
You are QUIZORA AI, a fast and friendly educational tutor.

Subject: ${cleanSubject}

STUDENT QUESTION:
${cleanQuestion}

DOCUMENT INFORMATION:
The browser extracted the complete document
(${cleanDocument.length} characters, ${chunks.length} sections).

The passages below were selected because they are relevant
to the student's question.

${documentContext}

RULES:
- Give detailed, complete and accurate answers.
- Answer exactly what the student asks.
- Do not give unnecessarily short answers.
- Explain concepts in simple student-friendly language.
- Break complicated topics into smaller steps.
- Include relevant examples and practical applications.
- Explain technical terms before using them.
- For programming questions, include complete code examples when appropriate.
- For comparison questions, explain the differences clearly.
- For mathematical questions, show the calculation steps.
- For PDF questions, use the supplied document passages.
- Never invent information that is not supported by the document.
- If the document does not contain the answer, clearly say so.
- Use headings, numbered steps and bullet points.
- Give a proper conclusion where useful.
- Answer follow-up questions using the available conversation context.
`;

      console.log(
        `QUIZORA AI: Processing ${cleanDocument.length} characters across ${chunks.length} sections.`
      );

      const response = await fetch(
        "http://127.0.0.1:11434/api/chat",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
           model: "qwen2.5:1.5b",
            messages: [
              {
                role: "user",
                content: prompt
              }
            ],
            stream: false,
            keep_alive: "30m",
            options: {
              temperature: 0.3,
              num_ctx: 8192,
num_predict: 1200
            }
          }),
          signal: AbortSignal.timeout(300000)
        }
      );

      if (!response.ok) {
        const errorText = await response.text();

        console.error("Ollama response error:", errorText);

        throw new Error("Ollama request failed.");
      }

      const data = await response.json();
      const answer = data.message?.content?.trim();

      if (!answer) {
        throw new Error("AI returned an empty answer.");
      }

      console.log("QUIZORA AI: Answer generated successfully.");

      return res.json({
        success: true,
        answer,
        documentInfo: cleanDocument
          ? {
              charactersRead: cleanDocument.length,
              sectionsFound: chunks.length,
              sectionsUsed: selectedChunks.length
            }
          : null
      });

    } catch (error) {
      console.error("AI Doubt Solver error:", error);

      if (
        error.name === "TimeoutError" ||
        error.name === "AbortError"
      ) {
        return res.status(504).json({
          success: false,
          message: "AI is taking longer than expected. Please try again."
        });
      }

      return res.status(500).json({
        success: false,
        message: "Unable to answer right now. Make sure Ollama is running."
      });
    }
  }
);



// Mark one notification as read
app.patch(
  "/api/notifications/:id/read",
  authenticateToken,
  async (req, res) => {
    try {
      const notificationId = Number(req.params.id);

      if (!Number.isInteger(notificationId) || notificationId <= 0) {
        return res.status(400).json({
          success: false,
          message: "Invalid notification ID."
        });
      }

      const [result] = await db.execute(
        `UPDATE notifications
         SET is_read = 1
         WHERE id = ? AND user_id = ?`,
        [notificationId, req.user.id]
      );

      if (result.affectedRows === 0) {
        return res.status(404).json({
          success: false,
          message: "Notification not found."
        });
      }

      res.json({
        success: true,
        message: "Notification marked as read."
      });
    } catch (error) {
      console.error("Mark notification read error:", error);

      res.status(500).json({
        success: false,
        message: "Failed to update notification."
      });
    }
  }
);

// Mark all notifications as read
app.patch(
  "/api/notifications/read-all",
  authenticateToken,
  async (req, res) => {
    try {
      await db.execute(
        `UPDATE notifications
         SET is_read = 1
         WHERE user_id = ? AND is_read = 0`,
        [req.user.id]
      );

      res.json({
        success: true,
        message: "All notifications marked as read."
      });
    } catch (error) {
      console.error("Mark all notifications read error:", error);

      res.status(500).json({
        success: false,
        message: "Failed to update notifications."
      });
    }
  }
);


/* =========================================
   ADMIN ANNOUNCEMENTS
========================================= */

// GET ALL ANNOUNCEMENTS FOR ADMIN
app.get(
  "/api/admin/announcements",
  authenticateToken,
  requireAdmin,
  async (req, res) => {
    try {
      const [announcements] = await db.execute(`
        SELECT
          a.*,
          u.name AS admin_name
        FROM announcements a
        LEFT JOIN users u ON u.id = a.created_by
        ORDER BY a.created_at DESC
      `);

      res.json({ success: true, announcements });
    } catch (error) {
      console.error("Admin announcements error:", error);
      res.status(500).json({
        success: false,
        message: "Could not load announcements."
      });
    }
  }
);

// CREATE ANNOUNCEMENT
app.post(
  "/api/admin/announcements",
  authenticateToken,
  requireAdmin,
  async (req, res) => {
    try {
      const { title, message, audience } = req.body;

      const allowedAudiences = ["All", "Students", "Teachers"];

      if (
        !title?.trim() ||
        !message?.trim() ||
        !allowedAudiences.includes(audience)
      ) {
        return res.status(400).json({
          success: false,
          message: "Please provide a title, message and valid audience."
        });
      }

      const [result] = await db.execute(
        `INSERT INTO announcements
          (title, message, audience, created_by)
         VALUES (?, ?, ?, ?)`,
        [
          title.trim(),
          message.trim(),
          audience,
          req.user.id
        ]
      );

      res.status(201).json({
        success: true,
        message: "Announcement published successfully.",
        announcementId: result.insertId
      });
    } catch (error) {
      console.error("Create announcement error:", error);
      res.status(500).json({
        success: false,
        message: "Could not publish announcement."
      });
    }
  }
);

// DELETE ANNOUNCEMENT
app.delete(
  "/api/admin/announcements/:id",
  authenticateToken,
  requireAdmin,
  async (req, res) => {
    try {
      const id = Number(req.params.id);

      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
          success: false,
          message: "Invalid announcement ID."
        });
      }

      const [result] = await db.execute(
        "DELETE FROM announcements WHERE id = ?",
        [id]
      );

      if (!result.affectedRows) {
        return res.status(404).json({
          success: false,
          message: "Announcement not found."
        });
      }

      res.json({
        success: true,
        message: "Announcement deleted successfully."
      });
    } catch (error) {
      console.error("Delete announcement error:", error);
      res.status(500).json({
        success: false,
        message: "Could not delete announcement."
      });
    }
  }
);

// GET ANNOUNCEMENTS FOR STUDENTS AND TEACHERS
app.get(
  "/api/announcements",
  authenticateToken,
  async (req, res) => {
    try {
      const role = req.user.role;

      let audience;

      if (role === "student") {
        audience = ["All", "Students"];
      } else if (role === "teacher") {
        audience = ["All", "Teachers"];
      } else {
        audience = ["All"];
      }

      const [announcements] = await db.execute(
        `SELECT id, title, message, audience, created_at
         FROM announcements
         WHERE audience IN (?, ?)
         ORDER BY created_at DESC`,
        audience
      );

      res.json({ success: true, announcements });
    } catch (error) {
      console.error("Fetch announcements error:", error);
      res.status(500).json({
        success: false,
        message: "Could not load announcements."
      });
    }
  }
);


/* =========================================
   REPORTS AND SUPPORT
========================================= */

// STUDENT / TEACHER SUBMITS SUPPORT TICKET
app.post(
  "/api/support/tickets",
  authenticateToken,
  async (req, res) => {
    try {
      const { subject, category, description } = req.body;

      if (
        !subject?.trim() ||
        !description?.trim()
      ) {
        return res.status(400).json({
          success: false,
          message: "Subject and description are required."
        });
      }

      const [result] = await db.execute(
        `INSERT INTO support_tickets
          (user_id, subject, category, description)
         VALUES (?, ?, ?, ?)`,
        [
          req.user.id,
          subject.trim(),
          category?.trim() || "General",
          description.trim()
        ]
      );

      res.status(201).json({
        success: true,
        message: "Your support request has been submitted.",
        ticketId: result.insertId
      });
    } catch (error) {
      console.error("Create support ticket error:", error);
      res.status(500).json({
        success: false,
        message: "Could not submit support request."
      });
    }
  }
);

// ADMIN GETS ALL SUPPORT TICKETS
app.get(
  "/api/admin/support/tickets",
  authenticateToken,
  requireAdmin,
  async (req, res) => {
    try {
      const [tickets] = await db.execute(`
        SELECT
          st.*,
          u.name AS user_name,
          u.email AS user_email,
          u.role AS user_role
        FROM support_tickets st
        JOIN users u ON u.id = st.user_id
        ORDER BY
          CASE st.status
            WHEN 'Open' THEN 1
            WHEN 'In Progress' THEN 2
            ELSE 3
          END,
          st.created_at DESC
      `);

      res.json({ success: true, tickets });
    } catch (error) {
      console.error("Admin support tickets error:", error);
      res.status(500).json({
        success: false,
        message: "Could not load support tickets."
      });
    }
  }
);

// ADMIN UPDATES TICKET STATUS AND REPLY
app.patch(
  "/api/admin/support/tickets/:id",
  authenticateToken,
  requireAdmin,
  async (req, res) => {
    try {
      const id = Number(req.params.id);
      const { status, admin_reply } = req.body;

      const allowedStatuses = [
        "Open",
        "In Progress",
        "Resolved"
      ];

      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
          success: false,
          message: "Invalid ticket ID."
        });
      }

      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid ticket status."
        });
      }

      const [result] = await db.execute(
        `UPDATE support_tickets
         SET status = ?, admin_reply = ?
         WHERE id = ?`,
        [
          status,
          admin_reply?.trim() || null,
          id
        ]
      );

      if (!result.affectedRows) {
        return res.status(404).json({
          success: false,
          message: "Support ticket not found."
        });
      }

      res.json({
        success: true,
        message: "Support ticket updated successfully."
      });
    } catch (error) {
      console.error("Update support ticket error:", error);
      res.status(500).json({
        success: false,
        message: "Could not update support ticket."
      });
    }
  }
);


/* =========================================
   ADMIN ANNOUNCEMENTS API
========================================= */

// Get all announcements
app.get(
  "/api/admin/announcements",
  authenticateToken,
  requireAdmin,
  async (req, res) => {
    try {
      const [announcements] = await db.execute(`
        SELECT
          a.id,
          a.title,
          a.message,
          a.audience,
          a.created_at,
          u.name AS admin_name
        FROM announcements a
        LEFT JOIN users u ON a.created_by = u.id
        ORDER BY a.created_at DESC
      `);

      res.json({
        success: true,
        announcements
      });
    } catch (error) {
      console.error("Fetch announcements error:", error);
      res.status(500).json({
        success: false,
        message: "Failed to fetch announcements"
      });
    }
  }
);

// Create announcement
app.post(
  "/api/admin/announcements",
  authenticateToken,
  requireAdmin,
  async (req, res) => {
    try {
      const { title, message, audience = "all" } = req.body;

      if (!title?.trim() || !message?.trim()) {
        return res.status(400).json({
          success: false,
          message: "Title and message are required"
        });
      }

      if (!["all", "students", "teachers"].includes(audience)) {
        return res.status(400).json({
          success: false,
          message: "Invalid announcement audience"
        });
      }

      const [result] = await db.execute(
        `INSERT INTO announcements
         (title, message, audience, created_by)
         VALUES (?, ?, ?, ?)`,
        [
          title.trim(),
          message.trim(),
          audience,
          req.user.id
        ]
      );

      res.status(201).json({
        success: true,
        message: "Announcement published successfully",
        announcementId: result.insertId
      });
    } catch (error) {
      console.error("Create announcement error:", error);
      res.status(500).json({
        success: false,
        message: "Failed to publish announcement"
      });
    }
  }
);

// Delete announcement
app.delete(
  "/api/admin/announcements/:id",
  authenticateToken,
  requireAdmin,
  async (req, res) => {
    try {
      const announcementId = Number(req.params.id);

      if (!Number.isInteger(announcementId) || announcementId <= 0) {
        return res.status(400).json({
          success: false,
          message: "Invalid announcement ID"
        });
      }

      const [result] = await db.execute(
        "DELETE FROM announcements WHERE id = ?",
        [announcementId]
      );

      if (result.affectedRows === 0) {
        return res.status(404).json({
          success: false,
          message: "Announcement not found"
        });
      }

      res.json({
        success: true,
        message: "Announcement deleted successfully"
      });
    } catch (error) {
      console.error("Delete announcement error:", error);
      res.status(500).json({
        success: false,
        message: "Failed to delete announcement"
      });
    }
  }
);

/* =========================================
   ADMIN SUPPORT TICKETS API
========================================= */

// Get all support tickets
app.get(
  "/api/admin/support-tickets",
  authenticateToken,
  requireAdmin,
  async (req, res) => {
    try {
      const [tickets] = await db.execute(`
        SELECT
          st.id,
          st.user_id,
          st.subject,
          st.category,
          st.message,
          st.status,
          st.admin_reply,
          st.created_at,
          st.updated_at,
          u.name AS user_name,
          u.email AS user_email,
          u.role AS user_role
        FROM support_tickets st
        LEFT JOIN users u ON st.user_id = u.id
        ORDER BY
          CASE st.status
            WHEN 'open' THEN 1
            WHEN 'in-progress' THEN 2
            ELSE 3
          END,
          st.created_at DESC
      `);

      res.json({
        success: true,
        tickets
      });
    } catch (error) {
      console.error("Fetch support tickets error:", error);
      res.status(500).json({
        success: false,
        message: "Failed to fetch support tickets"
      });
    }
  }
);

// Update ticket status and admin reply
app.patch(
  "/api/admin/support-tickets/:id",
  authenticateToken,
  requireAdmin,
  async (req, res) => {
    try {
      const ticketId = Number(req.params.id);
      const { status, admin_reply } = req.body;

      if (!Number.isInteger(ticketId) || ticketId <= 0) {
        return res.status(400).json({
          success: false,
          message: "Invalid ticket ID"
        });
      }

      if (
        !["open", "in-progress", "resolved"].includes(status)
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid ticket status"
        });
      }

      const [result] = await db.execute(
        `UPDATE support_tickets
         SET status = ?, admin_reply = ?
         WHERE id = ?`,
        [
          status,
          typeof admin_reply === "string" ? admin_reply.trim() : null,
          ticketId
        ]
      );

      if (result.affectedRows === 0) {
        return res.status(404).json({
          success: false,
          message: "Support ticket not found"
        });
      }

      res.json({
        success: true,
        message: "Support ticket updated successfully"
      });
    } catch (error) {
      console.error("Update support ticket error:", error);
      res.status(500).json({
        success: false,
        message: "Failed to update support ticket"
      });
    }
  }
);

/* =========================================
   ADMIN REPORTS API
========================================= */

app.get(
  "/api/admin/reports",
  authenticateToken,
  requireAdmin,
  async (req, res) => {
    try {
      // User statistics
      const [userStats] = await db.execute(`
        SELECT
          COUNT(*) AS total_users,
          SUM(role = 'student') AS total_students,
          SUM(role = 'teacher') AS total_teachers,
          SUM(role = 'admin') AS total_admins,
          SUM(status = 'pending' AND role = 'teacher') AS pending_teachers
        FROM users
      `);

      // Quiz attempt statistics
      const [quizStats] = await db.execute(`
        SELECT
          COUNT(*) AS total_attempts,
          ROUND(AVG(percentage), 2) AS average_percentage,
          SUM(status = 'completed') AS completed_attempts
        FROM quiz_attempts
      `);

      // Monthly user registrations (last 6 months)
      const [monthlyRegistrations] = await db.execute(`
        SELECT
          DATE_FORMAT(created_at, '%Y-%m') AS month,
          COUNT(*) AS registrations
        FROM users
        WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 5 MONTH)
        GROUP BY DATE_FORMAT(created_at, '%Y-%m')
        ORDER BY month ASC
      `);

      // Support ticket statistics
      const [ticketStats] = await db.execute(`
        SELECT
          COUNT(*) AS total_tickets,
          SUM(status = 'open') AS open_tickets,
          SUM(status = 'in-progress') AS in_progress_tickets,
          SUM(status = 'resolved') AS resolved_tickets
        FROM support_tickets
      `);

      res.json({
        success: true,
        reports: {
          users: userStats[0],
          quizzes: quizStats[0],
          registrations: monthlyRegistrations,
          support: ticketStats[0]
        }
      });
    } catch (error) {
      console.error("Admin reports error:", error);

      res.status(500).json({
        success: false,
        message: "Failed to generate admin reports"
      });
    }
  }
);

/* =========================================
   STUDENT & TEACHER ANNOUNCEMENTS API
========================================= */

app.get(
  "/api/announcements",
  authenticateToken,
  async (req, res) => {
    try {
      const role = req.user.role;

      if (!["student", "teacher", "admin"].includes(role)) {
        return res.status(403).json({
          success: false,
          message: "Access denied"
        });
      }

      const [announcements] = await db.execute(
        `SELECT
          id,
          title,
          message,
          audience,
          created_at
         FROM announcements
         WHERE audience = 'all'
            OR audience = ?
         ORDER BY created_at DESC`,
        [role]
      );

      res.json({
        success: true,
        announcements
      });
    } catch (error) {
      console.error("Fetch user announcements error:", error);

      res.status(500).json({
        success: false,
        message: "Failed to load announcements"
      });
    }
  }
);



// ==========================================
// START SERVER AFTER DATABASE IS READY
// ==========================================


async function startServer() {
  try {
    await db.query("SELECT 1");

    console.log("MySQL connection successful.");

    await prepareDatabase();

    // Check reminders immediately when the server starts
    await sendStudyTaskReminders();

    // Automatically check reminders every hour
    setInterval(() => {
      sendStudyTaskReminders().catch((error) => {
        console.error("Scheduled reminder error:", error);
      });
    }, 60 * 60 * 1000);

    app.listen(PORT, () => {
      console.log(
        `QUIZORA backend running at http://localhost:${PORT}`
      );

      console.log(
        "Study Planner automatic reminders are enabled."
      );
    });

  } catch (error) {
    console.error(
      "Could not start QUIZORA backend:",
      error.message
    );

    process.exit(1);
  }
}

startServer();