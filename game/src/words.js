// WORDROP word list: plain common English words, lengths 3 to 8, grouped by
// length so the game can grow the target word as the player clears words.
// No names, no brands, nothing borrowed: every word here is everyday English.

export const WORDS_BY_LENGTH = {
  3: [
    'CAT', 'DOG', 'SUN', 'RUN', 'SKY', 'SEA', 'MAP', 'TOP', 'FUN', 'BIG',
    'RED', 'HOT', 'ICE', 'EGG', 'ANT', 'BEE', 'FOX', 'OWL', 'PIG', 'COW',
    'HEN', 'BAT', 'BUS', 'CUP', 'HAT',
  ],
  4: [
    'WORD', 'GAME', 'PLAY', 'STAR', 'MOON', 'RAIN', 'WIND', 'FIRE', 'BOOK',
    'BALL', 'FISH', 'BIRD', 'CAKE', 'MILK', 'SONG', 'JUMP', 'KICK', 'LION',
    'BEAR', 'WOLF', 'FROG', 'DUCK', 'LAMP', 'DOOR', 'KING', 'TREE', 'ROCK',
    'SAND', 'GOLD', 'ROSE', 'LEAF', 'SNOW',
  ],
  5: [
    'APPLE', 'GRAPE', 'LEMON', 'BERRY', 'PEACH', 'MANGO', 'MELON', 'OCEAN',
    'RIVER', 'CLOUD', 'STORM', 'LIGHT', 'NIGHT', 'DREAM', 'MAGIC', 'MUSIC',
    'PIANO', 'DANCE', 'HEART', 'SMILE', 'LAUGH', 'BRAVE', 'QUICK', 'HAPPY',
    'SUNNY', 'GUITAR', 'TIGER', 'HORSE', 'SNAKE', 'EAGLE', 'ROBOT', 'CANDY',
    'PIZZA', 'PASTA', 'BREAD', 'HONEY',
  ],
  6: [
    'PLANET', 'ROCKET', 'GARDEN', 'CASTLE', 'BRIDGE', 'BANANA', 'ORANGE',
    'PURPLE', 'GOLDEN', 'SILVER', 'LETTER', 'PUZZLE', 'BASKET', 'MARKET',
    'WINTER', 'SUMMER', 'SPRING', 'JUNGLE', 'DESERT', 'ISLAND', 'HARBOR',
    'SAILOR', 'PIRATE', 'DRAGON', 'WIZARD', 'KNIGHT', 'TURTLE', 'MONKEY',
    'RABBIT', 'BUTTER',
  ],
  7: [
    'RAINBOW', 'SUNRISE', 'SUNSET', 'MYSTERY', 'JOURNEY', 'LANTERN',
    'DIAMOND', 'VOLCANO', 'PENGUIN', 'DOLPHIN', 'GIRAFFE', 'LEOPARD',
    'COCONUT', 'POPCORN', 'FIREFLY', 'BALLOON', 'CAMPING', 'FISHING',
    'CHEESE', 'FLOWER',
  ],
  8: [
    'STARDUST', 'MOONBEAM', 'LADYBUGS', 'TREASURE', 'SUNSHINE', 'RAINFALL',
    'STARFISH', 'MOUNTAIN', 'FIREWORK', 'BACKPACK', 'NOTEBOOK', 'KEYBOARD',
    'SANDWICH', 'SNOWBALL', 'SEASHORE', 'BLUEBIRD',
  ],
};

/** Every word in the list, flat, for the self-test and for counting. */
export const ALL_WORDS = Object.values(WORDS_BY_LENGTH).flat();

/** Pick a random word of `length`, never the one just played. */
export function pickWord(random, length, avoid) {
  const pool = WORDS_BY_LENGTH[length] || WORDS_BY_LENGTH[5];
  let word = pool[Math.floor(random() * pool.length)];
  let guard = 0;
  while (word === avoid && guard < 10) {
    word = pool[Math.floor(random() * pool.length)];
    guard += 1;
  }
  return word;
}
