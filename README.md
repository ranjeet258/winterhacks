# Raahat — Local winter clothing donations

**[Open the live website](https://main.d2mxfxtif6y0jx.amplifyapp.com/)** · **[Watch the 2-minute demo](https://main.d2mxfxtif6y0jx.amplifyapp.com/tour.mp4)**

No sign-in required. On the **Demo board**, choose **Suggested pickup** to follow five jackets from pickup to delivery. [Follow the step-by-step guide](#try-it-in-two-minutes) or [run Raahat locally](#run-locally).

**A neighborhood exchange for warm clothing.** Anyone can post spare winter wear or report a confirmed need. A volunteer picks a 5 km or 10 km area, collects a compatible bag and hands it to a community contact or an NGO. Recipients do not need a device or account.

Built for [Winter Hacks](https://www.wemakedevs.org/aws/winter), inspired by Blanket Run. This is a working pilot with two separate boards. Demo records are fictional. No affiliated organization or field delivery is implied.

[![Watch the demo showing two jackets delivered to a shelter and three near a mandir](public/tour.jpg)](https://main.d2mxfxtif6y0jx.amplifyapp.com/tour.mp4)

**What happens when a shelter needs fewer jackets after pickup?** In the demo, a volunteer collects five jackets. When the shelter reduces its request to two, Raahat finds a nearby request for the other three. The volunteer reviews the new route and confirms each delivery with a separate one-time code.

The **2 min tour** button shows the animated handoffs alongside real mobile screens captured in a local test. Tap the play icon in the header on narrow screens. [English captions](public/tour.vtt) are included.

## Deploy from AWS CloudShell

The app runs locally with SQLite. The [deployment guide](DEPLOY.md) explains how to build the release ZIP and provision Amplify Hosting, API Gateway, Lambda and DynamoDB in Mumbai. The default landing page is an interactive demo. Use the separate community link for consenting pilot participants.

## Run locally

Use Node.js 24 with npm. On Windows PowerShell, use `npm.cmd` if script execution is restricted.

```sh
npm ci
npm run dev
```

Open [Explore](http://127.0.0.1:5173/). Local mode uses a file-backed SQLite database in the ignored .raahat folder. The server binds to loopback by default. Use the [AWS deployment guide](DEPLOY.md) for phones or public testing. Nothing in the local run requires AWS credentials. GPS, camera and device sharing depend on browser permissions and a secure context.

## Try it in two minutes

1. Stay on **Demo board** in South Extension. Switch between 5 km and 10 km to see more posts. Choose **Suggested pickup** for the five medium jackets at Green Park.
2. Enter a volunteer alias and claim the bag. Tap **Show handoff code** to simulate the donor. Enter the six digits or scan them on another screen. Confirm pickup.
3. Select **Edit need** at the first destination. Reduce the requested total from five to two. Accept the updated route. Three jackets now go to the outreach request at Lajpat Nagar. The first stop stays at Lodhi Colony.
4. Use each new partner code to confirm two handoffs. View the certificates, switch to a social card, then save or share it. All demo exports are labeled. The contribution total is five jackets.
5. **Demo board → Start fresh demo** creates an independent sample. **Invite people** copies a board URL. Another browser profile can try to claim the same bag. Two tabs of the same profile share one device identity.

## Test a community handoff

Open [Community board](http://127.0.0.1:5173/?board=community) in three **separate browser profiles**. The community starts empty. These steps also work on different devices on the same deployment.

- **Donor** chooses Donate clothes and posts three blankets. Give a short alias and a public meeting landmark. Make separate offers for different items or sizes.
- **Reporter** chooses Report a need and enters three blankets. Choose direct outreach when coordinating with a person who has agreed to receive help, or NGO request when representing the receiving desk. The reporter meets the volunteer or arranges a consensual handoff. Keep identifying details and sleeping locations off the platform.
- **Volunteer** chooses a neighborhood, uses rounded GPS or enters a different area. Select 5 km or 10 km. Both ends must be inside it. Claim the suggested match. Each person can find the run in My activity and exchange private messages with their own counterpart.
- The donor checks the bag and shows a one-time code to the volunteer. At each delivery the receiving poster checks the quantity and shows a different code. The volunteer enters or scans each code. In community mode the volunteer cannot see the partner's code in the feed.
- Each participant sees only their own recognition. A reporter's acknowledgment confirms a handoff to that contact. It does not prove onward distribution. A certificate is an acknowledgment of items, without monetary value or tax status.

Use **Area sketch** for orientation only. It is an illustration with approximate points. Switch to **Street map** for actual map tiles. The sketch uses the same approximate coordinates and straight connectors, not road directions. The street layer requires a connection. Optional AWS driving estimates appear when routing is enabled. The default map provider for the street layer is OpenStreetMap. Respect its [tile policy](https://operations.osmfoundation.org/policies/tiles/) and configure a suitable provider before broader use.

## How it works

- React, Vite and TypeScript power the interface. TanStack Query refreshes visible boards every three seconds. MapLibre renders street maps. Canvas draws the certificates and social images. Sharing is always initiated by the participant.
- The web client calls GET and POST /api/board. The same handlers run in Node locally or behind an API Gateway HTTP API with Lambda. GET /api/health is a liveness check. A successful board operation exercises storage.
- The volunteer's center and post coordinates are rounded to 0.01 degrees. Radius checks use straight-line distances to these approximate points. A request must match category and size. The matcher first takes urgent requests, then the nearest next stop, then earlier expiry. The planner is a greedy heuristic with at most five stops per pass. It does not find a globally optimal route.
- A whole bag needs compatible demand before pickup. Capacity, pickup exclusivity and the volunteer area are checked on the server. A poster may volunteer on other runs. No one can collect their own offer or serve as a receiving partner on their own run.
- Before pickup the volunteer may release the claim. Uncollected reservations expire after 30 minutes or at offer expiry, whichever comes first. After pickup, the volunteer keeps custody. A changed need reallocates the remaining load, requires acknowledgment and invalidates the old code. Unmatched surplus stays assigned to the rider until a compatible new request arrives.
- One conditional write commits the board revision, reservations, handoffs and recent action IDs together. DynamoDB handles hosted writes. SQLite uses equivalent version checks locally. Claims conflict with a stale version. Code redemption validates the current participant, stop, expiry and code even when a partner has just refreshed it.
- Optional POST /api/photo uses Bedrock to suggest category and visible size from a garment-only image. The person must confirm the details. Photo bytes are not saved in the board. Optional POST /api/route uses Amazon Location Routes to compare a driving trip and its direct baseline. No continuous tracking.
- The desktop and mobile layouts share one codebase. `web/` contains UI and map components, `shared/model.ts` the schemas and matcher, `api/drive.ts` state transitions, `api/service.ts` the HTTP contract. `template.yaml` defines the hosted resources. The earlier planning notes and certificate design study are retained for context.

## Tests

```sh
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

The end-to-end suite starts a separate in-memory board on port 5183. To use an existing Playwright Chromium binary set TEST_CHROMIUM to its full path. It exercises the 5/10 km filter, mid-trip change, two receipts, card export, a direct outreach report, private messages and separate parties in mobile browsers.

## Pilot boundaries

- Demo and community identities are anonymous, per browser and origin. Clearing site data loses access. Names, volunteer status and NGO affiliations are self-declared. There is no moderation, identity vetting, abuse response or recovery service. Use controlled demos with consenting testers. Do not use sensitive information. A broadly public launch needs account recovery, verification, reporting, support for abandoned runs, deletion policies and stronger abuse controls.
- A board is a bounded aggregate, capped at 120 posts and approximately 365 KB. Community cleanup is triggered on access. Unreferenced posts age out 48 hours after expiry. Completed run history and its certificates age out after 48 hours, so save the export. Unfinished pickups that are already in transit need resolution. DynamoDB TTL is enabled for demo boards. Local demo files persist until manually removed.
- Device tokens stay in the browser and are sent to the API. Only a digest is stored with the board. Meeting notes and chat are restricted by the service, not end-to-end encrypted. Never put a recipient's name, photo, phone number or exact location in an area label or chat.
- Hosting, public API traffic and enabled optional cloud services may incur charges. Building the release locally does not deploy anything.

## Acknowledgments

Built with OpenAI Codex for planning, implementation, visual design and testing. No AI model is required for matching. The optional image assistant uses the Bedrock model selected by the deployer. Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) or the configured Amazon Location provider as displayed. Typography uses DM Sans and Manrope via Fontsource. Icons by [Lucide](https://lucide.dev/license). Dependencies and versions are recorded in package-lock.json. See [third-party notices](public/THIRD_PARTY.txt).
