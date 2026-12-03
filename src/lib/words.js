// Word banks and text generation. All text is original / common vocabulary.

const EASY = `the be to of and a in that have it for not on with he as you do at this but his by from they we say her she or an will my one all would there their what so up out if about who get which go me when make can like time no just him know take people into year your good some could them see other than then now look only come its over think also back after use two how our work first well way even new want because any these give day most us is was are has had did made find here thing many may long little very still own while last much down home old big high small every each part place case week point world hand eye life left fact group number night live word side kind head house far end next keep feel set run call try ask need turn start show hear play move like open seem help talk grow walk sit stand lose pay meet lead read stop draw fall cut send build stay reach kill rise pass sell sure car city sun sea tree road book door food room fire hour bird game line love name rain rock ship song star team town wall wind blue red cold warm hot dark fast slow easy hard soft loud near free full late real best low top deep wide clear plan rest test`.split(/\s+/)

const MEDIUM = `ability absolute account achieve acquire address advance airline already analyst ancient another anxiety anybody approve article attempt balance barrier battery bearing beneath benefit between billion brother cabinet capable capital captain careful ceiling central century certain chamber channel chapter charity chicken circuit citizen climate clothes coastal collect college combine comfort command comment commerce company compare complex concern conduct confirm connect consent consist contain content context control convert correct council counter country courage cousin creative crucial culture current customer dealing decline default deliver density deposit despite develop diamond digital display distant divided dynamic eastern economy edition elderly element emotion enhance evening example excited exhibit expense explain explore express extreme factory failure fashion feature federal finance fishing foreign forever fortune forward freedom general genuine gravity grocery habitat handful harmony healthy hearing heavily helpful history holiday horizon housing however hundred husband illegal imagine impress improve include initial inquiry insight inspect install instant intense interest journey justice kitchen landing largely laundry leading library license limited machine manager married massive maximum meaning measure medical meeting mention message million mineral minimum missing mission mixture monitor morning musical mystery natural neither network nothing nuclear obvious offense officer ongoing opinion organic outcome outside overall package painter parking partner passage passion pattern payment penalty pension percent perfect perhaps physics picture pioneer plastic popular portion poverty precise predict premium prepare present prevent primary printer privacy private problem process produce product profile program project promise protect provide purpose quality quarter radical railway reading reality receipt recover reflect regular related release remains removal replace request reserve resolve respect respond restore revenue reverse routine satisfy scholar science section segment serious service session setting several shelter silence similar society soldier speaker special station storage strange stretch student subject succeed success suggest summary support surface survive suspect sustain teacher theater therapy thought through tonight totally tourist traffic trouble typical uniform unknown unusual upgrade utility variety vehicle venture version veteran victory village vintage visible visitor weather website weekend welcome welfare western whether willing without witness worried writing`.split(/\s+/)

const HARD = `aberration accommodate acquiesce adumbrate aesthetic algorithm ambiguous anachronism anomalous antithesis apocryphal apparatus archipelago articulate asymmetric atmosphere autonomous belligerent benevolent bibliography bureaucracy calibration camaraderie cantankerous catastrophe chrysanthemum circumference clandestine coalescence cognizance colloquial commemorate complacency conscientious consequential conspicuous contemporary conundrum corroborate counterintuitive cryptography debilitate deciduous deliberation demagogue denouement deterministic dichotomy disambiguation discrepancy disingenuous dissonance ebullient eccentricity efficacious egalitarian electromagnetic eloquence emancipation encyclopedia entrepreneur ephemeral epistemology equilibrium esoteric euphemism exacerbate exhilarating extraordinary extrapolate facetious fluorescent fortuitous gregarious hemisphere heterogeneous hierarchical hypothesis idiosyncrasy impeccable imperceptible incandescent incongruous indefatigable infrastructure ingenuity innocuous instantaneous intermittent interoperability juxtaposition kaleidoscope labyrinth lackadaisical leviathan longitudinal magnanimous malleable melancholy meticulous metamorphosis miscellaneous mnemonic multifaceted mysterious necessitate nomenclature nonchalant obfuscate obsequious onomatopoeia orchestration ostentatious paradigm parallelogram paraphernalia peculiarity perfunctory perpendicular perseverance phenomenon photosynthesis plagiarism polymorphism pragmatic precipitation predisposition preposterous procrastinate proliferation pseudonym psychology quarantine quintessential rambunctious recalcitrant reconnaissance rehabilitation rendezvous reminiscent resilience rhythm sabotage sanctimonious scintillating serendipity simultaneous sophisticated spontaneous stratosphere subterranean superfluous surreptitious symbiotic synchronize synthesize tangential temperamental thermodynamics tranquility transcendent ubiquitous unprecedented vaccination vernacular vicissitude vulnerability whimsical xylophone zealous`.split(/\s+/)

// Original sentences, grouped by length bucket.
const SENTENCES = {
  easy: [
    'The sun came up over the quiet town.',
    'She left her keys on the kitchen table.',
    'We walked to the park after dinner.',
    'The cat sleeps in a warm box by the door.',
    'He likes to read a book before bed.',
    'Rain fell all night and the roads were wet.',
    'They built a small fire on the beach.',
    'My friend sent me a long letter today.',
    'The train was late, so we took the bus.',
    'Please close the window when you leave.',
    'A cold wind blew across the open field.',
    'The kids played games until it got dark.',
    'I made tea and sat by the window.',
    'Our team won the last game of the year.',
    'The old dog ran to meet us at the gate.',
    'Fresh bread smells best in the morning.',
  ],
  medium: [
    'Every great journey begins with a single, slightly nervous step forward.',
    'The library stayed open late so students could prepare for their exams.',
    'Good design is often invisible until something goes wrong with it.',
    'She practiced the piano every evening, even when nobody was listening.',
    'A short walk outside can clear your head better than another coffee.',
    'The engineers tested the bridge carefully before opening it to traffic.',
    'Clouds gathered over the mountains, promising a storm by nightfall.',
    'Learning to type quickly is mostly about rhythm, not raw speed.',
    'The market was crowded with people buying fruit, spices, and flowers.',
    'He wrote down every idea, knowing most of them would never work.',
    'Small habits, repeated daily, quietly shape the person you become.',
    'The museum displayed maps drawn by sailors hundreds of years ago.',
    'Our neighbors planted a garden that now feeds half the street.',
    'Patience is easier when you can see the progress you are making.',
    'The old radio crackled to life and played a song nobody recognized.',
    'Before the meeting started, everyone checked their notes one more time.',
  ],
  hard: [
    'Despite the meticulous preparations, the expedition encountered unforeseen complications almost immediately after departure.',
    'The committee deliberated for several hours, ultimately reaching a compromise that satisfied absolutely nobody.',
    'Photosynthesis converts sunlight, water, and carbon dioxide into glucose and oxygen with remarkable efficiency.',
    'Her extraordinary perseverance transformed a ramshackle workshop into an internationally recognized laboratory.',
    'Unprecedented atmospheric conditions produced a kaleidoscope of colors across the northern hemisphere.',
    'The archaeologists catalogued thousands of artifacts, each meticulously labeled with coordinates and estimated dates.',
    'Sophisticated algorithms can approximate solutions to problems that would otherwise require centuries of computation.',
    'Juxtaposing ancient architecture with contemporary sculpture, the exhibition provoked enthusiastic and passionate debate.',
    'Interoperability between legacy infrastructure and modern platforms remains a persistent, expensive challenge.',
    'The philosopher argued that ambiguity, rather than certainty, is the natural condition of human understanding.',
    'Intermittent connectivity forced the researchers to synchronize their measurements manually every evening.',
    'An inexplicable silence descended on the auditorium as the conductor raised her baton.',
  ],
}

const PUNCT_END = ['.', '.', '.', '!', '?']
const PUNCT_MID = [',', ',', ',', ';', ':']

/** Deterministic PRNG (mulberry32) so daily challenges are identical for everyone. */
export function createRng(seed) {
  let a = seed >>> 0
  return function rng() {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function hashString(str) {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

const pick = (arr, rng) => arr[Math.floor(rng() * arr.length)]
const capitalize = (w) => w.charAt(0).toUpperCase() + w.slice(1)

function bankFor(difficulty) {
  if (difficulty === 'easy') return EASY
  if (difficulty === 'hard') return HARD
  return MEDIUM
}

function randomNumber(rng) {
  const r = rng()
  if (r < 0.5) return String(Math.floor(rng() * 100))
  if (r < 0.8) return String(Math.floor(rng() * 9000) + 1000)
  return String(Math.floor(rng() * 1000))
}

/**
 * Creates a stateful text generator. Call `next(n)` to get n more words.
 * options: { content: 'words'|'sentences', difficulty, punctuation, numbers, seed? }
 */
export function createGenerator(options) {
  const { content = 'words', difficulty = 'medium', punctuation = false, numbers = false } = options
  const rng = options.seed != null ? createRng(options.seed) : Math.random
  const bank = bankFor(difficulty)
  let last = null
  let capitalizeNext = true
  let sentenceQueue = []

  function nextWord() {
    if (content === 'sentences') {
      if (sentenceQueue.length === 0) {
        const pool = SENTENCES[difficulty] || SENTENCES.medium
        let s = pick(pool, rng)
        if (pool.length > 1) while (s === last) s = pick(pool, rng)
        last = s
        sentenceQueue = s.split(' ')
      }
      let w = sentenceQueue.shift()
      if (numbers && rng() < 0.08) w = randomNumber(rng)
      return w
    }

    if (numbers && rng() < 0.15) {
      capitalizeNext = false
      return randomNumber(rng)
    }

    let w = pick(bank, rng)
    if (bank.length > 1) while (w === last) w = pick(bank, rng)
    last = w

    if (punctuation) {
      if (capitalizeNext) w = capitalize(w)
      capitalizeNext = false
      const r = rng()
      if (r < 0.1) {
        w += pick(PUNCT_END, rng)
        capitalizeNext = true
      } else if (r < 0.2) {
        w += pick(PUNCT_MID, rng)
      } else if (r < 0.23) {
        w = `"${w}"`
      } else if (r < 0.25) {
        w = `(${w})`
      } else if (r < 0.27) {
        w = `${w}'s`
      } else if (r < 0.29) {
        w = `${w}-${pick(bank, rng)}`
      }
    }
    return w
  }

  return {
    next(n) {
      const out = []
      for (let i = 0; i < n; i++) out.push(nextWord())
      return out
    },
  }
}

/** Splits arbitrary custom text into words, collapsing whitespace. */
export function customTextToWords(text) {
  return text.replace(/\s+/g, ' ').trim().split(' ').filter(Boolean)
}

export const WORD_BANK_SIZES = { easy: EASY.length, medium: MEDIUM.length, hard: HARD.length }
