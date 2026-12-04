import { useToast } from '../components/Toast';
import { done } from '../message';
import { useEffect, useState } from 'react';
import { Linking, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { router } from 'expo-router';
import { dayLabel, pkClock, pkNow, rupees, whenLabel, windowLabel } from '@pechkas/shared';
import { hoursText } from '@pechkas/shared/src/work';
import { ScrewSpinner } from '../components/ScrewSpinner';
import { Button, Field, Notice } from '../components/ui';
import { DuoIcon, type DuoName } from '../components/DuoIcon';
import { SHADOW, TradeTile } from './bits';
import { Stars } from '../components/Stars';
import { Press } from '../components/Press';
import { Icon } from '../components/Icon';
import { UnderWay, type JobNow } from './UnderWay';
import { NoOffers } from './NoOffers';
import { VisitFeeNote } from './VisitFee';
import { CancelPanel, LateCard, cancelledNote, type CancelFields } from './Cancel';
import { FindAnother, ReopenedNote, RunningLateCard } from './Replace';
import { AtDoorCard, NotHomeEnded, type CustomerNotHome } from './NotHome';
import { toOffice } from '../office';
import { ask, supabase } from '../supabase';
import { Face, identityWords, type IdentityLine } from './Face';
import { SafetyReport } from './FirstJobs';
import { colour, font, radius } from '../theme';

/**
 * One of the customer's jobs, whole: what was asked for, its offers and
 * choosing one, the visit, the end. Drawn on the job's own screen
 * (app/job/[id].tsx); My jobs lists jobs as short cards that open it.
 */

export type Job = JobNow & Omit<CancelFields, 'id' | 'ref' | 'status' | 'stage' | 'pro'> & {
  id: string;
  /** When it ended, for My jobs' "finished 23 Nov" (my_jobs() has always sent it). */
  finished_at?: string | null;
  ref: string;
  trade: string;
  title: string;
  /** How long, for a helper's job (A135). */
  work_hours?: number | null;
  /** What she wrote when she posted it. */
  description?: string | null;
  offered_paisa: number;
  when_kind: 'now' | 'today' | 'tomorrow' | 'later';
  when_part: 'morning' | 'afternoon' | 'evening' | null;
  /** The day and the window it was booked for; older jobs have no window. */
  when_date?: string | null;
  when_from?: number | null;
  /** Whether due_at is Google's minutes (true) or the office's fallback. */
  due_by_google?: boolean;
  /** For "Book again": the job type and the pin. */
  job_type_id?: number | null;
  lat?: number | null;
  lng?: number | null;
  sector: string;
  street: string;
  house: string;
  live_offers: number;
  cancelled_by: 'customer' | 'office' | 'nobody' | 'pro' | null;
  /** He could not get in (nobody_home): being asked, and after his report. */
  not_home?: CustomerNotHome | null;
  /** Nobody has offered yet: told once, and what she may do about it (when_nobody_offers). */
  nudged?: boolean;
  raises_left?: number;
  can_raise?: boolean;
  can_move?: boolean;
  list_paisa?: number | null;
  cancel_reason: string | null;
  created_at: string;
  media: { kind: 'voice' | 'video' | 'photo' }[];
  /** Asked for by name: his alone until `until`, then everyone's. */
  preferred?: { first_name: string; until: string } | null;
  /** Whom it was held for at all, even after it opened to everyone. */
  asked_for?: string | null;
  can_ask_again?: boolean;
  /** She blocked this job's technician: he never sees her jobs again, and is not told. */
  blocked?: boolean;
  can_block?: boolean;
  /** His first name, for the block button only. */
  block_name?: string | null;
};

const clock = (iso: string) => new Date(iso).toLocaleTimeString('en-PK', { hour: 'numeric', minute: '2-digit' });


export type Offer = {
  id: string;
  pro_first_name: string;
  years: number;
  price_paisa: number;
  is_counter: boolean;
  /** A104: on a new technician's first job, the parts he says are in his price (with a shop receipt). */
  parts_paisa?: number | null;
  eta_minutes: number | null;
  /** The two hours he will arrive in, on the job's day: every offer on a job that has only a day. */
  arrive_from?: number | null;
  note: string | null;
  expires_at: string;
  /** When he made it: the cards are in the order the offers came (A147), and his time runs from here. */
  created_at?: string;
  /** NULL until he has enough ratings: then the screen says "New", never a made-up number. */
  rating?: number | null;
  jobs_done?: number;
  /** D37: on his first jobs; his photo; what is known of who he is; his first risky job, checked by another technician. */
  new_on_pechkas?: boolean;
  photo?: string | null;
  identity?: IdentityLine;
  checked_visit?: boolean;
};


/**
 * Once she has chosen him, on a job with no window: when he is due (A116) —
 * Google's minutes when she chose him, or the office's fallback, which is
 * never called Google's. Null while there is no due time.
 */
function dueText(job: Job): string | null {
  if (job.status !== 'assigned' || !job.due_at || (job.when_from !== null && job.when_from !== undefined)) return null;
  const day = pkNow(new Date(job.due_at)).date;
  const prefix = day === pkNow().date ? '' : `${dayLabel(day)}, `;
  return `Due by ${prefix}${pkClock(job.due_at)}${job.due_by_google ? ', from Google Maps' : ''}`;
}

export function JobCard({
  job,
  trade,
  tick,
  onChanged,
  onOpen,
  coming = false,
  part,
  extra,
}: {
  job: Job;
  trade: string;
  tick: number;
  onChanged: () => void;
  onOpen?: () => void;
  coming?: boolean;
  /** In the map-and-sheet view: 'now' is only what cannot wait (on the sheet); 'more' is the Job details page. */
  part?: 'now' | 'more';
  /** On the Job details page, cards that go right under the job itself. */
  extra?: React.ReactNode;
}) {
  const [confirming, setConfirming] = useState(false);
  const [finding, setFinding] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [blocking, setBlocking] = useState(false);
  const [blockWhy, setBlockWhy] = useState('');
  const open = job.status === 'open';
  const assigned = job.status === 'assigned';
  const ended = job.status === 'done' || job.status === 'stopped';
  const active = open || assigned;
  // She may cancel until she gives him the start code, at the door too (D10);
  // after that it is the office's. The database decides; an older database
  // that does not say keeps the old rule.
  const canCancel = job.can_cancel ?? (open || (assigned && (job.stage === 'chosen' || job.stage === 'on_way')));
  // Find another technician (D11), at the foot unless the late or running-late card already offers it.
  const findAnother = assigned && !!job.pro && job.can_find_another === true && !job.no_show && !job.pro_late && !job.eta_at;
  const atDoor = assigned && job.stage === 'arrived';
  const files = (['voice', 'video', 'photo'] as const)
    .map((k) => {
      const n = job.media.filter((m) => m.kind === k).length;
      if (!n) return null;
      return k === 'voice' ? 'voice note' : k === 'video' ? 'video' : n === 1 ? '1 photo' : `${n} photos`;
    })
    .filter(Boolean)
    .join(' · ');

  const toast = useToast();

  async function everyone() {
    setBusy(true);
    const r = await ask('release_now', { p_job: job.id });
    setBusy(false);
    if (!r.ok) return setMsg(r.why);
    toast.show(done('Your job has gone to every checked technician who works there.'));
    onChanged();
  }

  async function askAgain() {
    setBusy(true);
    setMsg(null);
    const r = await ask<{ first_name: string; minutes: number }>('ask_again', { p_from_job: job.id });
    setBusy(false);
    if (!r.ok) return setMsg(r.why);
    router.push({ pathname: '/post', params: { trade: job.trade, ask: r.first_name, minutes: String(r.minutes) } });
  }

  async function block() {
    setBusy(true);
    setMsg(null);
    const r = await ask('block_pro', { p_job: job.id, p_reason: blockWhy });
    setBusy(false);
    if (!r.ok) return setMsg(r.why);
    setBlocking(false);
    toast.show(done('Pechkas will not send him your jobs again.', 'Blocked'));
    onChanged();
  }

  async function unblock() {
    setBusy(true);
    const r = await ask('unblock_pro', { p_job: job.id });
    setBusy(false);
    if (!r.ok) return setMsg(r.why);
    toast.show(done('He can be sent your jobs again.', 'Unblocked'));
    onChanged();
  }

  const narrow = useWindowDimensions().width < 360;
  const canAskAgain = Boolean(job.can_ask_again && job.pro);
  // Over, however it ended: the same work at the same address, posted again for everyone.
  // Never on a guarantee repair: posting it again would be a job she pays for. Her claim offers another day instead.
  const canBookAgain = ['done', 'stopped', 'cancelled'].includes(job.status) && !job.paid_by_pechkas;
  const canBlock = Boolean(job.can_block && job.block_name);
  const officeOnly = assigned && !canCancel;
  const status =
    job.status === 'done'
      ? 'Done'
      : job.status === 'stopped'
        ? 'Stopped at the door'
        : assigned
          ? 'Technician chosen'
          : open
            ? job.live_offers > 0
              ? `${job.live_offers} ${job.live_offers === 1 ? 'offer' : 'offers'} to choose from`
              : 'Waiting for offers'
            : job.cancelled_by === 'office'
              ? 'Cancelled by Pechkas'
              : job.cancelled_by === 'pro'
                ? job.not_home?.reason === 'guard' ? 'Closed: the guard did not let him in' : 'Closed: nobody answered'
              : job.cancelled_by === 'nobody'
                ? 'No technician was free'
                : 'Cancelled';
  // What the figure beside the title is, so nobody reads her own offer as the bill.
  // A guarantee repair is Pechkas' to pay: her figure is nothing, never what Pechkas pays the technician.
  const priceLabel = job.paid_by_pechkas
    ? 'Paid by Pechkas'
    : open || job.status === 'cancelled' ? 'Your price' : assigned ? 'Agreed' : job.status === 'stopped' ? 'Visit fee' : 'Total';

  const offersFirst = open && job.live_offers > 0;
  const shown = job.paid_by_pechkas ? 'Free' : rupees(job.collect_paisa ?? job.agreed_paisa ?? job.offered_paisa);

  const jobPanel = (
    <>
      {/* The job itself: what, where, when — the part that never changes. */}
      <Press
        onPress={onOpen}
        disabled={!onOpen}
        accessibilityRole={onOpen ? 'button' : undefined}
        sink={onOpen ? 0.98 : 1}
        style={[s.panel, !active && !ended && s.panelClosed]}
      >
        <View style={s.top}>
          <TradeTile trade={job.trade} job={job.title} size={narrow ? 52 : 60} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={s.kicker} numberOfLines={2}>
              {trade} · {job.ref.replace('-', '\u2011')}
            </Text>
            <Text style={s.jobTitle}>{job.title}</Text>
            {/* On a narrow phone the price goes under the title, so the title keeps the width. */}
            {narrow ? (
              <Text style={s.priceInline}>
                <Text style={[s.priceInlineFigure, job.status === 'cancelled' && s.priceOff]}>{shown}</Text> · {priceLabel}
              </Text>
            ) : null}
          </View>
          {narrow ? null : (
            <View style={{ alignItems: 'flex-end' }}>
              {/* What she will actually pay once there is a figure for it; her offer until then. */}
              <Text style={[s.price, job.status === 'cancelled' && s.priceOff]}>{shown}</Text>
              <Text style={s.priceLabel}>{priceLabel}</Text>
            </View>
          )}
        </View>
        <View style={s.facts}>
          <Fact icon="clock" text={[dueText(job) ?? whenLabel(job), job.work_hours ? hoursText(job.work_hours) : null].filter(Boolean).join(' · ')} />
          <Fact icon="pin" text={`${job.house}, ${job.street}, ${job.sector}`} />
          {files ? <Fact icon="camera" text={files} /> : null}
        </View>
        <View style={[s.badge, active || job.status === 'done' ? s.badgeOn : null]}>
          {open && !(job.live_offers > 0) ? <ScrewSpinner size={16} colour={colour.steel} label="Waiting for offers" /> : null}
          <Text style={[s.badgeText, active || job.status === 'done' ? s.badgeTextOn : null]}>{status}</Text>
        </View>
        {!active && job.cancelled_by === 'office' && job.cancel_reason ? <Text style={s.line}>{job.cancel_reason}</Text> : null}
        {job.status === 'cancelled' && cancelledNote(job) ? <Text style={s.small}>{cancelledNote(job)}</Text> : null}
      </Press>
    </>
  );

  return (
    <>
      {/* With offers waiting, they come first: choosing is what she is here to do. */}
      {offersFirst ? <Offers job={job} tick={tick} onChosen={onChanged} /> : null}
      {offersFirst ? (
        <Text style={s.sectionTitle} accessibilityRole="header">
          Your job
        </Text>
      ) : null}
      {/* Nobody has offered yet: her three choices, before anything else. */}
      {open && job.live_offers === 0 && job.nudged ? <NoOffers job={job} onChanged={onChanged} /> : null}
      {coming ? null : jobPanel}

      {/* The job came back because a technician could not come, or she asked for another (D11). */}
      {part === 'more' ? null : <ReopenedNote job={job} />}

      {open && job.preferred ? (
        <View style={s.held}>
          <View style={s.heldHead}>
            <DuoIcon name="star" size={24} />
            <Text style={[s.line, { flex: 1 }]}>
              You asked for {job.preferred.first_name}. Only he can see this job until {clock(job.preferred.until)}; then every checked technician can.
            </Text>
          </View>
          <Button kind="outline" label="Ask everyone now" onPress={everyone} busy={busy} />
        </View>
      ) : null}

      {/* He is late or has not come: cancel free, never counted against her, or keep waiting. */}
      {part !== 'more' && assigned && job.pro && canCancel && (job.no_show || job.pro_late) ? <LateCard job={job} onDone={onChanged} /> : null}
      {/* He has said he is running late (D11): his new time; wait, or find another, free either way. */}
      {part !== 'more' && assigned && job.pro && job.eta_at && !job.no_show && !job.pro_late ? <RunningLateCard job={job} onDone={onChanged} /> : null}
      {/* He is at her door and cannot get in (nobody_home): I'm coming, or cancel. */}
      {part !== 'more' && assigned && job.pro && (job.not_home?.status === 'asking' || job.not_home?.status === 'coming') ? <AtDoorCard job={job} onChanged={onChanged} /> : null}
      {/* In the map-and-sheet view (Coming.tsx, A151) the job comes first, then the report and Emergency. */}
      {coming && part !== 'now' ? jobPanel : null}
      {part === 'more' ? extra : null}
      {assigned && job.pro ? <UnderWay job={job} onChanged={onChanged} head={!coming} noCode={coming} coming={coming} part={part} /> : null}
      {job.status === 'cancelled' && job.not_home && ['submitted', 'disputed', 'confirmed', 'rejected'].includes(job.not_home.status) ? (
        <NotHomeEnded job={job} onChanged={onChanged} />
      ) : null}

      {/* D37: a safety report, during the job or within its guarantee. */}
      {part === 'now' ? null : job.can_report_safety && job.pro ? (
        <View style={s.panel}>
          <SafetyReport jobId={job.id} name={job.pro.first_name} onChanged={onChanged} />
        </View>
      ) : job.safety_report ? (
        <View style={s.panel}>
          <Text style={s.small}>
            {job.safety_report.status === 'open'
              ? 'Your safety report is with Pechkas. His work of this kind is paused meanwhile.'
              : 'Pechkas has decided your safety report.'}
          </Text>
        </View>
      ) : null}

      {/* Everything else she can do with this job, together at the foot, where nobody taps it by mistake. */}
      {part !== 'now' && (canAskAgain || canBookAgain || canBlock || canCancel || officeOnly || findAnother) ? (
        <View style={s.panel}>
          {canAskAgain ? (
            <View style={{ gap: 6 }}>
              <Button kind="green" icon="arrowRight" label={`Ask ${job.pro!.first_name} again`} onPress={askAgain} busy={busy} />
              <Text style={s.small}>You post a new job, and it goes to him first if he is free.</Text>
            </View>
          ) : null}
          {canBookAgain ? (
            <View style={{ gap: 6 }}>
              <Button
                kind={canAskAgain ? 'outline' : 'yellow'}
                icon="arrowRight"
                label="Book again"
                onPress={() => router.push({ pathname: '/post', params: { again: job.id, trade: job.trade } })}
              />
              <Text style={s.small}>The same work at the same address, filled in for you. Change anything, then post.</Text>
            </View>
          ) : null}
          {canBlock && job.blocked ? (
            <View style={s.held}>
              <Text style={s.line}>You blocked {job.block_name}. He does not see your jobs, and he was not told.</Text>
              <Button kind="outline" label="Undo" onPress={unblock} busy={busy} />
            </View>
          ) : null}
          {canBlock && !job.blocked && !blocking ? (
            <Press onPress={() => setBlocking(true)} accessibilityRole="button" style={s.link}>
              <Text style={s.linkText}>Never send me {job.block_name} again</Text>
            </Press>
          ) : null}
          {canBlock && !job.blocked && blocking ? (
            <View style={{ gap: 8 }}>
              <Text style={s.line}>
                Block {job.block_name}? He will never see your jobs again. He is not told, and you can undo this here.
              </Text>
              <Field
                label="Tell Pechkas why (optional — only Pechkas Support sees it)"
                value={blockWhy}
                onChangeText={setBlockWhy}
                maxLength={300}
                multiline
              />
              <Button kind="danger" label={`Yes, block ${job.block_name}`} onPress={block} busy={busy} />
              <Button kind="outline" label="No" onPress={() => setBlocking(false)} />
            </View>
          ) : null}
          {findAnother && !finding && !confirming ? (
            <Button kind="outline" label="Find another technician" onPress={() => setFinding(true)} />
          ) : null}
          {findAnother && finding ? (
            <FindAnother
              job={job}
              onDone={() => {
                setFinding(false);
                onChanged();
              }}
              onBack={() => setFinding(false)}
            />
          ) : null}
          {canCancel && !confirming && !finding ? (
            <Button kind="outline" label={atDoor ? 'I no longer need this service' : 'Cancel this job'} onPress={() => setConfirming(true)} />
          ) : null}
          {officeOnly ? (
            <View style={{ gap: 6 }}>
              <Text style={s.small}>He has started the work. To stop the job now, write to Pechkas Support in the app.</Text>
              <Button kind="outline" label="Write to Pechkas Support" onPress={() => toOffice(job.id)} />
            </View>
          ) : null}
          {canCancel && confirming ? (
            <CancelPanel
              job={job}
              onDone={() => {
                setConfirming(false);
                onChanged();
              }}
              onBack={() => setConfirming(false)}
            />
          ) : null}
        </View>
      ) : null}
      <Notice text={msg} />
    </>
  );
}

/** One line of the job's details, with its two-tone icon. */
function Fact({ icon, text }: { icon: DuoName; text: string }) {
  return (
    <View style={s.fact}>
      <DuoIcon name={icon} size={20} />
      <Text style={s.factText}>{text}</Text>
    </View>
  );
}

/** The live offers on one open job, and choosing one. */
export function Offers({ job, tick, onChosen }: { job: Job; tick: number; onChosen: () => void }) {
  const [offers, setOffers] = useState<Offer[] | null>(null);
  const [picking, setPicking] = useState<string | null>(null);
  // The offer being turned down, while she confirms it.
  const [declining, setDeclining] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  // How far each technician is (google_minutes): Google's minutes when Pechkas has them,
  // otherwise the straight line. Never where he is. Nearest first.
  const [far, setFar] = useState<Record<string, { eta_seconds: number | null; route_m: number | null; distance_m: number | null }>>({});
  useEffect(() => {
    supabase?.rpc('job_offers', { p_job: job.id }).then(({ data }) => setOffers((data as Offer[]) ?? []));
    supabase?.rpc('offer_extras', { p_job: job.id }).then(({ data, error }) => {
      if (error || !Array.isArray(data)) return setFar({});
      setFar(Object.fromEntries((data as { offer_id: string; eta_seconds: number | null; route_m: number | null; distance_m: number | null }[]).map((x) => [x.offer_id, x])));
    });
  }, [job.id, job.live_offers, tick]);
  const away = (id: string): string | null => {
    const f = far[id];
    if (!f) return null;
    if (f.eta_seconds !== null) {
      const min = Math.max(1, Math.round(f.eta_seconds / 60));
      const km = f.route_m ?? f.distance_m;
      return `${min} min away${km !== null ? ` · ${(km / 1000).toFixed(1)} km` : ''}`;
    }
    if (f.distance_m !== null) return f.distance_m < 1000 ? 'Less than 1 km away' : `About ${Math.round(f.distance_m / 1000)} km away`;
    return null;
  };
  const rank = (id: string) => far[id]?.eta_seconds ?? (far[id]?.distance_m ?? 1e9) / 10;

  /**
   * "No thanks" to one offer. The database checks it is her job, still open,
   * and the offer still live; he is told it was not taken, and may send
   * another (A175). It leaves the list at once rather than at the next
   * refresh, so a second tap has nothing to land on.
   */
  const toast = useToast();
  const narrow = useWindowDimensions().width < 360;

  async function decline(id: string) {
    setBusy(true);
    setMsg(null);
    const r = await ask('decline_offer', { p_offer: id });
    setBusy(false);
    setDeclining(null);
    if (!r.ok) return setMsg(r.why);
    setOffers((list) => (list ?? []).filter((x) => x.id !== id));
    toast.show(done('That offer is gone from your list.', 'Offer declined'));
    onChosen();
  }


  async function choose(id: string) {
    setBusy(true);
    setMsg(null);
    const r = await ask('choose_offer', { p_offer: id });
    setBusy(false);
    setPicking(null);
    if (!r.ok) return setMsg(r.why);
    onChosen();
  }

  if (!offers?.length) return null;
  return (
    <View style={{ gap: 10 }}>
      <View style={s.sectionHead}>
        <Text style={s.h2} accessibilityRole="header">
          Offers
        </Text>
        <View style={s.count}>
          <Text style={s.countText}>{offers.length}</Text>
        </View>
      </View>
      {job.visit_fee_paisa ? <VisitFeeNote fee={job.visit_fee_paisa} compact /> : null}
      {[...offers].sort((a, b) => rank(a.id) - rank(b.id)).map((o) => {
        const left = Math.max(0, Math.ceil((new Date(o.expires_at).getTime() - Date.now()) / 60000));
        return (
          <View key={o.id} style={s.panel}>
            <View style={s.offerTop}>
              <Face path={o.photo} name={o.pro_first_name} size={48} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={s.offerName}>{o.pro_first_name}</Text>
                <View style={s.rating}>
                  {o.rating !== null && o.rating !== undefined ? (
                    <>
                      <Stars value={Math.round(Number(o.rating))} size={14} />
                      <Text style={s.ratingText}>{Number(o.rating).toFixed(1)}</Text>
                    </>
                  ) : o.new_on_pechkas ? (
                    // His first jobs (D37): said once, in place of the plain "New".
                    <View style={s.newTag}>
                      <Text style={s.newTagText}>New on Pechkas</Text>
                    </View>
                  ) : (
                    <Text style={s.newPro}>New</Text>
                  )}
                  {o.jobs_done !== undefined ? <Text style={s.offerMeta}>{o.jobs_done} {o.jobs_done === 1 ? 'job' : 'jobs'} done</Text> : null}
                </View>
                {away(o.id) ? (
                  <View style={s.away}>
                    <Icon name="pin" size={14} color={colour.ink} strokeWidth={2.2} />
                    <Text style={s.awayText}>{away(o.id)}</Text>
                  </View>
                ) : null}
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={s.offerPrice}>{rupees(o.price_paisa)}</Text>
                <Text style={[s.offerTag, { color: o.is_counter ? colour.brick : colour.green }]}>{o.is_counter ? 'His price' : 'Took your price'}</Text>
              </View>
            </View>
            <View style={s.offerFacts}>
              <Fact icon="shield" text={`${identityWords(o.identity)} · ${o.years} ${o.years === 1 ? 'year' : 'years'} in the trade`} />
              {o.parts_paisa ? <Fact icon="wallet" text={`Includes ${rupees(o.parts_paisa)} of parts, with a shop receipt`} /> : null}
              {o.photo ? <Fact icon="camera" text="You confirm it is him, from this photo, at your door" /> : null}
              {o.checked_visit ? <Fact icon="search" text="His first job of this kind: another Pechkas technician comes too and checks the work, at no cost to you" /> : null}
              {/* His profile: checks, jobs done, what customers wrote — before choosing, as a big app shows a driver. */}
              <Press onPress={() => router.push({ pathname: '/technician/[offer]', params: { offer: o.id, price: String(o.price_paisa) } })} accessibilityRole="button" style={s.profileLink}>
                <Text style={s.profileLinkText}>See {o.pro_first_name}’s profile</Text>
                <Icon name="chevronRight" size={16} color={colour.green} strokeWidth={2.4} />
              </Press>
              <Fact
                icon="clock"
                text={
                  o.arrive_from !== null && o.arrive_from !== undefined && job.when_date
                    ? `Arrives ${dayLabel(job.when_date)}, ${windowLabel(o.arrive_from)}`
                    : o.eta_minutes
                      ? `Can be there in ${o.eta_minutes} minutes`
                      : job.when_from === null || job.when_from === undefined
                        ? 'Comes as soon as possible: his time is set when you choose him'
                        : 'Can come at the time you asked'
                }
              />
              {o.note ? <Text style={s.quote}>“{o.note}”</Text> : null}
            </View>
            <Text style={s.small}>This offer stays open {left} more {left === 1 ? 'minute' : 'minutes'}.</Text>
            {picking === o.id ? (
              <View style={{ gap: 8 }}>
                <Text style={s.line}>
                  Choose {o.pro_first_name} for {rupees(o.price_paisa)}? He will get your address and number, and you will get his.
                </Text>
                <Button kind="green" label={`Yes, choose ${o.pro_first_name}`} onPress={() => choose(o.id)} busy={busy} />
                <Button kind="outline" label="Not yet" onPress={() => setPicking(null)} />
              </View>
            ) : (
              <>
                <Button icon="arrowRight" label={narrow ? `Choose ${o.pro_first_name}` : `Choose ${o.pro_first_name} · ${rupees(o.price_paisa)}`} onPress={() => setPicking(o.id)} />
                {declining === o.id ? (
                  <View style={{ gap: 8 }}>
                    <Text style={s.line}>
                      Turn down {o.pro_first_name}'s offer? He is told it was not taken. He may send you another offer, and so can other
                      technicians.
                    </Text>
                    <Button kind="danger" label="Yes, turn it down" onPress={() => decline(o.id)} busy={busy} />
                    <Button kind="outline" label="Keep it" onPress={() => setDeclining(null)} />
                  </View>
                ) : (
                  <Press onPress={() => setDeclining(o.id)} accessibilityRole="button" accessibilityLabel={`No thanks to ${o.pro_first_name}`} style={s.noThanks}>
                    <Text style={s.noThanksText}>No thanks</Text>
                  </Press>
                )}
              </>
            )}
          </View>
        );
      })}
      <Notice text={msg} />
    </View>
  );
}

/** Once chosen: who is coming, what was agreed, and how to reach him. */

const s = StyleSheet.create({
  away: { flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-start', marginTop: 4, paddingHorizontal: 10, minHeight: 28, borderRadius: 14, backgroundColor: colour.softYellow },
  awayText: { fontFamily: font.display, fontSize: 12.5, color: colour.ink },
  profileLink: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', minHeight: 44 },
  profileLinkText: { fontFamily: font.bodySemi, fontSize: 14.5, color: colour.green },
  panel: { gap: 14, padding: 16, borderRadius: 24, backgroundColor: colour.white, boxShadow: SHADOW },
  panelClosed: { backgroundColor: colour.paper },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  kicker: { fontFamily: font.bodyMedium, fontSize: 12.5, color: colour.steel },
  jobTitle: { fontFamily: font.displayBold, fontSize: 17, lineHeight: 22, color: colour.ink },
  price: { fontFamily: font.display, fontSize: 20, color: colour.ink },
  priceInline: { fontFamily: font.bodyMedium, fontSize: 13, color: colour.steel, marginTop: 2 },
  priceInlineFigure: { fontFamily: font.display, fontSize: 16, color: colour.ink },
  priceOff: { color: colour.steel },
  priceLabel: { fontFamily: font.bodyMedium, fontSize: 12, color: colour.steel },
  facts: { gap: 10, padding: 12, borderRadius: 18, backgroundColor: colour.canvas },
  fact: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  factText: { flex: 1, fontFamily: font.body, fontSize: 14, lineHeight: 20, color: colour.inkSoft },
  line: { fontFamily: font.body, fontSize: 14, lineHeight: 20, color: colour.inkSoft },
  small: { fontFamily: font.body, fontSize: 13, lineHeight: 18, color: colour.steel },
  badge: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.pill, backgroundColor: colour.paper2 },
  badgeOn: { backgroundColor: colour.greenSoft },
  badgeText: { fontFamily: font.bodySemi, fontSize: 12.5, color: colour.steel },
  badgeTextOn: { color: colour.greenDark },
  held: { gap: 10, padding: 14, borderRadius: 20, backgroundColor: colour.greenSoft },
  heldHead: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  sectionHead: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 4, marginTop: 4 },
  h2: { fontFamily: font.display, fontSize: 19, color: colour.ink },
  sectionTitle: { fontFamily: font.display, fontSize: 19, color: colour.ink, paddingHorizontal: 4, marginTop: 4 },
  count: { minWidth: 26, height: 26, borderRadius: 13, paddingHorizontal: 7, backgroundColor: colour.yellow, alignItems: 'center', justifyContent: 'center' },
  countText: { fontFamily: font.display, fontSize: 13, color: colour.ink },
  offerTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: colour.green, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: font.display, fontSize: 20, color: colour.yellow },
  offerName: { fontFamily: font.display, fontSize: 17, color: colour.ink },
  offerMeta: { fontFamily: font.body, fontSize: 12.5, color: colour.steel },
  rating: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  ratingText: { fontFamily: font.bodySemi, fontSize: 13, color: colour.ink },
  newTag: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, backgroundColor: colour.softYellow },
  newTagText: { fontFamily: font.bodySemi, fontSize: 12, color: colour.ink },
  newPro: { fontFamily: font.bodySemi, fontSize: 12, color: colour.greenDark, backgroundColor: colour.greenSoft, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8, overflow: 'hidden' },
  offerPrice: { fontFamily: font.display, fontSize: 21, color: colour.ink },
  offerTag: { fontFamily: font.bodySemi, fontSize: 12 },
  offerFacts: { gap: 10, padding: 12, borderRadius: 18, backgroundColor: colour.canvas },
  quote: { fontFamily: font.bodyMedium, fontSize: 14, lineHeight: 20, color: colour.ink, paddingLeft: 30 },
  link: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center' },
  linkText: { fontFamily: font.bodySemi, fontSize: 14, color: colour.steel, textDecorationLine: 'underline' },
  noThanks: { alignSelf: 'center', minHeight: 44, minWidth: 120, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  noThanksText: { fontFamily: font.bodySemi, fontSize: 15, color: colour.inkSoft, textDecorationLine: 'underline' },
});
