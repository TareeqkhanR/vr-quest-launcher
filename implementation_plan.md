# Implementation Plan — One-Click Direct Quest 3 APK Deployment

## Goal

Enable users to visit the Aether Link website on their PC, click **one button**, and have the VR app (`LatheFactory trail 1.apk`) automatically installed & launched on their **Meta Quest 3** headset — no Meta Quest Browser required. The PC and Quest must be on the same WiFi network (or connected via USB).

---

## How It Works (Architecture)

```mermaid
sequenceDiagram
    participant User as 🖥️ User's Browser
    participant Server as 🌐 Next.js Server (localhost:3000)
    participant ADB as 🔧 ADB on PC
    participant Quest as 🥽 Meta Quest 3

    User->>Server: Click "Launch VR on Quest 3"
    Server->>ADB: adb connect <quest_ip>:5555
    ADB->>Quest: TCP handshake
    Quest-->>ADB: Connected
    Server->>ADB: adb install -r LatheFactory.apk
    ADB->>Quest: Push APK
    Quest-->>ADB: Success
    Server->>ADB: adb shell am start -n <package>/<activity>
    ADB->>Quest: Launch app
    Quest-->>User: VR app opens on headset!
```

The Next.js server acts as a bridge between the browser and ADB commands. The browser sends API requests, the server executes ADB commands on the PC, and ADB communicates with the Quest 3 over WiFi or USB.

---

## User Review Required

> [!IMPORTANT]
> **ADB (Android Debug Bridge) is required.** ADB must be installed on the PC running the website. The implementation plan includes a setup wizard that guides the user through:
> 1. Installing ADB (download link + instructions)
> 2. Enabling Developer Mode on Quest 3
> 3. Pairing Quest 3 over WiFi using `adb pair`
>
> ADB is NOT currently installed on your system. The wizard will help you set it up.

> [!WARNING]
> **Developer Mode required on Quest 3.** The user must enable Developer Mode in the Meta Horizon app on their phone before ADB can connect. This is a one-time setup. The wizard will guide through this.

> [!IMPORTANT]
> **APK file path:** The APK will be served from the hardcoded path `D:\LatheFactory trail 1.apk`. For production, you'd want this to be configurable.

---

## Open Questions

1. **Do you know the package name and main activity of your APK?** (e.g., `com.company.lathefactory/.MainActivity`). If not, we'll auto-detect it using `aapt dump badging` after ADB is set up.
2. **Do you want USB cable support too, or WiFi-only for now?** The plan includes both but WiFi is the primary flow.

---

## Proposed Changes

### Backend — ADB Bridge API Routes

#### [NEW] [route.ts](file:///d:/animation/Google%20model%20viewer/src/app/api/quest/route.ts)
- **POST** API route that accepts JSON actions:
  - `{ action: "check-adb" }` — Verify ADB is installed and accessible
  - `{ action: "connect", ip: "192.168.x.x", port: 5555 }` — Connect to Quest 3 over WiFi
  - `{ action: "pair", ip: "...", port: "...", code: "..." }` — Pair Quest 3 using WiFi pairing code
  - `{ action: "devices" }` — List connected ADB devices
  - `{ action: "install" }` — Install the APK on the connected Quest 3
  - `{ action: "launch" }` — Launch the VR app on Quest 3
  - `{ action: "status" }` — Get current Quest connection status
  - `{ action: "disconnect" }` — Disconnect from Quest 3
- Uses Node.js `child_process.exec` to run ADB commands
- Returns JSON responses with success/error status and console output

---

### Frontend — Setup Wizard & One-Click Deploy UI

#### [MODIFY] [page.tsx](file:///d:/animation/Google%20model%20viewer/src/app/page.tsx)
- Add a new **"Direct Quest Deploy"** section in the sidebar with:
  - **Setup Wizard** (accordion-style steps):
    1. ✅ Check ADB Installation — button to verify, with download link if missing
    2. ✅ Enable Developer Mode — instructions with screenshots
    3. ✅ WiFi Pair Quest 3 — input fields for IP, port, pairing code
    4. ✅ Connect Quest — one-click connect button
  - **One-Click Deploy Button** — large, glowing "🚀 Deploy & Launch VR" button that:
    1. Connects to Quest (if not already)
    2. Installs the APK
    3. Launches the app on the headset
  - **Live Status Panel** — shows connection state, install progress, and launch status
  - All actions log to the existing terminal console

#### [MODIFY] [page.module.css](file:///d:/animation/Google%20model%20viewer/src/app/page.module.css)
- Add styles for the setup wizard steps (numbered circles, progress indicator)
- Style the deploy button with a large gradient glow animation
- Add step completion checkmark animations
- Style the pairing input fields

---

### Configuration

#### [NEW] [next.config.ts](file:///d:/animation/Google%20model%20viewer/next.config.ts) (modify existing)
- Add `serverExternalPackages` to allow `child_process` in API routes (may be needed)
- Configure the API route to handle longer timeouts for APK installs

---

## Verification Plan

### Manual Verification
1. Run `npm run dev` to start the dev server on `localhost:3000`
2. Open the website in a browser on the PC
3. Follow the Setup Wizard:
   - Step 1: Click "Check ADB" — verify it detects ADB status
   - Step 2: Read Developer Mode instructions
   - Step 3: Enter Quest 3 WiFi pairing details and click "Pair"
   - Step 4: Click "Connect" to establish ADB connection
4. Click the **"🚀 Deploy & Launch VR"** button
5. Verify the APK installs and launches on the Meta Quest 3 headset
6. Check the terminal console for detailed log output of each step

### Pre-requisite Setup (One-time)
1. Download ADB platform-tools from Google
2. Enable Developer Mode on Quest 3 via Meta Horizon mobile app
3. On Quest 3: Settings → Developer → Wireless debugging → Enable → Pair with new device
4. Note the IP, port, and pairing code shown on Quest 3
