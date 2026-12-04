export const outdoorModels = [
  { name: 'X', length: 6, width: 3.6, clear: 3.2 },
  { name: 'XL', length: 7, width: 3.9, clear: 3.5 },
  { name: 'XXL', length: 8, width: 4.9, clear: 4.5 }
];

export function findFittingShells(length, width) {
  return outdoorModels.flatMap(model => {
    if (length >= model.length && width >= model.width) return [{...model, rotated: false}];
    if (length >= model.width && width >= model.length) return [{...model, rotated: true}];
    return [];
  });
}
