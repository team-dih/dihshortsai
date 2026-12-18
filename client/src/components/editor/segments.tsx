import { SegmentedControl, SegmentedControlItem } from "@/components/ui/segmented-control";

/** A labelled choice between a few options. */
export function Segments<T extends string>({ label, value, options, disabled, onChange }: {
  label: string; value: T; options: readonly (readonly [T, string])[]; disabled?: boolean; onChange: (value: T) => void;
}) {
  const id = `segments-${label.toLowerCase().replace(/\W+/g, "-")}`;
  return <div className="grid gap-2">
    <span id={id} className="text-sm font-medium">{label}</span>
    <SegmentedControl role="radiogroup" aria-labelledby={id}>
      {options.map(([option, text]) => <SegmentedControlItem key={option} role="radio" aria-checked={value === option}
        data-checked={value === option ? "" : undefined} disabled={disabled} onClick={() => onChange(option)}>{text}</SegmentedControlItem>)}
    </SegmentedControl>
  </div>;
}
