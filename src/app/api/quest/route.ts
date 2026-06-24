import { NextRequest, NextResponse } from 'next/server';
import { exec } from 'child_process';
import { promisify } from 'util';
import path from 'path';
import fs from 'fs';

const execAsync = promisify(exec);

// Path to the APK file
const APK_PATH = 'D:\\LatheFactory trail 1.apk';

// Helper: try to find ADB in common locations
function getAdbPath(): string {
  const possiblePaths = [
    'adb', // in PATH
    path.join(process.env.LOCALAPPDATA || '', 'Android', 'Sdk', 'platform-tools', 'adb.exe'),
    'C:\\platform-tools\\adb.exe',
    'C:\\Android\\platform-tools\\adb.exe',
    'C:\\Program Files (x86)\\Android\\android-sdk\\platform-tools\\adb.exe',
    path.join(process.env.USERPROFILE || '', 'platform-tools', 'adb.exe'),
    path.join(process.env.USERPROFILE || '', 'Downloads', 'platform-tools', 'adb.exe'),
    path.join(process.env.USERPROFILE || '', 'Desktop', 'platform-tools', 'adb.exe'),
  ];

  for (const p of possiblePaths) {
    if (p === 'adb') continue; // check this last via exec
    try {
      if (fs.existsSync(p)) return `"${p}"`;
    } catch {
      // ignore
    }
  }
  return 'adb'; // fallback to PATH
}

// Helper: execute ADB command with timeout
async function runAdb(args: string, timeoutMs = 30000): Promise<{ stdout: string; stderr: string }> {
  const adb = getAdbPath();
  const cmd = `${adb} ${args}`;
  
  try {
    const result = await execAsync(cmd, { 
      timeout: timeoutMs,
      windowsHide: true,
    });
    return { stdout: result.stdout?.trim() || '', stderr: result.stderr?.trim() || '' };
  } catch (error: unknown) {
    const err = error as { stdout?: string; stderr?: string; message?: string };
    return { 
      stdout: err.stdout?.trim() || '', 
      stderr: err.stderr?.trim() || err.message || 'Command failed' 
    };
  }
}

// Helper: get package name from APK using aapt (bundled with ADB)
async function getPackageInfo(): Promise<{ packageName: string; mainActivity: string } | null> {
  const adb = getAdbPath();
  const adbDir = path.dirname(adb.replace(/"/g, ''));
  
  // Try aapt2 first, then aapt
  const aaptPaths = [
    path.join(adbDir, 'aapt2.exe'),
    path.join(adbDir, 'aapt.exe'),
    'aapt2',
    'aapt',
  ];
  
  for (const aapt of aaptPaths) {
    try {
      const cmd = `"${aapt}" dump badging "${APK_PATH}"`;
      const result = await execAsync(cmd, { timeout: 15000, windowsHide: true });
      const output = result.stdout || '';
      
      const pkgMatch = output.match(/package:\s*name='([^']+)'/);
      const actMatch = output.match(/launchable-activity:\s*name='([^']+)'/);
      
      if (pkgMatch) {
        return {
          packageName: pkgMatch[1],
          mainActivity: actMatch ? actMatch[1] : `${pkgMatch[1]}.MainActivity`,
        };
      }
    } catch {
      // try next aapt path
    }
  }
  
  // Fallback: try to extract from installed package list on device
  try {
    const result = await runAdb('shell pm list packages -f', 10000);
    const lines = result.stdout.split('\n');
    for (const line of lines) {
      if (line.toLowerCase().includes('lathe') || line.toLowerCase().includes('factory')) {
        const match = line.match(/package:(.+)=(.+)/);
        if (match) return { packageName: match[2], mainActivity: `${match[2]}.MainActivity` };
      }
    }
  } catch {
    // ignore
  }
  
  return null;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action } = body;

    switch (action) {
      // ─── Check if ADB is installed ───
      case 'check-adb': {
        try {
          const result = await runAdb('version', 5000);
          const fullOutput = (result.stdout + ' ' + result.stderr).toLowerCase();
          if (result.stdout.includes('Android Debug Bridge')) {
            return NextResponse.json({ 
              success: true, 
              message: 'ADB is installed and accessible.',
              output: result.stdout,
            });
          } else if (fullOutput.includes('not recognized') || fullOutput.includes('not found') || fullOutput.includes('no such file')) {
            return NextResponse.json({ 
              success: false, 
              message: 'ADB is not installed or not in PATH. Please download Android Platform Tools.',
              downloadUrl: 'https://developer.android.com/tools/releases/platform-tools',
            });
          } else {
            return NextResponse.json({ 
              success: false, 
              message: 'ADB found but returned unexpected output.',
              output: result.stdout + '\n' + result.stderr,
            });
          }
        } catch {
          return NextResponse.json({ 
            success: false, 
            message: 'ADB is not installed or not in PATH. Please download Android Platform Tools.',
            downloadUrl: 'https://developer.android.com/tools/releases/platform-tools',
          });
        }
      }

      // ─── Check if APK file exists ───
      case 'check-apk': {
        const exists = fs.existsSync(APK_PATH);
        return NextResponse.json({
          success: exists,
          message: exists ? `APK found: ${APK_PATH}` : `APK not found at: ${APK_PATH}`,
          apkPath: APK_PATH,
        });
      }

      // ─── Pair Quest 3 via WiFi ───
      case 'pair': {
        const { ip, port, code } = body;
        if (!ip || !port || !code) {
          return NextResponse.json({ 
            success: false, 
            message: 'Missing ip, port, or pairing code.' 
          });
        }

        // Start ADB server first
        await runAdb('start-server', 5000);
        
        // The pair command needs input for the code
        const adb = getAdbPath();
        const pairCmd = `echo ${code} | ${adb} pair ${ip}:${port}`;
        
        try {
          const result = await execAsync(pairCmd, { 
            timeout: 15000, 
            windowsHide: true,
            shell: 'cmd.exe',
          });
          const output = (result.stdout || '') + (result.stderr || '');
          const paired = output.toLowerCase().includes('successfully paired') || 
                         output.toLowerCase().includes('paired with');
          
          return NextResponse.json({
            success: paired,
            message: paired 
              ? `Successfully paired with Quest 3 at ${ip}:${port}!` 
              : `Pairing attempt completed. Response: ${output}`,
            output,
          });
        } catch (error: unknown) {
          const err = error as { stdout?: string; stderr?: string; message?: string };
          return NextResponse.json({
            success: false,
            message: `Pairing failed: ${err.stderr || err.message}`,
            output: (err.stdout || '') + '\n' + (err.stderr || ''),
          });
        }
      }

      // ─── Connect to Quest 3 ───
      case 'connect': {
        const { ip, port = 5555 } = body;
        if (!ip) {
          return NextResponse.json({ 
            success: false, 
            message: 'Missing Quest 3 IP address.' 
          });
        }

        // Start ADB server
        await runAdb('start-server', 5000);
        
        const result = await runAdb(`connect ${ip}:${port}`, 10000);
        const output = result.stdout + '\n' + result.stderr;
        const connected = output.toLowerCase().includes('connected to') || 
                          output.toLowerCase().includes('already connected');
        
        return NextResponse.json({
          success: connected,
          message: connected 
            ? `Connected to Quest 3 at ${ip}:${port}!` 
            : `Connection failed: ${output}`,
          output,
        });
      }

      // ─── List connected devices ───
      case 'devices': {
        await runAdb('start-server', 5000);
        const result = await runAdb('devices -l', 8000);
        
        // Parse devices
        const lines = result.stdout.split('\n').filter(l => l.trim() && !l.startsWith('List'));
        const devices = lines.map(line => {
          const parts = line.split(/\s+/);
          const id = parts[0];
          const status = parts[1] || 'unknown';
          const details = parts.slice(2).join(' ');
          const isQuest = line.toLowerCase().includes('quest') || 
                         line.toLowerCase().includes('oculus') ||
                         line.toLowerCase().includes('meta');
          return { id, status, details, isQuest };
        }).filter(d => d.id && d.id !== 'of');

        return NextResponse.json({
          success: true,
          devices,
          count: devices.length,
          output: result.stdout,
        });
      }

      // ─── Install APK ───
      case 'install': {
        if (!fs.existsSync(APK_PATH)) {
          return NextResponse.json({ 
            success: false, 
            message: `APK file not found at: ${APK_PATH}` 
          });
        }

        // Check if device is connected
        const devResult = await runAdb('devices', 5000);
        if (!devResult.stdout.includes('device')) {
          return NextResponse.json({ 
            success: false, 
            message: 'No device connected. Please connect Quest 3 first.' 
          });
        }

        // Install APK with replace flag (-r) and allow downgrade (-d)
        const result = await runAdb(`install -r -d "${APK_PATH}"`, 120000); // 2 min timeout for large APKs
        const output = result.stdout + '\n' + result.stderr;
        const installed = output.toLowerCase().includes('success');
        
        return NextResponse.json({
          success: installed,
          message: installed 
            ? 'APK installed successfully on Quest 3!' 
            : `Install failed: ${output}`,
          output,
        });
      }

      // ─── Launch the VR app ───
      case 'launch': {
        // Try to detect the package name
        const pkgInfo = await getPackageInfo();
        
        let launchCmd: string;
        if (pkgInfo) {
          launchCmd = `shell am start -n ${pkgInfo.packageName}/${pkgInfo.mainActivity}`;
        } else {
          // Fallback: try monkey command to launch the app
          // First try to find the package from installed list
          const listResult = await runAdb('shell pm list packages', 8000);
          const packages = listResult.stdout.split('\n')
            .map(l => l.replace('package:', '').trim())
            .filter(p => p.toLowerCase().includes('lathe') || p.toLowerCase().includes('factory'));
          
          if (packages.length > 0) {
            launchCmd = `shell monkey -p ${packages[0]} -c android.intent.category.LAUNCHER 1`;
          } else {
            return NextResponse.json({
              success: false,
              message: 'Could not detect app package name. Please provide it manually.',
              hint: 'Run: adb shell pm list packages | findstr /i "lathe"',
            });
          }
        }

        const result = await runAdb(launchCmd, 10000);
        const output = result.stdout + '\n' + result.stderr;
        const launched = !output.toLowerCase().includes('error') && 
                         !output.toLowerCase().includes('does not exist');
        
        return NextResponse.json({
          success: launched,
          message: launched 
            ? 'VR app launched on Quest 3! Put on your headset.' 
            : `Launch failed: ${output}`,
          output,
          packageInfo: pkgInfo,
        });
      }

      // ─── Full Deploy: connect + install + launch ───
      case 'deploy': {
        const { ip, port = 5555 } = body;
        const steps: Array<{ step: string; success: boolean; message: string }> = [];

        // Step 1: Verify ADB
        const adbCheck = await runAdb('version', 5000);
        if (!adbCheck.stdout.includes('Android Debug Bridge')) {
          return NextResponse.json({
            success: false,
            message: 'ADB is not available.',
            steps: [{ step: 'Check ADB', success: false, message: 'ADB not found' }],
          });
        }
        steps.push({ step: 'Check ADB', success: true, message: 'ADB is available' });

        // Step 2: Verify APK
        if (!fs.existsSync(APK_PATH)) {
          steps.push({ step: 'Check APK', success: false, message: `APK not found at ${APK_PATH}` });
          return NextResponse.json({ success: false, steps, message: 'APK file missing' });
        }
        steps.push({ step: 'Check APK', success: true, message: 'APK file found' });

        // Step 3: Connect (if IP provided)
        if (ip) {
          await runAdb('start-server', 5000);
          const connectResult = await runAdb(`connect ${ip}:${port}`, 10000);
          const connectOutput = connectResult.stdout + connectResult.stderr;
          const isConnected = connectOutput.toLowerCase().includes('connected') || 
                              connectOutput.toLowerCase().includes('already connected');
          steps.push({ 
            step: 'Connect to Quest 3', 
            success: isConnected, 
            message: isConnected ? `Connected to ${ip}:${port}` : `Connection failed: ${connectOutput}` 
          });
          if (!isConnected) {
            return NextResponse.json({ success: false, steps, message: 'Failed to connect' });
          }
        }

        // Step 4: Verify device is present
        const devicesResult = await runAdb('devices', 5000);
        const hasDevice = devicesResult.stdout.split('\n')
          .some(l => l.includes('device') && !l.startsWith('List'));
        if (!hasDevice) {
          steps.push({ step: 'Verify Device', success: false, message: 'No device detected' });
          return NextResponse.json({ success: false, steps, message: 'No Quest 3 detected' });
        }
        steps.push({ step: 'Verify Device', success: true, message: 'Quest 3 detected' });

        // Step 5: Install APK
        const installResult = await runAdb(`install -r -d "${APK_PATH}"`, 120000);
        const installOutput = installResult.stdout + installResult.stderr;
        const isInstalled = installOutput.toLowerCase().includes('success');
        steps.push({ 
          step: 'Install APK', 
          success: isInstalled, 
          message: isInstalled ? 'APK installed successfully' : `Install failed: ${installOutput}` 
        });
        if (!isInstalled) {
          return NextResponse.json({ success: false, steps, message: 'APK install failed' });
        }

        // Step 6: Launch app
        const pkgInfo = await getPackageInfo();
        let launchSuccess = false;
        let launchMsg = '';
        
        if (pkgInfo) {
          const launchResult = await runAdb(
            `shell am start -n ${pkgInfo.packageName}/${pkgInfo.mainActivity}`, 10000
          );
          launchSuccess = !launchResult.stderr.toLowerCase().includes('error');
          launchMsg = launchSuccess ? 'App launched!' : launchResult.stderr;
        } else {
          // Try monkey launch
          const listResult = await runAdb('shell pm list packages', 8000);
          const pkgs = listResult.stdout.split('\n')
            .map(l => l.replace('package:', '').trim())
            .filter(p => p.toLowerCase().includes('lathe') || p.toLowerCase().includes('factory'));
          
          if (pkgs.length > 0) {
            const monkeyResult = await runAdb(
              `shell monkey -p ${pkgs[0]} -c android.intent.category.LAUNCHER 1`, 10000
            );
            launchSuccess = monkeyResult.stdout.includes('Events injected');
            launchMsg = launchSuccess ? 'App launched via monkey!' : monkeyResult.stderr;
          } else {
            launchMsg = 'Could not find package. APK installed but needs manual launch.';
            launchSuccess = false;
          }
        }
        
        steps.push({ 
          step: 'Launch VR App', 
          success: launchSuccess, 
          message: launchMsg 
        });

        return NextResponse.json({
          success: isInstalled, // install success is the critical part
          steps,
          message: launchSuccess 
            ? '🎉 VR app deployed and launched! Put on your Quest 3 headset.'
            : 'APK installed but app launch needs manual start on headset.',
          packageInfo: pkgInfo,
        });
      }

      // ─── Disconnect ───
      case 'disconnect': {
        const result = await runAdb('disconnect', 5000);
        return NextResponse.json({
          success: true,
          message: 'Disconnected from all devices.',
          output: result.stdout,
        });
      }

      default:
        return NextResponse.json({ 
          success: false, 
          message: `Unknown action: ${action}` 
        }, { status: 400 });
    }
  } catch (error: unknown) {
    const err = error as { message?: string };
    return NextResponse.json({ 
      success: false, 
      message: `Server error: ${err.message || 'Unknown error'}` 
    }, { status: 500 });
  }
}
