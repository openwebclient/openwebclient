import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import http from 'node:http';
import type { Duplex } from 'node:stream';
import { after, before, describe, it } from 'node:test';
import { createEventBus } from '@openwebclient/core/eventBus';
import { createJellyfinBackendAdapter } from '#jellyfin/index';
import { bindSyncPlaySocket, type SyncPlayReconcilePlan } from '#jellyfin/syncPlayReconcile';

function encodeWsTextFrame(text: string): Buffer {
  const payload = Buffer.from(text, 'utf8');
  if (payload.length < 126) {
    return Buffer.concat([Buffer.from([0x81, payload.length]), payload]);
  }
  const header = Buffer.alloc(4);
  header[0] = 0x81;
  header[1] = 126;
  header.writeUInt16BE(payload.length, 2);
  return Buffer.concat([header, payload]);
}

function decodeWsFrames(chunk: Buffer): string[] {
  const out: string[] = [];
  let offset = 0;
  while (offset + 2 <= chunk.length) {
    const b1 = chunk[offset] ?? 0;
    const b2 = chunk[offset + 1] ?? 0;
    const opcode = b1 & 0x0f;
    const masked = (b2 & 0x80) !== 0;
    let len = b2 & 0x7f;
    let pos = offset + 2;
    if (len === 126 && pos + 2 <= chunk.length) {
      len = chunk.readUInt16BE(pos);
      pos += 2;
    }
    const mask = masked ? chunk.subarray(pos, pos + 4) : null;
    if (masked) pos += 4;
    if (pos + len > chunk.length) break;
    const data = Buffer.from(chunk.subarray(pos, pos + len));
    if (mask) {
      for (let i = 0; i < data.length; i += 1) {
        data[i] = (data[i] ?? 0) ^ (mask[i % 4] ?? 0);
      }
    }
    if (opcode === 0x1) out.push(data.toString('utf8'));
    offset = pos + len;
  }
  return out;
}

describe('Jellyfin HTTP + WS loopback wire integration', () => {
  let server: http.Server;
  let baseUrl = '';
  let qcPolls = 0;
  const receivedRest: Array<{ method: string; path: string; auth: string; body: unknown }> = [];
  const receivedWsFrames: string[] = [];
  const activeSockets: Duplex[] = [];

  before(async () => {
    server = http.createServer((req, res) => {
      const chunks: Buffer[] = [];
      req.on('data', (c: Buffer) => chunks.push(c));
      req.on('end', () => {
        const parsed = new URL(req.url ?? '/', 'http://127.0.0.1');
        const rawBody = Buffer.concat(chunks).toString('utf8');
        const body: unknown = rawBody ? JSON.parse(rawBody) : undefined;
        receivedRest.push({
          method: req.method ?? 'GET',
          path: parsed.pathname,
          auth: String(req.headers['authorization'] ?? ''),
          body,
        });

        res.setHeader('content-type', 'application/json');
        let payload: unknown = {};
        if (parsed.pathname === '/QuickConnect/Initiate') {
          payload = { Code: '424242', Secret: 'qc-sec-wire' };
        } else if (parsed.pathname === '/QuickConnect/Connect') {
          qcPolls += 1;
          payload = { Authenticated: qcPolls >= 2 };
        } else if (parsed.pathname === '/Users/AuthenticateWithQuickConnect') {
          payload = { AccessToken: 'wire-token-1', User: { Id: 'u-wire', Name: 'WireUser', Policy: { IsAdministrator: true } } };
        } else if (parsed.pathname === '/Items/item-dp/PlaybackInfo') {
          payload = {
            PlaySessionId: 'ps-dp',
            MediaSources: [{
              Id: 'ms-dp',
              Container: 'mkv',
              SupportsDirectPlay: true,
              MediaStreams: [
                { Type: 'Video', Codec: 'hevc', Index: 0 },
                { Type: 'Audio', Codec: 'flac', Language: 'jpn', IsDefault: true, Index: 1 },
                { Type: 'Subtitle', Codec: 'ass', Language: 'eng', IsDefault: true, Index: 2 },
              ],
            }],
          };
        } else if (parsed.pathname === '/Items/item-hls/PlaybackInfo') {
          payload = {
            PlaySessionId: 'ps-hls',
            MediaSources: [{
              Id: 'ms-hls',
              Container: 'mkv',
              SupportsDirectPlay: false,
              SupportsDirectStream: false,
              TranscodingUrl: '/videos/item-hls/master.m3u8?TranscodeReasons=VideoCodecNotSupported',
              MediaStreams: [{ Type: 'Video', Codec: 'av1', Index: 0 }],
            }],
          };
        } else if (parsed.pathname === '/Users/u-wire/Items/item-dp') {
          payload = {
            Id: 'item-dp',
            Name: 'Wire Anime',
            Trickplay: { 'ms-dp': { '320': { Width: 320, Height: 180, TileWidth: 4, TileHeight: 4, ThumbnailCount: 3, Interval: 5000 } } },
          };
        } else if (parsed.pathname === '/MediaSegments/item-dp') {
          payload = { Items: [{ Id: 'seg-1', Type: 'Intro', StartTicks: 50_000_000, EndTicks: 200_000_000 }] };
        } else if (parsed.pathname === '/LiveTv/Channels') {
          payload = { Items: [{ Id: 'ch-wire', Name: 'Wire News', Type: 'TvChannel' }] };
        } else if (parsed.pathname === '/LiveTv/Programs') {
          payload = { Items: [{ Id: 'epg-1', Name: 'Evening News', ChannelId: 'ch-wire', StartDate: '2026-06-01T18:00:00Z', EndDate: '2026-06-01T19:00:00Z' }] };
        } else if (parsed.pathname === '/System/Info') {
          payload = { ServerName: 'WireJF', Version: '10.10.6' };
        } else if (parsed.pathname === '/ScheduledTasks') {
          payload = [{ Id: 'task-scan', Name: 'Scan Media Library', State: 'Idle' }];
        } else if (parsed.pathname === '/SyncPlay/List') {
          payload = [{
            GroupId: 'sync-wire-1',
            GroupName: 'Wire Room',
            State: 'Playing',
            PlaylistItemId: 'item-dp',
            PositionTicks: 300_000_000,
            LastUpdatedAt: new Date(Date.now() - 2000).toISOString(),
            Participants: ['u-wire'],
          }];
        }
        res.end(JSON.stringify(payload));
      });
    });

    server.on('upgrade', (req, socket: Duplex) => {
      const key = String(req.headers['sec-websocket-key'] ?? '');
      const accept = createHash('sha1').update(`${key}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`).digest('base64');
      socket.write([
        'HTTP/1.1 101 Switching Protocols',
        'Upgrade: websocket',
        'Connection: Upgrade',
        `Sec-WebSocket-Accept: ${accept}`,
        '',
        '',
      ].join('\r\n'));
      activeSockets.push(socket);
      socket.on('data', (chunk: Buffer) => {
        for (const text of decodeWsFrames(chunk)) receivedWsFrames.push(text);
      });
      socket.write(encodeWsTextFrame(JSON.stringify({ MessageType: 'ForceKeepAlive', Data: 20 })));
      socket.write(encodeWsTextFrame(JSON.stringify({
        MessageType: 'SyncPlayCommand',
        Data: {
          GroupId: 'sync-wire-1',
          Command: 'Unpause',
          PositionTicks: 100_000_000,
          When: new Date().toISOString(),
        },
      })));
    });

    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => resolve());
    });
    const addr = server.address();
    assert.ok(addr && typeof addr === 'object');
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  after(async () => {
    for (const sock of activeSockets) sock.destroy();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it('should execute QuickConnect, DirectPlay/HLS, Trickplay, MediaSegments, PlayState, LiveTV, Admin, and WS SyncPlay recovery', async () => {
    const jf = createJellyfinBackendAdapter({ serverUrl: baseUrl });

    const qc = await jf.auth.initiateQuickConnect();
    assert.equal(qc.code, '424242');
    assert.equal((await jf.auth.pollQuickConnect(qc.secret)).authenticated, false);
    const authed = await jf.auth.pollQuickConnect(qc.secret);
    assert.equal(authed.authenticated, true);
    assert.equal(authed.accessToken, 'wire-token-1');

    const dp = await jf.playback.selectPlaybackStrategy('item-dp', { subtitleStreamIndex: 2 });
    assert.equal(dp.playMethod, 'DirectPlay');
    assert.ok(dp.assSubtitleUrl?.includes('/Subtitles/2/Stream.ass'));
    assert.ok(dp.headers['Authorization']?.includes('Token="wire-token-1"'));

    const hls = await jf.playback.selectPlaybackStrategy('item-hls');
    assert.equal(hls.playMethod, 'Transcode');
    assert.equal(hls.format, 'hls');
    assert.deepEqual(hls.transcodeReasons, ['VideoCodecNotSupported']);

    const tp = await jf.playback.fetchTrickplayInfo('item-dp');
    assert.equal(tp.available, true);
    assert.equal(tp.cues.length, 3);

    const segs = await jf.playback.fetchMediaSegments('item-dp');
    assert.equal(segs[0]?.label, 'Skip Intro');

    await jf.playback.reportPlaybackStart({ itemId: 'item-dp', playSessionId: 'ps-dp', positionSec: 0, playMethod: 'DirectPlay' });
    await jf.playback.reportPlaybackProgress({ itemId: 'item-dp', playSessionId: 'ps-dp', positionSec: 10 });
    await jf.playback.reportPlaybackStopped({ itemId: 'item-dp', playSessionId: 'ps-dp', positionSec: 25 });
    assert.ok(receivedRest.some((r) => r.path === '/Sessions/Playing'));
    assert.ok(receivedRest.some((r) => r.path === '/Sessions/Playing/Progress'));
    assert.ok(receivedRest.some((r) => r.path === '/Sessions/Playing/Stopped'));

    assert.equal((await jf.liveTv.getChannels()).length, 1);
    assert.equal((await jf.liveTv.getGuide()).length, 1);
    assert.equal((await jf.admin.listScheduledTasks()).length, 1);
    await jf.admin.triggerLibraryScan();

    // Real WebSocket + SyncPlay reconciliation + drop/reconnect recovery
    const bus = createEventBus();
    const plans: SyncPlayReconcilePlan[] = [];
    const binding = bindSyncPlaySocket({
      eventBus: bus,
      groupId: 'sync-wire-1',
      listGroups: () => jf.syncPlay.listGroups(),
      getClock: () => ({ localPositionSec: 5, localPaused: true }),
      onPlan: (p) => plans.push(p),
    });

    const sock = jf.connectSocket({
      eventBus: bus,
      reconnectBaseMs: 25,
      reconnectMaxDelayMs: 50,
      jitterRatio: 0,
      maxReconnectAttempts: 3,
    });
    sock.connect();

    await new Promise((r) => setTimeout(r, 120));
    assert.equal(sock.isConnected(), true);
    assert.ok(receivedWsFrames.some((f) => f.includes('KeepAlive')));
    assert.ok(plans.length >= 1);

    // Force server drop of first WS socket to exercise real reconnect + SessionsStart re-subscribe + SyncPlay recovery
    activeSockets[0]?.destroy();
    await new Promise((r) => setTimeout(r, 180));
    assert.equal(sock.isConnected(), true);
    assert.ok(receivedWsFrames.some((f) => f.includes('SessionsStart')));
    assert.ok(plans.some((p) => p.reason === 'ReconnectRecovery' && p.action === 'seek'));

    binding.dispose();
    sock.disconnect();
  });
});
