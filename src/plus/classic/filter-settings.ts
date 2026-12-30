import { readControls as readSharedControls, timeRangeStart as sharedStart } from "../../filter-settings";
export { DEFAULT_CONTROLS } from "../../filter-settings";

// Keep the Plus-only range outside the pinned shared preferences.
const eighteenHours = "1080";

export function readControls(value: unknown) {
  const controls = readSharedControls(value);
  if (value && typeof value === "object" && "completed" in value && value.completed === eighteenHours)
    controls.completed = eighteenHours;
  return controls;
}

export function timeRangeStart(range: string, now: number): number | null {
  if (range === eighteenHours && Number.isFinite(now)) return now - Number(range) * 60_000;
  return sharedStart(range, now);
}
