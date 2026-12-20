# Raahat | Winter Hacks build plan

> **Implementation update, 19 December.** The [working app](README.md) now supports a shared board with multiple bags, direct outreach and NGO requests. Anyone can post, and each volunteer selects a 5 km or 10 km service area. The early one-bag design and invitation roles below are planning history. The current version uses per-browser identities, a shared community board, a separate sample board, private coordination, and codes at both pickup and delivery. See [deployment](DEPLOY.md) for the current AWS steps.

**One developer with Codex · 19–20 December 2026 · All times IST · Planning document**

> Five donated jackets. Two volunteers reach for the same bag. Halfway through the trip, the shelter only needs two. Where do the other three go?

Build a mobile web app that lets a winter drive coordinator answer that question. A donor offers clean, usable winter wear at a collection point. One volunteer takes custody. A coordinator can change a request after pickup, redirect surplus and verify each handoff. The donor sees where the items went.

This is an original take on [Blanket Run, one of the official prompts](https://www.wemakedevs.org/aws/winter). The differentiator is what happens **after pickup**, when an edit on the organizer's screen must change the rider's instructions without counting one jacket twice.

## 1. The first working release

Use a single drive in South Delhi with illustrative locations, one active bag and two verified-by-the-organizer requests. Seed fictional names and public meeting points. Keep all matching, claims, updates and receipts functional. Label demo data clearly. No NGO partnership or actual deliveries are implied.

| Person | What they do | What proves it works |
| --- | --- | --- |
| Donor | Choose a collection point, jacket, sweater or blanket, size band, quantity and pickup window. Confirm usable condition. | A bag ID appears with the proposed destinations. The donor can follow the receipt count. |
| Coordinator | Enter or edit two requests, each with an item, size, total needed, priority, closing time and meeting point. Confirm community reports before matching. | A changed quantity produces a new plan and an explanation. |
| Volunteer | Enter starting point, intended destination, available time and bag capacity. Claim the trip, mark pickup and acknowledge changed stops. | A second phone cannot claim the same bag. The winner retains custody after a reroute. |
| Receiving desk | Confirm the quantity in person and show the assigned volunteer a one-use QR or numeric code. | Each stop gets its own receipt. Delivery totals change only after verification. |

**Street outreach.** A coordinator can enter a request from a phone call or a volunteer report as an approximate area and quantity. A partner outreach desk acts as the receiving point after confirming the need. Never publish sleeping locations, faces, names or personal contact details. People receiving clothing need no app or account. A receipt proves transfer to the desk, not delivery to an individual.

**Scope boundary.** One homogeneous bag per run. Mixed donations become separate bags. Use a second run for a new bag. No marketplace, payments, live GPS tracking, citywide fleet optimization, SMS or public partner onboarding during the event.

### Optional donor path · 30-minute partner pickup

[Try the pickup and warehouse walkthrough](prototype/pickup.html). The donor chooses **Request a pickup** or **Drop off at a hub**. This alternative intake path feeds the existing NGO run. Keep the direct volunteer path available.

**Partner proposal.** Amazon Now is a potential quick-commerce partner. Its [India network announcement](https://www.aboutamazon.in/news/retail/amazon-now-india-ultra-fast-delivery) describes rapid retail delivery. No donation agreement, rider API or warehouse access has been verified. A separate [Swiggy Genie and Goonj campaign](https://blog.swiggy.com/esg/genie-donation-campaign-in-association-with-goonj-4th-november-2020-12th-november-2020/) previously used couriers to take donations to collection centers. Use fictional couriers and independent Raahat hubs for the demo.

1. **Donor.** Offer one sealed bag of clean, dry clothes. Check service area, bag limit, hub hours, available shelf space and courier capacity. Offer a target of pickup within 30 minutes of the request only when feasible. It is a pickup estimate. Sorting and NGO delivery happen later. If capacity is missing or a rider declines, allow rescheduling or self drop-off.
2. **Courier.** A participating operator must authorize a separate paid job. The rider opts in and receives only the assigned collection details. Do not ask drivers on unrelated orders to pick up bags. In a pilot, agree compensation, insurance, safe load limits and handling with the operator. Choose an approved hub with a dedicated donation area separate from retail goods.
3. **Warehouse.** Scan a bag ID at pickup and again at intake. Mark it received pending inspection. Check category, size, condition and quantity. Hold damaged or uncertain pieces for review. Keep discrepancies visible to the donor. Only accepted items become dispatchable.
4. **Nearby NGOs.** Match verified requests by item and size, available hours, urgency and feasible road distance. Combine compatible bags into later dispatches, retaining bag-to-receipt traceability. For the demo, a single bag of five medium jackets covers two for Seva Hall and three for Udaan. Keep any surplus at the hub. The original claim, rerouting and receipt checks apply from the hub onward.
5. **Proof.** Warehouse intake is an intermediate custody event. Only the final NGO receipts count towards donations. A paid pickup is distinct from volunteer service. For a partially accepted bag, issue the donor acknowledgment for the quantity actually delivered only after all remaining units have a recorded resolution.

**Integration boundary.** Keep the hackathon courier adapter simulated with no outgoing orders or address collection. For a later pilot, Lambda would request an offer from an approved provider, reserve one job and hub slot, and validate provider events. Use conditional writes with a bag ID, revision and unique event ID so repeated pickup or intake scans cannot create duplicate stock. Release a pre-pickup reservation on timeout or cancellation. After collection, require an explicit transfer or return. An expired estimate never abandons a bag in transit.

**Demo checks.** Try an uncovered area, a partial inspection, and an NGO reducing its order. Reconcile the original quantity against review holds, hub stock, in-transit items and NGO receipts. Keep the dispatch demo as the main story. Use the intake preview only if the core flow works on AWS and there is room in the video.

## 2. The demo that drives development

Use two browser profiles for volunteers, a coordinator window and a phone for handoff. Use a real jacket as the prop. No second developer is required.

| Moment | Seva Hall | Udaan outreach desk | Custody |
| --- | --- | --- | --- |
| Requests open | 5 medium adult jackets, urgent | 3 medium adult jackets, normal | 5 at Campus Gate |
| Claim and pickup | 5 assigned | 3 still needed | One rider carries 5 |
| Seva receives outside help and changes its total to 2 | 2 assigned | 3 assigned | Same rider carries 5 |
| First receipt | 2 received | 3 assigned | Rider carries 3 |
| Second receipt | 2 received | 3 received | Rider carries 0 |

The original eight requests fall to five when Seva revises its need. Only five jackets are delivered through Raahat. If Udaan cannot accept them, show **3 awaiting assignment** and request coordinator help. Never force an incompatible match.

## 3. Interface direction

**Visual idea.** A single warm orange thread links the pickup and the receiving desks. Use an understated folded scarf mark, the Raahat wordmark, and a small location and sync indicator. Open directly on the current run. The map and the changing quantities carry the story.

| Surface | Composition and main action |
| --- | --- |
| Coordinator dispatch | Desktop has a wide street map on the left and a 330–380 px run sheet on the right. Show the custody line, ordered stops, quantities and one primary action. Edit demand in place with a before/after preview. |
| Volunteer phone | Large next-stop name, quantity to hand over and one thumb-level action. Show a compact itinerary below. A changed route opens a persistent acknowledgement strip. |
| Donor phone | One item per entry. Photo or manual input, count, condition, collection point. Show a five-mark receipt tracker after submission. |
| Receiving desk | Show expected item and count. Require physical count confirmation before revealing the stop's QR. Keep a manual code available for camera failure. |

**Design tokens.** Ink #122735, paper #FAF7F1, orange route #F47739, dark rust action #A63912, delivered teal #006A55. Use a locally available system sans or self-hosted licensed Manrope, tabular counts, 8 px spacing, 16 px corners and at least 44 px tap targets. Keep normal text at 4.5:1 contrast or higher. Use an outline under the route for clarity. Pair color with stop numbers, icons and labels.

**Signature interaction.** On a confirmed change, hold the camera still. Leave the previous end point visible. Change Seva's quantity from 5 to 2, extend the line to Udaan over 600 ms, and move three of five jacket marks to the second stop. The rider sees “Seva now needs 2. Take 3 to Udaan.” After each scan, turn only the confirmed marks into checks. With reduced motion, switch immediately and keep the text. No fake moving riders or unverified impact counters.

**Small screens.** At 760 px and below, stack the map above the task sheet. At 360 px the list alone must still support every step. Keep the last sync time visible. After a failed refresh, flag stale data and prevent silent offline claims or receipt confirmations.

### Recognition after delivery

[Try the certificate and sharing preview](prototype/recognition.html). The local example uses fictional names and marks every export as a demo. In the AWS app, show **View certificate** in a participant's own history once their contribution qualifies. An offer, reservation, pickup or unsuccessful claim alone never qualifies.

| Who | When it unlocks | Receipt-backed example for Run 014 |
| --- | --- | --- |
| Donor | Their bag is fully received | Certificate of donation · 5 jackets confirmed at 2 desks |
| Volunteer | Their assigned run is complete | Certificate of service · 1 run, 2 handoffs, 5 jackets delivered |
| NGO or outreach desk | Its own handoff is confirmed | Certificate of appreciation · Seva Hall received 2 jackets, Udaan received 3. Each sees only its own receipt. |

**One delivery, different contributions.** The overall count stays at 5. Never infer volunteer hours, people helped or onward distribution. These Raahat acknowledgments make no claim of cash value, tax eligibility or third-party endorsement.

**Personal and public versions.** The landscape certificate includes the participant's display name, role, receipt date and contribution. Allow PNG download and printing to PDF. The square social card defaults to an unnamed role, a confirmed count and the drive name. Names require an explicit choice per share. Omit exact locations, recipients, routes, pickup codes, tokens and other participants' details from public exports.

**Share flow.** Preview the exact card. Offer [native sharing](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/share) when the browser [can share the file](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/canShare). Keep [PNG download](https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/toBlob) and a copyable caption available. The participant chooses the social app and posts personally. Never auto-post. Let them cancel without losing their card.

**Implementation.** Derive the records in Lambda from committed receipts. Scope by drive, role, participant and qualifying receipt or run. Retries produce the same record with the original completion timestamp. Return only the viewer's own records. Reuse one client-side drawing template per format. Keep files local and the demo label permanent on seeded records. Skip public verification URLs for this release.

## 4. Stack and AWS responsibilities

| Layer | Choice and reason |
| --- | --- |
| Web | React, Vite and TypeScript. CSS variables, Lucide icons, native CSS transitions and SVG for the five jacket marks. TanStack Query refreshes visible sessions every two seconds and immediately after a write. Stop polling hidden tabs. |
| Hosting | [AWS Amplify Hosting](https://docs.aws.amazon.com/amplify/latest/userguide/manual-deploys.html) serves the Vite build over HTTPS. Use hash routing for the demo. Deploy the contents of dist. |
| API | API Gateway HTTP API → one TypeScript [Lambda on Node.js 24](https://docs.aws.amazon.com/lambda/latest/dg/lambda-runtimes.html). Validate requests with Zod. Lambda owns permissions, recommendations, custody and receipts. |
| Data | DynamoDB on demand. One compact, versioned item per demo drive keeps allocation and custody in a single [conditional write](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/Expressions.ConditionExpressions.html). Read the base table with [strong consistency](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/HowItWorks.ReadConsistency.html) after conflicts. |
| Maps and trips | MapLibre GL JS with [Amazon Location map access](https://docs.aws.amazon.com/location/latest/developerguide/using-apikeys.html). Restrict the browser key to map reads and app origins. Call [CalculateRoutes](https://docs.aws.amazon.com/location/latest/APIReference/API_CalculateRoutes.html) from Lambda for road geometry and duration. Keep the route schematic and accessible list available if maps fail. |
| Photo assistant | After the core works, send a downsized garment-only photo to Lambda and an image-capable model through [Amazon Bedrock Converse](https://docs.aws.amazon.com/bedrock/latest/userguide/conversation-inference.html). Suggest category and visible label only. Donor confirms size, count and condition. Discard the image. No S3 upload pipeline needed. |
| Deployment and proof | AWS SDK v3, esbuild, [AWS SAM](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/using-sam-cli-deploy.html), CloudWatch logs, Vitest. Use structured event logs with action, version, outcome and count. Exclude bodies, tokens, pictures and precise coordinates. |

**Setup gate.** Node 24 and npm are present. AWS and SAM CLIs were not found on PATH during planning. Install the [AWS CLI](https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html) and [SAM CLI](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/install-sam-cli.html). Use an existing named profile or browser sign-in, never credentials in the repository. Check the account locally and test actual service permissions. Start with Mumbai for the core, confirm map routing and a Bedrock model in an allowed region before depending on them.

**First deployment.** Bundle the Lambda with esbuild before SAM packaging. Deploy a health endpoint and DynamoDB write/read using `sam validate`, `sam build` and `sam deploy --guided`. Publish a minimal HTTPS page and verify a request from a phone. If SAM setup stalls, use the AWS console to deploy the same bundled Lambda, table and HTTP API. Restrict CORS to the local development and deployed web origins.

**Spend and access.** Use the Free Tier where eligible. Configure a small budget alert before enabling paid calls. An alert does not stop spending. Throttle the API and cap image calls per run. Cache route results for the current revision. Use least-privilege roles. Disable optional calls and remove unneeded resources after judging.

## 5. Build the hard part first

**Data shape.** Drive ID, revision, timestamp, one bag, two needs, volunteer options, assigned rider, ordered allocations, unallocated quantity, pickup time, receipt records and a short event history. Keep images and route geometry outside the drive item. Use drive ID plus revision to reject stale route responses. This small model is deliberately limited to the demo. A production multi-bag system would require separate records and atomic reservations across them.

**Matching.** Filter for confirmed open requests with the same category and size band. Blankets have no size band. Subtract quantities already received. Prefer urgent requests, then earlier closing, then less additional travel, then stable request ID. Assign up to remaining demand, one unit at a time or in batches. Display the reason for each match.

**Routing.** Compare a volunteer's direct trip with a trip through pickup and eligible stops. Check both stop orders for two destinations. Include handoff time and reject late arrivals or excess detours. Show extra minutes only when returned routing data supports them. After pickup use the rider's last confirmed waypoint or explicitly selected current point. If no feasible route exists, keep surplus with the rider for coordination. Replanning never silently transfers custody.

**Concurrency.** Every write includes an expected revision and a unique action ID. The API reads, validates, computes and conditionally replaces the small state if the revision still matches. Claim also requires unclaimed status. Reject a competing claim with HTTP 409 and refresh the losing device. Store processed action IDs with results so retries cannot duplicate a pickup or delivery. Enforce `assigned + awaiting assignment + received = donated` after every mutation. Never decrease demand below the amount already received.

**Handoff.** The server issues a short-lived code tied to the drive, stop, quantity and plan revision. QR and manual entry represent the same confirmation. Only the assigned rider may redeem it. Rate-limit attempts and consume it atomically with the receipt. Reject another stop's code, expired codes, changed allocations and replays. Reissue after a replan. Mark complete only when all five have receipts.

**Demo identities.** Seed separate, expiring opaque invitations for a donor, coordinator, two volunteers and two receiving desks using a local setup script. Exchange the invitation from the URL fragment, clear it and keep the session per tab. Lambda checks the role and drive on every command and filters responses. Never send the receiver's code to the volunteer in the drive feed. Seed a fresh room per recording. Real organization verification and production identity management are outside this prototype.

| Planned endpoint | Function |
| --- | --- |
| POST /session | Exchange an invitation for a role-scoped session |
| GET /drive | Return the authorized view, revision and sync timestamp |
| POST /bag and PUT /needs/{id} | Create the bag or update demand and recalculate allocations |
| POST /trip and POST /claim | Compare detours and conditionally assign one volunteer |
| POST /pickup and POST /acknowledge | Record custody and confirm updated instructions |
| POST /stops/{id}/code and POST /stops/{id}/receive | Issue and redeem a stop-specific handoff |
| GET /me/certificates | Read only eligible acknowledgments for the current participant |
| POST /suggest | Optional photo classification with manual fallback |

**Suggested repository.** `web/` for React, `api/` for handlers and storage, `shared/` for schemas and pure matching logic, `scripts/` for demo seeding and race tests, `tests/` for fixtures and integration checks, and `template.yaml` for SAM. Commit working milestones during the event. Keep secrets, generated invitations, local environment files and deployment outputs out of Git.

## 6. Solo schedule and scope cuts

| IST | Deliverable and exit test |
| --- | --- |
| Sat 19 Dec, 15:00–16:15 | Check in, verify account access, bootstrap repository, deploy small AWS read/write path. Check routing and model access briefly. |
| 16:15–19:30 | Build drive state, invitations, conditional claims, demand edits and receipt validation. Race two real API calls. One must succeed and one must lose. |
| 19:30–20:00 | Break. |
| 20:00–23:30 | Wire donor, coordinator, rider and receiving views. Run the full five-jacket scenario with manual codes and a schematic route on two devices. Save a backup recording. |
| Overnight | Rest. Keep a known working deployment. |
| Sun 20 Dec, 08:00–10:30 | Add the road map, measured detour, route change and jacket animation. Verify mobile layout, last-sync and conflict states. |
| 10:30–12:00 | Add QR display and phone scanning. Keep numeric entry. Test denied camera access and old codes. |
| 12:00–13:00 | Break and a first-time user walkthrough if someone is available. |
| 13:00–14:00 | Wire the reusable certificate and share layouts to receipts. Add Bedrock only if time remains and the core is green. |
| 14:00–16:00 | Test on deployed AWS, fix failures, capture sanitized logs, finalize README, attribution, architecture and screenshots. Freeze features. |
| 16:00–19:30 | Record, edit and upload a 2:40 demo. Verify all links signed out. |
| 19:30–21:00 | Submit and save confirmation. Keep the remaining time for upload or form issues. |

If behind, drop photo recognition first, then custom map styling, then camera scanning. Keep the working manual receipt. A schematic must be labeled as such. Do not claim a calculated road ETA without a routing result. Protect the race, reallocation, receipt checks and recording time.

## 7. Release checks

- [ ] Two claimed-at-once requests yield one winner and one conflict on AWS. Repeating the winner's original request is harmless.
- [ ] Five jackets become two plus three on both screens. Reloading preserves the rider, counts and revision. Test a wrong size, closed desk and no alternative.
- [ ] A delayed old response cannot overwrite a newer plan. A second demand change invalidates the prior handoff code.
- [ ] Wrong role, missing session, invalid quantity, expired code and duplicate redemption cannot mutate inventory.
- [ ] Unplug the network, deny camera access and disable the model. Verify recovery and manual paths.
- [ ] Test narrow phone and desktop views, keyboard operation, reduced motion and readable contrast. Confirm no recipient information appears publicly.
- [ ] Compare the event log, database and donor receipt. Report measured outcomes only.
- [ ] First receipt unlocks only the first desk's acknowledgment. The second unlocks the other desk, donor and assigned rider. Verify a retry never issues extras, counts stay at five, exports default to anonymous, and sharing can be canceled.

## 8. The 160-second submission

| Video | What the judges see |
| --- | --- |
| 0:00–0:12 | Show the bag and the opening question. Introduce a simulated winter drive. |
| 0:12–0:33 | Confirm the donation and two competing needs. Show photo assistance only if it works. |
| 0:33–0:57 | Two volunteers press Claim. One wins. The other sees who took the run. Mark pickup. |
| 0:57–1:32 | Change five to two. Keep coordinator and rider screens visible. The second stop appears, the rider acknowledges and quantities stay balanced. |
| 1:32–2:02 | Verify both handoffs. Replay an old code once. Show the donor's five confirmed items. |
| 2:02–2:28 | Show the deployed endpoint, Lambda log and redacted DynamoDB revision and receipts for the same run. Show the actual services used. |
| 2:28–2:40 | Show the donor certificate becoming an anonymous social card. Flash the volunteer and partner views. Close on one bag, one volunteer and two confirmed handoffs. |

Follow the [official rules](https://www.wemakedevs.org/aws/rules) and [Winter Hacks schedule](https://www.wemakedevs.org/aws/winter). Check in and complete required student verification. Submit a public repository with genuine event history, a public or unlisted YouTube video under three minutes and a short problem, build and AWS write-up. List Codex and other AI tools used, credit third-party work and licenses, and distinguish simulated locations from tested functionality. The event closes at midnight IST at the end of Sunday, 20 December.
