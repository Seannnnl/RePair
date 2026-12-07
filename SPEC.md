# RePair — Hackathon Spec (Proof of Concept)

> **Status:** Draft v0.3 · **Last updated:** 2026-12-07 · **Market:** Singapore · **Goal:** a working demo of the core features, not a production app.
> Items marked **[ASSUMPTION]** are guesses; change them freely.

---

## 0. Decisions

| Topic | Decision |
|---|---|
| Purpose | **Hackathon proof of concept.** Build only what the demo needs. |
| Market | Singapore |
| Outcomes | **Usable → give away** (auto-matched) · **Broken → recycle/dispose** (with the right Singapore channel) · **Repair** is an optional extra if time allows |
| Price | Free |
| Who can request | Anyone, no limits |
| Matching | **Automatic.** The system assigns the device to the best request. |
| Giver ↔ Requester | **Carousell-style chat** between the two once matched |
| Handover location | The Giver sets it; the AI chatbot asks for it |
| Sign-in | **None.** Users just enter a display name (saved in the browser). |
| Map layers | ALBA e-waste bins, other recycling points, repair shops |
| Device scope | All electronics |

---

## 1. Pitch (30 seconds)

> Singapore throws away tonnes of electronics every year, much of it still working, and the rest often ends up in the wrong bin. **RePair** is an AI chat that tells you what to do with any device. Snap a photo, answer a few questions, and RePair either **matches it with someone who needs it** (and opens a chat so you can arrange pickup) or tells you **exactly which recycling point takes it** and shows you the nearest one on a map.

---

## 2. Demo script (what the judges will see)

Build backwards from this. If a feature isn't in the script, it's optional.

1. **Requester side (≈30 s).** On the Requests page as "Aisha", post a request: *Laptop · for my kid's home-based learning · Bedok*. Show that there are other seeded requests too.
2. **Giver side, usable device (≈60 s).** Switch user to "Ben" and open the Chat. Upload a photo of a laptop.
   - AI: *"Looks like a Lenovo ThinkPad T480 (~2018). Right?"* → **Yes**
   - AI asks 3–4 quick questions (turns on? battery? screen? charger?) with buttons.
   - AI verdict: **Usable (Grade B)** → *"Want to give it to someone who needs it?"* → **Yes**
   - AI shows a data-wipe checklist, then asks *"Where do you want to hand it over?"* → "Tampines MRT" → *"When are you free?"* → "Weekday evenings"
   - AI: *"Matched! Your laptop has been assigned to **Aisha** in Bedok, who needs it for home-based learning."* → **Open chat** button
3. **Carousell-style chat (≈30 s).** Ben sends *"Hi! Can you collect at Tampines MRT exit A, 7pm Thursday?"* Switch to Aisha, open **Messages**, see the listing card and Ben's message, and reply *"Yes, thank you!!"* Both tap **Mark as handed over / received**.
4. **Broken device (≈45 s).** As Ben, start a new chat and upload a photo of a phone with a swollen battery, or a broken rice cooker.
   - Swollen battery → red **Safety warning** card → recycle instructions.
   - Rice cooker → *"Not usable. Rice cookers **aren't accepted in ALBA bins**; use a general e-waste recycler bin."* → **Show on map**
5. **Map (≈30 s).** The map opens filtered to points that accept that item, showing the nearest one with directions. Toggle the layers: ALBA bins · other recyclers · repair shops.

**Total: about 3.5 minutes.** Practise it, and keep a screen recording as a backup.

---

## 3. Features in scope (MVP for the demo)

### Must have
- [ ] **AI chat** with photo upload, device identification, condition questions with quick-reply buttons, and a verdict
- [ ] **Usable path:** data-wipe checklist → handover location + availability (asked by the chatbot) → listing created → **auto-match** → match card with "Open chat"
- [ ] **Broken path:** safety check → correct Singapore disposal channel → "Show on map"
- [ ] **Requests page:** create a request, see my requests and their status
- [ ] **Messages (Carousell-style):** inbox of conversations; each conversation shows the device card at the top and the messages below; "Mark as handed over"
- [ ] **Map:** real ALBA bin locations + a few other recyclers + a few repair shops, layer toggles, "nearest to me", directions link
- [ ] **No sign-in:** a display-name prompt on first visit + a **"Switch user"** menu for the demo

### Nice to have (only if time allows)
- [ ] **Repair** button on the verdict → a short diagnosis + nearest repair shops on the map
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
| `VerdictCard` | Usable / Not usable, grade A–D, 1–2 line reason, buttons **Give it away** / **Recycle it** (/ **Repair it** if built) |
| `WipeChecklistCard` | 3–5 device-specific steps with checkboxes + **Done** |
| `MatchCard` | "Matched with **Aisha** · Bedok · *for home-based learning*" + **Open chat** (or "No match yet — we'll match it as soon as someone asks") |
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
  - What it's for (short text)
  - Area (postal code or town dropdown)
  - Minimum condition (optional: Any / Good / Like new)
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
                       ├─ usable  → WIPE → LOCATION → AVAILABILITY → create listing → auto-match → MatchCard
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
4. Give a verdict: "usable" (grade A/B/C) or "not_usable" (grade D).
5. If usable and the user wants to give it away: show data-wipe steps, then ask where they want
   to hand it over (place or postal code in Singapore), then when they're usually free.
   Then set stage = "listing_ready".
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

Simplified for the demo. This is based on NEA's e-waste guidance (see Sources); check the current rules before presenting.

| Item | Channel to show | Map layer |
|---|---|---|
| Phones, tablets, laptops, desktops, printers, monitors, routers, modems, set-top boxes, power banks, cables, chargers | **ALBA 3-in-1 e-waste bin** (if it fits). Too big → ALBA collection drive or depot | ALBA bins |
| Household batteries (AA, AAA, AAAA, C, D, 9V, button cell) | ALBA 3-in-1, **Battery & Bulb**, or **Battery-only** bin | ALBA bins |
| Light bulbs / lamps | ALBA 3-in-1 or **Battery & Bulb** bin | ALBA bins |
| Fridges, washing machines, dryers, air-cons, TVs | **ALBA free doorstep collection**, or the retailer's free 1-for-1 take-back when buying a new one | — (show link) |
| Small home/kitchen appliances (rice cookers, kettles, vacuums, microwaves), gaming consoles, speakers, toys | **Not accepted in ALBA bins.** Use a voluntary e-waste recycler's bin (e.g. Shell-Metalo, KGS, Virogreen) | Other recyclers |
| Swollen / damaged batteries | Safety card. Tape the terminals, bag separately, and don't charge. Take to an ALBA collection drive or the depot **[verify]** | ALBA bins |

---

## 7. Matching (simple version)

When a listing is created (and also when a new request is created, to match any waiting listings):

1. Find **open** requests with the **same category** (or a compatible one, e.g. "Laptop" also accepts "Desktop" if you want).
2. Drop any where the device condition is below the request's minimum.
3. Pick the best one with a simple score:

```
score = days_waiting * 1.0          // fairness: oldest request first
      - distance_km  * 0.2          // closer is better
```

4. Create a **Match** (`listing ↔ request`), set both to `matched`, and **create a conversation** with a system message containing the device details and the Giver's handover location/time.
5. If no request matches, the listing stays `waiting`, and the MatchCard says it will match as soon as someone asks.

Distance: geocode postal codes / place names with the **OneMap search API** (free, no key needed for search **[verify]**). If you're short on time, use a hard-coded town → lat/lng table for ~25 Singapore towns.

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
                 category, brand, model, grade, verdict (usable|not_usable),
                 answers (json), image_url,
                 handover_place, handover_lat, handover_lng, availability,
                 created_at

ai_messages      id, assessment_id, role (user|assistant), content,
                 image_url, card_type, card_payload (json), created_at

listings         id, assessment_id, giver_id, title, description, category, grade,
                 image_url, handover_place, handover_lat, handover_lng, availability,
                 status (waiting|matched|handed_over), created_at

requests         id, requester_id, category, purpose, area, lat, lng,
                 min_grade, status (open|matched|received), created_at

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

## 11. Tech stack (optimised for a hackathon)

| Layer | Pick | Why |
|---|---|---|
| App | **Next.js (App Router) + TypeScript + Tailwind** | Frontend and API in one repo; easy deploy |
| UI kit | shadcn/ui | Ready-made buttons, cards, inputs, dialogs |
| DB | **Supabase** (Postgres + Storage for images + Realtime for chat) | Free tier; realtime makes the Carousell chat feel live. *Alternative:* SQLite + Prisma locally, with 2-second polling for chat |
| AI | A vision-capable LLM API with JSON output | Image understanding + structured cards |
| Map | **Leaflet** (react-leaflet) with OneMap or OpenStreetMap tiles | Free, simple |
| Geocoding | OneMap search API | Singapore postal codes and places |
| Deploy | Vercel | One-click, shareable URL for judges |

Put API keys in `.env.local`; never expose them in client code.

---

## 12. Seed data (makes the demo feel real)

- **Users:** Ben (Giver), Aisha (Requester), plus 3–4 more requesters.
- **Requests:** 5–8 across categories and towns (e.g. "Tablet for elderly mum to video-call, Jurong West", "Fridge for new rental flat, Woodlands"). Make sure **none** of them is a laptop in a better position than Aisha's, so the live demo matches her.
- **Map points:**
  - **ALBA bins:** import the real **e-waste collection points dataset from data.gov.sg** (GeoJSON/CSV) and map its description field to bin type.
  - **Other recyclers:** 5–10 hand-entered points (e.g. some Shell stations).
  - **Repair shops:** 5–10 hand-entered (phone/laptop repair in malls, plus Repair Kopitiam venues).
- **Demo photos:** a laptop (usable), a phone with a swollen battery or a rice cooker (broken), and a couple of extra photos for judges to try.

---

## 13. Build plan

Assumes a 24–48 h hackathon with a team of 3–4. Adjust to your timeline and team.

| Phase | Goal | Tasks |
|---|---|---|
| **0. Setup (first 1–2 h)** | Everyone can run the app | Next.js + Tailwind + shadcn, Supabase project, `.env`, tab layout, user name prompt + switcher, deploy an empty app to Vercel |
| **1. Core build** | Each piece works on its own | **A – AI chat:** upload, LLM call, JSON → cards, stage machine · **B – Requests + matching:** form, list, match function, seed requests · **C – Messages:** inbox, conversation, send, mark complete · **D – Map:** import the ALBA dataset, layers, popups, query-param filtering |
| **2. Connect** | The full demo script runs end to end | Chat "listing_ready" → create listing → match → MatchCard → open conversation; RecycleCard → map deep link |
| **3. Polish** | It looks and feels good | Branding (logo, colours), loading states, mobile layout, empty states, cached AI responses for demo photos |
| **4. Pitch** | Ready to present | Rehearse the demo script, record a backup video, prepare 3–4 slides: problem · solution · demo · impact & next steps |

**Suggested split:** Person A = AI chat · Person B = requests + matching + DB · Person C = messages + map · Person D (if any) = design, seed data, pitch deck.

---

## 14. After the hackathon (for the "next steps" slide)

- Real accounts and phone verification
- Repair flow with repair-shop partners and community repair events
- Requester accept/decline with auto-reassign; reliability scores
- Notifications (push/email)
- Organisation accounts (schools, NGOs) and bulk donations
- Fairness and anti-abuse rules
- Chinese / Malay / Tamil
- Impact dashboard (kg of e-waste diverted, CO₂ saved)
- PDPA compliance, moderation, and an admin dashboard

---

## Sources

- NEA — Where to recycle e-waste: https://www.nea.gov.sg/our-services/waste-management/3r-programmes-and-resources/e-waste-management/where-to-recycle-e-waste
- NEA — EPR system for e-waste management: https://www.nea.gov.sg/our-services/waste-management/3r-programmes-and-resources/e-waste-management/extended-producer-responsibility-(epr)-system-for-e-waste-management-system
- data.gov.sg — E-waste collection points dataset: https://data.gov.sg/datasets/d_e8c94e00d7e1dca4ae3248d0a8e39959/view
- Repair Kopitiam: https://go.gov.sg/repair-kopitiam
