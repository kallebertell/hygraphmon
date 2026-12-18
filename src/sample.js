const samples = [
  [
    94,
    'gengar',
    'Ghost Poison',
    15,
    405,
    [60, 65, 60, 130, 75, 110],
    'Look down when the temperature drops. If your shadow is grinning back at you, Gengar has already found you.',
  ],
  [
    1,
    'bulbasaur',
    'Grass Poison',
    7,
    69,
    [45, 49, 49, 65, 65, 45],
    'Watch the bulb on its back in the early morning. Bulbasaur turns toward the light long before the forest floor warms up.',
  ],
  [
    6,
    'charizard',
    'Fire Flying',
    17,
    905,
    [78, 84, 78, 109, 85, 100],
    'Scan the ridgeline at dusk. The last bright point above the peaks may be the flame at the tip of a Charizard’s tail.',
  ],
  [
    9,
    'blastoise',
    'Water',
    16,
    855,
    [79, 83, 100, 85, 105, 78],
    'Look for twin grooves in the riverbank. Blastoise braces itself before firing both water cannons.',
  ],
  [
    25,
    'pikachu',
    'Electric',
    4,
    60,
    [35, 55, 40, 50, 50, 90],
    'Listen for a faint crackle in the grass. When several Pikachu gather, sparks jump between their cheeks.',
  ],
  [
    39,
    'jigglypuff',
    'Normal Fairy',
    5,
    55,
    [115, 45, 20, 45, 25, 20],
    'Carry earplugs. Several observers have recorded the opening notes of its song. None have managed the final verse.',
  ],
  [
    54,
    'psyduck',
    'Water',
    8,
    196,
    [50, 52, 48, 65, 50, 55],
    'A perfectly still pond is the best place to observe Psyduck. Watch for ripples moving against the wind.',
  ],
  [
    133,
    'eevee',
    'Normal',
    3,
    65,
    [55, 55, 50, 45, 65, 55],
    'Its ears turn independently toward the smallest sounds. Stay still and Eevee may decide to investigate.',
  ],
  [
    143,
    'snorlax',
    'Normal',
    21,
    4600,
    [160, 110, 65, 65, 110, 30],
    'Check the trail ahead before planning a long hike. A sleeping Snorlax can turn a short walk into an overnight expedition.',
  ],
  [
    149,
    'dragonite',
    'Dragon Flying',
    22,
    2100,
    [91, 134, 95, 100, 100, 80],
    'Sailors tell of a broad orange silhouette guiding lost vessels through fog. Watch the horizon after a storm.',
  ],
  [
    150,
    'mewtwo',
    'Psychic',
    20,
    1220,
    [106, 110, 90, 154, 90, 130],
    'Approach the cave in silence. Loose stones hovering above the ground are a good reason to turn back.',
  ],
  [
    151,
    'mew',
    'Psychic',
    4,
    40,
    [100, 100, 100, 100, 100, 100],
    'A pale pink reflection in the canopy may be all you see. Mew can vanish from sight in an instant.',
  ],
]

const stories = [
  [
    [94, 39],
    'after-dark',
    'The night shift in Lavender Town',
    'Mira Vale',
    'Fieldwork',
    'At dusk, our recorder picked up a lullaby. By the time we woke up, our shadows had moved.',
    'We marked the edge of each shadow with chalk and set a lantern beside the recorder. Jigglypuff began to sing just before eight. The next entry in my notebook is a long pencil line running off the page.\n\nAt midnight the lantern was still burning. Three shadows had stayed inside their outlines. The fourth was crouching beside the recorder, listening to the playback. When I stopped the tape, Gengar grinned.',
  ],
  [
    [1, 25, 133],
    'morning-light',
    'First light in Viridian Forest',
    'Ren Mori',
    'Observation',
    'A quiet patch of sun brings three very different visitors to the same clearing.',
    'Bulbasaur arrived first, settling with its bulb in the light and its nose in the shade. I had been looking for tracks. A patch of flattened grass turned out to be a better clue.\n\nEevee heard the Pikachu before I did. Its left ear swivelled toward the bracken a moment before the first crackle. Next time I’ll keep my eyes on those ears.',
  ],
  [
    [149, 9, 54],
    'fog-line',
    'A lighthouse with wings',
    'Ren Mori',
    'Fieldwork',
    'On the last ferry to Cinnabar, the fog closed in. Then something orange flew ahead of the bow.',
    'The captain cut the engines. We could hear a Blastoise surfacing somewhere to port and the dull thud of a loose rope against the mast. A Psyduck on the lower deck put both hands over its ears.\n\nThen a pair of small wings beat the fog into curls. Dragonite flew low enough for its tail to draw a line in the water. We followed that line for the last half mile into the harbour.',
  ],
  [
    [6, 143, 150, 151],
    'scale',
    'How tall is a rumour?',
    'Mira Vale',
    'Observation',
    'A tape measure, four silhouettes and a surprising result on the wall of the lab.',
    'I asked the students to draw a life-size Mew beside a Charizard. Almost everyone started at waist height. The mark for Mew belongs much lower, just forty centimetres from the floor.\n\nThe other surprise was at the top. Snorlax edged out Mewtwo by ten centimetres. We had to turn the paper sideways to fit the sleeping pose.',
  ],
]
const slugify = (name) => name.toLowerCase().replaceAll(' ', '-')
const rich = (text) => ({ text })
const titleCase = (name) => name[0].toUpperCase() + name.slice(1)
export const statNames = [
  'hp',
  'attack',
  'defense',
  'special-attack',
  'special-defense',
  'speed',
]
export function sampleData() {
  const pokemonProfiles = samples
    .map(([dexNumber, slug, types, height, weight, values, intro]) => ({
      dexNumber,
      slug,
      title: titleCase(slug),
      intro,
      pokemon: {
        id: dexNumber,
        name: slug,
        height,
        weight,
        types: types
          .split(' ')
          .map((name) => ({ type: { name: name.toLowerCase() } })),
        stats: values.map((base_stat, i) => ({
          base_stat,
          stat: { name: statNames[i] },
        })),
      },
    }))
    .sort((a, b) => a.dexNumber - b.dexNumber)
  const authors = [
    [
      'Mira Vale',
      'Mira records the sounds of Kanto after dark. Her kit includes a directional microphone and two alarm clocks.',
    ],
    [
      'Ren Mori',
      'Ren keeps a waterproof notebook on the ferries between Pallet Town and Cinnabar Island.',
    ],
  ].map(([title, text]) => ({ title, slug: slugify(title), bio: rich(text) }))
  const categories = ['Fieldwork', 'Observation'].map((title) => ({
    title,
    slug: slugify(title),
  }))
  const refs = (ids) => ids.map((dexNumber) => ({ dexNumber }))
  const articles = stories.map(
    ([ids, slug, title, author, category, intro, body]) => ({
      slug,
      title,
      intro,
      author: { slug: slugify(author) },
      category: categories.find((c) => c.title === category),
      body: rich(body),
      subjects: refs(ids),
    })
  )
  const collections = [
    [
      'After hours',
      'Watch the shadows as the streetlights come on.',
      [94, 39, 150, 151],
    ],
    [
      'Along the coast',
      'From the shallows of Route 21 to the open sea.',
      [9, 54, 149],
    ],
    [
      'Forest floor',
      'Listen for the rustle beneath the canopy.',
      [1, 25, 133, 143],
    ],
    [
      'Above the clouds',
      'Look for a flicker of orange on the horizon.',
      [6, 149],
    ],
  ].map(([title, intro, ids]) => ({
    title,
    slug: slugify(title),
    intro,
    members: refs(ids),
  }))
  const homepages = [
    {
      slug: 'kanto',
      title: 'Kanto',
      intro: 'Field guide',
      spotlight: { dexNumber: 94 },
      stories: articles.map(({ slug }) => ({ slug })),
      picks: collections.map(({ slug }) => ({ slug })),
    },
  ]
  return {
    pokemonProfiles,
    authors,
    categories,
    articles,
    collections,
    homepages,
  }
}
