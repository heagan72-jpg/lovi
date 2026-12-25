/**
 * Lovi Daily Love & Long-Distance Quotes
 * Handpicked sweet, heartfelt, and cozy quotes that change automatically each day.
 */

export const DAILY_QUOTES = [
  {
    text: "a small place for a big kind of love",
    author: "Lovi"
  },
  {
    text: "Distance means so little when someone means so much.",
    author: "Tom McNeal"
  },
  {
    text: "I exist in two places, here and where you are.",
    author: "Margaret Atwood"
  },
  {
    text: "The best thing to hold onto in life is each other.",
    author: "Audrey Hepburn"
  },
  {
    text: "If you live to be a hundred, I want to live to be a hundred minus one day so I never have to live without you.",
    author: "A.A. Milne"
  },
  {
    text: "You are my favorite notification.",
    author: "Unknown"
  },
  {
    text: "In all the world, there is no heart for me like yours.",
    author: "Maya Angelou"
  },
  {
    text: "Distance gives us a reason to love harder.",
    author: "Unknown"
  },
  {
    text: "Whatever our souls are made of, his and mine are the same.",
    author: "Emily Brontë"
  },
  {
    text: "Home is wherever I'm with you.",
    author: "Edward Sharpe"
  },
  {
    text: "Even miles apart, we are looking at the exact same moon.",
    author: "Unknown"
  },
  {
    text: "You are worth every single mile between us.",
    author: "Lovi"
  },
  {
    text: "Loving you is the easiest and warmest thing in my life.",
    author: "Lovi"
  },
  {
    text: "My heart is, and always will be, yours.",
    author: "Jane Austen"
  },
  {
    text: "You are my today and all of my tomorrows.",
    author: "Leo Christopher"
  },
  {
    text: "Together is my absolute favorite place to be.",
    author: "Unknown"
  },
  {
    text: "If I had a flower for every time I thought of you, I could walk in my garden forever.",
    author: "Alfred Tennyson"
  },
  {
    text: "Counting down the days until 'goodnight' means turning off the lamp next to you.",
    author: "Lovi"
  },
  {
    text: "Close together or far apart, you are forever in my heart.",
    author: "Unknown"
  },
  {
    text: "You make the distance feel like just a tiny comma in our story.",
    author: "Lovi"
  },
  {
    text: "I carry your heart with me (I carry it in my heart).",
    author: "E.E. Cummings"
  },
  {
    text: "Every second away makes our next hug even sweeter.",
    author: "Lovi"
  },
  {
    text: "You are my blue sky on a cloudy day.",
    author: "Unknown"
  },
  {
    text: "Love will travel as far as you let it. It has no boundaries.",
    author: "Unknown"
  },
  {
    text: "One day soon, the distance between us will be zero.",
    author: "Lovi"
  },
  {
    text: "Distance is just a test to see how strong love can travel.",
    author: "Unknown"
  },
  {
    text: "You are my sun, my moon, and all of my stars.",
    author: "E.E. Cummings"
  },
  {
    text: "Miles cannot separate two hearts that have found their home.",
    author: "Unknown"
  },
  {
    text: "Everything I do, I do with you tucked in my heart.",
    author: "Lovi"
  },
  {
    text: "You are my quiet, peaceful place in a noisy world.",
    author: "Unknown"
  },
  {
    text: "True love isn't about being inseparable; it's being separated and nothing changes.",
    author: "Unknown"
  },
  {
    text: "Just one message from you brightens my entire world.",
    author: "Lovi"
  },
  {
    text: "A piece of my heart is always across the map with you.",
    author: "Lovi"
  },
  {
    text: "We may be miles apart, but our hearts share the same time zone.",
    author: "Unknown"
  },
  {
    text: "You are my favorite thought before falling asleep.",
    author: "Lovi"
  },
  {
    text: "No distance can ever dim the warmth we share.",
    author: "Lovi"
  },
  {
    text: "To love and be loved is to feel the sunshine from both sides.",
    author: "David Viscott"
  },
  {
    text: "You're that once-in-a-lifetime kind of person.",
    author: "Unknown"
  },
  {
    text: "Until I hold your hand again, I'll hold you close in my heart.",
    author: "Lovi"
  },
  {
    text: "You are the sweetest part of every single day.",
    author: "Lovi"
  },
  {
    text: "Two souls with but a single thought, two hearts that beat as one.",
    author: "John Keats"
  },
  {
    text: "You make ordinary moments feel like gentle magic.",
    author: "Lovi"
  },
  {
    text: "Our little love story is my absolute favorite.",
    author: "Lovi"
  },
  {
    text: "No matter where I go, I'm always on my way home to you.",
    author: "Lovi"
  },
  {
    text: "The best part of distance is how sweet our reunion will be.",
    author: "Lovi"
  },
  {
    text: "You are the poetry I never knew how to write.",
    author: "Unknown"
  },
  {
    text: "Always together, never apart. Maybe in distance, but never in heart.",
    author: "Unknown"
  },
  {
    text: "Every mile between us is proof of how deep we love.",
    author: "Lovi"
  },
  {
    text: "You are my person, today, tomorrow, and always.",
    author: "Lovi"
  },
  {
    text: "Hearing your voice turns any long day into a good one.",
    author: "Lovi"
  },
  {
    text: "Distance is temporary, but the love we build is forever.",
    author: "Lovi"
  },
  {
    text: "In a sea of people, my eyes will always search for you.",
    author: "Unknown"
  }
];

/**
 * Returns the deterministic quote for today.
 * Both partners on the same calendar day will see the exact same quote.
 */
export function getDailyQuote(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const dateKey = `${y}-${m}-${d}`;

  // Deterministic polynomial string hash
  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) {
    hash = (hash << 5) - hash + dateKey.charCodeAt(i);
    hash |= 0;
  }
  const index = Math.abs(hash) % DAILY_QUOTES.length;
  return {
    ...DAILY_QUOTES[index],
    index,
    dateKey
  };
}

/**
 * Helper to cycle to the next quote on click
 */
export function getQuoteByIndex(index) {
  const safeIdx = ((index % DAILY_QUOTES.length) + DAILY_QUOTES.length) % DAILY_QUOTES.length;
  return {
    ...DAILY_QUOTES[safeIdx],
    index: safeIdx
  };
}
