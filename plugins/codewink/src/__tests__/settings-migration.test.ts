import { describe, expect, it } from 'vitest';
import { applySettingsPatch, DEFAULT_SETTINGS, settingsFromHostValues } from '../server/settings.ts';

describe('review thread mode migration', () => {
  it('uses the new none default when the legacy host value was never set', () => {
    expect(settingsFromHostValues({})).toMatchObject({ reviewThreadMode: 'none', showReviewsOnAgentsBoard: false });
  });

  it('honors an explicit legacy host opt-in or opt-out', () => {
    expect(settingsFromHostValues({ showReviewsOnAgentsBoard: true })).toMatchObject({ reviewThreadMode: 'new', showReviewsOnAgentsBoard: true });
    expect(settingsFromHostValues({ showReviewsOnAgentsBoard: false })).toMatchObject({ reviewThreadMode: 'none' });
  });

  it('keeps visible threads for already-migrated settings that stored the legacy boolean', () => {
    expect(applySettingsPatch(DEFAULT_SETTINGS, { showReviewsOnAgentsBoard: true })).toMatchObject({ reviewThreadMode: 'new' });
  });
});
