import { SHORT_WORK_JOBS, WORK_GROUPS } from '@pechkas/shared/src/work';
import type { Lists } from './lists';

export type Job = Lists['job_types'][number];
export type Group = { title: string; art: string; jobs: Job[] };

/**
 * The trade's groups, in order, each with its jobs; jobs no group names
 * become one more group, "More jobs", so a job added by migration shows the
 * day it is added. `all` is every job of every trade, for a group's `also`
 * (another trade's job shown in this group).
 */
export function sections(jobs: Job[], trade: string, all: Job[] = jobs): Group[] {
  const used = new Set<number>();
  const out: Group[] = [];
  for (const g of WORK_GROUPS[trade] ?? []) {
    const mine = g.jobs.flatMap((name) => {
      const j = jobs.find((x) => x.name === name);
      if (!j || used.has(j.id)) return [];
      used.add(j.id);
      return [j];
    });
    for (const a of g.also ?? []) {
      const j = all.find((x) => x.trade === a.trade && x.name === a.job);
      if (j) mine.push(j);
    }
    if (mine.length) out.push({ title: g.title, art: g.art ?? trade, jobs: mine });
  }
  const rest = jobs.filter((j) => !used.has(j.id));
  if (rest.length) out.push({ title: 'More jobs', art: trade, jobs: rest });
  return out;
}


/**
 * What a kind of work's page shows (the owner's yes, 3 December 2026): its
 * groups as tiles when it has more than SHORT_WORK_JOBS jobs in them, else
 * every job at once, in the groups' order. Decided by count, so a kind of
 * work that grows gets its groups the day the job is added.
 */
export function pageOf(jobs: Job[], trade: string, all: Job[] = jobs): { groups: Group[] | null; jobs: Job[] } {
  if (!WORK_GROUPS[trade]) return { groups: null, jobs };
  const groups = sections(jobs, trade, all);
  const inside = groups.flatMap((g) => g.jobs);
  return inside.length > SHORT_WORK_JOBS ? { groups, jobs: inside } : { groups: null, jobs: inside };
}
