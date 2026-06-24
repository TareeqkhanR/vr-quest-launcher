# Aether Link Quest 3 Hub

Aether Link Quest 3 Hub is a web-based, interactive dashboard and 3D model viewer designed to simulate a connection hub for the Meta Quest 3 VR headset. Built with Next.js and React, it provides a comprehensive interface for managing simulated wired and wireless VR connections, tuning visual options, running link diagnostics, and exploring 3D models in an immersive viewer.

## Key Features

- **Interactive 3D Model Viewer**: Utilizes `@google/model-viewer` to render `.glb` and `.gltf` files in 3D. Supports interactive rotation, panning, zooming, auto-rotation, and predefined camera angles.
- **Connection Simulation**: Simulate connecting to a Meta Quest 3 headset via Wired (USB 2.0/3.0) or Wireless (Air Link 5GHz/2.4GHz) interfaces. Simulates real-world network characteristics such as FPS, latency, bandwidth, packet loss, and jitter based on the selected configuration.
- **First-Person POV Mode**: Enter a "Visor POV" mode that simulates looking from inside the headset with a dynamic HUD displaying live connection metrics and battery life.
- **Diagnostic Terminal**: A built-in command-line interface to interact with the device simulator. Run commands like `help`, `adb devices`, `link-test`, `ping`, `status`, and `reboot`.
- **Custom Model Upload**: Upload and inspect your own 3D `.glb` or `.gltf` files locally via drag-and-drop or file selection.
- **Build & Network Profiles**: Switch between "Offline Standalone Build" and "Online Cloud Streamed Build" modes to simulate different deployment constraints.

## Technology Stack

- **Framework**: [Next.js](https://nextjs.org/) (App Router)
- **Library**: React 19
- **3D Rendering**: `@google/model-viewer`
- **Styling**: Vanilla CSS Modules (`page.module.css`)
- **Language**: TypeScript

## Getting Started

First, install the dependencies if you haven't already:

```bash
npm install
```

Then, run the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Usage Guide

### 1. Connecting the Headset
In the sidebar, use the **Quest Connection** panel to choose between **Wired** and **Air Link (WiFi)** modes.
- **Wired**: Configure the USB cable standard (3.0 or 2.0) and cable length. Notice how USB 2.0 introduces latency and bandwidth bottlenecks.
- **Wireless**: Select the WiFi band (5GHz or 2.4GHz) and router signal strength. Congested 2.4GHz bands will dramatically increase jitter and packet loss.
- Click **Connect Quest Link** to establish a simulated session and watch the live HUD update its metrics.

### 2. Model Configuration
Under the **3D Model Configuration** section, switch the active model:
- Quest 3 VR Visor (Default)
- Astronaut Sample Model
- Or, upload a custom `.glb` / `.gltf` file directly into the viewer.

### 3. Model Viewing & Presets
Use your mouse to interact with the model viewer. You can tune the visual layout in the **Model Options** section:
- Toggle Auto Rotation.
- Adjust Shadow Softness.
- Snap to quick Camera Presets (Front, Top, Left, Right).

### 4. Diagnostic Terminal
Scroll down to the **Quest 3 diagnostic_terminal.exe**. Click inside the input area (`Quest3:\>`) and run commands:
- `link-test`: Initiates a diagnostic check assessing the quality of the current connection.
- `ping`: Tests controller latency.
- `status`: Outputs active build and connection variables.
- `reboot`: Simulates a shutdown and power-on sequence for the headset.

## Project Structure

- `src/app/page.tsx`: The main React application containing state management, simulation logic, the terminal, and the UI layout.
- `src/components/ModelViewer.tsx`: A wrapper component for the `@google/model-viewer` web component to render the 3D canvas safely in Next.js (SSR disabled).
- `src/app/page.module.css`: Vanilla CSS module handling all styling, responsive design, animations, and the HUD layout.

---
*Disclaimer: This project is an emulator/simulator dashboard and does not actually interface with physical Oculus or Meta hardware. It is designed for conceptual UI testing and 3D web-viewer experimentation.*
