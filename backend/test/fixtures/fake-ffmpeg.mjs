#!/usr/bin/env node
// ffmpeg SIMULADO: registra sus argumentos y emite bytes por stdout.
import { appendFileSync } from 'node:fs';

if (process.env.FAKE_FFMPEG_LOG) appendFileSync(process.env.FAKE_FFMPEG_LOG, JSON.stringify(process.argv.slice(2)) + '\n');
if (process.env.FAKE_FFMPEG_FAIL) {
  console.error('error simulado');
  process.exit(1);
}
process.stdout.write(Buffer.alloc(2048, 'MP4DATA'));
process.stdout.write(Buffer.alloc(2048, 'MOREDATA'), () => process.exit(0));
