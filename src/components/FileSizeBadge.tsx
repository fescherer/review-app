import { MAX_RECOMMENDED_FILE_SIZE } from "../services/images";
import { formatSize } from "../services/references";

const HINT = `Recommended: under ${MAX_RECOMMENDED_FILE_SIZE / 1024 / 1024} MB`;

/** File size in green, or amber with ⚠ when at/above the recommended size. Renders nothing when the size is unknown. */
export function FileSizeBadge({ bytes, className = "" }: { bytes: number | null; className?: string }) {
  if (bytes == null) return null;
  const large = bytes >= MAX_RECOMMENDED_FILE_SIZE;
  return (
    <span className={`tabular-nums ${large ? "text-amber-400" : "text-emerald-400"} ${className}`} title={HINT}>
      {large && "⚠ "}
      {formatSize(bytes)}
    </span>
  );
}
