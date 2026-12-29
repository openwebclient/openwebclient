#!/usr/bin/env node
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distEntry = path.resolve(__dirname, '..', 'dist', 'cli', 'index.js');
const srcEntry = path.resolve(__dirname, '..', 'src', 'cli', 'index.ts');

let cliModule;
try {
  cliModule = await import(pathToFileURL(distEntry).href);
} catch {
  cliModule = await import(pathToFileURL(srcEntry).href);
}

process.exitCode = await cliModule.runBridgeCli(process.argv.slice(2));
