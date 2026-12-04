# Pechkas — business decisions

Every business decision about how Pechkas works, in one place: **what is
already decided** and **what is still open**. The app, the website and the
legal pages follow this list.

**How we use it**

1. Pick one open decision by its number (for example "let's do D10").
2. Claude explains it, with the options and a suggestion. You decide.
3. Claude builds it, then moves it to the decided list with the date.

A decided item can be reopened the same way: say its number (for example
"reopen A12").

Who decides:

- **You** — a business choice. Claude can suggest, but it is yours.
- **You + lawyer** — it is in the terms or the technician agreement, or it
  is about money owed or the law. A lawyer must read it before launch.
- **You check** — a fact only you can confirm (a phone number, a price).

_Last updated: 4 December 2026 (A179: the customer's screen while a technician is coming shows one thing per step and changes with each action; everything else is on a Job details page; no database file). Earlier the same day (A178: money is written PKR2,800, as inDrive writes it, never Rs, in the app, the office panel and everything the database says; database file 082). Earlier the same day (A177: the offer card says nothing the owner did not ask for: no time in figures on Choose, no "Each offer waits a short time", no door-photo line; no database file). Earlier the same day (A176: once an offer is on the customer's screen it has 60 seconds, counted on its Choose button; until she looks it waits as before; database file 081). Earlier the same day (A175: after No thanks a technician may offer again on that job, up to three noes, and the Choose button counts the offer's time; database file 080). Earlier the same day (A173: a customer waiting for offers sees the photos of the technicians who are looking at her job, not a letter; A174: a technician is always shown by his photo, and nobody goes online without one; database file 079). Earlier the same day (the SMS company is still open: Brevo costs the same as Twilio, and SendPK's short-code route, about Rs 4.80 a text, was looked at and can be used by the same function, not decided. A172: sign-in codes by SMS are being tried through Brevo, by Supabase's Send SMS Hook and a new server function `sms`; no database file and no new build. A169: while the app is being tested the hours jobs run can be any hours, also all day and all night, database file 077; the safe limits come back before the public launch). Before that, 3 December 2026 (A168: the hours jobs run are a setting in the office panel, Settings → Job hours, database file 076; A167: home's other kinds of work three in a row with big pictures, a short kind of work shows its jobs at once, a group of one job is the job itself, and no "8 jobs" line; and the standing rule that every design must still work with more kinds of work and more jobs). Earlier the same day (A166: the address search on the map step finds places by name through Google, inside Google's free amount). Earlier the same day (A164: what she types in Search is already her description, so the job she taps opens on the price; A165: Search learns the words people use, through a list in the office panel, switched off until the privacy page says so). Earlier the same day (A163: Search understands everyday words, spelling mistakes and Urdu words typed in English letters; the screens stay English). Earlier the same day (A162: phone codes by SMS now and WhatsApp later, with Google sign-in beside them; it replaces the phone part of A161, decided the same day; email through Resend later)). Before that, 30 November 2026 (D3 decided as A152: damage is the technician's to put right, reported by photo or voice through Something got damaged; Pechkas does not pay). Before that, 29 November 2026 (D2 split into seven steps, D2.1–D2.7, none decided yet). Before that, 28 November 2026 (D1 decided as A144, by the owner without a lawyer: the repair agreement is with the technician, who runs his own work; Pechkas introduces, approves by rule and stands behind the guarantee). Before that, 22 November 2026 (D20 decided as A107: Twilio SMS now, WhatsApp after Meta approves; D21 decided as A108: keep email sign-in, sent through Resend. Earlier the same day: D18 decided and built as A105: the repeat rate looks back 12 months; D19 decided as A106: Online stays the technician's own switch). Before that, 18 November 2026 (D37.1 decided and built: the numbers as A102, the price limit on the work as A104; D15 decided as A103). Before that, 17 November 2026 (D38 decided and built as A99–A101; A5 decided and built; A25 reworded to match D37). The same list as a map you can tap through:
https://claude.ai/artifact/YBZXKEJ1QUo39BNK4k8Ha4 (private to your account)._

---

## The standing rule (the owner, 13 November 2026)

Every decision below, open or decided, is held to this. An older decision
that still needs the owner or the office for a routine step is to be
reviewed against it.

- The app runs by its own logic and rules. The aim is that everyone is
  treated fairly and kept safe without a person deciding each case.
- The owner cannot be present anywhere. He cannot travel to watch a
  technician work, and he has no homes of friends or family to use.
- Keep the office out of routine steps too. A person is needed only for
  exceptions: a safety report, a dispute, an appeal.
- Whenever a design needs the owner or the office to do something, first
  look for a rule, a check in the app, the customer's confirmation or
  another technician's check that can do it instead. If a human step truly
  cannot be avoided, say so and explain why.
- Never promise on the website or in the app something the app cannot
  actually do.
- No calls. The owner cannot take or attend phone or video calls either,
  and no design may depend on a call with him. An exception he handles
  reaches him as a written item in the office panel, which he answers in
  his own time.

**The app comes first (the owner, 16 November 2026).** Building the app is
the only purpose. The website was built first, but it is now for marketing
only. Nothing in the app follows the website: every decision here is made
for the app on its own merits, and where the two disagree, the app is right
and the website is changed later to match. Website-only items (D23–D29,
D37.8) are marketing and do not block the app.

---

## Part 1 — Still open

### Before launch: the legal base (you + lawyer)

These sit under **[DECIDE WITH A LAWYER]** in the app's terms
(pechkas.net/app/terms) and the technician agreement
(pechkas.net/app/technician-agreement). D1, who the agreement is with, was
decided by the owner on 28 November 2026 (A144, below), without a lawyer:
the rest are now decided on that base.

#### D2. The business itself, step by step
- **The question:** Who owns Pechkas on paper, and what has to be
  registered, and when? Think of Pechkas as a shop: the app is the shop,
  the accounts (GitHub, Expo, Google Play Console, Supabase, email) are its
  keys, the name is the board over the door, earning money is the
  business, and a company is optional paperwork that protects the owner's
  own money.
- **Today:** Nothing registered. `[REGISTERED BUSINESS NAME AND ADDRESS]`
  is a blank on the terms, the technician agreement and the privacy page,
  and nothing breaks while it stays blank.
- **Talked through 28–29 November 2026: no company is needed now.** The
  owner asked for the steps to be listed so he decides them one at a time,
  as they are needed and affordable. Nothing below is decided yet.
  - **D2.1 Protect the keys:** two-step sign-in on every account. Free.
    Suggestion: now.
  - **D2.2 The free tax number (NTN)**, online on FBR's IRIS. Suggestion:
    when the first commission arrives, or a partner company asks.
  - **D2.3 Who the legal pages say runs Pechkas:** the owner as a person
    (free) or a company. Needed before the public launch.
  - **D2.4 The address on the legal pages:** home (free, public), a paid
    registered-office address, or blank until D2.3.
  - **D2.5 A trademark for "Pechkas"** with IPO Pakistan: only this
    protects the name. A fee. Suggestion: when there is some money.
  - **D2.6 A single-member company** (SECP, online): keeps a claim off the
    owner's own money; about Rs 7,000–8,000 in government fees to start
    (check SECP's fee calculator) plus a yearly accountant. Suggestion:
    when strangers use the app, commission comes in, or a partner asks.
  - **D2.7 Sales tax on Pechkas' fee:** not known; an accountant answers
    it once money comes in.
- **Who decides:** You, step by step; an accountant for D2.7.

#### D4. The limit of Pechkas' responsibility, and which law applies
- **The question:** What is the most Pechkas is ever responsible for? Which
  law applies (Pakistan), and where are disputes heard (Islamabad)?
- **Who decides:** You + lawyer.

#### D5. Guarantee charges to a technician
- **The question:**
  - May Pechkas add the cost of a replacement repair to what he owes?
  - Must he redo failed work without pay?
  - Is 7 days a fair time to appeal?
  - Is the office's decision on an appeal final, or does he have a
    further review?
- **Today:** Built the way you decided (A20–A23 below): never more than his
  labour, final only after 7 days or after the office upholds his appeal.
  The lawyer confirms it is allowed.
- **Who decides:** Lawyer (your rule is already set).

#### D6. Suspending a technician
- **The question:** How much notice does he get before he is suspended or
  removed? How does he ask for the decision to be looked at again?
- **Today:** The office can switch anybody off at once, and the agreement
  says "tells you why".
- **Who decides:** You + lawyer.

#### D7. Changing the terms
- **The question:** How much notice do customers and technicians get
  before new terms apply to them?
- **Who decides:** You + lawyer.

#### D8. The guarantee's edges
- **The question:**
  - Is work covered when the customer supplied the part herself?
  - Is there a top limit on what Pechkas owes under the guarantee?
- **Today:** A part the technician fitted is covered by the shop's
  warranty. Pechkas covers the labour to fit it again.
- **Who decides:** You + lawyer.

#### D9. The privacy page's blanks
- **The question:** Fill in five things, and have a lawyer read the
  privacy page, the delete-account page and the Play Store's Data safety
  answers:
  - which Supabase region the data lives in;
  - how many days a deletion request takes;
  - how long money records are kept (`[HOW LONG THE LAW REQUIRES]`);
  - how long photos from inside a customer's home are kept after she
    deletes her account;
  - the publish date.
- **Where to find the region:** Supabase → Project Settings → General →
  Region.
- **Who decides:** You check, then lawyer.

### Before launch: money and everyday rules (you)

#### D10. Cancelling — decided and built (A41–A46)
- **Your decision** (10 November 2026), with your answers to the audit's
  questions, is now in Part 2 as A41–A46.
- **Still open:**
  - **D10.5 Research, not a rule yet:** how Islamabad technicians handle a
    last-minute cancellation today. Ask three or four. Nothing changes until
    you decide.
  - **D10.6 Could late cancellations ever lead to a charge or a
    restriction?** Today they never do. You + lawyer; the app's terms carry
    a `[DECIDE WITH A LAWYER]` for it.

#### D11. A chosen technician who never comes — decided and built (A44, A45, A59–A65)
- **Your decision** (11 November 2026) is now in Part 2 as A59–A65.
  D11.1 is answered by A63 (a pause of new offers, never a charge) and
  D11.2 by A64 (no compensation at launch; service recovery instead).
- **Still open:**
  - **D11.3** Whether a pause needs notice first, and whether late
    withdrawals or no-shows may ever lead to more than a review and a pause.
    You + lawyer; the technician agreement carries a `[DECIDE WITH A
    LAWYER]` for it.
  - **D11.4** Whether "no compensation, service recovery instead" is enough
    under consumer law. You + lawyer; the app's terms carry a `[DECIDE WITH
    A LAWYER]` for it.

#### D12. The visit fee — decided and built (A36–A40)
- **Your decision** (9 November 2026), and your follow-up answers (10
  November: "go with your suggestions"), are now in Part 2 as A36–A40.
- **Still open:**
  - **D12.10 Is Rs 300 the right amount in 2026?** Ask three or four
    Islamabad technicians what they charge today for coming to check a fault,
    then set the fee near it in Settings. Watch how often customers say no
    at the door, and how many fees go unpaid or are questioned (the admin
    panel's Visit fees page shows both). The website's own note says
    Islamabad quotes Rs 500–1,000 for a diagnostic visit; that is the
    inspection fee, a different thing, but a useful anchor.
  - **D39** covers a different fee in each city.

#### D13. Commission on a visit fee — decided and built (A66, A67)
- **Your decision** (11 November 2026) is now in Part 2 as A66 and A67.
- **Still open:**
  - **D13.1** Look at it again **if the visit fee ever goes above Rs 300**,
    for example with a distance-based fee. Decide then from what technicians
    earn and what visits cost, not just because the fee went up.
  - **D13.2** A review **after 2–3 months of real jobs**: how often jobs
    stop with a visit fee, per technician, and what the Visit fees page's
    "At 10% (not charged)" column adds up to.

#### D14. Paying technicians what Pechkas owes them
- **The question:** After a guarantee repair, Pechkas can owe a technician
  money. How often is he paid (weekly, monthly, on request)? How
  (JazzCash, Easypaisa, bank)? Is there a smallest amount worth sending?
- **Today:** The office records each payment by hand in Money → "Pechkas
  owes these technicians". The agreement says
  `[DECIDE WITH A LAWYER: how and when the office pays you…]`.
- **Who decides:** You + lawyer.

#### D15. Where technicians pay Pechkas — decided 18 November 2026 (A103)
- Decided: a separate bank account with a Raast ID, used only for Pechkas,
  moving to a business account in Pechkas' name once D2 is done. See A103.
- **Where to put it:** Admin → Money → Where technicians pay.

#### D16. The lowest offer and the highest counter-offer
- **The question:**
  - Keep the lowest price a customer can offer at **Rs 1,000** (your
    published inspection fee)?
  - Keep the most a technician can ask at **2× the customer's price**?
- **Who decides:** You (confirm, or change). The office can change both
  later in Settings.

#### D17. Launch sectors
- **The question:** Are **F-11, E-11 and G-13** the right sectors to start
  in? They should be where your first approved technicians actually live
  and work.
- **Today:** Those three take jobs, the same as the website.
- **Who decides:** You.

#### D18. How long the repeat fee looks back — decided and built 22 November 2026 (A105)
- Decided: 12 months, measured from when she chooses him. See A105.

#### D19. Technicians who forget to go offline — decided 22 November 2026 (A106)
- Decided: nothing switches automatically. See A106.

### Before launch: reviews and ratings (you, one rule at a time)

#### D41. Reviews and ratings: the rules
- **The question:** How should customers rate technicians, and what should
  other customers see? The owner's master list (28 November 2026) has 65
  rules in 11 parts. We go through them in order, one at a time, and keep,
  change or remove each. **Nothing is built until each rule is decided.**
- **Why it matters:** a customer is letting a stranger into her home, so
  what other customers say about him matters more than on a ride app.
  Reviews must also be fair to him, keep her safe, run without the office
  reading each one (the standing rule), and be safe under Pakistani law.
- **Today:** stars (1 to 5) and optional words (up to 300 letters, no phone
  or CNIC numbers) after a finished job, within 14 days, hidden until both
  have rated or 48 hours after the job finished, never her name. His profile
  shows his average once he has 3 ratings, and his last five reviews. No
  compliments, replies or reporting.
- **Help from outside:** a native speaker for a list of rude words in Urdu
  and Roman Urdu (7.5, 7.7); the lawyer for the policies (11.4, with D1).
- **Who decides:** You. Start with 1.1.
- **The rules** (each with what the app does today):

  **1. Customer rating rules**

  - **1.1 Completed jobs only.** A customer can rate a technician only after
    an eligible job is completed. *Today:* She can rate a finished job
    (since the work check, that means she said it works or 24 hours
    passed) and also a job that stopped with a visit fee only, within 14
    days. To decide: should visit-fee-only jobs be rated?
  - **1.2 One rating per job.** A customer cannot submit multiple ratings
    for the same job. *Today:* Built: a second rating is refused.
  - **1.3 Star rating.** The customer can give the technician a rating from
    1 to 5 stars. *Today:* Built: 1 to 5 stars.
  - **1.4 Written review optional.** The customer can write a comment, but
    does not have to. *Today:* Built: up to 300 letters.
  - **1.5 Fixed compliments.** The customer can select predefined
    compliments, such as Polite, On time and Clean work. *Today:* Not
    built.
  - **1.6 No forced reviews.** A customer can submit stars without writing
    anything. *Today:* Built: stars alone are enough.
  - **1.7 No customer identity shown.** The technician and the public cannot
    see the customer’s name on a review. *Today:* Built: never her name,
    to him or to other customers.

  **2. Rating visibility rules**

  - **2.1 Hidden ratings.** Neither party can see the other’s rating before
    submitting their own. *Today:* Built: hidden until both have rated.
  - **2.2 Two-day deadline.** If both have not rated, the submitted rating
    becomes visible after 48 hours. *Today:* Built: but the 48 hours count
    from when the job finished, not from when she rated.
  - **2.3 Technician privacy.** The technician never sees the customer’s
    individual star rating. Only the office can access it. *Today:*
    Different today: once revealed, he sees each review’s stars and words
    with its date in “Your rating” (never her name). His rating of her is
    seen by the office only.
  - **2.4 Public average.** The technician’s profile shows his average
    customer rating. *Today:* Built: shown once he has 3 ratings; “New”
    until then (an office setting).
  - **2.5 Correct rating count.** Show the number of actual ratings, not the
    number of completed jobs. *Today:* Built: the profile counts ratings.
  - **2.6 Separate job count.** Show completed jobs separately from ratings
    received. *Today:* Built: jobs done is its own number.

  **3. Fixed compliments rules**

  - **3.1 Predefined options.** Customers select compliments instead of
    typing. Suggested: Arrived on time, Polite and respectful, Clean work,
    Fixed the problem first time, Fair price. *Today:* Not built.
  - **3.2 Multiple selections.** Customers can select more than one
    compliment. *Today:* Not built.
  - **3.3 Public compliment counts.** The profile shows how many customers
    selected each compliment. *Today:* Not built.
  - **3.4 No invented compliments.** Only compliments actually selected by
    customers are counted. *Today:* Not built. Already the app’s rule for
    every number: nothing is invented.

  **4. Written review rules**

  - **4.1 Public reviews.** Written reviews can appear on the technician’s
    public profile. *Today:* Built: his last five reviews, to a customer
    he has offered for.
  - **4.2 Five-review threshold.** Individual reviews stay hidden until he
    has five eligible written reviews. *Today:* Not built: reviews show
    from the first one.
  - **4.3 Anonymous reviews.** Never show the customer’s name, phone number
    or identity. *Today:* Built: never her name or number.
  - **4.4 Month only.** Show the month and year, not the exact date or job
    date. *Today:* Built: month only for customers. He sees the date (see
    2.3).
  - **4.5 Newest review.** The profile shows the newest eligible public
    review. *Today:* In the quick-glance profile mock, waiting for your
    yes.
  - **4.6 See all reviews.** Customers can open a separate page with all
    eligible public reviews. *Today:* Not built: the last five only.
  - **4.7 Natural language.** Allow English, Urdu and Roman Urdu. *Today:*
    Built: she can type any words. The app itself speaks English.
  - **4.8 Optional comments.** Customers are not forced to write a review.
    *Today:* Built: the same as 1.4 and 1.6.

  **5. Technician reply rules**

  - **5.1 Public reply.** Technicians can respond to customer reviews.
    *Today:* Not built.
  - **5.2 Five-review threshold.** Replies open only after the same five-
    review threshold. *Today:* Not built.
  - **5.3 One reply per review.** A technician gets one public reply to each
    review. *Today:* Not built.
  - **5.4 No personal information.** Replies cannot contain her phone
    number, address or identifying details. *Today:* Not built.
  - **5.5 Reply visibility.** Replies appear under their reviews. *Today:*
    Not built.

  **6. Reporting and complaints rules**

  - **6.1 Technician reporting.** Technicians can report unfair or abusive
    reviews. *Today:* Not built. Today he can only write to the office in
    general.
  - **6.2 Customer reporting.** Customers can report inappropriate
    technician replies. *Today:* Not built.
  - **6.3 Office investigation.** The office receives reported cases and
    looks into them. *Today:* Not built. The office’s Problems page is
    where it would go.
  - **6.4 Written decision.** The office records its decision inside
    Pechkas. *Today:* The way the office already answers everything: in
    writing, in the app.
  - **6.5 No automatic removal.** A reported review stays visible until the
    office decides, unless the automatic privacy filter hides it. *Today:*
    Not built.
  - **6.6 Reporting reasons.** People choose a reason when they report.
    *Today:* Not built.

  **7. Automatic content protection rules**

  - **7.1 Block phone numbers.** No phone numbers in reviews and replies.
    *Today:* Built: Pakistani mobile numbers are refused. Landlines and
    numbers broken up with words are not caught.
  - **7.2 Block CNIC numbers.** No CNIC numbers. *Today:* Built: refused.
  - **7.3 Block addresses.** Detect house numbers, street addresses and
    other location details. *Today:* Not built. Hard to do reliably:
    “House 12, Street 4” must be caught, “fixed 12 lights” must not.
  - **7.4 Block external links.** No links. *Today:* Not built.
  - **7.5 Inappropriate language.** Detect abusive language where possible.
    *Today:* Not built. A list of rude words needs a native speaker for
    Urdu and Roman Urdu.
  - **7.6 Privacy filter.** Automatically hide content with detected
    personal information. *Today:* Different today: such words are refused
    when she sends them, so she changes them and nothing needs hiding
    later. To decide: refuse at sending, or save and hide.
  - **7.7 Roman Urdu support.** Filters handle common Roman Urdu spellings,
    not just English words. *Today:* Not built.

  **8. Technician profile rules**

  - **8.1 Average rating.** Show his average star rating. *Today:* Built:
    see 2.4.
  - **8.2 Rating count.** Show how many customers actually rated him.
    *Today:* Built:
  - **8.3 Completed jobs.** Show completed jobs separately. *Today:* Built:
  - **8.4 Trade experience.** Show his years in his trade. *Today:* Built:
    the years he wrote on his application.
  - **8.5 Pechkas membership.** Show when he joined Pechkas, separately.
    *Today:* Built (“On Pechkas since”), but left out of the quick-glance
    mock.
  - **8.6 Compliment summary.** Show the most often selected compliments.
    *Today:* Not built (needs section 3).
  - **8.7 Latest review.** Show the newest eligible public review. *Today:*
    In the quick-glance mock (see 4.5).
  - **8.8 All reviews.** A way to the full list of eligible public reviews.
    *Today:* Not built (see 4.6).

  **9. Office and administration rules**

  - **9.1 No routine approval.** The office does not approve every review.
    *Today:* Built: nobody approves reviews.
  - **9.2 Report-based involvement.** The office looks only at reported
    content. *Today:* Not built (needs section 6).
  - **9.3 Restricted rating access.** Only authorised office staff can see
    individual ratings. *Today:* Built: nobody reads ratings directly; the
    app’s own functions decide who sees what, and every office function
    checks the staff member again.
  - **9.4 Decision records.** Every moderation decision is recorded.
    *Today:* Not built for reviews. The app records every other office
    decision this way.
  - **9.5 Review history.** Keep the original reviews, replies, reports and
    decisions. *Today:* Not built. A review cannot be edited today, so the
    original is the only version.

  **10. Eligibility and anti-fraud rules**

  - **10.1 Genuine Pechkas job.** Feedback must belong to a real Pechkas
    job. *Today:* Built:
  - **10.2 Customer confirmation.** The work is confirmed by her, or passes
    the 24-hour check. *Today:* Built for finished jobs. A visit-fee-only
    job can be rated too (see 1.1).
  - **10.3 Commission charged.** Pechkas must have charged its commission.
    *Today:* Different today: not required. This rule would also stop
    ratings on visit-fee-only jobs and free guarantee repairs, which carry
    no commission. To decide: commission recorded, or paid by him?
  - **10.4 No duplicate reviews.** One review per eligible job. *Today:*
    Built: see 1.2.
  - **10.5 No manual fake ratings.** Ratings come only from the customer
    account the job belongs to. *Today:* Built:

  **11. Legal and policy rules**

  - **11.1 Review policy.** The terms say reviews are customers’ own
    opinions and experiences. *Today:* Not written. The privacy page
    already says review words can be shown to other customers.
  - **11.2 Moderation policy.** Explain when Pechkas can hide or remove
    content. *Today:* Not written.
  - **11.3 User reporting policy.** Explain how customers and technicians
    report content. *Today:* Not written.
  - **11.4 Legal review.** A Pakistani lawyer reviews the policies before
    public written reviews launch. *Today:* Open, for the same lawyer
    meeting as D1.

### Before launch: new kinds of work (you, then the lawyer)

#### D42. Helper jobs — rules decided 28 November 2026 (A135); two lawyer questions open

The general mazdoor (lifting, moving furniture, carrying things up the
stairs, loading a vehicle, clearing a storeroom or roof to the street).
Decided and built: priced by time, one man per job, "Did he do the work?"
with no guarantee (A135). Still open:

- **D42.4 Something breaks.** If he drops her cupboard, who pays? With D3,
  for the lawyer.
- **D42.5 Injury.** He lifts heavy things on stairs and has no insurance.
  For the lawyer.

Digging, rubble removal and building sites stay out (a team, a truck,
days).

#### D43. Welding safety rules

Welding was built with no job marked risky (A134), so welders can start.
To decide later: which welding jobs should carry extra rules (electric
shock, fire, eye injury), and how a first welder can be checked when no
other welder exists yet (for example a checker from Electrician, or
risky work opening only after a set number of clean welding jobs).

### Before launch: signing in (you, then setup steps)

#### D20. Who sends the sign-in codes by SMS — decided 22 November 2026 (A107)
- Decided: Twilio SMS now; WhatsApp through Twilio once Meta approves the
  business. See A107. Set-up: OWNER.md, "Real sign-in codes: Twilio SMS".
- **3 December 2026:** A161 put WhatsApp first; A162, the same day, put
  it back: SMS now, WhatsApp later, with Google sign-in beside them.
- **4 December 2026 (A172):** the SMS company being tried is Brevo, not
  Twilio. Set-up: OWNER.md, "Real sign-in codes: Brevo SMS". **Brevo's
  price, seen the same day on its own page: 43.2 credits for one SMS to
  Pakistan, $4.71 for ten, about $0.47 a code, the same as Twilio.** The
  owner called it very expensive and has bought nothing. Which company
  sends the codes is open again: his to choose.
- **SendPK, a Pakistani company, looked at the same day (not decided, nothing paid):** it told the owner on WhatsApp that sign-in codes go from its shared short number 8584 at Rs 4.80 a text, the smallest pack Rs 10,000 for 2,083 texts. Its own price page asks, before that route is switched on, for his ID card, an NTN, its legal agreement and an OTP authorization form on a stamped letterhead, and the app's store link, and says the route is for Pakistani companies only. The same function can send through it (`sendpk`, built and tested, never tried with a real account). Steps and what to ask SendPK first: OWNER.md, "Real sign-in codes: SendPK short code". The owner has no NTN yet, so this route waits.

#### D21. Email codes — decided 22 November 2026 (A108)
- Decided: keep email sign-in, sent through Resend from pechkas.net. See
  A108. Set-up: OWNER.md, "Sending email codes through Resend".
- **Postponed 3 December 2026 (A161):** Resend is connected later; Google
  sign-in comes first.

#### D22. iPhone sign-in
- **The question:** Before the iPhone version, build "Sign in with Apple"?
  Apple requires it next to Google's button. The other choice is to keep
  iPhone users on phone and email only.
- **Today:** The Google button shows on Android only.
- **Who decides:** You.

### The website: marketing, not the app (you, or you check)

These are about the website only. Since 16 November 2026 the website is
marketing, so none of them blocks the app.

#### D23. Painting prices
- **The question:** Price the two painting jobs per room, or mark them
  "Inspection first"? Islamabad usually quotes painting per square foot.
- **Today:** `[PRICE]` on both, and painting is hidden.
- **Who decides:** You.

#### D24. Plan and check-up prices
- **The question:** Prices for:
  - the Landlord plan (per property, per month);
  - the Office and guesthouse plan;
  - the Move-out check, the Move-in check, and both together.
- **Today:** `[PRICE]` on all five.
- **Who decides:** You.

#### D25. Customers paying from abroad
- **The question:** How do overseas Pakistanis pay for work at their
  family's home?
- **Today:** `[OVERSEAS PAYMENT METHODS]` on /from-abroad.
- **Who decides:** You.

#### D26. The gas emergency number
- **The question:** The gas company's emergency line, for the gas-smell
  safety guide.
- **Today:** `[GAS EMERGENCY NUMBER]`. **A wrong number here is dangerous.**
  Ring it yourself before it goes in.
- **Who decides:** You check.

#### D27. The About page
- **The question:** Your story: where you grew up, what you did before,
  the repair that made you start Pechkas, why the name. Plus a photograph.
- **Today:** Gaps, on purpose. Claude will never write these for you.
- **Who decides:** You write them.

#### D28. Real technicians on /team
- **The question:** Replace the two example technicians with real ones.
  For each one: the date his CNIC was checked, and his permission to use
  his photograph.
- **Who decides:** You.

#### D29. The Google review link
- **The question:** Your Google Business Profile's review link, so receipts
  can ask for a review.
- **Today:** Empty, so the review button is left out.
- **Who decides:** You check.

### After launch: tune with real data (you, in a month or two)

These all have a working value today. They are guesses until real jobs
show whether they are right.

#### D30. Flag limits
- **The question:** Are the fraud-flag limits catching the right people?
  See Admin → Flags. Each limit can be changed there in Settings.
- **Today:**

  | Flag | Limit |
  | --- | --- |
  | His late arrivals (more than 15 minutes after he was due) | 3 |
  | His confirmed no-shows | 1 |
  | His own "nobody home" reports | 3 |
  | Wrong start codes on his jobs | 5 |
  | 1–2 star ratings | 3 |
  | Problems reported about somebody | 2 |
  | Jobs for one customer | 4 |
  | A customer's late cancellations | 3 |
  | Office-confirmed "nobody home" for a customer | 3 |
  | Refused new prices | 30% of his jobs, once he has 3 |
  | Asked a new price | 50% of his jobs, once he has 3 |
  | Parts-heavy jobs (parts ≥ 60% of the price) | 2 |
  | Blocked by customers | 2 |
  | Price for the work 50% above the usual range | 3 |
  | Jobs mostly closed by the clock, not the customer | 3, and half his jobs |
  | Guarantee claims | 2 in 60 days; 3 in 90 days = review his approval |
  | Customer found wrong about "not finished" | 2 |

- **Who decides:** You.

#### D31. Price guidance
- **The question:**
  - Keep showing technicians the usual price range when they make an
    offer?
  - Keep needing 10 finished jobs of a kind, over 90 days, before a range
    is shown?
- **Today:** Ranges are shown to technicians. If their quotes start
  bunching at the middle, switch it off in Settings.
- **Who decides:** You.

#### D32. Small limits
- **The question:** Confirm or change each of these:
  - an offer stays open for 10 minutes;
  - a job a customer asks a particular technician for is his alone for
    10 minutes;
  - a customer may have 5 jobs open and post 10 a day;
  - a customer may raise her price 3 times (+Rs 200 / 500 / 1,000);
  - she is told "no offers yet" after 20 minutes for today, 3 hours for a
    later day;
  - ratings may be given for 14 days;
  - stars are shown after 3 ratings;
  - a start code locks after 5 wrong tries.
- **Who decides:** You.

#### D33. The guarantee reserve
- **The question:** Is 20% of each commission enough to pay for guarantee
  repairs, now that the office can raise a replacement's limit up to 3×?
- **Today:** 20%. When the reserve is empty, Pechkas pays from its own
  money. The office page shows the balance.
- **Who decides:** You, once there are a few months of claims.

#### D40. When a late technician becomes a possible no-show
- **The question:** Two new numbers came with A116 (built 25 November
  2026). Confirm or change them:
  - a chosen technician who has **not arrived 60 minutes after the time he
    was due** is a possible no-show: she, he and the office are told, and
    she may cancel free or find another;
  - when Google Maps gave **no minutes** for him (no key yet, or no
    answer), he is **due 60 minutes** after she chose him.
- **Today:** 60 and 60, chosen by Claude, not by you. Both are in Admin →
  Settings (30 to 180 minutes). The 15 minutes for "late" is yours (A116)
  and locked, because the terms say it.
- **Who decides:** You.

#### D44. Urgent jobs after 10pm, as a trial
- **The question:** Should Pechkas let urgent jobs (water pouring, no
  power, locked out) go out at night, until 11pm or later, to a few
  willing technicians?
- **Today:** No. Jobs run 7am to 10pm; a job posted from 9pm goes out at
  7am (A149), and the price step shows what to do now and the numbers
  1122 and 16. Technicians may offer at night for the morning (A150).
- **What decides it:** Admin → Demand → "Jobs posted at night". If
  "cancelled before 7am" grows, customers could not wait: that is the
  proof night jobs are needed. A trial would need its own safety rules
  (a visit at night), its own price and willing technicians.
- **Who decides:** You, after a month or two of real numbers.

### Growing: a second city (you, after launch)

#### D39. Opening a second city
- **The question:** What has to change before Pechkas takes jobs outside
  Islamabad? Prices, incomes and technicians' going rates differ by city
  (the owner's question, 10 November 2026).
- **Today:** Islamabad only: one visit fee, one lowest offer, one list of
  usual prices, all Islamabad's, and Islamabad sectors.
- **Follow-up questions:** D39.1 a visit fee per city; D39.2 usual prices
  per city, and price ranges counted per city; D39.3 the lowest offer per
  city; D39.4 each city's own areas, opened only with a checked technician
  there; D39.5 the same commission everywhere, or lower to start; D39.6 who
  checks technicians in that city.
- **Who decides:** You, before a second city.

### Found on a second pass: no rule yet (you)

These came up when the app was checked for situations nobody has decided.
Each one happens in real life; today the office handles it by hand.

#### D34. Nobody home — decided and built (A47–A52)
- **Your decision** (11 November 2026) is now in Part 2 as A47–A52.
- **Still open:**
  - **D34.6 Should Pechkas ever pay a technician for a visit where nobody
    was home?** Not at launch. The admin panel's Cancellations page now
    keeps every such visit, with the job's visit fee as a reference, so you
    can decide from real numbers. You + lawyer.
  - **D34.8 The street test**: the 100 m radius and 50 m accuracy are
    starting guesses. Walk the checklist in `docs/OWNER.md` (houses, shops,
    upper-floor flats, poor reception) on real Android phones, then set the
    two numbers in Settings → Location checks from what you saw.
  - **D34.7 "Come back later"**: moving a visit to another window instead
    of cancelling and posting again. Postponed by you; not built.

#### D35. A customer who does not pay the technician — decided and built (A76–A84)
- **Your decision** (12 November 2026) is now in Part 2 as A76–A84.
- **Still open, for you and a lawyer** (each is a `[DECIDE WITH A LAWYER]`
  on the terms, the technician agreement or the privacy page):
  - **D35.1** Whether Pechkas may restrict a customer's access because of
    a debt to a technician, what notice it must give, and how she can
    challenge it.
  - **D35.2** Recording that she owes: how accurate it must be, how long
    it is kept, and how she has it corrected.
  - **D35.3** Who may chase the money, and whether her details may be
    passed to anybody to do so (linked to D1).
  - **D35.4** Holding the commission and charging it only on money
    received, against the rest of the technician agreement.
  - **D35.5** The guarantee on a job that was not paid in full.

#### D36. A due date for paying Pechkas — decided and built (A68–A75)
- **Your decision** (11 November 2026) is now in Part 2 as A68–A75.
- **Still open:**
  - **D36.4** Whether stopping new offers for an overdue fee needs notice
    beyond the reminders. You + lawyer; the technician agreement carries a
    `[DECIDE WITH A LAWYER]` for it.

#### D37. A new technician's first jobs — decided and built (A85–A98)
- **Your decision** (13 November 2026, after the watched-trial plan was
  withdrawn) is now in Part 2 as A85–A98.
- **Still open:**
  - **D37.1 The numbers — decided 18 November 2026 (A102, A104).** The
    price limit is Rs 5,000 on the work, not parts (A104, built).
  - **D37.2 The identity service — decided 4 December 2026 (A170): Didit,
    card and live face, the inDrive way; and the same day (A171): until
    there is a budget for it, Pechkas checks the CNIC itself, from three
    photos.** Both are built; Didit stays off. **Open with A171 (you +
    lawyer):** the privacy page, the technician agreement and the
    delete-account page must say Pechkas keeps the photos of the card, who
    can open them, and for how long after a technician leaves (today: they
    are removed once his account is deleted); and whether the welcome
    page's word "Verified" is right for a check done by hand. For Didit,
    later, what is left is the owner's: open the Didit account and follow "The identity
    check" in `docs/OWNER.md`; **choose how long Didit keeps a card** (1
    month to 10 years; a free account starts at 1 year); have the privacy
    page and technician agreement changed, which still say "NADRA" (they
    live in the website's repository); and one question nobody has
    answered yet: **when a technician deletes his account, Pechkas' copy of
    Didit's reference is deleted with it** (the privacy page promises
    that), so his card can then be found at Didit only by a date or a
    name. Keeping the reference for a time after deletion is a privacy and
    law question. **You + lawyer.**
  - **D37.3 The Urdu.** Every quiz question is a draft; a native speaker
    checks it before the rules quiz is switched on. **You check.**
  - **D37.4 The safety quizzes.** Drafted for AC, Electrician, Plumber, Solar
    and Home appliances, and switched off. A qualified electrician, gas
    fitter or AC technician checks each before it goes on. Until then risky
    work cannot be unlocked by anyone, because the checked safety quiz is
    part of the bar. **You arrange, by email.**
  - **D37.5 Safety quizzes for CCTV, Wi-Fi, computers, carpentry and
    painting.** None drafted: those trades have no risky job types. Say if
    you want them. **You.**
  - **D37.6 The lawyer's questions** (each a `[DECIDE WITH A LAWYER]` on the
    agreement, the terms or the privacy page): keeping and showing a photo
    used to identify a person; checking identity against NADRA's records
    through another company; decisions made by rule about who may take jobs,
    and their review; what a checker is responsible for. **You + lawyer.**
  - **D37.7 UPS and inverter** needs its own job types and price list later
    (fix a). Until then all UPS work is "Something else", risky, and open
    only to a technician whose risky Electrician work is open. **You.**
  - **D37.8 The website's own booking pages** still say every Pechkas
    technician "has had his CNIC checked" in person, wears a uniform, and
    that "we call you before he reaches your gate" (the home page's trust
    points, the FAQ, /team). Those describe WhatsApp bookings, not the app,
    and were left alone; under the standing rule (no visits, no calls), say
    whether they are still true. **You.**
- **Next routine step to remove (the owner, 13 November 2026):** A5, the
  office confirming every "I have paid". **Done 17 November 2026** (the
  new A5): a payment counts at once and is final for first jobs after 3
  days, so a good first job no longer waits for the office.

#### D38. Launch offers — decided and built (A99–A101)
- **Your decision** (17 November 2026) is in Part 2 as A99–A101: a launch
  rate that belongs to each technician, a credit for bringing in another
  technician, and no customer discount. Built on 17 November 2026, in
  edition 8. The Urdu of the "Tell a technician" message is a draft: a
  native speaker checks it, and decides how Pechkas is spelled, before
  the app is public.
- **Still open:**
  - **D38.1 The cut-off date.** Only technicians who apply before it get
    the launch rate. You give it once the public launch date is known;
    until then it is "not set" and the offer is off. **You.**
  - **D38.3 The Urdu of the "Tell a technician" message.** A native
    speaker checks it and decides how Pechkas is spelled in Urdu; that
    spelling is then used everywhere. **You check.**
  - **D38.2 The agreement's wording** for A99 and A100, marked
    `[DECIDE WITH A LAWYER]`, for the same review as D1. **You + lawyer.**

---

## Part 2 — Already decided

What the app and the website do today. Reopen any item by its number.

### Money

| # | Decision |
| --- | --- |
| A1 | **Commission is 10% of the labour only**: the agreed price minus parts with a shop receipt, rounded down so odd paisa stay with the technician. |
| A2 | **7% instead of 10%** when the same customer and technician have done a job together before, finished in the 12 months before she chose him (A105). |
| A3 | **Credit limit Rs 3,000.** Once a technician owes more, his new offers stop until he pays. He is told once. |
| A4 | **Pechkas holds nobody's money** in version 1. The customer pays the technician directly (cash, JazzCash, Easypaisa). There is no wallet and no escrow. A wallet would need a lawyer first. |
| A5 | **Decided and built 17 November 2026** (replaces "nothing counts until the office presses Confirm"). **A technician's "I have paid" counts at once**: what he owes drops as soon as he sends the amount, how he paid (JazzCash, Easypaisa or bank), the transaction number and a screenshot. **Each transaction number can be used only once.** Nothing in the app or its wording calls a payment "verified". **For counting first (trial) jobs, a payment is final after 3 calendar days** (no holiday list). **No office notice per payment**: the Money page keeps "Payments to check" (amount, transaction number, days left of the 30, oldest first), and the office is told at most once a day ("5 payments to check"). **For 30 days after the claim, the office may press "Not received" or "Received less: Rs ___"**: a ledger reversal puts back only the missing amount, nothing is edited, and he gets a flag. A trial job that counted on that money goes back to waiting, and its trade back to trial if that job approved it; jobs in progress go on; once he pays the missing amount and that payment is final, the job counts again. **A second "Not received" or "Received less" within 90 days pauses his new offers by rule, until the office lifts it**; jobs he has go on, he appeals in writing, and an appeal unanswered for 3 days is shown as a reminder under Exceptions. Payments sent before this stay under the old rule (the office confirms them). Built so that a payment company's own confirmation can plug in later. Cash given in person is still recorded by the office. Part of edition 8: one migration and one build together. |
| A6 | **20% of every commission goes to the guarantee reserve.** When it is empty, Pechkas still pays. |
| A7 | Prices are whole rupees. The − and + buttons move a price by **Rs 50**. |
| A8 | No price agreed means **"no price yet"**, never Rs 0. Pechkas never invents a price, rating, review or number. |

### Jobs and prices

| # | Decision |
| --- | --- |
| A9 | **The customer names her price.** Technicians accept it or ask for more, up to 2× (D16). The lowest offer is Rs 1,000 (D16). |
| A10 | **The customer picks the day; the technician says the two hours** he will arrive in. Everything runs on Pakistan's clock. |
| A11 | **Only live sectors take jobs** (F-11, E-11, G-13 — D17). The **map pin is required**. |
| A12 | **No offers yet:** after 20 minutes (today) or 3 hours (a later day), she may raise her price by +Rs 200 / 500 / 1,000 (3 times at most), choose another day, or keep waiting. A job nobody took closes at 8pm on its day. The office is not told about ordinary jobs. |
| A13 | **Pechkas keeps what every finished job went for**, with no names or addresses, and shows the usual range once there are 10 jobs of that kind in 90 days. |
| A14 | **A new price at the door is a request.** It needs a reason and a photo. If she declines, she pays only the visit fee. |
| A15 | **The visit fee is Rs 300 to Rs 1,000**, the petrol for the trip. A flat Rs 300 until distance can be measured (D12). No commission on it (D13). |
| A16 | Replaced by A41 on 10 November 2026: she can now cancel free at the door too, until she gives him the start code. |

### Checking the work, and the guarantee

| # | Decision |
| --- | --- |
| A17 | **"Work finished" does not close a job.** It counts as done only when she taps **Yes, it works**, or after 24 hours with reminders. Only then do the commission and the guarantee start. |
| A18 | **"Not finished yet"** needs one of four reasons and may carry a photo. He can answer and fix it. **The second time, the office decides**: finished, visit fee only, or he goes back. |
| A19 | **The guarantee is 30 days on repairs and installations, 7 days on services** (cleaning, servicing, top-ups). The same on the website and in the app. |
| A20 | **A claim needs words and a photo or video** (no voice notes). He has **24 hours** to answer and must come back **within 48 hours**. |
| A21 | **If he ignores the claim, misses the visit, or refuses and the office rules against him**: his new offers stop, and another technician does the repair, paid by Pechkas. **He is charged no more than his own labour, and never for parts.** |
| A22 | **The replacement technician is paid first off what he owes Pechkas.** Anything left over, Pechkas owes him. |
| A23 | **A charge is final only after 7 days without an appeal**, or after the office keeps it on appeal. Cancelled on appeal means it is never added. Once added it is ordinary debt, and the Rs 3,000 limit applies. |
| A24 | **Raise the limit**: if nobody offers on a replacement, only the office can raise what Pechkas pays, up to 3× the first figure. The extra is Pechkas' cost. **The customer never pays for a guarantee repair.** |

### The visit fee (decided 9–10 November 2026)

| # | Decision |
| --- | --- |
| A36 | **A flat visit fee of Rs 300**, set by the office in Settings, fixed on a job when the customer chooses the technician. **He keeps all of it**; Pechkas takes no commission. No distance, GPS or petrol price. One fee for every trade and for Islamabad (D12.11, D12.12). |
| A37 | **Owed only after a real visit:** he gave the start code, looked, asked a new price with a reason and a photo, and she declined it. Never when the repair goes ahead, he did not arrive, it is a guarantee visit (Pechkas pays), or the office finds the failure was his. Some work done before the bigger fault is still Rs 300; real work is a smaller new price she approves (D12.1, D12.9). |
| A38 | **Shown before she chooses** (Post a job and above the offers) **and before he offers**, never only in the terms. The website says the same rule (D12.8). |
| A39 | **He says paid or not paid; she can disagree once within 24 hours, or say she paid.** While a fee is unpaid she cannot post a new job. The office decides every disagreement, with a reason, and may have Pechkas pay him an unpaid fee; she then settles with Pechkas before posting again. A fee waived after she paid goes back to her: from him, or from Pechkas and added to what he owes (D12.3, D12.4, D12.5). |
| A40 | **The office's "not finished" decision has two outcomes:** not his fault, visit fee owed; his fault, no fee. **A new price on a guarantee repair is answered by the office**, never the customer (D12.2, D12.7). |

### Cancellations, late arrivals and no-shows (decided 10 November 2026)

| # | Decision |
| --- | --- |
| A41 | **Cancelling is always free for the customer**, until she gives him the start code, **at the door too** ("I no longer need this service"). After the code, she calls the office, and the office can stop the job **without a visit fee**. **A cancellation never creates a visit fee**: D10 stays separate from D12. |
| A42 | **One category for each cancellation, worked out by the database on its own clock**, in this order, so none counts against both people: office; before anybody was chosen; potential no-show; technician late; **late** (at the door, within 2 hours of his window, or after an "On my way" tapped no more than 3 hours before it); normal. Cancellations from before these rules are kept as they were, marked "before the rules", and counted nowhere. |
| A43 | **She picks a reason** — I fixed the problem myself, Someone else fixed the problem, My plans changed, The technician is late, I found a better price, I no longer need the service, Other — and may add words. The office says whom it is cancelling for. |
| A44 | **A late arrival** is "Arrived" more than 30 minutes after his window starts, or her cancelling because he had not come by then. **A potential no-show** is no "Arrived" 30 minutes after his window ends: she, he and the office are told, and she may cancel free or keep waiting. It counts only once the office has confirmed it. |
| A45 | **Reviews, never penalties.** A customer with 3 late cancellations in 60 days, or a technician with 3 late arrivals or 1 confirmed no-show in 60 days, is put in front of the office. The old "5 cancellations" and "cancelled after he was chosen" flags are retired. Nothing suspends, blocks or charges anybody. He sees his record in My account and can dispute any of it; the office confirms or dismisses each with a note he reads. |
| A46 | **Only a potential no-show, or his dispute, reaches the office's phone at once**; other cancellations wait on the admin panel's Cancellations page. The website and the app's terms say the same rule, and the lawyer markers stay. |

### Nobody home (decided 11 November 2026)

| # | Decision |
| --- | --- |
| A47 | **A "nobody home" report protects the technician without blaming the customer.** It is an allegation, not a finding: submitted (awaiting review), disputed, then confirmed or rejected by the office. |
| A48 | **When he may ask:** after tapping Arrived, once his window has started, and 15 minutes after the later of the two. The customer is notified and has **10 minutes**; **"I'm coming" gives her 10 more**, once. Only then can he report it. *Revised 11 November 2026 (A53–A58): the proof is now his GPS location first, with a photo required only when the location check fails, plus the database's timestamps and the notifications sent. The earlier "No GPS" rule is replaced.* |
| A49 | **No money moves:** nothing is charged to the customer and nothing is paid to the technician. The job is cancelled, never stopped, so it can never create a visit fee (D12) or a debt. Every such visit is kept separately as an **uncompensated visit**, with the job's visit fee as a reference only, to decide later whether Pechkas should pay for them. |
| A50 | **What counts:** only **3 office-confirmed** "nobody home" reports in 60 days ask the office to review a customer; never one where the technician arrived more than 30 minutes after his window began. **3 "nobody home" reports by one technician** in 60 days ask the office to look into him, never a suspension. A **disputed** report counts against nobody until the office decides. |
| A51 | **"Guard refused entry"** is its own reason and label. He can ask as soon as his window has started (she can ring her guard). It counts against neither of them. |
| A52 | **The customer may say "I was home"** within 24 hours; it goes to the office. D34 sits beside D10 (its own cancellation label, never a late cancellation) and D12 (never a visit fee) without changing their rules. **Rescheduling is not part of it** (D34.7). |

### Arrival checked by location (decided 11 November 2026, revising D34)

| # | Decision |
| --- | --- |
| A53 | **GPS-first arrival verification**, built as **one shared location service** for all of Pechkas (D10, D11, D12, D34, later matching and maps), never one per feature. When he taps **I have arrived**, and again when he reports nobody home, his phone's position, accuracy and time are checked by the database against the customer's pin. **Verified** = within **100 m** with accuracy **50 m** or better, a fresh reading, not faked; all three are office settings, to be tuned after a street test in Islamabad. |
| A54 | **Event-based only:** no continuous or background tracking. **Exact coordinates are kept 90 days at most**, then erased automatically; the distance, accuracy, time and result stay. Deleted earlier with the job or account. Only the office sees coordinates. No paid map service. |
| A55 | **The customer is told "Technician arrival verified near your registered service address"** only when the check verified it, and never sees his coordinates. |
| A56 | **A tap is not an arrival.** `arrived_at` (the tap), `arrival_verified_at` (GPS) and the review status are kept apart. Only a verified arrival, the office's approval or the customer's start code satisfies it; an unverified tap does not stop D10's no-show watch and never becomes a confirmed no-show by itself. **3 unverified arrivals in 60 days** (not approved) ask the office to review him. A poor signal, a refused permission or a wrong pin is never misconduct by itself. |
| A57 | **Photographs:** optional when the location check verifies; **required** (taken with Pechkas' camera, never the gallery) when it fails; if the camera does not work, he says why and the report goes to the office as unverified. |
| A58 | **The office may approve an arrival or confirm a report even when GPS failed**, always with a reason, its name and the time, kept in a review record nobody can change. Only office-confirmed incidents count towards the customer's review. |

### Paying Pechkas by a date (decided 11 November 2026)
| | |
|---|---|
| A68 | **Each final debt is due 14 days after it is posted, with 3 days of grace; from 00:00 on day 18 his new offers stop while any of it is unpaid.** Days are Islamabad's. Jobs he has go on. No late fee, no interest, no suspension. No minimum amount. The Rs 3,000 limit stays a separate check: either can stop new offers. |
| A69 | **What falls due:** a job's commission (from when it is posted), a guarantee charge (posted only once final, after its appeal), and a visit-fee refund charged to him — which now has the same **7-day appeal** first: the office's "Pechkas paid her back; he must repay" only records it; it is posted, and its 14 days start, when he has not appealed by the date or the office keeps it on appeal; cancelled, Pechkas bears it. Nothing disputed or not final can fall due. Debts owed when D36 began start their 14 days that day; refunds charged under the old rule get the new appeal from that day first. |
| A70 | **Payments pay the oldest fees first**, recorded line by line ("this payment paid that fee"), lines only ever added. Money Pechkas owes him (guarantee-repair pay, a visit fee it covered) pays his fees **only while it has not been paid out to him**; money already sent to him never also clears a fee. A reversal in any order takes back exactly what it paid or was paid by, never brings a reversed fee back, never loses money or credits it twice. |
| A71 | **A waiting "I have paid" protects only the amount claimed**, oldest fees first, **until the office decides**, however long it takes. After 3 business days the payment needs attention and the office is told each business day. Rejected, the protection ends at once; confirmed, his offers come back at once if nothing else stops them. |
| A72 | **Business days are Monday to Friday minus the office's list of official public holidays**, typed from the government's notice, never guessed. A wrong list can never stop a technician's offers: it only decides when the office is reminded. |
| A73 | **Extra time only for fees whose offers have already stopped** (day 18 on), never while due or in grace: 3 to 14 days (7 offered), once per overdue spell, with a reason, who and when kept for good. The new end is the day it is given plus the days chosen; offers stop at the next midnight if still unpaid, **with no second grace**. |
| A74 | **Reminders, one combined message a day at most**: 3 days before a due date, on it, on the last grace day, and when offers stop. Amounts and job numbers only. |
| A75 | Commission rates and calculations are unchanged (10%, 7%). Edition 6 of the app shows the refund appeal; ask for the update only once it is in the stores. |

### Commission (decided 11 November 2026)
| | |
|---|---|
| A66 | **Pechkas takes 0% of a visit fee; the technician keeps all of it** — as already built under A36, so nothing about money changed. The admin **Visit fees** page now shows the totals: recorded, paid by customers, paid by Pechkas, not paid yet, waived (and any money to give back), kept by technicians, Pechkas' commission (Rs 0), and **what 10% of the fees customers really paid would have been**, by month. That last figure is for comparison only: it is never owed, never a ledger line and never touches anybody's balance. Each fee is counted once, where it stands today. |
| A67 | **The rule for every commission decision: Pechkas earns commission only on completed repair labour for which the customer has paid.** Visit fees, genuine parts (with a shop receipt), guarantee repairs funded by Pechkas, cancelled bookings, no-shows and unsuccessful visits never generate commission. "Completed and paid" means the job counts as done (her **Yes, it works**, the 24-hour clock, or the office): the app never sees the cash, which goes straight from her to him. |

### A technician who cannot come (decided 11 November 2026)
| | |
|---|---|
| A59 | **"I can't come"** is on his job until his arrival counts (verified, approved by the office, or the start code), with a reason he must choose and words he may add. **More than 2 hours before his window: a normal withdrawal; within 2 hours, or after it began: a late withdrawal**, on the database's clock. It is refused once the job is no longer his, so a customer's cancellation can never be turned into his withdrawal. |
| A60 | **The same job goes back, never a copy.** Her words, photos, voice note, address, pin and price stay; what belonged to his assignment (agreed price, the window from his offer, the visit fee fixed when she chose him, the start code, the arrival) is written to the job's history first, then cleared. If less than an hour is left before 8pm on its day (when a job nobody took closes), it moves to the next day and she is told. The technician who left is shut out of that job for good; technicians whose offers were turned down may offer again. Chat shows only the current technician's messages. |
| A61 | **"Find another technician"** is open to her whenever he has not arrived and she could still cancel. It is never her cancellation and costs nothing. More than 30 minutes late, or a possible no-show, is recorded as his lateness exactly as D10 would; switching within 2 hours of his time with no fault of his counts like a late cancellation for her, unless he had said he was running late. |
| A62 | **"I'm running late"**: he gives the time he will be there, at least 5 minutes away and at most 2 hours after his window ends, **twice per job at most**. She is told at once and may wait or find another technician, free either way. His window and every estimate stay on record, and arriving more than 30 minutes into his window is still a late arrival. |
| A63 | **The office may pause a technician's new offers for 1, 3 or 7 days**, with a reason he reads in the app. His waiting offers are withdrawn; jobs he has go on; it ends by itself or is lifted early with a reason; every line is kept and cannot be changed. **3 late withdrawals in 60 days** ask the office to review him. The ladder — **1 confirmed no-show: contact him; 2 in 60 days: consider a 1–3 day pause; 3: review his approval** — is shown as a suggestion and never applied by itself. No suspension or charge is automatic. |
| A64 | **No compensation, wallet, credit or discount at launch.** Service recovery instead: an apology, the job back in front of other technicians at once, and nothing to post again. |
| A65 | D11 shares D10's records without changing their rules: a late arrival, no-show or "nobody home" report is now **one per technician per job**, so a job that came back gives its next technician a record of his own. No money moves anywhere in D11. |

### A customer who does not pay the technician (decided 12 November 2026)
| | |
|---|---|
| A76 | **He reports within 7 days of the job counting as done**: Not paid, or Paid less with what he received. One report per job, only on jobs the customer pays for (never a visit fee or a repair Pechkas pays for). He may change the amount until she answers; after that only the office can, with a recorded reason. **No report in 7 days: the commission stays as posted.** |
| A77 | **His commission is held the moment he reports**: the posting is reversed in full, Pechkas' share and the guarantee reserve alike. A held commission counts towards **nothing**: not the Rs 3,000 limit, not the D36 due dates, no reminders, no stopped offers. |
| A78 | **She is asked neutrally** ("A question about payment for PK-1041"; the details only in the app) and answers once, within 3 days: **That's right** (she owes the rest) or **I have paid** (her words and an optional screenshot, to the office). **No answer in 3 days goes to the office, still held, and she is not blocked: silence is never agreement.** |
| A79 | **Commission only on the labour he actually received**: labour received = what she paid minus the job's recorded parts (never below nothing), commission at the job's own rate, rounded down; the reserve at the rate when he reported. Each release posts only the difference from what is already posted, so part-payments in any order end exactly where one posting would have (Rs 5,000 job, Rs 1,000 parts, Rs 3,000 paid: Rs 200, of it Rs 40 reserve and Rs 160 Pechkas). **Each release is a new commission fee with its own 14 days** (A68). |
| A80 | **She cannot post new jobs only once she agreed, or the office decided, that she owes**; never while she disputes it or has not answered. It lifts when he taps **I have now been paid in full**, the office records a payment, closes the case, or clears her with a reason. **Guarantee claims and replacement bookings are never blocked.** Her answer is recorded as what she said about the amount, not as legal consent to the block (D35.1). |
| A81 | **The office**, a reason every time, kept with who and when and never edited: she paid in full; she has paid Rs X in all; she owes the rest; close unpaid (commission only on what he received); correct his amount (up or down: what was released on the old figure is reversed and released again); let her post again. **"His report was false"** is a separate tick, only from an office finding, and a flag only. |
| A82 | **The guarantee is unchanged**: never cancelled, delayed or reduced by a payment case. While one is open, her claim goes to the office instead of to him, and a claim already with him moves too, with his answer clock stopped. The office sends another technician (Pechkas pays from the reserve, **no charge to him**), lets him handle it under the usual rules with a fresh 24 hours, or finds it not covered. **No automatic charge**: he is charged only if he refuses a claim handed back to him and the office finds it covered (A21), or the office establishes from its own evidence that his work was defective, and then through the usual 7-day appeal. A payment dispute alone is never evidence of poor work. |
| A83 | **Flags only**: 3 not-paid reports by one technician within the flag period (60 days now), 2 confirmed unpaid jobs for one customer, 1 report the office found false. No Pechkas compensation for an unpaid job at launch. |
| A84 | Commission rates are unchanged (10%, 7%). Edition 7 of the app shows the payment question; ask for the update only once it is in the stores. |

### A new technician's first jobs (decided 13 November 2026)
| | |
|---|---|
| A85 | **Approval is by the app's rule, trade by trade, enforced in the database at every door**: the feed, an offer, her choosing him, the office assigning by hand, and "ask for him again". Every change to a trade is kept. |
| A86 | **The person is approved by rule** once his number is checked by SMS, his face photo is in and he has passed the rules quiz. Nobody meets him. The office approves only somebody it turned down before who applied again. |
| A87 | **His photo** is shown to customers before they choose him; at her door she taps "Yes, this is the man in the photo" before the start code. A "no" gives the job back to others, pauses all his work and reaches the office as a written item. The photo locks with his first job; a change needs a reason and the owner's approval. |
| A88 | **Identity is a service plugged in later**: only its result and reference are kept, never a CNIC number or image. Until it is live he stays on first-job limits however many good jobs he does, and nothing says "identity checked". Technicians approved before D37 show "Identity seen by Pechkas staff on [date]" until the owner's deadline after the service goes live, then drop to first-job limits by rule. |
| A89 | **His first 3 jobs in a trade are his trial**: "New on Pechkas" on his offer, basic job types only, one job at a time, at or under the price limit. "Something else" opens only on approval. |
| A90 | **After each first job she answers four questions** (on time, explained the work, left it clean, it works). A job counts when all four are yes, the before and after photos are in, no guarantee claim stands, the commission on it is paid, and she is a real, separate customer (a number checked by SMS that is not his, a home at least the set distance from the others, not a customer already counted, an account older than his application or with other jobs). **Commission is taken on these jobs as on any other.** |
| A91 | **Three good jobs and verified identity approve the trade.** A covered guarantee claim on one of them within its guarantee puts the trade back on trial. |
| A92 | **Pauses by rule**: a safety report pauses the trade at once; two "It works: no", or two first jobs with a "no" on another question, pause it. Jobs he has go on. He appeals in writing and the office answers in writing; a safety report is decided by the office after his side. **A customer whose safety report or "It works: no" the office finds false gets a flag.** |
| A93 | **Risky job types**: AC gas top-up, installation, uninstallation, stabiliser fitting, dismantle and refit, PCB or electrical fault; Electrician DB or breaker fault, motor switch, new socket or light point, UPS or inverter connection, changeover switch, wiring fault tracing, rewiring; Plumber's three geyser types and both water motor types; Solar system check, full maintenance and inverter or wiring fault (both panel cleanings are basic); fridge or freezer repair; and "Something else" in those trades and in UPS. **UPS and inverter opens only to a technician with risky Electrician work open.** |
| A94 | **Risky work unlocks after a clean record and one checked job**: another approved technician the app picks comes too and checks against a list; Pechkas pays him a fee as a credit; if a man he passed has a covered claim or an upheld safety report on risky work within the set time, he gets a flag and is not picked again. **Where nobody can check, risky types are closed to customers** ("This kind of job is not available on Pechkas yet", with "Tell me when it is", counted per job type and sector for the office). The owner may arrange an outside assessor by email, once per trade. |
| A95 | **Technicians approved before D37** work as before until the owner sets the two record numbers, then are sorted by their own clean jobs: approved, risky work open, or starting as new. |
| A96 | **Quizzes are in Urdu**, with the English under each question and "Hear it" where the phone has an Urdu voice, drawn at random from a larger pool. **The safety quizzes stay off, and nothing public mentions a safety test, until a qualified person has checked them.** |
| A97 | **Gas cookers and gas ovens are not taken**: the oven job is "Microwave or electric oven repair", technicians decline them, and the office can close such a job with that reason. A technician working on a roof follows the roof line in his agreement. |
| A98 | Every number starts "not set". Commission rates are unchanged (10%, 7%). Edition 8 of the app has the screens; ask for the update only once it is in the stores. |

### Launch offers (decided and built 17 November 2026)
| | |
|---|---|
| A99 | **A launch rate that belongs to each technician, not the calendar.** 5% instead of 10% (and instead of 7% for a repeat customer) on his jobs in a trade **from his 3rd good job there; his 90 days start when that trade is approved**, and the 5% ends **no later than 12 months after his 3rd good job**, whatever happens (so a late identity service cannot stretch it). The rate is fixed when the customer chooses him. Only for technicians who apply before a cut-off date (D38.1); until that date is set the offer is off. **His first 3 jobs in each trade keep the full commission**: paying it shows whether he pays Pechkas. His screens show his rate and its end date before he makes an offer. At 5%, the guarantee reserve grows by only 1% of labour, so during the offer guarantee repairs will mostly be paid from Pechkas' own money; that is expected. |
| A100 | **A credit for bringing in another technician**: Rs 1,000 per newcomer, for at most 5 newcomers per technician. It is earned only once the newcomer's 3rd first job counts as good **and the 30-day "Not received" window has passed on the payments for all 3 of his qualifying jobs**; until then the referrer sees it as "Pending". After that it is kept even if a job later stops counting for another reason. The credit only lowers what he owes Pechkas, never paid in cash, and never counts as payment for the referrer's own first jobs. The "Tell a technician" message goes out on WhatsApp in English and Urdu; its wording is shown to the owner before it is built. |
| A101 | **No customer discount.** A64 stays. |

### First-job numbers and paying Pechkas (decided 18 November 2026)
| | |
|---|---|
| A102 | **The first-job numbers (D37.1)**, typed by the owner in Admin → Settings → First jobs: **500 m** between the homes of customers whose jobs count for one technician; quiz pass mark **80%**, retake after **3 days**; risky work after **5 clean jobs** in that trade over **at least 30 days**, with **no guarantee claim found against him in 60 days**, and another try **30 days** after a checked job that did not pass; checker's fee **Rs 1,000**, paid by Pechkas as a credit (watch whether checkers say yes at that fee); a checker has **60 minutes** to say yes before the app asks the next, and answers for the man he passed for **30 days**; technicians approved before D37 (only test accounts) stay approved at **3** clean jobs and keep risky work at **10** clean risky jobs; staff-seen identity stops counting **30 days** after the identity service goes live. The price limit is A104. |
| A104 | **The price limit on a new technician's first jobs is Rs 5,000 on his WORK, not on parts** (built 18 November 2026). On a first job his offer may say how much of his price is parts with a shop receipt; the limit is checked on the price less those parts, when he offers and again when she chooses. **A new price during a first job whose work is over the limit is not refused**: before he sends it he is told *"This price is above the limit for new technicians. If she agrees, the job goes ahead but won't count toward your 3 first jobs."*; her card says *"This is more than Pechkas allows new technicians. You can agree, or decline and pay only the visit fee."*; if she agrees the job goes on at the new price and does not count as a first job, and if she declines the usual visit-fee rule applies. **At the finish**, work is the final price less the parts on the receipt; over the limit, the job is finished and paid as normal and does not count. Each first job keeps the limit in force when it was given to him. This closes a gap: before, a new price during a first job was never checked against the limit. The terms and technician agreement say so, marked [DECIDE WITH A LAWYER]. |
| A103 | **Technicians pay Pechkas into a separate bank account with a Raast ID, used only for Pechkas (D15).** Raast is free from any bank, JazzCash or Easypaisa, and the statement is a clean record for checking "I have paid" (A5). It is in the owner's own name for now; a personal account that receives many small payments from strangers can draw the bank's questions, so **it moves to a business account in Pechkas' name once the business is registered (D2)**, and only the details in Admin → Money → Where technicians pay change. |

### The repeat rate and going online (decided 22 November 2026)
| | |
|---|---|
| A105 | **The 7% repeat rate looks back 12 months (D18).** It applies when the same customer and technician finished a job together in the 12 months before she chose him for this one, measured from the moment she chooses him, because that is when the rate is fixed: the 7% he sees before she chooses can never become 10% half-way through. On a job nobody has been chosen for yet, it is measured from now. Stopped and cancelled jobs never count. The 12 months is locked like the 10% and 7%, and the technician agreement states it. Built. |
| A106 | **"Online" stays the technician's own switch (D19).** Nothing switches it off automatically, as in inDrive. A technician who forgets to go offline may get job alerts at night; that is his to fix. If it annoys technicians after launch, it can be looked at again. |

### A faster Post a job, and how jobs reach technicians (decided 25 November 2026)
| | |
|---|---|
| A109 | **Post a job is three steps**: show us the problem, where, your price — one thing on each screen and one black button at the foot, replacing the one long page ("people don't like filling large forms"). The yellow top shows the job and Change, never its price; the price is on the price step only. Built. |
| A110 | **Every job is as soon as possible.** No day to pick, and no "Choose another day" when nobody offers: Pechkas is a fast service. Late at night, after the last two-hour window has started at 8pm, the job is for tomorrow morning. Built. |
| A111 | **Anywhere in Islamabad, nowhere else yet.** Bahria Town and DHA count as Islamabad wherever the pin is. A pin elsewhere is told "Pechkas works in Islamabad only, for now", with "Tell me when you come to Rawalpindi". Rawalpindi comes after Islamabad goes well. Built. |
| A112 | **The lowest price is 60% of the usual price**, rounded up to Rs 50, and never below the Rs 1,000 lowest offer. The office can change the 60% in Settings, between 30% and 100%. When nobody offers, she is asked to raise her price, as before. Built. |
| A113 | **Showing the problem stays required for every job**: a voice note, a photo, a video or a few words. Technicians price from what they see. Built. |
| A114 | **A technician needs location on to be online** (while the app is open; never in the background). He sees jobs near where he is, widening to all of Islamabad when nobody near offers; with no recent position, his home area. The search starts at 5 km and grows evenly to all of Islamabad in 8 minutes (the office can change both). Built (Part 2a). |
| A115 | **Offers show how far he is, worked out by Google Maps, not typed by him**, with his rating or New, years in the trade and jobs on Pechkas, on a map. After she chooses, his route and the minutes left, while his app is open. **Automatic choice** — "the first technician who accepts your price" — is offered, **off by default** — built (Part 2a), with her waiting screen (who has looked, the countdown). The Google minutes on offers and his route while on his way: built (Part 2b), working once the Google key is in Supabase. |
| A116 | **He counts as late 15 minutes after Google's time** at the moment she chose him. **Jobs run 7am to 10pm.** Built (Part 2c, 25 November 2026): a technician names no time in his offer; when she chooses him, the job shows the time he is due by — her choice plus his Google minutes, or 60 minutes when Google has none (D40) — and he is late 15 minutes after it. A job is for today until 9pm, then for the next morning from 7am; a job nobody took closes at 10pm. Jobs from older copies with a two-hour window keep the old rules. |
| A117 | **The screens exactly as the approved mocks** (the owner, 25 November 2026). Built: waiting is a full map with the technicians near her as dots and a sheet with the countdown, raising her price and the automatic choice; "Still looking?", "No offer yet", the cancel sheet with one-tap reasons; an offer drops in from the top; Choose a technician is short cards; on his way and at the door are a map with a sheet. **The owner chose to show online technicians near a waiting customer on her map** (rounded to about 100 m, no name, photo or number) and **Google's minutes on every job in a technician's list** (each a paid request after the free 10,000 a month; asked again only when he moves 300 m or every 10 minutes, five at most at a time). The privacy page, technician agreement and store answers say so. |
| A118 | **The welcome screen's words and ways in** (the owner, 25–26 November 2026). Every page has a two-line headline with the second line in colour and one short line under it: *Your price, your choice.* / *Verified technicians.* / *Pay when it's done.* The drawings sit at the same height on all three. **Continue with phone** is the one big button; under a thin "or continue with" line, **Google** and **Email** are two white cards (the email mark a plain dark-grey envelope, not Pechkas' colours). **"Verified" is the owner's word, and it is only true once the identity service (A119) is switched on**: switching it on is a step before the app goes to the public, and no update goes to store users before then. Built. |
| A119 | **The identity check is the strongest kind, and comes before a technician's first job** (the owner, 26 November 2026, deciding the kind of check in D37.2). An outside identity company checks his CNIC against NADRA's records and matches a live photo of his face to his card, on its own page opened from the app; it keeps the card picture, and Pechkas keeps only verified or failed, the date and the company's reference (A25, A88 unchanged). **Once the owner switches the service on, nobody takes any job until verified** (identity seen by staff before D37 still counts until its deadline). He may open the check three times a day, because each can cost Pechkas money. Built: the database rule, the server function that talks to the company, his screen and the legal pages. **Still open (D37.2): which company** — one with NADRA access, a written price and written data terms; then its one small connection is written. |
| A120 | **Drawn people in pictures, starting with the welcome pages** (the owner, 26 November 2026, after many rounds of drawn symbols that he found confusing). Each welcome picture acts out its headline: a customer holding her phone with her price on it; a technician in a Pechkas cap and shirt with his card, his toolbox and a verified tick; a customer paying beside the fixed AC. One style, taken from a reference app's principles but in Pechkas' own colours: black outline, white, Pechkas yellow, green for ticks, the yellow screw-head circle behind each person, cut out so it stands on the page's own colour. Never a photograph, never a real person. Made with Figma's image tool in the owner's Figma ("Pechkas welcome illustrations"). Built. |
| A121 | **Pictures of the work, plumbing first** (the owner, 26 November 2026: "most people here would understand it by pictures"). Each kind of work, group and job is shown as a picture of the thing or the problem as she sees it at home, in the welcome pictures' system (objects only, Pechkas colours on the yellow screw-head circle, cut out), with the name always written beside it. Made with Figma's image tool. Plumbing is built (nine pictures, 26 November) AC (twelve: its page, both groups and all nine jobs) electrician (sixteen: its page, three groups and all twelve jobs), UPS and inverter (its page; its one job is the electrician's) and solar (its page and all five jobs, on the page itself, as every trade without groups shows them), appliances and CCTV (each its page and all five jobs), and Wi-Fi, painting and computers (each its page and all its jobs; the Windows logo the image tool drew was removed: no other company's logo), and carpentry (its page, three groups and all eleven jobs), and plumbing's toilet, geyser, motor and drain jobs (every one of the 76 jobs then had its own), the same day; then home itself (its tiles and the job card on top); its very top has no picture (A122). Built for every trade. |
| A122 | **Home's yellow top has no picture** (the owner, 26 November 2026, after trying the Pechkas technician — a repeat of the welcome page — a house in the new style, three problems together, a cutaway house and the logo). The greeting, "What needs fixing?" on one big line and the search box, as professional apps do; the pictures in the work tiles carry the look. Built. |
| A123 | **3D pictures of the work, AC first** (the owner, 27 November 2026, after mocks of the sign-in screens, plumber and AC in a flat vector style and in 3D: "I like this one", with the yellow circle kept behind each picture as before). Soft 3D objects with real light and shadow on the bright yellow circle, objects only; a trade's page may open with a wide 3D picture filling its yellow top. Each picture is made on its own in Figma's image tool, moved onto the circle by `scripts/oncircle.py`, and kept as WebP. Built for AC (12 pictures and the top) and CCTV (27 November, 6 pictures and the top: "take time to make the pictures very realistic") and Wi-Fi and internet (27 November, 6 pictures and the top) and UPS and inverter (27 November, its picture, its one job and the top; that job is Electrician's too, so it is 3D there until Electrician is done, the owner's choice) and Solar (27 November, 6 pictures and the top) and Plumber (27 November, all 20 pictures and the top) and Painting (27 November, its 5 pictures and the top; a stain or an old faded wall is drawn on pale blue so it cuts out cleanly, and a boxy room or house gets a larger circle so it still shows) and Home appliances (27 November, its 7 pictures and the top; the gauge set's hoses are asked for in blue and red only, or a yellow hose comes with it) and Computers (27 November, its 6 pictures and the top; the open tower is all matte black so its top does not cut out see-through) and Carpentry (27 November, its 15 pictures and the top; dark walnut wood, chrome hinges, and the drawers and flat-pack on pale blue) and Electrician (27 November, its 15 pictures and the top: every trade was then 3D); then Masonry and tiles, Garden, Welding and Helper (28 November, 30 pictures and the four tops; each group uses one of its jobs' pictures), and the sign-in pictures in 3D wait for his word. |
| A124 | **Each group of jobs on its own page, as wide cards** (the owner, 28 November 2026: the sheet from the bottom showed the pictures too small for people to understand them; he chose design B of two real-screen mocks). A trade with groups (AC, Electrician, Plumber, Carpentry) opens each group as its own page with a back button: the group's name and picture in the yellow top, then one wide card per job — the picture large on the left, the name, one short line of what the job covers, the usual price — and Something else. Trades without groups list their jobs as the same cards. The 76 short lines are new wording, written to say only what each job covers (no price, time or promise), for the owner to read. Built. |
| A125 | **More jobs, and Water tank** (the owner, 28 November 2026, after research into what other home-service apps offer in Pakistan: "add the small jobs first and water tank cleaning"). Eight jobs added by migration `…_more_jobs`: Plumber — water purifier (RO) filter change (a service, 7 days), silicone sealing (bath, basin or sink), bathroom accessory fitting; Electrician — TV wall mounting (its own group, "TV"); Carpentry — mirror, picture or frame hanging, mosquito mesh (jaali) for a window or door; Home appliances — water dispenser repair (risky, like the fridge: it can hold cooling gas); and a new kind of work, **Water tank**, with one job, overhead water tank cleaning (a service, 7 days). **Underground tanks are left out** (the owner's choice: bad air inside one is dangerous, and risky work in a new trade could open to nobody). **Prices blank** on the owner's word: "After a look", lowest offer the ordinary one, until he gives each figure. Its 3D pictures were made and built the same day (A123's steps), with Water tank's page top. Built. |
| A126 | **More jobs, second list, and Sofa and carpet cleaning** (the owner, 28 November 2026, after going through another Islamabad and Rawalpindi company's list of services: "build the list"). Fourteen jobs by migration `…_more_jobs_two`, named in Pechkas' own words: Plumber — burst or leaking pipe repair, new water pipe line, instant electric geyser fitting (risky); AC — AC chemical wash, window AC service (services, 7 days); Electrician — ceiling fan repair, earthing and a new DB or breaker board (both risky); UPS and inverter — UPS battery replacement (risky; its first job of its own); Home appliances — clothes dryer repair; Carpentry — kitchen cabinet fitting; and a new kind of work, **Sofa and carpet cleaning** — sofa, carpet or rug, mattress (services, 7 days). Left out: whole-house, office and kitchen deep cleaning (a team, priced by size), solar panel installation (days of work and net-metering papers), gas water heaters (no gas work), and their "emergency" service (every Pechkas job is already as soon as possible). Prices blank ("After a look") on the owner's word. 3D pictures and the cleaning page's top built the same day. Built. |
| A127 | **Two plumbing jobs, two AC problems and three Solar jobs** (the owner, 28 November 2026, after going through the same company's full plumbing list, the rest of which Pechkas already has): **water tank installation** (a new plastic tank put up on the roof and joined to the pipes; a Plumber job, shown on the Water tank page too, as the UPS page shows the electrician's UPS connection) and **low water pressure in taps or shower** (from their list of common problems: a problem she sees, found and fixed, instead of "Something else"); and from their AC page's common problems, **AC not cooling** (risky, like the gas top-up and PCB work) and **noisy or shaking AC** (not risky); and from its solar page, **solar inverter installation or replacement**, **solar battery replacement** (Solar's own, not the UPS job) and **solar producing less power**, all risky (high DC voltage, wiring, inverter), panel installation left out. All seven 30 days; prices blank on the owner's word; 3D pictures built the same day. Migration `…_more_jobs_three`. Built. |
| A128 | **Four more Home appliances jobs, and its page in groups** (the owner, 28 November 2026, after going through the same company's appliance list, the rest of which Pechkas already has): **dishwasher repair**, **kitchen hood (chimney) cleaning** (a service, 7 days), **kitchen hood (chimney) installation** and **electric stove or hob repair**, none risky; **gas stove repair left out** (A97: no gas work). The page, now eleven jobs, is three groups: Washing machines and dryers, Fridges and water dispensers, Kitchen, each with a picture of one of its own jobs. Prices blank on the owner's word; 3D pictures built the same day. Migration `…_more_jobs_four`. Built. |
| A129 | **Cleaning: two rooms, and its new name** (the owner, 28 November 2026, after going through the same company's cleaning list): **bathroom deep cleaning** and **kitchen deep cleaning**, one room each, in one visit (services, 7 days, not risky); the kind of work is renamed from Sofa and carpet cleaning to **Cleaning**, in two groups, Furniture and carpets and Rooms. This revises A126's "kitchen deep cleaning stays out": as one room, not a whole house, it fits. Whole-house, office and post-construction cleaning still stay out. Prices blank; 3D pictures built the same day. Migration `…_cleaning_rooms`. Built. |
| A130 | **Three more Painting jobs** (the owner, 28 November 2026, after going through the same company's painting list, the rest of which Pechkas already has): **feature wall texture (one wall)**, **door or furniture polish** and **gate or grill painting** (a metal gate, or window grills reached from the ground or from inside), each one painter in one visit, a result she sees the same day: repairs (30 days), not risky. **Left out**: exterior painting (outside walls at height, ladders or scaffolding, a team over days) and roof waterproof coating (several coats over days, and nobody can tell it worked until it rains, maybe long after the guarantee). Prices blank; 3D pictures built the same day. Migration `…_painting_more`. Built. |
| A131 | **CCTV and door security** (the owner, 28 November 2026, after going through the same company's CCTV and smart home list): the kind of work is renamed from CCTV to **CCTV and door security**, with **CCTV check-up and cleaning** (one visit, a service, 7 days), **video door phone fitting** and **smart door lock fitting** (30 days), none risky. The smart lock also shows in Carpentry's Doors and windows, posted as CCTV and door security. "Setting it up on your phone" now says the default passwords are changed. **Left out**: access control for staff (offices, not homes) and smart home automation (no clear size, so no fair price and nothing she can check in one visit). Annual maintenance packages do not fit: one job is one visit. Prices blank; 3D pictures built the same day. Migration `…_cctv_door`. Built. |
| A132 | **One more Wi-Fi job** (the owner, 28 November 2026, after going through the same company's networking list, all of which Pechkas already had): **printer, TV or other device not connecting** (onto the home Wi-Fi; 30 days, not risky), and "Internet keeps dropping" now says it covers slow internet too, still "checked": a slowness from the internet company can be found, not fixed, and the line does not promise more. Price blank; 3D picture built the same day. Migration `…_wifi_device`. Built. |
| A133 | **Two more Computers jobs** (the owner, 28 November 2026, after going through the same company's computer list): **laptop or computer overheating** (dust cleaned out, fan and cooling paste seen to; 30 days, because what she pays for is "it stops cutting out", not a cleaning) and **broken laptop hinge** (30 days), neither risky. **Left out**: software installation (unlicensed copies are common, and Pechkas is not part of that; software she has bought could come later), data recovery (nobody can promise the files come back), workshop repairs (Pechkas is one visit at her home) and office IT support (a contract, not a job). Prices blank; 3D pictures built the same day. Migration `…_computer_more`. Built. |
| A134 | **Masonry and tiles, Garden and Welding** (the owner, 28 November 2026, for the skilled men at Mazdoor Chowk): **Masonry and tiles** (the raj mistri) in three groups, Tiles, Walls and plaster, Floors and steps, nine repairs (30 days); **Garden** (the mali) in three groups, Lawn, Hedges and trees, Plants and pots, eight services (7 days); **Welding** in two groups, Gates and grills (which also offers Painting's Gate or grill painting) and Other metal, five repairs (30 days). **Left out**: new walls or rooms, roof work and structural cracks (an engineer's work); climbing or felling trees and pesticides; making a new gate or grill (workshop work). **Welding is not marked risky for now**, on the owner's word, "Something else" included: with every job risky no welder could ever start, since first jobs are basic ones and risky work needs another welder to check him. Its safety rules are D43. Prices blank; 3D pictures built the same day. Migration `…_mason_garden_welding`. Built. |
| A135 | **Helper jobs: the rules** (the owner, 28 November 2026, deciding D42's first three questions): a helper's job (the general mazdoor: lifting, moving, carrying) is **priced by time**, 2 hours, half a day or a full day, she naming her price for that time; **one man per job** (two men are two jobs); and it ends with **"Did he do the work?"**, the same 24-hour check, **with no guarantee** afterwards. Who pays for something broken, and his injury, stay open for the lawyer (D42.4, D42.5, with D3). Built the same day: a new kind of work, **Helper**, in two groups (Moving things, Clearing), four jobs with no guarantee and blank prices; Post a job asks how long; her check reads "Did he do the work?"; the terms say a helper's job has no guarantee, with the lawyer's marker. Migration `…_helper_jobs`. 3D pictures built the same day. |
| A136 | **Job cards all one height, descriptions two lines at most** (the owner, 28 November 2026: "the cards are big and small in some trades, which makes it look unprofessional"; "rewrite the description in a way that it always gets max 2 lines … for all screen sizes"). Every job's short line was rewritten, where needed, to fit two lines in the narrowest card (a 320-wide phone), with the same meaning in fewer words (49 of 146); every card is one height, with room for a two-line name, a two-line line and the price; on a phone under 360 wide the picture is 80 instead of 96 so the words have room. Seven names that took three lines were shortened (his yes): General service (both units), Solar inverter fitted or replaced, Door sticking or not closing, Window repair, Metal chair or bed frame welded, Water tank stand repaired, Storeroom or roof cleared. A test measures every name and line with the app's own font and fails on a third line. Migration `…_shorter_job_names`. Built. |
| A137 | **Pechkas Support, never "the office"** (the owner, 28 November 2026: "we don't have a physical office", choosing **Pechkas Support** over "the Pechkas team" and "Pechkas Help Centre"): everything a customer or technician reads — screens, Help, notifications, refusals, the rules quiz and the four legal pages — calls the people who answer them **Pechkas Support**. Names inside the code and the database (`write_to_office`, `office_answer`, the admin "office panel") keep their names: nobody reads them. Migration `…_pechkas_support` rewrites every database sentence in place, from the functions' own definitions, and the copies of notifications already sent. Tests: `support.test.mjs`, `help.test.ts`. Built. |
| A138 | **The Support page** (the owner, 28 November 2026, after comparing it with another app's support page): the menu's **Support** opens a page of its own — **Write to Pechkas Support** with Open now / Closed now and the hours (7am to 10pm daily), **Before you write** (three tips), **Other help** (Help answers, In danger?), **What happens next** (three numbered steps) and **Your messages** with how many are waiting — and writing is its own page, each job a row with its picture, name, number and how it stands, a round selector and a letter counter. A job's "Write to Pechkas Support" opens the writing page with the job chosen. No email and no topic list (a topic would need a database change; the job already tells Support most of it). Built. |
| A139 | **Help, the way big apps do it** (the owner, 28 November 2026: the Support page was "spread on one page", nobody could tell "what to see where to click", and "7am to 10pm is not professional"; he chose this after seeing mocks): **Help and Support are one menu row, Help**. Help is a search box, **Need help with a job?** (the last 3 jobs with their pictures), **Help topics** (four, then all), **Pechkas Support** (**Support messages** with how many wait, **Message Support**) and one red **In danger?** row. A job opens its own help: **What went wrong?** as problems that fit where the job stands, each with Help's answer and **Message Support about this**, which opens the message with the job and the problem chosen. After sending, a **Sent** page. **Support messages** is an inbox (Waiting / Answered), a row opens the conversation. **No hours and no "open now" anywhere** a person reads about Support: it answers in the app and a notification says when; the legal pages say the same. Replaces A138's page. No database change. Built. |
| A140 | **No vibration at every tap** (the owner, 28 November 2026: "there is a vibration at every tap of app, all buttons"). `Press`, which every button and card uses, no longer buzzes; big apps keep vibration for rare moments. Nothing else in the app vibrates. `expo-haptics` stays installed, so this reaches phones as an ordinary update with no new build. Built. |
| A141 | **Support as a real conversation, with photos, voice notes and videos** (the owner, 28 November 2026, comparing the message box with another app's clip, GIF, microphone and send; he chose photos and screenshots, voice notes and short videos, and a real back-and-forth chat; no GIFs). Each message to Pechkas Support is a conversation: the person writes again while it is open, or answers a message Support wrote first (which opens it); Support's answers are added, never replace the last. A message may carry up to 3 photos or screenshots, one voice note (a minute) and one video (20 seconds), uploaded to the person's own folder and seen only by them and Pechkas Support, never a technician. The conversation is a messenger (clip, words, microphone or send); the office panel shows the whole conversation with its files. Deleting an account deletes the conversations about no job; those about a job go with the job. Notifications still carry no words. Migration `…_support_chat`, tests `supportchat.test.mjs`. Built. |
| A142 | **Pages of their own, not popups** (the owner, 28 November 2026, after the job pages replaced their sheet: "which other parts of the app would require that same design"; he said yes to the mocks of seven). The rule: a popup only for a quick choice, a yes or no, or a short explanation; anything with a lot to read, a form to fill, a photo to take or a list that grows is a page, and the phone's Back goes back one page. Built: **Change** on Post a job opens the same job pages as home (and "Another kind of work", a page of every kind of work), and the job tapped goes back to the form already open, nothing lost; **Not finished yet** is its own page (reason, her words, a photo, what happens next); **the technician's profile** is its own page, with **Choose … · Rs …** at its foot (the same choice as the offer card, no second step); **See every step** is its own page; Settings' **Your rating** (technician) and **Saved addresses** (customer) are their own pages; the **Past jobs filters** are a full page whose five filters each open their own page. Staying popups: Cancel this job?, Hold to delete, choosing a photo or video, Still looking? and No offer yet, changing the first name, and short explanations. The technician's job sheet stays as the approved mock (sheet 3) until he says otherwise (he did: A143). No database change. Built. |
| A143 | **The technician's job is a page too** (the owner, 28 November 2026: "now do the technician's job sheet as a page too"; yes to the mock the same day). A tap on a job in his list opens it on its own page, not a sheet: the job's picture and name, the customer's first name, how far and when on the green top; her words and files; her offer and what he keeps; the steps to ask for more; and **Accept for Rs …** fixed at the foot. Once sent, **✓ Offer sent to …** with **Change** and **Withdraw** at the foot. The same content and order as the approved mock (sheet 3). A refused offer now says its real reason (for example that his offers are paused) instead of always "This job is no longer open". No database change. Built. |

### The legal base (decided 28–30 November 2026)
| | |
|---|---|
| A144 | **The customer's agreement for the repair is with the technician (D1).** Technicians who take jobs through the app run their own work and are not employed by Pechkas: he does the work, she pays him directly, and he is responsible to her for it; he chooses when he is online, which jobs he offers on and at what price, brings his own tools and pays his own tax. Pechkas runs the app, approves technicians by its rules, keeps a record of every job, takes its fee for finding him the job and running the app, and stands behind the guarantee. The owner chose this because it is how the app already works (cash straight to him, his own price, his own switch, nobody supervising). **Decided by the owner without a lawyer's reading**, knowing that the app's own rules (the lowest price, approval by rule, pauses) could still be read by a court as control, and that the terms cannot remove a customer's rights under consumer law. Built: the app's terms and the technician agreement say it in place of their two `[DECIDE WITH A LAWYER]` marks. The website's own /terms (old WhatsApp bookings) still says the technician works for Pechkas: marketing, to be changed to match later. |
| A166 | **The address search finds places by name, through Google** (the owner, 3 December 2026: he typed a restaurant's name on the map step of Post a job, found nothing, was told why and what Google's name search costs, and said "yes build it"). The phone's own map service knows streets and sectors only; Google's Places service, the one Google Maps uses, knows a restaurant, a shop or a hospital by its name. As she types, the places Google knows are listed under **Places from Google Maps**; a tap moves the map there, and she still confirms the spot herself. **The app holds no key**: the phone asks the database and the database asks Google with a key kept in Supabase Vault, so Google is sent the typed words and never her name, number or account, and Pechkas keeps nothing she typed. **It cannot pass Google's free amount**: Google gives 10,000 suggestions and 10,000 place look-ups free a month (about $2.83 and $5 per 1,000 after that, from price guides, to be confirmed on his Google Cloud screen); the database stops at 9,000 of each a month and 80 asks a day per account, and from there the phone's own search is used. Both limits are locked: paying for more is a new decision. Whenever Google cannot be asked (no key yet, switched off, a limit, no answer) the phone's own search stands in, so the box never stops working. On the iPhone, whose map is Apple's, the phone's own search stays (Google's terms). The office panel's Settings page has the card **Address search by name**: how it stands, this month's counts, **Try it now**, and the switch. **The privacy page already says that words typed in the map's search go to the map service (Google's on Android) and are not kept; it should gain the words "through Pechkas, without your name or number" the next time the website is edited** (this session could not open the website's repository). Migration **075** (`075_place_search.sql`), no new build; tests `placesearch.test.mjs`, `placewords.test.ts`. **Switched on the same day:** the owner ran 075, switched on Places API (New), put a server key in Supabase Vault (`google_places_key`), the check answered that it works, and his test phone listed places from Google Maps. Left for another day: that key can use all 32 Maps APIs and should be narrowed to Places API (New) and Routes API. |
| A167 | **Finding the job takes fewer taps and less reading** (the owner, 3 December 2026: he asked whether home, the kinds of work and their lists were easy to understand, saw three mocks beside today's screens, and said "build"). **Home:** the kinds of work under "More work" are three in a row, a large picture and the name, instead of two in a row with a small picture and a line of small words; home went from three screens long to two. The first three (AC, Electrician, Plumber) keep their big cards and their lines. **A short kind of work shows its jobs at once:** with 6 jobs or fewer (Helper, Cleaning, Welding today) there are no groups to choose first. **A group with one job is that job's own card** (Electrician's "TV" is now "TV wall mounting", with its price; a tap opens Post a job). **The "8 jobs" line under a group's name is gone**: it told the customer nothing. **His standing rule, the same day: every design must still work with more kinds of work and more jobs.** So all of this goes by count, never by a list made for one kind of work: a seventh job gives a kind of work its groups by itself; a second job makes a group of one a group again; home shows 24 kinds of work at most, then the first ones and one card, **All kinds of work**, which opens the full list; and the tests fail on a group, or a kind of work with no groups, of more than 10 jobs, so a long list is split instead of growing. No migration and no new build; tests `work.test.ts`, `jobs.test.mjs`. Built. |
| A168 | **The hours jobs run can be changed in the office panel** (the owner, 3 December 2026: "can I change the time of the night jobs… I want a setting in the admin or somewhere so I can change the time I want"; shown a short plan of two boxes, he said yes). | Jobs run 7am to 10pm as built. **Settings → Job hours** has **Jobs start at** (5am to 10am) and **Jobs end at** (8pm to 11pm): lists of times to choose from, each change confirmed first and kept with his name. The range is the guard: no technician is sent to a door after 11pm. The third time, "posted after this, it is for the next morning", is always one hour before the end and is not a setting of its own. Every rule already read these two numbers from the database, so no rule changed; every screen that said "7am" or "10pm" now asks the database (`day_hours()`), Help names no hour, and a job already waiting for the morning keeps its time. Migration `076_job_hours`; `APP_EDITION` 12. **Not done: the terms on the website (and their copy in the app) still say "7am to 10pm" and "after 9pm". The website's repository could not be reached, so that page must be changed before he chooses other hours.** The limits (5–10am, 8–11pm) were proposed to him and are his to widen or narrow by a later migration. | 3 December 2026 |
| A169 | **While the app is being tested, the hours jobs run can be any hours** (the owner, 4 December 2026, after setting 5am to 11pm at night and finding he could go no further: "since I am testing the app for now, I should be able to check and set any time within 24 hours"). Built the same day, database file **077** (`077_any_job_hours.sql`): **Jobs start at** offers 12am to 11am and **Jobs end at** 1pm to midnight; the two lists cannot cross. **Midnight in both is all day and all night**: a job goes out at once whenever it is posted, and a technician chosen late in the evening is due from the moment she chose him. To see the night screens by day he ends jobs at an hour that has passed. **For testing only, with made-up accounts.** Claude's proposal, not yet his decision: before the public launch the lists go back to 5am to 10am and 8pm to 11pm (A168), so no technician is sent to a door late at night; it is on the list of steps before the public, to ask him then. The terms on the website still say 7am to 10pm (see A168). | 4 December 2026 |
| A170 | **The identity check is a card and a live face, by Didit, the inDrive way; Didit keeps the card and Pechkas keeps its reference** (the owner, 4 December 2026, without a lawyer's reading: "lets build our system the same way as of indrive", then "first check with that company … and then keep as well and then give me a reference which I use to request the id from company"; if the company did not keep the cards, Pechkas would have kept them itself, and Didit does keep them). This **replaces the NADRA part of A119**: NADRA's own check (Verisys, and the Nishan Pakistan portal of February 2026) is for government bodies and regulated organisations such as banks and telecom companies, and the international identity companies have no live NADRA check. inDrive's published way is a photo of the ID card, a selfie, and a face match, checked by its own staff and software; Pechkas has no staff for routine checks (the standing rule), so Didit's computer does the check. **How it works:** the technician photographs his CNIC and takes a selfie on Didit's own page; Didit checks the card is a real card and matches his live face to it; Pechkas is told only verified or failed and keeps Didit's session number. **Still comes before his first job** (A119's timing is unchanged). **The reference is in the office panel** (Technicians → the technician → First jobs), to look his card up at Didit when there is an issue. **Didit keeps a card for the time the owner sets** (1 month to 10 years; a free account starts at 1 year), in the European Union (Ireland). About US$0.33 a finished check; US$10 of checks free a month with a work email. Nothing a person reads says "NADRA" (the two sentences in the app are changed; the legal pages on the website still say it and must be changed before the check is switched on for the public). An answer from Didit's test mode, which approves anybody, counts only while the secret `IDENTITY_SANDBOX` is `yes`; a check Didit sends to "In Review" waits until somebody decides it in Didit's console. No migration: the database already kept the company's reference. Built: the connection in `supabase/functions/identity/index.ts` with its tests, the panel's reference, the app's words, the steps in `docs/OWNER.md`. |
| A171 | **Until there is a budget for the identity company, Pechkas checks each technician's CNIC itself** (the owner, 4 December 2026, without a lawyer's reading: Didit's free US$10 a month is only for accounts opened with a work email, so every check would cost money: "we should switch it off and i check the cards by myself until we have budget for this", then "okay lets do it and make sure you make this system more professional for me, fast for me … ready made reasons of rejections or being accepted"). **This changes a standing rule**: a CNIC *picture* may now be kept by Pechkas, in private storage only the owner's login can open; a CNIC *number* is still never typed, stored or said anywhere. **This is also a human step in a routine check**, against the 13 November rule, and the owner chose it knowing that: no rule, customer or other technician can check a government card, and the company that can costs money. It is temporary: Didit (A170) stays built and switched off. **How it works** (migration `078_cnic_checked_by_pechkas`): the technician sends three photos from the app, taken with Pechkas' own camera: the front of his card, the back, and himself holding it (part 3 of his application, or **Send my CNIC photos** on his application and first-jobs pages). **He can take no job until the owner approves** (A119's timing unchanged). The office panel's new page **CNIC checks** shows the oldest waiting technician with his four pictures side by side (his profile photo and the three), a four-line checklist, one tap on **Approve**, or **Not approved…** with ten ready-made reasons (blurry, cut off, a copy or screen, not a CNIC, back missing, face unclear, face differs, name differs, expired, something else with a short note); each reason is a ready-made sentence telling him exactly what to do, shown to the owner before he sends it. The notification says only that a result came. A decision can be changed later; every decision is kept. Three sends a day at most. Customers see **"CNIC checked by Pechkas"**, never "identity verified" (that word stays for a company's check). **Who can see a card:** only the owner's login (not other staff, no customer, no technician; he cannot delete his own pictures, so a card cannot vanish after approval). Pictures he replaces, and those of an account that is deleted, are removed from storage by the owner's panel the next time it is open (the database cannot delete a stored file; the page says how many wait). **Switched off as built**: the owner switches it on from that page, and only one way (Pechkas or the company) can be on. **No AI**: reading a card or comparing faces by computer would send the cards to another company and cost money per check, which is what Didit already is; it waits with Didit. `APP_EDITION` 13. **Still to do before the public (the owner's, with a lawyer):** the privacy page, technician agreement and delete-account page must say Pechkas keeps these photos, who opens them and for how long; they live in the website's repository. Whether the welcome page may keep the word "Verified" with a hand check is his to decide. |
| A172 | **Sign-in codes by SMS are tried through Brevo, not Twilio** (the owner, 4 December 2026: Twilio costs about Rs 130 a code; he wanted "some cheaper option", found Supabase's phone settings switched off, could not sign up with the other companies on Supabase's list, opened a Brevo account and said "just tell me how to setup this"). Built the same day, with **no database file and no new build**: Supabase's **Send SMS Hook** hands each code to a new server function, `supabase/functions/sms/index.ts`, which checks Supabase's signature and passes the text to Brevo. The code goes to the number it is for (the new number when a number is being checked), to **Pakistani mobile numbers only**, and the code, the number and the key are never written down. Supabase still makes and checks every code; test numbers keep working. **The price, seen the same day on Brevo's own page:** 43.2 credits for one SMS to Pakistan, $4.71 for ten, so about $0.47 a code, the same as Twilio; the owner called it very expensive and bought nothing. **Not known:** whether Brevo's texts reach Jazz, Zong, Telenor and Ufone (never tried). The same function can send through a Pakistani SMS company (about Rs 2 to Rs 5 a code on their own price pages). Twilio (A107) stays written up for going back. WhatsApp codes (A162) are unchanged. **Before the public:** the privacy page must name the company that sends the codes. Steps: OWNER.md, "Real sign-in codes: Brevo SMS". **SendPK, a Pakistani company, looked at the same day (not decided, nothing paid):** it told the owner on WhatsApp that sign-in codes go from its shared short number 8584 at Rs 4.80 a text, the smallest pack Rs 10,000 for 2,083 texts. Its own price page asks, before that route is switched on, for his ID card, an NTN, its legal agreement and an OTP authorization form on a stamped letterhead, and the app's store link, and says the route is for Pakistani companies only. The same function can send through it (`sendpk`, built and tested, never tried with a real account). Steps and what to ask SendPK first: OWNER.md, "Real sign-in codes: SendPK short code". |
| A173 | **A customer waiting for offers sees the photos of the technicians who are looking at her job** (the owner, 4 December 2026, on his first real two-phone test, seeing a letter in a circle beside "1 technician has seen your job": "the image of the technicians should be present here instead of that letter", then "yes build it"). **This widens who sees a technician's photo, and the owner chose it knowing that:** until now a customer could open his photo only once he had made an offer on her job or was given it; now she sees the photo of every technician who opens her job while it is still looking for somebody, whether or not he offers. Still never his name, number or where he is. The photos close to her again the moment the job is taken, cancelled or closed (the man she chose stays open to her, as before); no other customer can open them. Built (migration `079_technician_photos`): the waiting screen shows up to four photos beside "… technicians are viewing your job" / "… have seen your job", in the same order as before. **Still to do before the public (website repository):** the privacy page and the technician agreement must say a technician's photo is shown to customers whose job he opens; `docs/store/data-safety.md` and `app-store.md` already do. |
| A174 | **A technician is always shown by his photo, never by a letter, and nobody goes online without one** (the owner, 4 December 2026: "we should never let any technician be without picture, including his picture should be on his profile each time, this is what inDrive is doing … there should be no option of having a letter"). Nobody could *join* without a photo already (the form does not send without one, the rules approve nobody without one, and a photo can be replaced but never taken away); the only accounts without one were those approved by hand before those rules (old test accounts). Built (migration `079_technician_photos`): **going online is refused without a photo** ("Add your photo to go online", with a button to the page where he takes it); a job he already has goes on. Everywhere a technician is shown to a customer it is his photo: the waiting screen, his offer, his profile, My jobs, the screen while he is coming (and the chat's header), the door check, the finished job. **In his own menu, Settings and Delete account he sees his own photo.** Where a photo cannot be shown (it is still loading, or the signal is bad) a plain grey person shape is drawn, the same for everybody: never a letter. On her map the technician's moving disc is a person shape too (a photo inside a phone's map marker is not reliable on older Android phones). **Customers have no photo and keep their first letter**: they are never asked for one. |
| A175 | **After "No thanks" a technician may offer again on that job; and the Choose button visibly counts the offer's time** (the owner, 4 December 2026, on his two-phone test: "once i just reject the offer then the job no longer shows to him which is wrong i think indrive does not handle it this way so fix these issues", and of the Choose button "i also saw no animation in this thing"). **This replaces the rule built with No thanks** (a declined technician was shut out of that job for good). Now the job stays in his list, his phone says the customer did not take his offer and that he can send another, and his new offer reaches her as a new offer, with its sound. **One guard, chosen by Claude so that No thanks still means something, and the owner's to change:** when she has said no to the same technician **3 times** on one job, that job is closed to him (he is told so); Pechkas Support can set this from 1 to 10 in Settings (1 is the old rule). Her other jobs always reach him. **The Choose button:** an offer waits 10 minutes (a setting, 5 to 60), not seconds as a ride's does, so the darker yellow that shows its time was moving too slowly to see. It now glides without steps, the time left is counted under his name every second ("9:41 left"), and a soft light crosses the button every few seconds. **Also put right, found while looking:** an offer sent again kept the time of his very first offer, so its card took the wrong place and its button showed most of its time used; it played no sound; Help told a technician about a note and − and + buttons his screen no longer has. Built (migration `080_offer_again`); no new build. The open question it left (a shorter time) is A176. |
| A176 | **An offer has a short time once it is on her screen: 60 seconds as built** (the owner, 4 December 2026, asked whether offers should wait a shorter time so the Choose button empties as inDrive's does: "yes make it but i think its even less than 2 mintues like look at the indrive timing"). **What he decided:** shorter, like inDrive. **What Claude chose in building it, his to change:** the figure (60 seconds: inDrive publishes no figure, and everything public says only that it is short; a customer here may also open a technician's profile before choosing), and that the short time starts **when the offer is on her screen**, not when he sends it. **Why not simply a one-minute offer:** a ride passenger is always watching the screen; a repair customer often is not. She is told by a notification, and a job posted at night gets its offers at 7am: an offer that lived one minute from sending would be dead before she opened the app, every time. **The rule now:** until she looks, an offer waits as before (`offer_minutes`, 10); the moment her job's screen shows it, her phone tells the database (`offers_seen()`) and the offer has `offer_seconds` left, never more than it had. The time left is counted by the database's clock, so a phone with a wrong clock still shows the right time. An offer that comes again, or whose price he changes, gets its short time afresh. The technician's profile page keeps counting the same offer and says so when it has run out. On his side the offer says "less than a minute left" and, when it has run out, that he can send it again. Pechkas Support may set 15 to 600 seconds (Settings → Jobs and offers). An older copy of the app, or a database without file 081, behaves exactly as before. Built (migration `081_offer_seconds`); no new build. **Not built, the owner's to ask for:** telling a technician by notification that his offer ran out unanswered. |
| A177 | **The offer card says nothing more than he approved** (the owner, 4 December 2026, on a screenshot of **Choose a technician** after A176: "you have made a few chnages here you have added unnecessary things here like remove the time from button remove these as well"). Three things are taken off: the time in figures under **Choose …** on each offer ("0:59 left"; the darker yellow crossing the button is the time, as on inDrive, and only a screen reader is told the time left); the line "Each offer waits a short time" under **Choose a technician**, on the waiting screen and on the page of offers; and the line "You check it is him, from his photo, at your door" on each card (since A174 every technician has a photo, so it was on every card; the check itself is unchanged and she meets it at her door). Parts in his price and a checked first job are still said, only when they apply. Nothing is added to an offer card again without him. Built; no database file and no new build. **The profile page's Choose button too** (the owner, asked, the same day: "yes remove it from there too"): "0:43 left on this offer" is gone from under **Choose … · PKR…**; the page still says "This offer has run out" in the button's place when it has. Built; no database file and no new build. |
| A178 | **Money is written "PKR", not "Rs", in the entire app** (the owner, 4 December 2026, beside a screenshot of inDrive's offers, "PKR750": "you have used the Rs which is wrong and we have to use PKR like indrive is using", then "this issue of rs should be fixed the in the entire app?"). Every price is now written the way inDrive writes it: **PKR2,800**, "PKR" then the figure with no space (the no-space form is inDrive's own; his to change, it is one line). It covers every screen of both sides, the office panel, every notification and every refusal the database writes, the settings list and the quiz. The word lives in one place on each side (`CURRENCY` and `rupees()` in the app, `rs()` in the database), and every refusal passes through one function that writes "Rs" and a figure as PKR, so no older file can bring "Rs" back. Notifications sent before the change are shown as PKR in the inbox. Nothing about money itself changes. **Not changed:** the four legal pages inside the app, which are copies of the website's pages and still say "Rs" in four places (they change with the website's pages, in the website's repository); the website itself; and anything a person typed. The older entries of this file and of the briefing keep "Rs": they are records of what was decided then. Built (migration `082_pkr`); no new build. |
| A179 | **The screen while a technician is coming shows one thing per step, and changes with each action** (the owner, 4 December 2026, on a screenshot of that screen pulled up: "we have all the things on the screen like there are no actions on the screens the screens does not change based on the action … alot of the information so makes difficult for the user to understand"; shown pictures, then a mock video of the movement: "yes build it"). The white sheet over the map now holds only what the step needs. **Chosen and on his way:** the headline (when he is due, then his minutes), him, Call, Chat. **At the door, one after the other:** the black button **I'm coming to the door** (or "I am at the door already"); then only his photo, **Is this Asad?**; then only her start code, large. **While he works:** one line, what she pays him after the work (or his new price, when he asks for one). Every step keeps two rows at the foot, **Job details** and **Emergency**. Everything else moved to a new **Job details** page: the job and its address, the start code before he arrives, his JazzCash or Easypaisa number, Tell your family, Report a problem, Report something unsafe, Find another technician and Cancel this job. Taken off the main screen as second ways to the same place: the start code shown before he arrives, the "Any note for …?" row (it opened the chat), the second "Tell your family" row (the green button on the map stays while he is coming), the round Safety button (the Safety button on the map stays), and the banner after Yes (the code itself appears). **The movement:** the sheet glides to the height the step needs and the new thing rises into place. Cancelling is one tap further away than before; he was told. The rule is now in the design rules ("One step, one thing"), and the other screens are to be gone through the same way, each shown to him before it is changed. No database file and no new build. |
| A165 | **Search learns the words people use** (the owner, 3 December 2026, after seeing pictures of it in the real app and the office panel: "build both"). When Search finds no job at all for what somebody typed, the words are kept **with no name and no number**: small letters only (digits are dropped, so a phone number, CNIC or house number can never be kept), 2 to 40 letters, six words at most, with how many times and the first and last day. The office panel's **Demand** page lists them under **Words people searched that found nothing**: choose **the job it means** and tap **Add**, and from then on Search finds that job by those words **on every phone, with no update of the app**; **Not a job** sets a phrase aside (and **Put back** returns it); **Add a word yourself** adds one nobody searched; **Remove** takes one out again. A phrase nobody types again for 180 days is deleted unless it was added; one account can add at most 20 phrases a day (a count per account for the day only, deleted the next day and with the account). **Keeping is switched off until the privacy page says that search words may be kept** (`search_keep_words` 0; the card's **Switch on**): the privacy page is in the website's repository, which this session could not open, so that line is not written yet. Adding words by hand works while it is off. Migration **074** (`074_search_words.sql`); tests `searchwords.test.mjs`, `work.test.ts`, `searchmiss.test.ts`. |
| A164 | **What she types in Search is already her description** (the owner, 3 December 2026, the same "build both"). She types what is wrong ("kitchen tap leaking badly"), taps the job, and lands **straight on the price**: her words are the job's description, shown as a row (**“…” · Your words · add a voice note or photo**) above her address, and **Post job** is one tap away. With no address saved on the phone the map comes first. With fewer than 10 letters typed (the database's own rule for a description), or when she taps **Not on the list?** (no job named), she is still asked to show the problem, with her words already in the box. Her own voice note, photo or typed words are never replaced; search words belong to the job tapped from that search and go when the job is changed another way. No database file: an update. The rule is `apps/mobile/src/post/said.ts`, tested in `said.test.ts`. |
| A163 | **Search understands how people really type** (the owner, 3 December 2026: "a person has to search in all job types and it is time consuming"; then "yes build it and yes Urdu words too"). The search box now finds a job by everyday words for it ("dripping", "no hot water", "not cooling"), skips the little words (my, is, nahi, hai), forgives a spelling mistake ("gyser", "frige"), puts the best match first, and understands **Urdu words typed in English letters** ("nalka leak", "pankha kharab", "bijli nahi hai", "pani garam nahi ho raha"). When no job has every word, it shows the closest ones under **Closest jobs**, with **Not on the list?** to say it in her own words; never an empty page. **The screens stay English** (the earlier decision stands): only what somebody types into Search is read this way. Free, inside the app, no outside service; it reaches phones as an update, no new build and no database file. The word lists are `SEARCH_MEANS`, `SEARCH_LEANS`, `SEARCH_SKIP`, `JOB_WORDS` and `TRADE_WORDS` in `packages/shared/src/work.ts`: a word people use that it does not know yet is one line there. |
| A162 | **Phone codes go by SMS now and by WhatsApp later; Google sign-in beside them** (the owner, 3 December 2026, the same day as A161, after seeing that phone sign-up would stay closed to the public until Meta approves WhatsApp: "let's choose SMS way", then **SMS now, WhatsApp later** when asked which). This puts phone codes back in A107's order and replaces that part of A161. He was told the cost first: about $0.47 (about Rs 130) for each code on Twilio's price page for Pakistan, until the app moves to WhatsApp. **Still as A161:** Google sign-in is set up now and is free; email through Resend (A108) comes later. Set-up: OWNER.md, "Real sign-in codes: Twilio SMS"; nothing in the app changes (`PHONE_CODE_CHANNEL` is already `'sms'`). **Suggested with the choice, to be shown to him before it is built:** Google as the welcome screen's big button, so fewer people use a paid code. A161's other two follow-ups (the Email button until Resend; a Google-account technician's number check, which SMS now covers) stand as written there. |
| A161 | **Until there is revenue, people sign in with Google and with a WhatsApp code; email through Resend and SMS come later** (the owner, 3 December 2026: "I think we should try Google and WhatsApp for now, until we get that Resend and SMS later"). The reason is cost: Google sign-in is free; a WhatsApp code is a few cents; one SMS to Pakistan is about $0.47 on Twilio's price page. This changes the ORDER of A107 (which said SMS now, WhatsApp later) and postpones A108; both stay the plan for later. **Nothing in the app changes yet**: `PHONE_CODE_CHANNEL` stays `'sms'` until Meta has approved Pechkas' WhatsApp sender and its code template in Twilio, because before that a WhatsApp code cannot be sent at all; until then only Supabase's test numbers sign in by phone, at no cost. Google is set up in Supabase now (OWNER.md, "Continue with Google"). **Not decided, and asked of the owner:** (1) which button is the big one on the welcome screen while phone codes are not open to everybody; (2) how a technician who joined with Google gets his number checked without SMS (Supabase sends a number *change* by SMS only today; a technician who signs in with his number by WhatsApp is checked already); (3) what the Email button does for the public until Resend is connected (Supabase's own test sender delivers only to the project's own addresses). |
| A160 | **The database files (migrations) are numbered: 001, 002, 003 …** (the owner, 2 December 2026: "each time I apply a new migration I should remember them by number, that previously I applied that migration, now next is this"). Every file in `supabase/migrations/` is `NNN_what_it_does.sql`, in the order they were written; the 72 that began with a made-up date were renamed and nothing inside them changed. The next change is always the next number; a number is never reused and a file never renumbered again, and the project's own check fails on a gap or a repeat. One migration, `073_numbered_migrations`, renames the records in the database to match, keeping each one's date; his check (`supabase/checks/1_which_migrations_ran.sql`) lists one line per number and reads a file as run under either name; the app says by number how far the database has been run. Built. |
| A159 | **The logo stays the machined screw head; the app icon is dark; on yellow the head has a thin dark edge** (the owner, 1 December 2026, after several rounds of new logo ideas — screwdrivers, screws, letters, symbols — and comparing the best of them with the current head: "just tell me which one is more better to keep", then "use the dark around … on the app icon"). Kept because it is the most finished, it is already on the app, the website and the cards, and a round head is Pechkas' own where a side-view screw is a common picture. Its two weak points are fixed: **the app icon is the yellow head on ink** (it was green; the opening screen and the Play banner are ink too), and **on anything yellow the head carries a thin ink ring** (the website's `MARK_EDGE`; files `pechkas-mark-on-yellow.svg` and `pechkas-logo-on-yellow.svg`), because the yellow head melted into a yellow helmet, shirt or screen and left only the slot. In the app the ring is on the menu's yellow top, the welcome screen's yellow page and the yellow buttons that show the turning screw. On ink, green, paper or white there is no ring. The new icon needs a new phone build (version 1.0.2). Built. |
| A158 | **The offer notification plays the same sound, "Ringing", when the app is closed** (the owner, 1 December 2026: "yes same sound offers only, keep the buzz", then "build it"). Only the "New offer on …" notification; every other notification keeps the phone's normal sound, so Ringing keeps one meaning. The phone gets a second notification category, **Offers**, with that sound and the same short buzz as every notification; she can change or mute it in her phone's settings. With the app open she hears only the in-app sound, never both. On silent or Do Not Disturb the phone decides, as for every app. The sound file has to be inside the app, so this needs **a new build** (version 1.0.1; the build before it gets no more updates) and one migration, `…_offer_sound`, which is safe to run first: a phone on the old build shows the notification with its normal sound. Not built: a sound for technicians. Built. |
| A157 | **The offer sound is "Ringing", with no vibration** (the owner, 1 December 2026, choosing by ear over many rounds: "I like the middle one", then, after a mock with a one-second buzz like the ride app's, "I like that same without vibration"). Three soft water drops, each a nearly pure note that bends up into its pitch and keeps ringing, so the three build into one chord; one second long; as loud as the well-known ride app's offer sound it was measured against (that sound was measured in the owner's own screen recording for its length, loudness and clarity only: no note, rhythm or recording of it is used, and its notes do not bend). It plays for every offer that arrives while she has her job open, the same sound each time (the earlier "short version for later offers" is gone), once for offers that arrive together and never twice within 3 seconds; the iPhone's silent switch is obeyed and her music dips for a moment. Made from nothing by `scripts/offer-sound.py`, which makes the same file again. The notification with the app closed got the same sound next (A158). Not built, and his to ask for: a sound for technicians, and registering the sound as a mark (a lawyer). No migration. Built. |
| A156 | **Every built feature is shown, even before it is switched on** (the owner, 30 November 2026: "make sure to always show all the things … if I don't see the buttons etc in the app how would I know that something has been built but I have not yet worked on that to make it live … it should be a rule as well"; he will not make the app public until everything is set up). A button, step or row whose outside service or setting is not ready is drawn all the same, and a tap says exactly why: "… is not switched on yet", what to do instead, and the exact switch under **Show details**. Done now for **Continue with Google** on the welcome screen (Supabase's Google provider), the technician's **identity check** (part 3 of his application, his application page, Your first jobs), the **rules quiz** row, **Tell a technician** (the Play Store link) and **Hear it** (a phone's Urdu voice). Only a rule outside Pechkas may hide one: Google sign-in stays off the iPhone (Apple 4.8). A standing rule for every new feature (CLAUDE.md, DESIGN.md). No migration. Built. |
| A155 | **The last older screens, in the new style** (the owner, 30 November 2026: "which other screens are still on the old design?", then "make mocks for all five in order" — 21 screens — then "build all five groups into the app"). (1) **The customer's job after the work starts** keeps the map and its one sheet while he works: "Asad is working on it", the round buttons, how to pay him, and a **new price** as the sheet's first card with the figure large, his words and photo, a black **Approve** and a grey **Decline** (declining still asks once more and says she pays only the visit fee); when he says it is finished, **Is it working?** is one page: his before and after photos, what she pays him and his JazzCash or Easypaisa number, a green **Yes, it works** and a grey **Not finished yet**. (2) **The guarantee claim**: **It has failed again** is a page with the guarantee in green and **Show it** (photo or video) before the words, then a **Claim sent** page; on her job the claim is four steps that tick as they happen (sent, he answers, he comes and fixes it, she checks). (3) **Emergency**: a red top that says Pechkas has been told, the four numbers, Write to Pechkas Support, **Pressed by mistake** at the foot, then a calm page with **Back to my job**. (4) **The technician's Guarantee claims** is a green top and a list; each claim opens on its own page with **I’ll come** (then a list of times within 48 hours) or **This isn’t my work**, **It’s fixed** and the appeal as steps of that page; **Your first jobs** has a progress bar and each step's one button on its right; **Checks** is one card per request with when, where, the fee and the answer-by time. (5) **The pages inside My account** drop the card inside the page: each part's contents sit straight on its page with big buttons. Every rule, figure and word is the database's as before; no migration. Built. |
| A154 | **A technician's job in progress, the inDrive way** (the owner, 30 November 2026: "these all … need a redesign", then the 20 mocks in the gallery's order, then "build these into the app"). While he has a job, his screen is **the map with her pin and one sheet over it**, as inDrive's driver on a trip: one line saying where the job stands (green; yellow while he waits for her; brick when she says it is not finished), the job and its picture, her first name, address and the money, round **Call / Chat / Map / Report** buttons, and **one big yellow button for the next step** (I am on my way → I have arrived → Enter the start code → Work finished); the rarer ways are quiet links under it (**I’m running late**, a quick choice from below; **I can’t come**, a page). Everything with something to fill in is **a page of its own** with Close at the top and its button at the foot: the start code at the door (four big boxes, the photo before), **Cannot get in?**, **I can’t come**, **Report a problem**, **Request a new price** (− and + by Rs 100) and **Work finished** (photos, parts and receipt, the video, the note, the fee and what he keeps). Emergency is a soft red row lower down; **Jobs near you** takes him to the list, which shows his job as a card to come back to. **My account** is a green top with what he owes, when it is due and **I have paid**, three numbers (jobs this month, collected, rating) and one list of rows, each opening its part on its own page. The camera's permission card is white with a yellow button. "You are approved" now shows only on a phone that showed him his application while he waited (an already-approved technician went straight to it after the A153 update). Every rule, figure and word is the database's as before; no migration. Built. |
| A153 | **A new technician's start, the inDrive way** (the owner, 30 November 2026, after his recording of inDrive's driver sign-up, several mock rounds and two videos: "A", then "fix all of them", then "build all these now"). The order: sign up → "I am a technician" → **Earn with Pechkas** (inDrive's "Get income with us") → **Choose your work** (a list with the 3D pictures, up to 6) → **1 Personal information** (his photo, after a guide page with one right and three wrong examples, on Pechkas' own camera; and his full name, the **one** place his name is asked; an email account's mobile number here too, checked by SMS there and then) → **2 Your work** (kind of work, years from a list, an optional code from the technician who told him; Next saves the application) → **3 Your identity** (only while the identity check is switched on: a card guide, then the identity company's own pages) → **Thank you**. Each part has inDrive's shape: "Close" and "Help" at the top, grey boxes, "1 of 3" with a bar, a round back button and Next, red "Fill in information" under a missing box. Afterwards his technician page shows **Your application**, each step ticked or with its button, updating by itself; "You are approved" once; the first time he goes online, **Is this where you usually work?** sets his home area. **Nothing is asked twice**: no first-name page for a technician, no "Check and send" page, one application page, and **no sectors question**: jobs reach him by distance, and a technician with no sectors counts as covering all of Islamabad wherever a rule read his sectors (a job with no pin, Ask again, risky work, opening a sector). The approval notification is the one the app already sent ("You can start taking jobs"). His face is still taken twice (his Pechkas photo and the identity company's selfie) unless the company chosen in D37.2 accepts our photo for its match. Migration `…_technician_start`. Built. |
| A152 | **Damage at a customer's home: the simple plan (D3).** The technician who did the work is responsible for damage he causes and for putting it right; **Pechkas does not pay for damage**. She reports it through **Help**, the job, **Something got damaged** (a two-tone picture of a cracked tile, as every problem row now has one, for people who read little), which opens Message Support with **Photo or video** and **Voice note** first and big, words optional. Pechkas Support compares her photo with his before photo, decides and tells both in the app; a technician who caused damage and does not put it right can be paused or removed (the existing pause). The owner chose this over an eight-screen process (warnings before work, a "make it right" answer, automatic stops, mocks kept at https://claude.ai/artifact/11WyooFbdtJZQa9kwRDLsg) because many customers cannot read well and damage should be rare: **count the damage messages for a few months, and build a fuller process, with pictures and voice, only if they are frequent**. A Pechkas damage cover or insurance is for later, when there is money. Decided by the owner without a lawyer's reading. The terms and the technician agreement say it (the agreement also: tell the customer before touching something likely to break). No migration. Built. |
| A145 | **"How will you use Pechkas?" as two big picture cards; pictures anyone can understand** (the owner, 29 November 2026: the old page was confusing; "nearly half are uneducated", so pictures must say it to somebody who cannot read). The first question after signing in is now two big cards, one under the other, one tap each: **I need a repair** on yellow with a woman pointing at her overflowing sink, **I am a technician** on green with a repairman holding his toolbox and spanner, in soft 3D (made for this page, not the welcome pages' pictures, which he did not want reused; realistic people were made and not used, because they read as photographs of strangers). The duplicate picture card, the small cards, the tick and the pale Continue button are gone; the next screen still repeats the choice with Change. The rule for every picture that stands for a choice or a problem is in DESIGN.md. No database change. Built. |
| A146 | **The search reaches all of Islamabad in 2 minutes 30 seconds** (the owner, 29 November 2026, seeing the waiting screen count down 7:44: "no one can wait for this much long"; he chose 2 minutes 30 seconds and to keep the clock). A new job still reaches technicians within 5 km first and grows evenly to all of Islamabad, but in 2:30 instead of 8 minutes, so the first countdown on her waiting screen starts at 2:30. "Still looking?" and "No offer yet" are unchanged (the second still comes 20 minutes after posting for a job today). The time is now kept in seconds (`search_full_seconds`, 150), which the office can change in Settings between 1 and 30 minutes. Migration `…_search_seconds`. Built. |
| A147 | **The waiting screen done the inDrive way** (the owner, 29 November 2026, after sending a screen recording of inDrive and approving the fifth mock video: "build that video that i am finalizing"). One clock, 2:30 to all of Islamabad, then no clock and a full bar; the heading turns every 4.5 seconds through lines that are all true ("Searching for a technician", "Offering your price · 6 technicians nearby", "Waiting for offers · You choose who comes", "Searching further", then "Still searching · Reaching all of Islamabad"). Over the sheet, in turn: "3 technicians are viewing your job" (who has it open on their phone now, new: `viewing`, a technician's open request page tells the database every 15 seconds and counts for `viewing_seconds`, 40, which the office may set 20 to 120) and "9 technicians have seen your job" (everyone who ever opened it). "Still looking?" comes with 45 seconds left, with **Keep searching** and **Cancel this job**. When an offer comes, a sound plays, the search slides down off the screen and the offer cards come up over the darkened map, each rising from below in the order they came; one whose time is up slides off to the left; on **Choose**, a darker yellow grows from the right towards the left as the offer runs out. When none is left, the search slides back up. The sound was a placeholder until the owner chose it (A157); a sound for technicians and a sound with the app closed are not built. Migration `…_viewing_now`. Built. |
| A149 | **A job posted at night goes out at 7am** (the owner, 29–30 November 2026, after three advisers' review and the mock: "build the previous and the rest"). Jobs still run 7am to 10pm. A job posted from 9pm to 7am is held and goes out at 7am, first in line, and nobody is buzzed about it before then. Post a job says "Goes out at 7am" on the button instead of the "Tomorrow morning" row, and shows a card: "Water or power emergency now?", two pictures with a hand closing the main water valve and switching off the main switch, and 1122 Rescue and 16 Fire brigade. Her waiting screen says "Your job goes out at 7am". At 7am she is told "Your job has gone out"; once the search has reached everybody, each technician gets ONE notification, "3 jobs are waiting near you", not one per job. The no-offer message waits an hour after 7am. **Guards against jobs posted for fun:** at most 2 jobs a night per account (office 1–5), and the flag "night jobs with nobody ever chosen" (3, office 2–20); a flag only. **A record of night jobs** with no name, address or phone (when, which work, which sector, offers, what became of it), which outlives an account, read in Admin → Demand → "Jobs posted at night". Migration `…_night_jobs`. Built. |
| A150 | **Technicians may offer at night, for the morning** (the owner, 30 November 2026: "some technician can also offer at night"). A technician who opens the app at night sees the night jobs, anywhere in Islamabad, marked "Goes out at 7am", and may make an offer: it is **held**. She sees nothing and nothing can choose it. At 7am it goes live only once he is online with his location (he is awake, and Google's minutes are measured from where he really is) and only if every rule of a new offer still lets him; at 7am the search is near first, so a far technician's offer waits up to 2½ minutes. An offer still held an hour after 7am (office 30–180 minutes) is dropped quietly, with no mark against him. Choose automatically counts an offer only from the moment it goes live. Migration `…_night_jobs`. Built. |
| A151 | **Once she has chosen him, the screens work the inDrive way** (the owner, 30 November 2026, after two inDrive screen recordings and the mock video: "B build it", then "yes build it"). One sheet over the map that opens tall and settles low: a green strip, one headline (due by, arriving in ~4 min, has arrived and waiting at your door), the start code like a number plate, round buttons (him, Call, Chat, Safety), a note for him, how to pay him, Tell your family, then the job, Report a problem, Emergency soft red and lower (his choice, like inDrive's "Call 15"), and Cancel at the foot. **I'm coming to the door** at the door tells the technician once. **His own JazzCash or Easypaisa number** (he types it in My account) is shown with his name to the customer of a job he is doing, to pay him directly; a Copy button needs a new build, so for now the number is pressed and held to copy. The chat is a messenger with a call button, quick replies and what happened. **Calls stay the phone's own call (option B)**: no in-app calling at launch. On going around Pechkas, the owner agreed: numbers stay limited to the job, and value (the guarantee, Support, the 7% repeat fee) keeps people; a finished job says "Only jobs booked on Pechkas have the Pechkas guarantee and Pechkas Support". Migration `…_coming_screens`. Built. |
| A148 | **Post a job's price step, and the waiting screen's price, show only what matters now** (the owner, 29 November 2026: "keep some logic in the backend and let it appear in actions", with inDrive's fare screen as the example; a new design rule, DESIGN.md section 1). The price starts at the usual price with no label; a line appears only when she moves it (the usual price, or the lowest). The job is large at the top with its picture in a white circle (never yellow on yellow), everything she acts on in one sheet at the foot; on a short phone the top folds into a row. No step bar on any of the three steps. **Choose automatically** can be switched on before posting. Her address stays; the time shows only after 9pm; the voice note and photos row goes. How Pechkas works (pay after the work, the visit fee, the guarantee) is shown until her first job is done; after that the visit fee is one quiet line by the button. On the waiting screen the usual price and the raises left go: + shows "was Rs …" and the Raise button. No migration. Built. |

### Trust and safety

| # | Decision |
| --- | --- |
| A25 | **No CNIC number or image is ever stored**, only that it was checked, when, by whom and how. *Reworded 17 November 2026:* a technician is approved by the app's rules, trade by trade (A85–A98), never by a check in person or a video call. Identity is checked only by an outside identity service once one is connected (A88); technicians approved before D37 keep the date Pechkas staff saw their identity, until the owner's deadline. |
| A26 | **Flags are only flags.** Nothing suspends, blocks or charges anybody automatically. A person looks first. |
| A27 | **A customer can block a technician** after a job. **He is never told.** |
| A28 | **Ratings stay hidden** until both sides have rated, or 48 hours pass. A technician shows "New" until he has 3 ratings. |
| A29 | **Before he is chosen**, a technician sees the customer's first name and sector only. The address and phone number come once he is chosen, and only while the job is on. |
| A30 | **Applying to be a technician is free**, and nobody may charge to join. |

### Accounts, language and contact

| # | Decision |
| --- | --- |
| A31 | **Sign in with a mobile number or an email code** (6 digits). Google sign-in on Android. Nothing opens before signing in. |
| A107 | **Sign-in codes go by SMS through Twilio** (D20, 22 November 2026), connected in Supabase's own phone settings: the app is unchanged. Only Pakistan is allowed in Twilio, SMS pumping protection is on, codes last 5 minutes, and Supabase limits how many are sent an hour. **WhatsApp comes later**, through the same Twilio account, once the business is registered (D2) and Meta approves Pechkas' WhatsApp sender and code template: then WhatsApp becomes the first choice, with "Send by SMS instead". Numbers already checked by SMS stay checked. Not ready until a real code has arrived on Jazz, Zong, Telenor and Ufone. |
| A108 | **Email sign-in stays, sent through Resend** (D21, 22 November 2026) from `no-reply@pechkas.net`, connected as Supabase's own email sender: the app is unchanged. It is the way in for family abroad (only Pakistani mobile numbers sign in by phone), for somebody whose SMS does not arrive, and on iPhone until there is more than phone and email there. Resend's free plan: 100 emails a day, 3,000 a month. The email is `supabase/email/sign-in-code.html`, in Pechkas' colours. Not ready until a real code has arrived at an address outside the Supabase team. |
| A32 | **One account, two modes** (customer and technician), like inDrive. |
| A33 | **The app is in English only.** The website is English too, keeping the Roman-Urdu brand lines. Customers may still send a voice note in Urdu. |
| A34 | **Pechkas has no email address.** Everything is on WhatsApp. |
| A35 | **Working hours are 7am to 10pm, every day.** |

---

## Not decisions — setup jobs

Steps for each are in `docs/OWNER.md`:

- Connect the SMS company (D20) and Resend (D21).
- Upload `google-services.json` to Expo, so phones get notifications.
- Open the separate bank account with a Raast ID and type it in Admin →
  Money → Where technicians pay (D15, A103).
- Type the first-job numbers in Admin → Settings → First jobs (A102).
- Set your own phone as the office's alert phone (Admin → Jobs → Alerts on
  your phone).
- Put the app in the Play Store's closed test, then ask for "please update"
  only once edition 4 is in the store.
