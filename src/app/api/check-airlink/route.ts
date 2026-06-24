import { exec } from 'child_process';
import { NextResponse } from 'next/server';

export async function GET() {
  return new Promise<NextResponse>((resolve) => {
    // Check 1: Is OVRServer_x64.exe running? (required for Air Link)
    exec(
      'tasklist /FI "IMAGENAME eq OVRServer_x64.exe" /NH',
      (_err: Error | null, ovrStdout: string) => {
        const ovrRunning = ovrStdout.includes('OVRServer_x64.exe');

        // Check 2: Is DeskRest_n.exe running?
        exec(
          'tasklist /FI "IMAGENAME eq DeskRest_n.exe" /NH',
          (_err2: Error | null, gameStdout: string) => {
            const gameRunning = gameStdout.includes('DeskRest_n.exe');

            // Check 3: Is Quest connected via ADB?
            exec(
              'adb devices',
              (_err3: Error | null, adbStdout: string) => {
                const lines = adbStdout
                  .split('\n')
                  .filter((l) => l.trim() && !l.startsWith('List of'));
                const questConnected = lines.some((l) => l.includes('\tdevice'));

                // Check 4: Is Air Link streaming active on Quest?
                if (questConnected) {
                  exec(
                    'adb shell ps -A',
                    (_err4: Error | null, psStdout: string) => {
                      const airLinkActive =
                        psStdout.includes('xrstreamingclient') ||
                        psStdout.includes('airlink');

                      resolve(
                        NextResponse.json({
                          ovrRunning,
                          gameRunning,
                          questConnected,
                          airLinkActive,
                          status: ovrRunning
                            ? airLinkActive
                              ? 'streaming'
                              : 'ready'
                            : 'offline',
                        })
                      );
                    }
                  );
                } else {
                  resolve(
                    NextResponse.json({
                      ovrRunning,
                      gameRunning,
                      questConnected: false,
                      airLinkActive: false,
                      status: ovrRunning ? 'ready' : 'offline',
                    })
                  );
                }
              }
            );
          }
        );
      }
    );
  });
}
