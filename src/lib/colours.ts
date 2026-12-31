/** Matches the .tone-0 to .tone-7 classes in index.css. */
export const COLOUR_COUNT = 8;

/** The colour used least so far, so modules only share one when all are taken. */
export function nextColour(used: number[]): number {
  const counts = Array.from(
    { length: COLOUR_COUNT },
    (_, colour) => used.filter((other) => other === colour).length,
  );
  return counts.indexOf(Math.min(...counts));
}

/** Gives a colour to every module that has none, leaving the others as they are. */
export function fillColours<T extends { colour?: number }>(modules: T[]): T[] {
  const used = modules.flatMap(({ colour }) => colour ?? []);
  return modules.map((module) => {
    if (module.colour !== undefined) return module;
    const colour = nextColour(used);
    used.push(colour);
    return { ...module, colour };
  });
}

export const toneClass = (colour = 0) => `tone-${colour}`;
