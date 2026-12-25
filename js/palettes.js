// The colors to choose from. Five each: two that wash over the wall, a light one, and two that stand out.
// Some looks are made of fewer colors than a room has, so whatever is on the wall is printed again in their inks at the very end:
// one: everything in shades of a single ink. two: what is warm in one ink, what is cool in the other. spot: black and white, and only what is red keeps its color.
export const LOOKS = [
  ['Mixed', {
    'Night chapel': ['#2408c8', '#5b1391', '#dbeaff', '#3fe58f', '#d3185f'],
    'Overhead projector': ['#f2356d', '#ff9a1f', '#fbe36a', '#14b8a6', '#5b2bd9'],
    'Tidepool': ['#053b50', '#0fa3a3', '#c8f2d0', '#ff7f6b', '#6a2c91'],
    'Moss light': ['#12331f', '#5c8f2f', '#e6e27a', '#e0703a', '#4a1e3d'],
    'Night bloom': ['#140a3c', '#4127c9', '#e14fc0', '#ffc7a8', '#1c7ed6'],
    'Embers': ['#2a0612', '#a5141f', '#ff6a1a', '#ffe08a', '#6d1a5c'],
    'Stained glass': ['#0b22a8', '#b0122e', '#fff0c4', '#12a55c', '#f5a800'],
    'Desert dusk': ['#321550', '#b0365f', '#ffe3bd', '#ff8f4a', '#4f63c4'],
    'Coral reef': ['#01445f', '#00aaa6', '#fff2dc', '#ff6a5b', '#ffd25e'],
    'Lava lamp': ['#4a0033', '#ff3a1c', '#ffe392', '#ff8f00', '#c9006e'],
    'Northern sky': ['#04243c', '#0c7a62', '#e6fff3', '#45ffae', '#b04dff'],
    'Old postcard': ['#1d5668', '#dba06a', '#fff1d2', '#e8562c', '#79b544'],
  }],
  ['One color', {
    'Greyscale': ['#3a3a3a', '#7c7c7c', '#ffffff', '#c4c4c4', '#9a9a9a'],
    'Silver print': ['#3a2717', '#8a6644', '#fff0d9', '#dcb68e', '#a8784c'],
    'Cyanotype': ['#06204f', '#1450a8', '#eef6ff', '#66adff', '#2277dc'],
    'Phosphor': ['#02380d', '#0c8a30', '#dcffe4', '#3cff70', '#16bf4c'],
    'Amber tube': ['#3d1a00', '#b35600', '#fff0cc', '#ffb300', '#ff7d00'],
    'Darkroom': ['#30000a', '#94001a', '#ffd8cc', '#ff2c1c', '#cc001c'],
    'Ultraviolet': ['#1a0052', '#5200d6', '#f0e4ff', '#a650ff', '#701eff'],
    'Gold leaf': ['#362000', '#946200', '#fff4d2', '#ffd052', '#dc9400'],
    'Rose': ['#3d0a22', '#a82858', '#ffecf1', '#ff7aa6', '#e03c78'],
  }],
  ['Two colors', {
    'Teal and orange': ['#063d47', '#0f979c', '#fff2dc', '#ff8a1c', '#e6520a'],
    'Black, white and red': ['#2c2c2c', '#8c8c8c', '#ffffff', '#ff1c1c', '#cc0000'],
    '3-D glasses': ['#4a000c', '#ff1636', '#ffffff', '#00e4ff', '#007cb0'],
    'Ink and pink': ['#0c2e9a', '#2e60ff', '#fff4e6', '#ff4ab2', '#ff6f8f'],
    'Lapis and gold': ['#0018b4', '#0634ec', '#fff5d2', '#ffc62c', '#de8f00'],
    'Violet and lime': ['#2a0a6b', '#6d2cff', '#f7ffdc', '#c0ff1a', '#7edc00'],
    'Sea and sand': ['#04364a', '#1f8fb0', '#fffaf0', '#f2c98c', '#d99a55'],
    'Plum and mint': ['#3b0b45', '#9b3bb0', '#f2fff8', '#7cf5c0', '#2fc48d'],
  }],
  ['Loud', {
    'Acid': ['#1c0038', '#ff00c4', '#f6ffd2', '#c4ff00', '#00e2ff'],
    'Miami': ['#34105e', '#ff3089', '#ffead8', '#00e0d4', '#ff9c40'],
    'Arcade': ['#0a2a96', '#ff0a50', '#ffffff', '#ffd60a', '#0ae65c'],
    'Rainbow': ['#ff2440', '#ff9f0a', '#faff4a', '#1ee890', '#3f5fff'],
    'Primary': ['#1240c8', '#ee2a1e', '#fff6e0', '#ffcc00', '#2f7bff'],
    'Laser show': ['#0016ff', '#ff0040', '#ffffff', '#00ff48', '#ff00d4'],
    'Tropical': ['#ff2e63', '#08a88a', '#fff7cc', '#ffb400', '#7a28ff'],
  }],
  ['Quiet', {
    'Water lilies': ['#24466e', '#6488b0', '#f5f1e4', '#94c09c', '#cba0cf'],
    'Mother of pearl': ['#7d78c8', '#74c9d6', '#ffffff', '#f5b6de', '#bdf0cf'],
    'Morning fog': ['#3f4d5e', '#8296a8', '#f6f8fa', '#b9cbd6', '#d9c7b4'],
    'Dried flowers': ['#4a2f3e', '#a0707c', '#fff3ea', '#e0b1a0', '#8f9a72'],
    'First frost': ['#123c5c', '#4a9cc8', '#f6fdff', '#b0eeff', '#86aeff'],
    'Peach and sage': ['#54604c', '#94a888', '#fff6ea', '#ffc4a0', '#f29a7c'],
    'Lavender field': ['#3c3470', '#7d6cc0', '#fbf6ff', '#c4a8f0', '#e8d48c'],
  }],
];
export const PALETTES = Object.assign({}, ...LOOKS.map(q => q[1]));
export const INK = { ...Object.fromEntries(Object.keys(LOOKS[1][1]).map(n => [n, 'one'])), ...Object.fromEntries(Object.keys(LOOKS[2][1]).map(n => [n, 'two'])), 'Black, white and red': 'spot' };
export const groupOf = name => Math.max(0, LOOKS.findIndex(q => name in q[1]));
