import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createEventBus } from '@openwebclient/core/eventBus';
import { createAudioQueue } from '#src/audioQueue';

describe('createAudioQueue', () => {
  it('drives AudioQueue playback, next/prev, shuffle, and repeat modes', () => {
    const eventBus = createEventBus();
    const sut = createAudioQueue({ eventBus });
    sut.enqueue({ id: 't1', title: 'Track 1' }, { playNow: true });
    sut.enqueue({ id: 't2', title: 'Track 2' });

    assert.equal(sut.getState().currentTrack?.id, 't1');
    assert.equal(sut.next().currentTrack?.id, 't2');
    assert.equal(sut.prev().currentTrack?.id, 't1');
    assert.equal(sut.toggleShuffle().shuffle, true);
    assert.equal(sut.cycleRepeat().repeat, 'all');
  });

  it('handles empty queue guards, shuffle, repeat-all, repeat-one, prev, togglePlay, and clear', () => {
    const bus = createEventBus();
    const q = createAudioQueue({ eventBus: bus });
    assert.equal(q.togglePlay().playing, false);
    assert.equal(q.next().currentIndex, -1);
    assert.equal(q.prev().currentIndex, -1);

    q.enqueue({ id: 't1', title: 'Track 1' });
    q.enqueue({ id: 't2', title: 'Track 2' });
    q.togglePlay();
    assert.equal(q.getState().playing, false);
    q.togglePlay();
    assert.equal(q.getState().playing, true);

    q.next();
    assert.equal(q.getState().currentIndex, 1);
    q.next();
    assert.equal(q.getState().playing, false);

    q.cycleRepeat(); // all
    q.next();
    assert.equal(q.getState().currentIndex, 0);
    q.cycleRepeat(); // one
    q.next();
    assert.equal(q.getState().currentIndex, 0);
    q.cycleRepeat(); // off

    q.toggleShuffle();
    q.next();
    q.prev();
    q.clear();
    assert.equal(q.getState().tracks.length, 0);
  });
});
