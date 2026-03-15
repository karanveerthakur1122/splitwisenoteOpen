import { useState, memo } from "react";
import { Button } from "@/components/ui/button";
import { Download, X, Share } from "lucide-react";
import { useInstallPrompt } from "@/hooks/useInstallPrompt";

const InstallBanner = memo(() => {
  const { isInstallable, isInstalled, isIOS, promptInstall, hasNativePrompt } = useInstallPrompt();
  const [dismissed, setDismissed] = useState(() => !!localStorage.getItem("install_dismissed"));

  if (!isInstallable || isInstalled || dismissed) return null;

  const handleDismiss = () => {
    setDismissed(true);
    localStorage.setItem("install_dismissed", "1");
  };

  return (
    <div className="fixed bottom-4 left-4 right-4 z-50 mx-auto max-w-sm animate-in slide-in-from-bottom-4 duration-300">
      <div className="rounded-2xl border bg-card p-4 shadow-xl space-y-3">
        <div className="flex items-start gap-3">
          <div className="h-11 w-11 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
            <Download className="h-5 w-5 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold">Install Expense Notes</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              {isIOS
                ? "Add to your home screen for offline access & instant loading"
                : "Install for offline access & instant loading"}
            </p>
          </div>
          <button
            onClick={handleDismiss}
            className="shrink-0 text-muted-foreground hover:text-foreground mt-0.5"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {isIOS && !hasNativePrompt ? (
          <div className="flex items-center gap-2 rounded-lg bg-secondary/60 p-2.5">
            <Share className="h-4 w-4 text-primary shrink-0" />
            <p className="text-xs text-muted-foreground">
              Tap <span className="font-semibold text-foreground">Share</span> in your browser, then{" "}
              <span className="font-semibold text-foreground">Add to Home Screen</span>
            </p>
          </div>
        ) : (
          <Button className="w-full h-9 gap-2" onClick={promptInstall}>
            <Download className="h-4 w-4" />
            Install App
          </Button>
        )}
      </div>
    </div>
  );
});
InstallBanner.displayName = "InstallBanner";

export default InstallBanner;
