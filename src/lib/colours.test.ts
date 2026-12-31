import { describe, expect, it } from 'vitest';
import { COLOUR_COUNT, fillColours, nextColour } from './colours';

describe('colours', () => {
  it('uses every colour once before repeating any', () => {
    const used: number[] = [];
    for (let i = 0; i < COLOUR_COUNT; i++) used.push(nextColour(used));
    expect(new Set(used).size).toBe(COLOUR_COUNT);
    expect(nextColour(used)).toBe(0);
  });

  it('reuses the colour of a deleted module', () => {
    expect(nextColour([0, 2, 3])).toBe(1);
  });

  it('fills only the gaps', () => {
    const filled = fillColours([{ colour: undefined }, { colour: 0 }, {}]);
    expect(filled.map((module) => module.colour)).toEqual([1, 0, 2]);
  });
});
