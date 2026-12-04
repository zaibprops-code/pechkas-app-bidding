# Pechkas app — the owner's guide

Plain steps for everything you do yourself: trying the app on your phone,
running database changes, and where every account and setting lives.

---

## Where things stand

**The screen while a technician is coming: one thing per step (A179, 4
December 2026).**

1. **Nothing to run and no new build.** It reaches your test phone by
   itself: close the app fully and open it again, twice if needed.
2. **Try it with two phones**, as you did before: post a job on one,
   accept it on the other, choose him.
3. **Technician chosen:** the white sheet is short. It shows when he is
   due, then him, **Call**, **Chat**, **Job details** and **Emergency**.
4. **He taps On my way:** the headline changes by itself (within about
   ten seconds) to his minutes.
5. **He taps I have arrived:** one black button rises in, **I'm coming to
   the door**. Tap it (or "I am at the door already").
6. **Then only his photo:** "Is this …?" Tap **Yes, this is the man in
   the photo**.
7. **Then only the start code**, large. Give it to him.
8. **He types it:** the sheet shows one line, "Pay … after the work:
   PKR…".
9. **Job details** (the row at the foot, at every step) opens a page with
   the rest: the address, the start code before he arrives, his JazzCash
   or Easypaisa number, **Tell your family who is coming**, **Report a
   problem**, **Find another technician** and **Cancel this job**.

**Money is written PKR, not Rs, everywhere (A178, 4 December 2026).**

1. **Supabase → SQL Editor**: run database file **082**
   (`supabase/migrations/082_pkr.sql`), after 081. It should say
   **Success**. **No new build is needed.**
2. **What you will see.** Every price in the app is written as inDrive
   writes it: **PKR2,800** ("PKR", then the figure, no space). The offer
   cards, **Post job · PKR…**, **Accept for PKR…**, the **+PKR200** steps,
   My account, the receipts, and the office panel.
3. **What file 082 changes.** The notifications and the refusals the
   database writes ("The lowest offer is PKR1,000"). Until you run it,
   those two still say "Rs"; the screens already say PKR.
4. **Older notifications** in the app's inbox are shown as PKR too.
5. **Not changed, and why.** The four legal pages inside the app (terms,
   privacy, technician agreement, deleting an account) are copies of the
   website's pages and still say "Rs" in four places. They change when the
   website's pages are changed. Anything a person typed themselves (a
   message, a note) stays as they wrote it.
6. The office panel shows PKR after Vercel has rebuilt it, which it does
   by itself after each change.

**An offer has one minute once it is on the customer's screen (A176, 4
December 2026).**

1. **Supabase → SQL Editor**: run database file **081**
   (`supabase/migrations/081_offer_seconds.sql`), after 080. It should say
   **Success**. **No new build is needed.**
2. **What you will see, as the customer.** When an offer comes onto your
   screen, the darker yellow crosses the whole **Choose …** button in that
   minute. When it reaches the end the offer slides away. (A177, the same
   day, at your word: the button shows no time in figures, the line "Each
   offer waits a short time" is gone, and so is the line about checking
   his photo at your door. The time is gone from the Choose button on the
   technician's profile page too. This needs no database file.)
3. **An offer still waits for you while the app is closed.** If you are
   told by a notification and open the app five minutes later, the offer
   is there, and its minute starts then. A job posted at night is the
   same: its offers wait for you in the morning. (Without this, an offer
   would be gone before you ever opened the app.)
4. **Reading his profile does not stop the clock.** The profile's own
   **Choose …** button shows the same time left, and says when the offer
   has run out.
5. **What the technician sees.** His offer says "less than a minute left"
   once you are looking at it. When it runs out: "Your offer ran out
   before she chose. You can send it again", and **Accept for PKR…**
   works again.
6. **To change the minute**: office panel, **Settings → Jobs and offers →
   "Seconds she has to choose once the offer is on her screen"** (15 to
   600). 60 is my choice; I could not find the figure inDrive uses
   published anywhere. Try 30 or 20 on your two phones and keep the one
   that feels right.
7. The line above it, **"An offer waits for the customer to look at it
   for"** (10 minutes, 5 to 60), is how long an offer waits for a customer
   who has not opened the app yet.

**After "No thanks" he may offer again, and the Choose button counts down
(A175, 4 December 2026).**

1. **Supabase → SQL Editor**: run database file **080**
   (`supabase/migrations/080_offer_again.sql`), after 079. It should say
   **Success**. **No new build is needed.**
2. **What you will see, as the customer.** On each offer, **Choose …** now
   has a darker yellow growing from the right, and a soft light crossing
   it. (Since file 081 the time is one minute once the offer is on your
   screen: see above. The time in figures under the name was taken off
   again the same day, A177.)
3. **What you will see, as the technician.** After the customer taps **No
   thanks**, the job stays in his list with the tag **Offer not taken**.
   Opening it says "… did not take your offer of PKR… You can send
   another", and **Accept for PKR…** and the **+PKR** steps work again.
4. **Three noes close it.** When the customer has said No thanks to the
   same technician 3 times on one job, that job leaves his list and he is
   told he cannot offer on it again. You can change the 3 in the office
   panel: **Settings → Jobs and offers → "Times a customer may say No
   thanks to the same technician…"** (1 to 10; 1 is the old way).
5. **How long an offer waits** is in the same list: see the steps for
   file 081 above.

**Technicians shown by their photos (A173 and A174, 4 December 2026).**

1. **Supabase → SQL Editor**: run database file **079**
   (`supabase/migrations/079_technician_photos.sql`). It should say
   **Success**. Until you run it, the phone says "Waiting for a database
   update" after the next automatic update: run 079 and it goes away by
   itself within half a minute.
2. **No new build is needed**: the change reaches your phone by itself.
3. **What you will see.** On the customer's waiting screen, beside "1
   technician has seen your job", his **photo** (not a letter). The same
   photo on his offer, his profile, My jobs, while he is coming, in the
   chat, and at the door. In technician mode, **☰** and **Settings** show
   his own photo.
4. **A technician with no photo cannot go online.** His phone says **Add
   your photo to go online** with the button **Add my photo**, which opens
   the page where he taps **Do it** beside **Your photo**. Only an account
   made before photos were required can meet this (your older test
   accounts); every new technician takes his photo in the form.
5. **A grey person shape** in place of a photo means the picture is still
   loading or the signal is bad. It is the same for everybody, and never a
   letter.
6. **Before the public (website):** the privacy page and the technician
   agreement must say a technician's photo is shown to a customer whose
   job he opens. Those pages are in the website's repository.

**Edition 8 is FOUR database steps and ONE build, all on the same day:**
the two first-jobs files, then the payments file, then the launch-offers
file, then one preview build. Do not make a build in between. **That build
is also the first that updates itself** (see "Automatic updates" below):
after it, most changes reach your phone without a new build.

**Have you already made the edition-8 build?** Find out on your phone:

1. Open Pechkas and tap **☰** (top left).
2. Look at the very bottom of the menu: it says "Version … · edition N".
3. **edition 7 or lower:** edition 8 is not built yet. Run the four files,
   then make the one build.
4. **edition 8:** it is built already. Run the launch-offers file, and the
   next build adds the code box to the application form. Nothing breaks
   meanwhile: the database works out every rate.

**Launch offers (D38, decided 17 November 2026).**

1. **Supabase → SQL Editor**: after the payments file, run
   `supabase/migrations/036_launch_offers.sql`. It should say
   **Success**, and then show a short table: **approved technicians with
   no first-job record**. None are expected; your test accounts may appear.
   If a real technician appears, tell Claude: he gets no launch rate, and
   nothing else changes for him.
2. **Admin → Money → Launch offers**: once the app is in the Play Store,
   paste its link into **The app's Play Store link** and press **Save**.
   Until then technicians see no **Tell a technician** button.
3. **The last day to apply for the launch rate is not set**, so the launch
   rate is off. When you know the public launch date, give Claude the last
   day; it is changed by a small database step, never in the panel,
   because the technician agreement states the rule.
4. **The Urdu of the share message is a draft.** Have a native speaker
   read it (it is in `apps/mobile/src/words.ts`, the lines starting
   `shareUr`) and decide how **Pechkas** is spelled in Urdu, one word
   (پیچکس) or two (پیچ کس). Send Claude the corrections.

What happens then, by itself:

- A technician who applied by that day pays **5% instead of 10%** (or 7%)
  on his jobs in a trade after his first 3 good jobs there, until **90
  days after that trade is approved**, and never more than **12 months
  after his 3rd good job**. His first 3 jobs in each trade pay the full
  fee. The rate is fixed when the customer chooses him.
- Every approved technician has a **code** on My account. A newcomer types
  it when he applies. When the newcomer's first 3 good jobs in a trade are
  paid and 30 days have passed on his payments, the one who brought him in
  gets **PKR1,000 off what he owes**, at most 5 times. It is never paid in
  cash and never shows as money Pechkas owes him.
- **Admin → Money → Launch offers** lists every technician brought in and
  where each credit stands. **Flags** shows a technician whose newcomers'
  first jobs keep failing the customer checks.

**Try it (test accounts):**

| Do this | You should see |
|---|---|
| As an approved technician: **My account** | "Bring in a technician" with his code |
| A new test number applies, typing a wrong code | "No technician has that code" |
| It applies with the right code | The first technician sees him under his code: "Pending: 0 of 3 first jobs" |
| With the link saved: **Tell a technician** | WhatsApp opens with the message, Urdu then English |

**A technician's payment counts at once (A5, decided 17 November 2026).**

1. **Supabase → SQL Editor**: after the two first-jobs files below, run
   `supabase/migrations/035_payments_count_at_once.sql`. It
   should say **Success**. Safe to run twice.
2. Then make the one **preview** build (edition 8) for all three.

What happens now:

- **You no longer confirm payments.** When a technician taps **I have
  paid** (amount, JazzCash / Easypaisa / bank, transaction number,
  screenshot), what he owes goes down at once, and his offers start again
  at once if that payment was what stopped them. Each transaction number
  can be used only once. Nothing calls it "verified".
- **Admin → Money → Payments to check** lists them, oldest first, with the
  screenshot and how many of the 30 days are left. You are told at most
  once a day: "5 payments to check". Nothing has to be pressed for a
  payment that arrived; **It arrived** just takes it off the list.
- **If one did not arrive, or less did** (within 30 days): **Not received**,
  or **Received less…** with the rupees that arrived, and a few words he
  reads in the app. What he owes goes back up by exactly the missing amount
  and he gets a flag. A first job that counted on that money waits again
  (and a trade it approved goes back to trial) until he pays the rest and
  3 days pass.
- **A second time within 90 days pauses his new offers by rule.** Jobs he
  has go on. It has no end date: it ends when you lift it under **Admin →
  Exceptions → Paused for payments**, where his written appeal appears.
  Keep it or lift it, always with a few words. If his appeal waits more
  than 3 days, Exceptions shows a red reminder at the top.
- For first jobs, a payment counts 3 days after he sends it (calendar
  days, no holiday list).
- Payments sent before this change still wait for you under **Payments to
  confirm, from before the new rule**, exactly as before.

**Try it (test accounts):**

| Do this | You should see |
|---|---|
| As a technician who owes something: **My account → Pay Pechkas → I have paid**, PKR500 | "Counted: PKR500 …" and what he owes drops at once |
| Send another payment with the same transaction number | "This transaction number has already been used." |
| **Admin → Money → Payments to check** | His payment, its screenshot, "30 of 30 days left" |
| **Received less…**, PKR200, a note | His My account: "Pechkas did not receive your payment in full", PKR300 added back |
| A second payment, **Not received** | His Jobs screen: "Your new offers are paused"; **Admin → Exceptions** lists him |
| As him, write to Pechkas; as you, **Lift the pause** with a note | He is told, and can make offers again |

---

**A new technician's first jobs (D37) — TWO database steps, then a new build, together.**

Run both and install the new build on the same day: from the first step on,
the office can no longer press Approve, and only the new app has the screens
a new technician uses to be approved by rule.

1. **Supabase → SQL Editor**: run
   `supabase/migrations/033_first_jobs.sql`, then
   `supabase/migrations/034_quiz_questions.sql`. Each should say
   **Success**. Both are safe to run twice.
2. Make a new **preview** build (the same one as the payments step above —
   one build for all three files). **This is edition 8.** Ask older copies to
   update only once edition 8 is in the Play Store: an older customer's copy
   cannot answer "Is this Imran?" at the door, so his technician could not
   start.
3. **Admin → Settings → First jobs**: type in every number. Until one is
   set, whatever needs it waits (for example, nobody on first jobs can make
   an offer until the price limit is set). Claude's proposals are in
   `docs/DECISIONS.md` under D37.1.

What happens now:

- **Nobody approves technicians any more.** He applies, checks his number by
  SMS (a code; an email account is asked to add one), takes his photo in the
  app and, once you switch it on, passes the rules quiz. The app approves him
  within ten minutes. **Admin → Technicians** shows what is still missing.
- **His first 3 jobs in each trade are his trial**: basic jobs only, one at a
  time, up to your price limit, and customers see "New on Pechkas". Each
  customer answers four questions. Three good jobs **and verified identity**
  approve the trade, so **until the identity service is switched on,
  everybody stays on first-job limits**. Until there is a budget for the
  identity company (Didit, A170, built and switched off), **you check each
  technician's CNIC yourself** (A171): see "Checking CNICs yourself" below.
- **At the door** the customer checks his photo before giving the start code.
  A "no" stops the job, pauses all his work and appears under **Exceptions**.
- **Risky work** (wiring, gas geysers, AC gas, solar faults, fridges, UPS)
  opens to a technician only after a clean record and one checked job, where
  another technician the app picks comes too. Where nobody can check yet,
  customers are told the kind of job is not available, and can ask to be told
  when it is: **Admin → Demand → Kinds of job not available yet** shows where
  people are waiting.
- **Technicians approved before today** work exactly as before until you set
  the two "before the rules" numbers; then the app sorts them by their own
  clean jobs and tells each one.
- **Admin → Exceptions** (new in the menu) is the only place that needs you:
  safety reports and "not the man in the photo" (decide in writing),
  appeals against a pause (lift or keep, in writing), a new photo after the
  lock (only you), and a trade where somebody has earned a checked job but
  nobody can check him (arrange an outside assessor by email, then record
  it there).
- **Admin → First jobs** (new): the identity company's switch (leave it off
  until the company is connected and paid for) and the quizzes. **Admin →
  CNIC checks** is where you check the cards yourself until then.

**Before you switch a quiz on:**

1. Have a native Urdu speaker read every question and answer of that quiz
   (they are in `supabase/migrations/034_quiz_questions.sql`, Urdu
   beside English). Send Claude any corrections; Claude changes the file and
   you run it again.
2. For a **safety** quiz, also have a qualified person check it (an
   electrician for Electrician, a gas fitter for Plumber, an AC technician
   for AC, and so on). The switch asks for their name and qualification.
3. **Admin → First jobs → Switch on**. A switched-on quiz is asked of
   everybody who has not passed it, including technicians already working.

**Try it (test accounts):**

| Do this | You should see |
|---|---|
| A new test number applies as a technician, then **Your first jobs → Take my photo** | Within ten minutes, "You can start taking jobs" |
| As him, offer on a basic AC job at more than your price limit | "On your first jobs you can offer at most PKR…" |
| As a customer, open his offer | His photo, "New on Pechkas", "Phone number checked" |
| Choose him; as him tap On my way, then Arrived | The customer sees "Is this Imran?" before the code |
| As him finish; as the customer answer the three questions, then **Yes, it works** | On his **Your first jobs**, the job waits for the fee to be paid, then counts |
| As the customer, **Report something unsafe** | His AC work pauses; it appears under **Admin → Exceptions** |
| Post a gas top-up in a sector where nobody can do one | "This kind of job is not available on Pechkas yet" and **Tell me when it is** |

---

**A customer who does not pay the technician (D35) — ONE database step, then a new build.**

1. **Supabase → SQL Editor**: run
   `supabase/migrations/032_payment_disputes.sql` (after the
   pay-by-date step below). It should say **Success**. Safe to run twice.
2. Make a new **preview** build. **This is edition 7**: only edition 7
   shows the payment question to a customer and the report card to a
   technician. Ask copies older than 7 to update only once edition 7 is in
   the Play Store.

What happens now:

- Up to **7 days** after a job counts as done, the technician can say on
  **My account → Not paid in full?** that he was not paid, or was paid
  less. **His commission on that job is held at once**: it no longer counts
  towards what he owes, the PKR3,000 limit or the due dates.
- The customer's phone says only "A question about payment for PK-…". In
  the app she answers once, within **3 days**: **That's right** (she cannot
  post new jobs until it is settled) or **I have paid** (it comes to you).
  If she does not answer, it comes to you and she is **not** blocked.
- Commission is only ever charged on the **work he was actually paid
  for**, parts first, as money comes in; each part is due 14 days later.
- **Admin → Payment disputes** (new in the menu): cases waiting for you
  come first. Ring both, write what you found, then press one button: she
  paid in full; she has paid this much in all (type the rupees); she owes
  the rest; let her post again; correct his amount; close unpaid. Tick
  **His report was false** only when you found it so — it is a flag,
  nothing else.
- **Guarantee and disputes**: while a payment question is open, her
  guarantee claim comes to you instead of him. The main button sends
  another technician at Pechkas' cost with **no charge to him**. Charge him
  only if your own check shows his work failed.
- **Flags**: 3 reports by one technician, 2 confirmed unpaid jobs by one
  customer, or 1 report you found false. Flags only.

**Try it (test accounts):**

| Do this | You should see |
|---|---|
| A test job, finished today, as the technician: **My account → Report a payment problem → Paid less**, PKR3,000 | "Your commission on this job is held"; what he owes drops |
| As the customer, open that job | "Bilal says he received PKR3,000 of PKR5,000" and two buttons |
| She taps **That's right, I still owe it** | "Still to pay Bilal PKR2,000"; posting a new job says why it is refused |
| He taps **I have now been paid in full** | Her block is gone; the full commission is back on his account |
| On another job she taps **I have paid** | It appears first on **Admin → Payment disputes** |

---

**Paying Pechkas by a date (D36) — ONE database step, then a new build.**

1. **Supabase → SQL Editor**: run
   `supabase/migrations/031_pay_by_date.sql` (after the visit fee
   totals step below). It should say **Success**. Safe to run twice.
2. Make a new **preview** build. **This is edition 6**: only edition 6 shows
   a technician the refund appeal. Ask copies older than 6 to update only
   once edition 6 is in the Play Store.
3. **Admin → Settings → Public holidays**: type in this year's official
   holidays from the government's notice (Eid when it is announced). This
   only decides when you are reminded about payments you have not checked.

What happens now:

- Every Pechkas fee is due **14 days** after the job, with **3 days of
  grace**. From midnight after the third day, his **new offers stop** until
  it is paid. Jobs he has go on. No fee, no interest. The PKR3,000 limit
  still works on its own.
- Anything owed on the day you run step 1 gets its 14 days from that day.
- He sees each fee and its date on **My account**, and is reminded 3 days
  before, on the day, on the last grace day and when offers stop.
- **I have paid** protects the amount he sent until you confirm or reject
  it, however long you take. After 3 business days it is marked **Needs
  attention** in **Money → Payments to confirm**, and your phone is told
  each business day.
- **Money** shows each technician's overdue amount, oldest unpaid fee and
  its dates. Once his offers have stopped you can press **Give more time…**
  (3–14 days, with a reason he reads) — once, until those fees are paid.
- **Visit fees**: "He will not: Pechkas pays her back, charge him" now only
  records the charge. He has 7 days to appeal; his appeal comes to you with
  **Keep the charge** and **Cancel it**.

**Try it (test accounts):**

| Do this | You should see |
|---|---|
| As a technician with a fee, open **My account** | **When to pay**: each fee, its due date and status |
| In Supabase, a test fee older than 18 days | His Jobs screen says new offers have stopped; an offer is refused |
| He taps **I have paid** for the whole amount | His offers work again while you check it |
| **Money → Give more time…**, 7 days, a reason | Offers work again; the fee says "More time until …" |
| **Settings → Public holidays**: add one | It appears in the list and the change log |

---

**Visit fee totals (D13) — ONE database step, nothing else.**

1. **Supabase → SQL Editor**: run
   `supabase/migrations/030_visit_fee_report.sql` after
   `029_reliability.sql`. It should say **Success**. (Safe to run
   twice.) No new app build is needed: only the admin panel changed, and
   Vercel rebuilds it by itself.
2. Open the admin panel → **Visit fees**. Under **Needs you** there is now
   **Totals**: recorded, kept by technicians (paid by customers and by
   Pechkas), not paid yet, waived, Pechkas' commission (**PKR0**), and what
   10% would have been, with a table by month.
3. Nothing about money changed: technicians still keep the whole visit fee.
   The 10% figure is only there so you can look at D13 again with real
   numbers (D13.1 if the fee ever goes above PKR300; D13.2 after 2–3 months).

**A technician who cannot come (D11) — ONE database step and a new
build.**

Deploying, in this order:

1. **Supabase → SQL Editor**: run
   `supabase/migrations/029_reliability.sql`. It should say
   **Success**. (Safe to run twice. `028_arrival_by_location.sql`
   below must have run first.)
2. Make a new **preview** build and install it. It is still edition 5:
   older copies keep working, they just do not show the new buttons, so do
   not press "Ask copies to update" for this.
3. Open the admin panel: **Cancellations** now ends with **Reliability**,
   and **Settings → Flags** has "His late I can't come before a review" (3).

What happens now:

- **The technician**, on a job he has not arrived at, sees **I'm running
  late** and **I can't come**. Running late: he picks when he will be there
  (in 15 min … 2 h); the customer is told at once; twice per job at most.
  Can't come: he must pick a reason; the screen tells him whether it is a
  normal withdrawal (more than 2 hours before his time) or a late one.
- **The same job goes straight back** to other technicians, with her
  words, photos, address and price. He never sees it again. Technicians
  whose offers she turned down can offer again. If today's times are over,
  it moves to tomorrow and she is told.
- **The customer** sees **Find another technician** while he has not
  arrived: on the late card, on the running-late card, and at the foot of
  the job. It is never a cancellation and costs nothing. Her screen says,
  before she confirms, whether it counts against her (only when she
  switches within 2 hours of his time with no fault of his and no warning
  from him).
- **The office**, on **Cancellations → Reliability**: each technician's
  confirmed no-shows, late arrivals, "I can't come" and customers who found
  another, with the suggested step (1 no-show: ring him; 2: consider a 1–3
  day pause; 3: review his approval). **Pause his new offers…** asks for a
  reason he reads, then 1, 3 or 7 days. Jobs he has go on; it ends by itself;
  **Lift the pause…** needs a reason too. Nothing happens unless you press it.
- No money moves: no compensation, no credit, no charge. The customer gets
  an apology and her job back in front of others.

**Try it on your phone (two phones, test accounts):**

| Do this | You should see |
|---|---|
| As the technician on a chosen job, tap **I'm running late**, pick **In 30 min**, **Tell …** | The customer's phone buzzes "… is running late" with the time; her job shows the yellow card |
| Tap it a third time | "You have changed your time twice…" and no choices |
| Tap **I can't come**, pick a reason, **Yes, I can't come** | The job leaves his list; her phone buzzes "We are sorry…"; her job says it is open again |
| As another technician, open Jobs | The job is there with the same photos; offer on it |
| As the customer on a job where he is 30+ minutes late, **Find another technician** → **Yes** | The job is open again; he is told not to go; his record shows a late arrival |
| In the admin panel, **Pause 1 day** on a technician, with a reason | His Jobs screen shows "Your new offers are paused" with your reason; an offer is refused; his chosen job still works |

---

**Arrival checked by location (GPS-first D34) — ONE database step, a new
build, then a street test before you rely on it.**

Deploying, in this order:

1. **Supabase → SQL Editor**: run
   `supabase/migrations/028_arrival_by_location.sql`. It should
   say **Success**. (Safe to run twice. The two steps below it in this file
   must have run first.)
2. Make a new **preview** build and install it. **This is edition 5**: the
   new location message on the phone needs the new build.
3. Open the admin panel: **Cancellations** now starts with **Arrivals to
   check**, and **Settings → Location checks** has the four numbers.
4. Do the street test below **before** telling technicians their arrivals
   are being checked. Only once edition 5 is in the Play Store, press **Settings
   → App switches → Ask copies older than 5 to update** (older copies cannot
   send a location, so their arrivals always need your review).

What happens now:

- **He taps I have arrived** and the phone checks its location once. The
  database compares it with the customer's pin: within **100 m** with
  accuracy of **50 m** or better is **verified**. His screen says so, and
  hers shows **Technician arrival verified** (never where he is).
- **If it fails** (too far, weak signal, location refused, a faked
  location), his arrival is still recorded, his screen says why, and he can
  tap **Check my location again**. The start code also proves he was there.
  Otherwise it waits for you on **Arrivals to check**: approve or reject,
  with a reason he reads. **3 not approved in 60 days** asks you to review
  him. Nothing happens automatically.
- **An unverified tap is not an arrival**: the no-show watch carries on,
  and the customer's cancellation is not counted as "at the door".
- **Nobody home**: his location is checked again when he reports. Verified,
  the photo is optional; not verified, a photo from Pechkas' camera is
  required, or a reason if his camera is broken (then the report is
  "unverified"). Each report shows **strong / partial / unverified**, the
  checks, and links to **Where he was** and **The customer's pin** in Google
  Maps. You can still confirm one GPS could not verify, with a reason.
- **Exact positions are erased after 90 days** by the database every night;
  you cannot set longer. Only you see them.
- No new paid service: the distance is worked out in the database.

**Street test (real Android phones, in Islamabad — a browser cannot do
this):**

Take two Android phones with the preview build, signed in as a test
technician, and a test customer account. For each place below: post a job
as the customer with the pin on that exact door, offer and choose, tap **On
my way**, then stand where a technician would really stand and tap **I have
arrived**. Write down what the technician's screen says (verified, or the
distance and accuracy), then open **Cancellations → Arrivals to check** to
see the numbers.

| # | Where to stand | What to write down |
| --- | --- | --- |
| 1 | The gate of a house in F-11, phone in hand, outdoors | Verified? Distance, accuracy |
| 2 | Inside the same house, ground floor | Same |
| 3 | A ground-floor shop in a markaz | Same |
| 4 | The entrance of an upper-floor flat (3rd floor or higher) | Same |
| 5 | A basement, or a building with poor signal | Same |
| 6 | Across the road, about 150 m away | Should NOT verify |
| 7 | The same door with the pin dropped one house away | Distance shown |
| 8 | Location switched off on the phone | "Your location was not shared" |
| 9 | Phone set to "approximate location" (Android 12+) | "Not precise enough" |

Then: if real doors usually read 30–80 m, keep 100 m. If good arrivals
often fail, widen **Settings → Location checks → Arrival counts as verified
within** a little (up to 150 m) rather than loosening accuracy. Repeat on a
cheap phone if technicians use them. Tell Claude the numbers you saw.

**Nobody home (D34), built your way (new — ONE database step, then a new
build).**

1. **Supabase → SQL Editor**: run
   `supabase/migrations/027_nobody_home.sql`. It should say
   **Success**. (Safe to run twice.) Run the cancellations step below first
   if you have not yet.
2. Make a new **preview** build and install it. (Still edition 4.)
3. In the admin panel, open **Cancellations**: there are two new sections,
   **Could not get in** and **Uncompensated visits**.

What happens now:

- **On his job, after I have arrived**, a yellow **Cannot get in?** box.
  15 minutes after he arrived (and once his time has begun) he can tap
  **Nobody is answering**; if the guard says no, **The guard will not let
  me in** straight away.
- **She is told** ("Bilal is at your door") and her job shows **I am
  coming** and **Cancel the job**. She has 10 minutes; I am coming gives
  her 10 more, once.
- **Then he can report it**, with a photo of the gate taken in the app. The
  job closes. **Nothing is charged to her and nothing is paid to him.**
- **She can tap I was home** on the job for 24 hours. That comes to your
  phone.
- **On Could not get in you** see each report with the times, his photo,
  both sides' words and every notification sent, and press **Confirm** or
  **Reject** with a note both of them read.
- **Only confirmed reports count against her** (3 in 60 days asks you to
  review her), never one where he was more than 30 minutes late, never a
  guard report, never a disputed one until you decide. **His own reports
  are counted too**: 3 in 60 days asks you to look into him. Both limits
  are in **Settings → Flags**. Nothing happens to anybody automatically.
- **Uncompensated visits** lists every wasted trip by month: how many, how
  long they waited, and the visit fees nobody paid (a reference only). Use
  it to decide later whether Pechkas should pay for these (D34.6).
- The app's terms, the technician agreement and the privacy page say all
  of this, with new [DECIDE WITH A LAWYER] boxes.

To try it with one phone: you need a job whose time has begun. Post one,
offer as a technician, choose him, tap On my way and I have arrived, wait
15 minutes, tap **Nobody is answering**, switch to customer mode to see the
card, wait 10 minutes, then switch back and report it.

**Cancellations, late arrivals and no-shows (D10), built your way (new —
ONE database step, then a new build).**

1. **Supabase → SQL Editor**: run
   `supabase/migrations/026_cancellations.sql`. It should say
   **Success**. (Safe to run twice.) Run it **before** you open the new
   admin panel: its Jobs page now asks whom you are cancelling for, and
   that needs this step.
2. Make a new **preview** build and install it. (Still edition 4: older
   copies keep cancelling the old way and it still works.)
3. Open the admin panel: there is a new **Cancellations** page in the menu.

What happens now:

- **Cancelling is always free.** A customer can cancel until she gives him
  the start code — at the door too: the button says **I no longer need
  this service**. After the code, she calls you, and your cancel never
  makes a visit fee. When you cancel on **Jobs**, choose whom you are
  cancelling for.
- **She picks a reason** (seven choices), and may add words.
- **Each cancellation gets one label, worked out by the database**, so it
  never counts against both people: *Before choosing*, *Normal*, *Late*
  (at the door, within 2 hours of his time, or after he tapped On my way
  within 3 hours of it), *Technician late*, *Technician did not arrive*,
  *By the office*, *Nobody took it*. Every cancellation from before today
  is kept as *Before the rules* and counts nowhere.
- **He is late** more than 30 minutes after his time begins: her job shows
  **Bilal has not arrived** with **Cancel free** (never counted against
  her) and **Keep waiting**. If he taps I have arrived late, it is recorded
  as his late arrival and he is told.
- **He has not arrived 30 minutes after his time ends**: she, he and your
  phone are told at once. It is only a *possible* no-show until you look.
- **On Cancellations you**: confirm or dismiss each late arrival or
  no-show, with a note he reads in the app; mark a customer with 3 late
  cancellations as reviewed after you ring her; see every cancellation by
  label, and each technician's counts. Nothing suspends, blocks or charges
  anybody.
- **He sees his own record** under **My account → Arriving on time**, and
  can tap **This is wrong** on any of it. That comes to you.
- **Flags**: the old "cancelled after he was chosen" and "a customer's
  cancellations" flags are gone (the first counted customers' changes of
  mind against technicians). The new ones are 3 late cancellations, 3 late
  arrivals, or 1 confirmed no-show in 60 days, changeable in **Settings →
  Flags**.
- **The website** now has a cancellation policy on /guarantee and /terms
  (free; never a visit fee), and the app's terms and technician agreement
  say the rules above, with new [DECIDE WITH A LAWYER] boxes: whether late
  cancellations could ever lead to a charge, whether a customer is owed
  anything when he never comes, and what may follow repeated lateness.

To try it with one phone: post a job, switch to technician mode and offer,
switch back, choose him, then tap **Cancel this job** and look at the
reasons and the sentence above them. To see the late card you need a job
whose time began more than 30 minutes ago.

**The visit fee (D12), built your way (new — ONE database step, then a new
build).**

1. **Supabase → SQL Editor**: run
   `supabase/migrations/025_visit_fee.sql`. It should say
   **Success**. (Safe to run twice.)
2. Make a new **preview** build and install it. (Still edition 4.)
3. Open the admin panel: there is a new **Visit fees** page in the menu.

What happens now:

- **PKR300, flat.** Change it in **Settings → At the door → Visit fee**.
  A job keeps the fee the customer was shown when she chose the technician.
- **Customers see it before they choose**: on Post a job and above the
  offers, with "no fee if the repair goes ahead, if he does not arrive, or
  for a guarantee visit".
- **A new price needs the start code first**, so a fee can only follow a
  real visit. If she declines, the job stops and she owes the fee. If she
  only says no in person, he taps **She said no at the door**; she is asked
  to answer, and after 20 minutes your phone is told to ring her. You then
  record her answer on **Visit fees** (with a note).
- **He taps I was paid or Not paid.** "Not paid" tells her and you, and she
  cannot post a new job until it is settled. She can tap **I have paid
  him**, or **I disagree with this fee** within 24 hours. Both come to you.
- **On Visit fees you can**: keep a fee, waive it, mark it paid, have
  Pechkas pay him (it comes off what he owes), let her post again, and
  settle a refund. Every button needs a reason, and every step is in the
  fee's history. The page also shows each technician's visit-fee earnings
  and every change to the fee.
- **A disputed "not finished" job** now has two "not finished" buttons on
  Guarantee and disputes: *not his fault: visit fee* and *his fault: no
  fee*.
- **Guarantee repairs**: a new price goes to you, not the customer (she
  would be spending Pechkas' money). Decline it and Pechkas pays his fee.
- **The website** says the same rule; the guarantee page no longer says
  "no visit fee". New [DECIDE WITH A LAWYER] boxes ask whether Pechkas may
  hold back a customer's bookings over an unpaid fee, recover a fee it
  paid, and add a waived fee to what a technician owes.

To try it with one phone: post a job, switch to technician mode and take
it to the start code, request a new price, switch back and tap Decline;
switch again and tap Not paid; switch back and try to post a job.

---

**Business decisions:** what is decided and what is still open is in
**`docs/DECISIONS.md`**, numbered. Pick one at a time.

**The guarantee, finished: Raise the limit, and charges that wait for the
appeal (new — ONE database step, then a new build).**

1. **Supabase → SQL Editor**: run
   `supabase/migrations/024_guarantee_followups.sql`. It should
   say **Success**. (Safe to run twice.) Run `…_checks_and_guarantee.sql`
   first if you have not yet.
2. Make a new **preview** build and install it. (Still edition 4.)

What changes:

- **A charge is not final straight away.** When a replacement repair is
  done, the first technician is told the amount and the date — 7 days
  later. If he does not appeal, it is added to what he owes on that date.
  If he appeals, nothing is added until you decide on **Guarantee and
  disputes**: **Keep the charge** adds it that day; **Cancel the charge**
  means it is never added. Once added, it is ordinary debt: over
  PKR3,000, his new offers stop until he pays through Pay Pechkas.
- **Raise the limit.** A replacement repair is first offered at the first
  technician's labour. If nobody offers, **your phone is told** (she is
  not asked to raise a price she is not paying), and it shows under
  **Needs you** with a **Raise the limit** button. Type the new figure in
  rupees and why. It can only go up, up to three times the first figure
  (to catch a typing slip). The extra is Pechkas' own cost: the first
  technician is still charged no more than his labour, and the customer
  pays nothing. Open replacements have the same button.
- If nobody takes a replacement by 10pm on its day, it closes and she is
  asked to **choose another day on her claim** — the app no longer offers
  "Book again" on a guarantee repair, because that would post a job she
  pays for. The new booking keeps the limit you raised it to.
- **Fixed:** booking a replacement a second time used to fail.
- **For your lawyer:** the technician agreement now explains the 7 days
  and the appeal, and asks whether 7 days is fair and what review he has
  after the office decides. Those lines are marked [DECIDE WITH A LAWYER].

To try it with one phone: you need a claim left unanswered for 24 hours,
so the easiest test is in the admin panel once a real one happens. Nothing
changes for jobs that went well.

---

**The customer checks the work before it counts, and the guarantee now
brings somebody back (new — ONE database step, then a new build).**

1. **Supabase → SQL Editor**: run
   `supabase/migrations/023_checks_and_guarantee.sql`. It should
   say **Success**. (Safe to run twice.) Run `…_prices.sql` first if you
   have not yet.
2. Make a new **preview** build and install it.

What happens now:

- **Work finished does not close the job.** The customer sees **Is it
  working?** and taps **Yes, it works** or **Not finished yet** (with a
  reason, and a photo if she likes). He is told why, can answer in one
  line, fixes it and taps Work finished again. **The second "not finished"
  comes to you** in the admin panel's new **Guarantee and disputes** page,
  with both sides' photos and words; you choose **Finished** (she pays the
  agreed price), **Not finished** (only the visit fee) or **He goes back**,
  and write one sentence both of them read. If she does nothing, she is
  reminded, and after 24 hours it counts as finished by itself.
- **The guarantee: 30 days on repairs and installations, 7 on services**
  (servicing, cleaning, gas top-ups and the like). The website now says the
  same. She taps **It has failed again**, describes it and adds a photo or
  video. He has **24 hours** to answer **I'll come** (within 48 hours) or
  **This isn't my work** — the second comes to you to decide.
- **If he does not answer or misses the visit**, his new offers stop and
  the customer chooses a day for **another technician, paid by Pechkas**
  from the guarantee reserve. The first technician is charged that cost,
  never more than his labour on the original job, and can **Appeal** once
  within 7 days — that comes to you too. You can also **Give his offers
  back** with a note.
- **Money → Pechkas owes these technicians**: a technician who did a
  guarantee repair for somebody else is paid from the reserve. If he owed
  Pechkas less than that, the rest is owed to him; record paying him there.
- New **Flags**: jobs mostly closed with nobody checking; 2 guarantee claims
  in 60 days; 3 in 90 days (review his approval); a customer you found wrong
  twice about "not finished".
- **For your lawyer:** the technician agreement now says he can be charged
  for a replacement repair and how it is taken from his balance. Those
  lines are marked [DECIDE WITH A LAWYER].

This build is **edition 4**. Older copies still work — their jobs simply
close by themselves 24 hours after Work finished — so only switch on
"please update" in Settings → App switches once edition 4 is in the stores.

To try it with one phone: post a job as the customer, switch to technician
mode and take it to Work finished, switch back, and tap Not finished yet;
switch again and you see her reason.

**The − and + buttons on a price now move it by PKR50** (it was PKR100),
on Post a job and in the technician's offer sheet. Nothing to run in
Supabase; it comes with the next build.

**Prices: Pechkas now keeps what every finished job went for (new — ONE
database step, then a new build).**

1. **Supabase → SQL Editor**: run
   `supabase/migrations/022_prices.sql`. It should say
   **Success**. (Safe to run twice.) If you have not yet run
   `021_when_nobody_offers.sql`, run that first.
2. Make a new **preview** build and install it.

What it does:

- Every finished job goes into a **price record** with no name, number,
  address or technician in it: the kind of job, the sector, the day, the
  customer's first price, the agreed price and the parts. It stays when an
  account is deleted. The privacy page says so.
- **Customers** see, on **Post a job** under **Your price**, what recent
  Pechkas jobs of that kind went for, as a range with a marker for their
  own price: "PKR2,300 – PKR3,000 … The middle half of 15 finished jobs in
  the last 90 days, for the work only. Parts are extra."
- **Technicians** see the same range in the offer sheet, and their own last
  price for that kind of job.
- **You** see everything in the admin panel's new **Prices** page: for
  each kind of job, how many were finished, the usual price, the middle
  price, the cheapest and dearest, and what customers first asked. When a
  kind of job keeps going for well above or below the usual price, the
  usual price may be out of date — ask for a migration to change it.
- **A new flag** in **Flags**: a technician whose price for the work was
  more than 50% above the top of the range on 3 jobs.
- **Nothing shows until a kind of job has 10 finished jobs** in the last
  90 days, so at the start you will see nothing on the phones. That is
  correct: two or three jobs would show one customer's price. It turns on
  by itself as the app gets busier. "Something else" never gets a range.
- In admin **Settings → Prices** you can change how far back it looks
  (30 to 365 days), raise the 10 (never lower it), and switch the
  technicians' range off (0) if their offers start all landing on the
  middle figure.

To try it before there are real jobs, there is nothing to see on the
phones yet. The admin **Prices** page will list finished jobs as they
happen.

**When nobody offers, the customer decides and the job closes by itself
(new — ONE database step, then a new build). You are no longer rung or
buzzed about jobs without offers.**

1. **Supabase → SQL Editor**: run
   `supabase/migrations/021_when_nobody_offers.sql`. It should
   say **Success**. (Safe to run twice.)
2. Make a new **preview** build and install it.

What happens now:

- **20 minutes** after a job for **today** gets no offer (**3 hours** for a
  later day), the customer is told once. Her job screen shows **No offers
  yet** with three choices:
  - **Raise your price** by +PKR200, +PKR500 or +PKR1,000, then **Raise my
    price to PKR…**. At most 3 times, only upwards, and only while nobody
    has offered. If her price is below the usual Pechkas price, it says so.
  - **Choose another day.**
  - **Keep waiting.**
  A raise or a new day tells the technicians again.
- The card and the customer's messages **never name a sector or an area**
  (your rule): they only say that checked technicians who do this work
  can see her job. Her own address is the only place a sector shows.
  If you already ran the `when_nobody_offers` file before 1 November,
  **run it once more** — that only changes the wording of the "no offers
  yet" notification, which used to name her sector.
- **At 10pm on its day**, a job nobody took closes by itself as **No
  technician was free**, she is told, and **Book again** posts it for
  another day.
- **Admin → Demand** still shows which trades and sectors get no offers:
  that is where to find more technicians.

To try it: post a job for today with a low price and wait 20 minutes
without offering. The **No offers yet** card appears; raise the price and
check the technician's phone gets the new price.

**Pay Pechkas: technicians tell you in the app that they have paid (since
A5, 17 November 2026, a payment counts at once and you only correct the
ones that did not arrive: see the top of this file. What follows is how it
worked before).** Nothing in the app holds or moves
money: a technician still pays you by JazzCash, Easypaisa or bank, outside
the app. What is new is that he can tell you so, with proof, and you
confirm it with one click.

1. **Supabase → SQL Editor**: open
   `supabase/migrations/020_pay_pechkas.sql`, copy all of it,
   paste, **Run**. It should say **Success**. (Safe to run twice.)
2. Make a new **preview** build and install it. The admin panel updates by
   itself when Vercel builds it from `main`.
3. In the admin panel, **Money → Where technicians pay**: make sure your
   account is typed in (for example "JazzCash 0300 1234567, Zohaib Khan").

Then try it (with one phone, see "Test the whole app → With only one
phone"):

- **As the technician**, owing something: **☰ → My account → Pay Pechkas**
  shows what to send and where; press and hold the account to copy it. Tap
  **I have paid**, write the amount, choose **JazzCash**, type a
  transaction ID, **Add the screenshot** from the gallery, then **Send to
  the office**. The card now says the office is checking it. What he owes
  has NOT changed yet.
- **In the admin panel → Money**, **Payments to confirm** shows his name,
  the amount, the ID and the screenshot (click it to see it full size).
  Check the money really is in your account, then **Confirm PKR…
  received**: what he owes goes down and he is told. Or **Not received**,
  with a reason he reads in the app.
- Your phone is told when a technician sends one, if your alert number is
  set (admin panel, **Jobs → Alerts on your phone**) and notifications are set up.

The privacy policy, the technician agreement, Help and both stores' answers
now mention the payment screenshot. **In Play Console → App content → Data
safety**, nothing new needs ticking: *Other financial info* and *Photos*
were already declared; only their descriptions changed.

**The customer chooses the day; the technician says when he will come
(new — ONE database step, then a new build).** This replaces the times the
customer picked in the last update, and "As soon as possible" is gone.

1. **Supabase → SQL Editor**: if you have not run
   `018_days_profiles_again.sql` yet, run it first. Then open
   `supabase/migrations/019_offer_says_when.sql`, copy all of it,
   paste, **Run**. It should say **Success**. Always run them in that order;
   if you ever run the older one again, run this one again after it.
2. Make a new **preview** build and install it.

Then try:

- **Post a job → When**: only days — Today, Tomorrow, then the next days by
  name. (Today disappears after 8pm.) No times.
- **As a technician**, open the job: under the price, **When will you arrive
  on Sat 31 Oct?** — pick two hours (8–10am up to 8–10pm; times that have
  started are not shown), then **Accept** or **Offer**. Without a time the
  offer is not sent.
- **As the customer**, each offer says **Arrives Sat 31 Oct, 2–4pm** beside
  the price. Choose one: from then on the job says that time everywhere —
  your screen, his, and the admin panel.

The terms, the technician agreement and the Play listing now say offers
give the time they can come, not "how soon". This copy is **edition 3**:
do not raise the lowest edition in **Settings → App switches** until it is
in the Play Store.

**Book a day and time, see the technician's profile, and Book again (new —
ONE database step, then a new build).**

1. **Supabase → SQL Editor**: open
   `supabase/migrations/018_days_profiles_again.sql`, copy all of
   it, paste, **Run**. It should say **Success**. (It is safe to run twice.)
2. Make a new **preview** build and install it.

Then try:

- **Post a job → When** (changed again since — see the note above: the
  customer now picks only the day and the technician picks the time).
- **An offer → See Bilal's profile**: his years, trades, the three checks
  you did and since when, jobs done, his rating ("New" until he has enough
  ratings), and the last things customers wrote about him — never his
  surname or number, and never who wrote it. **Choose Bilal** works from
  there too.
- **A finished or cancelled job → Book again**: Post a job opens with the
  same work, words, address, pin and price filled in. You choose the day
  and time again, and add new photos if you want.
- **Saved addresses** (Home, Office, Other) came with the map-first
  address, in the last update.

Because customers' written words can now be shown to other customers
(without names), the rating box says so, and the privacy policy too.

Older copies of the app do not understand a job booked for a later day,
so this copy is **edition 2**. Do **not** raise *Settings → App switches →
lowest edition* to 2 until this version is in the Play Store.

**The address is map first now (new — no database step, needs a new
build).** In **Post a job**, the Address card starts with the map: tap
**Set the address on the map**, move the map until the pin is on the house
and tap **Confirm this spot**. (Until you add the Google Maps key, the
button says **Use my location** and uses where the phone is.) The app then
reads the **sector** and the **street** from the pin by itself — "Sector
F‑11 · read from the map", with **Change** if it is wrong — and asks only
for the **house or flat number**. Tap **Home**, **Office** or **Other** to
save it: next time, the form starts at the last address, and **Use a saved
address** switches between them. Saved addresses stay on the phone only,
and signing out forgets them. A job can no longer be posted without a pin.

Note: reading the sector needs the phone's location to be allowed for
Pechkas. If it is not, the customer taps the sector instead. Nothing extra
needs switching on in Google for this.

The privacy policy and both stores' answers now say the pin is required.
**In Play Console → App content → Data safety**, change *Location → Precise
location* from *Optional* to **Required** (`docs/store/data-safety.md`
has the exact wording), and in App Store Connect nothing changes. In
**Play Console → App content → App access**, replace the reviewers'
instructions with the new text in `docs/store/review-notes.md` (they now
say to set the address on the map).

**The map's box is always on the home screen now (new — no database step,
needs a new build).** Until you add the Google Maps key, the box shows a
drawn street plan with the pin, the ☰ button, **Set the job's address**
and the round locate button, exactly where the real map will be. Add the
key later (section "Maps: the Google Maps key (once)") and make one more
build: the real map appears in the same box and nothing else moves.

**Legal, laid out like your reference app (new — no database step, needs
a new build).** The menu (☰) has a new **Legal** row. It opens **Legal
documents**: one card each for the Privacy policy, Terms of use,
Technician agreement and Deleting your account, each with the page's own
one-line summary, plus **Contact Pechkas**. Tap one to read it: headings
in green, and **Last updated** stays at the bottom. If you open a page from
another, the **×** at the top right closes them all. Settings and Help now
have one **Legal documents** row instead of a row for each page.

Also fixed: the guarantee button on a finished job is called **It has
failed again** again, because that is the name the Terms of use tell
customers to tap. A test now stops the two from ever disagreeing.

**The admin panel, redesigned the same way (new — no database step; it
updates when Vercel next builds it from `main`).**

- **The menu is on the left, like the app's menu**: the Pechkas logo,
  your name on a green card, then Jobs, Problems, Money, Technicians,
  Demand, Flags and Settings as rows with the app's two-tone icons, and
  **Sign out** at the bottom. On a phone, tap the round **☰** at the top
  to open it.
- Each section starts with its icon and title. Everything sits on white
  rounded cards with the app's fonts and colours; filters are rounded
  chips and buttons are pills.
- **Fixed:** on a phone, the Jobs section used to slide sideways. It now
  fits the screen.
- The **Alerts on your phone** card now tells you to turn notifications
  on from **Settings** (the screen that used to be called Me).

**Every other screen, redesigned the same way, and the design rules
written down (new — no database step, needs a new build).**

- **Emergency** (the red button during a job) now shows the same big
  number tiles as Safety, with a clear card saying whether Pechkas has
  been told. It still tells the office first, exactly as before.
- **Notifications** (menu ☰): a card saying whether this phone is told —
  green when on, soft yellow with **Turn on notifications** when off — and
  the list of what Pechkas tells you, each with a tick.
- **Work with Pechkas** (a technician's application) is white cards with
  icons, like Post a job, and **Application received** matches it.
- **Chat**: a proper messenger header with his initial, and a round yellow
  send button.
- **Post a job**: on small phones "Something else, or not sure" was being
  squeezed into "Somethin / g else". The price now goes under the job's
  name, so it always fits.
- **The design rules** are written in `docs/DESIGN.md` on GitHub, and the
  same rules are a Claude skill in `.claude/skills/pechkas-design/`. To add
  them to Claude on claude.ai as well, see the steps in my message.

**Safety, redesigned the same way (new — no database step, needs a new
build).** Menu (☰) → **Safety**. The four emergency numbers (Police 15,
Rescue 1122, Fire brigade 16, Edhi ambulance 115) are now big tiles, two
by two: tap one and the phone rings it. The Pechkas office is a row under
them, and each line of "How Pechkas keeps a visit safe" has its own icon.
Not one word of the safety advice changed.

**Help, redesigned the same way (new — no database step, needs a new
build).** Menu (☰) → **Help**:

- The office on a green card, with its hours and number, and two big
  buttons: **WhatsApp** and **Call**.
- **Common questions**. Tap one and its answer opens. Customers see five
  (paying, cancelling, the start code, a higher price, the fault coming
  back); technicians see five of their own (how they are paid, paying what
  they owe, why offers stop, asking for a new price, changing trades).
  Every answer is a rule the app already keeps. Please read them once: if
  any is not how you want Pechkas to work, tell me and I will change it.
- **Terms of use** (or **Technician agreement**), **Privacy policy** and
  **Safety** as rows with icons, like Settings.

**Settings (the Me screen), redesigned the same way (new — no database
step, needs a new build).** Open the menu (☰) and tap **Settings**, or tap
your name at the top of the menu:

- Your name, number and Customer or Technician on a green card, the same
  as at the top of the menu.
- White cards of rows, each with a two-tone icon: **Mobile number** and
  **Email**; **Notifications** with an **On** or **Off** label beside it;
  **Privacy policy** and **Terms of use** (or **Technician agreement**);
  **Sign out**; and **Delete my account** in red.
- The big yellow **Technician mode / Customer mode** button, the same as
  the menu's.
- **This copy of the app** at the foot, as before.

**A job's own screen, redesigned the same way (new — no database step,
needs a new build).** Instead of one long box, it is now a stack of
clean cards, each with its own icon:

- **Offers** come first when there are some, with a yellow count, one card
  per technician: his initial, New or his stars, the price, what he said,
  and a big yellow **Choose …** button.
- **Your job**: the trade's picture, the price (and whether it is your
  price, the agreed price or the total), when, and the address.
- Once you choose, **his card** says where he has got to, with the four
  steps, and four square buttons: **Call**, **Chat**, **Family** (send his
  name on WhatsApp) and **Report**. **Emergency** is a red button of its
  own under them.
- The **start code** is a dark card with the four big numbers.
- A **new price** he asks for is a soft yellow card with **Approve** over
  **Decline**.
- When it is done: **Pay Bilal in cash** with the amount large, then the
  photos, **Rate Bilal**, and the guarantee date with **It has failed
  again**.
- **Ask again**, **Never send me …** and **Cancel this job** sit together
  in the last card at the bottom, so nobody taps them by mistake.

To try it: open any job from **My jobs**.

**My jobs, redesigned the same way (new — no database step, needs a new
build).** Shorter and easier to read:

- **Happening now** at the top: one card per job still going, with the
  trade's picture, the price, and one line saying where it has got to
  (*Finding a technician*, *2 offers to choose from*, *Bilal is on his
  way*). Once a technician is chosen, four steps show how far the visit
  has gone: Chosen, On the way, Arrived, Working.
- A yellow button appears on a card only when you have something to do:
  **Choose a technician**, or **Answer the new price**.
- **Earlier** under it: every finished or cancelled job as one row, with
  the date, the price, how it ended, and **Rate …** if you have not rated
  him yet.
- Tap any card or row to open that job. Choosing, cancelling, the start
  code, rating and blocking are all on the job's own screen, as before.
- A green **Post a new job** card at the foot, like on the home screen.

To try it: on the customer side open the menu → **My jobs**.

**Post a job, redesigned the same way (new — no database step, needs a
new build).** The same one page, easier on the eye:

- A short line under the title: *Say what is wrong and name your price.
  Checked technicians send offers.*
- Every section — The job, What is wrong?, Address, When, Good to know,
  Your price — has its own two-tone icon beside its title.
- **Kind of work** shows the trade's picture from the home screen.
- **Voice**, **Video** and **Photo** sit on warm cream tiles with the new
  icons.
- **Your price** is a soft yellow card, so it stands out as the part that
  matters most, and the **Post job** button has an arrow.

**The technician's side, redesigned the same way (new — no database
step, needs a new build).**

- **Jobs screen:** a greeting with his first name over the heading — *Ready
  for work?* when offline, *Jobs in your areas* when online, *My jobs*
  while he has one. Offline, one green card with a big yellow **Go
  online**.
- **Each job request** shows the customer's initial on a yellow circle,
  the price large, the job and the sector, and a yellow **Make an offer**
  button until he has offered. *No new jobs yet* is its own tidy card.
- **On a job:** **Call**, **Chat**, **Map** and **Report** are one row of
  square buttons with the new two-tone icons. **Emergency** stays a
  full-width red button on its own — safety is never one small tile among
  four.
- **My account:** what he owes in a yellow card with a wallet badge; each
  section (*This month*, *My rating*, *Account lines*) headed by its own
  icon.

**The home screen, redesigned the same way (new — no database step,
needs a new build).** The map, the pin and "Set the job's address" stay
as they were. Underneath:

- A greeting with your first name — *Good morning*, *Good afternoon* or
  *Good evening* by your phone's clock — and **What needs fixing?** in
  large letters.
- The trade tiles on a warm cream, the big AC and Electrician tiles with a
  small arrow. Every other trade is now in a neat grid of four across, so
  nothing is cut off at the edge of the screen any more.
- **What needs fixing & for how much?** as one green card with a yellow
  arrow: the main way in.
- **Recent jobs** with a **See all** link to My jobs and a label for how
  each one ended.
- *Describe it your way* and *Why Pechkas* with the new two-tone icons.

**A redesigned side menu, and a new typeface across the app (new — no
database step, needs a new build).** Tap ☰ on any screen:

- Your initial on a yellow disc, with your name and number on a green
  card (tap it for Settings), and whether you are a customer or a
  technician.
- One clean list, no headings: Home (or Jobs), My jobs (or My account),
  Notifications, Safety, Help, Support, Settings. Every icon is new and
  two-tone — a dark outline with Pechkas yellow on the part that matters —
  and the screen you are on is marked in soft yellow.
- At the foot, **Tell a friend about Pechkas** (your phone's share menu,
  with a one-line message and pechkas.net), the **Technician mode /
  Customer mode** button, and the app's version.
- The dark shade behind the menu now reaches the very top and bottom of
  the screen, and the phone's Back button closes it.

**The whole app now uses one modern typeface, Plus Jakarta Sans,** in
place of the two older ones, so every screen reads like a designed app.
The word "Pechkas" beside the logo keeps the logo's own lettering.

**Messages that look like a big app's, and "Take a photo" fixed on older
phones (new — no database step, needs a new build).**

- **Take a photo now opens Pechkas' own camera**, the same one that
  records videos. Your screenshot showed the phone's camera refusing to
  open. On Android 9 and older, the phone's own camera cannot open from
  Pechkas at all, whatever you allow: it wants a storage permission that
  Pechkas does not ask for, on purpose. That stopped customers adding
  photos and, worse, technicians taking their start and finish photos.
  Pechkas' camera needs only the camera, on every phone. If the camera is
  off, it says so and gives a button: **Allow the camera**, or **Open
  settings** if the phone no longer lets Pechkas ask.
- **Every message now has a kind you can see at a glance**: a brick
  warning sign when something did not work, a yellow one when you need to
  do something (with the button that does it, such as **Open settings**),
  and a green tick when something is done. Each has a short title, plain
  words, and the phone's own technical words hidden behind **Show
  details** — open that and send me a screenshot if anything is wrong.
- **Green "done" messages** now confirm things that used to happen
  silently: cancelling a job, blocking or unblocking a technician,
  declining an offer, rating, a guarantee claim or a problem sent to the
  office, a saved phone number. They go away by themselves after a few
  seconds; warnings stay until you close them.

To try it: a new **preview** build from `main`. Then **Post a job → Photo
→ Take a photo**: Pechkas' camera opens; take a photo and it appears on
the form. To see the new warning, turn the microphone off for Pechkas in
the phone's settings and tap **Voice**.

**Two switches for you: pause the app, and ask old copies to update (new —
one database step, needs a new build).** In the admin panel, **Settings →
App switches**:

- **Pause the app** — for when something is being worked on, such as
  running a database change. Type a short note if you like (*Back by 3
  pm.* — no phone numbers; the screen already offers to call the office)
  and press **Pause the app**. Every phone shows *Pechkas is paused for a
  short while* with your note, **Try again**, **Call the office** and
  **Emergency numbers**. Press **Carry on** and every phone opens again by
  itself within about half a minute. It does not switch the database off,
  and your own office login still sees the app. **It stops anybody in the
  middle of a job too**, so use it only when you must; the emergency
  numbers always stay reachable.
- **Ask old copies to update** — every copy of the app now has an
  *edition* number, shown on the phone under **Settings → This copy of the
  app**. When I tell you a new edition needs everyone to update, and only
  once that edition is live on Google Play, press **Ask copies older than
  … to update**. Older copies then show *Please update Pechkas* with a
  button to the Play Store. **Stop asking** undoes it at once. This
  build is edition 1, the first that can be asked, so there is nothing to
  ask yet; copies from before this build never ask and are never stopped.

Every press is kept under **Recent changes** with your name.

To set it up:
1. **Supabase → SQL Editor:** open
   `supabase/migrations/017_update_and_pause.sql` from this
   repository, paste it all in, press **Run**. It should say **Success**.
2. **Vercel** puts the new admin panel online by itself from `main`.
3. **Expo:** a new **preview** build from `main`, and install it.
4. To try it: in the admin panel press **Pause the app** with a note, then
   open the app on your phone — you should see the pause screen and your
   note (your phone number is not an office login, so it is paused for you
   too). Tap **Emergency numbers**: the safety page opens. Go back, press
   **Carry on** in the admin panel, and within half a minute the phone
   carries on by itself.

**When something goes wrong: no internet, Pechkas down, a broken link, a
crash (new — no database step, needs a new build).** Like every big app,
Pechkas now has a proper screen for each of these instead of a blank page or
a small line of red text:

- **No internet connection** — the phone is offline. It says so, tells them
  to check mobile data or Wi-Fi, and tries again by itself the moment the
  connection is back. **Call the office** rings 0335 8855076, because a
  phone call works without the internet.
- **Pechkas is not answering** — the phone is online but Pechkas did not
  reply (for example, if Supabase is down or paused). It keeps trying by
  itself.
- **This page is not in the app** — an old or broken link. One button:
  **Go to home**.
- **Something went wrong** — the app hit a problem it did not expect. It
  shows **Try again**, **Go to home**, and a small "Details" line. If you
  ever see this screen, send me a screenshot: the Details line tells me
  what broke.

Opening the app with no signal used to go wrong in two ways: somebody
signed in for a while was sent to the welcome screen as if signed out, and
a technician could be shown the customer's home. Both now get the "No
internet connection" screen and carry on where they were once the signal
is back. My jobs, a job's own screen and the technician's job list show the
same message in a card when they cannot load.

To try it: a new **preview** build from `main` (this adds a small part that
lets the app see whether the phone is online, so an old build cannot have
it). Then, with the app open on My jobs, turn on **Airplane mode** and
reopen the app: you should see *No internet connection*. Turn Airplane
mode off and it should carry on by itself.

**Pechkas' own video camera, with the time left (new — no database step,
needs a new build).** On Post a job: **Video → Record a video** now opens
Pechkas' own camera. A big clock counts down from **0:20** at the top, a
yellow bar fills across the screen, a red dot says **Recording**, and it
stops by itself when the time is up — or tap the red button to stop
sooner. The ⚡ button turns the phone's light on, for under sinks and
behind cupboards; the camera button beside the record button turns to the
front camera. The first time, the phone asks to allow the camera and the
microphone: tap **Allow** for both. **Choose from the gallery** works as
before.

To try it: a new **preview** build from `main` (this one adds a camera
part, so an old build cannot have it), then **Post a job → Video →
Record a video**. If anything misbehaves, a red message appears just above
the record button with a "Details" line — send me a screenshot.

**How much time is left (new — no database step).** On Post a job, each
tile says its limit: **Voice — up to 1 min**, **Video — up to 20 sec**,
**Photo — up to 4**. While a voice note records, the tile counts down
(*0:48 left*) with a bar filling along its bottom, and stops by itself
when the minute is up. A video records on Pechkas' own camera (above),
which shows the clock, and the finished video shows *0:14 of 0:20*.

**Voice notes, photos and videos made sturdier (new — one database step).**
1. **Supabase → SQL Editor:** open `supabase/migrations/016_bigger_videos.sql`
   from this repository, paste it all in, press **Run**. It should say
   **Success**. It lets a video be up to **50 MB** (it was 30 MB, which a
   normal phone video is almost always over).
2. **Expo:** a new **preview** build from `main`, and install it.
3. On **Post a job**, try each tile: **Voice** (tap, speak, tap again),
   **Photo** and **Video** (each asks *take one* or *choose from the
   gallery*). Videos are now up to **20 seconds**.

What changed in the app: the camera and gallery wait until the little menu
has closed before they open; a photo or video taken when Android closed
Pechkas to save memory is now picked up when you come back, instead of
vanishing; the voice tile keeps its own clock; and if anything still fails,
the banner at the top says so **with a "Details" line** — send me a
screenshot of it and I can see exactly what the phone said.

**Problems are shown at the top of the screen (new — no database step).**
When something goes wrong anywhere in the app — a video too big to send,
no signal, a refusal from Pechkas — a white banner with a red ⚠ slides down
over the top of the screen, wherever you have scrolled to. Tap its **×**
to close it. A video that is too big now says its size, for example
*"That video is 58 MB, and Pechkas can send up to 30 MB."*

**The ☰ menu looks like inDrive's (new — no database step).** Your name,
number and side (Customer or Technician) at the top — tap it for Settings —
then bigger rows: Home, My jobs, **Notifications** (new: says whether
this phone will be told, with a button to turn it on, and exactly what
Pechkas tells you about), Safety, Settings, Help and **Support** (opens the
office on WhatsApp). At the bottom, one big yellow **Technician mode**
button (or **Customer mode** on the technician side), like inDrive's
"Driver mode". The menu now also dims the phone's button bar behind it.

**Post a job is tidier (new — no database step).** One page in white
cards: **The job** is two drop-downs (kind of work, then which job and its
price), **What is wrong?** is three tiles in a row (Voice, Video, Photo)
and one box for words, **Address** has Street and House side by side with
the landmark and gate note behind a link, then **When**, **Good to know**
and **Your price**. The yellow button at the bottom says **Post job ·
PKR…** so you always see the price you are offering. Nothing about what
is sent to technicians changed. To try it: a new **preview** build, then
tap a tile on the home screen.

**The technician side looks like inDrive's driver side (new — no
database step).** At the top: the ☰ menu, an **Online / Offline** switch
in the middle, and what he owes Pechkas on the right (tap it for his
account). Offline, the screen says so and has one big **Go online**
button. Online, **Jobs in your areas** lists each job as a short card: the
customer's first name, when, how long ago it was posted, the price large,
the job and the sector. Tapping a job opens it from the bottom: the
details, voice note and photos, **Accept for PKR…**, buttons to ask for
**+PKR200 / +PKR500 / +PKR1,000** more, how soon he can come, and a line
for the customer. After sending, the card shows **Your offer: PKR…**.
The Play Store screenshot `6-technician.png` shows the old screen; take a
new one from a technician's phone.

**The home screen is laid out like inDrive's (new — no database step).**
Over the map: the ☰ button; a yellow bar **"We could not find you — Tap
to turn on location"** while the phone's location is off; a pin in the
middle with **"Set the job's address ›"**, which opens *Post a job*
straight on the map pin; and the locate button at the bottom right of the
map. Under it: one big tile (AC), one wide (Electrician), two small
(Plumber, UPS), then a row of small square tiles with their names under
them — CCTV, Wi-Fi, Solar, Appliances, Carpentry, Painting, Computers and
All trades, each with its own drawing — and then *What needs fixing & for
how much?* with your last jobs. inDrive's "10% off" badges are left out on
purpose: Pechkas has no discounts to show.

The map, the pin and the yellow bar need the **Google Maps key** (see
"Maps: the Google Maps key (once)"); without it the screen starts at the
tiles. The Play Store screenshot `docs/store/screenshots/1-home.png` shows
the old home: take a new one from your phone once the map is on.

The third welcome page now says **Pay when the work is done — Cash,
JazzCash or Easypaisa, straight to the technician. Nothing in advance.**
It said "cash, no wallet", which did not match the post screen. The app's
privacy policy still says customers pay "in cash"; that is a sentence for
you and the lawyer to settle, not one I changed.

**The first screens look like inDrive's (new — no database step).** The
welcome screen is now white, with **pechkas** at the top and three pages
to swipe through, each with a drawing and one line: *Name your price for
home repairs*, *Technicians Pechkas has checked*, *Pay in cash when the
work is done*. Under them are the dots, a black **Continue with phone**, a
grey **Continue with email**, and the line about the Terms of Use and
Privacy Policy. **Continue with phone** opens *Join with your mobile
number*: one big box with the Pakistan flag and **+92** already in it, and
**Next** at the bottom.

**Pictures of the jobs (26 November 2026, no database step).** The Plumber
page now shows a picture for each group (taps and sinks, toilet, geyser,
water motor, drains) and for the four tap and sink jobs, and the same
pictures appear in search and at the top of Post a job. The AC page has
the same: a picture at the top, on both groups and on all nine AC jobs,
and so has the Electrician page (three groups, all twelve jobs). UPS and
inverter has its picture at the top, and Solar has one at the top and on
each of its five jobs, listed on the page itself; Home appliances, CCTV,
Wi-Fi and internet, Painting and Computers the same. Carpentry is laid
out like Plumber, with a picture on its three groups and all eleven jobs.
Plumber's toilet, geyser, water motor and drains lists now have a
picture on every job too, so all 76 jobs have one. Home now shows the
pictures too, on every kind of work and on the job card at the top. Its
yellow top has no picture any more: "What needs fixing?" is one big line
above the search box (your choice, A122). The other trades
keep their line drawings until their pictures are made, one trade at a
time; home keeps the drawings until every trade is done. The pictures are
in your Figma file "Pechkas welcome illustrations".

**The welcome pictures (26 November 2026, no database step).** The three
welcome pages now show drawn people acting out each headline: a customer
holding her phone with her price, a technician in a Pechkas cap with a
verified tick, a customer paying beside the fixed AC. They were made with
Figma's image tool in your Figma file "Pechkas welcome illustrations"; to
change one, tell Claude what to change and it makes a new one there.

**The welcome screen's words (26 November 2026, no database step).**
Every page now has two lines in big letters, the second in colour, and
one short line under it: *Your price, your choice.*, *Verified
technicians.*, *Pay when it's done.* **"Verified" is only true once every
technician's identity is checked before his first job**: by the identity
company (office panel → First jobs), or, until there is a budget for it, by
you (office panel → CNIC checks → Switch it on). Whether the word
"Verified" suits a check done by you is your decision before the public. Until then, do not send any update to store
users (`apps/mobile/release.json`) and do not open the app to the public.

**The welcome screen's buttons (25 November 2026, no database step).**
**Continue with phone** is the one big button. Under it a thin line says
*or continue with*, then **Google** and **Email** as two white cards side
by side, so it is clear they are other ways in, not more steps. Until
Google is switched on, Email is one white card on its own. The drawings
on the three pages now sit at the same height and size.

**Continue with Google (new — needs your Google set-up, below).** On
Android, the welcome screen shows a black **Continue with Google** above the
other two, as on inDrive. It appears **by itself** the moment Google is
switched on in Supabase; until then the screen looks exactly as before, so
the new build can go out first. Google's own account chooser opens over the
app, then the person comes back signed in, is asked *How will you use
Pechkas?*, finds their first name already filled in, and types their mobile
number, as with an email. Not on iPhone: Apple then requires "Sign in with
Apple" as well, which is not built. Passkey: not recommended yet.

The privacy policy (website and app) and the Google Play answers in
`docs/store/data-safety.md` already say what Google sends. Steps:
**"Continue with Google (once)"** below.

To see it: a new **preview** build from `main`, then sign out
(**☰ → Settings → Sign out**).

**The privacy policy and the rules open inside the app (new — no
database step).** **Privacy policy**, **Terms of use**, the **Technician
agreement** and **Delete your account** used to open the website in the
phone's browser. Now each opens on its own screen in the app, the same way
everywhere: the welcome screen, Settings, Help and the technician
application. A link inside one (say, from the terms to the privacy
policy) opens the other in the app too.

The words still live on the website, and must: Google Play and the App
Store ask for the privacy policy and the delete-account page at a web
address. So there is still one place to change them: the website's
`src/pages/app/` pages. After any change there, ask Claude to copy them
into the app; the app and the stores' links then say the same thing.

On the way, three of those pages still told people to tap **Me**, which
the app no longer has since the menu layout. They now say **open the menu,
tap Settings**, on the website and in the app.

To see it: a new **preview** build from `main`, then on the welcome screen
tap **Terms** or **Privacy Policy**.

**Customer or technician — chosen, and switchable (new — needs one
database step).** Like inDrive, one account can be both:

- **The first question.** After signing in for the first time, the app
  asks **How will you use Pechkas?** with two big cards: **I need
  something fixed** and **I fix things**. Then comes only the first name
  (and the mobile number for an email account), with the choice shown at
  the top and a **Change** link.
- **The switch.** At the bottom of the **☰ menu**, where inDrive keeps
  "Driver mode", there is a green button: **Technician mode** for a
  customer, **Customer mode** for a technician. It is on the **Settings**
  screen too.
- A customer who has never applied is taken to the application. One who
  has applied goes straight to the technician screens; your approval
  still decides whether he gets jobs.
- A technician who switches to **Customer mode** is asked first, because
  he goes **offline**, any offer still waiting for an answer is **taken
  back**, and a job a customer asked for him by name goes to everyone.
  He stays approved: switching changes the screen, not your record of him.
- **Nobody switches in the middle of a job.** A customer whose job is
  still waiting for offers or has a technician coming, and a technician
  who has been chosen for a job, are told which job and asked to finish
  or cancel it first.
- A technician can now book a repair for himself. Before this, he was
  told to sign up again with another number. He can never offer on his
  own job.

These were the sensible defaults; say if you want any of them different.
To switch it on:

1. **Supabase → SQL Editor:** run `015_two_modes.sql`. It should
   say **Success**.
2. **Expo:** a new **preview** build from `main`, and install it.
3. Sign in with a new test number or email: the first screen asks **How
   will you use Pechkas?** On an approved technician's phone, open **☰** →
   **Customer mode** → **Switch**, and the customer home opens. **☰** →
   **Technician mode** switches back.

**Codes are 6 numbers, always (do this first — until you do, nobody can
sign in with email).** The app takes exactly **6 numbers**, for email and
text message alike, and the sixth number signs you in by itself. That is
your decision and it is final in the app: a longer code is refused with
*"That is 8 numbers, but a Pechkas code is always 6"*.

How many numbers go in the email is **not** in the app or the database. It
is one setting inside Supabase, and only you can change it. Your Supabase
is still set to **8**, which is why your email showed 34441291. Set it to 6:

1. **Supabase → Authentication → Sign In / Providers → Email.** Find
   **Email OTP Length**, set it to **6**, and **Save**.
2. Same page, **Phone** (only if you have switched it on): if there is an
   **SMS OTP Length**, make sure it says **6**, and **Save**.
3. On your phone, open the app, go back to the code screen and tap
   **Send a new code**. The new email shows **6 numbers**; type them and
   you are in. Every code from now on is 6, for everybody.

If an email ever shows anything other than 6 numbers, somebody has
changed that setting: put it back to 6. The app you have installed already
works this way, so no new build is needed for this.

**A job is followed live, like a ride on inDrive (new).** Posting a job
now opens that job's own screen: the Pechkas screw turning inside rings
while technicians are found, then **Choose your technician** with the
offers as cards, each with its time left and its own button. After you
choose, the same screen follows the visit to the end. The **home screen**
shows any job still happening in a card at the top — *Finding a
technician*, *Choose a technician · 2 offers*, *Bilal is on his way* —
and tapping it opens the job. **My jobs** is the full list: what is still
happening as cards at the top, everything earlier as rows under it; each
opens its job. No migration — a new **preview** build from `main`, then
post a job and watch it.

**"No thanks" on one offer (new — needs one database step).** Under each
offer's **Choose** button there is now **No thanks**. It asks first, then:

- the offer leaves the customer's list straight away;
- the technician gets one notification — *"Your offer was not taken"*, with
  the trade, the sector and the job number, nothing else;
- he cannot offer on that job again, and it leaves his list. Her other jobs
  still reach him: this is not a block;
- the office sees it in the job's history: *Turned down an offer · Bilal ·
  PKR5,500*.

Those were the sensible defaults; say if you want any of them different. To
switch it on:

1. **Supabase → SQL Editor:** run `014_declining_an_offer.sql`.
   It should say **Success**.
2. **Expo:** a new **preview** build from `main`, and install it.
3. Post a job, let two technicians offer, tap **No thanks** on one, then
   **Yes, turn it down**. On that technician's phone the job disappears and
   the notification arrives. **Me → This copy of the app** should say
   **Database: up to date**.

Raising her price while she waits: **built** (see "When nobody offers" at
the top).

**Maps (new — needs your Google Maps key).** The home screen opens on a map
of Islamabad with the cards in a sheet over it, as in inDrive; the round
arrow button shows where you are. **Post a job → Set the address on the map**
lets the customer move the map until the pin is on the house, and the
technician she chooses sees that pin on a small map (tap it for
directions). **iPhone needs nothing** — it uses Apple's maps. **Android
needs a Google Maps key**: until you add one, Android builds simply show no
maps and work as before. Steps: **"Maps: the Google Maps key (once)"**
below.

**The inDrive look (new).** As you asked, the app is now laid out the way
inDrive is: no bar of tabs along the bottom, a **☰ button** at the top left
that opens a side menu (your name and number, then Home, My jobs, Safety,
Help, Settings and Work with Pechkas), light grey screens with white
rounded cards, bold black headings and drawn pictures on the trade tiles.
Home asks **"What needs fixing & for how much?"** with your last two jobs
under it. Two new screens: **Safety** (the emergency numbers and what
Pechkas checks) and **Help** (WhatsApp or call the office). The technician
side is now light too, the same as the customer's, with its own ☰ menu. No migration — a new
**preview** build from `main`, then open the ☰ menu and try each item.

**Sign in first, like every big app (new).** The first screen after
installing — and after signing out — is a green welcome screen: what
Pechkas is, then **Continue with mobile number** or **Continue with email**.
Nothing else opens until somebody has signed in; a new number or email
simply becomes a new account, then the app asks for a first name and
whether you need something fixed or fix things yourself. Signed in, the
app opens straight on your own home screen every time. No migration — a
new **preview** build from `main`:

1. Install it. If you were signed in, you go straight to your home screen.
2. **Me → Sign out.** The welcome screen appears.
3. Close the app completely and open it again: still the welcome screen,
   and nothing behind it.
4. **Continue with mobile number** → your number → the code. You land on
   your own home screen.

**Formal English everywhere (new).** The Roman Urdu is gone: every screen,
button and notification is in formal English, for customers and technicians
alike, and the technician side has no language switch any more. "Assalam o
Alaikum" is now "Welcome", and the gate note talks about the guard. The store
screenshots were taken again. To get it:

1. **Supabase → SQL Editor:** run `013_english_only.sql`. It
   should say **Success**. From then on every notification is in English —
   even on a technician's phone that still has the old app.
2. **Expo:** a new **preview** build from `main`, and install it.
3. Go online as a technician: no **English** button at the top, and every
   line is English. **Me → This copy of the app** should say **Database:
   up to date**.

**Signing in with an email code (new).** On the sign-in screen, **Use my
email instead** sends a code by email — no Twilio needed. Somebody who signs
in by email types their mobile number next, because the technician they
choose still has to ring them. That number is marked **(not checked)** on
their **Me** screen and everywhere in the admin panel, since nobody has
proved it by SMS. Your own office alerts still go only to a number that
signed in by SMS. Set it up once: **"Setting up email sign-in (once)"**
below.

**Phase 8 — settings, blocking, terms.**

- **Admin → Settings.** Change the offer time, the "no offer" waiting time,
  the "asked for by name" time, the lowest offer, the highest counter, the
  visit fee, the wrong-code limit, the ratings rules and every flag limit —
  each only within a safe range, and every change is kept with your name
  under **Recent changes**. **Commission, the repeat fee, the credit limit,
  the guarantee reserve and the 30-day guarantee are shown but locked**,
  as you chose: they change only through Claude, in a migration.
- **Sectors.** Open or close a sector for new jobs from the same screen. A
  sector can only open once an approved technician works there; closing one
  leaves jobs already posted there as they are. The website and the store
  pages name the live sectors too, so tell Claude when you change one.
- **Blocking.** On a finished job (or one cancelled after she chose
  someone) a customer can tap **Never send me Bilal again**, with a reason
  if she likes. He never sees her jobs again and **is not told**. She can
  **Undo**. Two customers blocking the same man is a flag, and **Admin →
  Flags → Who blocked him** shows who and why.
- **Terms.** Drafts of the customer terms (**pechkas.net/app/terms**) and
  the technician agreement (**pechkas.net/app/technician-agreement**),
  linked from the sign-in screen, the application form and **Me**. They
  describe exactly what the app does, and every legal question is marked
  **[DECIDE WITH A LAWYER]** rather than guessed.

**Phase 7 — after launch.** Four things, all built and tested:

- **"Ask Bilal again."** On a finished job the customer has an **Ask Bilal
  again** button. Her next job in that trade goes to **him alone for 10
  minutes**, with a yellow-edged card at the top of his screen, then to
  every checked technician. He can tap **I am unavailable this time** and it
  goes to everyone at once (she is told); she can tap **Ask everyone now**.
  If he is offline, over the credit limit, or does not work in her sector,
  it is never held — it goes to everyone straight away and her screen says
  why.
- **The repeat fee: 7% of the labour** when the customer has had a job
  **done** by the same technician before — whether she asked for him or
  just chose him again. A job that stopped at the door or was cancelled
  does not count. He sees the 7% on the job before he offers, and it is
  written on the job when it is done.
- **Admin → Demand.** For the last 7, 30 or 90 days: jobs per sector and
  trade, how many **never had an offer**, how many you placed by hand, and
  how many technicians cover each; the trades in your live sectors with
  **nobody at all**; and the sectors you do not serve yet that customers
  asked for — on the post screen they now tap **My sector is not listed**
  and choose theirs. Nothing is promised to them.
- **Admin → Flags.** Patterns worth a look, over the last 60 days: a
  technician whose jobs keep ending in a refused new price, who asks for a
  new price on most jobs, whose parts are most of the price, who is often
  late or did not arrive, with many wrong start codes, complaints, low
  stars, or many jobs for one customer; a customer who cancels late a lot,
  or whom technicians report.
  **Flags only: nothing happens to anybody by itself.** You ring, write
  what you found, and press **Checked — it is fine** or suspend him
  yourself under Technicians. The limits are guesses until real jobs show
  what is normal; they are settings (below).

The app privacy policy on the website says the three new things it now
keeps: who a customer asked for, a sector she told you about, and notes
you write on a flag.

**Phase 6b — the App Store (iPhone).** The same app, built for iPhone on
Expo's servers — no Mac needed. Ready for you, with the steps under
**"Putting the app on the App Store"** below:

- the iPhone settings Apple checks: every permission says exactly why it
  is needed, permissions the app never uses are removed, the encryption
  question is answered in the app, and Apple's privacy manifest is
  included;
- iPhone screenshots at the size Apple requires, the App Store text, the
  App Privacy answers, the age-rating answers and the review notes, in
  `docs/store/app-store.md`;
- the privacy policy now says Apple carries notifications on iPhones.

You chose: an **individual** Apple account (the App Store shows your name as
the seller), a **friend with an iPhone** tests it on TestFlight first, and
**Pakistan only**.

**Phase 6 — Google Play.** Everything the store asks for is ready, and the
steps are under **"Putting the app on Google Play"** below:

- the store text, the icon, the banner and six screenshots
  (`docs/store/`);
- the answers to every App content form — Data safety, Content rating,
  App access and the rest (`docs/store/data-safety.md`,
  `docs/store/review-notes.md`);
- the app's privacy policy at **pechkas.net/app/privacy** and how to delete
  an account at **pechkas.net/app/delete-account** — new pages on the
  website, nothing else there changed. Both are drafts with a visible
  review box until a lawyer has read them;
- the app itself is tidied for review: no "being built" screen anywhere,
  links to the privacy policy on the sign-in and Me screens, only the
  permissions it really uses, and store builds that number themselves.

Google requires a personal account's first app to run a **closed test with
at least 12 testers for 14 days** before it can go public. The iPhone
version comes after Android is live.

**Phase 5 — money and trust.**

- **Parts and commission.** At **Mark job as done** the technician says what he
  spent on parts and photographs the shop receipt. Pechkas' fee is 10% of the
  rest — his labour — rounded down. The customer sees the split and the
  receipt.
- **The books.** Every rupee a technician owes and pays is written in a
  ledger that nobody can edit, not even you; a mistake is undone with
  **Undo**, which writes the opposite and keeps both. 20% of each commission
  is set aside as the **guarantee reserve**. A visit fee carries no
  commission: it is only petrol.
- **The credit limit.** Over **PKR3,000** owed, a technician cannot send new
  offers. His phone tells him once, and his screen says how much and where
  to pay.
- **Paying.** He sends the money by JazzCash, Easypaisa, bank or cash, and
  you record it in **Admin → Money → Record a payment** with the
  transaction ID. His phone is told. You type, once, where technicians
  should send money; until you do, the app tells them to ask the office.
- **His account.** The technician taps **You owe Pechkas** for **My account**: what he owes, this month's jobs, parts and fees, his stars, what
  customers said, and every line.
- **Ratings.** Both rate each other, 1 to 5 stars. Neither sees the other's
  until both have rated or two days pass. Customers see a technician's
  stars only after **3 ratings** — "New" before that — and how many jobs he
  has really done. A technician's rating of a customer is seen only by you.
- **Problems.** Either side can **report a problem** during a job or for a
  day after; the customer can **claim the 30-day guarantee**. Both go to
  **Admin → Problems**, and to your phone.
- **The emergency button**, on every job that is on, for both sides. Pressing
  it tells your phone at once, then sends where the phone is if it can. The
  screen shows **Police 15, Rescue 1122, Fire brigade 16, Edhi 115** and
  your office number. "Pressed by mistake" tells you that too. Nothing is
  closed in Problems without a note of what was done.

**Phase 4 — doing the job.** Once a customer has chosen a technician, the
job goes step by step, and every step is written down for you:

1. He taps **I am on my way** and then **I have arrived**. Her phone buzzes at each.
2. Her app shows a **4-digit start code**. He types it in at the gate with a
   **photo of how it was** before he can start. It proves the man at the
   door is the one the app sent. Five wrong codes lock it, your phone is
   told, and you unlock it from the admin panel after ringing them both.
3. If the job is bigger than it looked, he **cannot just ask for more at the
   door**: he sends the new price, a reason and a photo, and she taps
   **Approve** or **Decline** in her app. Declined, the job stops and she
   pays only the **visit fee** — PKR300 for now (see below).
4. He finishes with a **photo of the finished work**. Her app says exactly
   what to pay him in cash. For 24 hours she has a **Something is wrong**
   button, which comes straight to you.
5. The two can **chat** in the app, text only. You can read every chat in the
   admin panel, and both of them are told so.

The admin panel has new tabs — **Under way** and **Finished** — and each job
has **History, chat and photos**: who did what, when. **Needs you** now
also shows locked codes, problems reported, and jobs that look stuck (on
the way for over 3 hours, or working for over 10).

**Phase 3 — bidding.** A customer posts a job and names a price (phase 2).
Approved technicians who switch themselves **Online** see new jobs in their
own trades and sectors — the sector, the customer's first name, the voice
note and photos, never the street, house or phone number. Each one either
**accepts** the customer's price or **sends his own**, with how soon he can
come and one optional line. The customer sees every offer with the
technician's first name and years in the trade and **chooses one**. Only then
does that technician get the address and the number, and the customer gets
his. You see it all in the admin panel, and a job nobody has offered on for
15 minutes appears under **Needs you**, where you can ring round and place it
by hand.

**Phase 3b — notifications.** The phone now buzzes, even with the app
closed: a technician who is **Online** when a job he could take is posted;
a customer when an offer arrives; a technician when he is chosen, when
somebody else is chosen instead of him, or when a job he offered on or was
going to is cancelled; a customer when you place or cancel their job from
the admin panel; and **you**, on your own phone, when a job has had no offer
for 15 minutes — once per job. The database sends them, through Expo's
free push service and Google's Firebase. A notification says the trade, the
sector, a first name, a price and the job number — **never** an address, a
landmark, a gate note or a phone number, because it shows on a lock screen.
The app asks for permission when a technician goes online and when a
customer has a job waiting, not when it first opens.

It needs a free Firebase account, set up once — **"Setting up
notifications (once)"** below. Until then everything still works; nobody
is buzzed, and the screens still update by themselves while open.

| Phase | What | State |
| --- | --- | --- |
| 0 | Foundations: the app opens, the database is locked down | Done |
| 1 | Sign-in, technician applications, you approve them | Done |
| 2 | Customers post jobs with voice notes, video, photos and a price | Done |
| 3 | Bidding: technicians accept or counter, customer chooses | Done |
| 3b | Notifications: a new job buzzes the technician, a new offer buzzes the customer, a waiting job buzzes you | Done |
| 4 | Doing the job: on the way, start code, photos, new price at the door, visit fee, chat, done | Done |
| 5 | Money and trust: parts, commission, ledger, credit limit, payments, ratings, problems, guarantee, emergency | Done |
| 6 | Google Play: listing, policy pages, forms, closed test → public | **Ready — your steps below** |
| 6b | App Store (iPhone): settings, screenshots, App Privacy, age rating, TestFlight → review | **Ready — your steps below** |
| 7 | After launch: ask a technician again, 7% repeat fee, demand report, fraud flags | Done — **"Trying phase 7"** below |
| 8 | Settings screen, customers blocking a technician, terms and technician agreement | Done — **"Trying phase 8"** below |

## Test the whole app, start to finish

One full job, from posting it to paying, takes about 30 minutes. Do it after
every new build that changes how a job works. You play three people: the
**customer**, the **technician** and **the office**.

### What you need (once)

1. **Two phone numbers in Supabase**, so no SMS is needed: **Authentication
   → Sign In / Providers → Phone → Test Phone Numbers and OTPs** (scroll
   down; **Enable Phone provider** must be on). The number with `92` in
   front, without `+` or the first `0`, then `=` and a six-digit code, with
   a comma between two of them. Use one for the customer and one for the
   technician. They can be made-up numbers, because no message is ever sent
   to them.
2. **The database up to date**: paste `supabase/checks/1_which_migrations_ran.sql`
   into **Supabase → SQL Editor** and press **Run**. Every line should say
   **ran on …**. Run any file that says **NOT RUN**, oldest first.
3. **Two Android phones** if you can, with the newest **preview** build on
   both (see "Try the app on your phone"). A family member's old phone is
   enough. With only one phone, sign out and sign in again with the other
   number each time the steps change person: **☰ → Settings → Sign out**.
4. **The admin panel** open in a browser on your computer, signed in.
5. **The first-job numbers saved**: **Admin → First jobs**. While any is
   empty, a red card **Numbers not set yet** lists them with the figures
   you decided (A102 and A104; the price limit is PKR5,000): press **Save
   these … numbers**, then **OK**. To choose a different number, type it
   under **Settings → First jobs** instead. Until **Highest price on a technician's first
   jobs** is set, no new technician can make an offer: his phone says
   "Offering on first jobs is not switched on yet".
6. **A new technician's CNIC approved**, while the CNIC check is on: he
   sends his three pictures from **Verify your identity before your first
   job**, and you press **Approve** under **CNIC checks** in the panel.
   Until then he sees no jobs.

### The test

**The technician joins (phone B)**

1. Open the app, **Continue with phone**, the technician's number, the code.
2. Choose **I fix things**. Fill in a name, tick **AC**, the years, sector
   **F‑11**, a line about yourself, and press **Submit application**.

**The office approves him (browser)**

3. **Technicians → Waiting**: find him, record the three checks (identity,
   trial job, rules) with **Record**, then press **Approve**.
4. **Settings → Sectors taking jobs**: make sure **F‑11** is open.

**He goes to work (phone B)**

5. Pull the screen down to refresh. The technician screen opens. Tap **Go
   online**, and allow notifications if the phone asks.

**The customer posts a job (phone A)**

6. **Continue with phone**, the customer's number, the code, then **I need
   something fixed** and a first name.
7. Tap the **AC** tile. Choose a job, record a short **voice note** or add a
   **photo**, and type a few words.
8. **Address**: **Set the address on the map** (or **Use my location**
   until the Maps key is added), **Confirm this spot**, check it says
   **Sector F‑11 · read from the map**, type a **House or flat**, tap **Home**.
9. **When**: tap **Tomorrow**. **Your price**: leave it or change it.
   Press **Post job**. You land on the job's screen, searching.

**He makes an offer (phone B)**

10. The job appears in his list (and buzzes, if notifications are set up).
    Open it, play the voice note, pick **When will you arrive** — say
    **2–4pm** — and press **Accept for PKR…**.

**She chooses (phone A)**

11. The offer appears with **Arrives …, 2–4pm**. Tap **See …'s profile**,
    then **Choose …** and **Yes, choose …**. Her screen now shows his
    first name, his number, and a **start code** in large figures.

**The visit (phone B, then A)**

12. He taps **I am on my way**, then **I have arrived**. She sees each step.
13. He types the **start code** she reads him, takes the before photo, and
    taps **Start the job**.
14. He takes the after photo and taps **Mark job as done**.
15. She sees **what to pay**, then **Rate** him with a line of words.
    He rates her too.

**The office checks (browser)**

16. **Jobs**: the job is there with every step. **Money**: he owes Pechkas
    10% of the labour.

**After the job (phone A)**

17. **My jobs** lists it under **Earlier**. Open it and try **Book again**:
    Post a job opens with everything filled in.

### With only one phone

One account cannot offer on its own job, so you still need two numbers;
the phone takes turns being each person. Changing person takes about half
a minute: **☰ → Settings → Sign out**, then **Continue with phone**, the
other test number, its code. He stays **Online** while signed out.

Do the test above in this order, so you change person only five times:

1. **As the technician**: apply (steps 1–2). Approve him in the browser
   (steps 3–4). Back on the phone: **Go online** (step 5).
2. **Change to the customer**: post the job (steps 6–9).
3. **Change to the technician**: make the offer (step 10).
4. **Change to the customer**, quickly — an offer stays open for 10
   minutes: choose him (step 11). **Write the start code down.**
5. **Change to the technician**: on my way, arrived, the start code, the
   photos, done (steps 12–14).
6. **Change to the customer**: pay, rate, Book again (steps 15 and 17).

Signing out also clears the phone's saved addresses and any half-written
job — on purpose, so the next person never sees them.

**Faster, if your phone has it**: **Settings → System → Multiple users**
(on some phones **Settings → Users & accounts**) → **Add guest** or **Add
user**. Each user is a separate copy of the phone with its own apps: install
the Pechkas APK in the second user too, sign in there as the technician,
and switch users from the notification shade instead of signing out.

### Also worth trying

- **Turn an offer down** (**No thanks**), and **cancel** a job before he
  arrives.
- **A new price**: during the job he taps **Request a new price** with a
  reason and a photo; she **Approves** or **Declines** it.
- **Emergency**: press it once on a test job and check the office alert;
  then **Pressed by mistake**.
- **No signal**: turn on aeroplane mode on one phone; the app should say
  **No internet connection**, not crash.
- **Delete my account** with the customer's test number at the end, and
  check it is gone from the admin panel.

### Not testable yet

- **Notifications** need the Firebase step ("Setting up notifications").
- **The real map** needs the Google Maps key ("Maps: the Google Maps key").
  Until then the map box shows a drawing.
- **Real SMS codes** need Twilio; the test numbers above stand in.

### When something is wrong

Send Claude a **screenshot**, what you tapped just before, and the line
under **☰ → Settings → This copy of the app** (the version and code).

---

## The settings you chose

Stored in the database table `settings`. Changing one is a new migration,
not a new app.

| Setting | Value |
| --- | --- |
| Commission | 10% of the agreed price, labour only |
| Credit limit | PKR3,000 owed, then no new offers until settled |
| Offer stays open | 10 minutes |
| Untaken job | The customer is told after 20 minutes (today) or 3 hours (later day); the office is told only about guarantee repairs |
| Guarantee | 30 days on repairs and installations, 7 on services |
| **Lowest offer a customer can make** | **PKR1,000** — your published inspection fee. **Confirm or change.** |
| **Highest counter-offer** | **2× the customer's price** (PKR2,000 job → at most PKR4,000). **Confirm or change.** |
| Open jobs one customer may have | 5 |
| Jobs one customer may post in a day | 10 |
| **Sectors taking jobs** | **F-11, E-11, G-13** — the same as the website. **Confirm or change.** |
| **Commission** | **10% of the labour** — the price minus parts with a receipt — rounded down. None on a visit fee. |
| **Guarantee reserve** | **20% of each commission**, set aside for redoing failed work |
| **Stars shown after** | **3 ratings**; "New" before that. Ratings may be given for 14 days. |
| **Emergency numbers** | Police 15, Rescue 1122, Fire brigade 16, Edhi 115 — confirmed by you |
| **Visit fee** | **PKR300 to PKR1,000**, the petrol for his trip — your decision. Until Google Maps is connected the trip cannot be measured, so it is **PKR300**, your rule for "no distance". |
| Wrong start codes before it locks | 5 |
| **Repeat fee** | **7% of the labour** when the customer has had a job done by the same technician before |
| **A job asked for by name** | His alone for **10 minutes**, then everyone's |
| **Flags look back** | **60 days** |
| Flag: refused new prices | **30%** of his finished jobs, once he has **3** |
| Flag: asked a new price | **50%** of his finished jobs, once he has **3** |
| Flag: parts-heavy jobs | **2** jobs where parts were **60%** or more of the price |
| Flag: wrong start codes | **5** on his jobs |
| Flag: cancelled after he was chosen | **3** jobs |
| Flag: problems or claims about somebody | **2** |
| Flag: ratings of 1 or 2 stars | **3** |
| Flag: jobs for one customer | **4** |
| Flag: a customer's cancellations | **5** |
| App identifier | `net.pechkas.app` — permanent |

**Still open:** every open business decision is now in one numbered list,
**`docs/DECISIONS.md`**, with what is already decided underneath it. Go
through it one number at a time ("let's do D10").
- **Approval needs all three checks** — identity, a trial job, the rules. If
  you want to approve without a trial job, say so; it is one line to change.

---

## Setting up phase 1 (once)

Do these in order. None of them needs Claude, and nothing secret goes into a
chat.

### A. Supabase: the database changes

Run both migrations from the table further down, in order, if you have not
already: `…_foundations.sql`, then `…_accounts_and_technicians.sql`.

### B. Supabase: your own admin login

1. supabase.com → **pechkas-app-bidding** → **Authentication** → **Users** →
   **Add user** → **Create new user**.
2. Your email, a strong password you keep private, and tick **Auto Confirm
   User**. Create.
3. **SQL Editor** → **New query**, paste this with your real email, and Run:

   ```sql
   select public.make_owner('you@example.com', 'Zohaib');
   ```

   It should answer **Done. Zohaib can now sign in to the admin panel.**
   Nobody can run this from the app or the admin panel — only here.

### C. Supabase: phone sign-in, with test numbers

1. **Authentication** → **Sign In / Providers** (or **Providers**) →
   **Phone** → turn it on.
2. Find **Test phone numbers and OTPs** and add your own number and a code,
   like this — the number without the `+` or the first `0`:

   ```
   923001234567=123456
   ```

   Add one for a second phone too if you want to play customer and
   technician at once. These numbers sign in with that code and no SMS is
   sent, so it costs nothing.
3. Save. **If Supabase will not let you turn Phone on without choosing an SMS
   company first, stop there and tell Claude what the screen says.**

### D. Copy two values into Expo (for the phone app)

1. Supabase → **Project Settings** → **API** (or **Data API** and **API
   Keys**). You need two things:
   - **Project URL** — like `https://abcdefgh.supabase.co`
   - the **publishable** key (older projects call it **anon public**).
     **Never** the `secret` or `service_role` key.
2. expo.dev → **Pechkas App** → **Environment variables** → **Add variable**,
   twice, each for the **Preview** and **Production** environments:

   | Name | Value |
   | --- | --- |
   | `EXPO_PUBLIC_SUPABASE_URL` | the Project URL |
   | `EXPO_PUBLIC_SUPABASE_ANON_KEY` | the publishable / anon public key |

   Visibility: **Plain text** is fine — both are printed inside every copy of
   the app on purpose. The database is what decides who sees what.
3. Start a new **preview** build (steps below). The old build does not know
   these values; they are baked in when it is built.

### E. Put the admin panel online (Vercel)

1. vercel.com → **Add New…** → **Project** → import
   **zaibprops-code/pechkas-app-bidding**.
2. **Root Directory**: `apps/admin`. Framework: **Vite** (it should guess).
3. **Environment Variables** — the same two values, with different names:

   | Name | Value |
   | --- | --- |
   | `VITE_SUPABASE_URL` | the Project URL |
   | `VITE_SUPABASE_ANON_KEY` | the publishable / anon public key |

4. **Deploy**. You get an address like `pechkas-app-bidding.vercel.app`.

   **Always open the office panel at its main address.** An address with a
   run of random letters in the middle (like
   `pechkas-app-bidding-1abc2defg-….vercel.app`) is one old copy that never
   changes, so new cards never appear there (this happened on 4 December
   2026: the Job hours card was missing). To find the main address:
   vercel.com → **pechkas-app-bidding** → the **Visit** button at the top.
   Save that page as a bookmark. A quick check: under **Settings → Ask old
   copies to update**, the panel says which edition it is.
5. Optional, later: **Settings → Domains** → add `admin.pechkas.net` and
   follow what Vercel says to add to the DNS.

### F. Try it

1. Install the new build. **Continue with mobile number** → your test number → the code.
2. Choose **I fix things**, fill in the form, send it.
3. Open the admin panel, sign in with your email, find yourself under
   **Waiting**, record the three checks, press **Approve**.
4. On the phone, pull the technician screen down to refresh: it should open the technician work screen, with the **Offline / Online** switch at the top.
5. **Me → Delete my account** should remove you completely. If it says
   "Something went wrong", tell Claude — Supabase sometimes needs one extra
   permission for this.

---

## See the app without installing it

Open **https://claude.ai/artifact/C5cHrZkaysrbB16jkGiqNG**. It is the real
app with made-up people and jobs, running in the page.

1. Tap **Continue with phone**.
2. Type **300 111 2222** for Ayesha (a customer) or **300 333 4444** for
   Bilal (a technician). Any other number makes a new account.
3. The code is always **123456**.

It forgets everything when the page reloads. It cannot use the camera, a
real map, your location or notifications, so try those on your phone. Ask
Claude to refresh it whenever the app changes.

## The screens as your approved mocks (25 November 2026)

1. **Supabase → SQL Editor**: run
   `supabase/migrations/051_as_the_mocks.sql`, after
   `050_late_from_minutes.sql`. It should say **Success**.
2. **Try it** (two phones, or the demo):
   - Post a job. The map fills the screen with soft waves, the technicians
     near you as small briefcase dots, **× Cancel job** at the top, and the
     sheet with the countdown, **Raise my price** and the automatic choice.
   - When the countdown ends, **Still looking?** asks once; later, **No
     offer yet. You don't have to wait here.**
   - When a technician offers, his offer drops in from the top; **See**
     opens **Choose a technician** with **No thanks** / **Choose …**.
   - After choosing: the map with him on it and the sheet saying where he
     is; at your door, **He has arrived** and the start code.
   - As a technician: **Around F‑11 · within 5 km** under Jobs near you,
     minutes on each job once the Google key is in, and the short offer
     sheet with **Offer sent to …** in green.
3. **Costs to watch**: minutes in his list are paid Google requests after
   the free 10,000 a month. If the bill grows, Admin → Settings →
   "feed_route_minutes" asks less often (5 to 60 minutes).

## When a technician is due, and late (25 November 2026)

1. **Supabase → SQL Editor**: run
   `supabase/migrations/050_late_from_minutes.sql`, after
   `049_google_minutes.sql`. It should say **Success**.
2. **Try it** (two phones, or the demo):
   - As a technician, open a job and tap **Make an offer**. There are no
     two-hour times to pick any more, only one line saying Google Maps
     works out how long you take.
   - As the customer, choose him. Your job now says **Due by 3:40pm** —
     with ", from Google Maps" when Google gave the minutes. His job says
     **Due by 3:40pm … After 3:55pm you count as late.**
   - 15 minutes after that time, she is shown **has not arrived** with
     **Find another technician**, and cancelling never counts against her.
   - After 9pm, Post a job says **Tomorrow morning, as soon as possible**.
     A job nobody took now closes at 10pm, not 8pm.
3. **Two numbers to check (D40)**, in **Admin → Settings**: a possible
   no-show is 60 minutes after he was due, and with no Google minutes he
   is due 60 minutes after she chose him. Both are my guesses; change them
   there if you want something else (30 to 180 minutes). The 15 minutes
   is yours and is fixed, because the terms say it.

## Minutes from Google Maps, and seeing him come (25 November 2026)

1. **Supabase → SQL Editor**: run
   `supabase/migrations/049_google_minutes.sql`, after
   `048_jobs_near_him.sql`. It should say **Success**.
2. **Make a key for Google's Routes service** (the minutes). In
   **console.cloud.google.com**, open the same project as your Maps key:
   - **APIs & Services → Library**, search **Routes API**, tap **Enable**.
     Billing must be on for the project. The app asks for minutes with
     live traffic, which Google counts as its "Compute Routes Pro" price:
     at the time of writing (December 2026) the first 5,000 requests each
     month are free, then about $10 per 1,000. Google changes its prices;
     the page is developers.google.com/maps/billing-and-pricing/pricing.
   - **APIs & Services → Credentials → Create credentials → API key**.
     Open the new key, and under **API restrictions** choose **Restrict
     key** and tick only **Routes API**. Save.
3. **Put the key in Supabase, never in the chat**: Supabase → your project
   → **Project Settings → Vault** (or **Integrations → Vault**) → **Add new
   secret**. Name: `google_routes_key`. Secret: paste the key. Save.
4. **Try it**: as a technician, make an offer while online. As the
   customer, the offer shows "9 min away · 2.1 km" within a minute (before
   the key, it shows "About 2 km away"). Choose him; when he taps **On my
   way**, she sees him on her map with the road and the minutes left.
5. If the minutes never appear: Supabase → **Database → Extensions**,
   check **pg_net** is on (notifications already need it).

## Jobs near the technician, and the waiting screen (25 November 2026)

1. **Supabase → SQL Editor**: run
   `supabase/migrations/048_jobs_near_him.sql`, after
   `047_fast_posting.sql`. It should say **Success**. No new
   build: the screens come as an update.
2. **On your test phone, as a technician**: switch to Offline, then **Go
   online**. The first time, a card explains why Pechkas needs your
   location; then the phone asks. Allow it "only while using the app".
   Each job now says "About 3 km away". Under **Go online** you can tap
   **Make where I am now my home area**.
3. **As a customer**, post a job. The waiting screen shows your map with
   soft waves, "Searching within 5 km" growing to all of Islamabad in 8
   minutes, how many technicians have looked, and a switch:
   **Automatically choose the first technician who accepts** your price
   (off unless you turn it on).
4. **To change the numbers**: Admin → **Settings** → Jobs and offers: the
   first distance (5,000 metres), all of Islamabad (40,000 metres), the
   minutes to get there (8), and how long a technician's last position
   counts (180 minutes).
5. Older copies of the app cannot go online any more (they send no
   location). Once this update is on every test phone, you can ask older
   copies to update in Admin → Settings → App switches (edition 9).

## A faster Post a job (25 November 2026)

What you decided: three steps instead of one long page; every job as soon
as possible; anywhere in Islamabad (Bahria Town and DHA too); and a lowest
price of 60% of the usual price.

1. **Supabase → SQL Editor**: run
   `supabase/migrations/047_fast_posting.sql`, after the files
   before it. It should say **Success**. No new build: the screens come as
   an update.
2. **Try it on your phone**: home → a kind of work → a job.
   - **1 of 3**: tap the big black button and say what is wrong, or add a
     photo, then **Next**.
   - **2 of 3**: the map fills the screen. Drag it; the street and sector
     are read for you. **Confirm this spot**, type the house number,
     **Next**. Put the pin in Rawalpindi to see "Islamabad only, for now".
   - **3 of 3**: press − until it stops: that is the lowest for the job
     (60% of the usual price). Then **Post job**.
3. **To change the 60%**: Admin → **Settings** → Jobs and offers → "Lowest
   price for a job, as a share of its usual price". 6000 is 60%; anything
   from 3000 (30%) to 10000 (100%) is allowed, and every change is kept on
   record.
4. The app's terms and privacy page on pechkas.net were updated to say the
   same (jobs anywhere in Islamabad; the map's search). They go live with
   the website's next deploy.

## Deleting an account, redesigned (25 November 2026)

1. **Supabase → SQL Editor**: run
   `supabase/migrations/046_delete_account.sql`, after the files
   before it. It should say **Success**. No new build: the screen comes as
   an update.
2. **In the app**: menu → **Settings** → **Delete my account** now opens its
   own page: your numbers, what goes, what is kept, and a red button you
   hold for 2 seconds. With a job still open or under way it asks you to
   finish or cancel that job first.
3. **On the website, without the app** (Google Play needs this): in
   **Vercel → the Pechkas website project → Settings → Environment
   Variables**, add two, for Production:
   - `PUBLIC_APP_SUPABASE_URL` — the same value as the app's
     `EXPO_PUBLIC_SUPABASE_URL` in Expo.
   - `PUBLIC_APP_SUPABASE_ANON_KEY` — the same value as the app's
     `EXPO_PUBLIC_SUPABASE_ANON_KEY` in Expo. It is the app's public key,
     already inside every copy of the app; never the service-role key.
   Then **Deployments → the newest → Redeploy**. Until both are set, the
   page tells people to use the app instead.
4. **Try it** on pechkas.net/app/delete-account with a test account: the
   number, the code, then **Delete my account**. Each try sends one text
   message, like signing in.

## Everything with the office happens in the app (25 November 2026)

Your rule: no calls and no WhatsApp, either way. People write to the
office inside the app, and the office answers them there.

1. **Supabase → SQL Editor**: run
   `supabase/migrations/045_in_the_app.sql`, after
   `044_office_answers.sql`. It should say **Success**. No new
   build: the screens come as an update.
2. **Where people write**: menu → **Help** → **Write to the office** (also
   **Support** in the menu, and **Write to the office** / **Get help with
   this job** on a job). They choose the job, or "Not about a job".
3. **Where you answer**: admin panel → **Problems**. Messages sit there with
   the reports (kind **Message**). Type in **Answer … in the app** and press
   **Send the answer**. Your phone is told when somebody writes: who, and
   the job number, never the words.
4. **Writing first**: everywhere the panel used to show **Call**, it now
   shows **Write to … in the app**. What you type is what they read, under
   Write to the office.
5. **Still to decide**: the website's delete-account page still offers
   WhatsApp and a call, because Google Play wants a way to ask for deletion
   without the app. Tell Claude what you want there.

## The office answers reports in the app (25 November 2026)

When a customer or technician taps **Report** on a job (or **Something is
wrong** on a finished one), the app used to say the office would call them.
You take no calls, so the office now answers in writing, inside the app.

1. **Supabase → SQL Editor**: run
   `supabase/migrations/044_office_answers.sql`, after the files
   before it. It should say **Success**. No new build: the screens come as
   an update.
2. **To answer**: admin panel → **Problems**. Each report now has a box,
   **Answer … in the app**. What you type there is exactly what they read.
   Press **Send the answer**. They get a notification saying only that the
   office answered and the job number; the words stay in the app. You can
   correct an answer later; they see the newest.
3. **Closing** is unchanged: the note under **What was done about it** is
   your own record and is never shown to them.
4. **Where they read it**: on the job itself, under the Report box, and in
   **Help → Write to the office**, under **Your messages**.

## Settings, redesigned (25 November 2026)

1. **Supabase → SQL Editor**: run
   `supabase/migrations/043_settings_page.sql`, after the files
   before it. It should say **Success**. No new build: the screen comes as
   an update.
2. **Try it**: menu → **Settings**. Your name on the yellow top (green for
   a technician), then one white strip of three numbers — tap any of them
   to open where it is counted. A customer can tap the pencil on her
   initial to correct her first name, and **Saved addresses** to see or
   forget the addresses her phone remembers. A technician can tap his
   rating to read what customers wrote.
3. **Technician mode** and **Legal documents** are no longer on Settings:
   both are in the menu.

## Notifications: what Pechkas told you (25 November 2026)

1. **Supabase → SQL Editor**: run
   `supabase/migrations/042_notifications_inbox.sql`, after the
   files before it (including `041_job_story.sql`). It should
   say **Success**. No new build: the screen comes as an update.
2. **Try it**: menu → **Notifications** (the row shows how many are
   unread). You see every notification Pechkas sent you in the last 90
   days, newest first, 30 at a time. Tap one to open its job. **Unread**
   shows only the new ones; **Mark all read** clears the number.
3. Notifications older than 90 days are no longer shown, but the database
   still keeps them: they are the office's proof in a dispute. How long to
   keep them is still your decision, like the photos (B1).

## A finished job's own page (25 November 2026)

1. **Supabase → SQL Editor**: run
   `supabase/migrations/041_job_story.sql`, after the files
   before it. It should say **Success**. No new build: the screens come to
   your test phone by themselves as an update.
2. Until you run it, the app shows **Waiting for a database update**. Run
   it first, then open the app.
3. **Try it**: menu → **My jobs** → **Past** → tap a job. Done jobs show
   what you paid, **Share receipt**, the guarantee and **It has failed
   again**, then who came, your stars, the technician's note for you, and
   **See every step** (everything that happened, to the minute). At the
   foot: **Ask … again**, **Book again**, **Get help with this job**
   (WhatsApp, with the job number already typed), **Report something
   unsafe** and **Never send me …**. A cancelled job says what happened
   and that nothing was charged.
4. **Technicians**: when they tap **Work finished** there is a new, optional
   box, **A note for the customer**. It refuses phone numbers and CNICs.
   The customer reads it on that job's page. The website's privacy page
   says so already.

## My jobs: Now and Past (24 November 2026)

1. **Supabase → SQL Editor**: run
   `supabase/migrations/039_job_history.sql`, then
   `supabase/migrations/040_history_who_where.sql` (the search
   reads what you wrote; **Who came** and **Where**), after the files
   before them. Each should say **Success**. If you already ran the first
   one yesterday, run only the second. No new build: the screen comes to
   your test phone by itself as an update.
2. Until you run it, the app shows **Waiting for a database update** on
   every phone that has the new screen. Run it first, then open the app.
3. **Try it**: open the menu → **My jobs**. It opens on **Now**. Tap
   **Past**: type a word from an old job in the box, then tap the filter
   button at the end of the box and try **When** — tap a first day and a
   last day on the calendar. The black button says how many jobs you will
   see. **Who came** lists the technicians who worked for you; **Where**
   appears only when your jobs were at more than one address.

## The repeat rate looks back 12 months (A105, decided 22 November 2026)

1. **Supabase → SQL Editor**: run
   `supabase/migrations/038_repeat_window.sql`, after the files
   before it. It should say **Success**. No new build.
2. What changes: the 7% fee for a returning customer now needs a job
   finished together in the 12 months before she chose him. Older ones pay
   10%. Nothing to type: the 12 is locked, like the 10% and 7%.
3. **Online** (A106) stays as it is: the technician switches it himself.

## First-job numbers and where technicians pay (decided 18 November 2026)

**The first-job limit on the work (A104) is one more database file**, after
the four edition-8 files: **Supabase → SQL Editor**, run
`supabase/migrations/037_first_job_labour.sql`. It should say
**Success**. No new build: the screens come with the edition-8 build, or by
themselves as an update if you have already made it.

**Try it** (a test account on first jobs, and a customer):
1. As the technician, open a job and make an offer above PKR5,000: it is
   refused and says the limit is on your work. Type some parts in **Of this
   price, parts with a shop receipt**: below the line, **Your work** shows
   what counts, and the offer goes through when that is PKR5,000 or less.
2. As the customer, the offer says **Includes PKR… of parts, with a shop
   receipt**.
3. During the job, ask a new price whose work is over PKR5,000: a yellow
   box says it is above the limit for new technicians. Send it. The
   customer's card says it is more than Pechkas allows new technicians.
   If she approves, **My account → first jobs** later shows that job as
   not counted: *Your work came to more than the limit for first jobs*.

**Type the first-job numbers** after the database steps:
**Admin → Settings → First jobs**. Type each number, then press its
**Save**. Type rupees and percentages as plain numbers.

| The row says | Type |
| --- | --- |
| Highest price on a technician's first jobs | **5000**, but only after running `037_first_job_labour.sql` (below). It is the limit on his **work**; parts with a receipt are not counted (A104). Until it is set, nobody on first jobs can make an offer. |
| Metres between the homes of customers whose jobs count for one technician | 500 |
| Pass mark for a quiz | 80 |
| Days before a failed quiz may be taken again | 3 |
| Clean jobs in a trade before a checked risky job | 5 |
| Days, at least, that clean record must cover | 30 |
| Days with no guarantee claim found against him | 60 |
| Days after a checked job that did not pass before another | 30 |
| What Pechkas pays a checker | 1000 |
| Time a checker has to say yes | 60 |
| Days a checker answers for the man he passed | 30 |
| Clean jobs that keep a technician approved before the rules approved | 3 |
| Clean risky jobs that keep his risky work open | 10 |
| Days after the identity service goes live before staff-seen identity stops counting | 30 |

**Where technicians pay (D15):**

1. Open a bank account used **only for Pechkas**, and ask the bank to give
   it a **Raast ID** (usually your mobile number).
2. **Admin → Money → Where technicians pay**: type exactly what technicians
   should see, for example *"Bank transfer or Raast: 0300 1234567 · Account
   name: Muhammad Zohaib · Bank: …"*. **Save**. Every technician sees it, word
   for word, on **My account → Pay Pechkas**, and can copy it with a long
   press.
3. When the business is registered (D2), open an account in Pechkas' name
   and change only this box.

## Automatic updates

From the edition-8 build on, the app updates itself. Most changes arrive
over the internet; only a change to the app's built-in parts (a new phone
permission or library) needs a new build, and Claude will say so.

### Set it up (once)

1. Make the edition-8 **preview** build as usual and install it. Builds made
   before it cannot update themselves.
2. **expo.dev/accounts/fixmindss-team/projects/pechkas-app/github** (the
   project's GitHub page on expo.dev): check it is
   connected to `zaibprops-code/pechkas-app-bidding`, and that the
   **Base directory** box says `apps/mobile`. **Building from GitHub does
   not fill this box**: the build form has its own. While it was empty
   (until 3 December 2026) Expo found no update files and sent nothing:
   **Workflows** showed no runs, and **Run workflow** said "No workflow
   files found". Done on 3 December 2026.
3. That is all. Every change Claude pushes now goes to your **test phone**
   by itself: **expo.dev → Pechkas App → Workflows** shows a run called
   **Update the test phone** for each one.

### Getting a change on your test phone

1. Open Pechkas and wait about ten seconds: it downloads the change quietly.
2. Close the app completely (swipe it away) and open it again. The new
   version is on screen.
   **Since 5 December 2026 the app also does step 2 by itself** (once that
   change is on your phone): when the download finishes just after you
   opened the app, or when you come back to the app after a minute or more
   away, it starts again on the new version. Only on a screen with nothing
   half done (home, the welcome screen, "How will you use Pechkas?", My
   jobs, Settings, the technician's first screen), never in the middle of a
   form, the camera, a chat or a job. If a fault you reported is still
   there, do steps 1 and 2 once by hand and try again before anything else.
3. To check: **☰ → Settings**, at the foot, **This copy of the app** says
   **Update of** a date and time, and `preview`.
4. If it still says **Update: none yet, running as built**, look at
   **expo.dev → Pechkas App → Workflows**: there should be a run called
   **Update the test phone** for the change, with a green tick. No run at
   all means Expo was not started (check step 2 of "Set it up"); to send
   the newest code by hand, **Run workflow** → `main` → **Load** →
   **Update the test phone** → **Confirm**. Never choose **Update store
   users** there unless you mean to send it to the store.

### "Waiting for a database update"

If a change needs a database step you have not run yet, the app shows
**Waiting for a database update** instead of breaking. Run the new file(s)
in **Supabase → SQL Editor** as Claude's message says. The app notices
within half a minute and opens by itself.

### Sending a change to store users

Nothing reaches people with the Play Store app until you say so.

1. **First** run every new database file in Supabase. Store customers
   should never see the waiting screen.
2. Tell Claude: **"send it to the store users"**. Claude changes
   `apps/mobile/release.json`, and **Workflows** shows a run called
   **Update store users**.
3. Store phones get it the next time the app is opened, and show it the
   time after.

### Undo an update

If an update makes something worse:

1. Go to **expo.dev/accounts/fixmindss-team/projects/pechkas-app/updates**
   (expo.dev → Pechkas App → **Updates**).
2. Open **production** for store users (or **preview** for your test
   phone). The updates are listed newest first, each with its date and
   message.
3. Find the last one that worked, open it and choose **Republish**. Phones
   go back to it the next time the app is opened.
4. If you cannot find the button, tell Claude **"undo the last store
   update"**: Claude puts the code back as it was and sends that as a new
   update, which does the same job.

If a new update crashes before its first screen appears, the phone goes
back to the version it had by itself.

## Try the app on your phone

1. Go to **expo.dev** → team **fixmindss-team** → project **Pechkas App**
   (slug `pechkas-app`) → **Builds** → **Build from GitHub**.
2. Fill it in exactly like this:

   | Field | Set it to |
   | --- | --- |
   | Base directory | `apps/mobile` |
   | Platform | Android |
   | Git ref | `main` |
   | EAS Build profile | `preview` |
   | Environment | Preview |
   | EAS Submit | off |

3. Press **Confirm**. A build takes roughly 10–20 minutes. You will see it on
   the Builds page.
4. When it says **Finished**, open that build **on your Android phone** and
   tap **Install** (or scan its QR code with the phone's camera).
5. Android may say it is from an unknown source. Allow it for this one app:
   it is yours, signed with your own key.

`preview` makes an APK for testing. `production` is only for the Play Store,
in phase 6.

If a build fails, copy the red error lines from the build's page and send
them to Claude.

---

## Trying phase 2

1. **Supabase → SQL Editor:** run `003_posting_a_job.sql`. It
   should say **Success**. Check **Storage** in the left menu: there is now a
   bucket called **job-media**, marked private.
2. **Expo:** start a new **preview** build from GitHub (same settings as
   always) and install it. The app now asks for the **microphone**, **camera**
   and **location** the first time each is used — allow them.
3. **On the phone:** sign in, tap **AC** on the home screen, choose a job,
   record a short voice note, add a photo, fill in F-11, a street and house,
   choose **Tomorrow · Morning**, and press **Post job**.
4. **My jobs** should show it under **Happening now** as **Finding a technician**.
5. **Admin panel → Jobs:** it is there with the customer's number, the
   address, a Google Maps link if they added their location, the voice note to
   play and the photo to open.
6. Cancel it from the phone and check it moves to **Cancelled** in the panel.
7. Try something wrong on purpose: G-7 is not offered (Pechkas is not there
   yet), and an offer below PKR1,000 cannot be made.

---

## Trying phase 3

You need **two phones** (or one phone and a friend's): one is the customer,
one is an approved technician. Each needs its own test number in Supabase
(**Authentication → Phone → Test phone numbers**, see step C above).

1. **Supabase → SQL Editor:** run `004_bidding.sql`. It should say
   **Success**.
2. **Expo:** start a new **preview** build from GitHub (same settings as
   always) and install it on **both** phones.
3. **The technician phone:** sign in with a number you have **approved** in
   the admin panel. His application must include **AC** and **F-11** (or
   use the trade and sector he did choose in steps 4 and 5). You land on the
   technician's work screen. Tap **Offline** — it turns yellow and says **Online**.
4. **The customer phone:** sign in with the other number, tap **AC**, choose
   **Gas top-up**, sector **F-11**, any street and house, **As soon as
   possible**, and press **Post job**.
5. **The technician phone:** within 15 seconds the job appears, showing the
   sector and the customer's first name but **no address**. Press **+** twice
   to ask PKR200 more, choose **30 min**, and send it.
6. **The customer phone:** within 10 seconds **My jobs** says **1 offer to
   choose from** with a yellow **Choose a technician**. Tap it: the offer has
   "His price" under it. Press **Choose …** and then **Yes**.
7. **The technician phone:** the job moves to **My jobs** with the full address, the customer's number, **Call customer** and **Open the map**.
8. **The customer phone:** shows the technician's name, **Call**, and **Send
   his name to family on WhatsApp**.
9. **Admin panel → Jobs → Technician chosen:** the job is there with both
   numbers. Try **Cancel this job** with a reason: the job leaves the
   technician's phone and the customer's shows it cancelled, with your reason.
10. Post one more job and switch the technician **Offline**: after 15 minutes
    with no offer it shows under **Needs you** in the admin panel, where you
    can choose a technician and press **Place it by hand**.

Try something wrong on purpose: an offer more than double the customer's
price is refused, and a technician who is not approved never sees a job.

---

## Setting up notifications (once)

Android notifications go through Google's **Firebase**. It is free. You make
one Firebase project and give Expo two files from it. **Neither file ever
goes into a chat or onto GitHub** — only into Expo, as below.

### A. Make the Firebase project

1. Go to **console.firebase.google.com** and sign in with the Google account
   you want to own it.
2. **Create a project** (it may say **Get started with a Firebase
   project**). Name: `Pechkas`. When it asks about **Google Analytics**,
   turn it **off**. Press **Create project**, then **Continue**.
3. On the project's front page press the **Android** icon (or **Add app** →
   **Android**).
4. **Android package name:** `net.pechkas.app` — exactly that. App
   nickname: `Pechkas`. Leave **SHA-1** empty. Press **Register app**.
5. Press **Download google-services.json** and keep the file. Then press
   **Next**, **Next**, **Continue to console** — Expo does the rest of those
   steps for you.

### B. Give Expo the `google-services.json` file

1. **expo.dev** → **Pechkas App** → **Environment variables** → **Add
   variable** (or **Create**).
2. **Name:** `GOOGLE_SERVICES_JSON` — exactly that.
3. **Type:** **File**, and choose the `google-services.json` you downloaded.
4. **Environments:** tick **Preview** and **Production**.
5. **Visibility:** **Secret**. Save.

### C. Give Expo Firebase's sending key

This one **is** a secret: it lets whoever has it send notifications as you.

1. Firebase console → the **gear** next to **Project Overview** → **Project
   settings** → the **Service accounts** tab.
2. Press **Generate new private key** → **Generate key**. A `.json` file
   downloads.
3. **expo.dev** → **Pechkas App** → **Credentials** → **Android** →
   `net.pechkas.app`.
4. Find **FCM V1 service account key** (under **Service credentials**) →
   **Add a service account key** → upload that `.json` file → **Save**.
5. Keep the file in your private storage with the keystore backup, or delete
   it — Expo has it now, and you can always generate another.

While you are in **Project settings**, open the **Cloud Messaging** tab: it
should say **Firebase Cloud Messaging API (V1)** is **Enabled**. If it says
disabled, press the three dots beside it and enable it.

### D. Run the database changes

**Supabase → SQL Editor:** run `005_notifications.sql`, then
`006_who_else_hears.sql`. Each should say **Success**. If one
instead says something about an **extension** — **pg_net** for the first,
**pg_cron** for the second: Supabase → **Database** → **Extensions** →
search that name → switch it on → then run the file again.

`pg_cron` is the database's clock: once a minute it looks for jobs that have
waited 15 minutes with no offer. You can see it under **Integrations →
Cron** (or **Database → Cron Jobs**) as `pechkas-needs-you`.

### F. Alerts for you

1. In Supabase → **Authentication** → **Phone** → test numbers, make sure
   your own mobile number is there (step C of phase 1).
2. On your phone, sign in to the Pechkas app with that number → menu (☰) →
   **Settings** → tap **Notifications** → **Allow**.
3. **Admin panel → Jobs:** at the top, **Alerts on your phone** → type the
   same number → **Send alerts here**. It should say **One phone will hear
   it**. If it says no phone has allowed notifications, step 2 is not done
   yet.

### E. Build and install

Start a new **preview** build from GitHub (same settings as always) and
install it on both phones. The build must be **after** step B, or it will
not know about Firebase.

---

## Trying phase 3b

Two phones again: one customer, one approved technician.

1. **Technician phone:** open the app and tap **Offline** to go **Online**.
   Android asks to allow notifications — **Allow**.
2. **Customer phone:** post a job in his trade and sector. On **My jobs** a
   green card says **Know when offers arrive** — press **Turn on
   notifications** → **Allow**.
3. **Lock the technician's phone.** On the customer phone, post a second
   job. Within a few seconds the technician's phone should buzz: **New job: AC · F-11** (or the trade and sector you used). Tap it: the app
   opens on his work screen, with the job on it.
4. **Lock the customer's phone.** On the technician phone, send an offer.
   The customer's phone buzzes: **New offer on PK-…**. Tap it.
5. Choose the technician. His phone buzzes: **You have been chosen**.
6. Cancel the job from the customer phone. His phone buzzes: **Job cancelled … Please do not travel**.
7. **Two technicians:** if you have a third phone, let both technicians
   offer, choose one, and check the other's phone says **Another technician was chosen**.
8. **Your alert:** post a job and let nobody offer. About 15 minutes later
   your phone says **No offers yet on PK-…**, once.
9. **Admin panel → Jobs → Open → Place it by hand:** a technician who has
   not allowed notifications says **no notifications, ring him** beside his
   name.

**If nothing arrives:**
- Supabase → **Table Editor** → `push_log` shows every notification the
  database tried to send, newest last. `phones` = 0 means that person's
  phone never said yes, or the build was made before step B. The `problem`
  column says why.
- If `push_log` looks fine, Supabase → **SQL Editor** → run
  `select status_code, content from net._http_response order by created desc limit 5;`
  — that is Expo's answer. **InvalidCredentials** means step C is missing.
  Copy those words to Claude — never the key itself.

---

## Trying phase 4

**Supabase → SQL Editor:** run `007_doing_the_job.sql`. It should
say **Success**. Then start a new **preview** build and install it on both
phones. Use one customer phone and one approved technician phone.

1. **Customer:** post a job. **Technician:** go Online and press **Accept**.
   **Customer:** choose him.
2. **Technician:** **My jobs** shows the job with a yellow **I am on my way** button. Tap it. The customer's phone buzzes "… is on his way" and
   her job (tap it on **My jobs**) shows a big **start code**.
3. **Technician:** tap **I have arrived**. Her phone buzzes "… has arrived".
4. **Technician:** type a **wrong** code, take a photo with **+**, press
   **Start the job**. It says the code is wrong and how many tries are
   left. Now type the right code from her screen and press it again.
5. **Technician:** **Request a new price** → type a higher price, a reason
   and take a photo → **Send to the customer**. Her phone buzzes. On her
   screen: the new price, the reason and the photo, with **Approve PKR…**
   and **Decline**. Press **Approve**.
6. **Both:** press **Message** and send each other a line.
7. **Technician:** take an **after** photo and press **Mark job as done**. Her
   screen says **Done. Pay … in cash**, with the before and after photos.
   His shows it under **Last 24 hours** with what to collect — and the
   address is gone from his phone.
8. **Customer:** **Something is wrong** → write a line → **Send to
   Pechkas**. Your phone is told.
9. **Admin panel → Jobs → Needs you:** the job is there with **Problem
   reported**. Press **History, chat and photos**: every step, who did it
   and when, the photos and the chat.
10. **Try the other ending:** do it again, but at step 5 press **Decline**.
    The job stops, his phone says to collect only the visit fee, PKR300.
11. **Try the lock:** on another job, type a wrong code five times. Your
    phone is told; in the admin panel press **Unlock the start code**.

---

## Trying phase 5

**Supabase → SQL Editor:** run `008_money_and_trust.sql`. It should
say **Success**. Then a new **preview** build on both phones.

1. **Admin panel → Money → Where technicians pay:** type your JazzCash (or
   bank) details as technicians should see them, and **Save**.
2. Run a job as in phase 4 up to **Start the job**.
3. **Customer:** press **Emergency**. Your phone buzzes **EMERGENCY on
   PK-…** at once. The screen shows the four numbers. Press **Pressed by
   mistake** — your phone is told that too.
4. **Technician:** take the after photo, type **1500** in **Spent on parts**, photograph a receipt, and see the fee change to 10% of the
   rest. Press **Mark job as done**.
5. **Customer:** the card says what was parts and what was his work, with
   the receipt photo. Give him stars and a line.
6. **Technician:** under **Last 24 hours**, rate the customer. Then tap
   **You owe Pechkas** at the top: **My account** shows what he owes,
   the month, and — now both have rated — her stars and words.
7. **Admin → Problems:** the emergency is there, with both numbers and the
   address. Write what you did and **Close it**.
8. **Admin → Money:** **Record a payment** for him — amount, **JazzCash**,
   a transaction ID — and save. His phone says **Payment received: …**.
   **Account, line by line** shows the fee and the payment. Try **Undo** on
   the payment with a reason: it is struck through, not deleted, and he owes
   it again.
9. **The credit limit:** jobs worth about PKR31,000 of labour take a
   technician past PKR3,000. His phone says so, his work screen turns red,
   and **Accept** is refused until you record a payment.
10. **Guarantee:** a day after a job is done, the customer's card shows
    **It has failed again**. A claim lands in Problems.

---

## Trying phase 7

**Supabase → SQL Editor:** run `009_after_launch.sql`. It should
say **Success**. Then a new **preview** build on both phones, and the admin
panel redeploys by itself on Vercel.

1. Finish a job between your customer phone and your technician phone, as
   in phase 5. Make sure the technician is **Online**.
2. **Customer → My jobs:** tap the finished job under **Earlier**. It has
   **Ask Bilal again** (his name). Tap it. The post screen says **Asking Bilal first**. Fill it in
   and **Post job**. The green box says it was sent to him first.
3. **Technician:** his phone buzzes **A customer has asked for you again**.
   The job is at the top with a yellow edge, and under the price it says
   the Pechkas fee is **only 7%** — **You keep** is 93% of the price.
4. **A second technician phone, if you have one:** the job is **not** there.
5. **Technician:** tap **I am unavailable this time**. The customer's phone
   buzzes **Bilal cannot take PK-…**, and the second technician now sees the
   job, at 10%.
6. Post another, ask for him again, and this time **wait 10 minutes**: it
   opens to everyone by itself. Or tap **Ask everyone now** on her card.
7. **Customer → Post another job:** choose a trade, then under **Where**
   tap **My sector is not listed** and choose, say, **G-9**. It thanks her
   and posts nothing.
8. **Admin → Demand:** G-9 is under **Asked for, not served yet**. Any job
   that waited with no offer shows in **No offer**. **Nobody to send** lists
   the trades in F-11, E-11 and G-13 with no approved technician.
9. **Admin → Flags:** probably empty, which is right. Cancel three jobs
   after choosing the same technician and he appears, with the reason in
   plain words. Write a line and press **Checked — it is fine**: he moves
   to the bottom, and nothing else about him changes.

---

## Something is missing on my phone?

Open the menu (☰) → **Settings** and scroll to **This copy of the app**. It says two things:

1. **Version 1.0.0 · code b305ba8 · built 16 Oct 2026** — the code inside
   the app on your phone. Compare the code with the newest commit on GitHub
   (**zaibprops-code/pechkas-app-bidding → Commits**, the first line). If it
   is older, build again from `main` and install the new APK over the old
   one. On the Expo build page, the **Commit** line shows which code it
   built.
2. **Database: up to date**, or a red box saying the database is missing
   changes and which file to run from. Run those files in **Supabase → SQL
   Editor**, oldest first (the table under **"Run a database change"**).

**Two checks you can paste into Supabase → SQL Editor** (both only read,
nothing changes):

- `supabase/checks/1_which_migrations_ran.sql` — every database change, with
  **ran on …** or **NOT RUN — run this file**.
- `supabase/checks/2_is_everything_set_up.sql` — your owner login, the photo
  store, notifications, the timed jobs, open sectors, technicians and alert
  numbers. Each line says **OK** or what is missing and where to fix it.

Two more things that look like "missing" but are not:

- **Demand, Flags, Settings, Money, Problems** are in the **admin panel**
  (your Vercel address, in a browser), not in the phone app.
- Some buttons appear only at the right moment: **Ask … again** and
  **Never send me … again** only on a finished job; **Report a problem**
  and **Emergency** only while a job is on; the technician screens only
  for an approved technician who is **Online**.

---

## Continue with Google (once)

Do it in this order; the Supabase page gives you an address the Google page
needs. Nothing here is ever pasted into a chat.

### A. Supabase: open the Google switch

1. **Supabase → Authentication → Sign In / Providers → Google.**
2. Find **Callback URL (for OAuth)** — it looks like
   `https://abcd.supabase.co/auth/v1/callback`. Copy it. Leave this page open.

### B. Google Cloud: make the sign-in key

1. Go to **console.cloud.google.com** and sign in with the Pechkas Google
   account (the store email). At the top, open the project list →
   **New project** → name it `Pechkas` → **Create**, and make sure it is
   selected.
2. **☰ → APIs & Services → OAuth consent screen** (Google may call it
   **Google Auth Platform**) → **Get started**. App name `Pechkas`; support
   email: the store email; audience **External**; contact email: the store
   email. Agree and **Create**.
3. **Branding**: home page `https://pechkas.net`, privacy policy
   `https://pechkas.net/app/privacy`, terms `https://pechkas.net/app/terms`.
   Under **Authorized domains** add `pechkas.net` and `supabase.co`.
   **Leave the logo empty** — adding one sends the app to Google for a
   review that takes weeks. **Save**.
4. **Audience → Publish app → Confirm.** Without this, only "test users"
   can sign in. The app asks only for name and email, which Google does not
   review.
5. **Clients → Create client** → type **Web application**, name
   `Pechkas via Supabase`. Under **Authorized redirect URIs → Add URI**,
   paste the address from A2. **Create**.
6. A box shows a **Client ID** and a **Client secret**. Keep it open.

### C. Supabase: switch it on

1. Back on the Supabase Google page from A: turn on **Enable Sign in with
   Google**. Paste the **Client ID** (into **Client IDs**) and the **Client
   secret** — there, never in a chat. **Save**.
2. **Authentication → URL Configuration → Redirect URLs** must still list
   `pechkas://auth-callback` (it does, from the email set-up).

### D. Try it

1. Install a **preview** build from `main` made after this change.
2. Sign out (**☰ → Settings → Sign out**). The welcome screen now shows
   **Continue with Google** at the top. Tap it, choose an account, and you
   come back to *How will you use Pechkas?* with your first name filled in.
3. If the button is not there: Google is not switched on in C1, or the
   phone had no signal when the screen opened — close the app and open it.
4. If Google says **Error 400: redirect_uri_mismatch**: the address in B5 is
   not exactly the one from A2. If it says **Access blocked** or mentions
   test users: do B4.

Good to know: somebody who joined with their **mobile number** and later
taps Continue with Google gets a **new, separate** account — the two have
nothing in common for Supabase to match. Tell people to keep using the way
they joined.

## Setting up email sign-in (once)

1. **Supabase → SQL Editor:** run `011_email_sign_in.sql`. It
   should say **Success**.
2. **Authentication → Sign In / Providers → Email:** make sure it is **on**.
   Set **Email OTP Length** to **6** and **Save** — the app shows exactly
   six boxes, so a longer code cannot be typed in.
3. **Authentication → Emails → Templates** (or **Email Templates**).
   **Supabase only lets you change a template once your own email sender is
   connected** — it says "Set up custom SMTP to edit templates". So do
   **"Sending email codes through Resend (once)"** below first, then come
   back here. This is the step that makes the email show a **code**:
   Supabase's own message holds only a link.
   - Open `supabase/email/sign-in-code.html` in this repository on
     GitHub, press **Raw**, select everything and copy it.
   - Open **Magic Link**, set the **Subject** to `Your Pechkas code`,
     delete everything in the message box, paste, and **Save**.
   - Open **Confirm signup** (a brand-new email address gets that one
     instead) and do exactly the same.
   `{{ .Token }}` is where Supabase puts the code, `{{ .ConfirmationURL }}`
   the link: they are already in the file, so paste it whole.
4. **Authentication → URL Configuration.** This is what makes the link
   open the app:
   - **Site URL:** `https://pechkas.net` — **Save**. (It was
     `http://localhost:3000`, a page on a programmer's own computer: that is
     the page that "did not work".)
   - **Redirect URLs → Add URL:** `pechkas://auth-callback` — **Save**.
5. **Expo:** a new **preview** build from `main`. The code in step 3 works
   with the app you already have; the link needs this new build.
6. On your phone: sign out (**Me → Sign out**), then **Continue with email**, type **your own
   email address** (until Resend is connected, Supabase's test sender only delivers to it), and
   **Send me a code**. Type the code from the email, then your first name,
   **I need something fixed**, and your mobile number.
7. Sign out and try the link instead: ask for a new code, open the email
   **on the same phone**, and tap **Sign in to Pechkas**. Android may ask
   which app to open it with — choose **Pechkas**. The app opens and signs
   you in. Only the **newest** email's link works, and only on the phone
   that asked for it; anywhere else it says so, and the code still works.
8. **Settings** (menu ☰) shows your number with **(not checked)** and your email. In the
   admin panel, your number shows **(not checked)** on anything you post.

If it fails, the red box says why and gives Supabase's own words: send a
screenshot to Claude.

---

## Sending email codes through Resend (once)

The app does not change for this: it asks Supabase for a code, and Supabase
hands the email to Resend instead of its own test sender. No new build, no
migration. Do it in this order — Resend will not send from pechkas.net until
it has seen the DNS records.

### A. Resend: prove pechkas.net is yours

1. **resend.com → Domains → Add Domain.** Type `pechkas.net`. Region: leave
   the one it offers. **Add**.
2. Resend shows the **DNS records** for pechkas.net on the domain's
   **Records** tab. Usually: a `TXT` on `resend._domainkey` (the
   signature), and an `MX` and a `TXT` on `send` (bounces and SPF). Newer
   accounts may show `CNAME` records instead. **Copy whatever Resend shows
   for your domain, exactly**: the values are made for pechkas.net and
   nobody can tell you them in advance. Keep that page open.
3. Add each one where you added the Google Search Console record — the
   website's README, section 21 (**Vercel → your website project →
   Settings → Domains → pechkas.net → DNS records**, or wherever you bought
   the domain if its DNS is there). Copy **Name**, **Type**, **Value** and,
   for the MX, **Priority** exactly as Resend shows them. They sit on
   `send.` and `resend._domainkey.`, so they do not touch the website, the
   `www` record or the Search Console record.
4. Back in Resend, **Verify DNS Records**. It is often done in 15
   minutes, but can take up to 72 hours; press **Restart verification**
   until all of them say **Verified**.
5. Once verified, Resend suggests a `TXT` record on `_dmarc`. Add it too,
   exactly as shown: it makes the codes less likely to land in spam.

### B. Resend: a key for Supabase

1. **Resend → API Keys → Create API Key.** Name `Supabase sign-in codes`,
   permission **Sending access**, domain **pechkas.net**. **Add**.
2. Resend shows the key **once**. Do not close the page and do not paste it
   anywhere except step C4.

### C. Supabase: send through Resend

1. **Supabase → Authentication → Emails → SMTP Settings** (on some screens:
   **Project Settings → Authentication → SMTP Settings**). Switch on
   **Enable Custom SMTP**.
2. **Sender email:** `no-reply@pechkas.net`. **Sender name:** `Pechkas`.
   (This is only a sender — there is no inbox behind it, which is why the
   email says to use WhatsApp. The website still shows no email address.)
3. **Host:** `smtp.resend.com`. **Port:** `465`.
4. **Username:** `resend`. **Password:** the key from B2. **Save**.
5. **Authentication → Rate Limits → Rate limit for sending emails**:
   Supabase sets this low once your own sender is connected. Set it to
   **60** an hour for now. Resend's free plan sends 100 a day and 3,000 a
   month; if sign-ups ever come near that, it is time for Resend's paid plan.
6. Check the two templates from **"Setting up email sign-in"**, step 3, are
   saved (`supabase/email/sign-in-code.html`).
7. **Authentication → Sign In / Providers → Email**: **Email OTP
   Expiration** should be **3600** (one hour), because the email says the
   code works for one hour. **Email OTP Length** stays **6**.

### D. Try it

1. On your phone: **Me → Sign out**, then **Continue with email**, and
   type an email address that is **not** on your Supabase
   team — a family member's, or a second Gmail. **Send me a code**.
2. The email comes from **Pechkas &lt;no-reply@pechkas.net&gt;** within a
   minute. Check the spam folder the first time; if it is there, mark it
   **Not spam**.
3. **Resend → Emails** lists every email sent, and says **Delivered** or why
   not. If the app shows a red box instead, it gives Supabase's own words:
   send a screenshot to Claude. The usual ones:

   | What you see | What it means | Fix |
   | --- | --- | --- |
   | *"Error sending magic link email"* or *"Error sending confirmation email"* | Supabase could not hand the email to Resend | C3–C4: host, port, username `resend`, and a key that has not been deleted; A4: the domain is **Verified** |
   | *"email rate limit exceeded"* | More emails than C5 allows in an hour | Raise C5 a little |
   | Nothing arrives, Resend says **Delivered** | It is in spam | Mark it **Not spam**; add the `_dmarc` record (A5) |
   | Nothing arrives, Resend shows nothing | Supabase is still using its own test sender | C1: **Enable Custom SMTP** is on and saved |
4. Try a **Gmail** address and an **Outlook/Hotmail** address, on Android.
   When the iPhone version exists, try the link there too. **Do not call
   email sign-in ready until a real code has arrived at an address outside
   your Supabase team.**

---

## Real sign-in codes: SendPK short code (looked at 4 December 2026)

**Not decided and nothing paid yet. Waiting (4 December 2026): you have
no NTN, letterhead or stamp yet, and SendPK's page asks for them, so this
route cannot start until you do.** SendPK is a Pakistani SMS company.
On WhatsApp it told you: sign-in codes go from its shared short number
**8584**, at **PKR4.80 a text**, the smallest pack **PKR10,000 for 2,083
texts** (valid a year). Twilio and Brevo cost about PKR130 a text. The
connector (`sms`) can send through SendPK: **no new build and no database
change.** It has passed its own tests and has **not** been tried with a
real SendPK account.

**Before you pay, read what SendPK's own price page asks for** on this
route (sendpk.com/price.php, "Short Code SMS (OTP)", Requirements for
Activation). Its WhatsApp answer said you can start at once; its page
says the account must be verified first, with:

- your ID card, both sides, and a photo of you holding it. **These go only
  into SendPK's own form. Never send them to Claude or put them in a
  chat.**
- an **NTN**;
- its **legal agreement** printed on your letterhead, signed and stamped;
- its **OTP authorization form** on your letterhead, signed and stamped,
  naming the app, what the codes are for, the website, **the app's Google
  Play or App Store link** and where the codes are made (Supabase).

SendPK says verification takes up to three business days, and that this
route is for Pakistani companies only. **Ask SendPK in writing, before
paying, whether it accepts an app that is not in the store yet** (a
closed-test link), and whether the PKR10,000 is refunded if verification
fails. Claude can write the words for the two forms when you ask.

### A. SendPK

1. Make the account (on your phone: the site does not open on your
   laptop) and finish **Verify Your Account**.
2. Buy the Short Code pack.
3. In the dashboard: **SMS Templates → Fixed-SMS-Templates**, and submit
   this template, exactly:
   `Your Pechkas code is #otp#. Do not share it with anyone, including Pechkas.`
   `#otp#` must be written just so: it is where the code goes.
4. When it is approved, note its **template ID** (a number).
5. **Profile → API Key**: leave it on the screen for step C.

### B. Supabase: the function and the hook

Exactly steps **B and C** of the Brevo section below (the function `sms`
pasted from GitHub with Verify JWT off, then the Send SMS hook). If the
function is already there from Brevo, paste the newest copy of the file
over it and press **Deploy**, because the older copy does not know SendPK.

### C. Supabase: four secrets (Edge Functions → Secrets)

| Name | Value |
| --- | --- |
| `SEND_SMS_HOOK_SECRET` | the secret shown on the hook (`v1,whsec_…`) |
| `SMS_PROVIDER` | `sendpk` |
| `SMS_API_KEY` | SendPK's API key (A5) |
| `SMS_TEMPLATE_ID` | the template ID (A4) |

Leave `SMS_SENDER` out: the text then comes from 8584. Set it only if
SendPK gives you another short code or an approved name.

### D. Supabase: phone sign-in on, and try it

Steps **E and F** of the Brevo section below. Try one number on each of
Jazz, Zong, Telenor and Ufone, and one number that has moved from one
network to another.

### E. When a code does not arrive

**Supabase → Edge Functions → sms → Logs**, the line that starts `sms:`.

| The line says | Fix |
| --- | --- |
| *SMS_TEMPLATE_ID is not set* / *SMS_API_KEY is not set* | Step C |
| *the key is wrong or expired, or the account is disabled (SendPK code 1)* | Copy the key again (A5); ask SendPK whether the account is active |
| *not enough credit (SendPK code 8)* | Buy a pack |
| *SendPK does not accept the number (SendPK code 7)* | The number is wrong, or SendPK cannot reach it |
| *the text was rejected (SendPK code 9)* or *the request was rejected (SendPK code 12)* | Usually the template: not approved yet, the wrong ID, or its words differ from A3. Any plain words SendPK adds follow on the same line |
| *a request without Supabase's signature was turned away* | `SEND_SMS_HOOK_SECRET` is not the secret shown on the hook |

**Before the public:** the privacy page must name SendPK as the company
that sends the codes, and say it is told the number and the code.

---

## Real sign-in codes: Brevo SMS (A172, 4 December 2026)

You chose to try **Brevo** for the SMS codes, because Twilio costs about
PKR130 a code and its sign-up would not go through. Supabase has no switch
for Brevo, so it uses its **Send SMS Hook**: Supabase still makes and checks
every code, and a small server function in your Supabase (`sms`) hands the
text to Brevo. **The app does not change: no new build, no database
change.** Never paste a Brevo or Supabase value into a chat: each one goes
only into the box named below.

**The price (seen on Brevo's own page, 4 December 2026): about $0.47 for
one code to Pakistan** (43.2 credits a text, $4.71 for ten), the same as
Twilio. You called it very expensive and bought nothing, so the steps
below are only for the day you decide to use Brevo anyway. Whether its
texts reach Pakistani phones was never tried (step F shows it). A cheaper
way is a Pakistani SMS company through the same function: tell Claude
which one, and it is added.

### A. Brevo: ready to send

1. In Brevo, press **Verify now** in the bar at the top and finish it.
   Brevo sends nothing until your phone is verified.
2. Press **Usage and plan** (top right). On the **My plan** page, scroll
   down to the card **SMS: Prepaid credits** ("Starting from 100
   credits") and press **Buy credits**. If the next page asks for a
   country, choose **Pakistan**. Before paying, note how many credits one
   SMS to Pakistan costs and what the smallest pack costs. Buy the
   smallest pack. **Tell Claude the price of one code**, so it is written
   down.
3. Click your account name → **SMTP & API** → **API Keys** → **Generate a
   new API key**. Name it `Pechkas codes`. Brevo shows the key **once**:
   leave it on screen for step D.

### B. Supabase: the server function

1. Open
   `github.com/zaibprops-code/pechkas-app-bidding/blob/main/supabase/functions/sms/index.ts`
   and press the **Copy raw file** button (two squares, top right of the
   file).
2. Supabase → your project → **Edge Functions** → **Deploy a new function**
   → **Via Editor**.
3. Name it exactly `sms`. Delete the example code, paste, and press
   **Deploy**.
4. Open the function's **Details** (or Settings) and switch **Verify JWT**
   (sometimes "Enforce JWT verification") **off**. Supabase's own request
   carries a signature, which the function checks, and no sign-in.
5. On the same page, copy the function's address. It looks like
   `https://[your project].supabase.co/functions/v1/sms`.

### C. Supabase: the hook

1. Supabase → **Authentication** → **Hooks** (it may say **Auth Hooks**) →
   **Add hook** → **Send SMS hook**.
2. Hook type: **HTTPS**. In the address box, paste the function's address
   from B5.
3. Press **Generate secret**. Copy the secret (it starts `v1,whsec_`) for
   step D.
4. Make sure the hook is switched **on**, and press **Create hook** (or
   **Save**).

### D. The keys (never in this chat)

Supabase → **Edge Functions** → **Secrets** → add three:
- `SEND_SMS_HOOK_SECRET` — the whole secret from C3, with `v1,whsec_` in
  front
- `SMS_PROVIDER` — type exactly `brevo`
- `SMS_API_KEY` — the Brevo key from A3

The texts come from the name **Pechkas**. To use another name (letters and
digits only, 11 at most), add a fourth secret, `SMS_SENDER`.

### E. Supabase: phone sign-in on

1. **Authentication → Sign In / Providers → Phone.**
2. **SMS provider:** leave it on **Twilio**. If Supabase will not save with
   the three Twilio boxes empty, type `unused` in each: while the hook is
   on, Supabase never uses them.
3. **SMS OTP Length:** **6**. **SMS OTP Expiry:** **300**.
4. **Test phone numbers and OTPs:** leave any test numbers as they are.
   They keep their fixed code, and no text is sent or paid for.
5. Switch **Enable Phone provider** on. **Save.**
6. **Authentication → Rate Limits → Rate limit for sending SMS messages**:
   **60** an hour for now. Together with the credits you bought, this is
   the most a fault could ever cost.

### F. Try it

1. On your phone, open the technician form (or sign out and press
   **Continue with phone**) and type a number that is **not** a test
   number.
2. The text says "Your Pechkas code is …". Type the code.
3. Try one number on each network: **Jazz, Zong, Telenor and Ufone**.
4. **Do not call phone sign-in ready until a real code has arrived on all
   four networks.**

The function sends to **Pakistani mobile numbers only**; any other number
is refused before Brevo is asked, so a text abroad is never paid for.

### G. When a code does not arrive

The app only says "A code could not be sent to this number right now."
The reason is in **Supabase → Edge Functions → sms → Logs**: a line that
starts `sms:`. It never holds the code or the number. Send Claude a
screenshot of that line, or look it up here:

| The line says | What it means | Fix |
| --- | --- | --- |
| *not_enough_credits* | The Brevo credits are used up | Buy credits (A2) |
| *unauthorized* or *api-key not found* (answer 401) | The key is wrong, or Brevo blocks requests from computers it does not know | Check `SMS_API_KEY` (D). Then Brevo → account name → **Security** → **Authorised IPs** → switch the blocking off |
| *account_under_validation* | Brevo is still checking your account | Finish **Verify now** (A1), or wait for Brevo |
| *permission_denied* | Brevo has not allowed SMS on the account | Write to Brevo's support |
| *a request without Supabase's signature was turned away* | The secret does not match the hook | Copy the hook's secret again into `SEND_SMS_HOOK_SECRET` (C3, D) |
| *no company is connected* | `SMS_PROVIDER` is missing | D |
| *the company did not answer in time* | Brevo was slow | Try again |
| No `sms:` line at all | Supabase could not reach the function | Check the address in the hook (C2) and that **Verify JWT** is off (B4) |
| No refusal, Brevo's own log says sent, and no text comes | A Pakistani network dropped it | Tell Claude: this is the sign to use a Pakistani SMS company |

**To go back to Twilio** (the section below): switch the Send SMS hook
off in **Authentication → Hooks**, and fill the three Twilio boxes with
real values.

**Before the public:** the privacy page on the website names the company
that sends the codes. It says Twilio; it must say Brevo (or whichever
company is in use) before the public signs in.

---

## Real sign-in codes: Twilio SMS (once)

**4 December 2026 (A172): Brevo is being tried first, the section above.
This section is for going back to Twilio.**

The decision (A107): codes go **by SMS through Twilio** now; by WhatsApp
later, once Meta approves Pechkas (see the next section). The app does not
change for this: it asks Supabase for a code, and Supabase hands it to
Twilio. No new build, no migration. **Never paste a Twilio value into a
chat**: each one goes only into the box named below.

### A. Twilio: the account

1. Make an account at **twilio.com**. Twilio starts you on a **trial**,
   which can only text numbers you have verified yourself. To text real
   customers, **Upgrade** (it asks for a card) and add some credit.
2. On the Console's front page, note where it shows **Account SID** and
   **Auth Token** (press **Show**). You copy them in C, not now.
3. **Account → Billing → Usage triggers** (or **Alerts**): add one that
   emails you when SMS spending passes an amount you choose, for example
   $20 a day. If something ever sends codes nonstop, you hear at once.

### B. Twilio: only Pakistan, and fraud protection

1. **Messaging → Settings → Geo permissions**: switch **off** every
   country except **Pakistan**. Pechkas only signs in Pakistani numbers,
   so nobody can make Pechkas pay for texts to expensive foreign numbers.
2. **Messaging → Settings → General → SMS Pumping Protection**: switch it
   **on**. Twilio then blocks codes that look like fraud.
3. **Messaging → Services → Create Messaging Service**, name it
   `Pechkas sign-in`, use case **Verify users**. Add a sender when it asks.
   **If Twilio says Pakistan needs a registered sender name, a special
   number, or documents, stop and tell Claude exactly what the screen
   says**: Pakistan's rules on who may send texts change, and they decide
   what comes next.
4. Note the service's **Messaging Service SID** (it starts with `MG`).

### C. Supabase: send through Twilio

1. **Supabase → Authentication → Sign In / Providers → Phone.** It is on
   already (your test numbers use it).
2. **SMS provider:** **Twilio** (not "Twilio Verify").
3. Paste **Twilio Account SID**, **Twilio Auth Token** and **Twilio
   Message Service SID** from A2 and B4, **here only**.
4. **SMS OTP Length:** **6**. **SMS OTP Expiry:** **300** (five minutes:
   enough for a slow text, short enough to be safe).
5. **SMS Message:** `Your Pechkas code is {{ .Code }}. Do not share it with anyone, including Pechkas.`
   Type `{{ .Code }}` exactly: that is where Supabase puts the code.
6. **Test phone numbers and OTPs:** leave your test numbers as they are.
   They keep signing in with their fixed code, and no text is sent or paid
   for.
7. **Save.**
8. **Authentication → Rate Limits → Rate limit for sending SMS messages**:
   **60** an hour for now. The app also waits a minute between codes for
   one number, and says how many seconds are left.

### D. Try it

1. On your phone: **☰ → Settings → Sign out**, then **Continue with
   phone**, and type a number that is **not** a test number.
2. The code arrives by SMS. Type it: you are in.
3. Try one number on each network: **Jazz, Zong, Telenor and Ufone**. A
   text can reach one network and not another.
4. **Twilio → Monitor → Logs → Messaging** lists every text and says
   **Delivered** or why not.
5. **Do not call phone sign-in ready until a real code has arrived on all
   four networks.**

### E. When a code does not arrive

The app shows a sentence and, under it, Supabase's own words. Send Claude a
screenshot, or look the words up here:

| Supabase or Twilio says | What it means | Fix |
| --- | --- | --- |
| *"Error sending confirmation OTP to provider"* | Twilio refused; its own reason follows | Read the rest of the line, then Twilio's Messaging logs |
| *"Permission to send an SMS has not been enabled for the region"* (Twilio 21408) | Pakistan is switched off in Geo permissions | B1 |
| *"unverified"*, *"Trial accounts cannot send"* (Twilio 21608) | Still a trial account | A1: Upgrade |
| *"is not a valid phone number"* (Twilio 21211) | The number is wrong | The person checks the number |
| Twilio log shows **30450** | SMS Pumping Protection blocked it as fraud | If it was a real person, add their number to Twilio's safe list |
| Twilio log shows **30007** | A network filtered the text | Tell Claude: usually the sender (B3) needs registering for Pakistan |
| Twilio log shows **30003** or **30005** | The phone is off or the number does not exist | Try again later, or another number |
| The app says *"Too many codes asked for"* | The C8 limit was reached | Wait, or raise C8 a little |

## WhatsApp codes (after SMS: A162)

Your decisions of 3 December 2026 (A161, then A162): people sign in with
**Google** (free) and with a phone code sent **by SMS now** (about $0.47,
about PKR130, each) and **by WhatsApp once Meta approves Pechkas** (a few
cents each). Email through Resend comes later. Start this section as soon
as SMS works: every week sooner saves SMS money.

Meta checks the business before it lets anybody send codes on WhatsApp,
and it may ask for the business's registration papers (D2). The steps:

1. In Twilio, **Messaging → Senders → WhatsApp senders → Create new
   sender**, which connects to Meta and checks Pechkas' business. It needs
   a phone number that is **not already on WhatsApp**, so not the office's
   own WhatsApp number. Meta also reviews the display name, **Pechkas**.
2. Twilio then helps you make a **message template** for sign-in codes.
   Meta approves it.
3. Tell Claude **"WhatsApp is approved"**. Claude then:
   - switches the app to WhatsApp first, with **Send by SMS instead**;
   - fills in Supabase's **Twilio Content SID** box with you;
   - updates the privacy page and both stores' answers, because Meta then
     carries the codes.

Numbers already checked by SMS stay checked; nobody signs up again. Until
step 3, nothing in the app asks for WhatsApp.

## Maps: the Google Maps key (once)

Only Android needs this; iPhones use Apple's maps. Without it, Android
builds show a drawn street plan wherever a map belongs, and everything else
works; in **Post a job → Where**, the button says **Use my location**,
because a drawing cannot be moved to pin a house. Once the key is in and
you make a new build, the real map appears in the same places.

There are two keys, and they do two different things:

- **The map key** (this section): the map you can see and move. It goes
  into **Expo** and needs a **new build**.
- **The minutes key** ("Minutes from Google Maps, and seeing him come",
  above): "9 min away" on an offer and his road while he comes. It goes
  into **Supabase** and needs no build.

### A. Make the key in Google Cloud

1. Go to **console.cloud.google.com** and sign in with your Google account.
2. At the top, **Select a project → New project**, name it `Pechkas`,
   **Create**, then make sure `Pechkas` is selected.
3. **Billing** (left menu): link a billing account and card. Google insists
   on one, but maps shown inside a phone app are free; nothing is charged
   for them.
4. **APIs & Services → Library**: search **Maps SDK for Android**, open it,
   press **Enable**.
5. **APIs & Services → Credentials → Create credentials → API key.** Google
   shows the key — keep that page open, and never paste the key into a chat.
6. On the key, press **Edit API key**:
   - **Application restrictions → Android apps → Add an item**:
     package name `net.pechkas.app`, and the **SHA-1** fingerprint from
     **expo.dev → Pechkas App → Settings → Credentials → net.pechkas.app**
     (under **Android upload keystore**, the **SHA-1 fingerprint** column:
     press the small copy button beside it. The direct address is
     expo.dev/accounts/fixmindss-team/projects/pechkas-app/credentials). Add a second item with the same package
     name and the SHA-1 from **Play Console → Test and release → Setup → App
     signing → App signing key certificate**, once the app is on Play.
   - **API restrictions → Restrict key → Maps SDK for Android.**
   - **Save.** The key now works only inside Pechkas.

### B. Give the key to Expo

1. **expo.dev → Pechkas App → Environment variables → Add variable.**
2. Name: `GOOGLE_MAPS_API_KEY`. Value: the key. Visibility: **Sensitive**.
   Environments: tick **preview** and **production**. **Save.**

### C. Try it

1. A new **preview** build from `main`, and install it. (An update is not
   enough: the key is put into the app when it is built.)
2. **As a customer: Post a job → step 2, Where.** A real map fills the
   screen with the pin in the middle. Move the map: the pin lifts, and when
   you stop it reads the street and sector. **Confirm this spot.**
3. **Post the job.** The waiting screen has your real map behind it, with
   the waves from your home.
4. **As a technician with that job**, the map with her pin fills his
   screen; the round **Map** button opens Google Maps with directions.
5. If you have also done the minutes key: his offer says "9 min away · 2.1
   km", and after **On my way** she sees him on her map with the road.

If a screen still shows the drawn streets instead of a real map, the build
was made before the key was added: build again. If the map's box is
**blank and beige with only the Google word in the corner**, the key is in
but Google is refusing it: the SHA-1 or the package name on the key is
wrong (step A6), or **Maps SDK for Android** is not enabled (step A4).

---

## Trying phase 8

**Supabase → SQL Editor:** run `010_settings_and_blocks.sql`. It
should say **Success**. Then a new **preview** build on your phone; the
admin panel and the website update by themselves.

1. **Admin → Settings:** change **An offer stays open for** to **90** and
   press **Save**. It is refused: 5 to 60 minutes. Make it **15** and save.
   It appears under **Recent changes** with your name.
2. Look at **Money and promises**: commission, credit limit and the
   guarantee are there, marked **Locked**.
3. Under **Sectors taking jobs**, open **Open another sector** and tap one
   where nobody works. It is refused, and says why.
4. **Customer phone → My jobs**, tap a finished job, then **Never send me …
   again**, write a reason, and **Yes, block**. The card says he was not
   told. On the technician's phone, post a new job from the customer: it
   does not appear for him. Tap **Undo** and it does.
5. **Sign-in screen** and **Me**: **Terms of use** opens
   pechkas.net/app/terms. On a technician's **Me** and on the application
   form, the technician agreement opens.
6. Put **offer time back to 10 minutes** when you are done, or leave it if
   15 suits you better.

---

## Checking CNICs yourself (A171, 4 December 2026)

**Why.** The identity company (Didit) costs money for every check: its free
US$10 a month is only for accounts opened with a work email. So until there
is a budget, you check each technician's CNIC yourself. Didit stays built
and switched off; nothing in your Didit account needs doing now.

**What the technician does.** In part 3 of his application (or **Send my
CNIC photos** on his application page) he takes three photos with the app's
camera: the front of his card, the back, and himself holding the card. He
can take no job until you approve.

**Once: set it up.**

1. Run database file **078** (`078_cnic_checked_by_pechkas.sql`) in the
   Supabase SQL editor, the usual way.
2. Wait for the app's update on your phone (it arrives by itself; close the
   app and open it twice).
3. Open the office panel. In the menu tap **CNIC checks**.
4. Tap **Switch it on**, then confirm. **From that moment no technician can
   take a job until you have approved his CNIC**, so do it when you are
   ready to check cards. It applies to technicians already approved, too:
   each sends his photos and waits for you.

**Each time a technician sends his photos.**

1. Your phone gets a notification, "CNIC photos to check" (if the office
   alerts are set to your number). The menu row **CNIC checks** shows a red
   number: how many wait.
2. Open **CNIC checks**. The technician who has waited longest is on top,
   with four pictures side by side: his profile photo, the front of the
   card, the back, and him holding it. Tap a picture to see it large; the
   ← and → keys move between them, Esc closes.
3. Check four things (they are listed on the page): it is a real CNIC; the
   name matches the name he typed; the face on the card, the face holding
   it and his profile photo are one person; the card has not expired.
4. All good: tap **Approve**. One tap. He is told at once and can work.
5. Not good: tap **Not approved…**, then tap the reason. Under it you see
   the exact sentence he will read. Add a short note only if you want to
   (never a card number or a phone number). Tap **Send "not approved"**.
   He is told to open the app, reads what to do, and sends new photos.

**The ready-made reasons:** photo blurry or dark · card cut off · a
photocopy or a photo of a screen · not a CNIC · back of the card missing ·
his face is not clear · the face does not match · the name does not match ·
the card has expired · something else (then you must write a short note).

**Good to know.**

- **Only your login can open the pictures.** Other staff cannot, no
  customer can, no technician can. They are in private storage, never in
  the app's ordinary photos.
- **A technician cannot delete his card.** So a card cannot disappear after
  you approve him.
- **Changed your mind?** Under **Decided** on the same page, tap
  **Change**. The latest decision stands; every decision is kept.
- **To see a card later, for an issue:** office panel → **Technicians** →
  the technician → **First jobs** → **Show his CNIC photos**.
- He can send photos three times a day at most.
- **Old pictures are removed while that page is open.** When he sends new
  photos, or deletes his account, the old pictures are put on a list, and
  your panel removes them from storage the next time you open **CNIC
  checks** (the database itself cannot delete a picture). The page says
  when some are waiting. Open the page now and then even when nobody
  waits.
- **Never type a CNIC number anywhere**: not in a note, not in a message.
  The rule about numbers has not changed.
- **To stop:** the same page → **Switch it off**. Technicians you approved
  stay approved.
- **When there is a budget for Didit:** switch this off here, then follow
  "The identity check" below.

**Before the public (yours, with a lawyer):**

- The privacy page, the technician agreement and the delete-account page
  must say that Pechkas keeps photos of the CNIC, that only the owner
  opens them, and how long they are kept after a technician leaves (as
  built: removed once his account is deleted, the next time you open the
  page). Those pages live in the website's repository; tell Claude when it
  can reach it. **Do not switch this on for real technicians before those
  pages say it.** Testing with your own card and made-up accounts is fine.
- Decide whether the welcome screen keeps the word **Verified**.

---

## The identity check (before a technician's first job)

**Kept for later (A171):** this is the identity company's way, switched
off until there is a budget. Until then see "Checking CNICs yourself"
above.

**What is built (A119, then A170 of 4 December 2026).** Once you switch it
on, no technician can take any job until the identity company **Didit** has
checked his CNIC card and matched a live photo of his face to it, the way
inDrive checks its drivers. He does it from the app: part 3 of his
application, or **Your first jobs → Verify my identity**. Didit's own page
opens on his phone; he photographs his card and takes a selfie there.

- **Didit keeps the card and the selfie. Pechkas never has them.** Pechkas
  is told only "verified" or "failed", and keeps **Didit's reference** for
  that check.
- **When there is an issue** (a theft, a police report, a dispute): office
  panel → **Technicians** → the technician → **First jobs**. The reference
  is there. Sign in to Didit, open **User verifications**, search for that
  reference, and his card, selfie and the details read from the card are
  there to see or download.
- **How long Didit keeps a card is your setting**: from 1 month to 10
  years (Didit → **App Settings → Data retention**). A new free account
  starts at **1 year**. After that time the card is deleted and nobody can
  get it back, so choose it on purpose (step C4).
- **It is not a NADRA check.** NADRA's own check is for banks, telecom
  companies and other regulated organisations. Didit checks that the card
  is a real card and that the face matches it. Nothing in the app says
  "NADRA".
- The welcome screen already says "Verified technicians", so **switching
  it on is a step before the app goes to the public.**

**What it costs.** About US$0.33 for each finished check. An account opened
with a work email gets US$10 of checks free every month (about 30). After
that you add money in Didit yourself (a "top-up", US$50 or more, good for
12 months).

**Never paste a key into a chat.** Every key below goes from Didit's
website straight into Supabase.

### A. Open your Didit account

1. Go to **business.didit.me** and sign up. Use a work email if you have
   one (for the free US$10 a month).
2. Create your organisation ("Pechkas") when it asks.

### B. Make the check (Didit calls it a "workflow")

1. Didit → **Workflows** → **Create Workflow** → choose the **KYC**
   template.
2. Make sure these are on: **ID Verification**, **Liveness Detection**,
   **Face Matching**. Leave the others off (each extra one costs money).
3. Open the **ID Verification** step → **Countries** → keep **Pakistan**
   only, with the national identity card.
4. **Publish** it, and copy its **Workflow ID** (you paste it in step E).
5. If a setting asks what to do with a warning, choose **Decline**, not
   **Review**. "Review" means the check waits until *you* open Didit and
   decide; "Decline" lets the technician simply try again (three times a
   day at most).

### C. Didit's settings

1. Didit → **Settings → API & Webhooks**. Leave this page open: the
   **API Key** is here.
2. On the same page press **Add destination** (a "webhook" is where Didit
   sends its answers):
   - URL: `https://YOUR-PROJECT.supabase.co/functions/v1/identity/result`
     (your project's address is in Supabase → Project Settings → API);
   - version **v3**; event **status.updated**.
3. Didit shows that destination's **secret** once it is made. Leave it on
   screen for step E.
4. Didit → **App Settings → Data retention**: choose how long cards are
   kept, and **Save**.

### D. Put the server function in Supabase (once)

1. Supabase → your project → **Edge Functions** → **Deploy a new function**
   → **Via Editor**.
2. Name it exactly `identity`. Delete the example code, paste the whole of
   `supabase/functions/identity/index.ts` from the repository, and press
   **Deploy**. (If you made it before, open it and paste the new file over
   the old one.)
3. Open the function's **Details** (or Settings) and switch **Verify JWT**
   (sometimes "Enforce JWT verification") **off**. Didit's answer carries
   no Pechkas sign-in; the function checks the technician's sign-in itself,
   through the database, and checks Didit's signature on every answer.

### E. The keys (never in this chat)

Supabase → **Edge Functions** → **Secrets** → add four:
- `IDENTITY_PROVIDER` — type exactly `didit`
- `IDENTITY_API_KEY` — the API Key from step C1
- `IDENTITY_WEBHOOK_SECRET` — the destination's secret from step C3
- `IDENTITY_WORKFLOW_ID` — the Workflow ID from step B4

### F. Run the database change

`052_identity_before_first_job.sql` must have run (the check
`supabase/checks/1_which_migrations_ran.sql` says). Nothing new to run for
Didit.

### G. Try it, then switch it on

**First in Didit's test mode** (free, and it approves anybody, whatever
the pictures show):
1. In Didit switch **Test mode** on, and do steps B and C again there
   (test mode has its own workflow, API key and destination).
2. In Supabase's secrets put the test mode's three values instead, and add
   a fifth secret: `IDENTITY_SANDBOX` = `yes`.
3. Office panel → **First jobs** → **Identity service**: type `Didit`,
   press **Switch it on**.
4. On your phone, as a test technician: ☰ → My account → **Your first
   jobs** → **Verify my identity**. Finish Didit's page. Within a minute
   the step should say "Verified on …". In the office panel his reference
   starts with `test-`.

**Then for real:**
5. Put the real values from steps B, C and E back into Supabase's secrets,
   and **delete `IDENTITY_SANDBOX`**. While it is there, anybody would be
   approved by test mode; without it, test mode's answers are ignored.
6. Try once more with a new test technician and your own CNIC. This one
   costs a real check.
7. If something does not work: switch the service off in the same place
   and tell Claude what the screen said.

### H. Before the public

- **The legal pages still say "NADRA".** The privacy page and the
  technician agreement (on the website, and their copy in the app) say the
  company checks the CNIC "against NADRA's records". With Didit that is not
  true. They must say: the company (Didit) checks the card and matches a
  live photo of the face to it, keeps both for the time you chose, in the
  European Union (Ireland), and tells Pechkas only the result and its
  reference. Write Didit's name where they say **[NAME OF THE IDENTITY
  COMPANY]**. Those pages live in the website's repository; tell Claude
  when it can reach it. **Do not switch the check on for the public before
  this is done.**
- `IDENTITY_SANDBOX` must not be among Supabase's secrets (step G5).
- **Tell Claude the day you switch it on.** Help's answer about a
  technician's first jobs says the identity service "is not available
  yet"; that sentence must change the same day.
- Delete the test technicians whose reference starts with `test-`.
- The lawyer's questions in D37.6 (checking identity through NADRA via
  another company, consent, what the company keeps and where).
- **Job hours:** while testing, any hours can be chosen (A169, file 077).
  Before the public, tell Claude to put the limits back (start 5am to 10am,
  end 8pm to 11pm) and set the hours you want inside them.

## More jobs, and Water tank (A125)

Eight new jobs: water purifier (RO) filter change, silicone sealing, and
bathroom accessory fitting (Plumber); TV wall mounting (Electrician, in a
small group of its own called "TV"); mirror, picture or frame hanging, and
mosquito mesh (jaali) (Carpentry); water dispenser repair (Home
appliances, risky like the fridge); and a new kind of work, **Water tank**,
with one job: overhead water tank cleaning. Underground tanks are left out
on purpose.

1. Run `supabase/migrations/053_more_jobs.sql` in the SQL editor
   (see "Run a database change"), after the earlier ones. It is safe to run
   twice.
2. On your phone, open the app twice so the update arrives. Home now ends
   with **Water tank**; Plumber → Taps, sinks and showers has three more jobs.
3. **Prices are blank on purpose**, so each new job says "After a look" and
   the lowest offer is the ordinary PKR1,000. When you have a usual price for
   any of them, tell Claude the job and the figure: it is one small database
   change.
4. **Technicians:** a technician who wants Water tank work chooses it on his
   application like any other kind of work. Until somebody is approved for
   it, a customer who posts a tank job gets no offers, so sign up two or
   three before you tell people about it.
5. Every new job has its 3D picture, and Water tank has its own picture
   and page top.

## More jobs, second list, and Sofa and carpet cleaning (A126)

Fourteen new jobs, each with its 3D picture: burst or leaking pipe repair,
new water pipe line and instant electric geyser fitting (Plumber); AC
chemical wash and window AC service (AC); ceiling fan repair, earthing and
a new DB or breaker board (Electrician); UPS battery replacement (UPS and
inverter); clothes dryer repair (Home appliances); kitchen cabinet fitting
(Carpentry); and a new kind of work, **Sofa and carpet cleaning**: sofa,
carpet or rug, and mattress.

1. Run `supabase/migrations/054_more_jobs_two.sql` in the SQL
   editor (see "Run a database change"), after `…_more_jobs`. It is safe to
   run twice.
2. Open the app twice so the update arrives. Home now ends with **Sofa and
   carpet cleaning**.
3. Prices are blank, as last time ("After a look"). Tell Claude any figure
   you want, job by job.
4. The electric geyser, earthing, new board and UPS battery jobs are risky:
   only a technician cleared for risky work in that trade sees them.
5. Sign up two or three cleaners before you tell people about the new kind
   of work, or the first customers will get no offers.

## Two plumbing jobs, two AC problems and three Solar jobs (A127)

Water tank installation (it shows on both the Plumber and the Water tank
pages), low water pressure in taps or shower, AC not cooling (risky) and
a noisy or shaking AC, and for Solar: inverter installation or replacement,
battery replacement and producing less power (all three risky), each with
its 3D picture.

1. Run `supabase/migrations/055_more_jobs_three.sql` in the SQL
   editor, after `…_more_jobs_two`. It is safe to run twice.
2. Open the app twice. Plumber → Taps, sinks and showers now has low water
   pressure; Plumber → Water motor and tank has the tank installation;
   AC → Service and repair starts with the two AC problems.
3. Prices are blank ("After a look") until you give them.

## Four more appliance jobs, and the appliances page in groups (A128)

Dishwasher repair, kitchen hood (chimney) cleaning and installation, and
electric stove or hob repair, each with its 3D picture. Home appliances now
opens as three groups: Washing machines and dryers, Fridges and water
dispensers, Kitchen.

1. Run `supabase/migrations/056_more_jobs_four.sql` in the SQL
   editor, after `…_more_jobs_three`. It is safe to run twice.
2. Open the app twice, then Home appliances: three group tiles.
3. Prices are blank ("After a look") until you give them.

## Cleaning: bathroom and kitchen, and the new name (A129)

Sofa and carpet cleaning is now called **Cleaning**, with two new jobs,
bathroom deep cleaning and kitchen deep cleaning (one room each), each with
its 3D picture. Its page has two groups: Furniture and carpets, and Rooms.

1. Run `supabase/migrations/057_cleaning_rooms.sql` in the SQL
   editor, after `…_more_jobs_four`. It is safe to run twice.
2. Open the app twice: home now says **Cleaning**.

## Three more painting jobs (A130)

Feature wall texture (one wall), door or furniture polish, and gate or
grill painting, each with its 3D picture.

1. Run `supabase/migrations/058_painting_more.sql` in the SQL
   editor, after `…_cleaning_rooms`. It is safe to run twice.
2. Open the app twice, then Painting: seven jobs.
3. Prices are blank ("After a look") until you give them.

## CCTV and door security (A131)

CCTV is now called **CCTV and door security**, with three new jobs, each
with its 3D picture: CCTV check-up and cleaning, video door phone fitting
and smart door lock fitting. The smart lock also shows under Carpentry →
Doors and windows.

1. Run `supabase/migrations/059_cctv_door.sql` in the SQL
   editor, after `…_painting_more`. It is safe to run twice.
2. Open the app twice: home now says **CCTV and door security**.
3. Prices are blank ("After a look") until you give them.

## A device not connecting to Wi-Fi (A132)

One new Wi-Fi job with its 3D picture: printer, TV or other device not
connecting.

1. Run `supabase/migrations/060_wifi_device.sql` in the SQL
   editor, after `…_cctv_door`. It is safe to run twice.
2. Prices are blank ("After a look") until you give them.

## Two more computer jobs (A133)

Laptop or computer overheating, and broken laptop hinge, each with its 3D
picture.

1. Run `supabase/migrations/061_computer_more.sql` in the SQL
   editor, after `…_wifi_device`. It is safe to run twice.
2. Prices are blank ("After a look") until you give them.

## Masonry and tiles, Garden and Welding (A134)

Three new kinds of work, 22 jobs, shown with drawings until their 3D
pictures are made.

1. Run `supabase/migrations/062_mason_garden_welding.sql` in
   the SQL editor, after `…_computer_more`. It is safe to run twice.
2. Open the app twice: home ends with Masonry and tiles, Garden and
   Welding.
3. Prices are blank ("After a look") until you give them.

## Helper, booked by time (A135)

A new kind of work, **Helper** (lifting, moving, carrying). The customer
chooses 2 hours, half a day or a full day and names her price for that
time; at the end she is asked "Did he do the work?"; there is no
guarantee.

1. Run `supabase/migrations/063_helper_jobs.sql` in the SQL
   editor, after `…_mason_garden_welding`. It is safe to run twice.
2. This changes how a job is posted, so the app's edition is now 10.
   Update your test phone; do not raise the office's "min edition"
   until edition 10 is in the stores.
3. Try it: Home → Helper → Moving things → a job → on the price step
   choose how long, then post.

## Job cards one height, and seven shorter names (A136)

Every job card is now the same height, and every description fits two
lines on any phone. Seven long job names are shorter (for example
"Storeroom or roof cleared" and "Window repair").

1. Run `supabase/migrations/064_shorter_job_names.sql` in the
   SQL editor, after `…_helper_jobs`. It is safe to run twice. If you ever
   run an older migration again, run this one again after it.
2. The app's update reaches your test phone by itself. No new build.
3. Try it on a small phone: Home → Home appliances → Washing machines and
   dryers. Every card is the same height and no description has "…".

## Pechkas Support and the new Help (A137, A139)

Everything people read now says **Pechkas Support**, never "the office",
and Support in the menu opens a new page.

1. Run `supabase/migrations/065_pechkas_support.sql` in the SQL
   editor, after `…_shorter_job_names`. It is safe to run twice. Until you do,
   refusals and notifications that come from the database still say
   "the office".
2. Open the app twice, then ☰ → **Help** (Support is inside Help now,
   A139). Tap a job under **Need help with a job?**, then a problem: the
   answer shows, with **Message Support about this** under it. Your
   messages and the answers are under **Support messages**.
3. The website's legal pages already say Pechkas Support (pushed today).

## Support as a conversation, with photos and voice notes (A141)

Messages to Pechkas Support are now a chat: people can write again, and add
photos, screenshots, a voice note or a short video. You answer in the office
panel, under **Problems**, where you see the whole conversation and its files.

1. Run `supabase/migrations/066_support_chat.sql` in the SQL
   editor, after `…_pechkas_support`. It is safe to run twice.
2. On your phone: ☰ → **Help** → **Message Support**, add a photo with
   **Photo or video** or record with **Voice note**, and send.
3. In the office panel, open **Problems**: your message is there with its
   photo and a player for the voice note. Type a reply and press **Send**.
4. Back on the phone, ☰ → **Help** → **Support messages**: open the
   conversation, read the answer, and write again from the bar at the foot.

## "How will you use Pechkas?" with two picture cards (A145)

The first question after signing in is now two big cards with pictures,
one tap each. No migration and no new build: the update reaches your test
phone by itself.

1. Close Pechkas fully and open it again, two or three times.
2. ☰ → **Settings** → **Sign out**, then sign in with a number or email
   that has never been used (a new account is the only way to see this
   page).
3. After the code you see **How will you use Pechkas?**: tap **I need a
   repair** (the yellow card) or **I am a technician** (the green card).
   The next screen says which you chose, with **Change** if you tapped the
   wrong one.

## The search reaches all of Islamabad in 2 minutes 30 seconds (A146)

1. Run `supabase/migrations/067_search_seconds.sql` in the SQL
   editor, after `…_support_chat`. It is safe to run twice. Until you do,
   the search still takes 8 minutes.
2. The app's update reaches your test phone by itself. No new build.
3. Post a job: the waiting screen's countdown starts at 2:30.
4. To change the time later: office panel → **Settings** → "Seconds for
   the search to grow to all of Islamabad" (60 to 1,800).

## The waiting screen done the inDrive way (A147)

1. Run `supabase/migrations/068_viewing_now.sql` in the SQL
   editor, after `…_search_seconds`. It is safe to run twice. Until you do,
   the waiting screen never says how many technicians are viewing the job.
2. The app's update reaches your test phone by itself. No new build.
3. Post a job with your customer account and watch the waiting screen: one
   clock from 2:30, the heading changing every few seconds, then "Still
   looking for a technician?" with 45 seconds left.
4. On your technician account (a second phone, or switch mode on another
   phone), open the job from **Jobs near you**. Within a few seconds the
   customer's screen says "1 technician is viewing your job".
5. Make an offer from the technician side. On the customer's phone a short
   sound plays (turn the volume up), the search slides down and the offer
   card rises over the map. Tap **No thanks**: the card slides off to the
   left and the search comes back.
6. The sound is "Ringing", the one you chose (A157, below).
7. To change how long a technician counts as "viewing" after he leaves the
   job: office panel → **Settings** → "Seconds a technician counts as
   viewing a job after his phone last said so" (20 to 120).

## Your price, and the waiting screen's raise, show only what matters now (A148)

No migration this time. The update reaches your test phone by itself.

1. Post a job with your customer account. The top shows the job with its
   picture in a white circle, and no "1 of 3" bar.
2. On **Your price**, the price starts at the usual price with nothing
   under it. Tap **−** once: "Usual price PKR…" appears under it. Keep
   tapping until it stops: it says "Lowest for this job" in red.
3. Switch on **Choose automatically** if you like, and tap **Post job**.
   The first technician who accepts your price is chosen for you.
4. On an account that has never had a job done, the green box (pay after
   the work, the visit fee, the guarantee) shows on Your price. Once a job
   is done, it is gone and the visit fee is one small line above the
   button, with **How paying works**.
5. On the waiting screen, tap **+**: "was PKR…" and the black **Raise to
   PKR…** button appear. Before that there is no raise button.

## The offer sound: "Ringing" (A157)

Nothing to run in Supabase, and no new build: it reaches your test phone by
update.

1. On one phone (or the demo's customer), post a job and stay on the
   waiting screen. Turn the **media volume** up (the volume buttons while
   the app is open).
2. From the technician side, make an offer on that job. As his card rises
   you hear "Ringing": three soft drops, one second.
3. Make a second offer from another technician a few seconds later: the
   same sound plays again. Two offers at the same moment make one sound.
4. No vibration, as you chose.
5. On an iPhone with the silent switch on it stays quiet.

To change the sound later, tell me: it is one file and an update. When the
app is closed, the offer notification plays the same sound (A158, next).

## The database files are numbered now (A160)

You asked for plain numbers. Every file in `supabase/migrations/` is now
`001_…`, `002_…` up to `073_…`, in the same order as before. Nothing inside
them changed, only their names. From now on I will say "run 074".

**One database step, and you are done:**

1. **See where you are.** Paste `supabase/checks/1_which_migrations_ran.sql`
   into **Supabase → SQL Editor** and press **Run** (it only reads). It shows
   one line per number. The files you ran under their old names show as
   **ran on** their date.
2. **Run every line that says "NOT RUN — run this file", lowest number
   first.** That is probably `072_offer_sound.sql` (the offer
   notification's sound) if you have not run it yet, and then
   `073_numbered_migrations.sql`. **If a line says "NOT RUN, but later
   numbers have run", do not run that file: tell Claude its number.** An
   old file run by itself puts old versions back over newer ones.
3. **073 is the one that matters here.** It renames the records in your
   database to the new numbers, keeping each one's date. It is safe to run
   twice.
4. Run the check from step 1 again: every line should say **ran on**.

Until 073 has run, the newest copy of the app shows **Waiting for a
database update**. It opens by itself within half a minute of you running
it.

## Ringing on the offer notification, when the app is closed (A158)

**ONE database step, then a new build.** Do them in this order.

1. **Supabase → SQL Editor**: paste the whole file
   `supabase/migrations/072_offer_sound.sql` and press **Run**.
   It should say **Success**. It is safe to run twice, and safe to run
   before the new build: a phone on the old build still gets the
   notification, with its normal sound.
2. Make a new **preview** build from GitHub (same settings as always) and
   install it over the old one. **This is version 1.0.1.** The build you
   have now (1.0.0) gets no more updates after this change, because the
   sound file has to be inside the app itself.
3. Open the new build, signed in as the customer, and open ☰ →
   **Notifications** once. Its top card shows whether notifications are
   on for this phone; turn them on if not. Opening that page (or My jobs,
   or a job) is when the phone gets its new notification category,
   **Offers**.
4. **Try it:** as the customer, post a job. Then leave the app (press the
   Home button) or lock the phone. From the technician side (a second
   phone), make an offer. The customer's phone shows **New offer on PK-…**
   and plays Ringing, with the usual short buzz.
5. Open the app on the waiting screen and make another offer: you hear
   Ringing once, from the app, and the notification stays quiet.
6. Every other notification (chosen, on his way, a message) sounds as it
   always did.

Good to know:

- The sound follows the phone's **notification** volume, and its silent
  and Do Not Disturb settings, like every app's notifications.
- In the phone's settings (**Apps → Pechkas → Notifications**) there are
  now two categories: **Offers** and **Jobs and updates**. Anybody can
  change or mute either on their own phone.
- To change the notification's sound later needs a new build; the in-app
  sound is still one file and an update.

## The logo: dark app icon, and a dark edge on yellow (A159)

**Nothing to run in Supabase. One new build.**

1. Make a new **preview** build from GitHub (same settings as always) and
   install it over the old one. **This is version 1.0.2.** The app icon is
   inside the app itself, so only a new build changes it; your copy keeps
   its sign-in and its jobs.
2. **Look at your home screen:** the Pechkas icon is now the yellow screw
   head on **dark**, not green. If the phone still shows the green one,
   restart the phone: Android sometimes keeps the old picture until then.
3. **Open the app:** the opening screen is dark now, with the screw
   turning, and the dark lifts off like a lid.
4. **Open ☰ (the menu):** the small screw head on the yellow top has a
   thin dark edge, so it no longer melts into the yellow. The same edge is
   on the first welcome page (the yellow one) when you sign out.
5. On green, dark or white the logo has no edge, as before.

On the website nothing changes for visitors. Two new logo files are there
for anything yellow you print (a helmet, a yellow shirt, a yellow board):
`pechkas-mark-on-yellow.svg` and `pechkas-logo-on-yellow.svg`, in the
website's `public/logo/` folder. Give those to the printer for yellow; the
usual files for every other colour.

## Changing the hours jobs run (A168, 3 December 2026)

Jobs run from 7am to 10pm. You can now change both times yourself.

**First, once:** run database file **076** (`076_job_hours.sql`) in the
Supabase SQL editor, the usual way. Until you do, the card below shows the
two times as "Locked".

**While you are testing: any hours (A169, 4 December 2026).** Run database
file **077** (`077_any_job_hours.sql`) the same way. After it:

- **Jobs start at** offers every hour from 12am (midnight) to 11am.
- **Jobs end at** offers every hour from 1pm to 12am (midnight).
- **For all day and all night:** choose **12am (midnight)** in both lists.
  A job then goes out at once, whenever you post it.
- **To see the night screens by day** ("Goes out at …"): in the afternoon,
  choose an end time that has already passed; in the morning, choose a
  start time that is still to come.
- This wide choice is for testing only. Before the app goes to the public,
  tell Claude to put the safe limits back (start 5am to 10am, end 8pm to
  11pm), so no technician is sent to a door late at night.

**To change a time:**

1. Open the office panel and tap **Settings** in the menu.
2. Find the card **Job hours**, near the top.
3. Beside **Jobs start at**, tap the list and choose a time (5am to 10am).
4. Beside **Jobs end at**, tap the list and choose a time (8pm to 11pm).
5. A question appears saying what will change. Tap **OK**.

**What each time does:**

- **Jobs start at**: a job posted in the night goes out at this time, and
  technicians are told then.
- **Jobs end at**: a job nobody took closes at this time.
- One hour before the end, new jobs start being for the next morning. This
  follows the end time by itself: end at 11pm, and it is 10pm.

**Good to know:**

- Phones follow within a few minutes. Nobody needs a new copy of the app.
- A job already waiting for the morning keeps the time it was given.
- Every change is kept with your name, under **Recent changes** at the foot
  of Settings.
- **Before you choose other hours:** the terms page on the website says
  "7am to 10pm". Tell Claude first, so that page is changed to match.
  (Claude could not open the website's files in this session.)

## Finding the job: home and the kinds of work (A167, 3 December 2026)

What changed, and how to see it on your phone. No database file to run and
no new build: it arrives as an update.

1. Open the app as a customer. On **home**, scroll to **More work**: the
   kinds of work are three in a row, each a large picture and its name.
   Home is two screens long.
2. Tap **Helper**. Its four jobs are there at once; there is no group to
   choose first. The same for **Cleaning** and **Welding**.
3. Go back and tap **Electrician**. The cards no longer say "4 jobs" or
   "8 jobs". The card **TV wall mounting** is the job itself: tap it and
   Post a job opens.
4. Tap **Plumber**. It still has its groups, because it has many jobs.

**Your rule: every design must still work with more kinds of work and
more jobs.** These screens now go by count, so nothing has to be
redesigned when you add work:

- A kind of work with 6 jobs or fewer shows its jobs at once. Add a
  seventh and its groups appear by themselves.
- A group with one job is that job's card. Add a second job and it is a
  group again.
- No list may pass 10 jobs: the tests stop us and the list is split into
  two groups.
- Home shows 24 kinds of work at most. After that it shows the first ones
  and one card, **All kinds of work**, which opens the full list.

## The address search finds places by name (A166, 3 December 2026)

On the map step of Post a job, typing a place's name (a restaurant, a
hospital, a market) now lists the places Google Maps knows, to tap. No new
build: the app gets it as an update. Three things to do, in this order.

**Done, 3 December 2026.** All three steps are done, the check said "It
works", and typing a name on your test phone lists places from Google
Maps. The steps stay here in case they are ever needed again. **One small
thing is left for another day:** the server key ("Pechkas server" in
Google Cloud → Keys & Credentials) can use all 32 Maps APIs; open it,
and under **API restrictions** leave only **Places API (New)** and
**Routes API** ticked, then **Save**. It works either way; a key that can
do less is safer.

**1. Run database file 075.** In the Supabase SQL editor, paste and run
`supabase/migrations/075_place_search.sql`. It should say **Success**. Until
you do, the app on your test phone shows "Waiting for a database update"
(it asks for 75).

**2. Switch on Google's name search for your Google project.**

1. Open **console.cloud.google.com** and choose the same project as your
   Maps key (its name is at the top of the page).
2. Open the menu (three lines, top left) → **APIs & Services** →
   **Library**.
3. In the search box type **Places API (New)**. Open the one called
   exactly **Places API (New)**, and tap **Enable**. (There is an older
   one called only "Places API": not that one.)
4. Billing must be on for the project, as for the map. Google gives the
   first 10,000 suggestions and the first 10,000 place look-ups free every
   month. Pechkas stops asking at 9,000 of each, so it cannot go past the
   free amount.

**3. Give Supabase a key for it. Never paste a key into the chat.**

- **If you already made the key for the minutes** (the Vault secret
  `google_routes_key`): in Google Cloud open **APIs & Services** →
  **Credentials**, open that key, and under **API restrictions** tick
  **Places API (New)** as well as Routes API. **Save**. Nothing to do in
  Supabase: the same key is used.
- **If you have not made that key yet:** in **Credentials** tap **Create
  credentials** → **API key**. Open the new key; under **Application
  restrictions** leave **None** (it is used by Supabase's server, not by
  the phone); under **API restrictions** choose **Restrict key** and tick
  **Places API (New)** (and **Routes API**, so the same key can give the
  minutes later). **Save**, and copy the key. Then in Supabase → your
  project → **Project Settings** → **Vault** → **Add new secret**: name
  `google_places_key`, secret: paste the key. **Save**.

**Check it works.** In the Supabase SQL editor, paste this one line and tap
**Run**:

```sql
SELECT public.place_search_try();
```

- **"It works. Google answered with … places"**: done.
- **"There is no Google key in Supabase Vault yet"**: step 3 is not done.
- **"The http extension is not on"**: in Supabase open **Database** →
  **Extensions**, find **http**, switch it on, and run the line again.
- **"Google did not accept the ask …"**: the words after it are Google's
  own. "has not been used in project … or it is disabled" means step 2;
  "API key not valid" or "are blocked" means the key's restrictions in
  step 3. A change at Google can take five minutes to work.

The same answer, with this month's counts and a switch, is in the office
panel: **Settings** → **Address search by name** → **Try it now**.

**Try it on your phone** (after the update has arrived: close Pechkas fully
and open it again, twice):

1. Post a job and go to the map step.
2. Tap the search box and type a place's name, slowly: **centaurus**.
3. A list appears with **Places from Google Maps** under it. Tap one: the
   map goes there. Move the pin onto the house and tap **Confirm this
   spot**.

**Before steps 2 and 3 are done nothing is broken**: the search works as it
did, with streets and sectors only.

**What it costs.** Nothing inside the free amount, and the app cannot go
past it. If one day you want more than 9,000 searches a month, tell Claude:
it is a small database step, and from then Google charges (about $2.83 per
1,000 suggestions and $5 per 1,000 place look-ups at the time of writing;
check the figures on your Google Cloud billing page first).

**The privacy page.** It already says that words typed in the map's search
go to the map service (Google's on Android) and are not kept, which is
still true. The next time the website is edited, add "through Pechkas,
without your name or number" to that sentence.

## From Search straight to the price, and Search learns words (A164, A165)

**First: run database file 074.** In the Supabase SQL editor, paste and run
`supabase/migrations/074_search_words.sql`. Until you do, the app on your
test phone shows "Waiting for a database update" (it asks for 74).

**A164. Try it on your phone** (customer side; you need one finished post
or a saved address so the phone knows your home):

1. On home, tap the search box.
2. Type **kitchen tap leaking badly**.
3. Tap **Leaking tap repair or replacement**.
4. You are on the price straight away. Under the price is a row with your
   words in quotes: **Your words · add a voice note or photo**. Your
   address is under it. **Post job** is one tap.
5. Tap the **Your words** row: it opens "Show us the problem" with your
   words in the box, to add a voice note or photo. **Next** (or Back)
   returns to the price.
6. Now type only **tap** and tap the job: this time it asks you to show
   the problem first, because three letters do not describe anything.

On a phone with no saved address, step 4 opens the map first.

**A165. Search learns words: the office panel**

1. Open the office panel, then **Demand**. The first card is **Words
   people searched that found nothing**.
2. It says **Not switched on yet**. Leave it off for now: nothing a
   customer types is kept until you tap **Switch on**, and that must wait
   until the privacy page says search words may be kept (see below).
3. You can already teach Search a word yourself. Under **Add a word
   yourself**, type **chilamchi**, choose **Leaking tap repair or
   replacement** (under Plumber), tap **Add**.
4. On your phone, close Search and open it again, then type
   **chilamchi**. The tap job comes. No update was needed.
5. Back in the panel, open **Words you have added** and tap **Remove**
   beside it if you do not want it.

**Before you tap Switch on:** the privacy page (on the website) needs one
new line saying that words typed in Search which find no job may be kept,
without a name or number, to improve Search. I could not write it this
time because this session was not allowed to open the website's files.
Tell me when you want it done and I will ask for the website again; once
the line is on the website and copied into the app, tap **Switch on**.

Once it is on, the list fills by itself: what people typed, how many
times, when last. For each line choose **the job it means** and tap
**Add**, or tap **Not a job**. A word for work Pechkas does not offer yet
(say, "room cooler") tells you what people are asking for.

## Search understands everyday words and Urdu words (A163)

The search box on home now finds the job from the words people really
type. Nothing else on the screens changed, and the app still speaks
English. It comes to your phone as an update: no new build, no database
file.

Try it:

1. Open the app as a customer. On home, tap the search box.
2. Type **nalka leak**. The first job is "Leaking tap repair or
   replacement".
3. Type **pani garam nahi ho raha**. The first job is "Geyser repair".
4. Type **pankha kharab**. The first job is "Ceiling fan repair".
5. Type **gyser** (spelt wrong on purpose). The geyser jobs still come.
6. Type **ac not cooling**. One job: "AC not cooling".
7. Type **pankha xyz**. It says **Closest jobs** and shows the fan jobs,
   because "xyz" is not a word it knows.

If you or a customer types a word it does not understand, send me the
word and what it should find: adding it is one line, and it goes out as
an update.

## Everything built is shown, even before it is switched on (A156)

Nothing to run in Supabase. From now on every button the app has is on the
screen, even when the service behind it is not set up yet. Tapping one that
is not switched on shows a yellow message: "… is not switched on yet", and
**Show details** names the exact switch. Use these as your to-do list before
the app goes public:

1. **Google** on the welcome screen: switch Google on in Supabase
   ("Continue with Google (once)" below).
2. **Identity check** (a technician's part 3, his application page, Your
   first jobs): the company is Didit (A170); follow "The identity check"
   above, then switch it on.
3. **Rules quiz** on a technician's application: switch it on in the office
   panel once its questions are checked.
4. **Tell a technician** (Bring a technician): set the Play Store link in the
   office panel's Settings once the app is in the store.
5. **Hear it** in the quiz depends on the phone: it needs an Urdu voice.
6. **Words people searched that found nothing** (office panel, Demand):
   tap **Switch on** once the privacy page says search words may be kept
   (A165).
7. **Address search by name** (office panel, Settings): it must say
   **Working**. **Done on 3 December 2026** (A166): Google's Places
   service is switched on, the key is in Supabase, and it works on the
   test phone. Still to do: narrow that key to two APIs ("The address
   search finds places by name" above).

## The last older screens, in the new style (A155)

Nothing to run in Supabase: this is only the app. Your test phone gets it
by itself (close Pechkas fully and open it again, twice).

1. With your customer account, follow a job until the technician starts:
   the map stays, with "… is working on it". When he asks for a new price,
   the panel opens on it: the new figure large, **Approve** or **Decline**.
2. When he taps Work finished: the **Is it working?** page, with his photos
   and his JazzCash number. Tap **Yes, it works**.
3. On that finished job, tap **It has failed again**: add a photo, write a
   few words, **Send the claim**, then **See my job**: the claim is four
   steps.
4. On the technician phone: Menu → **Guarantee claims**: tap the claim, then
   **I’ll come** and pick a time.
5. Menu → **My account**: each row's page now has no box inside it.
6. Try **Emergency** on a test job: then **Pressed by mistake**.

## A technician's job in progress, the inDrive way (A154)

Nothing to run in Supabase: this is only the app. Your test phone gets it
as an update by itself (close Pechkas fully and open it again, twice).

1. With your customer account, post a job and choose your technician.
2. On the technician phone: the job opens as **a map with one panel over
   it**. One yellow button says the next step: **I am on my way**. Under it,
   **I’m running late** (a choice from below) and **I can’t come** (its own
   page; press **Close**, do not send it).
3. Tap **I am on my way**, then **I have arrived**. The button becomes
   **Enter the start code**: a page with four big boxes. Take the photo,
   type the customer's code, **Start the job**.
4. Working: **Request a new price** and **Work finished** each open their
   own page. Try **Work finished** without a photo: it says what is missing.
5. Pull the panel up: **Emergency** in soft red, then **Jobs near you**,
   which shows the list with your job on top as a card to come back to.
6. Menu → **My account**: the green top says what you owe and when, with
   **I have paid**; under it three numbers and a list. Each row opens its
   own page.

## A new technician's start, the inDrive way (A153)

1. In Supabase, open the **SQL editor**, paste the whole file
   `supabase/migrations/071_technician_start.sql` and press
   **Run**. It is safe to run twice.
2. On a phone with no Pechkas account yet (or after **Delete my account**
   on a test account): sign in, tap **I am a technician**. You see **Earn
   with Pechkas**. Tap **Technician**.
3. **Choose your work**: tick one or two, **Next**.
4. **1 of 3 · Personal information**: tap **Next** first: the empty boxes
   go red ("Fill in information"). Tap the photo tile, read the examples,
   **Take a picture**, keep it. Type your full name. **Next**.
5. **2 of 3 · Your work**: tap **Years of experience**, pick one. **Next**
   (or **Send** while the identity check is off). Then **Thank you**, then
   **OK**: your application page, with each step ticked.
6. When the app approves the account (as before, within ten minutes once
   every step is done): **You are approved** once, then **Go online**: the
   first time, **Is this where you usually work?** Tap **Yes**.
7. Nothing asks for sectors any more.

## Once you choose a technician: the inDrive way (A151)

1. In Supabase, open the **SQL editor**, paste the whole file
   `supabase/migrations/070_coming_screens.sql` and press
   **Run**. It is safe to run twice.
2. With your technician account: **My account** → **How customers pay
   you**. Choose **JazzCash** or **Easypaisa**, type the number, **Save**.
3. With your customer account, choose that technician on a job. The panel
   opens tall, then slides down so the map shows. Pull it up: his round
   buttons, "Pay … after the work" with his number (press and hold it to
   copy), Tell your family, then the job, Report a problem, Emergency and
   Cancel at the bottom.
4. Tap **Chat**: the new chat page, with a yellow call button at the top
   and quick replies above the box. Tap one: it is sent.
5. When the technician taps Arrived, the customer sees "has arrived ·
   waiting at your door" and **I'm coming to the door**. Tap it: the
   technician's phone gets "… is coming to the door".
6. On a finished job, under **Ask … again**, there is one new line about
   the guarantee.
7. Website, when you next change it: the privacy page should say that a
   technician's payment number is shown to the customers he works for.

## Jobs posted at night (A149, A150)

1. In Supabase, open the **SQL editor**, paste the whole file
   `supabase/migrations/069_night_jobs.sql` and press **Run**.
   It is safe to run twice.
2. After 9pm, post a job with your customer account. On **Your price**
   there is no "Tomorrow morning" row: the black button says **Goes out
   at 7am** under the price, and a card shows what to do in a water or
   power emergency, with 1122 and 16 (a tap rings them).
3. Post it. The waiting screen says **Your job goes out at 7am**. Nobody
   is buzzed at night.
4. With your technician account, go online at night: the job shows with
   **Goes out at 7am**. Open it and tap **Offer for 7am**: it says
   **Offer saved for 7am**. Your customer account sees no offer.
5. At 7am the customer gets "Your job has gone out". If the technician is
   online, his offer appears for her then. About three minutes after 7am
   each technician gets one notification: "1 job is waiting near you".
6. Try posting a third job the same night: it says you can post 2 at
   night. To change the number: office panel → **Settings** → "Jobs one
   customer may post between 9pm and 7am" (1 to 5).
7. Office panel → **Demand** → **Jobs posted at night** shows what
   happens to night jobs. "Cancelled before 7am" is the number to watch:
   it is how D44 (urgent jobs after 10pm) gets decided.
8. A new edition (11): ask for the update only once it is in the stores.

## Something got damaged (A152, 30 November 2026)

No database step and no new build: it reaches your test phone by itself.
What you decided: the technician puts right any damage he causes; Pechkas
does not pay. The customer reports it with a photo or a voice note, and you
decide from his before photo, in the panel's **Problems**, as with any
message.

Try it:

1. Sign in as a customer who has a job (one going on, or finished).
2. Tap **☰**, then **Help**, then the job under **Need help with a job?**.
3. Every problem now has a small picture. Tap **Something got damaged**,
   then **Message Support about this**.
4. **Photo or video** and **Voice note** are first and big. Add one and tap
   **Send to Pechkas Support**. You don't have to type anything.
5. In the admin panel, open **Problems**: the message starts with
   "Something got damaged." Answer it there.

Every message about damage starts with those words, so you can count them.
If they become frequent, tell Claude: the fuller process you were shown
(warnings before work, a "make it right" answer) is kept, ready to build.

## Putting the app on Google Play

No migration this time. Do these in order; each says which screen and which
button. Nothing secret goes into a chat.

### A. A store email address

Create a new Gmail just for this (for example `pechkas.app@gmail.com`, if it
is free). Google shows it on the store page. Your own email stays private,
and nothing on the website changes.

### B. The Google Play developer account

1. Go to **play.google.com/console**, sign in with the new Gmail, and
   choose **Yourself** (a personal account).
2. Pay the one-time fee (US$25) and follow Google's identity check. Google
   asks for your ID document and may ask you to verify on an Android phone
   with the **Play Console** app. That is between you and Google: it never
   comes to Pechkas or to this project.
3. Wait for Google to confirm the account. It can take a few days.

### C. Create the app

1. **Play Console → Create app.** App name `Pechkas: Home Repairs`, default
   language **English (United States)**, **App**, **Free**. Tick the
   declarations, **Create app**.
2. **Policy and programs → App content:** fill every section from
   `docs/store/data-safety.md`. For **App access**, first make the two
   reviewer accounts in `docs/store/review-notes.md`.
3. **Grow users → Store presence → Main store listing:** copy the text from
   `docs/store/listing.md` and upload the icon, banner and six screenshots
   from `docs/store/graphics/` and `docs/store/screenshots/`. To download
   one from GitHub: open the file, then the **download** button.

### D. The store build

1. In **expo.dev → Pechkas App → Environment variables**, check the
   **Production** environment has all three: `EXPO_PUBLIC_SUPABASE_URL`,
   `EXPO_PUBLIC_SUPABASE_ANON_KEY` and the `GOOGLE_SERVICES_JSON` file.
2. **Builds → Build from GitHub**, the same as always, except
   **EAS Build profile: `production`** and **Environment: Production**. It
   makes an `.aab` file (the store format) instead of an APK, and numbers
   itself.
3. When it says **Finished**, **download** the `.aab`.

### E. The closed test (12 testers, 14 days)

1. Collect the Gmail addresses of **at least 12 people** with Android
   phones who will keep the app installed for two weeks: technicians,
   family, friends. More than 12 is safer — Google counts only those who
   stay opted in.
2. **Play Console → Test and release → Testing → Closed testing →** the
   track called **Closed testing - Alpha** (or **Create track**).
3. **Countries / regions:** add **Pakistan**.
4. **Testers → Create email list**, name it `Pechkas testers`, paste the
   addresses, **Save**, and tick the list.
5. **Create new release:** if asked about app signing, choose **Use
   Google-generated key** (Google keeps the key that signs the app for
   phones; your Expo key only proves uploads come from you). Upload the
   `.aab` from D, release notes `First test of Pechkas.`, **Next → Save →
   Send for review / Start rollout**.
6. Once Google has reviewed it, copy the **opt-in link** from the Testers
   tab and send it to every tester on WhatsApp. Each one opens it, taps
   **Become a tester**, then installs Pechkas from the Play Store.
7. Ask them to actually use it: post a job, offer, chat. Google asks about
   that later.
8. After **14 days**, **Dashboard → Apply for production**. Answer
   Google's questions about the test honestly.

### F. Real sign-in codes — before the public can sign in

Follow **"Real sign-in codes: Brevo SMS"** below (A172), or **"Real sign-in
codes: Twilio SMS (once)"** if you go back to Twilio. Keep the reviewer
test numbers: Google's reviewers still need them.

### G. Going public

When Google grants production access (and a lawyer has read the pages):
**Test and release → Production → Create new release**, upload the
newest `.aab`, and roll out. Every later update is the same: a production
build in Expo, then a new release with its `.aab`.

---

## Putting the app on the App Store

No migration. Apple needs one thing Expo's website cannot do for you: a
first build started from **your computer**, where you sign in to Apple
yourself so Expo can make the iPhone certificates. Windows is fine. Your
Apple password and codes go into that window only — never into a chat.

### A. The Apple Developer account

1. Make sure your Apple ID has **two-factor authentication** on
   (appleid.apple.com → Sign-In and Security).
2. Go to **developer.apple.com/programs/enroll**, sign in, and enrol as an
   **Individual**. Pay the yearly fee (about US$99).
3. Apple checks who you are. If it asks you to use the **Apple Developer**
   app on an iPhone, borrow your tester's for that step. Wait for the email
   saying the membership is active. It can take a day or two.

### B. Your computer, once

1. Install **Node.js** — the **LTS** version from **nodejs.org** — and
   **Git** from **git-scm.com**, with the default choices.
2. Open **Command Prompt** and type, one line at a time:

   ```
   git clone https://github.com/zaibprops-code/pechkas-app-bidding.git
   cd pechkas-app-bidding
   npm install
   cd apps\mobile
   npx eas-cli@latest login
   ```

   Git opens a browser to sign in to GitHub; Expo asks for your Expo
   (fixminds) login.

### C. The first iPhone build

In the same window:

```
npx eas-cli@latest build --platform ios --profile production
```

It asks questions. Answer:

| It asks | Answer |
| --- | --- |
| Do you want to log in to your Apple account? | **Yes**, then your Apple ID, password and the six-digit code on your Apple device |
| Generate a new Apple Distribution Certificate? | **Yes** |
| Generate a new Apple Provisioning Profile? | **Yes** |
| Would you like to set up Push Notifications? / Generate a new Apple Push Notifications service key? | **Yes** |

Expo keeps all of it. The build then runs on Expo's servers (20–40
minutes); the window can be closed, and **expo.dev → Builds** shows it.

### D. The app in App Store Connect

1. **appstoreconnect.apple.com → Apps → +  → New App.**
2. Platform **iOS**, name `Pechkas: Home Repairs`, primary language
   **English (U.S.)**, bundle ID **net.pechkas.app** (it is in the list
   after step C), SKU `pechkas-ios`, **Full Access**. **Create.**

### E. Send the build to TestFlight

Back in Command Prompt, in `pechkas-app-bidding\apps\mobile`:

```
npx eas-cli@latest submit --platform ios --latest
```

Sign in to Apple when asked, and say **Yes** when it offers to make an
**App Store Connect API Key** — Expo then sends future builds without your
password. Apple takes 10–30 minutes to process the build; it then appears
under **TestFlight**.

### F. Your friend tests it

1. **App Store Connect → TestFlight → External Testing → +**, a group called
   `Friends`, add the build, and add your friend's email.
2. Fill in **Test Information** (what to test: "Post a job, choose a
   technician, chat, look at the emergency screen without calling") and
   **Submit for Review**. Apple's beta review is usually a day.
3. Your friend installs **TestFlight** from the App Store and opens your
   invitation email. Until Twilio sends real codes, add a test number for
   them in Supabase, like your own.
4. Ask them to try: signing in; posting a job with a **voice note**, a
   **photo from the gallery** and one **from the camera**; adding the
   **map pin**; allowing **notifications**; **choosing** a technician (you,
   on your Android); the **chat**; the **emergency** screen (press **Pressed
   by mistake**, do not call); **rating**; and **Delete my account** last.
   Anything odd: a screenshot to you, and you send it to Claude.

### G. Submit for review

1. **App Store Connect → Pechkas → the 1.0 version page.** Fill everything
   from `docs/store/app-store.md`: screenshots from
   `docs/store/screenshots-iphone/`, text, URLs, copyright, App Review
   Information (the same reviewer numbers as Google's). Also **App
   Privacy**, **Age Rating** and **Pricing and Availability** — Pakistan
   only.
2. Under **Build**, choose the build your friend tested.
3. **Add for Review → Submit.** Apple usually answers in one to three days.
   If it rejects the app, copy Apple's whole message to Claude.

### H. Every update after this

**expo.dev → Builds → Build from GitHub**, as for Android, but
**Platform: iOS**, profile `production`, Environment **Production**, and
**EAS Submit on**. It reaches TestFlight on its own; then in App Store
Connect make a new version, choose the build and submit. If anything asks
for Apple credentials it does not have, do step C again from your computer.

---

## Run a database change (a "migration")

Each change is a file in `supabase/migrations/`, and **each file has a
number**: `001_foundations.sql`, `002_accounts_and_technicians.sql` … The
next change is always the next number. Run each **once**, **in order of
number**. All you need to remember is the last number you ran.

Running one twice does no harm — but if you ever re-run an older file, run
every later file again after it, in order, so the newest version of
everything is the one left in place.

1. Open **supabase.com** → project **pechkas-app-bidding** → **SQL Editor**
   → **New query**.
2. Open the migration file on GitHub
   (`zaibprops-code/pechkas-app-bidding` → `supabase/migrations/` → the file
   with the next number), press **Raw**, select everything and copy it.
3. Paste it into the SQL editor and press **Run**.
4. It should say **Success. No rows returned.** If it shows an error, stop
   and send the red text to Claude. Do not run the next file.

**To see which numbers you have run:** on GitHub open
`supabase/checks/1_which_migrations_ran.sql`, press **Raw**, copy it all,
paste it into the SQL editor and press **Run**. It only reads. You get one
line per number, with what that file does, and one of three answers:

- **ran on** a date: it has run.
- **NOT RUN — run this file**: run it. Lowest number first.
- **NOT RUN, but later numbers have run — do not run it alone**: stop and
  tell Claude that number. An old file run by itself puts old versions of
  things back over newer ones, and screens quietly stop working.

**If a file shows a red error:** stop, do not run the next one, and send
Claude the file's number and the red text (a screenshot is fine). Nothing
is half-done: each file either runs completely or changes nothing.

**Why several files seem to be about the same thing.** They are not
copies. Your database has already run the older file, so changing that
file afterwards would change nothing in your database. A fix or an
addition is therefore always a new file with the next number, and it
replaces only the part it changes. The project checks that no two files
are the same and that nothing in the database exists twice by accident.

The app says the same on your phone: **☰ → Settings**, the "Version …
details" line at the foot. If the database is behind it says up to which
number it has been run and which number it needs.

What each number does:

| Number | File | What it does |
| --- | --- | --- |
| 001 | `001_foundations.sql` | Locks the database; stores the settings |
| 002 | `002_accounts_and_technicians.sql` | Accounts, technician applications, the office list |
| 003 | `003_posting_a_job.sql` | Posting a job; the private store for voice notes, photos and videos |
| 004 | `004_bidding.sql` | Offers; the customer chooses a technician |
| 005 | `005_notifications.sql` | Notifications to phones |
| 006 | `006_who_else_hears.sql` | The words of every notification; who else is told; the clocks |
| 007 | `007_doing_the_job.sql` | Doing the job: on my way, the start code, photos, a new price, chat |
| 008 | `008_money_and_trust.sql` | Commission, the ledger, ratings, problems, emergency |
| 009 | `009_after_launch.sql` | Ask again, the repeat rate, the demand report, flags |
| 010 | `010_settings_and_blocks.sql` | Office settings; never send me this technician |
| 011 | `011_email_sign_in.sql` | Signing in with an email code |
| 012 | `012_what_has_run.sql` | Lets the app say whether the database is up to date |
| 013 | `013_english_only.sql` | Every notification in English |
| 014 | `014_declining_an_offer.sql` | Declining one offer (No thanks) |
| 015 | `015_two_modes.sql` | One account, customer mode and technician mode |
| 016 | `016_bigger_videos.sql` | Videos up to 50 MB |
| 017 | `017_update_and_pause.sql` | The two office switches: please update, paused |
| 018 | `018_days_profiles_again.sql` | The day of a job, the technician's profile, Book again |
| 019 | `019_offer_says_when.sql` | The customer picks the day; the technician says when he comes |
| 020 | `020_pay_pechkas.sql` | A technician says he has paid Pechkas |
| 021 | `021_when_nobody_offers.sql` | When nobody offers: raise the price, or the job closes by itself |
| 022 | `022_prices.sql` | What finished jobs really cost: the price ranges |
| 023 | `023_checks_and_guarantee.sql` | Is it working? before a job counts, and the guarantee |
| 024 | `024_guarantee_followups.sql` | The guarantee: an appeal before a charge; raising what Pechkas pays |
| 025 | `025_visit_fee.sql` | The visit fee |
| 026 | `026_cancellations.sql` | Cancellations, late arrivals and no-shows |
| 027 | `027_nobody_home.sql` | Nobody home |
| 028 | `028_arrival_by_location.sql` | Arrival checked by location |
| 029 | `029_reliability.sql` | A technician who cannot come; running late; find another |
| 030 | `030_visit_fee_report.sql` | Visit-fee totals for the office |
| 031 | `031_pay_by_date.sql` | Paying Pechkas by a date |
| 032 | `032_payment_disputes.sql` | A customer who does not pay the technician |
| 033 | `033_first_jobs.sql` | A new technician's first jobs: approval by rule |
| 034 | `034_quiz_questions.sql` | The quiz questions |
| 035 | `035_payments_count_at_once.sql` | A technician's payment counts at once |
| 036 | `036_launch_offers.sql` | Launch offers, and bringing a technician |
| 037 | `037_first_job_labour.sql` | First jobs: the price limit is on the work, not the parts |
| 038 | `038_repeat_window.sql` | The repeat rate looks back 12 months |
| 039 | `039_job_history.sql` | My jobs, Past: the list of finished jobs |
| 040 | `040_history_who_where.sql` | Past: finding a job by who came and where |
| 041 | `041_job_story.sql` | A finished job's own page: every step |
| 042 | `042_notifications_inbox.sql` | The notifications inbox |
| 043 | `043_settings_page.sql` | The numbers on the Settings page |
| 044 | `044_office_answers.sql` | Pechkas Support answers in the app |
| 045 | `045_in_the_app.sql` | Message Support: everything with Support is inside the app |
| 046 | `046_delete_account.sql` | Deleting an account |
| 047 | `047_fast_posting.sql` | Faster Post a job: anywhere in Islamabad, the lowest price |
| 048 | `048_jobs_near_him.sql` | Jobs near the technician, the widening search, Choose automatically |
| 049 | `049_google_minutes.sql` | Minutes from Google Maps, and his route |
| 050 | `050_late_from_minutes.sql` | Due by, from Google's minutes; jobs run 7am to 10pm |
| 051 | `051_as_the_mocks.sql` | Waiting, choosing and arriving, as the approved designs |
| 052 | `052_identity_before_first_job.sql` | The identity check before a technician's first job |
| 053 | `053_more_jobs.sql` | More jobs; Water tank |
| 054 | `054_more_jobs_two.sql` | More jobs; Sofa and carpet cleaning |
| 055 | `055_more_jobs_three.sql` | More plumbing, AC and solar jobs |
| 056 | `056_more_jobs_four.sql` | More home-appliance jobs |
| 057 | `057_cleaning_rooms.sql` | Cleaning: bathroom and kitchen |
| 058 | `058_painting_more.sql` | More painting jobs |
| 059 | `059_cctv_door.sql` | CCTV and door security jobs |
| 060 | `060_wifi_device.sql` | One more Wi-Fi job |
| 061 | `061_computer_more.sql` | More computer jobs |
| 062 | `062_mason_garden_welding.sql` | Masonry and tiles, Garden, Welding |
| 063 | `063_helper_jobs.sql` | Helper, booked by the hour |
| 064 | `064_shorter_job_names.sql` | Shorter names for seven jobs |
| 065 | `065_pechkas_support.sql` | Says Pechkas Support in every message |
| 066 | `066_support_chat.sql` | Support as a conversation, with photos and voice notes |
| 067 | `067_search_seconds.sql` | The search reaches all of Islamabad in 2 minutes 30 seconds |
| 068 | `068_viewing_now.sql` | How many technicians are viewing her job now |
| 069 | `069_night_jobs.sql` | Jobs posted at night go out at 7am |
| 070 | `070_coming_screens.sql` | Him coming: his payment number, and I'm coming to the door |
| 071 | `071_technician_start.sql` | A new technician's application, without sectors |
| 072 | `072_offer_sound.sql` | Ringing on the new-offer notification |
| 073 | `073_numbered_migrations.sql` | Gives the record of these files their numbers |
| 074 | `074_search_words.sql` | Search learns the words people use (switched off as built) |
| 075 | `075_place_search.sql` | The address search finds places by name, through Google |
| 076 | `076_job_hours.sql` | The hours jobs run can be changed in Settings |
| 077 | `077_any_job_hours.sql` | While testing: any job hours, also all day and all night |
| 078 | `078_cnic_checked_by_pechkas.sql` | You check a technician's CNIC yourself, from three photos (switched off as built) |
| 079 | `079_technician_photos.sql` | A technician is shown by his photo; nobody goes online without one |
| 080 | `080_offer_again.sql` | After No thanks a technician may offer again (three noes close the job to him) |
| 081 | `081_offer_seconds.sql` | An offer has 60 seconds once it is on the customer's screen; until she looks it waits as before |
| 082 | `082_pkr.sql` | Money is written PKR2,800, not Rs 2,800, in every notification and refusal |

## Where everything lives

| What | Where |
| --- | --- |
| The code | GitHub: `zaibprops-code/pechkas-app-bidding` |
| Builds and the signing key | expo.dev → fixmindss-team → Pechkas App (`pechkas-app`, ID `225cda33-cb96-4105-8927-ca3f8b9d314a`) → Builds / Credentials |
| The database | supabase.com → pechkas-app-bidding |
| Your admin login | Supabase → Authentication → Users (your email); the office list is the `staff` table |
| The admin panel | Vercel → pechkas-app-bidding (Root Directory `apps/admin`) |
| Words on the technician screens | `apps/mobile/src/words.ts` |
| Every word on the technician's screens | `apps/mobile/src/words.ts` |
| Words in the notifications | the `push_words` table, set in `supabase/migrations/006_who_else_hears.sql` and `…21000000_doing_the_job.sql` |
| Who owes what, and payments | Admin panel → **Money** (the ledger is the tables `ledger_txns` and `ledger_entries`; they refuse any edit) |
| Problems, claims, emergencies | Admin panel → **Problems** |
| The emergency numbers | `apps/mobile/src/emergency.ts` — change only on your say-so |
| The office phone number the app shows | `apps/mobile/src/office.ts` — the same as the website's; change both together |
| Notifications: Firebase | console.firebase.google.com → Pechkas (`net.pechkas.app`) |
| Notifications: what was sent | Supabase → Table Editor → `push_log` |
| Customers' voice notes, videos and photos | Supabase → Storage → `job-media` (private; opened from the admin panel) |
| App Store text, iPhone screenshots, App Privacy and age-rating answers | `docs/store/app-store.md`, `docs/store/screenshots-iphone/` |
| Apple account, TestFlight, App Store page | developer.apple.com and appstoreconnect.apple.com (your Apple ID) |
| Store text, graphics, screenshots, form answers | `docs/store/` (graphics made by `node scripts/make-store.mjs`) |
| The app's privacy policy and delete-account page | pechkas.net/app/privacy and /app/delete-account — `src/pages/app/` in the website repository |
| The approved design | https://claude.ai/artifact/42Sb6DBfcN9pP1kLnvBqBr |
| The full plan | `APP_BUILD_PROMPT.md` in `zaibprops-code/Pechkas` |
| Android keystore backup | Your private storage. **Never** GitHub, never a chat. |

## Things that must never happen

- A password, key or keystore pasted into a chat or committed to GitHub.
- Anything typed into the Supabase dashboard that is not also a migration
  file here — the next person setting this up would not have it.
- A CNIC number stored anywhere. Only the date you checked it.
