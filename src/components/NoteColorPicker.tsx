import { cn } from "@/lib/utils";

const NOTE_COLORS = [
  { name: "default", label: "Default" },
  { name: "coral", label: "Coral" },
  { name: "peach", label: "Peach" },
  { name: "sand", label: "Sand" },
  { name: "mint", label: "Mint" },
  { name: "sage", label: "Sage" },
  { name: "fog", label: "Fog" },
  { name: "storm", label: "Storm" },
  { name: "dusk", label: "Dusk" },
  { name: "blossom", label: "Blossom" },
  { name: "clay", label: "Clay" },
  { name: "chalk", label: "Chalk" },
];

interface NoteColorPickerProps {
  selectedColor: string;
  onSelectColor: (color: string) => void;
}

const NoteColorPicker = ({ selectedColor, onSelectColor }: NoteColorPickerProps) => {
  return (
    <div className="absolute top-full left-0 z-50 mt-1 flex gap-1 rounded-lg border bg-card p-2 shadow-elevated">
      {NOTE_COLORS.map((c) => (
        <button
          key={c.name}
          title={c.label}
          onClick={() => onSelectColor(c.name)}
          className={cn(
            "h-7 w-7 rounded-full border-2 transition-transform hover:scale-110",
            c.name === "default" ? "bg-card" : `bg-note-${c.name}`,
            selectedColor === c.name ? "border-foreground scale-110" : "border-transparent"
          )}
        />
      ))}
    </div>
  );
};

export default NoteColorPicker;
export { NOTE_COLORS };
