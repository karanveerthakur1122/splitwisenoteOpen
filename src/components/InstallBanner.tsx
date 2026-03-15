import { useState, memo } from "react";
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
      <div className="glass-elevated rounded-2xl p-4 space-y-3">
        <div className="flex items-start gap-3 relative z-10">
          <div className="glass-button rounded-xl p-2.5">
            <Download className="h-5 w-5 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-foreground">Install Expense Notes</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              {isIOS
                ? "Add to your home screen for offline access & instant loading"
                : "Install for offline access & instant loading"}
            </p>
          </div>
          <button
            onClick={handleDismiss}
            className="shrink-0 text-muted-foreground hover:text-foreground mt-0.5 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="relative z-10">
          {isIOS && !hasNativePrompt ? (
            <div className="flex items-center gap-2 rounded-xl bg-white/5 p-3 border border-white/8">
              <Share className="h-4 w-4 text-primary shrink-0" />
              <p className="text-xs text-muted-foreground">
                Tap <span className="font-semibold text-foreground">Share</span> in your browser, then{" "}
                <span className="font-semibold text-foreground">Add to Home Screen</span>
              </p>
            </div>
          ) : (
            <button
              onClick={promptInstall}
              className="glass-button w-full h-10 text-sm font-semibold text-foreground bg-primary/15 hover:bg-primary/25 border-primary/25"
            >
              <Download className="h-4 w-4 mr-2 inline" />
              Install App
            </button>
          )}
        </div>
      </div>
    </div>
  );
});
InstallBanner.displayName = "InstallBanner";

export default InstallBanner;
