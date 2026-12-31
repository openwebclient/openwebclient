import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { mergeVastWrapperChain, parseVastTimecodeSec, parseVastXml } from '#src/vastParser';

describe('parseVastTimecodeSec & parseVastXml', () => {
  it('parses HH:MM:SS, fractional, and percentage timecodes and rejects negative or out-of-range values', () => {
    assert.equal(parseVastTimecodeSec('00:01:30'), 90);
    assert.equal(parseVastTimecodeSec('00:00:12.500'), 12.5);
    assert.equal(parseVastTimecodeSec('0%', 60), 0);
    assert.equal(parseVastTimecodeSec('25%', 60), 15);
    assert.equal(parseVastTimecodeSec('100%', 60), 60);
    assert.equal(parseVastTimecodeSec('-10%', 60), null);
    assert.equal(parseVastTimecodeSec('150%', 60), null);
    assert.equal(parseVastTimecodeSec('50%', 0), null);
    assert.equal(parseVastTimecodeSec('-00:00:05'), null);
    assert.equal(parseVastTimecodeSec('   '), null);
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

  it('parses VAST 3/4 <Wrapper> tags and merges wrapper chains onto the terminal <InLine> response', () => {
    const wrapper1 = parseVastXml(`
      <VAST version="3.0">
        <Ad id="wrap-1">
          <Wrapper>
            <VASTAdTagURI><![CDATA[https://ads.example/wrap2.xml]]></VASTAdTagURI>
            <Impression>https://imp.example/wrap1</Impression>
            <Creatives><Creative><Linear>
              <TrackingEvents><Tracking event="start">https://trk.example/w1-start</Tracking></TrackingEvents>
            </Linear></Creative></Creatives>
          </Wrapper>
        </Ad>
      </VAST>
    `);
    assert.equal(wrapper1.ads.length, 1);
    assert.equal(wrapper1.ads[0]?.wrapperTagUri, 'https://ads.example/wrap2.xml');
    assert.equal(wrapper1.toAdPod('empty-wrap').ads.length, 0);

    const wrapper2 = parseVastXml(`
      <VAST version="4.0">
        <Ad id="wrap-2">
          <Wrapper>
            <VASTAdTagURI>https://ads.example/inline.xml</VASTAdTagURI>
            <Impression>https://imp.example/wrap2</Impression>
          </Wrapper>
        </Ad>
      </VAST>
    `);

    const inline = parseVastXml(`
      <VAST version="4.1">
        <Ad id="inline-1">
          <InLine>
            <AdTitle>Final Creative</AdTitle>
            <Impression>https://imp.example/inline</Impression>
            <Creatives><Creative><Linear skipoffset="20%">
              <Duration>00:00:30</Duration>
              <TrackingEvents><Tracking event="start">https://trk.example/inline-start</Tracking></TrackingEvents>
              <MediaFiles><MediaFile type="video/mp4">https://cdn.example/final.mp4</MediaFile></MediaFiles>
            </Linear></Creative></Creatives>
          </InLine>
        </Ad>
      </VAST>
    `);

    const merged = mergeVastWrapperChain([wrapper1, wrapper2, inline]);
    assert.equal(merged.version, '4.1');
    assert.equal(merged.ads.length, 1);
    assert.deepEqual(merged.ads[0]?.impressions, [
      'https://imp.example/wrap1',
      'https://imp.example/wrap2',
      'https://imp.example/inline',
    ]);
    assert.deepEqual(merged.ads[0]?.trackingEvents['start'], [
      'https://trk.example/w1-start',
      'https://trk.example/inline-start',
    ]);
    assert.equal(merged.ads[0]?.skippableAfterSec, 6);
    assert.equal(merged.toAdPod('pod-chain').ads.length, 1);
  });
});
