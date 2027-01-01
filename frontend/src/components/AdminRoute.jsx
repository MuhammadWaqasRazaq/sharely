import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import SplashScreen from "./SplashScreen";

// Yeh component Admin Dashboard ki hifazat karta hai.
// Sirf woh user andar ja sakta hai jiska role admin ho.
function AdminRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) return <SplashScreen />;
  if (!user) return <Navigate to="/login" />;
  if (user.role !== "admin") {
    return (
      <p className="p-10 text-center max-md:p-4">
        Yeh page sirf admin ke liye hai. Pehle apne account ko admin banao, tareeqa README mein hai.
      </p>
    );
  }
  return children;
}

export default AdminRoute;
