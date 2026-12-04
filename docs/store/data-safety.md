# Google Play: the App content forms

**Play Console → Policy and programs → App content.** Each section below is
one form there, with the answer to every question and why. They are written
to match exactly what the app does, which is also what
https://pechkas.net/app/privacy says. If the app starts collecting something
new, these answers, that page and the app change together.

`[REVIEW WITH A LAWYER BEFORE PUBLISHING]` — the Data safety answers are a
legal declaration. They are drafted carefully, but have them read before
the app goes to production.

---

## Privacy policy

`https://pechkas.net/app/privacy`

## Ads

**Does your app contain ads?** No.

## App access

**All or some functionality is restricted** → add the instructions in
[`review-notes.md`](review-notes.md).

## Content rating

See [Content rating](#content-rating) below.

## Target audience and content

- **Target age groups:** 18 and over only.
- **Could the store listing unintentionally appeal to children?** No.

## News app

No.

## Government app

No.

## Financial features

**My app doesn't provide any financial features.** The app takes no
payments, lends nothing and holds nobody's money. (Technicians see what they
owe Pechkas in fees; they pay it outside the app.)

## Health

No health features.

---

## Data safety

### Overview

| Question | Answer |
| --- | --- |
| Does your app collect or share any of the required user data types? | **Yes** |
| Is all of the user data collected by your app encrypted in transit? | **Yes** — everything goes over HTTPS |
| Which account creation methods does your app support? | **Username and other authentication** → phone number or email with a one-time code; and **OAuth** → Google ("Continue with Google", Android) |
| Do you provide a way for users to request that their data is deleted? | **Yes** |
| Delete account URL | `https://pechkas.net/app/delete-account` |

### Shared?

For every type below, **Shared: No.** Google does not count as "sharing":
data handled for us by service providers (Supabase, the SMS company that sends sign-in codes (Brevo, A172; before it Twilio), Resend, Expo,
Google Firebase, and Google for "Continue with Google"), and data a user deliberately sends to another user — a customer's
address going to the technician she chose is exactly that. Nothing is sold
and nobody receives anything for their own use.

### Collected — type by type

For each: **Collected: Yes · Shared: No · Processed ephemerally: No.**

| Data type | Required or optional | Purposes | What it is in the app |
| --- | --- | --- | --- |
| **Location → Precise location** | Required | App functionality, Fraud prevention, security and compliance | The map pin on the house, which every job a customer posts needs; where the phone was when the emergency button was pressed; for technicians, where the phone is while they are online (sent every few minutes while the app is open on Jobs, only the latest kept, deleted a few hours later) to show them jobs near them (and as an unnamed dot, rounded to about 100 m, on the map of a customer nearby who is waiting for their kind of work; with each job's pin to Google's Routes service for the minutes in their list), a home area they set, their position every 15 seconds while on their way to a customer (shown to that customer; sent with her pin to Google's Routes service for the minutes), and where the phone was when they tapped I have arrived or reported nobody home, to check they reached the address (exact positions erased after 90 days). Only while the app is open, never in the background. Saved addresses stay on the phone and are not collected. |
| **Personal info → Name** | Required | App functionality, Account management, Fraud prevention, security and compliance | First name; a technician's full name. |
| **Personal info → Email address** | Optional | App functionality, Account management | Only for somebody who signs in with an email code, or continues with Google, instead of a mobile number. |
| **Personal info → User IDs** | Optional | Account management | Only for somebody who continues with Google: the number Google gives their Google account, so the same Google account always opens the same Pechkas account. |
| **Personal info → Phone number** | Required | App functionality, Account management, Fraud prevention, security and compliance | Sign-in, and passed to the other side once a technician is chosen. |
| **Personal info → Address** | Required | App functionality | Where the job is: sector, street, house, landmark, gate note. If a customer says Pechkas does not serve her sector yet: that sector and the kind of work. |
| **Personal info → Other info** | Required (technicians) | App functionality, Account management | A technician's trades, years in the trade, sectors; his quiz results; for each trade whether he is on first jobs, approved or paused and why; and, once the identity check is switched on (before his first job), when he opened it and its result and reference (or, for technicians approved before 13 November 2026, the date Pechkas staff saw his identity). Never a CNIC number. With the identity company's check, never a picture of the card either: the company's own web page, which the app opens, collects those under its own terms and tells Pechkas only whether they matched. **While Pechkas checks CNICs itself (A171, migration 078; switched on from the office panel's CNIC checks page)** the technician sends three photos from the app (see Photos), and Pechkas keeps when he sent them, the result, and the ready-made reason if they need another try. For somebody who continues with Google, also the link to their Google profile picture, which Google sends and the app never shows. |
| **Financial info → Other financial info** | Required (technicians) | App functionality, Account management, Fraud prevention, security and compliance | What a technician owes Pechkas in fees and what he has paid, with the payment reference, and the payment screenshot he sends with **I have paid** (seen by Pechkas Support only). If he says a customer did not pay him in full: what he says he received, the commission held and charged on it, and what Pechkas Support decided. |
| **Messages → Other in-app messages** | Optional | App functionality | The chat between a customer and her chosen technician. |
| **Photos and videos → Photos** | Optional (customers), required (technicians, to start and finish a job, and his own face photo) | App functionality, Fraud prevention, security and compliance | A technician's photo of his face, shown to customers who receive his offer, to a customer whose job he opens while she is waiting for offers (A173), and checked by the customer at her door; **while Pechkas checks CNICs itself: his photos of the front and the back of his CNIC card and of himself holding it, required before his first job, kept in private storage and opened only by Pechkas' owner, never shown to a customer or another technician; pictures he replaces, and those of a deleted account, are removed**; what is wrong; before and after photos; receipts for parts; a technician's screenshot of a payment to Pechkas; a customer's photo with "not finished yet"; photos of a fault under guarantee and of its repair; photos with an appeal; the photo with a new price, kept as the reason for any visit fee; a technician's photo of the gate or door when he could not get in; a customer's screenshot of a payment to the technician, if she says she paid him (seen by Pechkas Support only). Photos and screenshots a person adds to a message to Pechkas Support (seen only by them and Pechkas Support). |
| **Photos and videos → Videos** | Optional | App functionality | A short video of what is wrong, or of a fault under guarantee; a technician's short "Show it working" video at the finish. A short video a person adds to a message to Pechkas Support. |
| **Audio → Voice or sound recordings** | Optional | App functionality | The voice note describing the problem, and a voice note a person adds to a message to Pechkas Support. |
| **App activity → Other user-generated content** | Optional | App functionality, Fraud prevention, security and compliance | Star ratings and their words; problem reports; "not finished yet" reasons and notes and the technician's one-line reply; guarantee claims with their words, the technician's answer and any appeal; a customer's disagreement with a visit fee and her words, and whether the technician says he was paid it; the reason a customer chose for cancelling and any words she added; a technician's reply to a late arrival or no-show recorded about him; the time a technician says he will arrive when running late, and the reason he chose (and any words) when he could not come; who had a job before it went to another technician; Pechkas Support's reason for pausing a technician's offers; Pechkas Support's reason for giving a technician more time to pay; a technician's appeal against a visit fee refund charge; a technician's report that he could not get in, its photo and note, and a customer's reply that she was home; a technician's report that a customer did not pay him in full, her answer and the words she wrote, and Pechkas Support's decision and note; which technician a customer asked for again; a technician a customer blocked, and her reason if she gave one; a customer's answers to three questions on a technician's first jobs and whether she confirmed his photo at her door; safety reports, the technician's side and Pechkas Support's decision; a technician's appeal against a pause and Pechkas Support's answer; what Pechkas Support found and wrote when a technician's payment to Pechkas did not arrive in full; a technician's code for bringing in another technician, the code he gave of the technician who told him, and where each such credit stands; a checker's findings on another technician's first risky job; a technician's request to change his photo, with his reason; the kind of job and sector a customer asked to be told about. |
| **Device or other IDs** | Required | App functionality | A random number made for this installation, sent to Expo (our app-delivery service) when the app checks for a new version, so the same phone is not counted twice; and the notification code for the phone, only if the person allows notifications. |
| **App info and performance → Crash logs** | Required | App functionality | Only when a new version of the app fails to start: Expo receives the error message, so that version is not offered to that phone again. Nothing else; there is no crash reporting. |

**Fraud prevention** is Pechkas Support's flags (phase 7): patterns across jobs,
such as many jobs cancelled after a technician was chosen. A person reads
them; nothing is decided automatically, and nobody's account changes
without Pechkas Support doing it by hand.

**Prices of finished jobs** are also kept as a separate record: the kind of
job, the sector, the day and the prices — no name, number, address, account
or technician. It is not linked to anybody, so it is not a data type to tick
here; the privacy policy describes it, and that it stays after an account is
deleted. Customers and technicians see ranges from it only once a kind of
job has 10 finished jobs. One of Pechkas Support's flags reads it too: a
technician whose price for the work is often well above the range.

### Search words (A165): this form changes on the day it is switched on

**As built, it is off, and every answer on this page stands.** While
"Words people searched that found nothing" is off in the office panel
(Demand), nothing typed in Search leaves the phone.

**Before tapping Switch on**, add this row to the form, take "in-app
search" out of "Not collected" below, and make sure the privacy policy
says the same:

| Data type | Required or optional | Purposes | What it is in the app |
| --- | --- | --- | --- |
| **App activity → In-app search history** | Optional | App functionality, Analytics | Only the words typed in Search when no job was found: letters only (digits are dropped, so no phone number, CNIC or house number), sent with no name and kept with no link to an account, to teach Search the words people use. A phrase nobody types again for 180 days is deleted unless Pechkas Support added it to Search. Beside it, a count per account, for that day only, of how many such searches were sent, so one account cannot fill the list; deleted the next day and with the account. |

Collected: Yes · Shared: No · Processed ephemerally: No. Searches that
find a job are never sent anywhere: the search runs on the phone.

### Words typed in the address search (A166): not collected

On the map step of Post a job, the words typed in the search box are sent
to Google's Places service to find the place: from the phone to Pechkas'
server, and from there to Google with the typed words only, never a name,
number, account or device. Pechkas keeps none of the words; it keeps a
count per account for that day only (so one account cannot use the whole
month's free amount), deleted the next day and with the account, and a
count per month with no account at all. Google answers with place names
and, for the one tapped, where it is. This is processed only to answer the
search and is not kept, so it is not a type on this form; the privacy
policy says words typed in the map's search go to the map service and are
not kept. When Google cannot be asked, the phone's own map service is asked
instead, as before.

### Not collected

Approximate location (the app only ever takes the precise pin of the house,
and the phone's position only when the person taps to use it), user IDs from other services, race, religion,
political or sexual information, payment card or bank details, credit score,
health, contacts, calendar, files and documents, web history, installed
apps, search history, app interactions and in-app search (there is no
analytics; in-app search only until "Search words" above is switched on), diagnostics (there is no crash reporting; the one crash log is
the failed-update message above).

> If crash reporting or analytics are ever added, these answers change
> first. The two rows about Expo came with automatic updates (17 November
> 2026).

---

## Content rating

**Play Console → App content → Content rating → Start questionnaire.**

| Question | Answer |
| --- | --- |
| Email for the rating certificate | `[THE NEW STORE EMAIL]` |
| Category | **All other app types** (not a game) |
| Violence, fear, sexuality, language, controlled substances, crude humour | **No** to every one |
| Gambling or simulated gambling | **No** |
| Does the app allow users to interact or exchange content with each other? | **Yes** — the chat between a customer and her chosen technician, and photos of the job |
| Does the app share the user's current physical location with other users? | **Yes** — a customer's map pin on the house, which the chosen technician sees; a technician's position while he is on his way to a customer, which that customer sees until he arrives; and, while a customer nearby waits for a technician in his trade, a dot roughly where an online technician is (rounded to about 100 m, with no name, photo or number) |
| Does the app allow purchases of digital goods? | **No** |
| Is the app a web browser or search engine? | **No** |

Expected result: suitable for everyone, with the notes **Users Interact** and
**Shares Location**. That is accurate; do not answer differently to get a
"cleaner" rating.
