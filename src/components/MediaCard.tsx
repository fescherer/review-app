import type { ReactNode } from "react";
import { coverOf, imageSrc } from "../services/images";
import type { MediaImage } from "../types";

interface Props {
  title: string;
  images: MediaImage[];
  /** Shown in the cover area when there is no cover image (Markdown is reduced to plain text). */
  description?: string;
  onClick: () => void;
  children?: ReactNode;
}

/** Up to two initials from the title, e.g. "Moeda FAO" -> "MF", "Escola" -> "E". */
function initialsOf(title: string): string {
  const words = title.match(/[\p{L}\p{N}]+/gu) ?? [];
  return words
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("") || "?";
}

/** Markdown -> plain text, good enough for a short preview. */
function plainText(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ") // images
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1") // links -> their text
    .replace(/^\s{0,3}(#{1,6}\s+|>\s?|[-*+]\s+|\d+\.\s+)/gm, "") // headings, quotes, list markers
    .replace(/[*_~`]+/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Shown instead of a cover when the item has no image: the start of the description, or the title's
 * initials when there is no description.
 */
function CoverPlaceholder({ title, description }: { title: string; description?: string }) {
  const text = description ? plainText(description) : "";
  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden" aria-hidden>
      {text ? (
        <>
          <span className="absolute left-2 top-0 select-none font-serif text-7xl leading-none text-zinc-600">“</span>
          <p className="relative line-clamp-[9] w-full self-start whitespace-normal break-words px-4 pt-9 text-[13px] leading-relaxed text-zinc-300">
            {text}
          </p>
        </>
      ) : (
        <span className="relative select-none text-5xl font-semibold tracking-wide text-zinc-500">{initialsOf(title)}</span>
      )}
    </div>
  );
}

/** Grid card: cover thumbnail (or a placeholder) + title, with optional extra content (e.g. stars). */
export function MediaCard({ title, images, description, onClick, children }: Props) {
  const cover = coverOf(images);
  return (
    <button
      onClick={onClick}
      className="group flex flex-col overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900 text-left transition hover:-translate-y-0.5 hover:border-zinc-600 hover:shadow-xl hover:shadow-black/40 focus-visible:outline-2 focus-visible:outline-accent-400"
    >
      <div className="aspect-[2/3] w-full overflow-hidden bg-zinc-800">
        {cover ? (
          <img
            src={imageSrc(cover.thumbnailPath)}
            alt=""
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <CoverPlaceholder title={title} description={description} />
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-3">
        <h3 className="line-clamp-2 text-sm font-medium leading-snug" title={title}>
          {title}
        </h3>
        {children}
      </div>
    </button>
  );
}
