import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { AlertTriangle } from "lucide-react";

interface QuotaExhaustedDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onOpenSettings: () => void;
  errorType?: string;
}

const errorMessages: Record<string, { title: string; description: string }> = {
  AI_QUOTA_EXCEEDED: {
    title: "AI Usage Limit Reached",
    description: "Your AI API quota has been exhausted. Please add another API key in Settings → AI Settings to continue using AI features.",
  },
  AI_RATE_LIMIT: {
    title: "Rate Limit Exceeded",
    description: "Too many requests. Please wait a moment and try again.",
  },
  AI_INVALID_KEY: {
    title: "Invalid API Key",
    description: "Your API key is invalid or expired. Please update it in Settings → AI Settings.",
  },
  AI_PROVIDER_DOWN: {
    title: "AI Provider Unavailable",
    description: "The AI provider is currently down. Please try again later or switch to a different provider in Settings → AI Settings.",
  },
};

const QuotaExhaustedDialog = ({ open, onOpenChange, onOpenSettings, errorType = "AI_QUOTA_EXCEEDED" }: QuotaExhaustedDialogProps) => {
  const msg = errorMessages[errorType] || errorMessages.AI_QUOTA_EXCEEDED;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-destructive/10">
              <AlertTriangle className="h-5 w-5 text-destructive" />
            </div>
            <div>
              <DialogTitle>{msg.title}</DialogTitle>
              <DialogDescription className="mt-1">{msg.description}</DialogDescription>
            </div>
          </div>
        </DialogHeader>
        <div className="flex gap-2 pt-2">
          <Button variant="outline" className="flex-1" onClick={() => onOpenChange(false)}>
            Dismiss
          </Button>
          <Button
            className="flex-1"
            onClick={() => {
              onOpenChange(false);
              onOpenSettings();
            }}
          >
            Open AI Settings
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default QuotaExhaustedDialog;
