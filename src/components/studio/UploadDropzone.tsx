import { useRef, useState, type DragEvent } from "react";
import { ImageUp } from "lucide-react";

import { ACCEPT_ATTR } from "@/lib/generation";
import { cn } from "@/lib/utils";

type UploadDropzoneProps = {
  onFile: (file: File) => void;
  disabled?: boolean;
};

export function UploadDropzone({ onFile, disabled }: UploadDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const openPicker = () => {
    if (!disabled) inputRef.current?.click();
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    if (disabled) return;
    const file = event.dataTransfer.files?.[0];
    if (file) onFile(file);
  };

  return (
    <div
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-disabled={disabled}
      aria-label="Upload a photograph"
      onClick={openPicker}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          openPicker();
        }
      }}
      onDragOver={(event) => {
        event.preventDefault();
        if (!disabled) setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      className={cn(
        "group flex cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border bg-card/60 px-6 py-10 text-center transition-all duration-300",
        "hover:border-primary/50 hover:bg-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        dragging && "scale-[1.01] border-primary bg-secondary/60",
        disabled && "pointer-events-none opacity-60",
      )}
    >
      <span className="grid h-12 w-12 place-items-center rounded-full bg-secondary text-primary transition-transform duration-300 group-hover:-translate-y-0.5">
        <ImageUp className="h-5 w-5" />
      </span>
      <div>
        <p className="font-display text-lg leading-tight">Drop a photograph here</p>
        <p className="mt-1 text-sm text-muted-foreground">
          or click to browse — JPG, PNG or WEBP, up to 12 MB
        </p>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT_ATTR}
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) onFile(file);
          event.target.value = "";
        }}
      />
    </div>
  );
}
