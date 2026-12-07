import { describe, expect, it } from 'vitest';
import { normaliseBackendUrl } from '@/lib/env';

describe('normaliseBackendUrl', () => {
  it('reduces the forms people paste into a host dashboard to the bare origin', () => {
    for (const pasted of [
      'https://api.example.com',
      'https://api.example.com/',
      'https://api.example.com//',
      'https://api.example.com/api/v1',
      'https://api.example.com/api/v1/',
    ]) {
      expect(normaliseBackendUrl(pasted)).toBe('https://api.example.com');
    }
  });
});
