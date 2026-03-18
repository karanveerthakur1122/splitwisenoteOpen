import { useEffect, useState } from "react";
import { format } from "date-fns";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { supabase } from "@/integrations/supabase/client";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { History, Plus, Trash2 } from "lucide-react";

interface ExpenseAudit {
  id: string;
  note_id: string;
  user_id: string;
  action: "ADD" | "DELETE";
  entity_type: "EXPENSE" | "ITEM";
  details: any;
  created_at: string;
  user_email?: string;
  user_name?: string;
}

interface ExpenseHistorySheetProps {
  noteId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const ExpenseHistorySheet = ({ noteId, open, onOpenChange }: ExpenseHistorySheetProps) => {
  const [logs, setLogs] = useState<ExpenseAudit[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!open || !noteId) return;

    const fetchLogs = async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from("expense_audits" as any)
        .select(`
          *,
          profiles:user_id(display_name, email)
        `)
        .eq("note_id", noteId)
        .order("created_at", { ascending: false })
        .limit(50);

      if (!error && data) {
        const mapped = data.map((d: any) => ({
          ...d,
          user_email: d.profiles?.email,
          user_name: d.profiles?.display_name || d.profiles?.email || "Unknown User",
        }));
        setLogs(mapped);
      }
      setLoading(false);
    };

    fetchLogs();

    const channel = supabase
      .channel(`audits-${noteId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "expense_audits", filter: `note_id=eq.${noteId}` }, () => {
        fetchLogs();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [open, noteId]);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-[400px] sm:w-[540px] border-l border-white/10 glass-modal p-0 flex flex-col">
        <SheetHeader className="p-6 border-b border-white/10 shrink-0">
          <SheetTitle className="flex items-center gap-2 text-lg">
            <History className="h-5 w-5 text-primary" />
            Expense History
          </SheetTitle>
        </SheetHeader>
        
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {loading ? (
            <div className="text-center text-sm text-muted-foreground mt-10">Loading history...</div>
          ) : logs.length === 0 ? (
            <div className="text-center text-sm text-muted-foreground mt-10">No history events recorded yet.</div>
          ) : (
            <div className="relative border-l border-white/10 ml-3 space-y-6 pb-6">
              {logs.map((log) => {
                const isAdd = log.action === "ADD";
                const isExpense = log.entity_type === "EXPENSE";
                const date = new Date(log.created_at);
                
                return (
                  <div key={log.id} className="relative pl-6">
                    <div className={`absolute -left-3 top-0 h-6 w-6 rounded-full border-4 border-background flex items-center justify-center ${isAdd ? 'bg-primary' : 'bg-destructive'}`}>
                      {isAdd ? <Plus className="h-3 w-3 text-white" /> : <Trash2 className="h-3 w-3 text-white" />}
                    </div>
                    
                    <div className="flex items-start gap-3">
                      <Avatar className="h-8 w-8 shrink-0">
                        <AvatarFallback className="bg-white/5 text-xs">
                          {log.user_name?.[0]?.toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0 pt-1">
                        <p className="text-sm font-medium leading-none">
                          {log.user_name}
                        </p>
                        <p className="text-sm text-muted-foreground mt-1">
                          {isAdd ? "Added" : "Deleted"} {isExpense ? "an expense" : "an item"}
                          {log.details?.name ? ` ("${log.details.name}")` : ""}
                        </p>
                        <p className="text-xs text-muted-foreground/60 mt-1.5">
                          {format(date, "MMM d, yyyy 'at' h:mm a")}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default ExpenseHistorySheet;
