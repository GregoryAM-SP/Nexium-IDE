import { FolderOpen, GitBranch, LoaderCircle, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { cloneRepository } from "../lib/git";
import { defaultParent, nameProblem, rememberParent } from "../lib/templates";
import { pickFolder } from "../lib/tauriBridge";

type CloneRepositoryDialogProps = {
  /** The clone finished; open the folder it was made in. */
  onCloned: (folder: string) => void;
  onClose: () => void;
};

/** `https://github.com/acme/site.git` → `site`; empty when there is none. */
export function folderNameFromUrl(url: string): string {
  const address = url.trim().replace(/[?#].*$/, "").replace(/[\\/:]+$/, "");
  const last = address.split(/[\\/:]/).filter(Boolean).pop() ?? "";

  return last.replace(/\.git$/i, "");
}

/**
 * Clone Repository: asks for an address and where to put it, clones with git
 * in Rust, and hands the new folder back to be opened.
 */
export default function CloneRepositoryDialog({
  onCloned,
  onClose,
}: CloneRepositoryDialogProps) {
  const [url, setUrl] = useState("");
  const [parent, setParent] = useState("");
  const [name, setName] = useState("");
  const [nameEdited, setNameEdited] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const urlRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;

    void defaultParent().then((folder) => {
      if (active) setParent(folder);
    });
    urlRef.current?.focus();

    return () => {
      active = false;
    };
  }, []);

  // Until the name is typed by hand it follows the address, so pasting a URL
  // is the whole job.
  useEffect(() => {
    if (!nameEdited) {
      setName(folderNameFromUrl(url));
    }
  }, [url, nameEdited]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !busy) {
        event.preventDefault();
        event.stopPropagation();
        onClose();
      }
    };

    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [busy, onClose]);

  const trimmedName = name.trim();
  const problem = trimmedName ? nameProblem(trimmedName, "folder") : null;
  const canClone =
    url.trim().length > 0 &&
    parent.trim().length > 0 &&
    trimmedName.length > 0 &&
    !problem &&
    !busy;

  const choose = async () => {
    const selection = await pickFolder(
      parent.trim() || undefined,
      "Choose where to clone the repository",
    );

    if (selection) {
      setParent(selection);
    }
  };

  const clone = async () => {
    if (!canClone) return;

    setBusy(true);
    setError(null);

    try {
      const folder = await cloneRepository(url, parent.trim(), trimmedName);
      rememberParent(parent.trim());
      onCloned(folder);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "The repository could not be cloned.",
      );
      setBusy(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-app/70 p-6 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onClose();
      }}
    >
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="clone-dialog-title"
        onSubmit={(event) => {
          event.preventDefault();
          void clone();
        }}
        className="w-full max-w-[460px] rounded-2xl border border-ink/10 bg-raised shadow-[0_30px_80px_-20px_rgba(0,0,0,0.95)]"
      >
        <div className="flex items-start gap-3 px-5 pt-5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-ink/[0.05] ring-1 ring-ink/10 ring-inset">
            <GitBranch className="size-4 text-ink/75" strokeWidth={1.75} />
          </span>
          <div className="min-w-0 flex-1">
            <h2
              id="clone-dialog-title"
              className="text-[13.5px] font-semibold text-ink/90"
            >
              Clone Repository
            </h2>
            <p className="mt-1 text-[11.5px] text-ink/45">
              Clones the repository into a new folder and opens it. Private
              GitHub repositories use your saved sign-in.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Close"
            className="flex size-6 shrink-0 items-center justify-center rounded-md text-ink/35 transition-colors duration-150 hover:bg-ink/[0.07] hover:text-ink disabled:opacity-40"
          >
            <X className="size-3.5" strokeWidth={2} />
          </button>
        </div>

        <div className="space-y-4 px-5 pb-4 pt-5">
          <label className="block">
            <span className="text-[10px] font-medium uppercase tracking-[0.16em] text-ink/35">
              Repository address
            </span>
            <input
              ref={urlRef}
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              spellCheck={false}
              placeholder="https://github.com/owner/repo.git"
              className="mt-1.5 h-8 w-full rounded-md border border-ink/[0.12] bg-app px-2 font-mono text-[12px] text-ink outline-none placeholder:text-ink/25 focus:border-ink/35"
            />
          </label>

          <div className="grid grid-cols-[1fr_auto] items-end gap-2">
            <label className="block">
              <span className="text-[10px] font-medium uppercase tracking-[0.16em] text-ink/35">
                Folder name
              </span>
              <input
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  setNameEdited(true);
                }}
                spellCheck={false}
                aria-invalid={Boolean(problem)}
                className="mt-1.5 h-8 w-full rounded-md border border-ink/[0.12] bg-app px-2 font-mono text-[12px] text-ink outline-none focus:border-ink/35"
              />
            </label>
            <button
              type="button"
              onClick={() => void choose()}
              disabled={busy}
              className="flex h-8 items-center gap-1.5 rounded-md border border-ink/[0.12] px-2.5 text-[11px] text-ink/60 transition-colors duration-150 hover:border-ink/30 hover:text-ink disabled:opacity-40"
            >
              <FolderOpen className="size-3" strokeWidth={1.75} />
              Location…
            </button>
          </div>
          {problem && <p className="-mt-2 text-[10.5px] text-ink/60">{problem}</p>}

          <label className="block">
            <span className="text-[10px] font-medium uppercase tracking-[0.16em] text-ink/35">
              Clone into
            </span>
            <input
              value={parent}
              onChange={(event) => setParent(event.target.value)}
              spellCheck={false}
              placeholder="Choose a folder"
              className="mt-1.5 h-8 w-full rounded-md border border-ink/[0.12] bg-app px-2 font-mono text-[11.5px] text-ink outline-none placeholder:text-ink/25 focus:border-ink/35"
            />
          </label>

          <p className="break-all rounded-lg bg-ink/[0.04] px-3 py-2 font-mono text-[10.5px] leading-relaxed text-ink/45">
            {parent.trim() || "…"}
            {parent.trim() && trimmedName ? `/` : ""}
            {trimmedName}
          </p>

          {error && (
            <p
              role="alert"
              className="rounded-lg bg-ink/[0.05] px-3 py-2 text-[11px] leading-relaxed text-ink/75"
            >
              {error}
            </p>
          )}
        </div>

        <div className="flex justify-end gap-2 border-t border-ink/[0.07] px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="h-7 rounded-md border border-ink/[0.12] px-3 text-[11px] text-ink/60 transition-colors duration-150 hover:border-ink/30 hover:text-ink disabled:opacity-40"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!canClone}
            className="flex h-7 items-center gap-1.5 rounded-md bg-ink px-3 text-[11px] font-medium text-app transition-colors duration-150 hover:bg-ink/90 disabled:bg-ink/[0.08] disabled:text-ink/30"
          >
            {busy && <LoaderCircle className="size-3 animate-spin" />}
            {busy ? "Cloning…" : "Clone repository"}
          </button>
        </div>
      </form>
    </div>,
    document.body,
  );
}
