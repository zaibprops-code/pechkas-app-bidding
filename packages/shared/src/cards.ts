/**
 * Why Pechkas did not approve a technician's CNIC photos (A171). ONE list for
 * both sides: the office panel shows `label` as a button and `tells` as the
 * exact sentence he will read; the app shows `tells`. The codes are the
 * database's card_reasons(): cnicbyhand.test.mjs fails if the two differ.
 *
 * Each sentence says what was wrong and what to do next, in plain words. None
 * names a number on the card.
 */
export type CardReason = { code: string; label: string; tells: string };

export const CARD_REASONS: readonly CardReason[] = [
  { code: 'blurry', label: 'Blurry or dark', tells: 'The card could not be read: the photo was blurry or too dark. Take it again in good light and hold the phone still.' },
  { code: 'cut_off', label: 'Card cut off', tells: 'Part of the card was cut off. All four corners must be inside the photo.' },
  { code: 'copy', label: 'Photocopy or screen', tells: 'That was a photocopy, or a photo of a screen. Use the card itself.' },
  { code: 'not_cnic', label: 'Not a CNIC', tells: 'That was not a CNIC card. Pechkas needs your own CNIC, front and back.' },
  { code: 'back_missing', label: 'Back missing', tells: 'The back of the card was missing. Take the front, then turn the card over and take the back.' },
  { code: 'face_unclear', label: 'Face not clear', tells: 'Your face could not be seen clearly in the photo with your card. Hold the card beside your face, in good light, with nothing covering your face.' },
  { code: 'face_differs', label: 'Face does not match', tells: 'The face in your photo did not match the photo on the card. Use your own CNIC.' },
  { code: 'name_differs', label: 'Name does not match', tells: 'The name on the card is not the name on your application. If Edit my application is still on your page, write your name there as it is on your CNIC and send the photos again. If it is not, tell Pechkas Support from Help.' },
  { code: 'expired', label: 'Card expired', tells: 'The card has expired. Send photos of your new CNIC once you have it.' },
  { code: 'other', label: 'Something else', tells: 'Pechkas could not approve these photos.' },
];

/** The sentence for a reason; the last one for a code this copy does not know. */
export function cardReasonTells(code: string | null | undefined): string {
  return (CARD_REASONS.find((r) => r.code === code) ?? CARD_REASONS[CARD_REASONS.length - 1]!).tells;
}

/** What the office calls a reason, for its own lists. */
export function cardReasonLabel(code: string | null | undefined): string {
  return CARD_REASONS.find((r) => r.code === code)?.label ?? 'Not approved';
}
