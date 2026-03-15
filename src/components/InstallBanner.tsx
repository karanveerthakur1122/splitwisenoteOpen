import { useState, useEffect, memo } from "react";
import { Button } from "@/components/ui/button";
import { Download, X } from "lucide-react";
import { useInstallPrompt } from "@/hooks/useInstallPrompt";

const InstallBanner = memo(() => {
  const { isInstallable, isInstalled, promptInstall } = useInstallPrompt();
  const [dismissed, setDismissed] = useState(false);
  const [show, setShow] = useState(false);

  useEffect(() => {
    // Show after second visit
    const visits = parseInt(localStorage.getItem("app_visits") || "0", 10) + 1;
    localStorage.setItem("app_visits", String(visits));
    if (visits >= 2 && !localStorage.getItem("install_dismissed")) {
      setShow(true);
    }
  }, []);

  if (!isInstallable || isInstalled || dismissed || !show) return null;

  const handleDismiss = () => {
    setDismissed(true);
    localStorage.setItem("install_dismissed", "1");
  };

  return (
    <div className="fixed bottom-4 left-4 right-4 z-50 mx-auto max-w-sm animate-in slide-in-from-bottom-4 duration-300">
      <div className="flex items-center gap-3 rounded-xl border bg-card p-3.5 shadow-lg">
        <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
          <Download className="h-5 w-5 text-primary" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium">Install App</p>
          <p className="text-xs text-muted-foreground">Works offline & loads instantly</p>
        </div>
        <Button size="sm" className="shrink-0 h-8" onClick={promptInstall}>
          Install
        </Button>
        <button onClick={handleDismiss} className="shrink-0 text-muted-foreground hover:text-foreground">
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
});
InstallBanner.displayName = "InstallBanner";

export default InstallBanner;
