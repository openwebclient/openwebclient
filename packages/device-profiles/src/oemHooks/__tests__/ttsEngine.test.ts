import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createTtsEngine } from '#device-profiles/oemHooks/ttsEngine';

describe('createTtsEngine', () => {
  it('routes TTS announcements across OEM bridge, speechSynthesis, and noop modes with disable guard', () => {
    const noop = createTtsEngine({ enabled: true });
    assert.equal(noop.backend, 'noop');
    assert.equal(noop.speak('   '), false);
    assert.equal(noop.speak('Hello'), false);
    assert.deepEqual(noop.getHistory(), ['Hello']);

    const spoken: Array<{ text: string }> = [];
    let cancelled = 0;
    const synthTts = createTtsEngine({
      speechSynthesis: {
        speak(u) { spoken.push(u); },
        cancel() { cancelled += 1; },
      },
      locale: 'en-US',
    });
    assert.equal(synthTts.backend, 'speech-synthesis');
    assert.equal(synthTts.speak('Play Episode 1'), true);
    assert.equal(cancelled, 1);
    assert.equal(spoken[0]?.text, 'Play Episode 1');

    synthTts.setEnabled(false);
    assert.equal(synthTts.isEnabled(), false);
    assert.equal(synthTts.speak('Ignored'), false);
    assert.equal(synthTts.getHistory().length, 1);

    const oemCalls: Array<string[]> = [];
    const oemTts = createTtsEngine({
      oemSpeak: (txt) => oemCalls.push(['speak', txt]),
      oemCancel: () => oemCalls.push(['cancel']),
    });
    assert.equal(oemTts.backend, 'oem-bridge');
    assert.equal(oemTts.speak('Menu', { interrupt: false }), true);
    oemTts.stop();
    assert.deepEqual(oemCalls, [['speak', 'Menu'], ['cancel']]);
  });
});
