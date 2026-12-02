/**
 * How hard the assistant thinks and how long a run may work before it has to
 * finish. The Rust agent maps each level to a `reasoning_effort` for the model
 * and a budget of turns (see `Effort` in src-tauri/src/agent.rs).
 */
export type Effort = "instant" | "balanced" | "high" | "max" | "ultra";

export type EffortLevel = {
  id: Effort;
  label: string;
  /** One line for the slider: what the level trades. */
  hint: string;
};

export const EFFORTS: EffortLevel[] = [
  {
    id: "instant",
    label: "Instant",
    hint: "No extended thinking, up to 10 steps. Quick answers and small edits.",
  },
  {
    id: "balanced",
    label: "Balanced",
    hint: "Light thinking, up to 20 steps. Everyday changes.",
  },
  {
    id: "high",
    label: "High",
    hint: "Moderate thinking, up to 30 steps (120 with a checklist).",
  },
  {
    id: "max",
    label: "Max",
    hint: "Deep thinking, up to 60 steps; reads around and verifies its work.",
  },
  {
    id: "ultra",
    label: "Ultra",
    hint: "Deepest thinking, up to 100 steps (400 with a checklist); plans, tests and reviews itself. Slow and uses the most tokens.",
  },
];

export const DEFAULT_EFFORT: Effort = "high";

const EFFORT_KEY = "nexium.assistant.effort";

export function loadEffort(): Effort {
  try {
    const stored = localStorage.getItem(EFFORT_KEY);
    return EFFORTS.some((level) => level.id === stored)
      ? (stored as Effort)
      : DEFAULT_EFFORT;
  } catch {
    return DEFAULT_EFFORT;
  }
}

export function saveEffort(effort: Effort): void {
  try {
    localStorage.setItem(EFFORT_KEY, effort);
  } catch {
    // Private mode or a full quota: the choice lasts for this session.
  }
}

export const effortLevel = (effort: Effort): EffortLevel =>
  EFFORTS.find((level) => level.id === effort) ?? EFFORTS[2];
