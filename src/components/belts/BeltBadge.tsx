import { getBeltInfo } from "@/lib/belts";

interface BeltBadgeProps {
  beltRank: string;
  size?: "sm" | "md";
}

export function BeltBadge({ beltRank, size = "sm" }: BeltBadgeProps) {
  const belt = getBeltInfo(beltRank);
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-semibold border ${
        size === "sm" ? "px-2.5 py-0.5 text-xs" : "px-3 py-1 text-xs"
      }`}
      style={{
        backgroundColor: belt.bg,
        color: belt.text,
        borderColor: belt.border,
      }}
    >
      <span
        className="w-2 h-2 rounded-full border border-black/15"
        style={{ backgroundColor: belt.border }}
      />
      {belt.label}
    </span>
  );
}
