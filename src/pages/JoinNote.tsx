import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useNotes } from "@/hooks/useNotes";

const JoinNote = () => {
  const { token } = useParams<{ token: string }>();
  const { user, loading: authLoading } = useAuth();
  const { joinViaShareToken } = useNotes();
  const navigate = useNavigate();
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    if (authLoading || !token) return;
    if (!user) {
      // Store token and redirect to login
      sessionStorage.setItem("join_token", token);
      navigate("/");
      return;
    }

    const join = async () => {
      setJoining(true);
      await joinViaShareToken(token);
      navigate("/");
    };
    join();
  }, [user, authLoading, token]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="text-center space-y-3">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent mx-auto" />
        <p className="text-muted-foreground">
          {authLoading ? "Loading..." : joining ? "Joining note..." : "Redirecting..."}
        </p>
      </div>
    </div>
  );
};

export default JoinNote;
