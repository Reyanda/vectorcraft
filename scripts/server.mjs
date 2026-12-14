#!/usr/bin/env node
/**
 * VectorCraft Bridge & Agentic Composer Server
 * Provides REST API and execution bridge for the Apple Liquid Glass Studio,
 * interfacing directly with vectorcraft-cli and executing agentic vector workflows.
 */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const CLI_PATH = path.join(ROOT, 'bin', 'vectorcraft-cli');
const PORT = parseInt(process.env.VECTORCRAFT_PORT || '8991', 10);
const HOST = '127.0.0.1';

let engineCommands = [];
try {
  const child = spawn(CLI_PATH, ['commands', '--json']);
  let stdout = '';
  child.stdout.on('data', (d) => { stdout += d; });
  child.on('close', () => {
    try {
      engineCommands = JSON.parse(stdout);
      console.log(`[VectorCraft Bridge] Loaded ${engineCommands.length} engine commands.`);
    } catch (e) {
      console.error('[VectorCraft Bridge] Failed to parse engine commands:', e);
    }
  });
} catch (e) {
  console.error('[VectorCraft Bridge] Could not execute vectorcraft-cli:', e);
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon'
};

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(data));
}

// Vector Agentic Composer Natural Language Engine
function composeVectorPlan(prompt) {
  const lower = prompt.toLowerCase().trim();
  const plan = {
    prompt,
    created: new Date().toISOString(),
    commands: [],
    explanation: []
  };

  // Rule 1: Golden Star / Badge
  if (lower.includes('star') || lower.includes('badge') || lower.includes('award')) {
    plan.commands.push({
      cmd: 'shape.star',
      params: { cx: 300, cy: 300, radius1: 140, radius2: 65, points: 5 },
      note: 'Generate 5-pointed geometric precision vector star'
    });
    plan.explanation.push('Created a golden ratio 5-point star vector shape.');
  }

  // Rule 2: Concentric Circular Shield / Target
  if (lower.includes('circle') || lower.includes('shield') || lower.includes('disc') || lower.includes('target')) {
    plan.commands.push({
      cmd: 'shape.ellipse',
      params: { x: 150, y: 150, width: 300, height: 300 },
      note: 'Generate outer vector circle'
    });
    plan.commands.push({
      cmd: 'shape.ellipse',
      params: { x: 210, y: 210, width: 180, height: 180 },
      note: 'Generate inner concentric circle'
    });
    plan.explanation.push('Constructed precision concentric circular vector nodes.');
  }

  // Rule 3: Rectangular Grid / Card Frame
  if (lower.includes('rect') || lower.includes('card') || lower.includes('box') || lower.includes('frame')) {
    plan.commands.push({
      cmd: 'shape.rectangle',
      params: { x: 100, y: 120, width: 400, height: 260, radius: 18 },
      note: 'Generate rounded Apple Squircle container card'
    });
    plan.explanation.push('Drew rounded squircle vector bounding card.');
  }

  // Rule 4: Spiral / Dynamic Curve
  if (lower.includes('spiral') || lower.includes('vortex') || lower.includes('dynamic')) {
    plan.commands.push({
      cmd: 'shape.spiral',
      params: { cx: 300, cy: 300, radius: 150, decay: 0.82, segments: 10 },
      note: 'Generate logarithmic Archimedean vector spiral'
    });
    plan.explanation.push('Calculated multi-segment logarithmic vector spiral.');
  }

  // Default: Golden Hero Star Badge + Frame
  if (plan.commands.length === 0) {
    plan.commands.push({
      cmd: 'shape.rectangle',
      params: { x: 120, y: 120, width: 360, height: 360, radius: 24 },
      note: 'Bounding squircle vector frame'
    });
    plan.commands.push({
      cmd: 'shape.star',
      params: { cx: 300, cy: 300, radius1: 120, radius2: 55, points: 6 },
      note: 'Hexagonal precision star geometry'
    });
    plan.explanation.push('Interpreted creative prompt into geometric badge with squircle frame and hex-star geometry.');
  }

  return plan;
}

const server = http.createServer(async (req, res) => {
  const parsedUrl = new URL(req.url, `http://${req.headers.host || HOST}`);
  const pathname = parsedUrl.pathname;

  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization'
    });
    res.end();
    return;
  }

  // Status API
  if (pathname === '/api/v1/status' || pathname === '/api/v1/vectorcraft/status') {
    sendJson(res, 200, {
      status: 'operational',
      app: 'VectorCraft',
      description: 'Clean-room reimplementation of Adobe Illustrator in pure Rust',
      version: '0.4.0',
      commandsCount: engineCommands.length,
      desktopApp: {
        installed: fs.existsSync(path.join(process.env.HOME || '', 'Applications', 'VectorCraft.app')),
        path: '~/Applications/VectorCraft.app'
      },
      cli: {
        path: CLI_PATH,
        available: fs.existsSync(CLI_PATH)
      },
      mcp: {
        protocol: 'model-context-protocol',
        stdioCommand: `${CLI_PATH} mcp`
      }
    });
    return;
  }

  // Engine Commands API
  if (pathname === '/api/v1/commands') {
    const filter = parsedUrl.searchParams.get('filter') || '';
    let filtered = engineCommands;
    if (filter) {
      filtered = engineCommands.filter(c => c.id.toLowerCase().includes(filter.toLowerCase()) || (c.label && c.label.toLowerCase().includes(filter.toLowerCase())));
    }
    sendJson(res, 200, { total: filtered.length, commands: filtered });
    return;
  }

  // Natural Language Plan API
  if (pathname === '/api/v1/compose' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        const payload = JSON.parse(body || '{}');
        const prompt = payload.prompt || 'draw a vector star and frame';
        const plan = composeVectorPlan(prompt);
        sendJson(res, 200, { success: true, plan });
      } catch (e) {
        sendJson(res, 400, { error: 'Invalid JSON payload', details: e.message });
      }
    });
    return;
  }

  // Execute Vector Pipeline via vectorcraft-cli
  if (pathname === '/api/v1/execute' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        const payload = JSON.parse(body || '{}');
        const commands = payload.commands || [];
        const outSvg = path.join('/tmp', `vectorcraft-export-${Date.now()}.svg`);

        const cliArgs = ['run'];
        for (const item of commands) {
          cliArgs.push('--cmd', item.cmd);
          if (item.params && Object.keys(item.params).length > 0) {
            cliArgs.push('--params', JSON.stringify(item.params));
          }
        }
        cliArgs.push('--export', outSvg);

        const child = spawn(CLI_PATH, cliArgs);
        let stdout = '';
        let stderr = '';
        child.stdout.on('data', d => { stdout += d; });
        child.stderr.on('data', d => { stderr += d; });

        child.on('close', (code) => {
          if (code === 0 && fs.existsSync(outSvg)) {
            const svgContent = fs.readFileSync(outSvg, 'utf-8');
            sendJson(res, 200, {
              success: true,
              outputFile: outSvg,
              svg: svgContent,
              stdout
            });
          } else {
            sendJson(res, 500, {
              success: false,
              code,
              error: stderr || stdout || 'VectorCraft CLI execution failed'
            });
          }
        });
      } catch (e) {
        sendJson(res, 400, { error: 'Execution request failed', details: e.message });
      }
    });
    return;
  }

  // Serve Studio UI
  let localFile = path.join(ROOT, 'VectorCraft_Studio.html');
  if (pathname === '/icon-512.png') {
    localFile = path.join(ROOT, 'icon-512.png');
  }

  if (fs.existsSync(localFile) && !fs.statSync(localFile).isDirectory()) {
    const ext = path.extname(localFile).toLowerCase();
    const mime = MIME_TYPES[ext] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': mime, 'Cache-Control': 'no-cache' });
    fs.createReadStream(localFile).pipe(res);
    return;
  }

  sendJson(res, 404, { error: 'Not found', path: pathname });
});

server.listen(PORT, HOST, () => {
  console.log(`[VectorCraft Bridge Server] Running at http://${HOST}:${PORT}`);
});
