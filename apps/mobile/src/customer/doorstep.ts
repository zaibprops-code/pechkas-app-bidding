/**
 * At her door, one thing at a time (A179, the owner, 4 December 2026): she comes to the
 * door, then checks his photo, then gives him the start code. The one rule for which of
 * the three the sheet shows; never two together. Tests: doorstep.test.ts.
 */
export type DoorStep = 'come' | 'face' | 'code' | null;

export function doorStep(j: {
  /** He has tapped I have arrived, and has not started the work. */
  arrived: boolean;
  /** Too many wrong codes: the warning card stands in, and nothing is asked of her. */
  locked: boolean;
  /** She tapped I'm coming to the door (the database has it), or said on this phone she is there already. */
  coming: boolean;
  /** He reported that nobody answers: that card asks her to come, so this one does not. */
  asked: boolean;
  /** The database still waits for her answer about his photo (D37). */
  faceNeeded: boolean;
  /** There is a start code to show. */
  hasCode: boolean;
}): DoorStep {
  if (!j.arrived || j.locked) return null;
  if (!j.coming && !j.asked) return 'come';
  if (j.faceNeeded) return 'face';
  return j.hasCode ? 'code' : null;
}
