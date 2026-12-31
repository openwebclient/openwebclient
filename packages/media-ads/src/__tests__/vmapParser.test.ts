import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parseVmapXml } from '#src/vmapParser';

describe('parseVmapXml', () => {
  it('parses and orders pre-roll, mid-roll, and post-roll breaks across timeOffset formats', () => {
    const vmap = `
      <vmap:VMAP version="1.0">
        <vmap:AdBreak breakId="post" breakType="linear" timeOffset="end">
          <vmap:AdSource><vmap:AdTagURI><![CDATA[https://ads.example/post]]></vmap:AdTagURI></vmap:AdSource>
        </vmap:AdBreak>
        <vmap:AdBreak breakId="mid-pct" breakType="linear" timeOffset="50%">
          <vmap:AdSource><vmap:AdTagURI>https://ads.example/mid50</vmap:AdTagURI></vmap:AdSource>
        </vmap:AdBreak>
        <vmap:AdBreak breakId="mid-tc" breakType="linear" timeOffset="00:05:00">
          <vmap:AdSource><vmap:VASTAdData><VAST version="4.0"><Ad id="inline-1"><InLine><Creatives><Creative><Linear><Duration>00:00:15</Duration></Linear></Creative></Creatives></InLine></Ad></VAST></vmap:VASTAdData></vmap:AdSource>
        </vmap:AdBreak>
        <vmap:AdBreak breakId="pre" breakType="linear" timeOffset="start">
          <vmap:AdSource><vmap:AdTagURI>https://ads.example/pre</vmap:AdTagURI></vmap:AdSource>
        </vmap:AdBreak>
        <vmap:AdBreak breakId="pct-0" breakType="linear" timeOffset="0%"><vmap:AdSource/></vmap:AdBreak>
        <vmap:AdBreak breakId="pct-100" breakType="linear" timeOffset="100%"><vmap:AdSource/></vmap:AdBreak>
      </vmap:VMAP>
    `;

    const schedule = parseVmapXml(vmap);
    assert.equal(schedule.version, '1.0');
    assert.equal(schedule.breaks[0]?.position, 'pre-roll');
    assert.equal(schedule.breaks.find((b) => b.breakId === 'mid-tc')?.offsetSec, 300);
    assert.equal(schedule.breaks.find((b) => b.breakId === 'mid-tc')?.inlineVast?.ads[0]?.id, 'inline-1');
    assert.equal(schedule.breaks.find((b) => b.breakId === 'mid-pct')?.position, 'mid-roll');
    assert.equal(schedule.breaks.find((b) => b.breakId === 'pct-100')?.position, 'post-roll');
    assert.equal(schedule.breaks[schedule.breaks.length - 1]?.position, 'post-roll');
  });

  it('orders pre/mid/post breaks deterministically from VMAP 1.0 timecodes', () => {
    const xml = `<vmap:VMAP version="1.0">
      <vmap:AdBreak breakId="post" breakType="linear" timeOffset="end"><vmap:AdSource><vmap:AdTagURI><![CDATA[https://ads.example/post.xml]]></vmap:AdTagURI></vmap:AdSource></vmap:AdBreak>
      <vmap:AdBreak breakId="mid" breakType="linear" timeOffset="00:10:00"><vmap:AdSource><vmap:AdTagURI>https://ads.example/mid.xml</vmap:AdTagURI></vmap:AdSource></vmap:AdBreak>
      <vmap:AdBreak breakId="pre" breakType="linear" timeOffset="start"><vmap:AdSource><vmap:AdTagURI>https://ads.example/pre.xml</vmap:AdTagURI></vmap:AdSource></vmap:AdBreak>
    </vmap:VMAP>`;
    const parsed = parseVmapXml(xml);
    assert.deepEqual(parsed.breaks.map((b) => b.position), ['pre-roll', 'mid-roll', 'post-roll']);
    assert.equal(parsed.breaks[1]?.offsetSec, 600);
  });

  it('handles single-quoted attributes, out-of-range percentages, and empty VMAP XML', () => {
    const empty = parseVmapXml('');
    assert.equal(empty.version, '1.0');
    assert.equal(empty.breaks.length, 0);

    const singleQuoted = parseVmapXml(`
      <VMAP version='1.0'>
        <AdBreak breakId='over' breakType='linear' timeOffset='120%'><AdSource/></AdBreak>
        <AdBreak breakId='under' breakType='linear' timeOffset='-5%'><AdSource/></AdBreak>
      </VMAP>
    `);
    assert.equal(singleQuoted.breaks[0]?.breakId, 'under');
    assert.equal(singleQuoted.breaks[0]?.position, 'pre-roll');
    assert.equal(singleQuoted.breaks[1]?.breakId, 'over');
    assert.equal(singleQuoted.breaks[1]?.position, 'post-roll');
  });
});
