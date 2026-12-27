import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parseVastTimecodeSec, parseVastXml } from '#src/vastParser';

describe('parseVastTimecodeSec & parseVastXml', () => {
  it('parses HH:MM:SS and percentage timecodes and returns null for invalid strings', () => {
    assert.equal(parseVastTimecodeSec('00:01:30'), 90);
    assert.equal(parseVastTimecodeSec('25%', 60), 15);
    assert.equal(parseVastTimecodeSec('50%', 0), null);
    assert.equal(parseVastTimecodeSec('invalid'), null);
    assert.equal(parseVastTimecodeSec(null), null);
  });

  it('parses VAST 4.2 linear ads, skipoffset percentages, media file dimensions, tracking beacons, and ignores non-linear blocks', () => {
    const xml = `
      <VAST version="4.2">
        <Ad id="ad-nonlinear"><InLine><AdTitle>Banner</AdTitle><Creatives><Creative><NonLinearAds/></Creative></Creatives></InLine></Ad>
        <Ad id="ad-1">
          <InLine>
            <AdTitle><![CDATA[Launch Spot]]></AdTitle>
            <Impression><![CDATA[https://imp.example/1]]></Impression>
            <Creatives><Creative>
              <Linear skipoffset="25%">
                <Duration>00:00:20</Duration>
                <TrackingEvents>
                  <Tracking event="start">https://trk.example/start</Tracking>
                  <Tracking event="complete">https://trk.example/complete</Tracking>
                </TrackingEvents>
                <VideoClicks><ClickThrough><![CDATA[https://click.example/go]]></ClickThrough></VideoClicks>
                <MediaFiles>
                  <MediaFile type="video/mp4" bitrate="2500" width="1280" height="720"><![CDATA[https://cdn.example/ad.mp4]]></MediaFile>
                  <MediaFile type="video/mp4"></MediaFile>
                </MediaFiles>
              </Linear>
            </Creative></Creatives>
          </InLine>
        </Ad>
      </VAST>
    `;

    const parsed = parseVastXml(xml);
    assert.equal(parsed.version, '4.2');
    assert.equal(parsed.ads.length, 1);
    assert.equal(parsed.ads[0]?.title, 'Launch Spot');
    assert.equal(parsed.ads[0]?.durationSec, 20);
    assert.equal(parsed.ads[0]?.skippableAfterSec, 5);
    assert.equal(parsed.ads[0]?.clickThroughUrl, 'https://click.example/go');
    assert.equal(parsed.ads[0]?.mediaFiles.length, 1);
    assert.equal(parsed.ads[0]?.mediaFiles[0]?.bitrate, 2500);
    assert.equal(parsed.ads[0]?.mediaFiles[0]?.width, 1280);
    assert.equal(parsed.ads[0]?.mediaFiles[0]?.height, 720);
    assert.deepEqual(parsed.ads[0]?.trackingEvents['start'], ['https://trk.example/start']);

    const pod = parsed.toAdPod('pod-main');
    assert.equal(pod.id, 'pod-main');
    assert.equal(pod.ads[0]?.skippableAfterSec, 5);
  });

  it('parses VAST 4.0 linear ads with CDATA, skipoffset HH:MM:SS, impressions, and tracking beacons', () => {
    const xml = `<VAST version="4.0"><Ad id="ad-100"><InLine><AdTitle><![CDATA[Sponsor Spot]]></AdTitle>
      <Impression><![CDATA[https://ads.test/imp]]></Impression>
      <Creatives><Creative><Linear skipoffset="00:00:05"><Duration>00:00:30</Duration>
      <TrackingEvents><Tracking event="firstQuartile">https://ads.test/q1</Tracking><Tracking event="complete">https://ads.test/done</Tracking></TrackingEvents>
      <MediaFiles><MediaFile type="video/mp4" bitrate="2500" width="1280" height="720"><![CDATA[https://cdn.test/ad.mp4]]></MediaFile></MediaFiles>
      </Linear></Creative></Creatives></InLine></Ad></VAST>`;
    const parsed = parseVastXml(xml);
    assert.equal(parsed.version, '4.0');
    assert.equal(parsed.ads.length, 1);
    assert.equal(parsed.ads[0]?.durationSec, 30);
    assert.equal(parsed.ads[0]?.skippableAfterSec, 5);
    assert.equal(parsed.ads[0]?.impressions[0], 'https://ads.test/imp');
    assert.equal(parsed.ads[0]?.trackingEvents['firstQuartile']?.[0], 'https://ads.test/q1');
    assert.equal(parsed.ads[0]?.mediaFiles[0]?.bitrate, 2500);
    assert.equal(parsed.toAdPod('pod-1').ads[0]?.id, 'ad-100');
  });
});
