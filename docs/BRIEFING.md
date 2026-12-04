# Pechkas: a complete briefing for an adviser

_Written 16 November 2026, updated 4 December 2026, from the two repositories as they stand today
(app `zaibprops-code/pechkas-app-bidding`, website `zaibprops-code/Pechkas`).
Every rule below is something the code actually does, not a plan, unless it
says "open" or "not built"._

**How to use this file.** Paste it into a new conversation with Claude and
say something like: *"This is my business. Help me decide D16"* (or any other
number), or *"What should I decide before launch, and in what order?"* The
numbers (D1…, A1…) are the same as in `docs/DECISIONS.md`, so whatever you
decide there can be built straight away in the repositories.

---

## 1. What Pechkas is

- **A home-repair business in Islamabad.** The trades are AC, electrician,
  plumber, CCTV and door security, Wi-Fi and internet, UPS and inverter, solar, home
  appliances, carpentry, painting, computers, water tank cleaning (A125), cleaning (A126, A129), masonry and tiles, garden and welding (A134), and a helper booked by time (A135). Brand lines: "Har pech ka
  hal" and "Khara kaam, khara daam".
- **The owner is one person, Muhammad Zohaib Khan.** He is not a developer.
  He tests on an Android 9 phone and has no Mac. Claude writes all the code.
- **The app is the product. The website is marketing.** The owner's rule
  (16 November 2026): building the app is the only purpose. The website was
  built first, but now it only tells people about Pechkas and sends them to
  the app. **Nothing in the app follows the website.** Where they disagree,
  the app is right and the website is changed later.
- **The two pieces:**
  1. **The website, pechkas.net (marketing).** A fixed price list for each service,
     area pages, safety guides for emergencies, seasonal campaigns,
     referral cards and a careers page (`/join`). People book on WhatsApp
     or through `/book`, and a small office "job book" (`/admin`) tracks
     those jobs. It runs on Vercel with Supabase behind it.
  2. **The app, "Pechkas", for Android and later iPhone (the product).** It works by open
     bidding, like inDrive for home repairs:
     - a customer posts a job and names her price;
     - checked technicians accept that price or ask for more;
     - she picks one.

     It is built with Expo (React Native) on a Supabase database. The
     office runs it from a web admin panel.
- **Where it stands:**
  - The app is built through "phase 8", D37, the new A5 (payments
    count at once), D38 (launch offers) and A104 (the first-job price
    limit on the work, not parts).
  - It is **not open to the public yet**: only test numbers can sign in
    by phone. The owner's order (A161 and A162, 3 December 2026): Google
    sign-in (free) and phone codes by SMS now, WhatsApp codes once Meta
    approves, email through Resend (A108) later. The SMS company being
    tried is Brevo (A172, 4 December 2026), because Twilio costs about
    $0.47 a code; Brevo's own price page then showed the same, about
    $0.47 a code to Pakistan, so nothing was bought and the company is
    still to be chosen. SendPK, a Pakistani company, quoted Rs 4.80 a
    text from its short number 8584 (smallest pack Rs 10,000); the same
    function can use it, but its page asks for an NTN and stamped forms
    first. Not decided.
  - The Play Store closed test (12 testers for 14 days) is the next store
    step.
  - The app is on **edition 8**: six database changes (D37's two, A5's,
    D38's, A104's and A105's) and one new build go out together.
  - **From that build on, the app updates itself**: most changes reach
    phones without a new build. The owner's test phone gets every change;
    store users only when he says so. If an update needs a database change
    he has not run yet, the app shows "Waiting for a database update"
    instead of breaking.
- **Contact:**
  - No email address, on purpose. Everything goes through WhatsApp.
  - Working hours are 7am to 10pm, every day.
  - English only, on the screens and on the website. Customers may still
    send a voice note in Urdu.

## 2. The owner's standing rule (13 November 2026)

Every decision is held to this rule:

- **The app runs by its own rules**, so everyone is treated fairly and kept
  safe without a person deciding each case.
- **The owner cannot be present anywhere.** He cannot travel to watch a
  technician work, and he has no homes of friends or family to use as
  tests.
- **The office stays out of routine steps.** A person is needed only for
  exceptions: a safety report, a dispute or an appeal.
- **Before any design needs a person, look for something else that can do
  the step instead:** a rule, a check in the app, the customer's
  confirmation, or another technician's check. If a human step truly
  cannot be avoided, say so and explain why.
- **Never promise anything the app cannot actually do**, on the website or
  in the app.
- **No calls.** The owner cannot take phone or video calls. An exception
  reaches him as a written item in the office panel, which he answers in
  his own time.

- **The app comes first** (16 November 2026). Every decision is made for
  the app on its own merits, never copied from the website. The website is
  marketing and follows the app.

The following follow from the same principles:

- **Never invent figures.** No prices, ratings, reviews, job counts or
  statistics that are not real.
- **Unknown values stay as visible placeholders**, such as `[PRICE]`.
- **No CNIC number or image** ever enters the code or the database.
- **No decoration.** The owner rejected truck-art and ajrak as looking
  unprofessional.
- **The app is Pakistani in how it works:**
  - voice notes in Urdu;
  - landmarks next to the map pin;
  - the guard at the gate;
  - parts paid against a shop receipt;
  - the family told who is coming.

## 3. How a job works in the app, start to finish

1. **Signing in.**
   - **Ways to sign in:** a mobile number with a 6-digit code, an email
     code, or Google on Android.
   - **Nothing opens before sign-in.**
   - **One account has two modes**, customer and technician, and you switch
     between them in the menu. You cannot switch in the middle of a job.
2. **Posting a job.** Three steps, one thing on each screen (A109):
   - **The job** is chosen before, on home or search; the top of every step
     shows it with **Change**.
   - **1 · Show us the problem:** a big record button for a voice note (up to
     1 minute), a video (up to 20 seconds), photos (up to 4), or a few
     words. One of them is required (A113).
   - **2 · Where:** the map fills the screen. The street and sector are read
     from the pin; she types only the house number. **Anywhere in
     Islamabad**, Bahria Town and DHA included; elsewhere she is told
     "Islamabad only, for now" (A111).
   - **3 · Her price:** it starts at the usual price, in steps of Rs 50, and
     cannot go below the job's lowest: **60% of the usual price**, which the
     office can change (A112). No day to pick: **every job is as soon as
     possible** (A110).
   - **Price range:** once there are 10 finished jobs of that kind in 90
     days, she sees the middle half of what such jobs really cost.
3. **Offers.**
   - **Who sees the job:** approved technicians in that trade and sector
     who are online and near the job: within 5 km of where they are (sent
     from the phone while the app is open; location is needed to be
     online), growing evenly to all of Islamabad in 8 minutes (A114). With
     no recent position, his home area; with neither, his sectors.
   - **While she waits:** her map with the search growing, how many
     technicians have looked, with their photos (A173), and an **automatic
     choice**, off by default: the first technician who accepts her price
     is chosen for her (A115). Before he is chosen, a technician sees her first name
     and the sector only, never the address or phone number.
   - **What an offer can be:** he accepts her price, or asks for more, up
     to 2× her price.
   - **What an offer must say:** no time at all. Google Maps works out how
     far he is (A115, A116).
   - **How long it lasts:** 10 minutes, after which he can renew it.
   - **What she sees:** his first name, his years of experience, his
     checks, his rating ("New" until he has 3 ratings), and reviews
     without the reviewers' names.
4. **When nobody offers.**
   - **She is told:** after 20 minutes for a job today, or 3 hours for a
     later day.
   - **She can:**
     - raise her price by Rs 200, 500 or 1,000, up to 3 times;
     - keep waiting.
   - **A job nobody took closes at 10pm on its day.** Jobs run 7am to
     10pm; a job posted after 9pm is for the next morning (A116). The
     owner can change both hours in the office panel (A168); while he
     is testing, to any hours, also all day and all night (A169).
5. **She chooses one offer.**
   - The job is locked to that technician.
   - **He is due** at her choice plus his Google minutes (or 60 minutes
     when Google has none), and **late 15 minutes after that** (A116).
   - He now sees her address and number.
   - She gets a **start code**.
6. **The visit.**
   - **He taps On my way, then Arrived.** Arrived is checked by GPS against
     her pin: within 100 m, with an accuracy of 50 m or better.
   - **At the door** she confirms his photo ("Is this Imran?"), then gives
     him the start code.
   - **He takes photos** before and after the work.
   - **If the price has to change**, it is a request with a reason and a
     photo, and she approves or declines it. If she declines, she pays
     only the **visit fee, a flat Rs 300**, all of which goes to him.
   - **Chat** is text only. There is also a button to tell her family, an
     emergency button, and a button to report a problem.
7. **Finishing.**
   - **"Work finished" does not close the job.** It closes when she taps
     **Yes, it works**, or after 24 hours with reminders.
   - **"Not finished yet"** sends the job back to him with a reason. The
     second time, the office decides.
8. **Paying.**
   - **She pays him directly**, in cash, by JazzCash or by Easypaisa.
     **The app never holds money.**
   - **He then owes Pechkas commission** on the labour only.
9. **Afterwards.**
   - **Ratings:** each side rates the other. Ratings stay hidden until both
     have rated, or 48 hours have passed.
   - **Blocking:** she can block him. He is never told.
   - **Book again:** reposts the same job.
   - **Ask again:** holds her next job for him alone for 10 minutes.
   - **The guarantee button** ("It has failed again") covers 30 days for
     repairs and installations, and 7 days for services.

**When something goes wrong** (each case has a rule; details in section 6):

- **Cancelling** is always free for the customer until she gives the start
  code.
- **The technician cannot come:** the same job goes back to the other
  technicians.
- **The technician is running late:** he tells her a new time, at most
  twice per job.
- **Nobody is home:** he can report it.
- **The customer does not pay him:** he can report it.
- **The work fails within the guarantee:** another technician fixes it at
  Pechkas' cost.

## 4. Money

| Rule | Detail |
|---|---|
| **Commission** | 10% of the **labour** only, which is the agreed price minus parts that have a shop receipt. Rounded down, so odd paisa stay with the technician. |
| **Repeat customer** | 7% when the same customer and technician finished a job together in the **12 months** before she chose him for this one (A105, 22 November 2026). Measured from the moment she chooses him, when the rate is fixed. Locked, and stated in the agreement. |
| **No commission on** | Visit fees, parts, guarantee repairs Pechkas pays for, cancellations, no-shows and unsuccessful visits. The rule (A67) is that Pechkas earns only on completed repair labour the customer has paid for. |
| **Credit limit** | Rs 3,000. Once he owes more than that, his new offers stop until he pays. |
| **Due dates (D36)** | Each fee is due 14 days after it is posted, with 3 days of grace. From day 18 his new offers stop while it is unpaid. There is no late fee and no interest. Payments pay the oldest fees first. |
| **Paying Pechkas (A5, 17 November 2026)** | He taps "I have paid" with the transaction number and a screenshot, and **it counts at once**: what he owes drops straight away. Each transaction number can be used only once, and nothing calls a payment "verified". The office only acts when money did not arrive: for 30 days it can mark a payment **Not received** or **Received less**, which puts back exactly the missing amount and flags him. **A second time within 90 days pauses his new offers** until the office lifts the pause; he appeals in writing, and an appeal unanswered for 3 days shows as a reminder. The Money page lists "Payments to check", and the office is told at most once a day. He pays into a separate bank account with Raast, used only for Pechkas (A103, 18 November 2026), which moves to a business account in Pechkas' name once the business is registered (D2). |
| **Launch rate (D38, 17 November 2026)** | 5% of the labour instead of 10% (or 7%), on his jobs in a trade **after his first 3 good jobs** there. It lasts until 90 days after that trade is approved, and never more than 12 months after his 3rd good job; it ends at midnight in Islamabad. The rate is fixed when the customer chooses him and is shown, with its end date, before he offers. **Only for technicians who apply by a cut-off date, which is not set yet, so the offer is off** (D38.1). |
| **Referral credit (D38)** | Rs 1,000 for each technician he brings in with his code, at most 5. Earned when the newcomer's 3rd first job counts as good **and** the 30-day "Not received" window has passed on the payments for all 3; shown as "Pending" until then, and kept afterwards. It only lowers what he owes Pechkas: never cash, never a payout, and it never counts as his own payment for his first jobs. "Tell a technician" sends an Urdu and English WhatsApp message that says plainly he gets a small credit; the button appears only once the office has saved the app's store link. A flag shows unusual referral patterns. |
| **Guarantee reserve** | 20% of every commission. When it runs out, Pechkas pays from its own money. On a 5% launch job that is 1% of the labour. |
| **Google's name search (A166, 3 December 2026)** | The address search asks Google's Places service. Free up to 10,000 suggestions and 10,000 place look-ups a month; the app stops at 9,000 of each, so it costs nothing. Past that it would be about $2.83 per 1,000 suggestions and $5 per 1,000 look-ups (price guides, December 2026; to be confirmed on the Google Cloud billing page). Raising the limit is a new decision. |
| **Visit fee** | A flat Rs 300, set in Settings. Owed only after a real visit at which she declined a new price. The technician keeps all of it. |
| **Ledger** | Double-entry and written once. A mistake is corrected with a reversal, never an edit. No balance is stored: it is always worked out from the ledger lines. |
| **Customer discounts** | None. A64 says there is no compensation, wallet, credit or discount at launch, and D38 kept it that way. |

## 5. Trust and safety: how a technician becomes approved (D37, 13 November 2026)

**Approval is by rule, trade by trade. Nobody meets the technician, and the
office no longer presses Approve.**

1. **He applies.** Applying is free, and Pechkas never charges to join.
   - **Not asked:** no CNIC, no gender, no date of birth.
2. **The person is approved** once three things are true:
   - his number has been checked by SMS;
   - his face photo is in;
   - he has passed the rules quiz (once the quiz is switched on).

   **His photo locks with his first job**, and changing it needs the
   owner's approval.
3. **His first 3 jobs in each trade are a trial:**
   - customers see "New on Pechkas" on his offers;
   - basic job types only, one job at a time, and his **work** may come to
     at most **Rs 5,000** (A104): parts with a shop receipt are not
     counted, and his offer can say how much of his price is parts;
   - if he asks a new price during the job and its work is over the
     limit, both sides are told; she may agree, and then the job goes
     ahead but does not count as one of his 3;
   - after each job the customer answers four questions: was he on time,
     did he explain the work, did he leave it clean, does it work.
4. **A trial job counts as good when all of these hold:**
   - all four answers were yes;
   - his before and after photos are in;
   - no guarantee claim stands against it;
   - the commission on it is paid (a payment he sends in the app counts
     for this 3 days after he sends it; if the office later finds it did
     not arrive in full, the job waits again until he pays the rest);
   - the customer is real and separate from him: a different checked
     number, a home far enough from the other trial customers, and not
     counted before.
5. **Three good jobs plus verified identity approve the trade.**
   - **Verified identity** means his CNIC card checked and his face
     matched to it. **Until there is a budget for the identity company,
     the owner does this himself (A171, 4 December 2026)**: the technician
     sends three photos from the app (front of the card, back, himself
     holding it) and the owner approves in the office panel, or taps a
     ready-made reason. Customers then read "CNIC checked by Pechkas". The
     identity company Didit (A170, the way inDrive checks drivers) is
     built and switched off, for later. Neither is a NADRA check: NADRA's
     own check is for banks and other regulated organisations.
   - **The owner decided (A119, 26 November 2026) that it comes before
     the first job**: once the service is switched on, nobody takes any
     job until his CNIC is checked. Everything is built; **the owner has
     not yet switched the check on** (office panel → CNIC checks, after
     database file 078), so today nobody can leave first-job limits.
6. **Pauses happen by rule:**
   - one safety report pauses the trade at once;
   - so does a second "It works: no".

   He can appeal in writing, and the office answers in writing.
7. **Risky work** (gas, wiring, AC gas, solar faults, fridges, UPS) unlocks
   only after two things:
   - a clean record;
   - one job checked by another approved technician, whom the app picks
     and Pechkas pays a fee.

   **Where nobody can do the check yet**, customers see "This kind of job
   is not available on Pechkas yet".
8. **Gas cookers and ovens are not taken at all.**

**Other trust rules:**

- **Flags are only flags.** Late arrivals, no-shows, low ratings, blocks,
  prices far above the usual range and so on put a person in front of the
  office. Nothing suspends, blocks or charges anybody automatically.
- **Customer details:** only the chosen technician sees her address and
  phone number, and only while the job is on.
- **Notifications** never contain an address, a phone number or a surname.
- **Location** is checked only at moments that matter (arriving, nobody
  home), never tracked in the background. Coordinates are erased after 90
  days.

## 6. Everything already decided (short form)

The full wording is in `docs/DECISIONS.md`, Part 2.

- **A1–A8, money:** see section 4.
- **A9–A15, jobs and prices:**
  - she names the price, and he can ask for up to 2×;
  - every job is as soon as possible, and he is due by Google's minutes
    when she chooses him (A110, A116);
  - live sectors only, and the map pin is required;
  - the rules for when nobody offers;
  - price records are kept;
  - a new price at the door is a request;
  - the visit fee.
- **A17–A24, checking the work and the guarantee:**
  - a job closes only when she confirms it, or after 24 hours;
  - the guarantee is 30 days for repairs and 7 for services;
  - a claim needs words and a photo or video, and he answers within 24
    hours and comes back within 48;
  - if he ignores the claim, another technician does the repair and Pechkas
    pays;
  - he is charged at most his own labour, never for parts, and only after
    a 7-day chance to appeal;
  - only the office can raise what Pechkas pays for the replacement, up to
    3×.
- **A36–A40, the visit fee:**
  - Rs 300, with no commission;
  - owed only after a real visit;
  - shown before she chooses a technician;
  - the rules for when it is disputed.
- **A41–A46, cancellations:**
  - always free for the customer until the start code;
  - the database puts each cancellation in one category;
  - reviews, never penalties;
  - a potential no-show is announced 60 minutes after he was due (D40).
- **A47–A52, nobody home:**
  - his report protects him without blaming her;
  - she gets 10 minutes, plus 10 more if she says she is coming;
  - no money moves;
  - "the guard refused entry" is a separate reason.
- **A53–A58, arrival checked by location:**
  - GPS first;
  - a photo is needed only when the GPS check fails;
  - the office can approve an arrival with a written reason.
- **A59–A65, a technician who cannot come:**
  - the same job goes back to others, never a copy;
  - "I'm running late" at most twice per job;
  - she can "find another technician" at no cost;
  - the office can pause his new offers for 1, 3 or 7 days;
  - no compensation at launch.
- **A66–A67, commission:** none on visit fees, and the general rule for
  commission.
- **A68–A75, paying Pechkas by a date:** 14 days plus 3 days of grace.
- **A76–A84, a customer who does not pay the technician:**
  - he reports it within 7 days;
  - his commission is held;
  - she answers once within 3 days, and silence never blocks her;
  - commission only on what he actually received.
- **A85–A98, a new technician's first jobs:** see section 5.
- **A99–A101, launch offers (D38, 17 November 2026):**
  - 5% launch rate after his first 3 good jobs in a trade, until 90 days
    after the trade is approved (at most 12 months after the 3rd good job),
    only for technicians who apply by the cut-off date;
  - Rs 1,000 credit per technician he brings in, at most 5, never cash;
  - no customer discount;
  - see section 4.
- **A102–A104, first-job numbers and paying Pechkas (18 November 2026):**
  - A102: homes at least 500 m apart; quiz pass 80%, retake after 3 days;
    risky work after 5 clean jobs over at least 30 days with no claim in
    60 days, another try 30 days after a failed check; checker's fee
    Rs 1,000, 60 minutes to say yes, answerable for 30 days; older
    technicians kept at 3 and 10 clean jobs; staff-seen identity counts
    until 30 days after the identity service starts;
  - A103: technicians pay into a separate bank account with Raast;
  - A104: the Rs 5,000 first-job limit is on his work, not parts (built).
- **A105–A106, the repeat rate and going online (22 November 2026):**
  - A105: the 7% repeat rate looks back 12 months, from when she chooses
    him (built);
  - A106: "Online" stays the technician's own switch; nothing turns it off
    automatically.
- **A107–A108, sign-in codes (22 November 2026):**
  - A107: (since 4 December 2026 Brevo is tried first, A172) codes by SMS through Twilio now (Pakistan only, fraud blocker
    on, 5-minute codes); by WhatsApp through the same Twilio account once
    the business is registered and Meta approves, with SMS as the other
    choice. About $0.33–0.47 a text by SMS against about $0.015 by
    WhatsApp, from public price lists;
  - A108: email sign-in stays, sent through Resend from
    no-reply@pechkas.net (free up to 100 a day): the way in for family
    abroad and when an SMS does not arrive.
- **A25–A30, trust:** no CNIC is stored; flags are only flags; blocking;
  hidden ratings; first name only before he is chosen; applying is free.
  - A25 now says approval is by rule (A85–A98), never a check in person
    or a video call.
- **A31–A35, accounts and contact:** number, email or Google sign-in; one
  account with two modes; English only; no email address; open 7am to
  10pm.
- **A109–A116, a faster Post a job (25 November 2026):** three steps; every
  job as soon as possible; anywhere in Islamabad (Bahria Town and DHA
  count); lowest price 60% of the usual, office-changeable; showing the
  problem stays required — all built. Also built: location on to go online
  and jobs near him (A114), the waiting screen and the automatic choice
  (A115), offers with Google's minutes and distance and his route while on
  his way (A115; needs the Google key in Supabase); late 15 minutes after
  the time Google's minutes say he is due, jobs 7am to 10pm (A116). All
  built.
- **A117, the screens exactly as the approved mocks (25 November 2026):**
  waiting on a full map with the technicians near her as unnamed dots
  (rounded to about 100 m; the owner's choice), raising her price there,
  "Still looking?" and "No offer yet", offers dropping in, short choose
  cards, him coming on the map; his list shows Google's minutes for each
  job (paid requests, kept down by a setting). Built.
- **A118, the welcome screen (26 November 2026):** two-line headlines,
  *Your price, your choice.* / *Verified technicians.* / *Pay when it's
  done.*; phone first, then "or continue with" Google and Email. Built.
  "Verified" is true only once the identity check (A119) is switched on,
  which is a step before the public launch.
- **A119, the identity check (26 November 2026):** by an outside
  company, before a technician's first job; Pechkas keeps only the result
  and the company's reference. The kind of check was changed by A170,
  and A171 has the owner check the cards himself until there is a budget.
- **A120, drawn people in pictures (26 November 2026):** the welcome pages
  show drawn people acting out each headline, in Pechkas colours on the
  yellow screw-head circle; never a photo or a real person. Built.
- **A121, pictures of the work (26 November 2026):** jobs shown as a
  picture of the problem, with the name beside it. Every trade, all 76
  jobs and home built.
- **A122, home's top (26 November 2026):** no picture beside "What needs
  fixing?", which is one big line, as professional apps do. Built.
- **A123, 3D pictures (27 November 2026):** the pictures of the work become
  soft 3D objects on the same yellow circle, trade by trade. Every trade
  built (Masonry and tiles, Garden, Welding and Helper last, 28 November 2026); the sign-in pictures in 3D wait for your word.
- **A124, jobs on their own pages (28 November 2026):** a group of jobs
  (Plumber's Taps, sinks and showers…) opens as its own page instead of a
  sheet from the bottom, one wide card per job: a big picture, the name, a
  short line of what it covers and the usual price. Every trade lists its
  jobs this way. Built; the 76 short lines are for the owner to read.
- **A125, more jobs and Water tank (28 November 2026):** eight jobs added
  after research into what other Pakistani home-service apps offer: water
  purifier filter change, silicone sealing and bathroom accessory fitting
  (Plumber), TV wall mounting (Electrician), mirror or picture hanging and
  mosquito mesh (Carpentry), water dispenser repair (Home appliances), and a
  new kind of work, Water tank, with overhead tank cleaning. Underground tanks
  stay out (safety). Prices blank ("After a look") until the owner gives them.
  Their 3D pictures, and Water tank's page top, built the same day.
- **A126, the second list (28 November 2026):** fourteen more jobs after
  going through another local company's list: pipe repair, a new pipe line
  and an electric geyser (Plumber); AC chemical wash and window AC service;
  ceiling fan repair, earthing and a new breaker board (Electrician); UPS
  battery replacement; clothes dryer repair; kitchen cabinet fitting; and a
  new kind of work, Sofa and carpet cleaning (sofa, carpet or rug,
  mattress). Whole-house deep cleaning stays out (a team's work). Prices
  blank until the owner gives them; 3D pictures built the same day.
- **A127, two plumbing jobs, two AC problems and three Solar jobs (28 November 2026):**
  water tank installation (also on the Water tank page), low water
  pressure, AC not cooling, a noisy or shaking AC, a solar inverter, solar
  batteries and solar producing less power. Prices blank; 3D
  pictures built the same day.
- **A128, four more appliance jobs (28 November 2026):** dishwasher repair,
  kitchen hood (chimney) cleaning and installation, electric stove or hob
  repair; Home appliances now opens as three groups. No gas stove.
- **A129, Cleaning (28 November 2026):** Sofa and carpet cleaning is now
  just Cleaning, with bathroom and kitchen deep cleaning (one room each).
- **A130, three more painting jobs (28 November 2026):** a feature wall
  texture, a door or furniture polish, a gate or grill painted. No
  exterior painting, no roof waterproofing.
- **A131, CCTV and door security (28 November 2026):** CCTV is renamed,
  with a CCTV check-up and cleaning, a video door phone and a smart door
  lock (also under Carpentry's doors). No access control, no smart home
  automation.
- **A132, Wi-Fi (28 November 2026):** a printer, TV or other device not
  connecting; Internet keeps dropping covers slow internet too.
- **A133, Computers (28 November 2026):** laptop or computer overheating,
  and a broken laptop hinge. No software installation or data recovery.
- **A134, three new kinds of work (28 November 2026):** Masonry and tiles,
  Garden and Welding, for the skilled men at Mazdoor Chowk; 22 jobs,
  drawings until their 3D pictures. Welding is not risky yet (D43).
- **A135, Helper jobs (28 November 2026):** priced by time (2 hours, half
  a day, a full day), one man per job, "Did he do the work?" with no
  guarantee. Built the same day: Helper, four jobs, drawings until pictures.
- **A136, job cards one height (28 November 2026):** every job's
  description fits two lines on every phone (49 rewritten shorter), every
  card is the same height, and seven long job names were shortened (for
  example "Storeroom or roof cleared"). Built; one database step.
- **A137, Pechkas Support (28 November 2026):** Pechkas has no physical
  office, so every screen, notification, refusal and legal page calls the
  people who answer **Pechkas Support**, never "the office".
- **A138, the Support page (28 November 2026):** Support in the menu opens
  a page like other apps' — write to Support (with the hours), tips before
  you write, Help and safety, what happens next, your messages — and
  writing is its own page, each job shown with its picture. Replaced the
  same day by A139.
- **A139, Help the way big apps do it (28 November 2026):** Help and
  Support are one menu row. Help: search, your last jobs, four topics,
  Support messages and Message Support, In danger?. A job opens its own
  help (what went wrong, the answer, then a message about it); messages
  are an inbox with Waiting or Answered. No opening hours anywhere.
- **A140, no vibration at every tap (28 November 2026):** buttons no
  longer buzz when touched.
- **A141, Support as a conversation (28 November 2026):** messages to
  Pechkas Support are a back-and-forth chat, and can carry up to 3 photos
  or screenshots, a voice note of a minute and a 20-second video, seen
  only by the person and Support.
- **A142, pages instead of popups (28 November 2026):** a popup only for
  a quick choice or a yes or no; everything else is its own page. Changing
  the job on Post a job goes through the same job pages as home; Not
  finished yet, the technician's profile (with Choose at its foot), Every
  step, Your rating, Saved addresses and the Past jobs filters are now
  pages.
- **A143, the technician's job is a page (28 November 2026):** a job
  from his list opens on its own page, with Accept fixed at the foot; the
  same content and order as the approved mock.
- **A144, who the agreement is with (D1, 28 November 2026):** the
  customer's agreement for the repair is with the technician, who runs his
  own work and is not employed by Pechkas (his own price, his own hours,
  his own tools and tax); Pechkas runs the app, approves by rule, keeps the
  record, takes its fee and stands behind the guarantee. Decided by the
  owner without a lawyer's reading. Built in the terms and the technician
  agreement; the website's old /terms still says otherwise (marketing).
- **A145, "How will you use Pechkas?" (29 November 2026):** the first
  question after signing in is two big picture cards, one tap each: a
  woman pointing at her overflowing sink for **I need a repair**, a
  repairman with his toolbox for **I am a technician**. New rule: every
  picture that stands for a choice or a problem must say it to somebody
  who cannot read.
- **A146, a faster search (29 November 2026):** a new job reaches all of
  Islamabad in 2 minutes 30 seconds instead of 8, and her waiting
  screen's countdown starts at 2:30.
- **A147, the waiting screen done the inDrive way (29 November 2026):**
  one 2:30 clock, then none; a heading that turns every few seconds; "3
  technicians are viewing your job" (right now) in turn with "9 have seen
  it"; "Still looking?" with 45 seconds left. When an offer comes, a
  sound plays, the search slides away and the offer cards rise over the
  map; one whose time is up slides off to the left. The sound is
  the owner's choice (A157).
- **A148, show only what matters now (29 November 2026):** a new design
  rule, and Post a job's price step rebuilt with it: the price starts at
  the usual price with no label, words appear only when she moves it, the
  job's picture in a white circle on top, everything she acts on at the
  foot, no step bar, "Choose automatically" before posting, and how
  Pechkas works only until her first job is done. The waiting screen's
  raise appears only after she taps +.
- **A149, a job posted at night goes out at 7am (30 November 2026):**
  jobs still run 7am to 10pm. A job posted from 9pm waits for 7am, first
  in line, and nobody is buzzed at night. The price step says "Goes out at
  7am" on the button and shows what to do in a water or power emergency
  (pictures of a hand closing the main valve and switching off the main
  switch, and 1122 and 16). At 7am she is told it has gone out; each
  technician gets one notification for all the morning's jobs. Guards
  against jobs posted for fun: 2 a night per account and a flag. A
  nameless record of night jobs shows the office what happens to them.
- **A169, while testing, the hours can be any hours (4 December 2026):**
  the owner, testing at night, found the two lists too narrow: "since I am
  testing the app for now, I should be able to check and set any time
  within 24 hours". **Jobs start at** now offers 12am to 11am and **Jobs
  end at** 1pm to midnight; midnight in both is all day and all night, when
  a job goes out at once whenever it is posted. The two lists cannot cross,
  so the day can never be turned inside out. **This is for testing with
  made-up accounts: before the public launch the lists go back to 5am to
  10am and 8pm to 11pm, so no technician is sent to a door late at night**
  (a step before launch; the owner decides then). Database file 077.
- **A170, the identity check the inDrive way, by Didit (4 December
  2026):** the technician photographs his CNIC card and takes a selfie on
  Didit's page; Didit checks the card and matches his live face to it;
  Pechkas is told verified or failed and keeps Didit's reference, shown in
  the office panel so the owner can look the card up at Didit when there
  is an issue. Didit keeps the card for the time the owner sets (1 month
  to 10 years). Not a NADRA check: NADRA's is for regulated organisations.
  About US$0.33 a check. Built; switched off until there is a budget
  (A171).
- **A173, she sees the photos of the technicians looking at her job (4
  December 2026):** on the waiting screen, beside "… technicians are
  viewing your job", up to four photos instead of first letters. This
  widens who sees a technician's photo: before, only a customer he had
  offered to or was sent to; now also a customer whose job he opens, while
  that job is still looking for somebody. Never his name, number or place.
  Built (database file 079). The website's privacy page and technician
  agreement must say it before the public.
- **A174, a technician is always shown by his photo, never a letter (4
  December 2026):** nobody could join without a photo already; now nobody
  can go online without one either (for accounts from before that rule),
  and every screen that shows a technician shows his photo, his own menu
  and Settings included. While a photo loads, a plain grey person shape.
  Customers have no photo and keep their first letter. Built (database
  file 079).
- **A175, after No thanks a technician may offer again (4 December
  2026):** before, one No thanks shut him out of that job for good; the
  owner found that wrong on his first two-phone test (inDrive lets a
  driver offer again). Now the job stays in his list, he is told his
  offer was not taken and that he may send another, and his new offer
  reaches her as a new one. A guard so No thanks still means something:
  after 3 noes to the same technician on one job, that job is closed to
  him (a setting, 1 to 10). The Choose button on an offer now counts the
  time left every second, since an offer waits 10 minutes and the growing
  darker yellow alone was too slow to see. Built (database file 080).
- **A176, an offer has one minute once it is on her screen (4 December
  2026):** the owner wanted offers to wait a much shorter time, as
  inDrive's do, so the Choose button visibly empties. A ride passenger is
  always watching the screen; a repair customer often is not (a
  notification, or a job posted at night whose offers come at 7am), so a
  one-minute offer counted from when the technician sends it would be
  dead before she opened the app. The rule built: until she looks, an
  offer waits as before (10 minutes); the moment it is on her screen it
  has 60 seconds, counted by the database's clock. An offer sent again,
  or with a changed price, gets the minute afresh. The 60 seconds and the
  "from when she looks" rule were Claude's choices in building it; the
  office may set 15 to 600 seconds. Built (database file 081).
- **A177, the offer card says nothing more than he approved (4 December
  2026):** on seeing the screen after A176 the owner had three things
  taken off: the time in figures under **Choose …** (the darker yellow
  crossing the button is the time), the line "Each offer waits a short
  time", and the line about checking the technician's photo at her door
  (every technician has a photo since A174, so it was on every card; the
  check itself is unchanged). Asked, he had the time taken off the
  profile page's Choose button too. Built; no database file.
- **A178, money is written PKR, not Rs (4 December 2026):** the owner
  wants prices written as inDrive writes them, so every price in the app,
  the office panel, the notifications and the database's refusals is now
  "PKR2,800" ("PKR", the figure, no space). Nothing about money itself
  changed. The four legal pages inside the app are copies of the
  website's and still say "Rs" until the website's pages are changed.
  **The amounts in this briefing are still written "Rs": read them as
  PKR.** Built (database file 082).
- **A179, the screen while a technician is coming shows one thing per
  step (4 December 2026):** the owner found that screen held everything
  at once and never changed with what happened. Now the sheet over the
  map holds only what the step needs: who is coming; at the door first
  **I'm coming to the door**, then only his photo to check, then only the
  start code; while he works, what to pay him. The sheet slides to the
  size the step needs and the new thing rises in. Everything else (the
  address, his payment number, a report, finding another technician,
  cancelling) is a new **Job details** page, one tap away; Emergency
  stays on the screen at every step. The rule is in the design rules, and
  the other screens will be gone through the same way, each shown to him
  first. Built; no database file, no new build.
- **A172, SMS codes are tried through Brevo, not Twilio (4 December
  2026):** Twilio costs about Rs 130 a code, and the other companies on
  Supabase's own list would not take a sign-up or cost the same. Supabase's
  Send SMS Hook now hands each code to a small server function (`sms`) in
  the owner's Supabase, which passes the text to Brevo: no new build, no
  database change, Pakistani mobile numbers only, and the code and number
  are never written down. Built; it works once the owner follows
  `docs/OWNER.md`, "Real sign-in codes: Brevo SMS". **Brevo's price, seen
  the same day on its own page:** 43.2 credits for one SMS to Pakistan,
  $4.71 for ten, about $0.47 a code, the same as Twilio. The owner bought
  nothing; whether its texts arrive was never tried. **SendPK (looked at
  the same day, not decided, nothing paid):** Rs 4.80 a text from its
  shared short number 8584, smallest pack Rs 10,000 for 2,083 texts, by
  its word to the owner; its price page asks for his ID card, an NTN, two
  forms on a stamped letterhead and the app's store link before the route
  is on. The function can send through it (built and tested, never tried
  with a real account): `docs/OWNER.md`, "Real sign-in codes: SendPK
  short code". More widely, the same function can
  use a Pakistani SMS company (about Rs 2 to Rs 5 a code on their own price pages). The
  privacy page must name the company before the public signs in.
- **A171, the owner checks CNICs himself until there is a budget (4
  December 2026):** Didit's free US$10 a month is only for accounts opened
  with a work email, so every check would cost money. Instead the
  technician sends three photos from the app (front of the card, back,
  himself holding it), and can take no job until the owner approves. The
  office panel's new page **CNIC checks** shows the oldest waiting first,
  four pictures side by side, one tap to approve, or ten ready-made
  reasons, each a ready-made sentence telling the technician what to do.
  Only the owner's login can open the pictures; a technician cannot delete
  his own; pictures he replaces and those of a deleted account are removed
  when the owner's page is open. **This changes two standing rules, on the
  owner's word**: Pechkas now keeps pictures of CNIC cards (never the
  number), and a person is in a routine step. No AI: it would cost money
  per check and send the cards to another company. Database file 078,
  switched off as built. **Before the public: the privacy page, technician
  agreement and delete-account page must say Pechkas keeps these photos
  (with a lawyer).**
- **A168, the hours jobs run can be changed in the office panel (3
  December 2026):** the owner asked for "a setting in the admin so I can
  change the time I want". Jobs run 7am to 10pm as before; under
  **Settings → Job hours** he now chooses **Jobs start at** (5am to 10am)
  and **Jobs end at** (8pm to 11pm). The time after which a new job is for
  the next morning stays one hour before the end, by itself. Every screen
  and message reads the hours from the database, so they are right the
  moment he changes them, with no new copy of the app. A job already
  waiting for the morning keeps the time it was given. **Still to do: the
  terms on the website say "7am to 10pm"; that page must be changed before
  he chooses other hours** (the website's repository could not be reached
  from this work). Database file 076.
- **A167, finding the job takes fewer taps and less reading (3 December
  2026):** on home, the kinds of work under "More work" are three in a
  row, a large picture and the name (home is two screens long, not three);
  a kind of work with 6 jobs or fewer (Helper, Cleaning, Welding) shows
  its jobs at once, with no group to choose first; a group with one job is
  that job's own card; and the "8 jobs" line under each group is gone.
  **The owner's standing rule, the same day: every design must still work
  with more kinds of work and more jobs.** So these screens go by count: a
  seventh job brings a kind of work its groups by itself, home shows 24
  kinds of work at most and then one card, **All kinds of work**, and the
  tests fail on a list of more than 10 jobs, so it is split rather than
  left to grow. No database file and no new build.
- **A166, the address search finds places by name (3 December 2026):** on
  the map step of Post a job, typing a place's name (a restaurant, a
  hospital, a market) lists the places Google Maps knows, to tap; the map
  goes there and she confirms the spot. The phone's own search, used
  before, knows streets and sectors only, and still stands in whenever
  Google cannot be asked. The app holds no key: the phone asks the
  database, which asks Google's Places service with a key kept in
  Supabase, so Google gets the typed words and never her name, number or
  account, and Pechkas keeps nothing she typed. **It cannot pass Google's
  free amount** (10,000 suggestions and 10,000 place look-ups a month):
  the database stops at 9,000 of each and 80 asks a day per account.
  Built, tested and **switched on the same day**: the owner ran database
  file 075, switched on "Places API (New)" in Google Cloud and put a key
  in Supabase, and his test phone lists places from Google Maps. No new
  build.
- **A165, Search learns the words people use (3 December 2026):** when
  Search finds no job for what somebody typed, the words are kept with no
  name and no number (letters only, so a phone number can never be kept).
  The office panel's Demand page lists them; the office chooses the job a
  phrase means and taps Add, and every phone then finds it with no update
  of the app. "Not a job" sets a phrase aside. Built and tested, but
  **keeping is switched off** until the privacy page says search words may
  be kept; the office can already add words by hand. Database file 074.
- **A164, from Search straight to the price (3 December 2026):** what she
  types in Search is already her description. She types what is wrong,
  taps the job and lands on the price, her words shown above her address;
  Post job is one tap. No saved address: the map first. Too few letters:
  she is still asked to show the problem. An update, no database file.
- **A163, a search that understands people (3 December 2026):** the
  search box finds a job from everyday words ("no hot water", "tap
  dripping"), forgives spelling mistakes ("gyser"), and understands Urdu
  words typed in English letters ("nalka leak", "pankha kharab", "pani
  garam nahi ho raha"). Best match first; when it is not sure it shows
  the closest jobs, never an empty page. The screens stay English. Free,
  inside the app, sent to phones as an update.
- **A162, phone codes by SMS now (3 December 2026):** the same day as
  A161, the owner chose SMS now and WhatsApp later after all, because
  phone sign-up would otherwise stay closed to the public until Meta
  approves WhatsApp. About $0.47 (about Rs 130) a code until then. Google
  stays beside it, free; Resend later. Suggested, to be shown to him
  first: Google as the welcome screen's big button.
- **A161, how people sign in until there is revenue (3 December 2026;
  its phone part replaced by A162):**
  Google sign-in (free) and a WhatsApp code (a few cents) first; email
  through Resend and SMS (about $0.47 a text) later. It changes the order
  of A107 and postpones A108. Nothing in the app changes until Meta
  approves Pechkas' WhatsApp sender and code template. Three follow-ups
  are open: the welcome screen's big button, how a technician who joined
  with Google gets his number checked without SMS, and what the Email
  button does for the public until Resend.
- **A160, numbered database files (2 December 2026):** every database
  change is now a numbered file, 001 to 073, so the owner goes by "the
  last number I ran". One small database step (073) renames the records.
- **A159, the logo (1 December 2026):** after several rounds of new logo
  ideas, the owner kept the machined screw head. The app icon is now the
  yellow head on dark (it was green), and so are the opening screen and the
  Play banner. On anything yellow (a helmet, a yellow shirt, the app's
  yellow screens and buttons) the head has a thin dark edge so it does not
  melt into the yellow. Needs a new build (version 1.0.2).
- **A158, the same sound on the notification (1 December 2026):** when
  the app is closed, the "new offer" notification plays Ringing too, and
  only that notification; the buzz stays. Needs a new build (version
  1.0.1) and one small database step.
- **A157, the offer sound (1 December 2026):** "Ringing", chosen by the
  owner by ear: three soft water drops that bend up and ring into one
  chord, one second, the same sound for every offer, no vibration. Pechkas'
  own, made from nothing; it was measured against a well-known ride app's
  offer sound for length, loudness and clarity only.
- **A156, every built feature is shown (30 November 2026):** a button
  whose service is not set up yet (Google sign-in, the identity check, the
  rules quiz, the share link) is drawn anyway and says exactly why when
  tapped, so the owner sees what is built and what is left to switch on
  before launch.
- **A155, the last older screens in the new style (30 November 2026):**
  the customer's job after the work starts stays on the map, a new price
  is one large card, Is it working? is one page; the guarantee claim
  shows the fault first and then tracks itself in four steps; Emergency;
  the technician's claims, first jobs and checks; the pages inside My
  account. No rule or figure changed.
- **A154, a technician's job in progress, the inDrive way (30 November
  2026):** while he has a job, a map with one panel over it and one big
  button for the next step (on my way, arrived, the start code, work
  finished); running late, can't come, report, a new price and work
  finished each on a page of their own; My account as a green top with
  what he owes and I have paid, three numbers and one list. No rule or
  figure changed.
- **A153, a new technician's start, the inDrive way (30 November
  2026):** Earn with Pechkas → choose your work → three short parts, as on
  inDrive (personal information with his photo and full name, his work,
  his identity once the check is on) → Thank you → his application page
  updating by itself → You are approved → going online asks his home area
  once. Nothing is asked twice: his name once, no sectors (jobs reach him
  by distance), no page repeating his answers.
- **A151, after choosing a technician, the inDrive way (30 November
  2026):** one panel over the map: where he has got to in one line, the
  start code like a number plate, round buttons (him, Call, Chat, Safety),
  how to pay him (his own JazzCash or Easypaisa number, shown only for his
  job), Tell your family, Emergency lower in the list and Cancel at the
  foot. At the door, "I'm coming to the door" tells him. The chat has a
  call button and quick replies. Calls stay normal phone calls. Against
  people going around Pechkas: numbers only during the job, and the
  guarantee, Support and the 7% repeat fee as reasons to stay.
- **A150, technicians may offer at night, for the morning (30 November
  2026):** the offer is held, she sees nothing, and at 7am it goes live
  only if he is online then; an hour after 7am it is dropped with no mark
  against him.
- **A152, damage at a customer's home (D3, 30 November 2026):** the
  technician is responsible for damage he causes and for putting it right;
  Pechkas does not pay. She reports it through Help, **Something got
  damaged**, with a photo or a voice note; Support compares it with his
  before photo and decides. Chosen over an eight-screen process because
  many customers read little and damage should be rare: count the reports
  for a few months first. Decided without a lawyer's reading.

## 7. Still open: what the owner has to decide

### The legal base (owner and a lawyer, before launch)

**These items appear in the terms and the agreement as
`[DECIDE WITH A LAWYER]`.** The owner is deciding them himself, one at a
time, in order, without waiting for a lawyer (28 November 2026); each is
recorded as "not yet read by a lawyer". D1 is decided (A144, section 6).

- **D2, the business itself, step by step (29 November 2026):** no
  company is needed now. Seven small steps, decided one at a time as they
  are needed and affordable: two-step sign-in on every account (free, now);
  the free NTN when commission starts; who the legal pages say runs
  Pechkas, and the address, before the public launch; a trademark for the
  name when there is money; a single-member company when strangers use it
  or a partner asks; and sales tax on the fee, for an accountant.
- **D4, the limit of liability:** the most Pechkas is ever responsible
  for, which law applies, and where disputes are heard.
- **D5, guarantee charges:** the lawyer confirms the rule already built is
  allowed.
- **D6, suspending a technician:** how much notice he gets, and how he asks
  for a review.
- **D7, changing the terms:** how much notice customers and technicians
  get.
- **D8, the guarantee's edges:** whether a part the customer supplied
  herself is covered, and whether there is a top limit.
- **D9, the privacy page's blanks:** the Supabase region, the deletion
  time, how long money records are kept, how long photos are kept, and the
  publish date.
- **The other items under the same heading:**
  - D10.6: can late cancellations ever lead to a charge?
  - D11.3 and D11.4: notice before a pause, and whether service recovery
    is enough under consumer law.
  - D34.6: should Pechkas ever pay for a visit where nobody was home?
  - D35.1–D35.5: blocking a customer over a debt to a technician, keeping
    a record of debts, chasing the money, and the guarantee on an unpaid
    job.
  - D36.4: notice before offers stop for an overdue fee.
  - D37.6: keeping his photo, checking his identity through another
    company (Didit, which keeps his card in the European Union) or, with
    A171, Pechkas keeping photos of his CNIC itself (consent, who opens
    them, how long they are kept), and decisions made by rule.
- **D14, paying technicians what Pechkas owes them:** how often, how, and
  the smallest amount worth sending.

### Business choices (owner, before launch)

- **D41, reviews and ratings (added 28 November 2026):** the owner's
  master list of 65 rules in 11 parts: customer ratings, what each side
  sees, fixed compliments, written reviews, the technician's reply,
  reporting, automatic filters, the profile, the office, fraud and the
  law. Decided one rule at a time, in order, starting with 1.1; nothing is
  built until each is decided. The list, with what the app does today, is
  in `docs/DECISIONS.md` and on the decision map.
- **D42, Helper jobs:** who pays if he breaks something, and his injury
  (for the lawyer, with D3).
- **D43, Welding safety rules:** which welding jobs need extra rules, and
  how the first welders are checked.
- **D44, urgent jobs after 10pm, as a trial:** decided later, from the
  office's "Jobs posted at night" numbers (if "cancelled before 7am"
  grows, people could not wait).
- **D16:** keep the lowest offer at Rs 1,000 and the highest at 2× her
  price?
- **D17:** are F-11, E-11 and G-13 the right sectors to start in? They
  should be where the first technicians live and work.
- **D22:** Sign in with Apple before the iPhone version, or phone and email
  only on iPhone?
- **D37.2, the identity check: decided (A170 Didit, built and off; A171
  the owner checks the cards himself until there is a budget, built).**
  Open with A171, with a lawyer: the legal pages must say Pechkas keeps
  photos of the CNIC, who opens them and for how long after a technician
  leaves; and whether "Verified technicians" suits a check done by hand.
  For Didit, later, left for the
  owner: open the Didit account and follow "The identity check" in
  `docs/OWNER.md`; choose how long Didit keeps a card (1 month to 10
  years); have the privacy page and technician agreement changed (they
  still say "NADRA"); and decide, with a lawyer, whether Pechkas keeps
  Didit's reference for a time after a technician deletes his account
  (today it is deleted with him). **It is the most urgent thing outside
  the app: nobody leaves first-job limits without it, and the welcome
  screen's "Verified technicians" needs it switched on before the public
  launch.**
- **D37.3, the Urdu quiz text:** a native speaker must check it before the
  rules quiz is switched on.
- **D37.4, the safety quizzes:** a qualified electrician, gas fitter or AC
  technician checks each one before it goes on. Until then nobody can
  unlock risky work.
- **D37.5:** safety quizzes for the other trades, if wanted.
- **D37.7:** UPS and inverter needs its own job types and price list.
- **A5 is done (17 November 2026):** the office no longer confirms every
  "I have paid"; it only corrects the ones that did not arrive.

### The website (marketing only: none of these blocks the app)

- **D37.8, the website's trust claims.** The booking pages say a
  technician has "had his CNIC checked" in person, wears a uniform, and
  that "we call you before he reaches your gate". Under the standing rule
  (no visits, no calls) these are not how the app works, so the marketing
  copy will need changing before it points people to the app.

- **D23:** painting prices.
- **D24:** prices for the landlord and office plans and the move-in and
  move-out checks.
- **D25:** how customers abroad pay.
- **D26:** the gas emergency number. **A wrong number is dangerous: ring
  it yourself first.**
- **D27:** the About page story and photo, which only the owner can write.
- **D28:** real technicians on `/team`.
- **D29:** the Google review link.

### Tune after launch, with real data

- **D10.5:** how Islamabad technicians handle last-minute cancellations
  today.
- **D12.10:** is Rs 300 the right visit fee? Ask local technicians what
  they charge for coming to check a fault.
- **D13.1 and D13.2:** review commission on visit fees after 2–3 months.
- **D30:** the flag limits (a table of about 17 limits).
- **D31:** price guidance for technicians.
- **D32:** small limits:
  - an offer lasts 10 minutes, and an "ask again" hold also lasts 10
    minutes;
  - a customer may have 5 jobs open and post 10 a day;
  - she may raise her price 3 times;
  - ratings may be given for 14 days.
- **D33:** is a 20% reserve enough?
- **D40:** a possible no-show 60 minutes after he was due, and 60 minutes
  allowed when Google has no minutes: confirm or change (both in Settings).
- **D34.7:** "come back later" rescheduling, not built.
- **D34.8:** a street test of the GPS radius in real Islamabad houses,
  flats and shops.
- **D39:** a second city: visit fees, prices, the lowest offer and sectors
  for each city, and who checks technicians there.

### D38, launch offers (decided and built 17 November 2026; three follow-ups)

- **Decided:** a 5% launch rate and a referral credit for technicians
  (A99–A101, see section 4), and no customer discount.
- **Built:** in edition 8. Approved technicians with no first-job record
  are listed by the database step and left unchanged.
- **Still open:**
  1. **D38.1, the cut-off date.** Technicians who apply by this day get the
     launch rate. Until it is set, the offer is off for everybody. Give it
     once the launch date is known.
  2. **D38.2, the agreement wording.** The technician agreement's new
     "Launch offers" section is marked `[DECIDE WITH A LAWYER]`, for the
     same review as D1.
  3. **D38.3, the Urdu.** The "Tell a technician" message's Urdu is a
     draft. A native speaker checks it, and decides whether "Pechkas" is
     one word or two in Urdu, used everywhere.

## 8. Launch blockers, in a sensible order

1. **The legal base:**
   - D1 (A144) and D3 (A152) are decided; D2 is seven small steps
     (D2.1–D2.7), two-step sign-in first; the rest one at a time;
   - Claude's suggestion, not decided: if money allows, one fixed-fee
     lawyer's reading of the riskiest ones (D3, D4, D35, D37.6) before the
     public launch; otherwise launch with the safest wording.

   **Every legal choice is visibly marked `[DECIDE WITH A LAWYER]`.**
2. **The CNIC check (A119, A171; Didit, A170, kept for later).** Run
   database file 078, then office panel → **CNIC checks** → **Switch it
   on**, and check each technician's three photos there ("Checking CNICs
   yourself" in `docs/OWNER.md`). **It must be on before the public
   launch** — the welcome screen says "Verified technicians", and without
   it every technician stays on first-job limits for good — **and the
   legal pages must say Pechkas keeps the photos first.**
2e. **PKR, not Rs (A178).** Run database file 082, after 081. Before the
   public, the website's pages (and so the legal pages in the app) should
   say PKR too.
2d. **One minute to choose (A176).** Run database file 081, after 080.
2c. **Offers after No thanks (A175).** Run database file 080, after 079.
2b. **Technicians shown by their photos (A173, A174).** Run database file
   079. Before the public, the website's privacy page and technician
   agreement must say a technician's photo is shown to a customer whose
   job he opens.
2a. **Google's name search (A166): done on 3 December 2026.** Database
   file 075 is run, "Places API (New)" is on in Google Cloud, the key is in
   Supabase's Vault, and it works on the owner's test phone. One small
   thing left: narrow that key to two APIs (`docs/OWNER.md`, "The address
   search finds places by name").
3. **Real sign-in (A161, A162):** Google is switched on in Supabase;
   choose the company for SMS codes (A172: Brevo is connected in the
   code, but costs about $0.47 a code, like Twilio; SendPK's short-code
   route, about Rs 4.80 a text, is in the code too, and needs an NTN and
   stamped forms at SendPK first). Then
   get Meta's approval for WhatsApp codes, which still need a Twilio
   account; Resend (A108) later, each following `docs/OWNER.md`.
   Before the public launch, see a real code arrive on a phone of each of
   the four networks.
4. **Run the six database changes** (D37's two, then A5's, D38's, A104's
   and A105's) and install the one edition-8 build on the same day.
5. **Type the decided numbers and the pay account:** the first-job
   numbers in Admin → Settings → First jobs (A102, A104), and the new
   bank account in Admin → Money → Where technicians pay (A103). Give the D38.1
   cut-off date once the launch date is known, and save the app's store
   link in the office panel once the app is in the Play Store, so "Tell a
   technician" appears.
6. **Find the first real technicians** in the launch sectors (D17).
7. **Get the Urdu checked:** the quizzes and the safety quizzes (D37.3,
   D37.4) and the "Tell a technician" message (D38.3).
8. **The Play Store closed test, then public release.** The iPhone comes
   later and needs D22.

The website's own items (D23–D29, D37.8) are marketing work for later and
are not on this list.

## 9. Tensions worth thinking about

These are honest observations, not decisions.

- **The cold start.**
  - The rules make a new technician slow to reach full access: 3 trial
    jobs per trade, an identity service, and checked jobs for risky work.
  - Customers need technicians to be available.
  - With few technicians, many jobs will get no offers, and risky job types
    will be closed in most sectors.
  - **D38 and D17 (starting small, where the first technicians live) are
    the main levers.** D38 is now built, but it does nothing until the
    cut-off date is set (D38.1).
- **The office is still needed for some steps:**
  - correcting a payment that did not arrive, and answering a payment
    pause appeal (A5: exceptions only, no longer every payment);
  - disputes and appeals;
  - "not finished" the second time;
  - guarantee refusals.

  **The owner has to answer these in writing in his own time.** At volume,
  that is real work.
- **Money flows outside the app**, so Pechkas is owed commission rather
  than collecting it. The credit limit and due dates are the only way to
  enforce it. **A wallet would change this, but needs a lawyer first.**
- **Many numbers are guesses until real jobs exist:** the flags, the visit
  fee, the GPS radius and the reserve. They are kept as settings so they
  can be tuned without new code.
- **The website still holds some of the app's files.** The four legal
  pages, the logo's shapes and the first price list live in the website's
  repository and are copied into the app. That is only where the files
  are: the app decides what they say. **Whether to move them into the
  app's repository is an open choice for the owner.**

## 10. How to work with Claude on this

- **Explain in plain words, with numbered steps**, and say which screen
  and which button.
- **The owner decides business questions.** Claude suggests, then builds
  what was decided. Each decision moves from D… to A… in `docs/DECISIONS.md`
  with its date. **Never record a decision he has not made.**
- **Anything touching safety, money or the law: stop and ask.** Legal
  wording is a visible `[DECIDE WITH A LAWYER]`, never a guess.
- **The owner runs database changes himself**, in the Supabase SQL editor,
  following `docs/OWNER.md`.
- **Build the app; never follow the website.** No website work unless the
  owner asks for it by name.
- **Commits go straight to `main`**, with no branches or pull requests.
- **Never ask him to paste a secret into a chat.** Say where to put it
  instead.
