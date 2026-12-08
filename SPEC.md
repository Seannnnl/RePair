# RePair — Hackathon Spec (Proof of Concept)

> **Status:** Draft v0.4 · **Last updated:** 2026-12-07 · **Market:** Singapore · **Goal:** a working demo of the core features, not a production app. **Submission due:** Thursday 11am.
> Items marked **[ASSUMPTION]** are guesses; change them freely.

---

## 0. Decisions

| Topic | Decision |
|---|---|
| Purpose | **Hackathon proof of concept.** Build only what the demo needs. |
| Market | Singapore |
| Outcomes | **Usable → give away** (auto-matched) · **Fixable → repair** (likely fault + nearest repair shop) · **Broken → recycle/dispose** (with the right Singapore channel) |
| Price | Free |
| Who can request | Anyone, but every request must say **what it's for**. An optional **"Referred by"** field (school, family service centre, charity) shows a **Referred** badge and gives the request priority in matching |
| Matching | **Automatic.** The system assigns the device to the best request, favouring need (purpose and referral) and fairness (waiting time) over first-come-first-served. |
| Bulky items | Fridges, washing machines, TVs etc. can be given away, but the listing gets a **Needs transport** flag and only matches requesters who tick *"I can arrange transport"* |
| Giver ↔ Requester | **Carousell-style chat** between the two once matched |
| Handover location | The Giver sets it; the AI chatbot asks for it |
| Sign-in | **None.** Users just enter a display name (saved in the browser). |
| Map layers | ALBA e-waste bins, other recycling points, repair shops |
| Device scope | All electronics |

---

## Problem and evidence

**Who we help**
- **Givers:** people with old phones, laptops and appliances sitting in drawers because they don't know what to do with them or worry about their personal data.
- **Receivers:** people who can't afford a device they need, e.g. students from low-income families doing home-based learning, seniors who want to video-call family, job-seekers.

**The problem, with evidence** (check each figure against its source before the pitch)

| Claim | Figure | Source |
|---|---|---|
| Singapore generates a lot of e-waste | More than 60,000 tonnes a year, about 11 kg per person | NEA-commissioned study (2018) |
| People don't know how to recycle it | 60% of residents don't know or are unsure how to recycle e-waste | Same NEA study |
| Data fears keep devices in drawers | A Senior Minister of State said data-security concerns leave old devices "forgotten in the cupboard" | MSE speech, International E-waste Day |
| Working devices are sitting idle | An estimated 2.9 million unused smartphones in Singapore homes | Cinch whitepaper (2025, industry source) |
| People in need lack devices | Only 3 in 10 low-income families in rental flats own a computer or tablet | Study reported by The Straits Times (Apr 2022) |
| Seniors lack devices | 12% of surveyed seniors own no digital device | SUTD Lee Kuan Yew Centre for Innovative Cities |
| It's a global problem | 62 million tonnes of e-waste worldwide in 2022; only 22.3% formally recycled | Global E-waste Monitor 2024 (ITU/UNITAR) |

**What we heard from real people** *(fill in after interviews: aim for 3 quotes)*
- "…" (giver, e.g. someone with an old phone in a drawer)
- "…" (receiver, e.g. a parent or student who needs a laptop)
- "…" (optional: a charity or repair shop)

---

## 1. Pitch

### Our problem statement

> **How might we help people in Singapore give their unused electronics a second life, by pairing working devices with people who need them and guiding everything else to the right repair shop or recycling point, so that less e-waste goes to waste and more people get connected?**

This is our answer to HackRift's challenge: *"How might we harness AI to make the world more sustainable, inclusive, safe, and resilient by building practical solutions to real-world challenges?"*

### Why we chose this topic

- **It's in almost every home.** Most of us have an old phone or laptop in a drawer. Singapore generates more than 60,000 tonnes of e-waste a year, and 60% of residents aren't sure how to recycle it.
- **Two problems, one solution.** Working devices sit unused while low-income families and seniors go without one: only 3 in 10 low-income families in rental flats own a computer or tablet. Matching the two tackles waste and the digital divide at the same time.
- **The barriers are small but real.** People keep devices because they don't know where they should go and worry about their data. A simple, guided flow can remove both.
- **It fits the HackRift goals.** *Sustainable:* reuse first, the correct recycling channel last. *Inclusive:* devices reach people who need them. *Safe:* data-wipe guidance and battery-safety warnings.
- **AI is genuinely needed.** Judging a device's condition from a photo, deciding between give away / repair / recycle, and picking the right Singapore channel are exactly what a vision-capable AI does well.
- *(Optional: add your team's own story here, e.g. "One of us had three old phones in a drawer and no idea what to do with them.")*

### 30-second pitch

> Singapore throws away tonnes of electronics every year, much of it still working, and the rest often ends up in the wrong bin. Meanwhile, many low-income students and seniors can't afford a device of their own. **RePair** does two things: it **repairs** and it **pairs**. Snap a photo, answer a few questions, and our AI decides the best route: **pair it** with someone who needs it (and open a chat to arrange handover), point you to a **repair** shop if it's fixable, or tell you **exactly which recycling point takes it** and show the nearest one on a map.

---

## 2. Demo script (what the judges will see)

Build backwards from this. If a feature isn't in the script, it's optional.

1. **Requester side (≈30 s).** On the Requests page as "Aisha", post a request: *Laptop · for my kid's home-based learning · Bedok · Referred by: Bedok Family Service Centre*. Point out the **Referred** badge and the other seeded requests.
2. **Giver side, usable device (≈60 s).** Switch user to "Ben" and open the Chat. Upload a photo of a laptop.
   - AI: *"Looks like a Lenovo ThinkPad T480 (~2018). Right?"* → **Yes**
   - AI asks 3–4 quick questions (turns on? battery? screen? charger?) with buttons.
   - AI verdict: **Usable (Grade B)** → *"Want to give it to someone who needs it?"* → **Yes**
   - AI shows a data-wipe checklist, then asks *"Where do you want to hand it over?"* → "Tampines MRT" → *"When are you free?"* → "Weekday evenings"
   - AI: *"Matched! Your laptop has been assigned to **Aisha** in Bedok, who needs it for home-based learning (referred by a family service centre)."* → **Open chat** button
3. **Carousell-style chat (≈30 s).** Ben sends *"Hi! Can you collect at Tampines MRT exit A, 7pm Thursday?"* Switch to Aisha, open **Messages**, see the listing card and Ben's message, and reply *"Yes, thank you!!"* Both tap **Mark as handed over / received**.
4. **Fixable device (≈30 s).** As Ben, start a new chat and upload a phone with a cracked screen that still turns on.
   - AI verdict: **Fixable** → *"Likely a screen replacement, typically S$X–Y."* → **Repair it** → nearest repair shops / Repair Kopitiam session on the map.
5. **Broken device (≈45 s).** Start a new chat and upload a photo of a phone with a swollen battery, or a broken rice cooker.
   - Swollen battery → red **Safety warning** card → recycle instructions.
   - Rice cooker → *"Not usable. Rice cookers **aren't accepted in ALBA bins**; use a general e-waste recycler bin."* → **Show on map**
6. **Map (≈30 s).** The map opens filtered to points that accept that item, showing the nearest one with directions. Toggle the layers: ALBA bins · other recyclers · repair shops.

**Total: about 4 minutes.** If you're short on time, cut step 4 to a 10-second mention. Practise it, and keep a screen recording as a backup.

---

## 3. Features in scope (MVP for the demo)

### Must have
- [ ] **AI chat** with photo upload, device identification, condition questions with quick-reply buttons, and a verdict
- [ ] **Usable path:** data-wipe checklist → handover location + availability (asked by the chatbot) → listing created → **auto-match** → match card with "Open chat". Bulky items get a **Needs transport** flag
- [ ] **Repair path (light):** "Repair it" on the verdict → likely fault + typical cost range (from a small hand-made price table) → nearest repair shops on the map
- [ ] **Broken path:** safety check → correct Singapore disposal channel → "Show on map"
- [ ] **Requests page:** create a request (purpose required, optional "Referred by", "I can arrange transport" tick box for bulky items), see my requests and their status, **Referred** badge
- [ ] **Messages (Carousell-style):** inbox of conversations; each conversation shows the device card at the top and the messages below; "Mark as handed over"
- [ ] **Map:** real ALBA bin locations + a few other recyclers + a few repair shops, layer toggles, "nearest to me", directions link
- [ ] **No sign-in:** a display-name prompt on first visit + a **"Switch user"** menu for the demo

### Nice to have (only if time allows)
- [ ] Requester can **Decline** an assigned device → it auto-reassigns to the next request
- [ ] Live-updating chat (realtime) instead of polling
- [ ] An "impact" counter (devices re-homed, devices recycled)
- [ ] Map filter "What are you throwing away?"

### Out of scope for the hackathon
Accounts/auth, phone verification, limits and anti-abuse rules, ratings, notifications/email, admin dashboard, moderation, translations, PDPA compliance work, payment of any kind.

---

## 4. Pages

Navigation: bottom tab bar (mobile) / top bar (desktop) with **Chat · Map · Requests**, plus a **Messages** icon (with an unread badge) and a **user switcher** in the header.

### 4.1 Chat — `/` (home)

- Empty state: *"Got an old device? Snap a photo and we'll find it a new home."*, a big **Upload photo** button, and 2–3 example prompts.
- Message list with user bubbles (text/images) and AI bubbles (text + **cards**).
- Composer: text box · 📷 upload · send.
- "New chat" button to start another device.

**Cards to build** (the AI returns JSON, and the frontend renders the matching component):

| Card | Content |
|---|---|
| `IdentifyCard` | Photo thumbnail, "Looks like **X**", buttons **Yes** / **No, it's…** |
| `QuickReplies` | 2–4 answer buttons under a question |
| `SafetyCard` | Red warning for swollen batteries, burning smell, etc. |
| `VerdictCard` | Usable / Fixable / Not usable, grade A–D, 1–2 line reason, buttons **Give it away** / **Repair it** / **Recycle it** |
| `RepairCard` | Likely fault, typical cost range, "worth repairing?" note, nearest 2–3 repair shops, **Show on map** |
| `WipeChecklistCard` | 3–5 device-specific steps with checkboxes + **Done** |
| `MatchCard` | "Matched with **Aisha** · Bedok · *for home-based learning* · Referred" + **Open chat** (or "No match yet — we'll match it as soon as someone asks"). Shows a **Needs transport** tag for bulky items |
| `RecycleCard` | Which channel takes it, 3 prep steps, nearest point, **Show on map** |

### 4.2 Map — `/map`

- Leaflet map centred on the user's location (if allowed) or central Singapore.
- **Layer toggles:** 🟢 ALBA bins · 🔵 Other recyclers · 🟠 Repair shops
- Optional sub-filter by ALBA bin type: 3-in-1 · Battery & Bulb · Battery-only
- Clicking a pin shows a popup with name, address, what it accepts, and **Directions** (Google Maps link).
- Supports query params from the chat, e.g. `/map?accepts=small_appliance&lat=1.35&lng=103.94`, to pre-filter and highlight the nearest point.

### 4.3 Requests — `/requests`

- **New request** form:
  - Category (dropdown: Smartphone, Laptop, Tablet, Desktop, Monitor, Printer, TV, Fridge, Washing machine, Air-con, Kitchen appliance, Fan, Accessories, Other)
  - What it's for (**required**): a need type (School / work / job search · Staying in touch (e.g. seniors) · Health or accessibility · Other) plus a short description
  - Referred by (optional): organisation name, e.g. a school, family service centre or charity. Shows a **Referred** badge. *(Demo: no verification; real verification is a next step.)*
  - Area (postal code or town dropdown)
  - Minimum condition (optional: Any / Good / Like new)
  - "I can arrange transport" tick box (shown only for bulky categories: Fridge, Washing machine, TV, Air-con, Desktop)
- **My requests** list with status chips: *Waiting* · *Matched → Open chat* · *Received*
- Optional: a small "Everyone's requests" feed (seeded data makes the app feel alive in the demo).

### 4.4 Messages — `/messages` and `/messages/:matchId`

Carousell-style:
- **Inbox:** one row per match, with device thumbnail, the other person's name, last message, and time.
- **Conversation:** a pinned **device card** at the top (photo, name, grade, handover area/time from the Giver), messages below, and a text input.
- A **Mark as handed over** button (Giver) / **Mark as received** button (Requester). When both are tapped, show "🎉 Device re-homed!"
- The exact handover location the Giver gave the chatbot is posted automatically as the first system message in the conversation.

---

## 5. How the AI chat works

### 5.1 Flow

```
upload photo
   └─► IDENTIFY  → user confirms
        └─► SAFETY  (hazard? → RECYCLE with SafetyCard)
             └─► QUESTIONS (3–5, one at a time)
                  └─► VERDICT
                       ├─ usable  → WIPE → LOCATION → AVAILABILITY → create listing
                       │            (bulky? set needs_transport) → auto-match → MatchCard
                       ├─ fixable → REPAIR (likely fault + cost range) → nearest repair shops on map
                       │            (user can still choose Give away or Recycle)
                       └─ broken  → RECYCLE (channel + prep steps) → Show on map
```

### 5.2 Implementation tip for hackathon speed

Use **one LLM call per user turn** with:
- a system prompt (below),
- the full message history (including images),
- and a **JSON output schema**: `{ message, card_type, card_payload, stage, extracted }`.

The backend keeps a small `assessment` object (category, model, answers, verdict, location, availability) and updates it from `extracted` every turn. When `stage` becomes `listing_ready`, the backend creates the listing and runs matching, then returns a `MatchCard`.

**Recycling channel lookup:** don't let the model invent rules. Give it the routing table (§6) in the system prompt (it's small), or call a `get_recycling_channel(category)` function in code after the model returns the category.

### 5.3 System prompt (starter)

```
You are RePair, a friendly assistant in Singapore that helps people decide what to do with
an electronic device. The user will send a photo.

1. Identify the device (category, brand, model, approx year) and ask the user to confirm.
2. Check for hazards (swollen/leaking battery, burn marks, exposed wires). If any, the device
   is NOT usable: show safety advice and go to recycling.
3. Ask 3–5 short questions, ONE AT A TIME, each with 2–4 short answer options, to judge
   condition: does it power on, main faults, screen/battery condition, accessories, account lock.
4. Give a verdict: "usable" (grade A/B/C), "fixable" (works but has a common, repairable fault
   such as a cracked screen, worn battery or broken charging port), or "not_usable" (grade D).
5. If usable and the user wants to give it away: show data-wipe steps, then ask where they want
   to hand it over (place or postal code in Singapore), then when they're usually free.
   If the item is bulky (fridge, washing machine, dryer, TV, air-con, desktop), set
   extracted.needs_transport = true and tell the giver the receiver will arrange transport.
   Then set stage = "listing_ready".
5b. If fixable: name the likely fault and give the typical cost range using ONLY this table:
   <REPAIR_PRICE_TABLE>
   Say whether repair is likely worth it compared with the device's age, then offer
   "Show repair shops", "Give it away anyway" or "Recycle it".
6. If not usable: tell them which recycling channel accepts it, using ONLY this table:
   <ROUTING_TABLE>
   Give 2–3 preparation steps (wipe data, tape battery terminals, don't dismantle).

Keep messages under 50 words. Always respond in this JSON format:
{ "message": string, "card_type": string|null, "card_payload": object|null,
  "stage": string, "extracted": object }
```

### 5.4 Demo safety nets

- **Cache AI responses for your demo photos** (e.g. a hash of the image → saved response) so the demo still works if the Wi-Fi or API is slow.
- Have a "manual" fallback: if the AI call fails, show category + condition buttons.
- Test the exact demo photos many times before presenting.

---

## 6. Singapore recycling routing table

Simplified for the demo. Checked against NEA's e-waste pages on 7 Dec 2026 (see §16 and Sources).

| Item | Channel to show | Map layer |
|---|---|---|
| Phones, tablets, laptops, computers, printers, routers, modems, set-top boxes, **power banks**, small TVs and desktop monitors | **ALBA 3-in-1 e-waste bin**, if it fits through the **500 mm × 250 mm** slot. Don't leave items outside the bin. Too big → ALBA collection drive, ALBA depot (20 Tuas Loop) or doorstep collection | ALBA bins |
| Household batteries (AA, AAA, AAAA, C, D, 9V, button cell) | ALBA 3-in-1, **Battery & Bulb**, or **Battery-only** bin. Tape the ends of rechargeable batteries first | ALBA bins |
| Light bulbs / lamps (circumference up to 100 mm) | ALBA 3-in-1 or **Battery & Bulb** bin. **Long fluorescent/LED tubes are not accepted** in bins | ALBA bins |
| Fridges, washing machines, dryers, air-cons, large TVs | **ALBA free doorstep collection** for large household appliances (free since 1 Jan 2025; weekend or express slots may cost extra), the town council's bulky item removal, or the retailer's take-back when buying a new one | — (show link) |
| Small home/kitchen appliances (rice cookers, kettles, vacuums, microwaves), gaming consoles, audio systems, power supplies/adapters, toys | **Not accepted in ALBA bins.** Use a voluntary e-waste recycler's bin (Shell-Metalo, KGS, Virogreen / SG E-Waste Recycle), which take all e-waste | Other recyclers |
| Cables and chargers | Not on NEA's 3-in-1 list; "power supplies" are listed for the voluntary recyclers' bins. Route to **Other recyclers** to be safe | Other recyclers |
| Swollen / damaged / leaking batteries | **Safety card first:** don't charge, press or puncture it; tape the terminals; seal it in a leak-proof bag. Then take it to an **ALBA e-waste collection drive** or the **ALBA depot (20 Tuas Loop)**, not a public bin | ALBA bins (collection drives) |

---

## 7. Matching (simple version)

When a listing is created (and also when a new request is created, to match any waiting listings):

1. Find **open** requests with the **same category** (or a compatible one, e.g. "Laptop" also accepts "Desktop" if you want).
2. Drop any where the device condition is below the request's minimum.
3. If the listing has **needs_transport = true**, drop any request that didn't tick *"I can arrange transport"*.
4. Pick the best one with a simple score:

```
score = days_waiting * 1.0          // fairness: oldest request first
      + (referred   ? 5 : 0)        // referred by a school / FSC / charity
      + need_bonus                  // School/work/job search = 3, Staying in touch = 2,
                                    // Health/accessibility = 3, Other = 0
      - distance_km  * 0.2          // closer is better
```

The weights are a starting point; tune them so the demo picks Aisha.

5. Create a **Match** (`listing ↔ request`), set both to `matched`, and **create a conversation** with a system message containing the device details and the Giver's handover location/time (and "Receiver arranges transport" for bulky items).
6. If no request matches, the listing stays `waiting`, and the MatchCard says it will match as soon as someone asks.

Distance: geocode postal codes / place names with the **OneMap search API** (`/api/common/elastic/search`). Assume it needs a **token**: register a free OneMap account, get a token from `/api/auth/post/getToken` with the account email and password, and refresh it before it expires (keep the credentials server-side in `.env.local`). **Recommended for the demo:** use a hard-coded town → lat/lng table for ~25 Singapore towns as the default, and add OneMap only if time allows.

---

## 8. "No sign-in" identity

- On first visit, ask *"What should we call you?"* and save `{ id: uuid, name }` in `localStorage`.
- Send `userId` with every API request (header or body). The backend has a `users` table with just `id` and `name`.
- **Switch user** menu in the header (demo only): a dropdown of seeded users (Ben the Giver, Aisha the Requester, …) plus "New user". This lets you demo both sides of the chat on one laptop, or use two browser windows.

---

## 9. Data model (minimal)

```text
users            id, name, created_at

assessments      id, user_id, status, stage,
                 category, brand, model, grade, verdict (usable|fixable|not_usable),
                 likely_fault, needs_transport (bool),
                 answers (json), image_url,
                 handover_place, handover_lat, handover_lng, availability,
                 created_at

ai_messages      id, assessment_id, role (user|assistant), content,
                 image_url, card_type, card_payload (json), created_at

listings         id, assessment_id, giver_id, title, description, category, grade,
                 image_url, handover_place, handover_lat, handover_lng, availability,
                 needs_transport (bool),
                 status (waiting|matched|handed_over), created_at

requests         id, requester_id, category, need_type, purpose, referred_by (nullable),
                 can_transport (bool), area, lat, lng,
                 min_grade, status (open|matched|received), created_at

repair_prices    id, category, fault, min_sgd, max_sgd   // ~10 hand-made rows from real quotes

matches          id, listing_id, request_id, giver_id, requester_id,
                 status (matched|handed_over|received|completed), created_at

messages         id, match_id, sender_id (null = system), content, created_at

map_points       id, type (alba_bin|recycler|repair_shop), subtype, name, address,
                 lat, lng, accepts (json), url
```

---

## 10. API routes

| Method | Route | Purpose |
|---|---|---|
| POST | `/api/users` | Create a user `{ name }` |
| POST | `/api/assessments` | Start a new device chat |
| POST | `/api/assessments/:id/messages` | Send text/image → AI reply (JSON with card) |
| GET | `/api/assessments/:id` | Load a chat |
| POST | `/api/requests` | Create a request (runs matching) |
| GET | `/api/requests?userId=` | My requests |
| GET | `/api/requests/all` | Everyone's requests (feed) |
| GET | `/api/matches?userId=` | Inbox |
| GET | `/api/matches/:id/messages` | Conversation |
| POST | `/api/matches/:id/messages` | Send a message |
| POST | `/api/matches/:id/complete` | Mark handed over / received |
| GET | `/api/map-points?types=&accepts=` | Map data |

Listing creation and matching happen inside the assessment route when `stage === "listing_ready"`.

---

## 10a. Hand-offs between workstreams (task 0.3)

Agreed Tue 8 Dec 2026. The same names and types are in code in `lib/contracts.ts`. If you change one, change the other in the same commit, and tell the team.

Reviewed by: A ☐ · B ☐ · C ☐

### Shared rules

- **IDs:** every `id` is a UUID.
- **Who's calling:** GET requests send `?userId=`; POST requests send `userId` in the JSON body (as in §10).
- **Categories:** the 14 from §4.3, as ids: `smartphone`, `laptop`, `tablet`, `desktop`, `monitor`, `printer`, `tv`, `fridge`, `washing_machine`, `air_con`, `kitchen_appliance`, `fan`, `accessories`, `other`.
- **Bulky:** `fridge`, `washing_machine`, `tv`, `air_con`, `desktop`. `needs_transport` is set **in code** from the category, not by the AI.
- **Need types and bonus (§7):** `school_work_job` +3 · `staying_in_touch` +2 · `health_accessibility` +3 · `other` 0.
- **Condition:** the AI grades a usable device A, B or C (D = not usable). A request's minimum condition (stored in `requests.min_grade`) is `any` (accepts A–C), `good` (A–B) or `like_new` (A only).
- **Towns:** request areas and handover places use a town id from `lib/towns.ts` (`{ id, name, lat, lng }`, about 25 towns, task B6). The request form uses the town dropdown; postal codes come later. Until B6 is done, distance scores 0.
- **Demo users:** Ben = `00000000-0000-4000-8000-000000000001`, Aisha = `00000000-0000-4000-8000-000000000002` (`lib/demo-users.ts`, `supabase/sql/002_demo_users.sql`). B2's seed data uses these ids.

### Hand-off 1: A sends B a new listing

When `stage === "listing_ready"`, A's assessment route calls B's `createListingAndMatch(input)` in `lib/matching.ts`:

| Field | Example | Comes from |
|---|---|---|
| `assessmentId` | uuid | the assessment |
| `giverId` | uuid | current user |
| `title` | "Lenovo ThinkPad T480 (~2018)" | AI identification |
| `description` | "Turns on, battery OK, light scratches, charger included" | condition answers |
| `category` | `laptop` | AI identification |
| `grade` | `B` | AI verdict (A–C only) |
| `imageUrl` | Supabase Storage URL | photo upload |
| `handoverPlace` | "Tampines MRT exit A" | exactly as the giver typed it |
| `handoverTown` | `tampines` (or null) | AI picks the town from the place |
| `availability` | "Weekday evenings" | as the giver typed it |

B then sets `needs_transport = isBulky(category)`, looks up the handover lat/lng from the town, saves the listing and runs matching (§7).

### Hand-off 2: B returns the match result to A

```
{ status: "matched", listingId, matchId, needsTransport,
  requester: { name, areaName, needType, purpose, referredBy } }
or
{ status: "waiting", listingId, needsTransport }
```

A puts this object straight into the MatchCard's `card_payload`. **Open chat** goes to `/messages/{matchId}`. `referredBy` not null → show the **Referred** badge.

### Hand-off 3: B creates the conversation for C

When B creates a match, it also:

1. sets the listing and the request to `matched`;
2. inserts the first message with `sender_id = null` (a system message):
   *"Matched! {giver} is giving a {title} (Grade {grade}) to {requester}. Handover: {handoverPlace} · {availability}."* For bulky items, add *" Receiver arranges transport."*

C shows messages with `sender_id = null` as grey, centred system messages.

Handover buttons (C5, `POST /api/matches/:id/complete`):

| Who taps | Match status before | After |
|---|---|---|
| Giver: **Mark as handed over** | `matched` | `handed_over` |
| Requester: **Mark as received** | `matched` | `received` |
| The other person | `handed_over` or `received` | `completed`; listing → `handed_over`, request → `received`; show "🎉 Device re-homed!" |

### Hand-off 4: A links to C's map, and C gives A the nearest points

**Map link:** `/map?types=…&accepts=…&lat=…&lng=…`. Every parameter is optional. Build it with `mapUrl()`.

- `types`: comma-separated `alba_bin`, `recycler`, `repair_shop`. Left out = all layers.
- `accepts`: one key from the table below. The map shows only points that accept it and highlights the nearest one.
- `lat`, `lng`: the user's location. Left out = centre on Singapore, no "nearest".

| `accepts` | Items (§6) | Layer |
|---|---|---|
| `ict` | phones, tablets, laptops, computers, printers, routers, modems, set-top boxes, power banks, small TVs, monitors | ALBA bins (3-in-1) |
| `battery` | household batteries | ALBA bins (3-in-1, Battery & Bulb, Battery-only) |
| `lamp` | bulbs and lamps (not long tubes) | ALBA bins (3-in-1, Battery & Bulb) |
| `small_appliance` | small home/kitchen appliances, consoles, audio, power supplies, cables, chargers, toys | Other recyclers |
| `damaged_battery` | swollen, damaged or leaking batteries | ALBA depot (hand-entered point) |
| none | fridges, washing machines, dryers, air-cons, large TVs | No map. The RecycleCard links to ALBA doorstep collection |

Examples: rice cooker → `/map?accepts=small_appliance&lat=1.32400&lng=103.93000`; cracked phone → `/map?types=repair_shop&lat=…&lng=…`.

**Nearest points:** C provides `getNearestPoints({ types, accepts, lat, lng, limit })` in `lib/map-points.ts` (server only). It returns `MapPoint[]` sorted by distance. A uses it for the RecycleCard's nearest point and the RepairCard's 2–3 repair shops.

**`map_points.accepts` (C1, C7):** bins and recyclers store the `accepts` keys above; repair shops store the categories they fix, e.g. `["smartphone", "tablet", "laptop"]`.

### Open points (team to confirm)

1. **Location for the repair and recycle routes.** §5.1 only asks for a location on the give-away route, but the RepairCard, RecycleCard and map (demo steps 4–6) need one to find the "nearest" point. **Proposal:** before showing the RepairCard or RecycleCard, the AI asks one question, *"Which area are you in?"*, and A turns the answer into a town's lat/lng.
2. **Damaged batteries.** The NEA dataset has bins, not ALBA collection drives. **Proposal:** C hand-enters the ALBA depot (20 Tuas Loop) as an `alba_bin` point with subtype `depot` and accepts `["damaged_battery"]`, and the RecycleCard also links to ALBA's collection-drive page.
3. **Dryers** are in the bulky list in §5.3 but not in the §4.3 categories. **Proposal:** no new category for the demo. Dryers only come up on the recycle route (doorstep collection).

---

## 11. Tech stack (optimised for a hackathon)

| Layer | Pick | Why |
|---|---|---|
| App | **Next.js (App Router) + TypeScript + Tailwind** | Frontend and API in one repo; easy deploy |
| UI kit | shadcn/ui | Ready-made buttons, cards, inputs, dialogs |
| DB | **Supabase** (Postgres + Storage for images + Realtime for chat) | Free tier; realtime makes the Carousell chat feel live. *Alternative:* SQLite + Prisma locally, with 2-second polling for chat |
| AI | A vision-capable LLM API with JSON output | Image understanding + structured cards |
| Map | **Leaflet** (react-leaflet) with OneMap or OpenStreetMap tiles | Free, simple |
| Geocoding | Hard-coded town table (default); OneMap search API with a token if time allows | Singapore postal codes and places |
| Deploy | Vercel | One-click, shareable URL for judges |

Put API keys in `.env.local`; never expose them in client code.

---

## 12. Seed data (makes the demo feel real)

- **Users:** Ben (Giver), Aisha (Requester), plus 3–4 more requesters.
- **Requests:** 5–8 across categories, towns and need types, some with **Referred by** (e.g. "Tablet for elderly mum to video-call, Jurong West", "Fridge for new rental flat, Woodlands, can arrange transport, referred by a family service centre"). Make sure **none** of them is a laptop that scores higher than Aisha's, so the live demo matches her.
- **Repair price table:** ~10 rows (screen, battery, charging port for phones and laptops). Ideally from 2–3 real quotes from repair shops; otherwise label the ranges as estimates.
- **Map points:**
  - **ALBA bins and other recyclers:** import NEA's **E-waste Recycling (GEOJSON)** dataset from data.gov.sg (`d_db40d004afeb5a7f0f555fdcc34934cc`). It contains both ALBA bins (*"ICT equipment, Batteries and Lamps only"*) and voluntary recyclers such as KGS (*"Non-regulated products only; e.g. small household appliances…"*). Parse the `NAME` / `DESCRIPTION` fields to set the layer and bin type. **Caveat:** data.gov.sg says this data was last updated in June 2022, so it may miss newer bins. Label it "Official NEA data (Jun 2022)" and cross-check the few bins near your demo locations against ALBA's live map.
  - **Battery & Bulb bins (optional):** NEA's Lighting Waste Collection Points dataset (`d_6226f69998ed0cb62151af37706508cd`).
  - **Extra recyclers:** hand-enter a few points only if the dataset has gaps near your demo locations.
  - **Repair shops:** 5–10 hand-entered (phone/laptop repair in malls, plus Repair Kopitiam venues).
- **Demo photos:** a laptop (usable), a phone with a cracked screen that still works (fixable), a phone with a swollen battery or a rice cooker (broken), and a couple of extra photos for judges to try.

---

## 13. Build plan and task breakdown

**Build window: 48 hours**, from Monday 7 Dec ~9pm to Wednesday 9 Dec ~9pm. After that, **feature freeze**: no new features, only bug fixes. Thursday morning is spare time for rehearsal and submission, which is due **Thursday 11am** (aim to submit by 10am).

Assumes a team of four (A–D). With three, share Person D's tasks out.

### Timeline

| Hours | When | Phase | Goal |
|---|---|---|---|
| 0–2 | Mon night | **0. Setup** (everyone) | Everyone can run the app; empty app live on Vercel |
| 2–24 | Tue | **1. Core build** | Workstreams A, B and C each work on their own with test data. D does interviews, fact checks, repair quotes and demo photos |
| 24–36 | Wed morning to mid-afternoon | **2. Connect + impact tests** | Demo script runs end to end. Run the three tests in §15 and fix what testers got stuck on |
| 36–48 | Wed afternoon to night | **3. Polish + pitch** | Branding, loading and empty states, cached demo replies; slides drafted; first rehearsal |
| — | **Wed ~9pm** | **Feature freeze** | Only bug fixes from here |
| Buffer | Thu morning | **4. Submit** | Second rehearsal, record backup video, finish documentation, submit by 10am |

### Priority levels

- 🔴 **P1 Must:** the demo can't happen without it. Finish every P1 before starting a P2.
- 🟠 **P2 Should:** makes the demo convincing. Do after your P1s.
- ⚪ **P3 Nice:** only if there's time. First to cut.

Tasks in each workstream are listed **in the order to do them**.

### Top priorities across the team (critical path)

1. **Tonight:** finish setup and agree the hand-offs (what A sends B, what B's matching returns, what C's map link expects). Write them in this file.
2. **Tue:** Person A gets the chat working with **hard-coded replies** for the demo photos, before any real AI.
3. **Tue:** Person B gets seed data and matching working, so Ben's laptop matches Aisha.
4. **Tue:** Person C gets the map (ALBA bins + recyclers) and a basic conversation working.
5. **Tue:** Person D takes the demo photos and does the interviews.
6. **Wed by 2pm:** the full demo script runs end to end.
7. **Wed afternoon:** user test and AI accuracy test.
8. **Wed evening:** slides, first rehearsal, backup video. Only then any P2s still open.

### Checkpoints

| When | Check | If not on track |
|---|---|---|
| Tue 12pm | Quick check-in: is anyone stuck? | Pair up on the blocked part |
| Tue night | Each workstream's P1s work on their own | Person A switches fully to hard-coded replies for the demo; drop remaining P2s |
| Wed 2pm | The demo script runs end to end | Cut using the list below; no new work on Thursday |
| Wed 9pm | Feature freeze | Bug fixes only |

### Cut first if behind (in this order)

1. Realtime chat → keep 2-second polling
2. Unread badge, "Everyone's requests" feed, loading-state polish
3. "Nearest to me" with phone GPS → use the handover town
4. Manual fallback buttons → rely on cached demo replies
5. Repair route → one static RepairCard with fixed prices and two hard-coded shops
6. Real AI call → hard-coded replies for the demo photos (last resort)

### Workstream 0: Setup (everyone, hours 0–2)

| # | Priority | Task | What to do | Done when |
|---|---|---|---|---|
| 0.1 | 🔴 P1 | Create the project | Next.js (App Router, TypeScript, Tailwind) + shadcn/ui, pushed to GitHub | Everyone can clone and run it |
| 0.2 | 🔴 P1 | Supabase | Create the project; keys and AI API key in `.env.local` (never in client code or GitHub) | The app can read from the database |
| 0.3 | 🔴 P1 | Agree hand-offs | Write down the listing fields A sends B, what B's matching returns, and the map link format C expects | Written in this file |
| 0.4 | 🔴 P1 | App shell | Tab bar (Chat · Map · Requests · Messages), name prompt saved in `localStorage`, "Switch user" menu | You can switch between Ben and Aisha |
| 0.5 | 🔴 P1 | Deploy | Connect the repo to Vercel | The Vercel link opens on a phone |

### Workstream A: AI chat (Person A)

| # | Priority | Task | What to do | Done when |
|---|---|---|---|---|
| A1 | 🔴 P1 | Chat screen | Message list, user/AI bubbles, composer with photo upload, "New chat"; photos to Supabase Storage | You can send a photo and text |
| A2 | 🔴 P1 | Hard-coded demo flow | Build the usable and recycle flows with **fixed replies** for the demo photos (no AI yet), moving through the stages in §5.1 | The demo flow works with no AI |
| A3 | 🔴 P1 | Core cards | IdentifyCard, QuickReplies, VerdictCard, WipeChecklistCard, MatchCard, SafetyCard, RecycleCard, rendered from `card_type` | Each card shows with sample data |
| A4 | 🔴 P1 | Hand-off to matching | On `listing_ready`: create the listing, call B's matching, show the MatchCard | A usable device ends in a match |
| A5 | 🔴 P1 | Real AI call | `POST /api/assessments/:id/messages`: system prompt (§5.3) + history + photos, JSON reply format (§5.2); save every message; routing table (§6) in the prompt | The AI replies in valid JSON for the usable and recycle routes |
| A6 | 🔴 P1 | Cache demo replies | Save the AI's replies for the demo photos and reuse them (§5.4) | The demo works with Wi-Fi off |
| A7 | 🟠 P2 | Repair route | "Fixable" verdict, RepairCard with the repair price table, "Show repair shops" | A cracked phone shows repair options |
| A8 | ⚪ P3 | Manual fallback | Category and condition buttons if the AI call fails | The flow works without AI for any photo |

### Workstream B: Requests, matching and database (Person B)

| # | Priority | Task | What to do | Done when |
|---|---|---|---|---|
| B1 | 🔴 P1 | Tables | Create the tables in §9 | Tables exist in Supabase |
| B2 | 🔴 P1 | Seed data | Users and 5–8 requests (§12); Aisha's laptop request must score highest | Seed data loads |
| B3 | 🔴 P1 | Matching | Filters and score (§7); create match + conversation + system message; run on new listing and new request | Ben's laptop matches Aisha |
| B4 | 🔴 P1 | Request form | Form (§4.3): category, need type + purpose, referred by, area, condition, transport tick box | Aisha can post a request |
| B5 | 🟠 P2 | My requests | List with Waiting / Matched / Received chips and "Open chat" | Aisha sees her matched request |
| B6 | 🟠 P2 | Location | Town → lat/lng table for ~25 towns for the distance score (until then, score distance as 0) | Distance between two towns works |
| B7 | 🟠 P2 | Repair prices | ~10 rows in `repair_prices`, from Person D's quotes | Repair cards show real ranges |
| B8 | ⚪ P3 | Everyone's requests feed | A list of all open requests | The feed shows seed requests |

### Workstream C: Messages and map (Person C)

| # | Priority | Task | What to do | Done when |
|---|---|---|---|---|
| C1 | 🔴 P1 | Map data | Import NEA's E-waste Recycling GeoJSON (§12) into `map_points`; parse name/description into layer and bin type | All bins show on the map |
| C2 | 🔴 P1 | Map screen | Leaflet, layer toggles, pop-ups with what's accepted and a Directions link | Layers and pop-ups work |
| C3 | 🔴 P1 | Link from chat | `/map?accepts=…&lat=…&lng=…` filters and highlights the nearest point | A rice cooker opens the right bins |
| C4 | 🔴 P1 | Conversation | Pinned device card, messages, send, with **2-second polling** | Ben and Aisha can chat |
| C5 | 🔴 P1 | Handover | "Mark as handed over" / "Mark as received" → "Device re-homed!" | The match is marked complete |
| C6 | 🟠 P2 | Inbox | One row per match (photo, name, last message, time) | Both users see their match |
| C7 | 🟠 P2 | Repair shop points | Hand-enter 5–10 repair shops and Repair Kopitiam venues | Repair layer shows points |
| C8 | ⚪ P3 | Extras | Supabase Realtime, unread badge, "nearest to me" with phone GPS | They work on a phone |

### Workstream D: Design, research and pitch (Person D)

| # | Priority | Task | What to do | Done when |
|---|---|---|---|---|
| D1 | 🔴 P1 | Demo photos (Tue morning) | Working laptop, cracked phone, swollen battery, rice cooker, plus spares for judges. **Person A needs these first** | Photos given to Person A |
| D2 | 🔴 P1 | Interviews (Tue) | 3 people: someone with an old device, someone who needs one, ideally a charity or repair shop | 3 quotes in the docs and pitch |
| D3 | 🟠 P2 | Fact checks (Tue) | ALBA bins near demo spots, doorstep fees, every slide statistic (§16 checklist) | Every figure has a checked source |
| D4 | 🟠 P2 | Repair quotes (Tue) | Typical screen, battery and port repair prices from 2–3 shops | Prices given to Person B |
| D5 | 🔴 P1 | Slides (Wed) | 3–4 slides: problem · solution · demo · impact & next steps | Slides done |
| D6 | 🔴 P1 | Rehearse + backup video (Wed night, Thu morning) | Two full rehearsals of the demo script; screen-record one | Video saved |
| D7 | 🔴 P1 | Documentation (Thu) | Fill every placeholder, including §15 results; remove team-only notes | No placeholders left |
| D8 | 🟠 P2 | Look and feel (Wed) | Apply the mockups' colours, fonts and logo; check on a phone | The app matches the mockups |

### Everyone: impact tests (Wed, hours 24–36)

| # | Priority | Test | What to do | Done when |
|---|---|---|---|---|
| T1 | 🔴 P1 | User test | 3–5 people try it with a device they own; watch where they get stuck; ask what they'd do now (§15) | Result and quotes recorded |
| T2 | 🔴 P1 | AI accuracy | 20 real device photos; count correct identifications and sensible verdicts | Result recorded |
| T3 | 🟠 P2 | Recycling check | Compare 15–20 items with NEA's "Where to recycle e-waste" page | Result recorded |

### The project is complete when

- [ ] The full demo script (§2) runs on the Vercel link, on a phone and on a laptop
- [ ] The demo works offline with cached replies, and the backup video is recorded
- [ ] Impact test results (§15) and interview quotes are filled in
- [ ] Slides and documentation are done, and the submission is in before Thursday 11am

---

## 13a. Why RePair (vs what already exists)

Judges will ask "why not just use X?". Short answers:

| Existing option | What it does | What RePair adds |
|---|---|---|
| **Carousell giveaways / free-stuff groups** | Lets you list items for free | AI condition check, data-wipe guidance, safety warnings, routing to repair or the right recycling channel, and matching that favours people in need instead of whoever replies first |
| **ChatGPT or any AI chatbot** | Gives general advice | Actually matches you with a receiver, opens a chat, and shows verified Singapore bin locations from official data |
| **ALBA Step Up app** | Finds e-waste bins, rewards recycling | Reuse and repair come first; recycling is the last resort |
| **Engineering Good** (refurbishing charity) | Refurbishes donated laptops for low-income families; donors email and drop off at its office | Phones and other devices too, a two-minute photo flow instead of email plus a weekday office trip, and disposal guidance for what can't be reused. Could feed charities like this later |

**One-liner:** *"ChatGPT can tell you your laptop still works. RePair gets it into the hands of a student who needs it."*

## 13b. Pitch Q&A: trust and safety

- **"Isn't chatting with strangers risky?"** For the prototype, handovers happen at public places the giver chooses (e.g. MRT exits), and the giver controls the handover details. Next step: verified accounts and partner referrals.
- **"What stops someone grabbing free devices to resell?"** Every request must state its purpose, referred requests get priority, and next step is verification through schools, family service centres and charities.
- **"Is my data safe?"** The AI gives device-specific wipe steps before any listing is created; nothing is listed until the giver confirms the wipe.
- **"What about privacy (PDPA)?"** The prototype stores only a display name and a handover area. Full PDPA compliance is on the next-steps list.

---

## 14. After the hackathon (for the "next steps" slide)

- Real accounts and phone verification
- Verified referrals from schools, family service centres and charities
- Partner with refurbishing charities (e.g. Engineering Good) to send them pre-screened devices
- Deeper repair flow: repair-shop partners, booking, community repair events
- Expand beyond Singapore: e-waste is a global problem (62 million tonnes in 2022, only 22.3% formally recycled)
- Requester accept/decline with auto-reassign; reliability scores
- Notifications (push/email)
- Organisation accounts (schools, NGOs) and bulk donations
- Fairness and anti-abuse rules
- Chinese / Malay / Tamil
- Impact dashboard (kg of e-waste diverted, CO₂ saved)
- PDPA compliance, moderation, and an admin dashboard

---

## 15. Impact testing (evidence for the pitch)

**Why:** HackRift asks for *"evidence of potential impact: use testing, feedback, or simulations to support your claims"* and *"decide how you will know someone's life improved."* These three small tests give you real numbers for one slide. Run them on **Wednesday** (hours 24–36), once the main flows work, so results are in before the feature freeze.

| Test | What to do | Who / how many | Time | Result to show on the slide |
|---|---|---|---|---|
| **1. AI accuracy** | Run real device photos through the chat. For each, note: was the device identified correctly? Was the verdict (usable / fixable / not usable) sensible? | 20 photos of real devices from the team, friends and family (mix of working, cracked, swollen, small appliances) | ~1 h | *"Identified 18/20 devices correctly; verdict sensible for 17/20"* |
| **2. User test** | Let people try the app with a device they own. Watch where they get stuck (fix those before the demo). Then ask the two questions below | 3–5 people, ideally including someone with an old phone in a drawer and a parent or student who'd want a device | ~1–1.5 h | *"4 of 5 people said they'd now give away, repair or recycle a device they've been keeping"* + 1–2 quotes |
| **3. Recycling advice check** | For 15–20 common items, compare RePair's recycling answer with NEA's "Where to recycle e-waste" page | Team, at a desk | ~30 min | *"Recycling advice matched NEA's official rules for 20/20 items"* |

**Questions for the user test**
1. "Before today, what were you planning to do with this device?" (keep it / bin it / sell it / didn't know)
2. "After using RePair, what would you do with it now?" and "Was anything confusing?"

**Record results here as you go**

| Test | Result | Notes / quotes |
|---|---|---|
| AI accuracy | __ / 20 identified · __ / 20 sensible verdict | |
| User test | __ / __ would now act | |
| Recycling check | __ / __ matched NEA | |

**On the slide, be honest:** these are small tests, so call them early evidence ("in our tests…"), not proof of large-scale impact.

---

## 16. Fact-check results (checked 7 Dec 2026)

| # | What we checked | Finding | What changed in this spec |
|---|---|---|---|
| 1 | Where swollen or damaged batteries go | MSE says damaged rechargeable batteries should go through **ALBA's e-waste collection drives or ALBA's depot** (not public bins). Safety rules: don't charge a swollen battery; tape the ends of rechargeable batteries; seal leaking ones in a leak-proof bag | Routing table updated; removed **[verify]** |
| 2 | Power banks in ALBA 3-in-1 bins | **Confirmed.** NEA lists power banks under the 3-in-1 bin. Also found: items must fit a **500 mm × 250 mm** slot; small TVs and desktop monitors are accepted; long fluorescent/LED tubes are not. Cables and chargers aren't on the 3-in-1 list | Routing table updated; cables/chargers routed to other recyclers |
| 3 | OneMap search without an API key | **Not reliable.** Current documentation describes the search API as needing a token (from a free account). | Default to a hard-coded town table; OneMap with a token is optional |
| 4 | The data.gov.sg dataset link | The old link exists, but the clearest current dataset is **E-waste Recycling (GEOJSON)** (`d_db40d004…`), which includes ALBA bins **and** voluntary recyclers like KGS. data.gov.sg notes it was **last updated June 2022** and may be outdated | Seed data now uses this dataset for both map layers; added an "Official NEA data (Jun 2022)" label and a cross-check step |

**Still to confirm yourselves before the demo**
- [ ] Open ALBA's live map and check that 2–3 bins near your demo locations (e.g. Tampines, Bedok) exist in the imported data.
- [ ] Check ALBA's doorstep collection page for current fees (NEA says large household appliance collection has been free since 1 Jan 2025).
- [ ] Re-check any statistic you put on a slide against its source in the Problem and evidence section.

---

## Sources

- NEA — Where to recycle e-waste: https://www.nea.gov.sg/our-services/waste-management/3r-programmes-and-resources/e-waste-management/where-to-recycle-e-waste
- NEA — EPR system for e-waste management: https://www.nea.gov.sg/our-services/waste-management/3r-programmes-and-resources/e-waste-management/extended-producer-responsibility-(epr)-system-for-e-waste-management-system
- data.gov.sg — E-waste Recycling (GEOJSON): https://data.gov.sg/datasets/d_db40d004afeb5a7f0f555fdcc34934cc/view (collection page with update note: https://data.gov.sg/collections/1443/view)
- data.gov.sg — Lighting Waste Collection Points: https://data.gov.sg/datasets/d_6226f69998ed0cb62151af37706508cd/view
- MSE — Fire hazards from discarded lithium-ion batteries (where damaged batteries go): https://www.mse.gov.sg/latest-news/written-reply-to-parliamentary-question-on-fire-hazards-from-discarded-lithium-ion-batteries-and-power-banks/
- Consumer Product Safety Office — Lithium-ion battery safety tips: https://www.consumerproductsafety.gov.sg/consumers/product-safety-tips/products-that-charge-or-power-appliances/safety-tips-on-lithium-ion-batteries/
- Repair Kopitiam: https://go.gov.sg/repair-kopitiam

**Evidence sources (Problem and evidence section)**
- NEA e-waste study (2018): https://www.nea.gov.sg/media/news/news/index/stakeholders-sharing-responsibility-is-key-to-building-a-sustainable-e-waste-management-system-nea-study
- MSE, International E-waste Day remarks (data security): https://www.mse.gov.sg/latest-news/opening-remarks-by-sms-amy-khor-at-international-e-waste-day/
- Cinch whitepaper on idle smartphones (2025): https://ecommercenews.asia/story/singapore-urged-to-embrace-circular-tech-to-slash-e-waste
- Low-income families' device ownership (ST, Apr 2022), as cited by Engineering Good: https://events.development.asia/system/files/materials/2022/10/202210-engineering-good-supporting-vulnerable-through-technology.pdf
- SUTD study on seniors and digital devices: https://www.sutd.edu.sg/news-listing/from-smart-nation-to-wise-nation-bridging-the-last-digital-mile-for-seniors/
- Global E-waste Monitor 2024 (ITU/UNITAR): https://www.itu.int/en/mediacentre/pages/pr-2024-03-20-e-waste-recycling.aspx
- Engineering Good (for the comparison): https://www.tech.gov.sg/technews/how-tech-has-connected-and-uplifted-singapore-in-a-difficult-year/
