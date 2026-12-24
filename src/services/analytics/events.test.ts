/// <reference types="node" />

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { ANALYTICS_EVENTS, sanitizeAnalyticsParams } from './events';

describe('analytics privacy', () => {
  it('keeps the release event names and drops personal fields', () => {
    assert.deepEqual(
      [...ANALYTICS_EVENTS],
      [
        'first_open',
        'tutorial_started',
        'tutorial_completed',
        'level_started',
        'level_completed',
        'level_failed',
        'rewarded_ad_offered',
        'rewarded_ad_completed',
        'session_started',
      ],
    );

    const sanitized = sanitizeAnalyticsParams({
      level_id: '12',
      stars: 3,
      daily: false,
      email: 'player@example.com',
      user_id: 'abc',
      advertising_id: 'aaaa',
      nickname: 'player@example.com',
      note: 'ok',
    });

    assert.equal(sanitized.level_id, '12');
    assert.equal(sanitized.stars, 3);
    assert.equal(sanitized.daily, false);
    assert.equal(sanitized.note, 'ok');
    assert.equal('email' in sanitized, false);
    assert.equal('user_id' in sanitized, false);
    assert.equal('advertising_id' in sanitized, false);
    assert.equal('nickname' in sanitized, false);
  });
});
