// The cell is the character's position on the original artwork sheet.
export const CHARTS = [
  { name: 'Low Tide', stars: [
    { name: 'Pico Star', cell: 0, goal: 'Grow to 1.85 m.', gold: 30,
      tip: 'Start with cups. At 90 cm, aim for bags and coolers.',
      says: 'We sneezed and a star fell off. Make Us a small one.' },
    { name: 'Combo Comet', cell: 1, goal: 'Collect 45 items and chain 10 in one roll.', gold: 45,
      tip: 'Keep each gap under 2.15 seconds. Once you reach 10, you can break the chain and keep collecting.',
      says: 'Ten in a row! We shall string them into a comet.' },
    { name: 'Palm Moon', cell: 2, goal: 'Grow to 6 m.', gold: 70,
      tip: 'Head for a parking lot as you approach 3.60 m. Cars give you a big boost.',
      says: 'Our hammock needs a moon above it. A roomy one.' },
    { name: 'Motor Sun', cell: 3, goal: 'Roll up 4 parked cars.', gold: 80,
      tip: 'Reach 3.60 m, then follow the PARKED sign. Look for empty cars with the engine off.',
      says: 'Four parked cars, please. We shall pay the meter.' }
  ] },
  { name: 'After Dark', stars: [
    { name: 'Air Mail', cell: 5, goal: 'Pick up 12 items while dashing.', gold: 50, need: 2,
      tip: 'Line up several items and dash just before contact. You can spread the 12 pickups over multiple dashes.',
      says: 'Dash! Our post is nine hundred years late.' },
    { name: 'Neon Reef', cell: 6, goal: 'Collect 60 items of at least 30 different kinds.', gold: 65, need: 4, limit: 120,
      tip: 'Two cups give you two finds but only one kind. Look for a mix of items to fill both counters.',
      says: 'Thirty different treasures. We like a colourful reef.' },
    { name: 'Last Dance', cell: 7, goal: 'Grow to 5 km.', gold: 150, need: 5,
      tip: 'Reach 6 m on the street, then press V or D-pad up. Keep rolling in Model Coast until the city fits on the ball.',
      says: 'One last dance. Bring Us a whole city this time.' }
  ] }
];
// Size bands and their names, from the game.
export const BANDS = [[.1, 'Pocket change'], [.2, 'Lost and found'], [.4, 'Picnic'], [.8, 'Yard sale'], [1.6, 'Sidewalk'], [3.2, 'Boardwalk'], [6, 'Bay Drive'], [10, 'Cross town'], [16, 'Freight'], [24, 'Hangar'], [40, 'Departures'], [65, 'Old port'], [100, 'Downtown'], [160, 'Crossings'], [250, 'The Keys'], [400, 'Big coast'], [650, 'Skyline'], [1000, 'High water'], [2000, 'Stratosphere'], [5000, 'Lift off'], [12000, 'Low orbit'], [30000, 'Dark side'], [1e5, 'Far side'], [3.5e5, 'Eclipse'], [1.2e6, 'Last light'], [4e6, 'The heavens'], [1.6e7, '']];
