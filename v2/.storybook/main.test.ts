import { describe, expect, it } from 'vitest';
import main from './main';

describe('Storybook main config', () => {
  it('declares docgen off', () => {
    expect(main.features?.docgenServer).toBe(false);
    expect(main.typescript?.reactDocgen).toBe(false);
  });
});
