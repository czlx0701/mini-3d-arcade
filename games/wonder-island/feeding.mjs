// The first item is the one the animal asks for. A bone is a reusable dog toy.
const tastes = {
  rabbit: ['carrot', 'apple', 'pear'],
  bear: ['honey', 'fish', 'apple', 'pear'],
  squirrel: ['acorn', 'apple', 'pear'],
  cat: ['fish'],
  duck: ['pear', 'apple'],
  dog: ['bone', 'carrot', 'apple'],
};
export const foods = [...new Set(Object.values(tastes).flat())];
export const favorite = (kind) => tastes[kind][0];
export function response(kind, food) {
  if (!tastes[kind].includes(food)) return 'decline';
  if (food === 'bone') return 'fetch';
  return favorite(kind) === food ? 'favorite' : 'eat';
}
