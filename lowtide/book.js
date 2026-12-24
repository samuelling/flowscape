// Who can be met in the water: what it is called, how much light it brings, how long it gets in centimeters, the color it goes by, and what one has to do to be liked by it. Everybody reads this: the sea, the wall and the phones.
export const BOOK = {
  lantern: { name: 'Lanternfish', light: 1, cm: [8, 13], ink: '#5df5e6', likes: 'Comes to anything that glows.' },
  jelly: { name: 'Moon jelly', light: 2, cm: [18, 32], ink: '#c9b8ff', likes: 'Does not bite. Let the lure hang in its threads.' },
  seahorse: { name: 'Seahorse', light: 2, cm: [12, 21], ink: '#ffa64d', likes: 'Likes a lure that hardly moves.' },
  angel: { name: 'Sea angel', light: 2, cm: [4, 7], ink: '#ff8a52', likes: 'Follows a lure that is sinking.' },
  eel: { name: 'Ribbon eel', light: 3, cm: [70, 120], ink: '#ffe04a', likes: 'Lives under a ledge. Stop right in front of its door.' },
  cuttle: { name: 'Cuttlefish', light: 3, cm: [22, 40], ink: '#7dffc8', likes: 'Hunts a lure that moves sideways.' },
  octopus: { name: 'Octopus', light: 4, cm: [40, 85], ink: '#ff7a5c', likes: 'Picks up what lies on a ledge or on the ground.' },
  nautilus: { name: 'Nautilus', light: 4, cm: [15, 24], ink: '#ffd9a8', likes: 'Likes a lure that hangs still in open water.' },
  manta: { name: 'Little manta', light: 5, cm: [60, 110], ink: '#7fd8ff', likes: 'Chases a lure on its way up.' },
  dragon: { name: 'Leafy sea dragon', light: 5, cm: [24, 38], ink: '#d9e84a', likes: 'Very shy. Do not move at all.' },
  angler: { name: 'Anglerfish', light: 6, cm: [20, 45], ink: '#86ffd0', likes: 'Waits in the dark. It has a lure of its own.' },
  oar: { name: 'The Tidekeeper', light: 12, cm: [700, 1100], ink: '#ff5a66', likes: 'Comes once, when the water is low. Reel together.' },
};
export const NAMES = Object.keys(BOOK);
// everybody in a boat has a light of their own
export const CREW = [['Ember', [1, .46, .16], '#ff9a4a'], ['Moon', [.55, .75, 1], '#a9c8ff'], ['Fern', [.35, 1, .50], '#74f29a'], ['Rose', [1, .30, .55], '#ff7aa6'], ['Honey', [1, .80, .22], '#ffdb63'], ['Violet', [.66, .42, 1], '#b996ff']];
