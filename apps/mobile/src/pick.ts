import { router } from 'expo-router';

/**
 * Choosing the job, on the job pages themselves (the owner's choice: pages of
 * their own, never a list in a sheet). Home → a kind of work → a group → a
 * job opens Post a job with it chosen. From Post a job, **Change** opens the
 * same pages with `pick` set, and the job tapped goes BACK to the form that
 * is already open (`dismissTo`), so the form is never opened twice and
 * nothing she has recorded or typed is lost. `keep` tells the form to stay on
 * the step she was on.
 */
export type Pick = string | undefined;

export function chooseJob(pick: Pick, trade: string, type?: number, say?: string) {
  const params: Record<string, string> = type ? { trade, type: String(type) } : { trade };
  if (say) params.say = say;
  if (pick) router.dismissTo({ pathname: '/post', params: { ...params, keep: '1' } });
  else router.push({ pathname: '/post', params });
}

/** The page of one kind of work, keeping `pick` on the way through. */
export function openTrade(pick: Pick, trade: string) {
  router.push({ pathname: '/work/[trade]', params: pick ? { trade, pick: '1' } : { trade } });
}

/** One group of a trade's jobs, keeping `pick` on the way through. */
export function openGroup(pick: Pick, trade: string, group: number) {
  router.push({ pathname: '/group', params: pick ? { trade, group: String(group), pick: '1' } : { trade, group: String(group) } });
}
