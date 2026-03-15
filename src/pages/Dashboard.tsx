import { useState, useCallback } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useNotes, type Note } from "@/hooks/useNotes";
import Header from "@/components/Header";
import CreateNote from "@/components/CreateNote";
import NoteGrid from "@/components/NoteGrid";
import NoteEditorDialog from "@/components/NoteEditorDialog";
import ShareDialog from "@/components/ShareDialog";
import ExpenseResultsDialog from "@/components/ExpenseResultsDialog";
import QuotaExhaustedDialog from "@/components/QuotaExhaustedDialog";
import Settings from "@/pages/Settings";
import { supabase } from "@/integrations/supabase/client";
import { computeSettlements, type Transaction, type Settlement } from "@/lib/settlements";
import { useRealtimeNotesList } from "@/hooks/useRealtimeNote";
import { toast } from "sonner";

const Dashboard = () => {
  const { user } = useAuth();
  const {
    pinnedNotes, otherNotes, sharedWithMe, loading, searchQuery, setSearchQuery,
    createNote, updateNote, deleteNote,
    generateShareToken, removeShareToken,
    addCollaborator, removeCollaborator, updateCollaboratorPermission, getCollaborators,
    refetch,
  } = useNotes();

  useRealtimeNotesList(useCallback(() => { refetch(); }, [refetch]));
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [sharingNote, setSharingNote] = useState<Note | null>(null);
  const [showSettings, setShowSettings] = useState(false);

  // Expense analysis state
  const [expenseDialogOpen, setExpenseDialogOpen] = useState(false);
  const [expenseLoading, setExpenseLoading] = useState(false);
  const [expenseError, setExpenseError] = useState<string | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [settlements, setSettlements] = useState<Settlement[]>([]);

  // Quota dialog state
  const [quotaDialogOpen, setQuotaDialogOpen] = useState(false);
  const [quotaErrorType, setQuotaErrorType] = useState("AI_QUOTA_EXCEEDED");

  // Request lock ref
  const [analyzeDisabled, setAnalyzeDisabled] = useState(false);

  const handleAnalyzeExpenses = async (note: Note) => {
    if (analyzeDisabled) return;
    setAnalyzeDisabled(true);
    setExpenseDialogOpen(true);
    setExpenseLoading(true);
    setExpenseError(null);
    setTransactions([]);
    setSettlements([]);

    try {
      // Token estimate warning
      const estTokens = Math.ceil(note.content.length / 4);
      if (estTokens > 500) {
        toast.warning("Large note detected. Content will be truncated to save tokens.");
      }

      const { data, error } = await supabase.functions.invoke("parse-expenses", {
        body: { noteContent: note.content },
      });

      if (error) {
        const errMsg = typeof error === 'object' && 'message' in error ? error.message : String(error);
        if (errMsg.includes("429") || errMsg.includes("rate limit")) {
          toast.error("Rate limit exceeded. Please try again in a moment.");
          throw new Error("Rate limit exceeded");
        }
        throw new Error(errMsg);
      }

      if (data?.errorCode) {
        if (["AI_QUOTA_EXCEEDED", "AI_INVALID_KEY", "AI_PROVIDER_DOWN"].includes(data.errorCode)) {
          setQuotaErrorType(data.errorCode);
          setQuotaDialogOpen(true);
          throw new Error(data.error);
        }
        if (data.errorCode === "AI_RATE_LIMIT") {
          toast.error("Rate limit exceeded. Please try again in a moment.");
          throw new Error(data.error);
        }
      }

      if (data?.error && !data?.transactions) {
        // Fallback: try regex parsing
        const txns = regexFallbackParse(note.content);
        if (txns.length > 0) {
          setTransactions(txns);
          setSettlements(computeSettlements(txns));
          toast.info("AI unavailable. Used basic parser instead.");
          return;
        }
        throw new Error(data.error);
      }

      const txns: Transaction[] = data?.transactions || [];
      setTransactions(txns);
      setSettlements(computeSettlements(txns));
    } catch (err: any) {
      setExpenseError(err.message || "Failed to analyze expenses");
    } finally {
      setExpenseLoading(false);
      // Re-enable after 3 seconds
      setTimeout(() => setAnalyzeDisabled(false), 3000);
    }
  };

  // Regex fallback parser
  const regexFallbackParse = (text: string): Transaction[] => {
    const lines = text.split("\n").filter(l => l.trim());
    const txns: Transaction[] = [];
    for (const line of lines) {
      const match = line.match(/^(.+?):\s*(.+)$/);
      if (!match) continue;
      const payer = match[1].trim();
      const itemsPart = match[2];
      const itemMatches = [...itemsPart.matchAll(/(\d+(?:\.\d+)?)\s+([a-zA-Z\s]+)/g)];
      if (itemMatches.length === 0) continue;
      const items = itemMatches.map(m => ({ name: m[2].trim(), amount: parseFloat(m[1]) }));
      const total = items.reduce((s, i) => s + i.amount, 0);
      txns.push({ payer, receiver: "Group", items, total });
    }
    return txns;
  };

  if (showSettings) {
    return <Settings onBack={() => setShowSettings(false)} />;
  }

  return (
    <div className="min-h-screen bg-background">
      <Header
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onOpenSettings={() => setShowSettings(true)}
      />
      <main className="pt-6">
        <CreateNote onCreateNote={createNote} />
        <NoteGrid
          pinnedNotes={pinnedNotes}
          otherNotes={otherNotes}
          sharedNotes={sharedWithMe}
          onUpdate={updateNote}
          onDelete={deleteNote}
          onClickNote={setEditingNote}
          onShare={setSharingNote}
          loading={loading}
        />
      </main>
      <NoteEditorDialog
        note={editingNote}
        open={!!editingNote}
        onOpenChange={(open) => !open && setEditingNote(null)}
        onUpdate={updateNote}
        onDelete={deleteNote}
        onShare={(note) => {
          setEditingNote(null);
          setSharingNote(note);
        }}
        onAnalyzeExpenses={handleAnalyzeExpenses}
      />
      <ShareDialog
        note={sharingNote}
        open={!!sharingNote}
        onOpenChange={(open) => !open && setSharingNote(null)}
        onGenerateShareToken={generateShareToken}
        onRemoveShareToken={removeShareToken}
        onAddCollaborator={addCollaborator}
        onRemoveCollaborator={removeCollaborator}
        onUpdatePermission={updateCollaboratorPermission}
        onGetCollaborators={getCollaborators}
      />
      <ExpenseResultsDialog
        open={expenseDialogOpen}
        onOpenChange={setExpenseDialogOpen}
        transactions={transactions}
        settlements={settlements}
        loading={expenseLoading}
        error={expenseError}
      />
      <QuotaExhaustedDialog
        open={quotaDialogOpen}
        onOpenChange={setQuotaDialogOpen}
        onOpenSettings={() => setShowSettings(true)}
        errorType={quotaErrorType}
      />
    </div>
  );
};

export default Dashboard;
