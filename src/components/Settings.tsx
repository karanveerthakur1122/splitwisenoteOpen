import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { User, Palette, Save, Lock } from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";

const Settings = () => {
  const { user } = useAuth();
  const [displayName, setDisplayName] = useState("");
  const [loading, setLoading] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordLoading, setPasswordLoading] = useState(false);

  useEffect(() => {
    if (!user) return;

    const fetchProfile = async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("display_name")
        .eq("user_id", user.id)
        .single();

      if (!error && data) {
        setDisplayName(data.display_name || "");
      }
    };

    fetchProfile();
  }, [user]);

  const handleUpdateProfile = async () => {
    if (!user) return;
    setLoading(true);

    const { error } = await supabase
      .from("profiles")
      .update({ display_name: displayName })
      .eq("user_id", user.id);

    setLoading(false);

    if (error) {
      toast.error("Failed to update profile");
      return;
    }

    toast.success("Profile updated successfully");
  };

  const handleChangePassword = async () => {
    if (!newPassword || !confirmPassword) {
      toast.error("Please fill in both password fields");
      return;
    }
    if (newPassword.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    setPasswordLoading(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setPasswordLoading(false);

    if (error) {
      toast.error(error.message);
      return;
    }

    toast.success("Password updated successfully!");
    setNewPassword("");
    setConfirmPassword("");
  };

  return (
    <div className="max-w-2xl mx-auto w-full animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="mb-8">
        <h2 className="text-3xl font-display font-semibold tracking-tight text-foreground">Settings</h2>
        <p className="text-muted-foreground mt-1">Manage your account preferences and application layout.</p>
      </div>

      <div className="space-y-6">
        {/* Profile Section */}
        <section className="glass-panel p-6 rounded-2xl">
          <div className="flex items-center gap-3 mb-5 border-b border-white/10 pb-4">
            <div className="p-2 bg-primary/10 text-primary rounded-lg">
              <User className="h-5 w-5" />
            </div>
            <h3 className="text-lg font-medium">Profile Configuration</h3>
          </div>

          <div className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="email" className="text-sm font-medium opacity-80">Email Address (Read-only)</label>
              <Input
                id="email"
                type="text"
                value={user?.email || ""}
                disabled
                className="bg-muted/50 text-muted-foreground cursor-not-allowed"
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="displayName" className="text-sm font-medium">Display Name</label>
              <div className="flex flex-col sm:flex-row gap-3">
                <Input
                  id="displayName"
                  type="text"
                  placeholder="Enter your display name"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="flex-1 bg-white/5 border-white/10 focus-visible:ring-primary/50"
                  maxLength={50}
                />
                <Button 
                  onClick={handleUpdateProfile} 
                  disabled={loading}
                  className="gap-2 shrink-0 bg-primary/90 hover:bg-primary shadow-lg shadow-primary/20 backdrop-blur-sm w-full sm:w-auto"
                >
                  <Save className="h-4 w-4" />
                  {loading ? "Saving..." : "Save"}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">This name is visible to collaborators on shared notes.</p>
            </div>
          </div>
        </section>

        {/* Security Section */}
        <section className="glass-panel p-6 rounded-2xl">
          <div className="flex items-center gap-3 mb-5 border-b border-white/10 pb-4">
            <div className="p-2 bg-primary/10 text-primary rounded-lg">
              <Lock className="h-5 w-5" />
            </div>
            <h3 className="text-lg font-medium">Security</h3>
          </div>

          <div className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="newPassword" className="text-sm font-medium">New Password</label>
              <Input
                id="newPassword"
                type="password"
                placeholder="Enter new password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="bg-white/5 border-white/10 focus-visible:ring-primary/50"
                minLength={6}
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="confirmPassword" className="text-sm font-medium">Confirm New Password</label>
              <Input
                id="confirmPassword"
                type="password"
                placeholder="Confirm new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="bg-white/5 border-white/10 focus-visible:ring-primary/50"
                minLength={6}
              />
            </div>

            <Button 
              onClick={handleChangePassword} 
              disabled={passwordLoading || !newPassword || !confirmPassword}
              className="gap-2 bg-primary/90 hover:bg-primary shadow-lg shadow-primary/20 backdrop-blur-sm w-full sm:w-auto"
            >
              <Lock className="h-4 w-4" />
              {passwordLoading ? "Updating..." : "Change Password"}
            </Button>
            <p className="text-xs text-muted-foreground">Password must be at least 6 characters long.</p>
          </div>
        </section>

        {/* Appearance Section */}
        <section className="glass-panel p-6 rounded-2xl">
          <div className="flex items-center gap-3 mb-5 border-b border-white/10 pb-4">
            <div className="p-2 bg-primary/10 text-primary rounded-lg">
              <Palette className="h-5 w-5" />
            </div>
            <h3 className="text-lg font-medium">Appearance</h3>
          </div>

          <div className="flex items-center justify-between p-4 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors">
            <div>
              <p className="font-medium">Application Theme</p>
              <p className="text-sm text-muted-foreground">Toggle between light and dark mode styling</p>
            </div>
            <ThemeToggle />
          </div>
        </section>
      </div>
    </div>
  );
};

export default Settings;
