import { useRef, useCallback, useEffect, useState } from "react";
import { Search, LogOut, LayoutGrid, Columns3 } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ThemeToggle } from "@/components/ThemeToggle";
import CreateNote from "@/components/CreateNote";
import type { LayoutMode } from "@/hooks/useLayoutMode";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface HeaderProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onCreateNote?: (note: { title: string; content: string; color: string; is_pinned: boolean; is_checklist: boolean }) => Promise<any>;
  layoutMode: LayoutMode;
  onToggleLayout: () => void;
}

const Header = ({ searchQuery, onSearchChange, onCreateNote, layoutMode, onToggleLayout }: HeaderProps) => {
  const { user, signOut } = useAuth();
  const inputRef = useRef<HTMLInputElement>(null);
  const [localQuery, setLocalQuery] = useState(searchQuery);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();

  // Sync external → local when parent resets
  useEffect(() => {
    setLocalQuery(searchQuery);
  }, [searchQuery]);

  const handleSearchInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setLocalQuery(val);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => onSearchChange(val), 150);
  }, [onSearchChange]);

  useEffect(() => {
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, []);

  const initials = user?.user_metadata?.full_name
    ?.split(" ")
    .map((n: string) => n[0])
    .join("")
    .toUpperCase() || user?.email?.[0]?.toUpperCase() || "?";

  return (
    <header className="sticky top-0 z-30 mx-3 mt-3 md:mx-6 md:mt-4">
      <div className="glass-elevated flex h-[60px] items-center gap-2 sm:gap-3 px-3 sm:px-5 rounded-[20px] pl-14 sm:pl-16">
        {onCreateNote && <CreateNote onCreateNote={onCreateNote} />}

        <div className="flex-1 min-w-0">
          <div className="relative">
            <label htmlFor="search-notes" className="sr-only">Search notes</label>
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <input
              ref={inputRef}
              id="search-notes"
              type="search"
              placeholder="Search notes..."
              value={localQuery}
              onChange={handleSearchInput}
              className="glass-input w-full h-9 pl-10 pr-4 text-sm text-foreground placeholder:text-muted-foreground outline-none"
            />
          </div>
        </div>

        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <button
            onClick={onToggleLayout}
            className="glass-button rounded-full p-2 outline-none w-9 h-9 flex items-center justify-center"
            aria-label={layoutMode === "card" ? "Switch to grid view" : "Switch to card view"}
          >
            {layoutMode === "card" ? (
              <LayoutGrid className="h-4 w-4" />
            ) : (
              <Columns3 className="h-4 w-4" />
            )}
          </button>

          <div className="hidden sm:block">
            <ThemeToggle />
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="glass-button rounded-full p-0.5 outline-none" aria-label="Account menu">
                <Avatar className="h-8 w-8">
                  <AvatarFallback className="bg-primary/20 text-primary text-xs font-semibold">
                    {initials}
                  </AvatarFallback>
                </Avatar>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48 glass-modal border-0 p-1.5">
              <div className="px-2 py-1.5 text-sm text-muted-foreground truncate">
                {user?.email}
              </div>
              <DropdownMenuSeparator className="bg-white/10" />
              <div className="flex items-center justify-between px-2 py-1.5 sm:hidden">
                <span className="text-sm">Theme</span>
                <ThemeToggle />
              </div>
              <DropdownMenuSeparator className="bg-white/10 sm:hidden" />
              <DropdownMenuItem onClick={signOut} className="gap-2 cursor-pointer text-destructive rounded-lg">
                <LogOut className="h-4 w-4" />
                Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
};

export default Header;
