import { Slider } from "@/components/ui/slider";
import { strengthTier } from "@/lib/generation";

type StrengthControlProps = {
  value: number;
  onChange: (value: number) => void;
  disabled?: boolean;
};

export function StrengthControl({ value, onChange, disabled }: StrengthControlProps) {
  const tier = strengthTier(value);

  return (
    <div className="rounded-2xl border border-border bg-card/60 p-5">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-sm font-semibold">Illustration strength</span>
        <span className="font-display text-sm text-muted-foreground">
          {value}/10 · {tier.label}
        </span>
      </div>

      <Slider
        aria-label="Illustration strength"
        min={1}
        max={10}
        step={1}
        value={[value]}
        disabled={disabled ?? false}
        onValueChange={([next]) => {
          if (typeof next === "number") onChange(next);
        }}
        className="mt-4"
      />

      <div className="mt-2 flex justify-between text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
        <span>Subtle</span>
        <span>Balanced</span>
        <span>Full</span>
      </div>

      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{tier.blurb}</p>
    </div>
  );
}
