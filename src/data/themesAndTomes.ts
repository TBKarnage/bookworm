export interface ThemedTome {
  id: string;
  title: string;
  subtitle: string;
  spineColor: string;
  accentColor: string;
  icon: string;
  targetCount: number;
  words: string[];
}

export const THEMED_TOMES: ThemedTome[] = [
  {
    id: 'beasts',
    title: 'Book of Beasts',
    subtitle: 'Woodland & Wild Creatures',
    spineColor: '#2d6a4f',
    accentColor: '#95d5b2',
    icon: '🦊',
    targetCount: 8,
    words: [
      'BEAR', 'BEAVER', 'BADGER', 'BIRD', 'CAT', 'DEER', 'DOG', 'DUCK', 'EAGLE', 'FALCON',
      'FERRET', 'FISH', 'FOX', 'FROG', 'GOAT', 'HAWK', 'HERON', 'HORSE', 'HOUND', 'KOALA',
      'LAMB', 'LION', 'LIZARD', 'MOOSE', 'MOUSE', 'OTTER', 'OWL', 'PANDA', 'PONY', 'QUAIL',
      'RABBIT', 'RAVEN', 'ROBIN', 'SALMON', 'SEAL', 'SHARK', 'SHEEP', 'SNAIL', 'SNAKE',
      'SPIDER', 'SQUIRREL', 'SWAN', 'TIGER', 'TOAD', 'TROUT', 'TURTLE', 'WHALE', 'WOLF', 'WREN', 'ZEBRA',
    ],
  },
  {
    id: 'feasts',
    title: 'Book of Cozy Feasts',
    subtitle: 'Bakery & Kitchen Treats',
    spineColor: '#9e2a2b',
    accentColor: '#f4a261',
    icon: '🥧',
    targetCount: 8,
    words: [
      'APPLE', 'BACON', 'BAGEL', 'BEAN', 'BERRY', 'BREAD', 'BROTH', 'BUTTER', 'CAKE', 'CANDY',
      'CARROT', 'CHEESE', 'CHERRY', 'CIDER', 'COCOA', 'COOKIE', 'CORN', 'CREAM', 'CRUST', 'DONUT',
      'FEAST', 'FIG', 'FLOUR', 'FRUIT', 'FUDGE', 'GRAPE', 'GRAVY', 'HONEY', 'JAM', 'JELLY',
      'JUICE', 'LEMON', 'MANGO', 'MELON', 'MILK', 'MINT', 'MUFFIN', 'NUT', 'OAT', 'OLIVE',
      'ONION', 'PASTA', 'PEACH', 'PEAR', 'PECAN', 'PIE', 'PLUM', 'ROAST', 'SALAD', 'SAUCE',
      'SCONE', 'SOUP', 'SPICE', 'STEW', 'SUGAR', 'SYRUP', 'TART', 'TEA', 'TOAST', 'TREAT', 'WAFFLE',
    ],
  },
  {
    id: 'myth',
    title: 'Book of Myth & Magic',
    subtitle: 'Legends, Lore & Enchantments',
    spineColor: '#4a2574',
    accentColor: '#e0aaff',
    icon: '🐉',
    targetCount: 8,
    words: [
      'AMULET', 'ARCANE', 'ARMOR', 'BARD', 'BEAST', 'CASTLE', 'CHARM', 'CLOAK', 'CROWN', 'CRYSTAL',
      'DRAGON', 'DRUID', 'DWARF', 'ELF', 'FABLE', 'FAIRY', 'GENIE', 'GHOST', 'GIANT', 'GOBLIN',
      'GRAIL', 'GRIFFIN', 'HERO', 'KNIGHT', 'LANCE', 'LEGEND', 'LORE', 'MAGE', 'MAGIC', 'MYTH',
      'NYMPH', 'ORACLE', 'PEGASUS', 'PHOENIX', 'PIXIE', 'POTION', 'QUEST', 'REALM', 'RELIC', 'ROYAL',
      'RUNE', 'SCROLL', 'SHIELD', 'SIREN', 'SPELL', 'SPIRIT', 'SPRITE', 'STAFF', 'SWORD', 'THRONE',
      'TITAN', 'TOWER', 'TROLL', 'UNICORN', 'WAND', 'WIZARD', 'WYVERN',
    ],
  },
  {
    id: 'nature',
    title: 'Book of Skies & Grove',
    subtitle: 'Forests, Rivers & Starlight',
    spineColor: '#1d4e89',
    accentColor: '#90e0ef',
    icon: '🌿',
    targetCount: 8,
    words: [
      'ACORN', 'AURORA', 'BIRCH', 'BLOOM', 'BRANCH', 'BREEZE', 'BROOK', 'CANYON', 'CEDAR', 'CLIFF',
      'CLOUD', 'CLOVER', 'COMET', 'CORAL', 'CREEK', 'DAWN', 'DEW', 'DUSK', 'EARTH', 'FERN',
      'FIELD', 'FLAME', 'FLOWER', 'FOREST', 'FROST', 'GALAXY', 'GARDEN', 'GLADE', 'GROVE', 'HILL',
      'ISLAND', 'IVY', 'LAKE', 'LEAF', 'MAPLE', 'MARSH', 'MEADOW', 'MIST', 'MOON', 'MOSS',
      'OCEAN', 'ORBIT', 'PEBBLE', 'PETAL', 'PINE', 'PLANET', 'POND', 'QUARTZ', 'RAIN', 'REEF',
      'RIVER', 'ROCK', 'ROOT', 'ROSE', 'SEED', 'SHORE', 'SKY', 'SNOW', 'SOLAR', 'SPRING',
      'STAR', 'STONE', 'STORM', 'STREAM', 'SUN', 'SUNSET', 'THORN', 'TIDE', 'TREE', 'VALLEY',
      'VINE', 'WATER', 'WAVE', 'WILLOW', 'WIND', 'WOODS',
    ],
  },
  {
    id: 'scholar',
    title: 'Book of the Scholar',
    subtitle: 'Quills, Chapters & Lexicons',
    spineColor: '#7f4f24',
    accentColor: '#ffd166',
    icon: '📜',
    targetCount: 8,
    words: [
      'ALMANAC', 'ARCHIVE', 'ATLAS', 'AUTHOR', 'BALLAD', 'BOOK', 'CHAPTER', 'CLASSIC', 'CODEX', 'DESK',
      'DIARY', 'DRAFT', 'ESSAY', 'FOLIO', 'INDEX', 'INK', 'JOURNAL', 'LAMP', 'LATIN', 'LEARN',
      'LECTURE', 'LETTER', 'LEXICON', 'LIBRARY', 'LOGIC', 'MARGIN', 'MEMOIR', 'MUSEUM', 'NOTE', 'NOVEL',
      'PAGE', 'PAPER', 'PEN', 'PHRASE', 'POEM', 'POET', 'PRINT', 'PROSE', 'QUOTE', 'QUILL',
      'READ', 'READER', 'RHYME', 'RIDDLE', 'SCHOLAR', 'SCHOOL', 'SCRIBE', 'SCRIPT', 'SHELF', 'SONNET',
      'STORY', 'STUDY', 'TALE', 'TEXT', 'THEORY', 'THESIS', 'TITLE', 'TOME', 'TOPIC', 'VERSE',
      'VOLUME', 'WISDOM', 'WORD', 'WRITE', 'WRITER',
    ],
  },
];

export interface LexSkin {
  id: string;
  name: string;
  description: string;
  cost: number;
  bodyStart: string;
  bodyEnd: string;
  strokeColor: string;
  accessory: 'glasses' | 'wizard' | 'crown' | 'detective' | 'dragon';
}

export const LEX_SKINS: LexSkin[] = [
  {
    id: 'classic',
    name: 'Scholar Lex',
    description: 'Warm emerald bookworm with classic brass reading spectacles.',
    cost: 0,
    bodyStart: '#8be05e',
    bodyEnd: '#3d9926',
    strokeColor: '#1f5212',
    accessory: 'glasses',
  },
  {
    id: 'wizard',
    name: 'Archmage Lex',
    description: 'Starry indigo wizard hat & enchanted golden monocle.',
    cost: 80,
    bodyStart: '#6ee7b7',
    bodyEnd: '#0f766e',
    strokeColor: '#115e59',
    accessory: 'wizard',
  },
  {
    id: 'royal',
    name: 'Royal Laureate Lex',
    description: 'Jeweled sovereign crown & dapper crimson bow tie.',
    cost: 150,
    bodyStart: '#a3e635',
    bodyEnd: '#4d7c0f',
    strokeColor: '#365314',
    accessory: 'crown',
  },
  {
    id: 'detective',
    name: 'Sleuth Lex',
    description: 'Cozy plaid deerstalker cap & word-hunting monocle.',
    cost: 220,
    bodyStart: '#86efac',
    bodyEnd: '#15803d',
    strokeColor: '#14532d',
    accessory: 'detective',
  },
  {
    id: 'dragon',
    name: 'Golden Wyrm Lex',
    description: 'Mythic gilded dragon-bookworm with ruby horns.',
    cost: 320,
    bodyStart: '#fde047',
    bodyEnd: '#ca8a04',
    strokeColor: '#713f12',
    accessory: 'dragon',
  },
];

export interface BookshelfTheme {
  id: string;
  name: string;
  description: string;
  cost: number;
  bgOuter: string;
  woodPrimary: string;
  woodSecondary: string;
  woodBorder: string;
  brassAccent: string;
  boardWellBg: string;
}

export const BOOKSHELF_THEMES: BookshelfTheme[] = [
  {
    id: 'oak',
    name: 'Warm Oak Study',
    description: 'Honeyed walnut bookshelves, aged parchment & warm brass.',
    cost: 0,
    bgOuter: '#251409',
    woodPrimary: '#4a2a16',
    woodSecondary: '#361d0e',
    woodBorder: '#7c4d2b',
    brassAccent: '#e2b15c',
    boardWellBg: '#1e1007',
  },
  {
    id: 'observatory',
    name: 'Starlight Study',
    description: 'Deep midnight cedar with celestial brass & sapphire trim.',
    cost: 100,
    bgOuter: '#0d1626',
    woodPrimary: '#1b2b44',
    woodSecondary: '#121e31',
    woodBorder: '#3b5984',
    brassAccent: '#f3c669',
    boardWellBg: '#09101c',
  },
  {
    id: 'conservatory',
    name: 'Botanical Nook',
    description: 'Sunlit forest cypress shelves with sage & antique gold.',
    cost: 180,
    bgOuter: '#102118',
    woodPrimary: '#1f3d2c',
    woodSecondary: '#152b1f',
    woodBorder: '#437357',
    brassAccent: '#e8c468',
    boardWellBg: '#0b1811',
  },
  {
    id: 'archive',
    name: 'Velvet Archive',
    description: 'Grand crimson-mahogany cases with gilded library trim.',
    cost: 260,
    bgOuter: '#280d11',
    woodPrimary: '#4d1920',
    woodSecondary: '#361015',
    woodBorder: '#84343e',
    brassAccent: '#f4ca64',
    boardWellBg: '#1c080b',
  },
];

export const BONUS_WORDS_BY_TIER: Record<'early' | 'mid' | 'late', string[]> = {
  early: [
    'BOOK', 'PAGE', 'TALE', 'READ', 'STAR', 'GOLD', 'TREE', 'FIRE', 'WIND', 'RAIN',
    'SONG', 'BEAR', 'LION', 'WOLF', 'SHIP', 'KING', 'RING', 'TIME', 'MIND', 'WORD',
    'STORY', 'MAGIC', 'PLANT', 'STONE', 'WATER', 'LIGHT', 'SOUND', 'HEART', 'CROWN', 'DREAM',
  ],
  mid: [
    'DRAGON', 'CASTLE', 'FOREST', 'GARDEN', 'SILVER', 'PLANET', 'LEGEND', 'SCROLL', 'AUTHOR', 'READER',
    'KNIGHT', 'WIZARD', 'STREAM', 'WINTER', 'SUMMER', 'AUTUMN', 'SPRING', 'ISLAND', 'BRIDGE', 'CANDLE',
    'FLOWER', 'MASTER', 'TRAVEL', 'WONDER', 'SPIRIT', 'FRIEND', 'GOLDEN', 'BRIGHT', 'SHADOW', 'MARKET',
  ],
  late: [
    'LIBRARY', 'CHAPTER', 'HISTORY', 'MYSTERY', 'KINGDOM', 'LANTERN', 'JOURNEY', 'FORTUNE', 'MORNING', 'EVENING',
    'SCIENCE', 'PICTURE', 'CAPTAIN', 'DIAMOND', 'EMERALD', 'CRYSTAL', 'THUNDER', 'RAINBOW', 'HARVEST', 'SCHOLAR',
    'TREASURE', 'MOUNTAIN', 'NOTEBOOK', 'STARLIGHT',
  ],
};
