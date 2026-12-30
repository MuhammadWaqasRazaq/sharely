import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

// Yeh component un pages ki hifazat karta hai jo sirf login user dekh sakta hai.
// Agar user login nahi hai, to usay seedha login page par bhej deta hai.
function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <p className="p-10 text-center">Loading...</p>;
  }

  if (!user) {
    return <Navigate to="/login" />;
  }

  return children;
}

export default ProtectedRoute;
