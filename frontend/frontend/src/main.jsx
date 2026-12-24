
import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Routes, Route } from "react-router-dom";

import App from "./App";
import Student from "./pages/Student";
import Admin from "./pages/Admin";
import Quiz from "./pages/Quiz";
import Profile from "./pages/Profile";
import Teacher from "./pages/Teacher";
import Results from "./pages/Results";
import Leaderboard from "./pages/Leaderboard";
import Achievements from "./pages/Achievements";
import Challenges from "./pages/Challenges";
import AIGenerator from "./pages/AIGenerator";
import DoubtSolver from "./pages/DoubtSolver";
import StudyPlanner from "./pages/StudyPlanner";
import MyQuizzes from "./pages/MyQuizzes";
import StudentAssignments from "./pages/StudentAssignments";

import StudentLayout from "./pages/StudentLayout";
import { registerSW } from "virtual:pwa-register";
import "./index.css";

function StudentPage({ children }) {
  return <StudentLayout>{children}</StudentLayout>;
}
registerSW({
  immediate: true,
});

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<App />} />

        {/* Student dashboard - existing component */}
        <Route path="/student" element={<Student />} />

        {/* Student pages - shared hamburger navigation */}
        <Route
          path="/quiz/:id"
          element={<StudentPage><Quiz /></StudentPage>}
        />

        <Route
          path="/profile"
          element={<StudentPage><Profile /></StudentPage>}
        />

        <Route
          path="/results"
          element={<StudentPage><Results /></StudentPage>}
        />

        <Route
          path="/leaderboard"
          element={<StudentPage><Leaderboard /></StudentPage>}
        />

        <Route
          path="/achievements"
          element={<StudentPage><Achievements /></StudentPage>}
        />

        <Route
          path="/challenges"
          element={<StudentPage><Challenges /></StudentPage>}
        />

        <Route
          path="/doubt-solver"
          element={<StudentPage><DoubtSolver /></StudentPage>}
        />

        <Route
          path="/study-planner"
          element={<StudentPage><StudyPlanner /></StudentPage>}
        />

        <Route
          path="/my-quizzes"
          element={<StudentPage><MyQuizzes /></StudentPage>}
        />

        <Route
          path="/student-assignments"
          element={<StudentPage><StudentAssignments /></StudentPage>}
        />

        {/* Teacher and admin pages */}
        <Route path="/admin" element={<Admin />} />
        <Route path="/teacher" element={<Teacher />} />
        <Route path="/ai-generator" element={<AIGenerator />} />
      </Routes>
    </BrowserRouter>
  </React.StrictMode>
);
