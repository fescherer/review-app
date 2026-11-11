import { ask } from "@tauri-apps/plugin-dialog";
import { useState } from "react";
import { useFileDrop } from "../lib/fileDrop";
import { openUrl } from "../lib/openUrl";
import { errorMessage } from "../lib/util";
import { baseName } from "../services/fileSystem";
import { draftsFromPaths, pickItemFiles, releaseDrafts, selectionFromImages } from "../services/images";
import { openInDefaultApp, referencePath, showInFolder } from "../services/references";
import { ValidationError } from "../services/validation";
import type { ImageDraft, ImageSelection, MediaImage, RefTag, Reference, ReferenceUpdate } from "../types";
import { Gallery } from "./Gallery";
import { Modal } from "./Modal";
import { TagInput } from "./TagInput";
import { useToast } from "./Toast";

/** The main file and the extra files of a reference, as shown by the Review gallery (main file first). */
function galleryFiles(r: Reference): MediaImage[] {
  const main: MediaImage = {
    id: r.id,
    path: referencePath(r),
    thumbnailPath: r.thumbnailPath ?? "",
    isCover: r.fileType === "image",
    position: -1,
    fileType: r.fileType,
    fileName: r.originalFileName,
    fileSize: r.fileSize,
  };
  return [main, ...r.files];
}

interface Props {
  reference: Reference;
  allTags: RefTag[];
  onCreateTag: (name: string) => Promise<RefTag>;
  onSave: (update: ReferenceUpdate) => Promise<void>;
  /** Saves the extra files right away (added with "+" or drag & drop, removed with ✕). */
  onSetFiles: (files: ImageSelection) => Promise<void>;
  onDelete: () => void;
  onClose: () => void;
}

export function ReferenceDetail({ reference: r, allTags, onCreateTag, onSave, onSetFiles, onDelete, onClose }: Props) {
  const toast = useToast();
  const [title, setTitle] = useState(r.title);
  const [notes, setNotes] = useState(r.notes);
  const [sourceUrl, setSourceUrl] = useState(r.sourceUrl);
  const [tagIds, setTagIds] = useState(r.tagIds);
  const [saving, setSaving] = useState(false);
  const [addingFiles, setAddingFiles] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const dirty =
    title !== r.title ||
    notes !== r.notes ||
    sourceUrl !== r.sourceUrl ||
    tagIds.length !== r.tagIds.length ||
    tagIds.some((id) => !r.tagIds.includes(id));

  const run = (fn: () => Promise<unknown>) => () =>
    fn().catch((e) => toast(errorMessage(e), "error"));

  /** Adds files after the current extra files and saves them (the main file is never touched). */
  const addFiles = async (collect: () => Promise<ImageDraft[]>) => {
    setAddingFiles(true);
    let drafts: ImageDraft[] = [];
    try {
      drafts = await collect();
      if (!drafts.length) return;
      const current = selectionFromImages(r.files);
      await onSetFiles({ drafts: [...current.drafts, ...drafts], coverKey: "" });
      toast(drafts.length === 1 ? "File added." : `${drafts.length} files added.`);
    } catch (e) {
      toast(`Could not add the files: ${errorMessage(e)}`, "error");
    } finally {
      releaseDrafts(drafts);
      setAddingFiles(false);
    }
  };

  const removeFile = async (file: MediaImage) => {
    const name = file.fileName ?? baseName(file.path);
    const ok = await ask(`Remove "${name}" from this reference?\n\nThe file will be permanently deleted.`, {
      title: "Remove file",
      kind: "warning",
      okLabel: "Remove",
    });
    if (!ok) return;
    try {
      await onSetFiles(selectionFromImages(r.files.filter((f) => f.id !== file.id)));
      toast("File removed.");
    } catch (e) {
      toast(`Could not remove the file: ${errorMessage(e)}`, "error");
    }
  };

  const dropping = useFileDrop(
    (paths) =>
      void addFiles(async () => {
        const drafts = await draftsFromPaths(paths);
        if (!drafts.length) toast("No files found in what was dropped.", "error");
        return drafts;
      }),
    !saving && !addingFiles,
  );

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      await onSave({ title, notes, sourceUrl, tagIds });
      toast("Saved.");
    } catch (e) {
      if (e instanceof ValidationError) setError(e.message);
      else toast(`Could not save: ${errorMessage(e)}`, "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={
        <>
          <span className="block truncate">{r.title}</span>
          <span className="block text-xs font-normal text-zinc-500">Added {new Date(r.createdAt).toLocaleString()}</span>
        </>
      }
      onClose={onClose}
      size="xl"
      columnScroll
      // Also an edit form: clicking outside closes it only while nothing has been changed.
      closeOnBackdrop={!dirty}
      locked={saving}
      footer={
        <>
          <button className="btn btn-danger mr-auto" onClick={onDelete} disabled={saving}>
            Delete
          </button>
          <button className="btn btn-ghost" onClick={run(() => showInFolder(r))}>
            Show in folder
          </button>
          <button className="btn btn-ghost" onClick={run(() => openInDefaultApp(r))}>
            Open in default app
          </button>
          <button className="btn btn-primary" onClick={save} disabled={!dirty || saving}>
            {saving ? "Saving…" : "Save changes"}
          </button>
        </>
      }
    >
      {dropping && (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-accent-600/15 backdrop-blur-[2px]">
          <div className="rounded-2xl border-2 border-dashed border-accent-400 bg-zinc-950/80 px-10 py-8 text-lg font-medium text-accent-300">
            Drop files to add them to this reference
          </div>
        </div>
      )}

      {/* Media on the left, details on the right; each column scrolls on its own. */}
      <div className="grid gap-6 md:min-h-0 md:flex-1 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] md:grid-rows-[minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-5 md:min-h-0 md:overflow-y-auto md:pr-2">
          <Gallery
            key={r.id}
            images={galleryFiles(r)}
            onAdd={() => void addFiles(pickItemFiles)}
            adding={addingFiles}
            // Only the extra files can be removed; the main file stays.
            canRemove={(f) => f.id !== r.id}
            onRemove={(f) => void removeFile(f)}
          />
        </div>

        <div className="flex min-w-0 flex-col gap-4 md:min-h-0 md:overflow-y-auto md:pr-2">
          {error && (
            <div className="whitespace-pre-line rounded-lg border border-red-800 bg-red-950/60 px-3 py-2 text-sm text-red-200">
              {error}
            </div>
          )}
          <div>
            <label className="label" htmlFor="ref-title">Title</label>
            <input id="ref-title" className="input" value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div>
            <span className="label">Tags</span>
            <TagInput allTags={allTags} value={tagIds} onChange={setTagIds} onCreate={onCreateTag} />
          </div>
          <div>
            <label className="label" htmlFor="ref-url">Source URL</label>
            <div className="flex gap-2">
              <input
                id="ref-url"
                className="input"
                placeholder="https://…"
                value={sourceUrl}
                onChange={(e) => setSourceUrl(e.target.value)}
              />
              {/^https?:\/\//i.test(sourceUrl.trim()) && (
                <button className="btn btn-ghost shrink-0 px-2.5" title="Open link" onClick={() => openUrl(sourceUrl.trim())}>
                  ↗
                </button>
              )}
            </div>
          </div>
          {/* Notes take the rest of the column's height. */}
          <div className="flex flex-col md:flex-1">
            <label className="label" htmlFor="ref-notes">Notes</label>
            <textarea
              id="ref-notes"
              className="input min-h-28 resize-y md:flex-1 md:resize-none"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>
        </div>
      </div>
    </Modal>
  );
}
