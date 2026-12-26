import { useEffect, useRef, useState } from "react";
import { Button } from "./ui";

const unsaved = { dirty: false };
export const confirmLeave = () => !unsaved.dirty || window.confirm("Discard changes?");

export function SaveBar({ dirty, saving, saved, error, onSave, onDiscard }: { dirty: boolean; saving: boolean; saved: boolean; error: string; onSave: () => void; onDiscard: () => void }) {
  if (!dirty && !saved) return null;
  return (
    <div role="status" className="sl-savebar sl-glass sticky bottom-3 z-30 mx-auto mt-6 flex w-fit max-w-full flex-wrap items-center justify-center gap-x-3 gap-y-2 rounded-[20px] px-4 py-3">
      {dirty ? (
        <>
          <div className="min-w-0">
            <p className="text-sm font-medium">Unsaved changes</p>
            <p className={`text-[13px] ${error ? "text-red-300" : "text-[var(--sl-text-2)]"}`}>{error || "Changes can take a few seconds to show."}</p>
          </div>
          <Button variant="quiet" compact onClick={onDiscard} disabled={saving}>Discard</Button>
          <Button compact busy={saving} onClick={onSave}>Save changes</Button>
        </>
      ) : (
        <p className="text-sm font-medium">Saved</p>
      )}
    </div>
  );
}

/**
 * Tracks a tab's editable fields against what was last saved.
 * `send` receives only the changed keys and resolves to an error message, or nothing.
 */
export function useDraft<T extends Record<string, any>>(data: T, ready: boolean, setters: { [K in keyof T]: (v: any) => void }, send: (patch: Partial<T>) => Promise<string | undefined | void>) {
  const [base, setBase] = useState<T | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const timer = useRef(0);
  useEffect(() => { if (ready && !base) setBase(data); }, [ready, base, data]);
  const changed = base ? (Object.keys(data) as (keyof T)[]).filter((k) => JSON.stringify(data[k]) !== JSON.stringify(base[k])) : [];
  const dirty = changed.length > 0;

  useEffect(() => {
    unsaved.dirty = dirty;
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  useEffect(() => () => { unsaved.dirty = false; clearTimeout(timer.current); }, []);

  const onSave = async () => {
    const patch = Object.fromEntries(changed.map((k) => [k, data[k]])) as Partial<T>;
    setSaving(true);
    setError("");
    const problem = await send(patch);
    setSaving(false);
    if (problem) return setError(problem);
    setBase((b) => (b ? { ...b, ...patch } : b));
    setSaved(true);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setSaved(false), 2000);
  };
  const onDiscard = () => {
    setError("");
    if (base) for (const k of changed) setters[k](base[k]);
  };
  // for things that already saved by themselves (uploads, resets, removals)
  const commit = (patch: Partial<T>) => setBase((b) => (b ? { ...b, ...patch } : b));
  return { commit, bar: { dirty, saving, saved, error, onSave, onDiscard } };
}
