/**
 * Which side's words a shared screen (Help) shows. An account's mode says it;
 * an account with no mode yet is a customer, unless it is filling in the
 * technician's application, which opens Help from its own Help button.
 */
let forms = 0;

/** The technician's start or form is open (it stays open under Help). Returns the undo, for an effect. */
export function onTechnicianForm(): () => void {
  forms += 1;
  return () => {
    forms -= 1;
  };
}

export const proSide = (account: { role?: string | null } | null | undefined) => (account?.role ? account.role === 'pro' : forms > 0);

/**
 * Pechkas Support answers an account that has said how it uses Pechkas: the
 * database files a message under customer or technician. Before that, the
 * rows are still drawn and a tap says what to do first.
 */
export const noModeYet = (account: { role?: string | null } | null | undefined) => Boolean(account) && !account?.role;

export const SUPPORT_AFTER_SETUP = {
  tone: 'warning' as const,
  title: 'Finish setting up first',
  text: 'Once you have given your name and finished setting up, you can message Pechkas Support here.',
};
