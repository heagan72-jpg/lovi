// Reads what a song is about: the world its video is set in, that world's light and colours, and the scene for every line.
const w = (s) => new RegExp(`\\b(${s})\\b`, 'gi');

// Each world: words that lead to it, the places it is filmed in, the light at the start and end of the song, and three colour sets chosen for it.
// Light: 0 noon, 0.33 golden hour, 0.66 dusk, 1 night.
// Colours run from dark to light: shadow, sky above, sky at the horizon, two accents, brightest.
export const WORLDS = {
  sunset: { words: w('sun|sunshine|sunlight|sunrise|sunset|golden|gold|summer|glow|glowing|horizon|honey|matahari|senja'),
    films: ['sea', 'meadow', 'clouds', 'dunes', 'window', 'lanterns'], hours: [0.24, 0.62],
    colours: ['2a1426 7a2e4a f08a4b ffc857 f25f5c fff1d0', '2b1d1a b5532a f7b267 ffe08a d94f30 fff4dc', '241a3a 6b3f7c f59e7b ffd27d ee6c8a fff0de'] },
  city: { words: w('city|cities|street|streets|town|downtown|new york|london|paris|tokyo|manhattan|brooklyn|neon|traffic|corner|building|buildings|(?:city|street|blinding|bright) lights|(?:las )?vegas|skyline|kota'),
    films: ['street', 'skyline', 'rain', 'window', 'vinyl', 'drive'], hours: [0.62, 1],
    colours: ['0e1224 1d2a52 b0567c ffb454 5ab8d6 ffeccc', '101820 24405a 7a8fb0 ffcf5c f26b5b f6f0e0', '150f22 3a2257 c4557a ffc371 8a9fe0 ffeede'] },
  sea: { words: w('sea|ocean|oceans|waves?|shore|beach|island|sail|sailing|boats?|ship|swim|swimming|drown|drowning|tide|river|lake|deep (?:sea|blue|water)|water|laut|ombak|pantai'),
    films: ['sea', 'under', 'clouds', 'stars', 'lanterns', 'marbles'], hours: [0.12, 0.5],
    colours: ['06202e 0f5068 4fa3a5 ff9f6b 9fe0d8 f2fbf4', '0a1a33 1b4a7a 6fb1d0 ffd08a e8785a f4f8f6', '0d2a2c 1d6a66 8fcdb0 ff8f70 f7d488 f7fbef'] },
  space: { words: w('space|stars?|starlight|moon|moonlight|planets?|galaxy|universe|rocket|astronaut|orbit|gravity|mars|venus|saturn|infinity|bintang|bulan|angkasa'),
    films: ['stars', 'earth', 'moon', 'clouds', 'lanterns', 'dunes'], hours: [0.8, 1],
    colours: ['080818 1c1b4b 5b3f8c ffd166 8ec5ff f4f0ff', '070d1d 12305a 3f6f9e ffb38a b7a6ff eef6ff', '0d0716 3a1550 8f4580 ffcf70 9ab8f0 fff0f6'] },
  toys: { words: w('friend|friends|friendship|toys?|kids?|child|children|childhood|play|playing|pretend|buddy|pal|kawan|teman|sahabat|kecil'),
    films: ['marbles', 'meadow', 'clouds', 'lanterns', 'fireworks', 'window'], hours: [0.05, 0.38],
    colours: ['16324f 3f86c4 9ed2ef ffcb3d e5503d fffbee', '1f3a4d 4fa4b8 c3e6dd ff8a4c f9d64a fffaf0', '2a2a55 5c78c9 b9cdf4 ffd04a ee6055 fffdf2'] },
  home: { words: w('home|house|room|kitchen|couch|sofa|door|doors|bed|bedroom|pillow|blanket|stay|apartment|floor|walls?|rumah|pulang|bilik|kamar'),
    films: ['window', 'coffee', 'candle', 'rain', 'vinyl', 'snow'], hours: [0.3, 1],
    colours: ['2b1a18 6e3f36 d99a6c ffd08a 7fa99b fff3e0', '1f2430 4a5468 c9a58a ffc27a b5544a fbf2e6', '2a2118 71603f d8bd86 e7804f 6d8f7a fff6e2'] },
  dance: { words: w('dance|dances|dancing|danced|dancefloor|disco|party|club|move|moves|groove|rhythm|waltz|menari|joget|pesta'),
    films: ['mirror', 'stage', 'fireworks', 'street', 'vinyl', 'skyline'], hours: [0.85, 1],
    colours: ['170a2b 48167a c23a92 ffd23f 4fc3e0 fff0fa', '0d0d22 26218a 7a4fe0 ff6fa8 6fd8e8 f4f2ff', '200a1c 8a1454 f2605f ffc53d ff9fc0 fff2e6'] },
  road: { words: w('drive|drives|driving|drove|car|cars|road|roads|highway|ride|riding|wheels?|headlights?|miles|motorway|truck|jalan|mobil'),
    films: ['drive', 'dunes', 'skyline', 'train', 'peaks', 'street'], hours: [0.2, 0.95],
    colours: ['23130f 7d3422 e88d4f ffd27a 4f9aa8 fff1da', '141a2a 33477a e3836b ffcf77 e2523f fdf0e0', '2a1a12 a3562c efbe7b f6dc8f 3f8f96 fff5df'] },
  garden: { words: w('flowers?|roses?|bloom|blooming|garden|petals?|spring|butterfl(?:y|ies)|daisy|lavender|sunflowers?|lily|bees?|bunga|mawar|taman'),
    films: ['flowers', 'meadow', 'forest', 'window', 'clouds', 'coffee'], hours: [0.08, 0.36],
    colours: ['16291f 3c6b4b b7cf9a f28ba0 ffd56b fffbea', '2a1c33 7a5a94 e8b6c8 f7d36a 8bbf8a fff6f4', '1d3030 4a8a80 d4e4b8 ee6f7c f6b95a fdfbe8'] },
  rain: { words: w('rain|raining|rainy|storm|stormy|thunder|umbrella|puddles?|clouds?|cloudy|grey|gray|tears?|cry|crying|cried|hujan|menangis|air mata'),
    films: ['rain', 'street', 'sea', 'forest', 'train', 'candle'], hours: [0.45, 1],
    colours: ['0f1820 2c4252 7c95a2 f3b562 9cc7d8 eef4f4', '14161f 383f57 8a8ca6 e98a6d a9bfe0 f0f0f4', '101c1e 2b4a4c 86a39a f0c36d c86b5a eff4ec'] },
  winter: { words: w('snow|snowing|snowm[ae]n|snowflakes?|snowy|winter|cold|ice|frozen|christmas|december|january|santa|mistletoe|sweater|salju|dingin'),
    films: ['snow', 'peaks', 'candle', 'window', 'train', 'coffee'], hours: [0.3, 1],
    colours: ['14233a 43658c bcd3e4 ffd98a e5605d ffffff', '1c2440 5a6aa0 d3d6ee f6b26d 8fb8d8 fdfdff', '12302e 2f6a5e b9d8cc f6d27a d8464c fbfffb'] },
  cafe: { words: w('coffee|tea|wine|drinks?|drinking|drunk|bar|cafe|café|champagne|cup|glass|table|cigarettes?|lipstick|kopi|teh'),
    films: ['coffee', 'rain', 'vinyl', 'street', 'candle', 'window'], hours: [0.3, 1],
    colours: ['21130d 5a3422 b97a4a ffcf87 8fae8a fff2dc', '1b1420 54304a b86a62 ffc46b d9a5b0 fff0e4', '14201d 2f4f45 a5875a f6c667 c7573c fbf3de'] },
  sky: { words: w('sky|skies|fly|flying|flew|wings?|angels?|heaven|cloud nine|rainbows?|pelangi|birds?|feathers?|floating|balloons?|fall|falling|gravity|high|higher|langit|terbang|malaikat|syurga|surga'),
    films: ['clouds', 'lanterns', 'peaks', 'meadow', 'earth', 'stars'], hours: [0.1, 0.55],
    colours: ['1b3a63 4f8fd0 bfe0f5 ffd36e ff8f8a ffffff', '3a2c5e 8a76c0 f5c3cf ffe08f 7fb8e8 fffafc', '17405a 3fa0b8 cfeee2 ffb36b f27a7a fffff6'] },
  journey: { words: w('goodbye|leaving|train|station|airport|plane|flight|ticket|suitcase|distance|far|away|apart|miss|missing|without|alone|lonely|gone|jauh|rindu|pergi|sendiri|berpisah'),
    films: ['train', 'rain', 'skyline', 'sea', 'drive', 'window'], hours: [0.3, 0.9],
    colours: ['131a2b 354a6e b08a8c f6b56a 8fb3cf f4efe6', '1d1726 554468 c88d86 ffcb80 7fa5b8 f8efe8', '10211f 2f5556 9db09a eda35a c25a48 f3f2e4'] },
  castle: { words: w('king|kings|queens?|royals?|royalty|crown|prince|princess|castle|kingdom|throne|knight|dragon|fairy ?tales?|once upon|magic|magical|spell|enchanted|story|stories|juliet|romeo|cerita|raja|ratu|puteri'),
    films: ['arches', 'forest', 'candle', 'peaks', 'stars', 'lanterns'], hours: [0.28, 1],
    colours: ['1a1238 4a3a8c c58ab8 ffd36b 7cb4d6 fff6e8', '102a43 2f6690 a7c5d8 f4c95d c8553d fdf8ea', '241433 6d3f7f e7a58f ffd97a a9a0d8 fff5ee'] },
  wedding: { words: w('marry|married|wedding|bride|groom|ring|rings|vows?|altar|church|aisle|wife|husband|forever|lover|promise|kahwin|nikah|janji|selamanya'),
    films: ['rings', 'flowers', 'arches', 'candle', 'lanterns', 'clouds'], hours: [0.22, 0.6],
    colours: ['3a1f2c a8667a f5cdc5 e9b44c 8fa98f fffaf4', '2d2a3e 7d7aa0 ead3dc e3b565 f29c9c fffafa', '2b3328 7d9074 f0e2cc e8a07d e8c15f fffdf5'] },
  fire: { words: w('fire|fires|burn|burning|burns|flames?|spark|sparks|ashes|smoke|match|heat|candles?|fireworks?|api|bakar|terbakar'),
    films: ['fire', 'candle', 'fireworks', 'lanterns', 'dunes', 'stars'], hours: [0.6, 1],
    colours: ['1a0a0a 5c1a16 d9481c ffb52e ff7a3c fff0cc', '120d1a 3d1b3e c23a3a ffc145 ff7f50 ffeccf', '17100c 4d2a18 c96a28 ffd05c e23d28 fff2d6'] },
  woods: { words: w('trees?|woods|forest|leaves|leaf|autumn|mountains?|hills?|wild|wolf|wolves|river|cabin|folk|hutan|gunung|daun'),
    films: ['forest', 'peaks', 'fire', 'meadow', 'stars', 'train'], hours: [0.2, 0.9],
    colours: ['14201a 35523f a5a56a e8923a d4573a f8f2da', '23170f 6a4424 c98f4a f0c052 7d9a5e fbf1da', '0f2326 28545a 8fb3a0 f2a65a c7684a f1f6e8'] },
  stage: { words: w('sing|sings|singing|sang|song|songs|melody|music|guitar|piano|radio|record|band|microphone|chorus|lagu|nyanyi|gitar'),
    films: ['stage', 'vinyl', 'mirror', 'street', 'candle', 'skyline'], hours: [0.8, 1],
    colours: ['190b12 5a1730 b5384a ffcc66 f08a5d fff1df', '0f0f1e 2c2a5e 8d4a9c ffd27a 8fb0e8 f7f0ff', '1c120c 6b3a1e c98146 ffdf9a b8433a fff4e0'] }
};
// When the words give little away, the kind of music does
const LEANS = [[/jazz|soul|blues|vocal/i, ['cafe', 'stage']], [/r&b/i, ['city', 'home']], [/dance|electronic|house|k-pop|disco/i, ['dance', 'city']], [/hip-hop|rap/i, ['city', 'road']], [/rock|alternative|metal|punk|indie/i, ['road', 'stage']], [/country|folk/i, ['woods', 'road']], [/singer|acoustic/i, ['home', 'garden']], [/soundtrack|children|anime|disney|musical/i, ['castle', 'toys']], [/classical|ambient|new age|instrumental/i, ['sea', 'space']]];

// What a song feels like. `told`: how people who write about the song put it. `sung`: how the song itself says it.
// `worlds` are the places that suit the feeling, best first; `never` are the ones that would say the opposite.
const JOYFUL = ['dance', 'toys', 'wedding', 'garden', 'sunset'];
export const FEELS = {
  heartbreak: { sad: true, worlds: ['rain', 'journey', 'city', 'cafe'], never: JOYFUL,
    told: w('break-?ups?|broken[- ]heart\\w*|heartbr\\w+|heartache|ex-?(?:boyfriend|girlfriend|lover|partner|wife|husband)|former (?:lover|partner|boyfriend|girlfriend)|failed relationship|end of (?:a|the|their|her|his) (?:relationship|romance)|separation|regret\\w*|los(?:t|ing|s of) (?:his|her|their|a) (?:girlfriend|boyfriend|lover|love|partner)|moving on|moved on|divorce|lost love|losing (?:a lover|someone)|toxic|patah hati|putus|mantan|perpisahan|penyesalan'),
    sung: w("goodbye|broke my heart|break my heart|broken heart|without you|you left|you're gone|left me|should have|should've|used to love|someone else|another man|her man|over you|(?:let|letting) (?:you|her|him) go|cry|crying|tears?|hurts?|pain|lonely|sorry|regret|wish i (?:were|was)|lost you|menangis|air mata|sakit|kecewa|kehilangan|tinggalkan|patah|luka|berpisah|selamat tinggal|sial|mengapa") },
  longing: { sad: true, worlds: ['journey', 'winter', 'sea', 'rain'], never: ['dance', 'wedding', 'toys'],
    told: w('longing|long(?:s|ed)? for|long-?distance|yearn\\w*|missing (?:someone|a|his|her|their)|misses|being apart|separated|homesick\\w*|nostalgi\\w+ for|reuni\\w+|rekindl\\w+|absence|rindu|kerinduan|jarak jauh|merindukan'),
    sung: w("miss you|missing you|wish you were|so far|far away|miles|distance|come back|come home|see you again|wait for you|waiting for you|when i see you|rindu|jauh|menunggu|kembali|pulang") },
  grief: { sad: true, worlds: ['sky', 'rain', 'journey', 'sea'], never: ['dance', 'toys', 'wedding', 'cafe', 'city'],
    told: w('grief|griev\\w+|mourn\\w*|(?:his|her|their) (?:late|dead|deceased)|passed away|death of|died|dies|funeral|terminal\\w*|suicid\\w+|meninggal|duka|kematian'),
    sung: w('heaven|funeral|grave|rest in peace|passed away|angels?|surga') },
  inLove: { worlds: ['garden', 'sunset', 'cafe', 'sky'], never: ['rain', 'journey'],
    told: w('love songs?|unrequited|falling in love|fall(?:s|en)? in love|fell in love|in love with|infatuat\\w+|crush|romantic|romance|affection|attraction|new relationship|adoration|girlfriend|boyfriend|jatuh cinta|kekasih|romantis|asmara'),
    sung: w("i love you|love you|falling for|in love|kiss|beautiful|your eyes|your smile|my baby|darling|sweet|perfect|butterflies|adore|\\w*cinta\\w*|sayang\\w*|kasih|matamu|i'm yours|indah\\w*|cantik|senyum\\w*|sempurna|pyaa?r|ishq|mohabbat|aashiqui|dil|amor|te quiero") },
  devotion: { worlds: ['wedding', 'garden', 'home', 'sunset'], never: ['rain', 'journey', 'city'],
    told: w('devotion|devoted|commitment|marriage|marry|married|weddings?|proposal|propos(?:e|es|ing)|vows?|lifelong|everlasting|(?:his|her|their) (?:wife|husband|fianc[ée]e?)|unconditional|pernikahan|menikah|istri|istrinya|suami|melamar|setia'),
    sung: w("marry|forever|rest of my life|grow old|i do|i vow|my wife|always be|until i die|till i die|end of time|never leave|all of me|selamanya|menikah|pinang|meminang|akad|ijab|pelaminan|setia|selalu|menua|hidup bersama") },
  party: { worlds: ['dance', 'city', 'fire', 'stage'], never: ['rain', 'winter', 'woods', 'home'],
    told: w('danc(?:e|ing) ?(?:floor|song|track|anthem|the night)|party|partying|nightlife|clubs?|clubbing|upbeat|feel-?good|celebrat\\w+|swagger|self-?confiden\\w+|braggadoc\\w+|flirt\\w*|seductive|good time|joy|pesta|menari'),
    sung: w("party|dance|dancing|dj|club|shake|bass|turn it up|get up|hands up|all night|tonight|funk|boogie|let's go|pesta|joget") },
  freedom: { worlds: ['sky', 'road', 'woods', 'fire'], never: ['cafe', 'wedding', 'home'],
    told: w('freedom|liberat\\w+|empower\\w*|self-?(?:accept|empower|worth|discover|belief)\\w*|independen\\w+|escap\\w+|break(?:ing|s)? free|inner strength|embrac\\w+|abandon\\w* (?:her|his) fear|kebebasan|bebas'),
    sung: w("free|run away|get away|escape|leave town|fly|wild|let it go|never back|no limits|bebas|terbang") },
  comfort: { worlds: ['home', 'toys', 'woods', 'sunset'], never: ['dance', 'city', 'rain'],
    told: w("friendship|friends|support\\w*|comfort\\w*|consol\\w+|loyal\\w*|reassur\\w+|help(?:s|ing)? (?:someone|a|each)|be there for|solace|heal(?:s|ing)|persahabatan|sahabat|teman"),
    sung: w("friends?|count on me|lean on me|stand by (?:me|you)|i'll be there|by your side|you're not alone|it's okay|be alright|help you|fix you|here for you|teman|sahabat|tenang|baik-baik") },
  memory: { worlds: ['road', 'home', 'sunset', 'woods'], never: ['dance', 'space'],
    told: w('nostalgi\\w+|memor(?:y|ies)|childhood|youth|growing up|grow up|coming[- ]of[- ]age|passage of time|passing of time|looking back|reminisc\\w+|adolescen\\w+|the past|hometown|kenangan|masa lalu|masa kecil|nostalgia'),
    sung: w("remember|memories|when we were|used to|back then|years ago|photograph|old days|childhood|growing up|young|ingat|kenangan|dulu") },
  hope: { worlds: ['sunset', 'sky', 'space', 'sea'], never: ['rain', 'city'],
    told: w('hope|hopeful\\w*|optimis\\w+|persever\\w+|overcom\\w+|inspirational|uplifting|motivat\\w+|new beginnings?|end of (?:winter|a (?:long|dark))|faith|gratitude|thank\\w*|harapan|semangat|bersyukur|terima kasih'),
    sung: w("hope|believe|it's all right|hold on|brighter|tomorrow|new day|rise up|you can|shine|better days|harapan|percaya|esok|terima kasih") },
  anger: { sad: true, worlds: ['fire', 'city', 'rain', 'stage'], never: [...JOYFUL, 'cafe', 'home', 'sea', 'sky', 'space'],
    told: w('anger|angry|reveng\\w+|vengean\\w+|vengeful|betray\\w*|scorned|bitter\\w*|rage|furious|spite|cheat(?:ed|ing|er|s)?|unfaithful|infidelity|jealous\\w*|amarah|marah|dikhianati|pengkhianatan|selingkuh'),
    sung: w("hate|liar|lied|lies|to blame|blame|bad name|jealous\\w*|poison|hell|enemy|bullets?|loaded gun|sick|revenge|cheated|betray\\w*|regret it|wish you never|had it all|played it|burn|benci|bohong|dusta") }
};

// What a line says, and the picture that shows it. First match wins, so the exact ones come first
const PICTURES = [
  [/\b(never|don'?t|won'?t|not gonna|jangan)\b[^,]{0,18}\b(leave|go|let (you|me) go|say goodbye|pergi)\b/i, ['stars', 'clouds', 'forest']],
  [/\b(marry|married|wedding|bride|vows?|rings?|kahwin|nikah)\b/i, ['rings', 'flowers', 'arches']],
  [/\b(lost|darkness|dark|find me|guide|rescue|save me|gelap|hilang)\b/i, ['candle', 'lanterns', 'sea', 'forest']],
  [/\b(broken|break(s|ing)?|broke|crack\w*|heal\w*|mend|fix|scars?|hurts?|pain|luka|patah)\b/i, ['rain', 'candle', 'street']],
  [/\b(kiss(es|ed|ing)?|lips|cium)\b/i, ['rings', 'candle', 'flowers']],
  [/\b(phone|call(ed|ing|s)?|text(ed)?|dial|voicemail|messages?|hello|telefon)\b/i, ['street', 'skyline', 'rain']],
  [/\b(miss(ed|ing)?|apart|distance|miles|far( away)?|across the (sea|ocean|world)|rindu|jauh)\b/i, ['train', 'sea', 'earth', 'rain']],
  [/\b(goodbye|leav(e|es|ing)|left|gone|fade\w*|away|pergi|berpisah)\b/i, ['train', 'clouds', 'sea', 'drive']],
  [/\b(cry(ing)?|cried|tears?|weep\w*|rain\w*|menangis|sedih|hujan)\b/i, ['rain', 'street', 'sea']],
  [/\b(photos?|pictures?|remember|memor(y|ies)|forget|frame|used to|kenangan|ingat|lupa)\b/i, ['window', 'coffee', 'snow', 'meadow']],
  [/\b(danc\w+|groove|party|disco|spin\w*|sway\w*|waltz|menari|joget)\b/i, ['mirror', 'stage', 'fireworks']],
  [/\b(driv(e|es|ing)|drove|cars?|highway|ride|headlights?|road)\b/i, ['drive', 'street', 'dunes']],
  [/\b(fall(s|ing|en)?|fell|jatuh)\b/i, ['clouds', 'sea', 'snow']],
  [/\b(fly(ing)?|flew|wings?|free|kite|terbang|bebas)\b/i, ['clouds', 'peaks', 'earth']],
  [/\b(high(er)?|climb\w*|rise|reach|stairs?|heaven|top|tinggi)\b/i, ['peaks', 'clouds', 'arches']],
  [/\b(sleep(ing)?|asleep|dream(s|ing)?|pillow|lullaby|bed|tidur|mimpi)\b/i, ['stars', 'window', 'lanterns']],
  [/\b(sing(s|ing)?|sang|songs?|melody|music|guitar|radio|lagu|nyanyi)\b/i, ['vinyl', 'stage', 'window']],
  [/\b(letters?|write|writing|wrote|written|paper|surat|tulis)\b/i, ['candle', 'window', 'coffee']],
  [/\b(drinks?|wine|coffee|tea|dinner|breakfast|kopi)\b/i, ['coffee', 'candle', 'rain']],
  [/\b(kings?|queens?|crown|throne|games?|play(ing|ed)?|win|lose|raja|ratu)\b/i, ['arches', 'marbles', 'candle']],
  [/\b(stars?|starlight|wish\w*|bintang)\b/i, ['stars', 'lanterns', 'moon']],
  [/\b(moon\w*|midnight|night|malam|bulan)\b/i, ['moon', 'stars', 'skyline', 'sea']],
  [/\b(sun\w*|golden|gold|morning|day(light)?|bright(er)?|pagi|matahari)\b/i, ['meadow', 'dunes', 'sea', 'window']],
  [/\b(light|lights|glow\w*|shine|shining|cahaya)\b/i, ['lanterns', 'candle', 'fireworks', 'window']],
  [/\b(world|earth|universe|planets?|dunia)\b/i, ['earth', 'stars', 'clouds']],
  [/\b(sea|ocean|waves?|deep(er)?|drown\w*|swim\w*|water|river|laut)\b/i, ['under', 'sea', 'lanterns']],
  [/\b(fires?|burn\w*|flames?|sparks?|heat|candles?|api)\b/i, ['fire', 'candle', 'fireworks']],
  [/\b(snow\w*|winter|cold|ice|christmas|december|salju|dingin)\b/i, ['snow', 'peaks', 'candle']],
  [/\b(flowers?|roses?|bloom\w*|grow\w*|garden|spring|bunga|mawar)\b/i, ['flowers', 'meadow', 'forest']],
  // From here on the words are too common to lead the video away from its own world
  [/\b(eyes?|look(s|ing)?|stare|staring|see|saw|seen|watch\w*|mata|lihat)\b/i, ['window', 'earth', 'stars', 'moon']],
  [/\b(home|house|doors?|rooms?|stay|come back|come over|rumah|pulang)\b/i, ['window', 'coffee', 'snow', 'candle']],
  [/\b(time|clock|hours?|minutes?|wait\w*|until|years?|slow(ly)?|late|waktu|tunggu)\b/i, ['train', 'dunes', 'window', 'vinyl']],
  [/\b(alone|lonely|empty|nobody|no one|without|silence|sendiri)\b/i, ['dunes', 'stars', 'train', 'rain']],
  [/\b(walk\w*|steps?|follow\w*|run\w*|ran|way|jalan|lari)\b/i, ['forest', 'drive', 'arches', 'snow']],
  [/\b(alive|crazy|wild|young|happy|laugh\w*|celebrat\w*|smil\w+|gila|bahagia|senyum)\b/i, ['fireworks', 'flowers', 'meadow', 'marbles']],
  [/\b(found|perfect|together|belong|complete|made for|friends?|you and (me|i)|us|bersama|kawan|teman)\b/i, ['lanterns', 'rings', 'marbles', 'coffee']],
  [/\b(hold\w*|arms?|hands?|touch\w*|close(r)?|peluk|tangan)\b/i, ['rings', 'coffee', 'candle', 'flowers']],
  [/\b(say|said|tell|told|talk\w*|words?|ask|whisper\w*|kata|cakap)\b/i, ['coffee', 'street', 'rain', 'window']],
  [/\b(hearts?|heartbeat|breath\w*|hati|jantung)\b/i, ['fire', 'candle', 'mirror', 'under']],
  [/\b(love\w*|loving|baby|darling|forever|always|cinta|sayang|selamanya)\b/i, ['flowers', 'rings', 'lanterns', 'sea', 'candle', 'meadow']]
];

// Colours a line asks for itself, for as long as it is on screen
const TONES = [
  [/\b(dark(ness)?|black|shadows?|midnight|night|gelap|malam|hitam)\b/i, '05070f 101a38 2f4270 ffd27a 8aa4dc f3f0e4'],
  [/\b(golden|gold|sun(shine|light|rise|set|ny)?|yellow|honey|emas|matahari)\b/i, '2b1d1a b5532a f7b267 ffe08a e0653a fff4dc'],
  [/\b(blue|biru)\b/i, '07142b 16407a 5f9fd6 ffd9a0 a8d4f0 f3f9ff'], [/\b(red|scarlet|cherry|merah)\b/i, '1d0508 6e0f1c cf2e3a ffb46a ff7f70 fff0e4'],
  [/\b(pink|blush\w*)\b/i, '3a1730 a84a7c f5a9c0 ffd98c e85d8a fff4f6'], [/\b(purple|violet|lavender|lilac|ungu)\b/i, '1f1438 5a4296 b79ad8 ffd890 f29ac0 fbf6ff'],
  [/\b(green|emerald|hijau)\b/i, '10261c 2f6a4a a3cc95 ffd56b f28b7a f8fbe8'], [/\b(gr[ae]y|rain\w*|cloudy|storm\w*|hujan)\b/i, '0f1820 2c4252 7c95a2 f3b562 9cc7d8 eef4f4'],
  [/\b(white|snow\w*|ice|winter|putih|salju)\b/i, '14233a 43658c bcd3e4 ffd98a e5605d ffffff'], [/\b(fires?|burn\w*|flames?|api)\b/i, '1a0a0a 5c1a16 d9481c ffb52e ff7a3c fff0cc']
];
// The time of day a line names, between 0 (noon) and 1 (night)
const TIMES = [[/\b(night|midnight|dark(ness)?|stars?|moon\w*|malam|gelap|bintang|bulan)\b/i, 1], [/\b(sunset|evening|dusk|senja|petang)\b/i, 0.5], [/\b(morning|sunrise|dawn|golden|pagi|fajar)\b/i, 0.3], [/\b(noon|day(light|time)?|sunny|blue sk(y|ies)|siang)\b/i, 0.06]];
export const hourOf = (text) => TIMES.find(([test]) => test.test(text))?.[1] ?? null;
export const toneOf = (text) => TONES.find(([test]) => test.test(text))?.[1] || null;

const count = (text, test) => (text.match(test) || []).length;

// Words that every text about a song uses say nothing about a place
const USUAL = /\b(songs?|sings?|singing|sang|music|melody|record|band|stor(?:y|ies)|guitar|piano|radio|chorus|microphone|lagu|cerita|lovers?)\b/gi;
const kinds = (text, test) => new Set((text.match(test) || []).map(x => x.toLowerCase())).size;

/** What a song feels like, strongest first: [[name, how sure]]. What people wrote about it weighs more than single words in it. */
export function readFeels(song, lines) {
  const unique = [...new Set(lines.map(l => l.text.toLowerCase()))]; const sung = `${song?.title || ''}\n${unique.join('\n')}`; const told = song?.about || '';
  // Nearly every song says love. When people write that this one is about losing it, those words count half
  const lost = ['heartbreak', 'grief', 'anger'].some(name => kinds(told, FEELS[name].told) >= 1);
  return Object.entries(FEELS).map(([name, feel]) => {
    // A word that is said three times is a sign; ten times is not a stronger one
    const written = Math.min(5, kinds(told, feel.told) * 1.6 + count(told, feel.told) * 0.5);
    const own = Math.min(4, kinds(sung, feel.sung) * 0.8 + (count(song?.title || '', feel.sung) ? 1.5 : 0) + unique.filter(text => count(text, feel.sung)).length * (10 / Math.max(20, unique.length)));
    return [name, (written * 1.5 + own) * (lost && ['inLove', 'devotion', 'party', 'hope'].includes(name) ? 0.5 : 1)];
  }).sort((a, b) => b[1] - a[1]);
}

/** What a song is about. `song.about` holds what people wrote about it; `avoid` lists the worlds of the songs before it, latest first. */
export function readStory(song, lines, random, avoid = []) {
  const sung = lines.filter(l => !l.gap);
  const unique = [...new Set(sung.map(l => l.text.toLowerCase()))];
  const lean = LEANS.find(([test]) => test.test(song?.genre || ''))?.[1] || [];
  const about = (song?.about || '').replace(USUAL, ' ');
  const feels = readFeels(song, sung); const strong = feels.filter(([, sure], i) => sure >= 1.8 && i < 2 && sure > feels[0][1] * 0.6);
  const scores = Object.entries(WORLDS).map(([name, world]) => {
    const own = random() * 0.9;
    const named = Math.min(1, count(song?.title || '', world.words)) * 8;
    const pictured = unique.reduce((n, text) => n + Math.min(2, count(text, world.words)), 0) * (24 / Math.max(14, unique.length)) + Math.min(3, kinds(about, world.words)) * 1.2;
    // Places the song names and places that suit how it feels both count. One that says the opposite of the feeling hardly does
    let fits = 0; let wrong = false;
    strong.forEach(([feel, sure], i) => { const at = FEELS[feel].worlds.indexOf(name); if (at >= 0) fits += Math.min(8, sure) * [1, 0.85, 0.7, 0.6][at] * (i ? 0.5 : 1); if (!i && sure > 2.5) wrong = FEELS[feel].never.includes(name); });
    const turn = avoid.indexOf(name); // the song before had this place: only a near tie goes to another one, never the meaning
    return { name, score: (named + Math.min(9, pictured) * (wrong ? (FEELS[strong[0][0]].sad ? 0.3 : 0.65) : 1) + fits + (lean.includes(name) ? 1.2 : 0) + own) * (turn < 0 ? 1 : turn === 0 ? 0.75 : 0.9) };
  }).sort((a, b) => b.score - a.score);
  const feel = strong[0]?.[0] || null;
  return { world: scores[0].name, second: scores[1].score > Math.max(1.8, scores[0].score * 0.35) ? scores[1].name : null, feel, sad: Boolean(FEELS[feel]?.sad), scores };
}

/** The pictures that would suit a line, best first. Empty when it says nothing you could draw. */
export const readLine = (text) => PICTURES.find(([test]) => test.test(text))?.[1] || [];
const COMMON_FROM = PICTURES.findIndex(([test]) => test.test('eyes'));
const isCommon = (text) => PICTURES.findIndex(([test]) => test.test(text)) >= COMMON_FROM;
/** The word of a line that its picture comes from, as a number. -1 when it says nothing you could draw. */
export function keyWord(words) {
  const text = words.map(x => x.text).join(''); const found = PICTURES.find(([test]) => test.test(text))?.[0].exec(text);
  if (!found) return -1;
  let at = 0; const last = found.index + found[0].trimEnd().length - 1;
  return words.findIndex(x => (at += x.text.length) > last);
}

/** Picks a scene for every shot. One is not shown again until everything else that fits has had its turn,
 *  and scenes the last few songs used (`stale`) give way to others that mean the same. */
export function storyteller(story, random, stale = new Set()) {
  const { films } = WORLDS[story.world]; const more = story.second ? WORLDS[story.second].films.slice(0, 3) : [];
  const own = [...new Set([...films, ...more])]; const shown = new Map(); let n = 0;
  const seen = (name) => shown.get(name) ?? -1;
  const unseen = (list) => list.filter(x => seen(x) < 0); const fresh = (list) => unseen(list).filter(x => !stale.has(x));
  const one = (list) => list[Math.floor(random() * Math.min(3, list.length))];
  // A scene may come back after five others, seen from somewhere else
  const rested = (list) => list.filter(x => seen(x) < n - 5).sort((x, y) => seen(x) - seen(y));
  return (text, home) => {
    const said = text ? readLine(text) : []; const common = text && isCommon(text); const fits = common ? said.filter(x => own.includes(x)) : said;
    const name = home && rested([home]).length ? home : n ? fresh(fits)[0] || (common && one(fresh(own))) || unseen(fits)[0] || rested(fits)[0] || one(fresh(own)) || one(unseen(own)) || rested([...new Set([...fits, ...own])])[0] || [...own].sort((x, y) => seen(x) - seen(y))[0] : fresh(films)[0] || films[0];
    shown.set(name, n++);
    return name;
  };
}
