export interface FocusTagSpec {
  tag: string;
  label: string;
  formula: string;
  detector: RegExp;
}

export const FOCUS_TAXONOMY: Record<string, FocusTagSpec> = {
  verb_to_be: {
    tag: 'verb_to_be',
    label: 'Verb "to be" (am / is / are)',
    formula: 'Subject (I / You / He / She / We / They) + am / is / are + complement',
    detector: /\b(i am|i'm|you are|you're|he is|he's|she is|she's|it is|it's|we are|we're|they are|they're|am i|are you|is he|is she|is it|my name is|name's|hello|hi|good morning|good afternoon|good evening|goodbye)\b/i,
  },
  contractions_to_be: {
    tag: 'contractions_to_be',
    label: 'Introductions & "to be" contractions',
    formula: "My name is / I'm [Name] + Nice to meet you",
    detector: /\b(i'm|you're|he's|she's|it's|we're|they're|name's|my name is|nice to meet|pleased to meet|call me)\b/i,
  },
  alphabet_spelling: {
    tag: 'alphabet_spelling',
    label: 'Spelling names & emails aloud',
    formula: 'How do you spell [word]? / It is [L-E-T-T-E-R-S] / [user] at [domain] dot [com]',
    detector: /\b(spell|spelled|spelling|letter|double\s+[a-z]|dot\s+com|dot\s+org|at\s+mail|at\s+inbox|underscore|capital\s+letter|email|surname|dash|hyphen|a-z)\b|[A-Z]-[A-Z]/i,
  },
  countries_wh_from: {
    tag: 'countries_wh_from',
    label: '"Where are you from?" & nationalities',
    formula: 'Where + are/is + subject + from? -> Subject + am/is/are + from [Country] OR Subject + am/is/are + [Nationality]',
    detector: /\b(where (are|is)|from|indonesian|japanese|british|american|korean|french|german|spanish|brazilian|australian|canadian|singaporean|malaysian|thai|vietnamese|italian|nationality|country|city|hometown)\b/i,
  },
  be_negative: {
    tag: 'be_negative',
    label: 'Affirmative & negative "to be" (is / isn\'t / aren\'t)',
    formula: "Subject + am not / isn't / aren't + noun / adjective",
    detector: /\b(isn't|aren't|am not|is not|are not|'m not|is|are|am)\b/i,
  },
  numbers_age: {
    tag: 'numbers_age',
    label: '"How old are you?" & cardinal numbers 0-20',
    formula: 'How old + are/is + subject? -> Subject + am/is/are + [number] (years old)',
    detector: /\b(how old|years? old|zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|\d+)\b/i,
  },
  prices_singular_plural: {
    tag: 'prices_singular_plural',
    label: '"How much is/are...?" & prices 21-100',
    formula: 'How much is this [singular]? / How much are these [plural]? -> It is / They are $[amount]',
    detector: /\b(how much|dollar|dollars|cent|cents|price|cost|costs|change|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|\$\d+|\d+)\b/i,
  },
  phone_addresses: {
    tag: 'phone_addresses',
    label: 'Phone numbers & street addresses',
    formula: 'My phone number is [digits] / I live at [number] [Street Name]',
    detector: /\b(phone|number|address|street|road|avenue|zip|postal|code|area code|extension|double|zero|oh|\d{2,})\b/i,
  },
  polite_requests: {
    tag: 'polite_requests',
    label: 'Polite requests ("Please", "Excuse me", "Can I...")',
    formula: 'Excuse me, can/could I (or could you) + base verb + please? / Thank you / Sorry',
    detector: /\b(please|excuse me|sorry|pardon|thank|thanks|can i|could i|could you|may i|you're welcome|no problem)\b/i,
  },
  be_yes_no_questions: {
    tag: 'be_yes_no_questions',
    label: 'Yes/No questions with "Are you / Is it"',
    formula: 'Am / Is / Are + subject + complement? -> Yes, [subj] am/is/are. / No, [subj] am not/isn\'t/aren\'t.',
    detector: /\b(are you|is it|is this|is that|is he|is she|are they|are we|yes,\s*(i am|it is|he is|she is|we are|they are)|no,\s*(i'm not|it isn't|he isn't|she isn't|they aren't))\b|\b(am|is|are)\s+[a-z0-9]+[^?.!]{2,}\?/i,
  },
  possessive_adjectives: {
    tag: 'possessive_adjectives',
    label: 'Possessive adjectives (my, your, his, her, our, their)',
    formula: 'my / your / his / her / its / our / their + noun',
    detector: /\b(my|your|his|her|our|their)\s+[a-z]+\b/i,
  },
  possessive_s: {
    tag: 'possessive_s',
    label: "Possessive 's (Anna's brother)",
    formula: "Owner + 's + possessed noun (singular) / Owners + s' + noun (plural)",
    detector: /\b[a-z]+['’]s\s+[a-z]+\b|\bs['’]\s+[a-z]+\b/i,
  },
  adjective_noun_order: {
    tag: 'adjective_noun_order',
    label: 'Adjective + noun word order',
    formula: '(Article) + Adjective(s) + Noun / Subject + be + Adjective',
    detector: /\b(kind|funny|tall|short|quiet|friendly|smart|warm|helpful|patient|small|big|red|blue|black|white|green|heavy|light|old|new|nice|good|long|round|square)\b/i,
  },
  demonstratives: {
    tag: 'demonstratives',
    label: 'Demonstratives (this, that, these, those)',
    formula: 'This / That + is + singular noun | These / Those + are + plural noun',
    detector: /\b(this|that|these|those)\b/i,
  },
  articles_a_an: {
    tag: 'articles_a_an',
    label: 'Indefinite articles (a vs. an)',
    formula: 'a + consonant sound | an + vowel sound (a, e, i, o, u)',
    detector: /\b(a|an)\s+[a-z]+\b/i,
  },
  plurals_endings: {
    tag: 'plurals_endings',
    label: 'Regular & irregular plural endings (/s/, /z/, /ɪz/)',
    formula: 'Noun + -s / -es / -ies (watches, boxes, keys, shoes, glasses)',
    detector: /\b(bags|books|glasses|keys|shoes|watches|boxes|buses|dishes|phones|chairs|tables|pens|cups|tickets|two|three|four|five|many|several|these|those)\b/i,
  },
  clock_time: {
    tag: 'clock_time',
    label: 'Telling clock time',
    formula: "What time is it? -> It's [hour] o'clock / half past / quarter to / [H:MM] a.m./p.m.",
    detector: /\b(what time|o'clock|half past|quarter past|quarter to|noon|midnight|a\.m\.|p\.m\.|am|pm|\d{1,2}:\d{2}|minutes?|hours?)\b/i,
  },
  prepositions_time: {
    tag: 'prepositions_time',
    label: 'Prepositions of time (at, on, in)',
    formula: 'at + clock time | on + day/date | in + month/season/morning/afternoon',
    detector: /\b(at\s+(\d|noon|midnight|night|seven|eight|nine|ten|six|five)|on\s+(monday|tuesday|wednesday|thursday|friday|saturday|sunday|weekends?|weekdays?|my birthday)|in\s+(the morning|the afternoon|the evening|spring|summer|autumn|winter|january|february|march|april|may|june|july|august|september|october|november|december))\b/i,
  },
  ordinal_dates: {
    tag: 'ordinal_dates',
    label: 'Months & ordinal dates (1st, 2nd, 3rd, 15th)',
    formula: 'Month + ordinal number (May 1st / the 15th of October)',
    detector: /\b(first|second|third|fourth|fifth|tenth|fifteenth|twentieth|twenty-first|1st|2nd|3rd|\d+th|january|february|march|april|may|june|july|august|september|october|november|december)\b/i,
  },
  present_simple: {
    tag: 'present_simple',
    label: 'Present simple routines & habits',
    formula: 'Subject (I/you/we/they) + base verb | (he/she/it) + verb-s/-es',
    detector: /\b(wake|wakes|brush|brushes|drink|drinks|eat|eats|work|works|study|studies|walk|walks|take|takes|read|reads|sleep|sleeps|go|goes|have|has|start|starts|finish|finishes|cook|cooks|check|checks|every|usually|always|often|sometimes|never|don't|doesn't|do you|does he|does she)\b/i,
  },
  frequency_adverbs: {
    tag: 'frequency_adverbs',
    label: 'Adverbs of frequency (always, usually, sometimes, never)',
    formula: 'Subject + always/usually/often/sometimes/never + main verb (or be + adverb)',
    detector: /\b(always|usually|often|sometimes|rarely|seldom|never|hardly ever|every day|every night|every morning)\b/i,
  },
  do_does_questions: {
    tag: 'do_does_questions',
    label: 'Present simple questions (Do/Does + base verb)',
    formula: '(WH-word) + Do / Does + subject + base verb?',
    detector: /\b(do you|do they|do we|does he|does she|does it|don't|doesn't|what do|when do|where do|why do|how do|what does|when does|where does)\b/i,
  },
  ordering_polite: {
    tag: 'ordering_polite',
    label: 'Polite ordering & food requests',
    formula: "Can I have [item], please? / I'd like [item] / Could you pass the [item]?",
    detector: /\b(can i have|i'd like|i would like|could i have|could you pass|please|latte|coffee|tea|water|menu|receipt|bill|check|order|allergic|vegetarian|for here|to go|takeaway|dine in)\b/i,
  },
  there_is_are: {
    tag: 'there_is_are',
    label: 'There is / There are & places',
    formula: "There is (isn't) + a/an + singular noun | There are (aren't) + plural noun",
    detector: /\b(there is|there's|there are|there isn't|there aren't|is there|are there)\b/i,
  },
  prepositions_place: {
    tag: 'prepositions_place',
    label: 'Prepositions of place & directions',
    formula: 'next to / between / across from / behind / in front of / turn left / go straight',
    detector: /\b(next to|between|across from|opposite|behind|in front of|near|on the corner|turn left|turn right|go straight|straight ahead|how do i get to|walk|blocks?|crosswalk|traffic light)\b/i,
  },
  transport_by_on: {
    tag: 'transport_by_on',
    label: 'Transport prepositions (by bus / by train / on foot)',
    formula: 'by + bus/train/subway/taxi | on foot | drop me off at [place]',
    detector: /\b(by bus|by train|by subway|by taxi|by car|by bike|on foot|platform|ticket|fare|stop|station|drop me off|pickup|destination|rideshare|taxi)\b/i,
  },
  like_verb_ing: {
    tag: 'like_verb_ing',
    label: 'Hobbies: like / enjoy / love + verb-ing',
    formula: 'Subject + like / love / enjoy / prefer + verb-ing (or play/do/go + sport)',
    detector: /\b((like|likes|love|loves|enjoy|enjoys|prefer|prefers)\s+[a-z]+ing|play\s+(football|soccer|tennis|basketball|guitar)|do\s+yoga|go\s+(swimming|running|hiking|cycling))\b/i,
  },
  can_cant_ability: {
    tag: 'can_cant_ability',
    label: "Can & can't for abilities",
    formula: "Subject + can / can't + base verb | Can + subject + base verb?",
    detector: /\b(can|can't|cannot)\s+[a-z]+\b|\bcan\s+(you|i|he|she|we|they)\b/i,
  },
  weather_seasons: {
    tag: 'weather_seasons',
    label: 'Weather, seasons & suggestions (Let\'s...)',
    formula: "It is + weather adj / It's raining | Let's + base verb | in spring/summer/autumn/winter",
    detector: /\b(it's|it is|sunny|cloudy|rainy|raining|windy|chilly|humid|warm|cold|hot|snow|breeze|weather|spring|summer|autumn|fall|winter|let's|umbrella)\b/i,
  },
  present_continuous: {
    tag: 'present_continuous',
    label: 'Present continuous (am/is/are + verb-ing)',
    formula: 'Subject + am / is / are + (not) + verb-ing (right now)',
    detector: /\b(am|is|are|'m|'s|'re|isn't|aren't)\s+(not\s+)?[a-z]+ing\b/i,
  },
  health_feelings: {
    tag: 'health_feelings',
    label: 'Health symptoms, feelings & polite help',
    formula: 'My [body part] hurts / I have a [fever/headache] / I feel [adj] / Could you help me...?',
    detector: /\b(hurts?|headache|stomachache|sore throat|fever|cough|sick|doctor|hospital|pharmacy|feel|feels|tired|excited|nervous|happy|stressed|relieved|bored|help|emergency|could you)\b/i,
  },
  going_to_future: {
    tag: 'going_to_future',
    label: 'Near future (be going to / would like to)',
    formula: 'Subject + am/is/are + going to + base verb | Would you like to + base verb?',
    detector: /\b(going to|would you like to|want to|wants to|tonight|tomorrow|next week|this weekend)\b/i,
  },
  conjunctions_pronouns: {
    tag: 'conjunctions_pronouns',
    label: 'Basic conjunctions, object pronouns & clarification',
    formula: 'Clause + and / but / because + clause | verb + him/her/it/them',
    detector: /\b(and|but|because|so|him|her|it|them|prefer|slower|repeat|mean|understand|clarify|spell)\b/i,
  },
  past_simple: {
    tag: 'past_simple',
    label: 'Past simple (was/were, regular -ed, irregular verbs)',
    formula: 'Subject + was/were OR past verb | Did + subject + base verb?',
    detector: /\b(was|were|wasn't|weren't|did|didn't|went|saw|ate|had|bought|took|came|made|gave|found|felt|left|met|yesterday|last night|last week|ago|walked|worked|watched|cooked|played|stopped|decided|wanted|waited|asked|visited|arrived|finished|started|called|stayed|moved|checked|opened|closed|helped|talked)\b/i,
  },
  past_continuous_when: {
    tag: 'past_continuous_when',
    label: 'Past continuous + when + past simple',
    formula: 'Subject + was/were + verb-ing + when + subject + past simple',
    detector: /\b(was|were)\s+[a-z]+ing\b/i,
  },
  comparatives_superlatives: {
    tag: 'comparatives_superlatives',
    label: 'Comparatives & superlatives',
    formula: 'adj-er / more + adj + than | the + adj-est / the most + adj',
    detector: /\b(more\s+[a-z]+\s+than|[a-z]+er\s+than|better\s+than|worse\s+than|the\s+most\s+[a-z]+|the\s+[a-z]+est|the\s+best|the\s+worst|as\s+[a-z]+\s+as)\b/i,
  },
  modals_obligation_advice: {
    tag: 'modals_obligation_advice',
    label: 'Modals of obligation & advice (have to, must, should)',
    formula: "Subject + have to / must / should (not) + base verb",
    detector: /\b(have to|has to|don't have to|must|mustn't|should|shouldn't|need to|ought to)\b/i,
  },
  present_perfect: {
    tag: 'present_perfect',
    label: 'Present perfect (have/has + past participle)',
    formula: 'Subject + have/has + (ever/never/already/just) + past participle (+ for/since/yet)',
    detector: /\b(have|has|'ve|'s|haven't|hasn't)\s+(ever\s+|never\s+|already\s+|just\s+|been\s+)?[a-z]+\b/i,
  },
  conditionals_b1: {
    tag: 'conditionals_b1',
    label: 'Conditionals & indirect questions',
    formula: 'If + past simple, would + verb | Could you tell me + wh-word + subject + verb?',
    detector: /\b(if|would|could you tell me|do you know where|do you know when|had\s+[a-z]+ed|used to)\b/i,
  },
  workplace_b2: {
    tag: 'workplace_b2',
    label: 'Workplace hedging, deduction & cleft emphasis',
    formula: 'What matters most is... | We might want to... | must/might have + past participle | Despite + -ing',
    detector: /\b(what\s+[a-z]+\s+most|might want to|must have|might have|could have|despite|in spite of|had\s+[a-z]+\s+.*would have|rather you)\b/i,
  },
  executive_c1: {
    tag: 'executive_c1',
    label: 'C1 inversion, subjunctive & conditional bargaining',
    formula: 'Not only / Seldom + aux + subject + verb | imperative that + bare inf | Provided that...',
    detector: /\b(not only|seldom|rarely|little did|imperative that|essential that|provided that|were\s+[a-z]+\s+to|had\s+we|had\s+[a-z]+)\b/i,
  },
  mastery_c2: {
    tag: 'mastery_c2',
    label: 'C2 concessives, understatement & rhetorical precision',
    formula: 'Notwithstanding + NP | Be that as it may | Try as [subj] might | Suffice it to say | not entirely convinced',
    detector: /\b(notwithstanding|be that as it may|try as|suffice it to say|not entirely convinced|hardly|baptism by fire|cut corners|pan out|albeit)\b/i,
  },
  phonics_speaking: {
    tag: 'phonics_speaking',
    label: 'Pronunciation, stress, minimal pairs & intonation drill',
    formula: 'Focus on target phoneme articulation, syllable stress, and rising/falling pitch contour',
    detector: /\b(think|sink|three|tree|they|day|ship|sheep|live|leave|sit|seat|bad|bed|man|men|very|ferry|save|safe|right|light|road|load|pack|back|share|chair|full|fool|cup|cop|worked|wanted|stress|pitch|syllable|rhythm|pronounce|sound)\b|[↗↘]|\/[a-zɪiːæɛθðʃtʃʊuːʌɑː]+\//i,
  },
};

export function inferFocusTag(stage: {
  cefrLevel: string;
  stageType: string;
  grammarFocus: string;
  title: string;
}): string {
  const gf = `${stage.grammarFocus} ${stage.title}`.toLowerCase();

  if (stage.stageType === 'speaking_drill') {
    if (gf.includes('alphabet') || gf.includes('spell')) return 'alphabet_spelling';
    if (gf.includes('plural')) return 'plurals_endings';
    if (gf.includes('can & can\'t') || gf.includes('can/can\'t')) return 'can_cant_ability';
    if (gf.includes('-ed') || gf.includes('past')) return 'past_simple';
    if (gf.includes('do/does')) return 'do_does_questions';
    if (gf.includes('ordering') || gf.includes('coffee')) return 'ordering_polite';
    if (gf.includes('direction') || gf.includes('imperative')) return 'prepositions_place';
    return 'phonics_speaking';
  }

  if (stage.cefrLevel === 'C2') return 'mastery_c2';
  if (stage.cefrLevel === 'C1') return 'executive_c1';
  if (stage.cefrLevel === 'B2') return 'workplace_b2';
  if (stage.cefrLevel === 'B1') return 'conditionals_b1';

  // A1 & A2 fine-grained mapping
  if (gf.includes('i am / you are') || gf.includes('first greetings')) return 'verb_to_be';
  if (gf.includes('my name is') || gf.includes('contractions')) return 'contractions_to_be';
  if (gf.includes('spelling') || gf.includes('alphabet')) return 'alphabet_spelling';
  if (gf.includes('where are you from') || gf.includes('nationalit')) return 'countries_wh_from';
  if (gf.includes('negative "to be"') || gf.includes('is/isn\'t')) return 'be_negative';
  if (gf.includes('how old') || gf.includes('0 to 20')) return 'numbers_age';
  if (gf.includes('how much') || gf.includes('prices')) return 'prices_singular_plural';
  if (gf.includes('phone numbers') || gf.includes('addresses')) return 'phone_addresses';
  if (gf.includes('polite requests') || gf.includes('excuse me') || gf.includes('asking for help')) return 'polite_requests';
  if (gf.includes('yes/no questions') || gf.includes('are you / is it')) return 'be_yes_no_questions';
  if (gf.includes('possessive adjectives')) return 'possessive_adjectives';
  if (gf.includes("possessive 's")) return 'possessive_s';
  if (gf.includes('demonstratives') || gf.includes('this is / these are')) return 'demonstratives';
  if (gf.includes('indefinite articles') || gf.includes('a vs. an')) return 'articles_a_an';
  if (gf.includes('plural')) return 'plurals_endings';
  if (gf.includes('adjective') || gf.includes('colors') || gf.includes('missing personal')) return 'adjective_noun_order';
  if (gf.includes('clock time') || gf.includes('what time')) return 'clock_time';
  if (gf.includes('prepositions of time') || gf.includes('preposition "on"')) return 'prepositions_time';
  if (gf.includes('ordinal') || gf.includes('months')) return 'ordinal_dates';
  if (gf.includes('frequency adverbs')) return 'frequency_adverbs';
  if (gf.includes('do/does') || gf.includes('wh-questions')) return 'do_does_questions';
  if (gf.includes('present simple') || gf.includes('morning routine') || gf.includes('work & study') || gf.includes('negative habits')) return 'present_simple';
  if (gf.includes('ordering') || gf.includes('can i have') || gf.includes('pass the') || gf.includes('dietary') || gf.includes('menu') || gf.includes('breakfast') || gf.includes('taste') || gf.includes('some & a/an') || gf.includes('food')) return 'ordering_polite';
  if (gf.includes('there is / there are') || gf.includes("there isn't") || gf.includes('hometown')) return 'there_is_are';
  if (gf.includes('prepositions of place') || gf.includes('direction') || gf.includes('imperatives') || gf.includes('finding the train')) return 'prepositions_place';
  if (gf.includes('by bus') || gf.includes('taxi') || gf.includes('rideshare') || gf.includes('transport')) return 'transport_by_on';
  if (gf.includes('verb-ing') && (gf.includes('like') || gf.includes('hobbies') || gf.includes('sports'))) return 'like_verb_ing';
  if (gf.includes('can & can\'t')) return 'can_cant_ability';
  if (gf.includes('weather') || gf.includes('seasons') || gf.includes("let's")) return 'weather_seasons';
  if (gf.includes('present continuous') || gf.includes('clothing') || gf.includes('happening now') || gf.includes('sizes')) return 'present_continuous';
  if (gf.includes('body') || gf.includes('feelings') || gf.includes('fever') || gf.includes('emergencies')) return 'health_feelings';
  if (gf.includes('going to') || gf.includes('would you like') || gf.includes('want to')) return 'going_to_future';
  if (gf.includes('past continuous')) return 'past_continuous_when';
  if (gf.includes('past simple') || gf.includes('yesterday') || gf.includes('irregular past') || gf.includes('past time')) return 'past_simple';
  if (gf.includes('comparative') || gf.includes('superlative') || gf.includes('as + adjective')) return 'comparatives_superlatives';
  if (gf.includes('present perfect')) return 'present_perfect';
  if (gf.includes('have to') || gf.includes('must') || gf.includes('should')) return 'modals_obligation_advice';

  return 'conjunctions_pronouns';
}
