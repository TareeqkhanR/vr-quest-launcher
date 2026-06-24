import { exec, spawn } from 'child_process';
import { existsSync } from 'fs';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  let exePath = 'D:\\unitty\\plain\\My project (8)\\TestBuild\\My project (8).exe'; // default

  try {
    const body = await request.json();
    if (body?.exePath) exePath = body.exePath;
  } catch {
    // no body — use default
  }

  // Check file exists before trying to spawn
  if (!existsSync(exePath)) {
    return NextResponse.json(
      {
        success: false,
        error: `File not found: "${exePath}". Please check the path is correct.`,
        notFound: true,
      },
      { status: 404 }
    );
  }

  return new Promise<NextResponse>((resolve) => {
    let resolved = false;
    const done = (response: NextResponse) => {
      if (!resolved) {
        resolved = true;
        resolve(response);
      }
    };

    // Spawn the VR exe — detached so it lives independently of the server
    const child = spawn(exePath, [], {
      detached: true,
      stdio: 'ignore',
      windowsHide: false,
      shell: false,
    });

    child.unref();

    child.on('error', (err: Error) => {
      done(
        NextResponse.json(
          { success: false, error: err.message },
          { status: 500 }
        )
      );
    });

    // Give the process 500ms to fail (e.g. access denied), then assume success
    setTimeout(() => {
      // Also try to send an ADB notification to the Quest if connected
      exec('adb devices', (_err: Error | null, stdout: string) => {
        const lines = (stdout || '').split('\n').filter(l => l.trim() && !l.startsWith('List'));
        const questConnected = lines.some(l => l.includes('\tdevice'));

        if (questConnected) {
          exec(
            'adb shell cmd notification post -S bigtext -t "AetherLink" "PC VR" "DeskRest is launching via Air Link!"',
            () => {}
          );
        }

        done(
          NextResponse.json({
            success: true,
            questNotified: questConnected,
            exePath,
          })
        );
      });
    }, 500);
  });
}
