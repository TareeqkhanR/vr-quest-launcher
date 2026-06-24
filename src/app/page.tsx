'use client';

import React, { useState, useEffect, useRef } from 'react';
import dynamic from 'next/dynamic';
import styles from './page.module.css';

// Dynamically import the ModelViewer component with SSR disabled
const ModelViewer = dynamic(() => import('../components/ModelViewer'), {
  ssr: false,
});

const DEFAULT_MODEL = '/model.glb';
const VR_HELMET_URL = 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Models/master/2.0/DamagedHelmet/glTF-Binary/DamagedHelmet.glb';
const SAMPLE_MODEL_URL = 'https://modelviewer.dev/shared-assets/models/Astronaut.glb';

export default function Home() {
  const [modelSrc, setModelSrc] = useState<string>(VR_HELMET_URL);
  const [modelName, setModelName] = useState<string>('Quest 3 VR Visor (Default)');
  const [isCustom, setIsCustom] = useState<boolean>(false);

  // Environment Configurations
  const [autoRotate, setAutoRotate] = useState<boolean>(true);
  const [cameraControls, setCameraControls] = useState<boolean>(true);
  const [arEnabled, setArEnabled] = useState<boolean>(true);
  const [shadowIntensity, setShadowIntensity] = useState<number>(1.2);
  const [shadowSoftness, setShadowSoftness] = useState<number>(0.4);
  const [exposure, setExposure] = useState<number>(1.2);
  const [cameraOrbit, setCameraOrbit] = useState<string>('0deg 75deg 105%');
  const [cameraTarget, setCameraTarget] = useState<string>('0m 0m 0m');
  const [activePreset, setActivePreset] = useState<string>('default');
  const [isVisorPov, setIsVisorPov] = useState<boolean>(false);
  const [isLaunchSimActive, setIsLaunchSimActive] = useState<boolean>(false);
  const [launcherMode, setLauncherMode] = useState<'local' | 'cloud'>('local');

  // ── Quest Direct Deploy States ──
  const [questWizardOpen, setQuestWizardOpen] = useState<boolean>(true);
  const [questConnected, setQuestConnected] = useState<boolean>(false);
  const [deployStatus, setDeployStatus] = useState<'idle' | 'deploying' | 'success' | 'failed'>('idle');
  const [apkFile, setApkFile] = useState<File | null>(null);
  const [deployProgress, setDeployProgress] = useState<string>('');
  const apkInputRef = useRef<HTMLInputElement>(null);

  // ── PC VR Air Link States ──
  const [airLinkStatus, setAirLinkStatus] = useState<{
    ovrRunning: boolean;
    gameRunning: boolean;
    questConnected: boolean;
    airLinkActive: boolean;
    status: 'offline' | 'ready' | 'streaming';
  }>({ ovrRunning: false, gameRunning: false, questConnected: false, airLinkActive: false, status: 'offline' });
  const [pcvrLaunchState, setPcvrLaunchState] = useState<'idle' | 'launching' | 'running' | 'failed'>('idle');
  const [pcvrLaunchMsg, setPcvrLaunchMsg] = useState<string>('');
  const [pcvrExePath, setPcvrExePath] = useState<string>('D:\\unitty\\plain\\My project (8)\\TestBuild\\My project (8).exe');

  // VR Connect Simulator States
  const [connectionType, setConnectionType] = useState<'wired' | 'wireless'>('wired');
  const [connectionStatus, setConnectionStatus] = useState<'disconnected' | 'connecting' | 'connected'>('disconnected');
  const [buildProfile, setBuildProfile] = useState<'offline_standalone' | 'online_cloud'>('offline_standalone');

  // Wired settings
  const [usbType, setUsbType] = useState<'3.0' | '2.0'>('3.0');
  const [cableLength, setCableLength] = useState<number>(3); // in meters

  // Wireless settings
  const [wifiBand, setWifiBand] = useState<'5G' | '2.4G'>('5G');
  const [wifiSsid, setWifiSsid] = useState<string>('MetaQuest_5GHz_EXT');
  const [wifiSignal, setWifiSignal] = useState<number>(4); // 1-4 bars

  // General Diagnostics
  const [headsetBattery, setHeadsetBattery] = useState<number>(88);
  const [isCharging, setIsCharging] = useState<boolean>(false);
  const [consoleInput, setConsoleInput] = useState<string>('');

  // Performance variables (live updates)
  const [liveFps, setLiveFps] = useState<number>(0);
  const [liveLatency, setLiveLatency] = useState<number>(0);
  const [liveBandwidth, setLiveBandwidth] = useState<number>(0);
  const [livePacketLoss, setLivePacketLoss] = useState<number>(0);
  const [liveJitter, setLiveJitter] = useState<number>(0);

  // Terminal & Testing states
  const [consoleLogs, setConsoleLogs] = useState<string[]>([
    '[SYSTEM] Quest Device Runtime initialized.',
    '[SYSTEM] Ready for Quest Link or Air Link connection.',
    '[SYSTEM] Type "help" or select settings to begin diagnosis.'
  ]);
  const [isTestingSpeed, setIsTestingSpeed] = useState<boolean>(false);

  const terminalEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Poll Air Link real status every 3 seconds
  useEffect(() => {
    const pollAirLink = async () => {
      try {
        const res = await fetch('/api/check-airlink');
        if (res.ok) {
          const data = await res.json();
          setAirLinkStatus(data);
          if (data.gameRunning && pcvrLaunchState === 'launching') {
            setPcvrLaunchState('running');
          }
        }
      } catch {
        // Server not responding — keep last state
      }
    };
    pollAirLink();
    const interval = setInterval(pollAirLink, 3000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pcvrLaunchState]);

  // Auto-scroll terminal to bottom
  useEffect(() => {
    terminalEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [consoleLogs]);

  // Simulate active variables ticking when connected
  useEffect(() => {
    let interval: NodeJS.Timeout;

    if (connectionStatus === 'connected') {
      interval = setInterval(() => {
        // Base variables according to connection qualities
        let baseFps = 90;
        let baseLatency = 5;
        let baseBandwidth = 2400; // Mbps
        let baseLoss = 0.0;
        let baseJitter = 0.2;

        if (connectionType === 'wired') {
          if (usbType === '3.0') {
            baseFps = 120;
            baseLatency = 4 + Math.random() * 2;
            baseBandwidth = 2700 + Math.random() * 100;
            baseLoss = 0.0;
            baseJitter = 0.1 + Math.random() * 0.2;
          } else {
            // USB 2.0 bottleneck
            baseFps = 72;
            baseLatency = 24 + Math.random() * 5;
            baseBandwidth = 320 + Math.random() * 15;
            baseLoss = 0.1 + Math.random() * 0.3;
            baseJitter = 2.4 + Math.random() * 1.5;
          }
        } else {
          // Wireless
          if (wifiBand === '5G') {
            baseFps = 90;
            baseLatency = 16 + Math.random() * 6;
            baseBandwidth = 1200 + Math.random() * 150;
            baseLoss = 0.02 + Math.random() * 0.08;
            baseJitter = 0.8 + Math.random() * 0.9;
          } else {
            // 2.4 GHz congested wireless
            baseFps = 60;
            baseLatency = 65 + Math.random() * 25;
            baseBandwidth = 75 + Math.random() * 25;
            baseLoss = 2.1 + Math.random() * 3.4;
            baseJitter = 6.2 + Math.random() * 8.5;
          }
        }

        setLiveFps(Math.round(baseFps + (Math.random() * 4 - 2)));
        setLiveLatency(parseFloat(baseLatency.toFixed(1)));
        setLiveBandwidth(Math.round(baseBandwidth));
        setLivePacketLoss(parseFloat(baseLoss.toFixed(2)));
        setLiveJitter(parseFloat(baseJitter.toFixed(1)));

        // Simulate battery charging/usage
        setHeadsetBattery((prev) => {
          if (connectionType === 'wired') {
            setIsCharging(true);
            return Math.min(100, parseFloat((prev + 0.1).toFixed(1)));
          } else {
            setIsCharging(false);
            return Math.max(1, parseFloat((prev - 0.05).toFixed(1)));
          }
        });
      }, 1500);
    } else {
      setLiveFps(0);
      setLiveLatency(0);
      setLiveBandwidth(0);
      setLivePacketLoss(0);
      setLiveJitter(0);
      setIsCharging(false);
    }

    return () => clearInterval(interval);
  }, [connectionStatus, connectionType, usbType, wifiBand]);

  // Clean up object URLs when source changes
  useEffect(() => {
    return () => {
      if (modelSrc && modelSrc.startsWith('blob:')) {
        URL.revokeObjectURL(modelSrc);
      }
    };
  }, [modelSrc]);

  // ── WebUSB Direct Connection (No Server Required) ──

  const adbInstanceRef = useRef<any>(null);

  const handleConnectWebUsb = async () => {
    try {
      setConsoleLogs(prev => [...prev, '[WEB-USB] Requesting USB device access from browser...']);

      // Dynamically import to avoid SSR issues with navigator.usb
      const { AdbDaemonWebUsbDeviceManager } = await import('@yume-chan/adb-daemon-webusb');
      const { Adb, AdbDaemonTransport } = await import('@yume-chan/adb');
      const AdbWebCredentialStore = (await import('@yume-chan/adb-credential-web')).default;

      const Manager = AdbDaemonWebUsbDeviceManager.BROWSER;
      if (!Manager) {
        throw new Error('WebUSB is not supported in this browser. Please use Google Chrome or Microsoft Edge.');
      }

      const device = await Manager.requestDevice();
      if (!device) {
        throw new Error('No device selected. You may have cancelled the dialog.');
      }
      setConsoleLogs(prev => [...prev, `[WEB-USB] Device selected: ${device.serial}. Opening USB connection...`]);

      const connection = await device.connect();

      setConsoleLogs(prev => [...prev, '[WEB-USB] USB link established. Authenticating ADB session...']);
      setConsoleLogs(prev => [...prev, '[WEB-USB] ⚠️ If this is the first time, accept the RSA debugging prompt inside the headset!']);

      const credentialStore = new AdbWebCredentialStore();

      const transport = await AdbDaemonTransport.authenticate({
        serial: device.serial,
        connection,
        credentialStore,
      });

      const adb = new Adb(transport);

      // Verify connection by reading the device model
      const model = await adb.getProp('ro.product.model');

      setConsoleLogs(prev => [...prev, `[WEB-USB] ✅ Connected and authorized! Device: ${model || device.serial}`]);
      adbInstanceRef.current = adb;
      setQuestConnected(true);
    } catch (err: any) {
      const msg = err?.message || String(err);
      if (msg.includes('No device selected') || msg.includes('cancelled')) {
        setConsoleLogs(prev => [...prev, '[WEB-USB] Connection cancelled by user.']);
      } else {
        setConsoleLogs(prev => [...prev, `[WEB-USB] ❌ Error: ${msg}`]);
      }
    }
  };

  const handleDeployWebUsb = async () => {
    if (!adbInstanceRef.current) {
      setConsoleLogs(prev => [...prev, '[WEB-USB] ❌ Not connected. Click "Connect via WebUSB" first.']);
      return;
    }
    if (!apkFile) {
      setConsoleLogs(prev => [...prev, '[WEB-USB] ❌ No APK file selected.']);
      return;
    }

    setDeployStatus('deploying');
    setDeployProgress('Preparing...');
    const fileSizeMB = (apkFile.size / 1024 / 1024).toFixed(1);
    setConsoleLogs(prev => [...prev, `[DEPLOY] 🚀 Starting: ${apkFile.name} (${fileSizeMB} MB)`]);

    try {
      const adb = adbInstanceRef.current;

      // Step 1: Verify device
      setDeployProgress('Checking device...');
      const model = await adb.getProp('ro.product.model');
      setConsoleLogs(prev => [...prev, `[DEPLOY] ✅ Device: ${model}`]);

      // Step 2: Snapshot packages BEFORE install
      const beforePkgs = await adb.createSocketAndWait('shell:pm list packages -3');
      const beforeSet = new Set(beforePkgs.split('\n').map((l: string) => l.trim()).filter(Boolean));
      setConsoleLogs(prev => [...prev, `[DEPLOY] ${beforeSet.size} apps currently installed.`]);

      // Step 3: Read APK file into memory
      setDeployProgress(`Streaming ${fileSizeMB} MB...`);
      setConsoleLogs(prev => [...prev, `[DEPLOY] ⏳ Reading APK file...`]);
      const fileBuffer = await apkFile.arrayBuffer();
      const fileBytes = new Uint8Array(fileBuffer);
      setConsoleLogs(prev => [...prev, `[DEPLOY] ✅ APK loaded: ${fileBytes.length} bytes`]);

      // Step 4: STREAMING INSTALL — this is exactly how "adb install" works internally
      // Instead of pushing file then installing, we pipe the APK data directly to the package manager
      setConsoleLogs(prev => [...prev, `[DEPLOY] ⏳ Streaming APK to device package manager...`]);
      setConsoleLogs(prev => [...prev, `[DEPLOY] Using: exec:cmd package install -S ${fileBytes.length}`]);

      const installSocket = await adb.createSocket(`exec:cmd package install -S ${fileBytes.length}`);

      // Write the APK data to the install socket in chunks
      const writer = installSocket.writable.getWriter();
      const CHUNK_SIZE = 256 * 1024; // 256KB chunks
      let sent = 0;

      while (sent < fileBytes.length) {
        const end = Math.min(sent + CHUNK_SIZE, fileBytes.length);
        const chunk = fileBytes.slice(sent, end);
        await writer.write(new Uint8Array(chunk));
        sent = end;
        const pct = Math.round((sent / fileBytes.length) * 100);
        setDeployProgress(`Streaming... ${pct}%`);
      }
      await writer.close();

      setConsoleLogs(prev => [...prev, `[DEPLOY] ✅ All ${fileBytes.length} bytes streamed to device.`]);
      setConsoleLogs(prev => [...prev, `[DEPLOY] ⏳ Waiting for install to complete...`]);

      // Read the install result from the socket
      const reader = installSocket.readable.getReader();
      let installOutput = '';
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          installOutput += new TextDecoder().decode(value);
        }
      } catch {
        // Stream may close normally
      }

      setConsoleLogs(prev => [...prev, `[DEPLOY] Install output: "${installOutput.trim()}"`]);

      if (!installOutput.includes('Success')) {
        throw new Error(`Install failed: ${installOutput.trim() || 'No output from package manager'}`);
      }
      setConsoleLogs(prev => [...prev, '[DEPLOY] ✅ APK installed successfully!']);

      // Step 5: Find the package name
      setDeployProgress('Finding app...');
      const afterPkgs = await adb.createSocketAndWait('shell:pm list packages -3');
      const afterList = afterPkgs.split('\n').map((l: string) => l.trim()).filter(Boolean);

      // Method A: before/after diff
      let targetPackage = '';
      for (const pkg of afterList) {
        if (!beforeSet.has(pkg)) {
          targetPackage = pkg.replace('package:', '').trim();
          setConsoleLogs(prev => [...prev, `[DEPLOY] ✨ New package: ${targetPackage}`]);
          break;
        }
      }

      // Method B: keyword matching from APK filename (with camelCase splitting)
      if (!targetPackage) {
        setConsoleLogs(prev => [...prev, '[DEPLOY] Was an update — searching by filename...']);

        // Split camelCase: "LatheFactory" -> "Lathe Factory" -> ["lathe", "factory"]  
        const rawName = apkFile.name.replace(/\.apk$/i, '');
        const withCamelSplit = rawName.replace(/([a-z])([A-Z])/g, '$1 $2');
        const keywords = withCamelSplit
          .split(/[\s_\-\.]+/)
          .map(w => w.toLowerCase())
          .filter(w => w.length > 2 && !/^\d+$/.test(w));

        setConsoleLogs(prev => [...prev, `[DEPLOY] Keywords: [${keywords.join(', ')}]`]);

        const pkgNames = afterList.map((l: string) => l.replace('package:', '').trim());
        const scored = pkgNames
          .map((pkg: string) => ({
            pkg,
            score: keywords.reduce((s, kw) => s + (pkg.toLowerCase().includes(kw) ? 1 : 0), 0)
          }))
          .filter((x: { pkg: string; score: number }) => x.score > 0)
          .sort((a: { pkg: string; score: number }, b: { pkg: string; score: number }) => b.score - a.score);

        if (scored.length > 0) {
          for (const s of scored.slice(0, 5)) {
            setConsoleLogs(prev => [...prev, `[DEPLOY]   ${s.pkg} (${s.score} matches)`]);
          }
          targetPackage = scored[0].pkg;
        }
      }

      // Step 6: Launch!
      setDeployProgress('Launching VR...');

      if (targetPackage) {
        setConsoleLogs(prev => [...prev, `[DEPLOY] 📦 Launching: ${targetPackage}`]);

        // Try Unity activity first
        const amCmd = `shell:am start -n ${targetPackage}/com.unity3d.player.UnityPlayerActivity`;
        setConsoleLogs(prev => [...prev, `[DEPLOY] > ${amCmd}`]);
        const amResult = await adb.createSocketAndWait(amCmd);
        setConsoleLogs(prev => [...prev, `[DEPLOY] ${amResult.trim()}`]);

        // Fallback to monkey if am start failed
        if (!amResult.includes('Starting')) {
          const monkeyCmd = `shell:monkey -p ${targetPackage} -c android.intent.category.LAUNCHER 1`;
          setConsoleLogs(prev => [...prev, `[DEPLOY] > ${monkeyCmd}`]);
          const monkeyResult = await adb.createSocketAndWait(monkeyCmd);
          setConsoleLogs(prev => [...prev, `[DEPLOY] ${monkeyResult.trim()}`]);
        }

        setConsoleLogs(prev => [...prev, '[DEPLOY] ✅ Launch commands sent!']);
      } else {
        setConsoleLogs(prev => [...prev, '[DEPLOY] ⚠️ Could not detect package name. Listing all:']);
        for (const p of afterList.slice(0, 10)) {
          setConsoleLogs(prev => [...prev, `[DEPLOY]   ${p}`]);
        }
        setConsoleLogs(prev => [...prev, '[DEPLOY] Go to Library → Unknown Sources in headset to launch.']);
      }

      setDeployProgress('');
      setConsoleLogs(prev => [...prev, '[DEPLOY] 🎉 Done! Check your Quest 3 headset!']);
      setDeployStatus('success');
    } catch (err: any) {
      setDeployProgress('');
      setConsoleLogs(prev => [...prev, `[DEPLOY] ❌ Error: ${err?.message || String(err)}`]);
      setDeployStatus('failed');
    }
  };

  // Command Line Handler
  const handleCommandSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!consoleInput.trim()) return;

    const cmd = consoleInput.trim().toLowerCase();
    const newLogs = [...consoleLogs, `> ${consoleInput}`];

    if (cmd === 'help') {
      newLogs.push(
        'Available commands:',
        '  help          - Show this guide',
        '  clear         - Clear terminal console',
        '  adb devices   - List connected android debug bridge devices',
        '  link-test     - Run simulated link speed diagnosis',
        '  ping          - Test link controller latency ping',
        '  status        - Show current connection modes and properties',
        '  reboot        - Simulate Quest headset reboot cycle'
      );
    } else if (cmd === 'clear') {
      setConsoleLogs([]);
      setConsoleInput('');
      return;
    } else if (cmd === 'adb devices') {
      newLogs.push(
        'List of devices attached',
        connectionStatus !== 'disconnected' && connectionType === 'wired'
          ? 'Q3-VR39A1838A279B\tdevice'
          : 'Q3-VR39A1838A279B\toffline (Waiting for link/USB authorizations)'
      );
    } else if (cmd === 'link-test') {
      triggerSpeedTest(newLogs);
    } else if (cmd === 'ping') {
      if (connectionStatus !== 'connected') {
        newLogs.push('[ERROR] Cannot ping: Headset is offline. Use Quest Link first.');
      } else {
        newLogs.push(
          `[PING] Pinging Quest 3 (${connectionType === 'wired' ? 'USB 3.0 controller' : '192.168.1.18'}):`,
          `  Reply 1: time=${(liveLatency || 12).toFixed(1)}ms bytes=32`,
          `  Reply 2: time=${((liveLatency ? liveLatency + 1 : 13)).toFixed(1)}ms bytes=32`,
          `  Reply 3: time=${((liveLatency ? liveLatency - 0.5 : 11.5)).toFixed(1)}ms bytes=32`,
          `  Ping statistics: 3 sent, 3 received, 0% loss.`
        );
      }
    } else if (cmd === 'status') {
      newLogs.push(
        `[STATUS] Connection Mode: ${connectionType.toUpperCase()}`,
        `[STATUS] Link Status: ${connectionStatus.toUpperCase()}`,
        `[STATUS] Active Build Profile: ${buildProfile === 'offline_standalone' ? 'Offline Standalone Build' : 'Online Cloud Streamed Build'}`,
        connectionType === 'wired'
          ? `[STATUS] Cable Config: USB ${usbType} (${cableLength}m)`
          : `[STATUS] WiFi Config: Band: ${wifiBand} | SSID: ${wifiSsid} | Signal: ${wifiSignal}/4 bars`
      );
    } else if (cmd === 'reboot') {
      newLogs.push(
        '[QUEST] Sending shutdown signal to device...',
        '[QUEST] Headset powered down.',
        '[SYSTEM] Connection lost.'
      );
      setConnectionStatus('disconnected');
      setTimeout(() => {
        setConsoleLogs((prev) => [
          ...prev,
          '[QUEST] Booting Android OS...',
          '[QUEST] Loading Meta Horizon OS core environment...',
          '[SYSTEM] Quest device discovered on network. Ready to sync.'
        ]);
        setHeadsetBattery(100);
      }, 3000);
    } else {
      newLogs.push(`[ERROR] Command "${consoleInput}" not recognized. Type "help" for a list.`);
    }

    setConsoleLogs(newLogs);
    setConsoleInput('');
  };

  // Simulated Connection triggers
  const triggerConnection = () => {
    if (connectionStatus === 'connected') {
      // Disconnect
      setConsoleLogs((prev) => [
        ...prev,
        `[LINK] Terminating ${connectionType === 'wired' ? 'Quest Link' : 'Air Link'} connection session...`,
        `[OVR] Streaming host server closed.`,
        `[SYSTEM] Connection Status: DISCONNECTED`
      ]);
      setConnectionStatus('disconnected');
      return;
    }

    // Connect
    setConnectionStatus('connecting');
    const initLogs = [
      ...consoleLogs,
      `[LINK] Launching ${connectionType === 'wired' ? 'Quest Link (Wired)' : 'Air Link (Wireless)'} handshake...`,
      `[LINK] Target: Meta Quest 3 VR Headset`,
      `[OVR] Initializing OVR runtime interface...`
    ];
    setConsoleLogs(initLogs);

    setTimeout(() => {
      if (connectionType === 'wired') {
        const wiredLogs = [
          ...initLogs,
          `[USB] Interface verified: HighSpeed USB Controller detected.`,
          `[USB] USB Speed configured: Mode USB ${usbType === '3.0' ? '3.0 SuperSpeed' : '2.0 HighSpeed'}`,
          usbType === '2.0'
            ? `[WARNING] USB 2.0 connection bandwidth is heavily restricted. Expect latency jumps.`
            : `[USB] Bandwidth limit set to Unlimited (200 Mbps encode bitrate).`,
          `[LINK] Synchronizing render buffers...`,
          `[LINK] Connected! Meta Quest 3 is active in Link Mode (Offline Build profile valid).`
        ];
        setConsoleLogs(wiredLogs);
        setConnectionStatus('connected');
      } else {
        // Wireless
        const wirelessLogs = [
          ...initLogs,
          `[WIFI] Resolving network connection parameters...`,
          `[WIFI] Connected to SSID: ${wifiSsid}`,
          `[WIFI] Band: ${wifiBand === '5G' ? '5.0 GHz (Clear channel, 80MHz channel width)' : '2.4 GHz (Congested channel, high interference)'}`,
          wifiBand === '2.4G'
            ? `[WARNING] 2.4 GHz WiFi band detected! Heavy jitter and frame drop likely. 5.0 GHz router recommended.`
            : `[WIFI] Signal strength: ${wifiSignal}/4 bars (RSSI: -52dBm)`,
          `[LINK] Handshake response from client: OK`,
          `[LINK] Connected! Meta Quest 3 is active in Air Link Mode.`
        ];
        setConsoleLogs(wirelessLogs);
        setConnectionStatus('connected');
      }
    }, 2000);
  };

  // Speed test simulation
  const triggerSpeedTest = (currentLogs = consoleLogs) => {
    setIsTestingSpeed(true);
    const updatedLogs = [
      ...currentLogs,
      `[TEST] Launching Connection Diagnostics for Meta Quest 3...`,
      `[TEST] Measuring physical connection latency...`
    ];
    setConsoleLogs(updatedLogs);

    setTimeout(() => {
      let speed = '2.8 Gbps';
      let latencyResult = '4.5ms';
      let lossResult = '0.00%';
      let verdict = 'Excellent (Passes Link standard)';

      if (connectionType === 'wired') {
        if (usbType === '3.0') {
          speed = '2.7 - 2.9 Gbps';
          latencyResult = '4.2ms';
          lossResult = '0.00%';
          verdict = 'Pass - Excellent SuperSpeed link';
        } else {
          speed = '310 - 340 Mbps';
          latencyResult = '26.8ms';
          lossResult = '0.24%';
          verdict = 'Warning - USB 2.0 Bottleneck detected. Consider USB 3.0 cable.';
        }
      } else {
        // Wireless
        if (wifiBand === '5G') {
          speed = '1.2 - 1.4 Gbps';
          latencyResult = '18.4ms';
          lossResult = '0.04%';
          verdict = 'Pass - Perfect wireless Air Link configuration';
        } else {
          speed = '55 - 80 Mbps';
          latencyResult = '82.1ms';
          lossResult = '3.82%';
          verdict = 'Fail - 2.4G WiFi congested. Extreme network stutter. Upgrade router to 5GHz or use Cable.';
        }
      }

      setConsoleLogs((prev) => [
        ...prev,
        `[TEST] Bandwidth speed: ${speed}`,
        `[TEST] Transport Latency: ${latencyResult}`,
        `[TEST] Average Packet Loss: ${lossResult}`,
        `[TEST] Verdict: ${verdict}`,
        `[TEST] Diagnostic completed successfully.`
      ]);
      setIsTestingSpeed(false);
    }, 2500);
  };

  // Launch PCVR Simulation
  const handleLaunchSimulation = async () => {
    if (isLaunchSimActive) {
      // Already running — just update state
      setIsLaunchSimActive(false);
      setPcvrLaunchState('idle');
      setPcvrLaunchMsg('');
      return;
    }
    // Delegate to the real launch handler
    setPcvrLaunchState('launching');
    setPcvrLaunchMsg('⏳ Launching...');
    try {
      const res = await fetch('/api/launch-vr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ exePath: pcvrExePath }),
      });
      const data = await res.json();
      if (data.success) {
        setIsLaunchSimActive(true);
        setPcvrLaunchState('running');
        setPcvrLaunchMsg(
          data.questNotified
            ? '✅ Launched! Quest notified via ADB. Check your headset!'
            : '✅ DeskRest launched! Put on Quest 3 — it should appear in Air Link.'
        );
      } else if (data.notFound) {
        setPcvrLaunchState('failed');
        setPcvrLaunchMsg(`❌ File not found. Check the path below is correct.`);
      } else {
        setPcvrLaunchState('failed');
        setPcvrLaunchMsg(`❌ Failed: ${data.error}`);
      }
    } catch (err: any) {
      setPcvrLaunchState('failed');
      setPcvrLaunchMsg(`❌ Error: ${err?.message || 'Could not reach server'}`);
    }
  };

  // Local GLB Upload
  const loadLocalFile = (file: File) => {
    if (file && (file.name.endsWith('.glb') || file.name.endsWith('.gltf'))) {
      if (modelSrc.startsWith('blob:')) {
        URL.revokeObjectURL(modelSrc);
      }
      const url = URL.createObjectURL(file);
      setModelSrc(url);
      setModelName(file.name);
      setIsCustom(true);
      setConsoleLogs((prev) => [
        ...prev,
        `[SYSTEM] Loaded custom model: ${file.name}`
      ]);
    } else {
      alert('Invalid file format. Please upload a .glb or .gltf file.');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) loadLocalFile(file);
  };

  const applyPreset = (preset: string) => {
    setActivePreset(preset);
    switch (preset) {
      case 'front':
        setCameraOrbit('0deg 75deg 90%');
        break;
      case 'top':
        setCameraOrbit('0deg 0deg 90%');
        break;
      case 'left':
        setCameraOrbit('-90deg 75deg 90%');
        break;
      case 'right':
        setCameraOrbit('90deg 75deg 90%');
        break;
      default:
        setCameraOrbit('0deg 75deg 105%');
        break;
    }
  };

  const handleReset = () => {
    setAutoRotate(true);
    setCameraControls(true);
    setShadowIntensity(1.2);
    setShadowSoftness(0.4);
    setExposure(1.2);
    setCameraOrbit('0deg 75deg 105%');
    setCameraTarget('0m 0m 0m');
    setActivePreset('default');
    setConsoleLogs((prev) => [
      ...prev,
      '[SYSTEM] Restored environmental configuration presets.'
    ]);
  };

  return (
    <div className={styles.container}>
      {/* Header Banner */}
      <header className={styles.header}>
        <div className={styles.logoSection}>
          <div className={styles.logoIcon}>VR</div>
          <h1 className={styles.title}>Aether Link</h1>
          <span className={styles.badge}>Quest 3 Hub</span>
        </div>
        <div className={styles.headerActions}>
          <div className={styles.modelStatus}>
            <span className={`${styles.statusIndicator} ${connectionStatus === 'connected' ? styles.statusActive :
              connectionStatus === 'connecting' ? styles.statusConnecting : ''
              }`} />
            <span>Link State: <strong>{connectionStatus.toUpperCase()}</strong></span>
          </div>
          <div className={styles.divider} />
          <div className={styles.batteryWidget}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="7" width="16" height="10" rx="2" ry="2" />
              <line x1="22" y1="11" x2="22" y2="13" />
            </svg>
            <span style={{ fontSize: '12px' }}>{headsetBattery}% {isCharging && '⚡'}</span>
          </div>
        </div>
      </header>

      {/* Control Panel (Sidebar) */}
      <aside className={styles.sidebar}>

        {/* Connection Mode Controls */}
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Quest Connection</h2>
          <div className={styles.controlCard}>

            {/* Toggle Wired vs Wireless */}
            <div className={styles.modeToggleGroup}>
              <button
                className={`${styles.modeTabBtn} ${connectionType === 'wired' ? styles.modeTabBtnActive : ''}`}
                onClick={() => {
                  setConnectionType('wired');
                  setConsoleLogs(prev => [...prev, '[SYSTEM] Switch interface option: USB Wired Link.']);
                }}
              >
                🔌 Wired
              </button>
              <button
                className={`${styles.modeTabBtn} ${connectionType === 'wireless' ? styles.modeTabBtnActive : ''}`}
                onClick={() => {
                  setConnectionType('wireless');
                  setConsoleLogs(prev => [...prev, '[SYSTEM] Switch interface option: Air Link WiFi.']);
                }}
              >
                📶 Air Link (WiFi)
              </button>
            </div>

            {/* Wired settings */}
            {connectionType === 'wired' && (
              <div className={styles.subSettingsArea}>
                <div className={styles.controlGroup}>
                  <label className={styles.controlLabel}>
                    <span>USB Speed Mode</span>
                    <span className={usbType === '3.0' ? styles.colorCyan : styles.colorAccent}>USB {usbType}</span>
                  </label>
                  <select
                    className={styles.selectInput}
                    value={usbType}
                    onChange={(e) => {
                      const val = e.target.value as '3.0' | '2.0';
                      setUsbType(val);
                      setConsoleLogs(prev => [...prev, `[USB] USB configuration altered to USB ${val}`]);
                    }}
                  >
                    <option value="3.0">USB 3.0 Type-C (2.8 Gbps Recommended)</option>
                    <option value="2.0">USB 2.0 Standard (330 Mbps Bottleneck)</option>
                  </select>
                </div>

                <div className={styles.controlGroup}>
                  <label className={styles.controlLabel}>
                    <span>Cable Length</span>
                    <span>{cableLength} Meters</span>
                  </label>
                  <input
                    type="range"
                    className={styles.sliderInput}
                    min="1"
                    max="5"
                    step="1"
                    value={cableLength}
                    onChange={(e) => setCableLength(parseInt(e.target.value))}
                  />
                  {cableLength > 3 && usbType === '3.0' && (
                    <span className={styles.alertText}>⚠️ Long passive cables might experience signal attenuation.</span>
                  )}
                </div>
              </div>
            )}

            {/* Wireless settings */}
            {connectionType === 'wireless' && (
              <div className={styles.subSettingsArea}>
                <div className={styles.controlGroup}>
                  <label className={styles.controlLabel}>
                    <span>WiFi Frequency</span>
                    <span className={wifiBand === '5G' ? styles.colorCyan : styles.colorAccent}>{wifiBand === '5G' ? '5.0 GHz' : '2.4 GHz'}</span>
                  </label>
                  <div className={styles.buttonRadioGroup}>
                    <button
                      className={`${styles.radioBtn} ${wifiBand === '5G' ? styles.radioBtnActive : ''}`}
                      onClick={() => {
                        setWifiBand('5G');
                        setWifiSsid('MetaQuest_5GHz_EXT');
                        setConsoleLogs(prev => [...prev, '[WIFI] Frequency set to 5.0 GHz (Ideal for VR Streaming)']);
                      }}
                    >
                      5.0 GHz
                    </button>
                    <button
                      className={`${styles.radioBtn} ${wifiBand === '2.4G' ? styles.radioBtnActive : ''}`}
                      onClick={() => {
                        setWifiBand('2.4G');
                        setWifiSsid('Home_WiFi_2.4G');
                        setConsoleLogs(prev => [...prev, '[WIFI] Frequency set to 2.4 GHz (Not recommended for Link)']);
                      }}
                    >
                      2.4 GHz
                    </button>
                  </div>
                </div>

                <div className={styles.controlGroup}>
                  <label className={styles.controlLabel}>SSID (Network Name)</label>
                  <input
                    type="text"
                    className={styles.textInput}
                    value={wifiSsid}
                    onChange={(e) => setWifiSsid(e.target.value)}
                  />
                </div>

                <div className={styles.controlGroup}>
                  <label className={styles.controlLabel}>
                    <span>Router Signal Strength</span>
                    <span>{wifiSignal}/4 Bars</span>
                  </label>
                  <input
                    type="range"
                    className={styles.sliderInput}
                    min="1"
                    max="4"
                    step="1"
                    value={wifiSignal}
                    onChange={(e) => setWifiSignal(parseInt(e.target.value))}
                  />
                </div>
              </div>
            )}

            {/* Master Connect Button */}
            <button
              className={`${styles.btnConnect} ${connectionStatus === 'connected' ? styles.btnConnectDisconnect :
                connectionStatus === 'connecting' ? styles.btnConnectConnecting : ''
                }`}
              onClick={triggerConnection}
            >
              {connectionStatus === 'disconnected' && `Connect ${connectionType === 'wired' ? 'Quest Link' : 'Air Link'}`}
              {connectionStatus === 'connecting' && 'Negotiating Link...'}
              {connectionStatus === 'connected' && 'Disconnect Link'}
            </button>
          </div>
        </section>

        {/* Build Type Configuration */}
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Build & Network Mode</h2>
          <div className={styles.controlCard}>
            <div className={styles.controlGroup}>
              <label className={styles.controlLabel}>Target Build Profile</label>
              <div className={styles.buttonRadioGroupVertical}>
                <button
                  className={`${styles.buildSelectBtn} ${buildProfile === 'offline_standalone' ? styles.buildSelectBtnActive : ''}`}
                  onClick={() => {
                    setBuildProfile('offline_standalone');
                    setConsoleLogs(prev => [
                      ...prev,
                      '[BUILD] Set mode: Standalone Offline Build (Asset storage running fully local on Android OS)'
                    ]);
                  }}
                >
                  <div className={styles.buildBtnTitle}>🔌 Offline Standalone Build</div>
                  <div className={styles.buildBtnDesc}>Runs directly on headset hardware. Works without network dependencies. Low power, stable latency.</div>
                </button>

                <button
                  className={`${styles.buildSelectBtn} ${buildProfile === 'online_cloud' ? styles.buildSelectBtnActive : ''}`}
                  onClick={() => {
                    setBuildProfile('online_cloud');
                    setConsoleLogs(prev => [
                      ...prev,
                      '[BUILD] Set mode: Cloud Streamed Build (Streamed layout requiring network validation)'
                    ]);
                  }}
                >
                  <div className={styles.buildBtnTitle}>🌐 Online Cloud Streamed Build</div>
                  <div className={styles.buildBtnDesc}>Requires active network. Dynamic textures streamed from developer servers. High CPU load, depends on WiFi width.</div>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* ═══ PC VR Air Link Launcher ═══ */}
        <section className={styles.section}>
          <h2
            className={styles.sectionTitle}
            style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
            onClick={() => setQuestWizardOpen(!questWizardOpen)}
          >
            🖥️ PC VR Air Link Launcher
            <span style={{ fontSize: '14px', transform: questWizardOpen ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s' }}>▼</span>
          </h2>

          {/* ─ Live Status Row ─ */}
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '12px' }}>
            <div style={{
              padding: '4px 12px', borderRadius: '20px', fontSize: '11px', fontWeight: 600,
              background: airLinkStatus.ovrRunning ? 'rgba(0,255,136,0.12)' : 'rgba(255,60,60,0.12)',
              border: `1px solid ${airLinkStatus.ovrRunning ? '#00ff88' : '#ff3c3c'}`,
              color: airLinkStatus.ovrRunning ? '#00ff88' : '#ff6b6b',
            }}>
              {airLinkStatus.ovrRunning ? '✅ Meta Quest Link' : '❌ Meta Quest Link'}
            </div>
            <div style={{
              padding: '4px 12px', borderRadius: '20px', fontSize: '11px', fontWeight: 600,
              background: airLinkStatus.airLinkActive ? 'rgba(0,200,255,0.12)' : 'rgba(100,100,100,0.12)',
              border: `1px solid ${airLinkStatus.airLinkActive ? '#00c8ff' : '#555'}`,
              color: airLinkStatus.airLinkActive ? '#00c8ff' : '#888',
            }}>
              {airLinkStatus.airLinkActive ? '📡 Air Link: Streaming' : '📡 Air Link: Idle'}
            </div>
            <div style={{
              padding: '4px 12px', borderRadius: '20px', fontSize: '11px', fontWeight: 600,
              background: airLinkStatus.gameRunning ? 'rgba(0,255,136,0.12)' : 'rgba(100,100,100,0.12)',
              border: `1px solid ${airLinkStatus.gameRunning ? '#00ff88' : '#555'}`,
              color: airLinkStatus.gameRunning ? '#00ff88' : '#888',
            }}>
              {airLinkStatus.gameRunning ? '🎮 DeskRest: Running' : '🎮 DeskRest: Not Running'}
            </div>
          </div>

          {questWizardOpen && (
            <div className={styles.controlCard}>

              {/* Step 1: Prerequisites */}
              <div className={styles.wizardStep}>
                <div className={styles.wizardStepHeader}>
                  <div className={`${styles.wizardStepNum} ${airLinkStatus.ovrRunning ? styles.wizardStepDone : ''}`}>
                    {airLinkStatus.ovrRunning ? '✓' : '1'}
                  </div>
                  <span className={styles.wizardStepTitle}>Prepare Air Link</span>
                </div>
                <div className={styles.wizardStepBody}>
                  <div className={styles.wizardInstructions}>
                    <div className={styles.wizardInstructionItem}>
                      {airLinkStatus.ovrRunning
                        ? <>✅ <strong>Meta Quest Link</strong> is running on this PC</>
                        : <>📲 Open <strong>Meta Quest Link</strong> app on this PC (check taskbar)</>}
                    </div>
                    <div className={styles.wizardInstructionItem}>🥽 Put on your <strong>Quest 3</strong> headset</div>
                    <div className={styles.wizardInstructionItem}>🔲 Press <strong>Meta button</strong> → Quick Controls → <strong>Quest Link</strong></div>
                    <div className={styles.wizardInstructionItem}>📡 Toggle <strong>Air Link ON</strong> → Select your PC → tap <strong>Launch</strong></div>
                    <div className={styles.wizardInstructionItem}>🎨 PC VR environment will load in the headset</div>
                  </div>
                </div>
              </div>

              {/* Step 2: Launch */}
              <div className={styles.wizardStep}>
                <div className={styles.wizardStepHeader}>
                  <div className={`${styles.wizardStepNum} ${airLinkStatus.gameRunning ? styles.wizardStepDone : ''}`}>
                    {airLinkStatus.gameRunning ? '✓' : '2'}
                  </div>
                  <span className={styles.wizardStepTitle}>Launch DeskRest VR</span>
                </div>
                <div className={styles.wizardStepBody}>
                  <div style={{ fontSize: '11px', color: '#aaa', marginBottom: '10px' }}>
                    Launches <code style={{ background: 'rgba(255,255,255,0.08)', padding: '2px 6px', borderRadius: '4px' }}>D:\go.exe</code> on this PC.
                    The game will automatically appear in your headset via Air Link.
                  </div>

                  {pcvrLaunchMsg && (
                    <div style={{
                      padding: '8px 12px', borderRadius: '6px', fontSize: '11px', marginBottom: '10px',
                      background: pcvrLaunchState === 'running' ? 'rgba(0,255,136,0.1)'
                        : pcvrLaunchState === 'failed' ? 'rgba(255,60,60,0.1)' : 'rgba(0,180,255,0.1)',
                      border: `1px solid ${pcvrLaunchState === 'running' ? '#00ff88' : pcvrLaunchState === 'failed' ? '#ff6b6b' : '#00b4ff'}`,
                      color: pcvrLaunchState === 'running' ? '#00ff88' : pcvrLaunchState === 'failed' ? '#ff6b6b' : '#00b4ff',
                    }}>
                      {pcvrLaunchMsg}
                    </div>
                  )}

                  <button
                    className={`${styles.wizardBtn} ${airLinkStatus.gameRunning ? styles.wizardBtnActive : ''}`}
                    disabled={pcvrLaunchState === 'launching'}
                    onClick={async () => {
                      setPcvrLaunchState('launching');
                      setPcvrLaunchMsg('⏳ Launching DeskRest_n.exe...');
                      try {
                        const res = await fetch('/api/launch-vr', { method: 'POST' });
                        const data = await res.json();
                        if (data.success) {
                          setPcvrLaunchMsg(
                            data.questNotified
                              ? '✅ Launched! Quest notified via ADB. Check your headset!'
                              : '✅ DeskRest launched! Put on Quest 3 — it should appear in Air Link.'
                          );
                          setPcvrLaunchState('running');
                        } else {
                          setPcvrLaunchMsg(`❌ Failed: ${data.error}`);
                          setPcvrLaunchState('failed');
                        }
                      } catch (err: any) {
                        setPcvrLaunchMsg(`❌ Error: ${err?.message || 'Could not reach server'}`);
                        setPcvrLaunchState('failed');
                      }
                    }}
                    style={{ fontSize: '13px', padding: '10px 20px' }}
                  >
                    {pcvrLaunchState === 'launching' && '⏳ Launching...'}
                    {pcvrLaunchState === 'running' && '🎮 DeskRest Running — Relaunch'}
                    {pcvrLaunchState === 'failed' && '🔄 Retry Launch'}
                    {pcvrLaunchState === 'idle' && '🚀 Launch DeskRest VR'}
                  </button>

                  {!airLinkStatus.ovrRunning && (
                    <div style={{ fontSize: '10px', color: '#ffd93d', marginTop: '8px' }}>
                      ⚠️ Meta Quest Link is not running. Open it first for Air Link to work.
                    </div>
                  )}
                </div>
              </div>

            </div>
          )}
        </section>

        {/* ═══ PC VR Air Link Launcher (real) ═══ */}
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>🖥️ PC VR Air Link Launcher</h2>

          {/* Live Status Badges — auto-polls every 3s, 100% real */}
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '14px' }}>
            <div style={{
              padding: '4px 14px', borderRadius: '20px', fontSize: '11px', fontWeight: 700,
              background: airLinkStatus.ovrRunning ? 'rgba(0,255,136,0.12)' : 'rgba(255,60,60,0.12)',
              border: `1px solid ${airLinkStatus.ovrRunning ? '#00ff88' : '#ff3c3c'}`,
              color: airLinkStatus.ovrRunning ? '#00ff88' : '#ff6b6b',
              transition: 'all 0.4s',
            }}>
              {airLinkStatus.ovrRunning ? '✅ Meta Quest Link: ON' : '❌ Meta Quest Link: OFF'}
            </div>
            <div style={{
              padding: '4px 14px', borderRadius: '20px', fontSize: '11px', fontWeight: 700,
              background: airLinkStatus.airLinkActive ? 'rgba(0,200,255,0.15)' : 'rgba(80,80,80,0.15)',
              border: `1px solid ${airLinkStatus.airLinkActive ? '#00c8ff' : '#555'}`,
              color: airLinkStatus.airLinkActive ? '#00c8ff' : '#888',
              transition: 'all 0.4s',
            }}>
              {airLinkStatus.airLinkActive ? '📡 Air Link: Streaming' : '📡 Air Link: Not Active'}
            </div>
            <div style={{
              padding: '4px 14px', borderRadius: '20px', fontSize: '11px', fontWeight: 700,
              background: airLinkStatus.gameRunning ? 'rgba(0,255,136,0.12)' : 'rgba(80,80,80,0.15)',
              border: `1px solid ${airLinkStatus.gameRunning ? '#00ff88' : '#555'}`,
              color: airLinkStatus.gameRunning ? '#00ff88' : '#888',
              transition: 'all 0.4s',
            }}>
              {airLinkStatus.gameRunning ? '🎮 DeskRest: Running' : '🎮 DeskRest: Not Running'}
            </div>
          </div>

          <div className={styles.controlCard}>

            {/* How Air Link works */}
            <div className={styles.controlGroup}>
              <label className={styles.controlLabel}>How to Connect PC VR via Air Link</label>
              <div className={styles.wizardInstructions}>
                <div className={styles.wizardInstructionItem}>
                  {airLinkStatus.ovrRunning
                    ? <><span style={{ color: '#00ff88' }}>✅</span> <strong>Meta Quest Link</strong> is running on this PC  <span style={{ color: '#00ff88', fontSize: '10px' }}>(detected)</span></>
                    : <><span style={{ color: '#ff6b6b' }}>❌</span> Open <strong>Meta Quest Link</strong> app — check your taskbar</>}
                </div>
                <div className={styles.wizardInstructionItem}>🥽 Put on your <strong>Quest 3</strong> headset</div>
                <div className={styles.wizardInstructionItem}>🔲 Press <strong>Meta button</strong> → Quick Controls → tap <strong>Quest Link</strong></div>
                <div className={styles.wizardInstructionItem}>📡 Select <strong>Air Link</strong> → choose your PC from the list → tap <strong>Launch</strong></div>
                <div className={styles.wizardInstructionItem} style={{ color: airLinkStatus.airLinkActive ? '#00c8ff' : '#888' }}>
                  {airLinkStatus.airLinkActive
                    ? <>🎉 <strong style={{ color: '#00c8ff' }}>Air Link is ACTIVE</strong> — PC VR environment is streaming to your headset!</>
                    : <>⏳ Waiting for you to enable Air Link on the headset…</>}
                </div>
              </div>
            </div>

            {/* Launch message */}
            {pcvrLaunchMsg && (
              <div style={{
                padding: '10px 14px', borderRadius: '8px', fontSize: '12px', margin: '0 0 12px',
                background: pcvrLaunchState === 'running' ? 'rgba(0,255,136,0.1)'
                  : pcvrLaunchState === 'failed' ? 'rgba(255,60,60,0.1)' : 'rgba(0,180,255,0.08)',
                border: `1px solid ${pcvrLaunchState === 'running' ? '#00ff88' : pcvrLaunchState === 'failed' ? '#ff6b6b' : '#00b4ff'}`,
                color: pcvrLaunchState === 'running' ? '#00ff88' : pcvrLaunchState === 'failed' ? '#ff6b6b' : '#00b4ff',
              }}>
                {pcvrLaunchMsg}
              </div>
            )}

            {/* Editable exe path */}
            <div style={{ marginBottom: '12px' }}>
              <label style={{ fontSize: '11px', color: '#888', display: 'block', marginBottom: '4px' }}>Exe Path:</label>
              <input
                type="text"
                value={pcvrExePath}
                onChange={(e) => { setPcvrExePath(e.target.value); setPcvrLaunchState('idle'); setPcvrLaunchMsg(''); }}
                style={{
                  width: '100%', boxSizing: 'border-box',
                  background: 'rgba(255,255,255,0.05)', border: '1px solid #444',
                  borderRadius: '6px', padding: '7px 10px', color: '#ccc',
                  fontSize: '11px', fontFamily: 'monospace',
                }}
                placeholder="C:\path\to\your\game.exe"
                spellCheck={false}
              />
              <div style={{ fontSize: '10px', color: '#555', marginTop: '3px' }}>
                Edit this if the file is in a different location
              </div>
            </div>

            {/* THE REAL LAUNCH BUTTON */}
            <button
              className={`${styles.btnConnect} ${isLaunchSimActive ? styles.btnConnectDisconnect : ''}`}
              disabled={pcvrLaunchState === 'launching'}
              onClick={handleLaunchSimulation}
            >
              {pcvrLaunchState === 'launching' && '⏳ Launching...'}
              {pcvrLaunchState === 'running' && '✅ DeskRest Running — Click to Reset'}
              {pcvrLaunchState === 'failed' && '🔄 Retry Launch'}
              {pcvrLaunchState === 'idle' && '🚀 Launch DeskRest VR via Air Link'}
            </button>

            {!airLinkStatus.ovrRunning && (
              <div style={{ fontSize: '11px', color: '#ffd93d', marginTop: '10px', textAlign: 'center' }}>
                ⚠️ Meta Quest Link must be open on this PC before Air Link will work
              </div>
            )}
          </div>
        </section>

        {/* 3D Model Source */}
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>3D Model Configuration</h2>
          <div className={styles.controlCard}>
            <div className={styles.controlGroup}>
              <label className={styles.controlLabel}>Select Device Model</label>
              <select
                className={styles.selectInput}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === 'helmet') {
                    setModelSrc(VR_HELMET_URL);
                    setModelName('Quest 3 VR Visor (Default)');
                    setIsCustom(false);
                  } else if (val === 'default') {
                    setModelSrc(DEFAULT_MODEL);
                    setModelName('model.glb (Local Default)');
                    setIsCustom(false);
                  } else if (val === 'sample') {
                    setModelSrc(SAMPLE_MODEL_URL);
                    setModelName('Astronaut.glb (Sample Client)');
                    setIsCustom(true);
                  }
                }}
                value={modelSrc === VR_HELMET_URL ? 'helmet' : modelSrc === DEFAULT_MODEL ? 'default' : modelSrc === SAMPLE_MODEL_URL ? 'sample' : 'custom'}
              >
                <option value="helmet">Quest 3 VR Visor (Cyber Goggles)</option>
                <option value="default">Local model.glb (Default)</option>
                <option value="sample">Astronaut.glb (Sample)</option>
                {isCustom && modelSrc !== SAMPLE_MODEL_URL && (
                  <option value="custom">Custom upload: {modelName.slice(0, 16)}...</option>
                )}
              </select>
            </div>

            {/* Custom file drop */}
            <div
              className={styles.dropZone}
              onClick={() => fileInputRef.current?.click()}
            >
              <svg className={styles.uploadIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="17 8 12 3 7 8" />
                <line x1="12" y1="3" x2="12" y2="15" />
              </svg>
              <span className={styles.uploadTitle}>Upload .glb VR Model</span>
              <span className={styles.uploadDesc}>or click to select</span>
              <input
                type="file"
                ref={fileInputRef}
                className={styles.fileInput}
                accept=".glb,.gltf"
                onChange={handleFileChange}
              />
            </div>
          </div>
        </section>

        {/* Visual Tuning & Camera Presets */}
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Model Options</h2>
          <div className={styles.controlCard}>

            <div className={styles.toggleRow}>
              <span className={styles.toggleLabel}>Auto Rotation</span>
              <label className={styles.switch}>
                <input
                  type="checkbox"
                  checked={autoRotate}
                  onChange={(e) => setAutoRotate(e.target.checked)}
                />
                <span className={styles.toggleSlider}></span>
              </label>
            </div>

            <div className={styles.presetGrid}>
              <button
                className={`${styles.presetBtn} ${activePreset === 'default' ? styles.presetBtnActive : ''}`}
                onClick={() => applyPreset('default')}
              >
                Preset Center
              </button>
              <button
                className={`${styles.presetBtn} ${activePreset === 'front' ? styles.presetBtnActive : ''}`}
                onClick={() => applyPreset('front')}
              >
                Front Goggles
              </button>
              <button
                className={`${styles.presetBtn} ${activePreset === 'top' ? styles.presetBtnActive : ''}`}
                onClick={() => applyPreset('top')}
              >
                Top Strap
              </button>
              <button
                className={`${styles.presetBtn} ${activePreset === 'left' ? styles.presetBtnActive : ''}`}
                onClick={() => applyPreset('left')}
              >
                Left Strap
              </button>
            </div>

            {/* Slider Configs */}
            <div className={styles.controlGroup}>
              <div className={styles.controlLabel}>
                <span>Shadow Softness</span>
                <span>{shadowSoftness}</span>
              </div>
              <input
                type="range"
                className={styles.sliderInput}
                min="0"
                max="1"
                step="0.1"
                value={shadowSoftness}
                onChange={(e) => setShadowSoftness(parseFloat(e.target.value))}
              />
            </div>

            <button className={styles.btnReset} onClick={handleReset}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67" />
              </svg>
              Reset View Options
            </button>
          </div>
        </section>

      </aside>

      {/* Main Content Area */}
      <main className={styles.viewerContainer}>

        {/* HUD Diagnostics Widget */}
        <div className={styles.hudOverlay}>
          <div className={styles.hudGrid}>
            <div className={styles.hudCard}>
              <div className={styles.hudLabel}>Active Link Mode</div>
              <div className={`${styles.hudValue} ${connectionStatus === 'connected' ? styles.colorCyan : ''}`}>
                {isLaunchSimActive
                  ? (launcherMode === 'local' ? '🎮 Unity Link PCVR' : '☁️ Unity CloudXR')
                  : connectionStatus === 'connected'
                    ? `${connectionType === 'wired' ? '🔌 Wired (Oculus Link)' : '📶 Air Link'}`
                    : '❌ Offline'}
              </div>
            </div>
            <div className={styles.hudCard}>
              <div className={styles.hudLabel}>Frame Rate</div>
              <div className={styles.hudValue}>
                {isLaunchSimActive
                  ? '90 FPS'
                  : connectionStatus === 'connected' ? `${liveFps} FPS` : '0 Hz'}
              </div>
            </div>
            <div className={styles.hudCard}>
              <div className={styles.hudLabel}>Total Latency</div>
              <div className={`${styles.hudValue} ${connectionStatus !== 'connected' ? '' :
                liveLatency > 50 ? styles.colorAccent :
                  liveLatency > 15 ? styles.colorYellow : styles.colorCyan
                }`}>
                {isLaunchSimActive
                  ? (launcherMode === 'local' ? '5.1 ms' : '24.2 ms')
                  : connectionStatus === 'connected' ? `${liveLatency} ms` : '0.0 ms'}
              </div>
            </div>
            <div className={styles.hudCard}>
              <div className={styles.hudLabel}>Bandwidth Capacity</div>
              <div className={styles.hudValue}>
                {isLaunchSimActive
                  ? (launcherMode === 'local' ? '200 Mbps (Encode)' : '120 Mbps (WebRTC)')
                  : connectionStatus === 'connected'
                    ? `${liveBandwidth >= 1000 ? (liveBandwidth / 1000).toFixed(2) + ' Gbps' : liveBandwidth + ' Mbps'}`
                    : '0 Mbps'}
              </div>
            </div>
            <div className={styles.hudCard}>
              <div className={styles.hudLabel}>Jitter / Loss</div>
              <div className={`${styles.hudValue} ${livePacketLoss > 1 ? styles.colorAccent : ''}`}>
                {isLaunchSimActive
                  ? '0.1ms / 0%'
                  : connectionStatus === 'connected' ? `${liveJitter}ms / ${livePacketLoss}%` : '0ms / 0%'}
              </div>
            </div>
          </div>
        </div>

        {/* 3D Visualizer Canvas */}
        <div className={styles.glassCard}>
          <div className={styles.viewerWrapper}>
            <ModelViewer
              src={modelSrc}
              alt="Quest 3 Interactive 3D Model"
              autoRotate={isVisorPov ? false : autoRotate}
              cameraControls={isVisorPov ? false : cameraControls}
              ar={arEnabled}
              shadowIntensity={shadowIntensity}
              shadowSoftness={shadowSoftness}
              exposure={exposure}
              cameraOrbit={isVisorPov ? '0deg 90deg 0.04m' : cameraOrbit}
              cameraTarget={isVisorPov ? '0m 0.08m 0.04m' : cameraTarget}
              onClick={() => {
                setIsVisorPov(!isVisorPov);
                setConsoleLogs(prev => [
                  ...prev,
                  !isVisorPov
                    ? '[SYSTEM] Entering Visor POV mode. Camera mounted inside display housing.'
                    : '[SYSTEM] Exiting Visor POV mode.'
                ]);
              }}
            />

            {/* Dynamic visual lines overlay to represent signal streaming or cable link */}
            {connectionStatus === 'connected' && !isVisorPov && (
              <div className={`${styles.connectionWaveOverlay} ${connectionType === 'wired' ? styles.wiredLine : styles.wirelessWave
                }`}>
                <div className={styles.waveNode} />
                <div className={styles.waveNode} />
                <div className={styles.waveNode} />
              </div>
            )}

            {/* Futuristic Headset HUD Overlay */}
            {isVisorPov && (
              <div className={styles.visorHudContainer}>
                <div className={styles.visorScanlines} />
                <div className={styles.visorGrid} />
                <div className={styles.visorOverlayText}>
                  <div className={styles.visorHeader}>
                    <span className={styles.visorPulsingRed}>● LIVE OVR STREAM</span>
                    <span>LINK PROTOCOL: {connectionType.toUpperCase()}</span>
                  </div>
                  <div className={styles.visorMiddle}>
                    <div className={styles.visorCrosshair}>+</div>
                    <div className={styles.visorWarningText}>IMMERSIVE VR LENS VIEW ACTIVE</div>
                  </div>
                  <div className={styles.visorFooter}>
                    <span>SYS LATENCY: {connectionStatus === 'connected' ? `${liveLatency}ms` : '0.0ms'}</span>
                    <span>FPS: {connectionStatus === 'connected' ? `${liveFps}Hz` : '0Hz'}</span>
                    <span>BATT: {headsetBattery}% {isCharging && '⚡'}</span>
                  </div>
                  <div className={styles.visorExitHint}>Click on the visor screen to exit first-person mode</div>
                </div>
              </div>
            )}
          </div>

          {/* Target Network Requirement Indicator */}
          <div className={styles.networkRequirementBadge}>
            <span className={styles.reqTitle}>Network State</span>
            <span className={`${styles.reqValue} ${buildProfile === 'online_cloud' ? styles.reqActive : ''}`}>
              {buildProfile === 'online_cloud' ? 'Required (Online Stream)' : 'Not Required (Offline Standalone)'}
            </span>
          </div>

          {/* Navigation Guide overlay */}
          <div className={styles.instructionOverlay}>
            <div className={styles.instructionTitle}>Active Model: {modelName.slice(0, 26)}</div>
            <ul className={styles.instructionList}>
              <li>🖱️ Left Click + Drag to Rotate VR device</li>
              <li>🖱️ Right Click + Drag to Pan</li>
              <li>🌀 Scroll to Zoom in/out</li>
            </ul>
          </div>
        </div>

        {/* Live Diagnostics Terminal Logs */}
        <div className={styles.terminalPanel}>
          <div className={styles.terminalHeader}>
            <div className={styles.terminalTitle}>Quest 3 diagnostic_terminal.exe</div>
            <button
              className={styles.terminalActionBtn}
              onClick={() => triggerSpeedTest()}
              disabled={isTestingSpeed}
            >
              {isTestingSpeed ? 'Analyzing Link...' : '⚡ Diagnostics Link Check'}
            </button>
          </div>

          {/* Logs Output */}
          <div className={styles.terminalBody}>
            {consoleLogs.map((log, idx) => {
              let styleClass = styles.logRow;
              if (log.startsWith('>')) styleClass = styles.logInput;
              else if (log.startsWith('[ERROR]')) styleClass = styles.logError;
              else if (log.startsWith('[WARNING]')) styleClass = styles.logWarning;
              else if (log.startsWith('[TEST]') || log.startsWith('[STATUS]')) styleClass = styles.logInfo;

              return (
                <div key={idx} className={styleClass}>
                  {log}
                </div>
              );
            })}
            {isTestingSpeed && (
              <div className={styles.logLoading}>
                <span className={styles.spinnerTiny} /> Running transport layer diagnostic sweep...
              </div>
            )}
            <div ref={terminalEndRef} />
          </div>

          {/* Terminal Input Form */}
          <form className={styles.terminalInputArea} onSubmit={handleCommandSubmit}>
            <span className={styles.promptSymbol}>Quest3:\&gt;</span>
            <input
              type="text"
              className={styles.terminalInput}
              value={consoleInput}
              onChange={(e) => setConsoleInput(e.target.value)}
              placeholder='Type "help" for a list of emulator commands, or "reboot" to reboot the headset.'
            />
          </form>
        </div>

      </main>
    </div>
  );
}

