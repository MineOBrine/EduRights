import { useEffect } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import Navbar from "./components/Navbar";
import AchievementToasts from "./components/AchievementToasts";
import HelpButton from "./components/HelpButton";
import LockedModal from "./components/LockedModal";
import Auth from "./pages/Auth";
import Home from "./pages/Home";
import Scenarios from "./pages/Scenarios";
import Hub from "./pages/Hub";
import Story from "./pages/Story";
import Play from "./pages/Play";
import Profile from "./pages/Profile";
import Progress from "./pages/Progress";
import Help from "./pages/Help";
import Feedback from "./pages/Feedback";
import KnowledgeHub from "./pages/KnowledgeHub";
import Admin from "./pages/Admin";
import AdminUser from "./pages/AdminUser";
import AdminUsers from "./pages/AdminUsers";
import AdminReports from "./pages/AdminReports";
import AdminRequestNotice from "./components/AdminRequestNotice";

// Player pages: must be logged in AND not an admin
function PlayerOnly({ children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === "admin") return <Navigate to="/admin" replace />;
  return children;
}

// Admin pages: must be logged in AND an admin
function AdminOnly({ children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== "admin") return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  const { user } = useAuth();
  const isPlayer = user && user.role !== "admin";

  // adds the "admin-theme" class to <body> only while an admin is logged in
  useEffect(() => {
    document.body.classList.toggle("admin-theme", user?.role === "admin");
  }, [user?.role]);

  return (
    <>
      {user && <Navbar />}
      <AdminRequestNotice />
      {isPlayer && <AchievementToasts />}
      {isPlayer && <HelpButton />}
      {isPlayer && <LockedModal />}
      <Routes>
        <Route path="/login" element={<Auth mode="login" />} />
        <Route path="/signup" element={<Auth mode="signup" />} />

        {/* Player routes */}
        <Route path="/" element={<PlayerOnly><Home /></PlayerOnly>} />
        <Route path="/scenarios" element={<PlayerOnly><Scenarios /></PlayerOnly>} />
        <Route path="/module/:moduleId" element={<PlayerOnly><Hub /></PlayerOnly>} />
        <Route path="/story/:moduleId/:storyId" element={<PlayerOnly><Story /></PlayerOnly>} />
        <Route path="/play/:moduleId/:storyId" element={<PlayerOnly><Play /></PlayerOnly>} />
        <Route path="/progress" element={<PlayerOnly><Progress /></PlayerOnly>} />
        <Route path="/profile" element={<PlayerOnly><Profile /></PlayerOnly>} />
        <Route path="/knowledge" element={<PlayerOnly><KnowledgeHub /></PlayerOnly>} />
        <Route path="/help" element={<PlayerOnly><Help /></PlayerOnly>} />
        <Route path="/feedback" element={<PlayerOnly><Feedback /></PlayerOnly>} />

        {/* Admin routes */}
        <Route path="/admin" element={<AdminOnly><Admin /></AdminOnly>} />
        <Route path="/admin/users" element={<AdminOnly><AdminUsers /></AdminOnly>} />
        <Route path="/admin/users/:userId" element={<AdminOnly><AdminUser /></AdminOnly>} />
        <Route path="/admin/reports" element={<AdminOnly><AdminReports /></AdminOnly>} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}