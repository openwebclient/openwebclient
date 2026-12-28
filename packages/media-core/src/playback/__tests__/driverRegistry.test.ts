import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import {
  DEFAULT_STREAM_LOAD_TIMEOUT_MS,
  StreamLoadTimeoutError,
  createNativeVideoDriver,
  getDefaultVideoDriver,
  isStreamLoadTimeoutError,
  registerDefaultVideoDriver,
  resetDefaultVideoDriver,
  withStreamLoadTimeout,
} from '../driverRegistry.ts';

describe('media-core/playback/driverRegistry', () => {
  afterEach(() => {
    resetDefaultVideoDriver();
  });

  it('defaults to createNativeVideoDriver and supports explicit registration/reset', async () => {
    assert.equal(getDefaultVideoDriver(), createNativeVideoDriver);
    assert.equal(DEFAULT_STREAM_LOAD_TIMEOUT_MS, 20_000);

    const video = {
      src: '',
      currentTime: 0,
      duration: 60,
      playbackRate: 1,
      loadCalled: false,
      load() { this.loadCalled = true; },
      async play() {},
    };
    const driver = getDefaultVideoDriver()({ videoElement: video });
    const res = await driver.loadStream({ streamUrl: 'https://cdn.example.com/clip.mp4', autoplay: true });
    assert.equal(res.activeEngine, 'native-html5');
    assert.equal(video.loadCalled, true);
    assert.equal(driver.getQos().activeEngine, 'native-html5');

    const customFactory = () => driver;
    registerDefaultVideoDriver(customFactory);
    assert.equal(getDefaultVideoDriver(), customFactory);

    resetDefaultVideoDriver();
    assert.equal(getDefaultVideoDriver(), createNativeVideoDriver);
  });

  it('rejects with StreamLoadTimeoutError when task exceeds bounded budget', async () => {
    await assert.rejects(
      withStreamLoadTimeout(new Promise(() => {}), 15),
      (err: unknown) => err instanceof StreamLoadTimeoutError && isStreamLoadTimeoutError(err),
    );
  });
});
