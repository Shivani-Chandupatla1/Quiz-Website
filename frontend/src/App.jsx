// =============================================================================
// All the pages (routes) of the app.
//   /                 public home
//   /about            public
//   /login, /signup   logged-out visitors only
//   /student          student dashboard
//   /quiz/:course     take a course's quiz (students)
//   /admin/...        admin panel (admins)
// =============================================================================
import { Navigate, Route, Routes } from "react-router-dom";
import { GuestOnly, RequireRole } from "./auth";
import Navbar from "./components/Navbar";
import Home from "./pages/Home";
import About from "./pages/About";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import StudentDashboard from "./pages/StudentDashboard";
import QuizPage from "./pages/QuizPage";
import NotFound from "./pages/NotFound";
import AdminLayout from "./pages/admin/AdminLayout";
import AdminOverview from "./pages/admin/AdminOverview";
import AdminQuestions from "./pages/admin/AdminQuestions";
import AdminResults from "./pages/admin/AdminResults";

export default function App() {
  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/login" element={<GuestOnly><Login /></GuestOnly>} />
        <Route path="/signup" element={<GuestOnly><Signup /></GuestOnly>} />

        <Route path="/student" element={<RequireRole role="student"><StudentDashboard /></RequireRole>} />
        <Route path="/quiz" element={<Navigate to="/student" replace />} />
        <Route path="/quiz/:course" element={<RequireRole role="student"><QuizPage /></RequireRole>} />

        <Route path="/admin" element={<RequireRole role="admin"><AdminLayout /></RequireRole>}>
          <Route index element={<AdminOverview />} />
          <Route path="results" element={<AdminResults />} />
          <Route path="questions" element={<AdminQuestions />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
}
