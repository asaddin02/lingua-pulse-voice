import type { CefrPlusLevel } from './schema';

export interface StageSeed {
  id: number;
  unitNumber: number;
  unitTitle: string;
  cefrLevel: 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
  cefrPlus: CefrPlusLevel;
  stageNumber: number;
  title: string;
  grammarFocus: string;
  vocabTheme: string;
  stageType: 'lesson' | 'speaking_drill' | 'boss_roleplay';
  status: 'locked' | 'unlocked' | 'completed';
  stars: number;
  legendary: boolean;
}

export interface UnitGuidebook {
  unitNumber: number;
  unitTitle: string;
  cefrLevel: 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
  stageRange: [number, number];
  summary: string;
  canDo: string[];
  keyPhrases: Array<{ phrase: string; note: string }>;
  grammarTips: string[];
}

interface ModuleSpec {
  moduleName: string;
  topics: Array<{
    title: string;
    grammarFocus: string;
    vocabTheme: string;
  }>;
}

interface UnitBlueprint {
  unitNumber: number;
  unitTitle: string;
  cefrLevel: 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
  targetCount: number;
  modules: ModuleSpec[];
}

// 500 distinct, progressive stages across 6 CEFR Units (80 + 85 + 85 + 85 + 85 + 80 = 500)
const UNIT_BLUEPRINTS: UnitBlueprint[] = [
  {
    unitNumber: 1,
    unitTitle: 'Foundations',
    cefrLevel: 'A1',
    targetCount: 80,
    modules: [
      {
        moduleName: 'Greetings & Identity',
        topics: [
          { title: 'First Greetings & Saying Hello', grammarFocus: 'Verb "to be" (I am / You are)', vocabTheme: 'Hello, hi, good morning, goodbye' },
          { title: 'Introducing Your Name Clearly', grammarFocus: '"My name is..." & contractions (I\'m)', vocabTheme: 'Names, nice to meet you, polite phrases' },
          { title: 'Pronouncing the English Alphabet', grammarFocus: 'Spelling names & emails aloud', vocabTheme: 'Letters A–Z, dot, underscore, at-sign' },
          { title: 'Countries & Nationalities', grammarFocus: '"Where are you from?" & subject pronouns', vocabTheme: 'Countries, cities, nationalities' },
          { title: 'Hostel Lobby First Impressions', grammarFocus: 'Affirmative & negative "to be" (is/isn\'t)', vocabTheme: 'Traveler small talk & hometowns' },
          { title: 'Numbers 0 to 20 & Age', grammarFocus: '"How old are you?" & cardinal numbers', vocabTheme: 'Numbers 0–20, years old, phone digits' },
          { title: 'Numbers 21 to 100 & Prices', grammarFocus: '"How much is this?" & singular/plural', vocabTheme: 'Dollars, cents, price tags, change' },
          { title: 'Saying Phone Numbers & Addresses', grammarFocus: 'Digit grouping & clear consonant endings', vocabTheme: 'Street numbers, area codes, zip codes' },
          { title: 'Polite Requests & Magic Words', grammarFocus: '"Please", "Excuse me", "Can I..."', vocabTheme: 'Apologies, thanks, polite attention' },
          { title: 'Check-In Desk Basics', grammarFocus: 'Yes/No questions with "Are you / Is it"', vocabTheme: 'ID cards, forms, spelling surnames' },
        ],
      },
      {
        moduleName: 'People, Family & Objects',
        topics: [
          { title: 'Immediate Family Members', grammarFocus: 'Possessive adjectives (my, your, his, her)', vocabTheme: 'Parents, siblings, spouse, children' },
          { title: 'Extended Family & Relatives', grammarFocus: 'Possessive \'s (Anna\'s brother)', vocabTheme: 'Aunts, uncles, cousins, grandparents' },
          { title: 'Stress in Family & Job Nouns', grammarFocus: 'Two-syllable noun stress patterns', vocabTheme: 'Teacher, doctor, student, cousin' },
          { title: 'Describing Close Friends', grammarFocus: 'Adjective + noun word order', vocabTheme: 'Kind, funny, tall, quiet, friendly' },
          { title: 'Family Photo Album Show-and-Tell', grammarFocus: 'This is / These are for introductions', vocabTheme: 'Photos, ages, relationships' },
          { title: 'Everyday Desk & Bag Items', grammarFocus: 'Indefinite articles (a vs. an)', vocabTheme: 'Keys, wallet, umbrella, charger, pen' },
          { title: 'Around Your Bedroom & Living Room', grammarFocus: 'Demonstratives (this, that, these, those)', vocabTheme: 'Lamp, sofa, mirror, pillow, shelf' },
          { title: 'Clear Plural Endings (/s/, /z/, /ɪz/)', grammarFocus: 'Regular & irregular plurals (watches, boxes)', vocabTheme: 'Bags, books, glasses, keys, shoes' },
          { title: 'Colors, Shapes & Sizes', grammarFocus: 'Multiple basic adjectives (a small red bag)', vocabTheme: 'Colors, big, small, heavy, light' },
          { title: 'Lost & Found Counter', grammarFocus: 'Describing missing personal items', vocabTheme: 'Color, material, brand, location' },
        ],
      },
      {
        moduleName: 'Time, Calendar & Daily Habits',
        topics: [
          { title: 'Telling Exact Clock Time', grammarFocus: '"What time is it?" (o\'clock, half past)', vocabTheme: 'Hours, minutes, AM/PM, noon, midnight' },
          { title: 'Days of the Week & Weekends', grammarFocus: 'Preposition "on" + days of the week', vocabTheme: 'Monday–Sunday, weekday, weekend' },
          { title: 'Pronouncing Months & Ordinal Dates', grammarFocus: 'Ordinal numbers (1st, 2nd, 3rd, 15th)', vocabTheme: 'January–December, birthdays, holidays' },
          { title: 'Morning Routine Actions', grammarFocus: 'Present simple (I/you/we/they)', vocabTheme: 'Wake up, brush teeth, shower, coffee' },
          { title: 'Scheduling a Coffee Catch-Up', grammarFocus: 'Prepositions of time (at, on, in)', vocabTheme: 'Times, days, afternoon, evening' },
          { title: 'Talking About Work & Study Days', grammarFocus: 'Present simple 3rd person (-s/-es)', vocabTheme: 'Office, laptop, classes, meetings' },
          { title: 'Evening & Bedtime Routines', grammarFocus: 'Frequency adverbs (always, usually, never)', vocabTheme: 'Dinner, reading, TV, sleep' },
          { title: 'Rhythm in Do/Does Questions', grammarFocus: 'Present simple Do/Does + base verb', vocabTheme: 'Daily habits, schedules, commutes' },
          { title: 'Negative Habits & Things You Don\'t Do', grammarFocus: 'Present simple negatives (don\'t/doesn\'t)', vocabTheme: 'Late nights, fast food, skipping meals' },
          { title: 'A Typical Week Interview', grammarFocus: 'WH-questions in present simple', vocabTheme: 'Work-life rhythm, routines, sleep' },
        ],
      },
      {
        moduleName: 'Food, Drinks & Ordering',
        topics: [
          { title: 'Breakfast Foods & Drinks', grammarFocus: 'Like / love / don\'t like + nouns', vocabTheme: 'Eggs, toast, oatmeal, juice, tea' },
          { title: 'Fruits, Vegetables & Snacks', grammarFocus: 'Some & a/an with basic foods', vocabTheme: 'Apples, bananas, carrots, nuts' },
          { title: 'Ordering Coffee & Pastries Clearly', grammarFocus: '"Can I have..." & "I\'d like..."', vocabTheme: 'Latte, iced, oat milk, muffin, to-go' },
          { title: 'Lunch & Dinner Favorites', grammarFocus: 'Present simple with food preferences', vocabTheme: 'Rice, pasta, chicken, salad, soup' },
          { title: 'Quick Cafe Counter Roleplay', grammarFocus: 'Polite ordering & paying by card/cash', vocabTheme: 'Receipt, size, dine-in, takeaway' },
          { title: 'Sweet, Salty, Spicy & Sour', grammarFocus: 'Taste adjectives & "It tastes..."', vocabTheme: 'Flavors, hot, cold, fresh, delicious' },
          { title: 'Kitchen Utensils & Tableware', grammarFocus: '"Could you pass the..." requests', vocabTheme: 'Fork, spoon, napkin, plate, glass' },
          { title: 'Pronouncing Tricky Food Words', grammarFocus: 'Silent letters & vowel clarity (salmon, bread)', vocabTheme: 'Chocolate, vegetable, biscuit, fruit' },
          { title: 'Basic Dietary Preferences', grammarFocus: '"I don\'t eat..." & "I\'m allergic to..."', vocabTheme: 'Vegetarian, nuts, dairy, gluten' },
          { title: 'Ordering Lunch with a Coworker', grammarFocus: 'Asking about menu items & splitting bills', vocabTheme: 'Combo, side dish, drink, total' },
        ],
      },
      {
        moduleName: 'Places, Directions & Transport',
        topics: [
          { title: 'Places Around Town', grammarFocus: 'There is / There are (singular & plural)', vocabTheme: 'Bank, pharmacy, park, bakery, gym' },
          { title: 'Prepositions of Place', grammarFocus: 'Next to, between, across from, behind', vocabTheme: 'Corners, buildings, landmarks' },
          { title: 'Clear Street Direction Commands', grammarFocus: 'Imperatives (Turn left, go straight)', vocabTheme: 'Blocks, crosswalk, traffic light' },
          { title: 'Asking Strangers for Directions', grammarFocus: '"Excuse me, how do I get to...?"', vocabTheme: 'Subway entrance, exit, map, walking' },
          { title: 'Finding the Train Station on Foot', grammarFocus: 'Confirming distance & walking time', vocabTheme: 'Minutes away, landmark, straight ahead' },
          { title: 'Public Transit Basics', grammarFocus: 'By bus / by train / on foot', vocabTheme: 'Ticket, platform, bus stop, fare' },
          { title: 'Taking a Taxi or Rideshare', grammarFocus: '"Please drop me off at..."', vocabTheme: 'Pickup, destination, traffic, receipt' },
          { title: 'Vowel Clarity in Transport Words', grammarFocus: 'Short vs. long vowels (ship/sheep, bus/pass)', vocabTheme: 'Seat, ticket, street, bridge' },
          { title: 'Inside Your Home & Rooms', grammarFocus: 'There isn\'t / There aren\'t any', vocabTheme: 'Kitchen, balcony, hallway, bathroom' },
          { title: 'Guided Tour of Your Neighborhood', grammarFocus: 'Combining There is/are + directions', vocabTheme: 'Local shops, parks, transit access' },
        ],
      },
      {
        moduleName: 'Hobbies, Weather & Clothes',
        topics: [
          { title: 'Free Time & Weekend Hobbies', grammarFocus: 'Like / enjoy / love + verb-ing', vocabTheme: 'Swimming, gaming, cooking, hiking' },
          { title: 'Sports & Physical Activities', grammarFocus: 'Play vs. do vs. go with sports', vocabTheme: 'Football, yoga, running, cycling' },
          { title: 'Can & Can\'t for Abilities', grammarFocus: 'Weak /kən/ vs. strong /kænt/ pronunciation', vocabTheme: 'Drive, swim, play guitar, speak' },
          { title: 'Talking About Today\'s Weather', grammarFocus: 'It is + weather adjectives / raining', vocabTheme: 'Sunny, cloudy, humid, chilly, windy' },
          { title: 'Planning a Rainy Day Hangout', grammarFocus: '"Let\'s..." & basic suggestions', vocabTheme: 'Museum, movie, cafe, umbrella' },
          { title: 'Four Seasons & Favorite Months', grammarFocus: 'In spring / summer / autumn / winter', vocabTheme: 'Temperature, snow, breeze, sunshine' },
          { title: 'Everyday Clothing & Footwear', grammarFocus: 'Present continuous (I am wearing...)', vocabTheme: 'Jeans, sneakers, hoodie, jacket' },
          { title: 'Describing Actions Happening Now', grammarFocus: 'Present continuous affirmative & negative', vocabTheme: 'Walking, sitting, reading, typing' },
          { title: 'Shopping for Clothes & Sizes', grammarFocus: '"Do you have this in medium?"', vocabTheme: 'Fitting room, tight, loose, price' },
          { title: 'Clothing Store Checkout Roleplay', grammarFocus: 'Asking sizes, colors & trying on', vocabTheme: 'Small, large, receipt, discount' },
        ],
      },
      {
        moduleName: 'Health, Feelings & Everyday Help',
        topics: [
          { title: 'Parts of the Body', grammarFocus: '"My [body part] hurts" & have a + ache', vocabTheme: 'Head, back, throat, stomach, knee' },
          { title: 'Expressing Basic Feelings', grammarFocus: 'Feel + adjective (tired, excited, nervous)', vocabTheme: 'Happy, stressed, bored, relieved' },
          { title: 'Asking for Help Politely', grammarFocus: '"Could you help me..." & intonation', vocabTheme: 'Carry, open, explain, repeat' },
          { title: 'Basic Emergencies & Safety', grammarFocus: 'Urgent imperatives & clear statements', vocabTheme: 'Hospital, police, pharmacy, lost' },
          { title: 'Calling in Sick to Work/School', grammarFocus: '"I have a fever, so I can\'t come in"', vocabTheme: 'Rest, doctor, fever, cough' },
          { title: 'Simple Invitations & Replies', grammarFocus: '"Would you like to...?" & accepting', vocabTheme: 'Dinner, party, movie, free time' },
          { title: 'Basic Technology & Phone Use', grammarFocus: 'Imperatives for simple instructions', vocabTheme: 'Wi-Fi, password, screen, battery' },
          { title: 'Pronouncing Common Verb-ing Forms', grammarFocus: '-ing /ɪŋ/ ending clarity', vocabTheme: 'Working, texting, calling, waiting' },
          { title: 'Simple Future with Tomorrow & Tonight', grammarFocus: 'Going to (basic future intent)', vocabTheme: 'Tonight, tomorrow, next week' },
          { title: 'First Weekend in a New City', grammarFocus: 'A1 review: present simple & continuous', vocabTheme: 'Cafe, transit, weather, new friends' },
        ],
      },
      {
        moduleName: 'A1 Mastery Capstone',
        topics: [
          { title: 'Talking About Your Hometown', grammarFocus: 'There is/are + adjectives', vocabTheme: 'Population, food, weather, sights' },
          { title: 'Describing Your Dream Job Simply', grammarFocus: 'Want to + verb', vocabTheme: 'Designer, chef, engineer, travel' },
          { title: 'Connected Rhythm in Short Sentences', grammarFocus: 'Basic sentence stress on content words', vocabTheme: 'Everyday conversational statements' },
          { title: 'Comparing Two Simple Choices', grammarFocus: 'Basic preference (I prefer A to B)', vocabTheme: 'Coffee vs. tea, beach vs. mountain' },
          { title: 'Airport Arrival Counter', grammarFocus: 'Answering basic personal questions', vocabTheme: 'Passport, hotel address, stay length' },
          { title: 'Writing a Short Friendly Message', grammarFocus: 'Simple conjunctions (and, but, because)', vocabTheme: 'Texting friends, quick updates' },
          { title: 'Talking About Movies & Music', grammarFocus: 'Object pronouns (him, her, it, them)', vocabTheme: 'Singer, actor, song, comedy' },
          { title: 'Asking Clarification When Stuck', grammarFocus: '"Could you speak slower, please?"', vocabTheme: 'Repeat, spell, mean, understand' },
          { title: 'Preparing Your 1-Minute Self Intro', grammarFocus: 'Putting name, job, hobbies & goals together', vocabTheme: 'Personal bio & friendly sign-off' },
          { title: 'Unit 1 Final Boss: New City Survival', grammarFocus: 'Full A1 consolidation across all topics', vocabTheme: 'Greetings, food, directions, plans' },
        ],
      },
    ],
  },
  {
    unitNumber: 2,
    unitTitle: 'Everyday Survival',
    cefrLevel: 'A2',
    targetCount: 85,
    modules: [
      {
        moduleName: 'Past Stories & Memories',
        topics: [
          { title: 'Talking About Yesterday', grammarFocus: 'Past simple of "to be" (was/were)', vocabTheme: 'Yesterday, last night, busy, quiet' },
          { title: 'Regular Past Tense Actions', grammarFocus: 'Past simple regular verbs (-ed)', vocabTheme: 'Worked, walked, watched, cooked' },
          { title: 'Mastering Past -ed Endings (/t/, /d/, /ɪd/)', grammarFocus: 'Phonetic rules for -ed pronunciation', vocabTheme: 'Stopped, played, decided, wanted' },
          { title: 'Top 20 Irregular Past Verbs', grammarFocus: 'Went, saw, ate, had, bought, took', vocabTheme: 'Weekend trips, meals, errands' },
          { title: 'Sharing Your Weekend Story', grammarFocus: 'Past simple negatives & Did questions', vocabTheme: 'Concerts, hikes, family dinners' },
          { title: 'Childhood Favorites & School Days', grammarFocus: 'Past time markers (ago, last year)', vocabTheme: 'Elementary school, toys, friends' },
          { title: 'Memorable Travel Moments', grammarFocus: 'Sequencing past events (first, then, after)', vocabTheme: 'Beaches, museums, delays, food' },
          { title: 'Linking Did You (/dɪdʒu/) Naturally', grammarFocus: 'Connected speech in past questions', vocabTheme: 'Casual catch-up questions' },
          { title: 'What Were You Doing? Interrupted Actions', grammarFocus: 'Past continuous + when + past simple', vocabTheme: 'Phone calls, rainstorms, surprises' },
          { title: 'Explaining Why You Were Late', grammarFocus: 'Combining past simple & past continuous', vocabTheme: 'Traffic, missed train, alarm' },
        ],
      },
      {
        moduleName: 'Shopping, Dining & Services',
        topics: [
          { title: 'Supermarket Aisles & Quantities', grammarFocus: 'Countable vs. uncountable (much/many)', vocabTheme: 'Bottles, loaves, cartons, produce' },
          { title: 'Cooking Ingredients & Containers', grammarFocus: 'Some, any, a lot of, a little, a few', vocabTheme: 'Flour, olive oil, spices, herbs' },
          { title: 'Polite Restaurant Intonation', grammarFocus: 'Rising vs. falling pitch in requests', vocabTheme: 'Menu questions, refills, recommendations' },
          { title: 'Ordering a 3-Course Dinner', grammarFocus: 'Would like vs. like; ordering for others', vocabTheme: 'Appetizer, main course, dessert, tip' },
          { title: 'Handling a Wrong Restaurant Order', grammarFocus: 'Polite complaints & "I actually ordered..."', vocabTheme: 'Undercooked, wrong dish, allergy' },
          { title: 'Comparing Products Before Buying', grammarFocus: 'Comparative adjectives (-er / more)', vocabTheme: 'Battery life, price, weight, warranty' },
          { title: 'Picking the Best Deal Online', grammarFocus: 'Superlative adjectives (the -est / most)', vocabTheme: 'Reviews, shipping, ratings, specs' },
          { title: 'Stress in Comparative & Superlative Phrases', grammarFocus: 'Contrastive stress ("cheaper, not better")', vocabTheme: 'Value, quality, budget, premium' },
          { title: 'Returning a Defective Item', grammarFocus: 'Explaining faults & requesting refunds', vocabTheme: 'Receipt, exchange, store credit, broken' },
          { title: 'Electronics Store Negotiation', grammarFocus: 'Comparing two laptops/phones aloud', vocabTheme: 'Storage, screen, warranty, bundle' },
        ],
      },
      {
        moduleName: 'Travel, Lodging & Transit',
        topics: [
          { title: 'Booking Flights & Reading Itineraries', grammarFocus: 'Present simple for fixed timetables', vocabTheme: 'Departure, layover, baggage, gate' },
          { title: 'Checking In at the Airport', grammarFocus: 'Can/Could for seat & luggage requests', vocabTheme: 'Window seat, carry-on, boarding pass' },
          { title: 'Airport Announcements & Gate Numbers', grammarFocus: 'Listening for numbers & stressed syllables', vocabTheme: 'Delayed, final call, terminal, carousel' },
          { title: 'Hotel Check-In & Room Upgrades', grammarFocus: 'Polite inquiries about amenities', vocabTheme: 'Breakfast, Wi-Fi, late checkout, view' },
          { title: 'Solving a Hotel Room Problem', grammarFocus: '"There seems to be a problem with..."', vocabTheme: 'Air conditioning, towels, noise, keycard' },
          { title: 'Renting a Car or Scooter', grammarFocus: 'Have to / need to for rules & deposits', vocabTheme: 'Insurance, fuel, license, navigation' },
          { title: 'Asking Locals for Hidden Gems', grammarFocus: 'Should / shouldn\'t for recommendations', vocabTheme: 'Street food, viewpoints, neighborhoods' },
          { title: 'Pronouncing Confusing Travel Pairs', grammarFocus: '/r/ vs /l/ & /v/ vs /f/ clarity', vocabTheme: 'Flight/fright, ferry/very, arrive/alive' },
          { title: 'Future Travel Plans & Packing Lists', grammarFocus: 'Going to for intentions & plans', vocabTheme: 'Passport, adapter, itinerary, suitcase' },
          { title: 'Missed Connection Recovery', grammarFocus: 'Explaining urgency & rebooking politely', vocabTheme: 'Standby, next flight, voucher, luggage' },
        ],
      },
      {
        moduleName: 'Health, Fitness & Home Life',
        topics: [
          { title: 'Describing Symptoms at a Clinic', grammarFocus: 'Present perfect with "for" (for three days)', vocabTheme: 'Sore throat, dizziness, rash, ache' },
          { title: 'At the Pharmacy Counter', grammarFocus: 'Should / shouldn\'t & dosage instructions', vocabTheme: 'Tablets, syrup, side effects, refill' },
          { title: 'Clear Consonant Clusters in Health Words', grammarFocus: 'Pronouncing st-, tr-, pr-, -sk clusters', vocabTheme: 'Prescription, stress, stretch, stomach' },
          { title: 'Gym, Running & Healthy Habits', grammarFocus: 'Adverbs of manner (slowly, carefully)', vocabTheme: 'Cardio, posture, hydration, warmup' },
          { title: 'Apartment Hunting & Renting', grammarFocus: 'As + adjective + as comparisons', vocabTheme: 'Lease, utilities, deposit, furnished' },
          { title: 'House Rules & Roommate Agreements', grammarFocus: 'Must / mustn\'t / don\'t have to', vocabTheme: 'Chores, quiet hours, guests, trash' },
          { title: 'Calling a Plumber or Technician', grammarFocus: 'Describing household malfunctions', vocabTheme: 'Leak, Wi-Fi router, power, repair' },
          { title: 'Sentence Stress in Giving Advice', grammarFocus: 'Emphasizing key advice words naturally', vocabTheme: 'Rest, hydration, posture, breaks' },
          { title: 'Following a Recipe Step by Step', grammarFocus: 'Imperatives + sequencers (first, next, finally)', vocabTheme: 'Chop, simmer, stir, bake, season' },
          { title: 'Clinic & Pharmacy Full Visit', grammarFocus: 'Symptoms, advice, obligations combined', vocabTheme: 'Appointment, dosage, recovery' },
        ],
      },
      {
        moduleName: 'Life Experiences & Socializing',
        topics: [
          { title: 'Have You Ever...? Life Experiences', grammarFocus: 'Present perfect (ever / never)', vocabTheme: 'Skydiving, sushi, concerts, solo travel' },
          { title: 'Checking Off Your To-Do List', grammarFocus: 'Present perfect with already, just & yet', vocabTheme: 'Errands, emails, laundry, groceries' },
          { title: 'Weak Forms of Have & Been', grammarFocus: 'Natural /həv/ and /bɪn/ reductions', vocabTheme: 'Casual experience questions' },
          { title: 'Making Arrangements by Phone', grammarFocus: 'Present continuous for fixed future plans', vocabTheme: 'Calendar, reschedule, confirm, address' },
          { title: 'Inviting & Politely Declining', grammarFocus: '"I\'d love to, but..." & alternative dates', vocabTheme: 'Dinner, meetup, busy, raincheck' },
          { title: 'Describing People\'s Appearance', grammarFocus: 'Look like vs. be like', vocabTheme: 'Curly hair, glasses, beard, style' },
          { title: 'Describing Personalities & Quirks', grammarFocus: 'Adjectives with -ed vs. -ing (bored/boring)', vocabTheme: 'Outgoing, reliable, creative, patient' },
          { title: 'Natural Intonation in Invitations', grammarFocus: 'Warm friendly pitch contours', vocabTheme: 'Party, weekend, coffee, movie night' },
          { title: 'Talking About Favorite Apps & Tech', grammarFocus: 'Infinitives of purpose (to save time)', vocabTheme: 'Productivity, playlists, cloud, notes' },
          { title: 'Catching Up with an Old Friend', grammarFocus: 'Switching between present perfect & past simple', vocabTheme: 'New job, moving, travel, updates' },
        ],
      },
      {
        moduleName: 'Work, Money & Everyday Admin',
        topics: [
          { title: 'Opening a Local Bank Account', grammarFocus: 'Need to / have to + document vocabulary', vocabTheme: 'Debit card, transfer, PIN, statement' },
          { title: 'Talking About Monthly Budgets', grammarFocus: 'Too much / too many / not enough', vocabTheme: 'Rent, savings, bills, subscriptions' },
          { title: 'Pronouncing Numbers, Percentages & Years', grammarFocus: 'Distinguishing 15 vs. 50, 14 vs. 40', vocabTheme: 'Discounts, interest rates, dates' },
          { title: 'Everyday Office Small Talk', grammarFocus: 'Tag questions basics (isn\'t it? right?)', vocabTheme: 'Commute, weather, coffee, weekend' },
          { title: 'Post Office & Package Delivery', grammarFocus: 'Polite requests & tracking details', vocabTheme: 'Parcel, tracking number, fragile, customs' },
          { title: 'Booking a Haircut or Service', grammarFocus: 'Describing preferences & lengths', vocabTheme: 'Trim, appointment, style, tip' },
          { title: 'Talking About Goals for This Year', grammarFocus: 'Will vs. going to for decisions vs. plans', vocabTheme: 'Fitness, English, career, savings' },
          { title: 'Linking Words in Everyday Speech', grammarFocus: 'Consonant-to-vowel linking (pick it up)', vocabTheme: 'Phrasal verbs & casual speech' },
          { title: 'Common Everyday Phrasal Verbs', grammarFocus: 'Get up, look for, turn on, give up', vocabTheme: 'Daily actions & routines' },
          { title: 'City Errands Marathon', grammarFocus: 'Bank, post office & pharmacy tasks', vocabTheme: 'Forms, queues, polite questions' },
        ],
      },
      {
        moduleName: 'Stories, Media & Entertainment',
        topics: [
          { title: 'Recommending a Show or Movie', grammarFocus: 'Relative pronouns basics (who, which, that)', vocabTheme: 'Plot, acting, thriller, soundtrack' },
          { title: 'Talking About Podcasts & YouTube', grammarFocus: 'Frequency expressions (twice a week)', vocabTheme: 'Channel, episode, host, topic' },
          { title: 'Word Stress in Media & Tech Terms', grammarFocus: 'Three-syllable stress (documentary, camera)', vocabTheme: 'Video, editing, audio, creator' },
          { title: 'Giving Simple Book & Game Reviews', grammarFocus: 'So / such + adjective for emphasis', vocabTheme: 'Engaging, predictable, graphics, story' },
          { title: 'Planning a Movie & Dinner Night', grammarFocus: 'Shall we / Why don\'t we / How about', vocabTheme: 'Showtimes, seats, popcorn, sushi' },
          { title: 'Talking About Pets & Nature', grammarFocus: 'Zero conditional (If you..., it...)', vocabTheme: 'Dogs, cats, parks, recycling, plants' },
          { title: 'Weather Forecasts & Packing Smart', grammarFocus: 'Will / won\'t for predictions', vocabTheme: 'Storm, umbrella, layers, sunny' },
          { title: 'Clear /ɪ/ vs /iː/ Vowel Contrasts', grammarFocus: 'Minimal pairs (live/leave, sit/seat)', vocabTheme: 'Everyday high-frequency pairs' },
          { title: 'Sharing a Funny Mistake Story', grammarFocus: 'Past simple + past continuous narrative', vocabTheme: 'Embarrassing moments, laughs' },
          { title: 'Hosting a Dinner Party', grammarFocus: 'Offers, requests & food preferences', vocabTheme: 'Guests, courses, music, drinks' },
        ],
      },
      {
        moduleName: 'A2 Survival Capstone',
        topics: [
          { title: 'Comparing Living in City vs. Suburbs', grammarFocus: 'Comparatives, too & enough', vocabTheme: 'Commute, noise, rent, parks' },
          { title: 'Explaining a Simple How-To Guide', grammarFocus: 'Sequencers & imperatives', vocabTheme: 'Brewing coffee, setting up Wi-Fi' },
          { title: 'Clear /æ/ vs /ɛ/ Vowel Contrasts', grammarFocus: 'Minimal pairs (bad/bed, man/men)', vocabTheme: 'Everyday clarity drills' },
          { title: 'Talking About Future Predictions', grammarFocus: 'Will, might & probably', vocabTheme: 'Remote work, electric cars, AI' },
          { title: 'Solving a Delivery Mix-Up by Phone', grammarFocus: 'Explaining order history & next steps', vocabTheme: 'Order ID, address, replacement' },
          { title: 'Planning a 3-Day Road Trip', grammarFocus: 'Going to, comparatives & suggestions', vocabTheme: 'Route, stops, budget, lodging' },
          { title: 'Talking About Proud Achievements', grammarFocus: 'Present perfect + past simple details', vocabTheme: 'Milestones, exams, projects' },
          { title: 'Natural Pacing in 1-Minute Stories', grammarFocus: 'Pausing at thought groups', vocabTheme: 'Travel & weekend storytelling' },
          { title: 'Everyday Problem-Solving Phrases', grammarFocus: 'Modals (can, should, have to, might)', vocabTheme: 'Backup plans, fixes, compromises' },
          { title: 'Emergency Travel Rebooking', grammarFocus: 'Past explanation + future arrangements', vocabTheme: 'Train strike, hotel, refund' },
          { title: 'Reviewing Uncountable & Quantifiers', grammarFocus: 'Much, many, few, little, plenty', vocabTheme: 'Groceries, time, money, advice' },
          { title: 'Reviewing Present Perfect Signals', grammarFocus: 'Ever, never, just, already, yet, for, since', vocabTheme: 'Recent life updates' },
          { title: 'Pronunciation Check: Past & Plurals', grammarFocus: 'Clean final consonants in connected speech', vocabTheme: 'Worked, asked, months, texts' },
          { title: 'Mock Casual Coffee Interview', grammarFocus: 'Full A2 conversational flow', vocabTheme: 'Background, habits, plans' },
          { title: 'Unit 2 Final Boss: Solo Weekend Trip', grammarFocus: 'Full A2 synthesis across travel & dining', vocabTheme: 'Flights, hotel, clinic, dining, shopping' },
        ],
      },
    ],
  },
  {
    unitNumber: 3,
    unitTitle: 'Independent Speaker',
    cefrLevel: 'B1',
    targetCount: 85,
    modules: [
      {
        moduleName: 'Opinions, Debates & Nuance',
        topics: [
          { title: 'Expressing Balanced Opinions', grammarFocus: 'Gerunds as subjects ("Working remotely...")', vocabTheme: 'Remote work, commute, flexibility' },
          { title: 'Agreeing & Disagreeing Tactfully', grammarFocus: 'Softeners ("I see your point, however...")', vocabTheme: 'Debates, perspectives, compromise' },
          { title: 'Mastering /θ/ and /ð/ TH Sounds', grammarFocus: 'Voiceless /θ/ (think) vs. voiced /ð/ (though)', vocabTheme: 'Think, through, weather, although' },
          { title: 'Explaining Pros and Cons Clearly', grammarFocus: 'Contrast connectors (although, whereas, while)', vocabTheme: 'City life, startups, electric cars' },
          { title: 'Town Hall Community Debate', grammarFocus: 'First conditional for real consequences', vocabTheme: 'Public parks, transit, local budget' },
          { title: 'Imagining Hypothetical Choices', grammarFocus: 'Second conditional (If I were..., I would...)', vocabTheme: 'Career pivots, windfalls, dilemmas' },
          { title: 'Expressing Wishes & Regrets Simply', grammarFocus: 'I wish + past simple / could', vocabTheme: 'Skills, time, languages, habits' },
          { title: 'Rising & Falling Intonation in Opinions', grammarFocus: 'Sounding polite rather than blunt', vocabTheme: 'Feedback, suggestions, debates' },
          { title: 'Cause, Effect & Logical Flow', grammarFocus: 'Because of, due to, therefore, as a result', vocabTheme: 'Delays, trends, habits, productivity' },
          { title: 'Defending Your Choice of Hobby or Tech', grammarFocus: 'Structured opinion (Point, Reason, Example)', vocabTheme: 'Tools, lifestyle, learning methods' },
        ],
      },
      {
        moduleName: 'Narrative Tenses & Storytelling',
        topics: [
          { title: 'Past Habits That Changed', grammarFocus: 'Used to vs. would for past routines', vocabTheme: 'Childhood, old tech, hometowns' },
          { title: 'Setting the Scene with Past Perfect', grammarFocus: 'Past perfect (had + past participle)', vocabTheme: 'Missed flights, unexpected twists' },
          { title: 'Storytelling Rhythm & Dramatic Pauses', grammarFocus: 'Chunking clauses & vocal emphasis', vocabTheme: 'Anecdotes, surprises, turning points' },
          { title: 'Combining All Three Narrative Tenses', grammarFocus: 'Past simple + continuous + perfect', vocabTheme: 'Memorable trips, lucky breaks' },
          { title: 'Reporting a Lost Bag & Insurance Claim', grammarFocus: 'Reported speech (statements & time shifts)', vocabTheme: 'Airlines, receipts, item values' },
          { title: 'Reporting What Someone Asked You', grammarFocus: 'Reported questions (She asked if/where...)', vocabTheme: 'Interviews, customer service, rumors' },
          { title: 'Reporting Advice, Orders & Promises', grammarFocus: 'Reporting verbs (advised, warned, promised)', vocabTheme: 'Doctors, managers, friends' },
          { title: 'Schwa /ə/ & Weak Syllables in Flow', grammarFocus: 'Reducing unstressed vowels naturally', vocabTheme: 'About, support, comfortable, camera' },
          { title: 'News Headlines & Current Events', grammarFocus: 'Passive voice (present & past simple)', vocabTheme: 'Announcements, discoveries, launches' },
          { title: 'Retelling a Wild Travel Story', grammarFocus: 'Full narrative + reported speech', vocabTheme: 'Detours, strangers, resolutions' },
        ],
      },
      {
        moduleName: 'Ongoing Projects & Precision',
        topics: [
          { title: 'Talking About Ongoing Projects', grammarFocus: 'Present perfect continuous (for / since)', vocabTheme: 'Side projects, fitness, coding, study' },
          { title: 'Result vs. Duration in Present Perfect', grammarFocus: 'Present perfect simple vs. continuous', vocabTheme: 'Progress, drafts, milestones' },
          { title: 'Connected Speech: Linking & Elision', grammarFocus: 'Dropping /t/ and /d/ in fast clusters', vocabTheme: 'Next day, last week, kind of' },
          { title: 'Defining People & Tools Precisely', grammarFocus: 'Defining relative clauses (who, which, where)', vocabTheme: 'Apps, colleagues, neighborhoods' },
          { title: 'Adding Extra Detail Seamlessly', grammarFocus: 'Non-defining relative clauses (, which...)', vocabTheme: 'Landmarks, books, mentors' },
          { title: 'Quantifiers for Trends & Data', grammarFocus: 'Plenty of, several, hardly any, none of', vocabTheme: 'Surveys, habits, screen time' },
          { title: 'Making Polite Indirect Questions', grammarFocus: '"Could you tell me where the... is?"', vocabTheme: 'Hotels, offices, inquiries' },
          { title: 'Intonation in Indirect Questions', grammarFocus: 'Polite rising-falling cadence', vocabTheme: 'Service desks, networking' },
          { title: 'Giving Strong & Gentle Advice', grammarFocus: 'Had better, ought to, suggest + -ing', vocabTheme: 'Burnout, study plans, finances' },
          { title: 'Networking Coffee Chat', grammarFocus: 'Indirect questions + ongoing projects', vocabTheme: 'Career path, interests, referrals' },
        ],
      },
      {
        moduleName: 'Career Foundations & Interviews',
        topics: [
          { title: 'Walking Through Your Resume', grammarFocus: 'Present perfect vs. past simple for roles', vocabTheme: 'Responsibilities, achievements, tools' },
          { title: 'Talking About Strengths & Growth Areas', grammarFocus: 'Adjective + preposition (good at, keen on)', vocabTheme: 'Problem-solving, teamwork, focus' },
          { title: 'Word Stress in Career & Action Verbs', grammarFocus: 'Noun vs. verb stress (PROject vs. proJECT)', vocabTheme: 'Record, present, progress, update' },
          { title: 'Explaining Why You Want This Role', grammarFocus: 'Purpose clauses (in order to, so that)', vocabTheme: 'Mission, growth, impact, team' },
          { title: 'First-Round HR Screening Call', grammarFocus: 'Modals of ability & future intentions', vocabTheme: 'Availability, notice period, range' },
          { title: 'Describing a Past Challenge You Solved', grammarFocus: 'Chronological problem-action-result', vocabTheme: 'Deadlines, bugs, collaboration' },
          { title: 'Asking Smart Questions to Interviewers', grammarFocus: 'Polite probing questions', vocabTheme: 'Culture, onboarding, 90-day goals' },
          { title: 'Clear Final Consonants in Formal Speech', grammarFocus: 'Pronouncing -ed, -s, -t, -k clearly', vocabTheme: 'Developed, managed, results, metrics' },
          { title: 'Writing a Crisp Follow-Up Email', grammarFocus: 'Formal vs. semi-formal register', vocabTheme: 'Thank you, takeaways, next steps' },
          { title: 'Mock 5-Minute Job Interview', grammarFocus: 'Combining resume, strengths & questions', vocabTheme: 'Hiring manager Q&A' },
        ],
      },
      {
        moduleName: 'Customer Service & Problem Solving',
        topics: [
          { title: 'Explaining a Billing or Subscription Error', grammarFocus: 'Passive with modals (should be refunded)', vocabTheme: 'Invoice, overcharge, renewal, cancel' },
          { title: 'Negotiating a Fair Compensation', grammarFocus: 'First conditional bargaining ("If you can...")', vocabTheme: 'Credit, upgrade, waiver, loyalty' },
          { title: 'Calm Assertive Tone Under Stress', grammarFocus: 'Controlled pace & downward pitch', vocabTheme: 'Escalations, supervisor, resolution' },
          { title: 'Troubleshooting Tech Issues by Phone', grammarFocus: 'Zero & first conditionals for diagnostics', vocabTheme: 'Restart, error code, router, account' },
          { title: 'Escalating an Unresolved Ticket', grammarFocus: 'Summarizing timeline & requesting action', vocabTheme: 'Case number, follow-up, deadline' },
          { title: 'Understanding Warranty & Return Terms', grammarFocus: 'Conditionals with "unless" & "as long as"', vocabTheme: 'Coverage, wear and tear, proof' },
          { title: 'Writing a Clear Product Review', grammarFocus: 'Balanced contrast (however, on the other hand)', vocabTheme: 'Build quality, value, pros, cons' },
          { title: 'Pronouncing /ʃ/, /tʃ/, /ʒ/ & /dʒ/ Sounds', grammarFocus: 'Minimal pairs (share/chair, cheap/jeep)', vocabTheme: 'Purchase, exchange, measure, charge' },
          { title: 'Handling a Misunderstanding Gracefully', grammarFocus: 'Clarifying intent ("What I meant was...")', vocabTheme: 'Tone, apology, alignment' },
          { title: 'Airline Delay & Hotel Voucher Call', grammarFocus: 'Assertive polite escalation', vocabTheme: 'Rebooking, meal voucher, luggage' },
        ],
      },
      {
        moduleName: 'Culture, Tech & Modern Life',
        topics: [
          { title: 'Social Media & Digital Minimalism', grammarFocus: 'Gerunds vs. infinitives (stop doing vs. to do)', vocabTheme: 'Notifications, focus, algorithms' },
          { title: 'AI Tools in Everyday Work & Study', grammarFocus: 'Modals of possibility (may, might, could)', vocabTheme: 'Automation, prompts, accuracy' },
          { title: 'Pronouncing -tion, -sion & -ity Endings', grammarFocus: 'Penultimate syllable stress rule', vocabTheme: 'Information, decision, productivity' },
          { title: 'Sustainability & Green Habits', grammarFocus: 'Passive voice in present continuous', vocabTheme: 'Renewable, waste, carbon, transit' },
          { title: 'Comparing Cultural Etiquette Abroad', grammarFocus: 'Be supposed to / be allowed to', vocabTheme: 'Tipping, punctuality, greetings' },
          { title: 'Health, Sleep & Mental Energy', grammarFocus: 'Too + adj + to / adj + enough + to', vocabTheme: 'Burnout, deep work, caffeine, rest' },
          { title: 'Personal Finance & Side Hustles', grammarFocus: 'Compound nouns & phrasal verbs (save up)', vocabTheme: 'Freelancing, budget, emergency fund' },
          { title: 'Linking /w/ and /j/ Between Vowels', grammarFocus: 'Smooth vowel-to-vowel glides (go on, see it)', vocabTheme: 'Natural conversational transitions' },
          { title: 'Essential B1 Phrasal Verbs in Context', grammarFocus: 'Figure out, put off, run out of, catch up', vocabTheme: 'Work, study, daily challenges' },
          { title: 'Podcast Guest Mini-Interview', grammarFocus: 'Spontaneous B1 discussion on modern life', vocabTheme: 'Habits, tech, balance' },
        ],
      },
      {
        moduleName: 'Deduction, Speculation & Nuance',
        topics: [
          { title: 'Making Logical Guesses Right Now', grammarFocus: 'Modals of deduction (must be, can\'t be, might)', vocabTheme: 'Clues, assumptions, observations' },
          { title: 'Describing Trends & Charts Simply', grammarFocus: 'Increase, decrease, stay steady + adverbs', vocabTheme: 'Sales, traffic, growth, drop' },
          { title: 'Contrastive Stress for Clarification', grammarFocus: 'Stressing corrected words ("I said TUESDAY")', vocabTheme: 'Dates, prices, names, details' },
          { title: 'Expressing Certainty & Doubt', grammarFocus: 'Definitely, probably, I doubt that...', vocabTheme: 'Forecasts, plans, deadlines' },
          { title: 'Comparing Past & Present Lifestyles', grammarFocus: 'Used to vs. be used to + -ing', vocabTheme: 'Adapting to new cities & routines' },
          { title: 'Getting Used to New Environments', grammarFocus: 'Get used to + noun / -ing', vocabTheme: 'Time zones, weather, new workflows' },
          { title: 'Passive Voice for Processes', grammarFocus: 'How coffee / apps / products are made', vocabTheme: 'Roasted, tested, shipped, deployed' },
          { title: 'Pronouncing Silent Letters Confidently', grammarFocus: 'Receipt, island, subtle, debt, listen', vocabTheme: 'Commonly mispronounced B1 words' },
          { title: 'Summarizing an Article in 30 Seconds', grammarFocus: 'Main idea + supporting detail framing', vocabTheme: 'Headlines, key points, takeaways' },
          { title: 'Mystery Scenario Deduction Game', grammarFocus: 'Modals of deduction & reasoning', vocabTheme: 'Clues, timeline, suspects' },
        ],
      },
      {
        moduleName: 'B1 Independent Capstone',
        topics: [
          { title: 'Structuring a 2-Minute Mini Presentation', grammarFocus: 'Signposting (First, Moving on, To wrap up)', vocabTheme: 'Topics, transitions, conclusions' },
          { title: 'Handling Follow-Up Questions Smoothly', grammarFocus: 'Buying time ("That\'s a great question...")', vocabTheme: 'Clarification, examples, honesty' },
          { title: 'Rhythm & Fluency: Avoiding Choppy Speech', grammarFocus: 'Function word reduction & phrasing', vocabTheme: 'Natural spoken transitions' },
          { title: 'Third Conditional Introduction', grammarFocus: 'If I had known..., I would have...', vocabTheme: 'Past regrets & alternate outcomes' },
          { title: 'Negotiating Group Travel Plans', grammarFocus: 'Compromise, preferences & conditionals', vocabTheme: 'Budget, itinerary, pacing' },
          { title: 'Describing a Memorable Learning Experience', grammarFocus: 'Narrative tenses + reflection', vocabTheme: 'Breakthroughs, mentors, practice' },
          { title: 'Debating Remote vs. Office Work', grammarFocus: 'Balanced arguments & softeners', vocabTheme: 'Collaboration, focus, commute' },
          { title: 'Pronunciation Audit: TH, Schwa & Linking', grammarFocus: 'Integrated B1 phonetic mastery drill', vocabTheme: 'Connected conversational paragraphs' },
          { title: 'Writing & Speaking Concisely', grammarFocus: 'Eliminating filler & redundant phrases', vocabTheme: 'Clear summaries & updates' },
          { title: 'Solving a Group Project Conflict', grammarFocus: 'Tactful feedback & proposals', vocabTheme: 'Roles, deadlines, fairness' },
          { title: 'Reviewing Conditionals 0, 1, 2 & 3', grammarFocus: 'Choosing the right conditional fast', vocabTheme: 'Real vs. hypothetical situations' },
          { title: 'Reviewing Relative Clauses & Passives', grammarFocus: 'Building complex B1 sentences', vocabTheme: 'Descriptions & processes' },
          { title: 'Pronunciation Shadowing: TED-Style Intro', grammarFocus: 'Pacing, emphasis & pitch variety', vocabTheme: 'Engaging public speaking' },
          { title: 'Simulated Travel Crisis & Insurance Call', grammarFocus: 'Reported speech, deductions & requests', vocabTheme: 'Flight cancellation, claims, rerouting' },
          { title: 'Unit 3 Final Boss: Independent Global Speaker', grammarFocus: 'Full B1 synthesis across work, travel & debate', vocabTheme: 'Opinions, stories, interviews, solutions' },
        ],
      },
    ],
  },
  {
    unitNumber: 4,
    unitTitle: 'Workplace & Tech Fluency',
    cefrLevel: 'B2',
    targetCount: 85,
    modules: [
      {
        moduleName: 'Agile Teams & Engineering Comms',
        topics: [
          { title: 'Running a Crisp Daily Standup', grammarFocus: 'Concise status framing (present perfect + plan)', vocabTheme: 'Blockers, tickets, PRs, handoffs' },
          { title: 'Flagging Blockers Without Sounding Defensive', grammarFocus: 'Objective framing & passive where tactful', vocabTheme: 'Dependencies, bandwidth, ETA, risk' },
          { title: 'Tech Acronyms & Compound Noun Stress', grammarFocus: 'Stress on API, CI/CD, database, architecture', vocabTheme: 'Kubernetes, latency, throughput, cache' },
          { title: 'Explaining Technical Trade-Offs', grammarFocus: 'Contrast clauses (despite, in spite of, whereas)', vocabTheme: 'Scalability, cost, complexity, speed' },
          { title: 'Sprint Retro & Blocker Resolution', grammarFocus: 'Third conditional ("If we had scoped...")', vocabTheme: 'Root cause, post-mortem, action items' },
          { title: 'Giving Constructive Code Review Feedback', grammarFocus: 'Hedging modals (might want to, could we)', vocabTheme: 'Edge cases, readability, refactor, tests' },
          { title: 'Receiving Tough Feedback Professionally', grammarFocus: 'Acknowledging & clarifying next steps', vocabTheme: 'Alignment, iteration, ownership' },
          { title: 'Pronouncing Tech & SaaS Jargon Clearly', grammarFocus: 'Multi-syllable stress (infrastructure, schema)', vocabTheme: 'Deployment, migration, telemetry, webhook' },
          { title: 'Speculating About Production Bugs', grammarFocus: 'Past modals of deduction (must have, might have)', vocabTheme: 'Logs, regression, memory leak, rollback' },
          { title: 'Live Incident Triage Bridge Call', grammarFocus: 'Urgent clear status updates & delegation', vocabTheme: 'Severity, mitigation, ETA, comms' },
        ],
      },
      {
        moduleName: 'Meetings, Alignment & Stakeholder Pushback',
        topics: [
          { title: 'Opening & Setting a Meeting Agenda', grammarFocus: 'Future continuous ("We\'ll be covering...")', vocabTheme: 'Objectives, timebox, outcomes' },
          { title: 'Interrupting & Jumping In Politely', grammarFocus: 'Discourse markers ("If I could jump in...")', vocabTheme: 'Cross-functional syncs, remote calls' },
          { title: 'Vocal Clarity on Zoom & Remote Calls', grammarFocus: 'Articulation, pacing & downward endings', vocabTheme: 'Audio clarity, turn-taking, check-ins' },
          { title: 'Bridging Back When Discussions Drift', grammarFocus: 'Polite steering ("Let\'s park that for now")', vocabTheme: 'Parking lot, scope, timecheck' },
          { title: 'Closing with Clear Action Items', grammarFocus: 'Assigning owners & deadlines precisely', vocabTheme: 'Takeaways, DRI, follow-up, due date' },
          { title: 'Managing Scope Creep Tactfully', grammarFocus: 'Conditional trade-offs ("If we add X, Y slips")', vocabTheme: 'Prioritization, backlog, trade-offs' },
          { title: 'Saying No to Unrealistic Deadlines', grammarFocus: 'Polite refusal + constructive alternatives', vocabTheme: 'Capacity, phased rollout, MVP' },
          { title: 'Intonation for Diplomatic Disagreement', grammarFocus: 'Softening pitch vs. sounding confrontational', vocabTheme: 'Pushback, alignment, concerns' },
          { title: 'Handling Skeptical Stakeholder Pushback', grammarFocus: 'Concessive clauses (even though, granted that)', vocabTheme: 'Risk mitigation, proof points, buy-in' },
          { title: 'Cross-Functional Roadmap Alignment', grammarFocus: 'Synthesizing engineering, product & design views', vocabTheme: 'Milestones, dependencies, sign-off' },
        ],
      },
      {
        moduleName: 'Product Demos & Data Storytelling',
        topics: [
          { title: 'Framing the User Problem Before the Demo', grammarFocus: 'Cleft sentences ("What users struggle with is...")', vocabTheme: 'Pain points, friction, workflow' },
          { title: 'Narrating a Live Product Walkthrough', grammarFocus: 'Present simple + participle clauses', vocabTheme: 'Dashboard, click-through, latency, UX' },
          { title: 'Pacing, Pauses & Emphasis in Demos', grammarFocus: 'Strategic 1-second pauses before key metrics', vocabTheme: 'Highlights, aha-moment, transitions' },
          { title: 'Describing Metric Surges & Plateaus', grammarFocus: 'Verbs & prepositions of change (surge by, dip to)', vocabTheme: 'Conversion, retention, churn, ARR' },
          { title: 'Pitching a New Feature Proposal', grammarFocus: 'Non-defining relative clauses for ROI context', vocabTheme: 'Adoption, impact, effort, hypothesis' },
          { title: 'Explaining A/B Test Results Objectively', grammarFocus: 'Distinguishing correlation vs. causation', vocabTheme: 'Variant, sample size, uplift, baseline' },
          { title: 'Recovering Gracefully When a Demo Breaks', grammarFocus: 'Calm pivot phrases & backup framing', vocabTheme: 'Staging, fallback, walkthrough' },
          { title: 'Pronouncing Financial & Metric Figures', grammarFocus: 'Millions, basis points, decimals & ratios', vocabTheme: 'YoY, QoQ, CAC, LTV, margin' },
          { title: 'Simplifying Complex Workflows for Non-Tech', grammarFocus: 'Analogies & plain-English paraphrasing', vocabTheme: 'Pipelines, APIs, security, automation' },
          { title: 'Executive Feature Review Demo', grammarFocus: 'Problem, demo, metrics & Q&A combined', vocabTheme: 'Roadmap, launch readiness, KPIs' },
        ],
      },
      {
        moduleName: 'Client Discovery & Consulting',
        topics: [
          { title: 'Building Rapport on a First Client Call', grammarFocus: 'Warm open-ended questions & small talk', vocabTheme: 'Context, goals, industry, team' },
          { title: 'Asking Deep Discovery Questions', grammarFocus: 'Probing follow-ups ("Walk me through...")', vocabTheme: 'Bottlenecks, budget, current stack' },
          { title: 'Active Listening & Paraphrasing Back', grammarFocus: '"So if I\'m hearing you right..."', vocabTheme: 'Confirmation, requirements, nuances' },
          { title: 'Scoping Deliverables & Boundaries', grammarFocus: 'Precise future forms & exclusions', vocabTheme: 'Statement of work, milestones, handoff' },
          { title: 'Client Discovery & Requirements Call', grammarFocus: 'Probing, paraphrasing & next-step framing', vocabTheme: 'Timeline, stakeholders, constraints' },
          { title: 'Presenting Pricing & Value Without Apology', grammarFocus: 'Value-anchored framing & confident tone', vocabTheme: 'ROI, tiers, retainer, licensing' },
          { title: 'Handling Price & Timeline Objections', grammarFocus: 'Acknowledge, isolate & reframe', vocabTheme: 'Phase 1, pilot, total cost of ownership' },
          { title: 'Vocal Confidence in Client Presentations', grammarFocus: 'Eliminating uptalk on declarative statements', vocabTheme: 'Authority, trust, clarity' },
          { title: 'Delivering Bad News to a Client Early', grammarFocus: 'Transparency + immediate mitigation plan', vocabTheme: 'Delay, root cause, revised ETA' },
          { title: 'B2B Proposal Walkthrough & Q&A', grammarFocus: 'Full client pitch & objection handling', vocabTheme: 'Scope, SLA, onboarding, sign-off' },
        ],
      },
      {
        moduleName: 'Senior Interviews & Career Growth',
        topics: [
          { title: 'Mastering the STAR Behavioral Framework', grammarFocus: 'Past perfect for Situation + crisp Past Simple', vocabTheme: 'Situation, task, action, measurable result' },
          { title: 'Talking About Leadership Without Authority', grammarFocus: 'Participle clauses ("Having aligned both teams...")', vocabTheme: 'Influence, consensus, mentorship' },
          { title: 'Pronouncing High-Impact Resume Verbs', grammarFocus: 'Syllable stress (architected, spearheaded, scaled)', vocabTheme: 'Optimized, migrated, launched, reduced' },
          { title: 'Explaining a Major Failure & Lesson Learned', grammarFocus: 'Mixed conditionals ("If we hadn\'t..., we wouldn\'t...")', vocabTheme: 'Accountability, post-mortem, growth' },
          { title: 'System Design Verbalization Basics', grammarFocus: 'Structuring top-down (requirements -> components)', vocabTheme: 'Load balancer, queue, sharding, SLA' },
          { title: 'Negotiating Job Offers & Compensation', grammarFocus: 'Polite anchoring & conditional framing', vocabTheme: 'Base salary, equity, bonus, level' },
          { title: 'Asking for a Promotion or Raise', grammarFocus: 'Evidence-based framing & future value', vocabTheme: 'Scope expansion, impact, calibration' },
          { title: 'Pacing & Confidence in Long Interview Answers', grammarFocus: 'Keeping answers under 2 minutes with signposts', vocabTheme: 'Concision, structure, punchline' },
          { title: 'Navigating Performance Reviews', grammarFocus: 'Balanced self-reflection & goal setting', vocabTheme: 'Strengths, blind spots, career ladder' },
          { title: 'Senior Engineering / PM Panel Interview', grammarFocus: 'STAR, trade-offs & mixed conditionals', vocabTheme: 'Architecture, roadmap, conflict' },
        ],
      },
      {
        moduleName: 'Async Writing & Workplace Grammar',
        topics: [
          { title: 'Writing Crisp TL;DR Slack & Email Updates', grammarFocus: 'Nominalization vs. punchy active voice', vocabTheme: 'TL;DR, status, blockers, ask' },
          { title: 'Delegating & Following Up Without Micromanaging', grammarFocus: 'Causative structures (have/get something done)', vocabTheme: 'Ownership, check-in, support, deadline' },
          { title: 'Pronouncing Commonly Confused Business Words', grammarFocus: 'Suite/sweet, desert/dessert, resume/résumé', vocabTheme: 'Colleague, schedule, niche, archive' },
          { title: 'Writing Effective Escalation Messages', grammarFocus: 'Neutral factual tone & clear options', vocabTheme: 'Impact, options, recommendation, deadline' },
          { title: 'Documenting Architecture & RFC Decisions', grammarFocus: 'Formal passive & precise connectors', vocabTheme: 'Context, alternatives, decision, risks' },
          { title: 'Discussing AI Governance & Compliance', grammarFocus: 'Future continuous & future perfect ("By Q4, we will have...")', vocabTheme: 'Provenance, audit, transparency, policy' },
          { title: 'Giving Written & Spoken Praise Meaningfully', grammarFocus: 'Specific impact framing', vocabTheme: 'Shoutout, ownership, craft, execution' },
          { title: 'Connected Speech in Fast Workplace Idioms', grammarFocus: 'Natural rhythm in "circle back", "touch base"', vocabTheme: 'Bandwidth, align, deep dive, unblock' },
          { title: 'High-Frequency Workplace Phrasal Verbs', grammarFocus: 'Roll out, ramp up, iron out, follow through', vocabTheme: 'Launches, onboarding, execution' },
          { title: 'Async Crisis Comms & Stakeholder Digest', grammarFocus: 'Executive summary + action plan', vocabTheme: 'Outage, customer impact, ETA' },
        ],
      },
      {
        moduleName: 'Advanced B2 Grammar & Fluency Drills',
        topics: [
          { title: 'Mixed Conditionals for Past-to-Present Impact', grammarFocus: 'If + past perfect, would + base verb', vocabTheme: 'Tech debt, hiring, strategy choices' },
          { title: 'Wishes & Regrets About Past Decisions', grammarFocus: 'I wish / If only + past perfect', vocabTheme: 'Product bets, timing, preparation' },
          { title: 'Stress Shifts in Noun/Verb/Adjective Families', grammarFocus: 'ANalyze / aNALysis / anaLYTical', vocabTheme: 'Strategy, economy, photograph, automate' },
          { title: 'Participle Clauses for Concise Explanations', grammarFocus: 'Built with..., Designed to..., Having tested...', vocabTheme: 'System overviews, case studies' },
          { title: 'Emphatic "Do/Does/Did" in Persuasion', grammarFocus: '"We DO need to address latency first"', vocabTheme: 'Prioritization, conviction, nuance' },
          { title: 'Reporting Complex Multi-Party Discussions', grammarFocus: 'Distancing & summarizing viewpoints', vocabTheme: 'Consensus, dissent, compromise' },
          { title: 'Future Perfect for Project Milestones', grammarFocus: 'Will have + past participle by [date]', vocabTheme: 'Q3 launch, migration, hiring goals' },
          { title: 'Intonation for Lists & Parallel Points', grammarFocus: 'Rising on items 1–2, falling on final item', vocabTheme: 'Key benefits, pillars, deliverables' },
          { title: 'Hedging Claims with Precision', grammarFocus: 'Tend to, appears to, is likely to, arguably', vocabTheme: 'Research findings, market forecasts' },
          { title: 'Quarterly Business Review (QBR) Dry Run', grammarFocus: 'Metrics, retrospectives & Q+1 roadmap', vocabTheme: 'Wins, misses, priorities' },
        ],
      },
      {
        moduleName: 'B2 Workplace Capstone',
        topics: [
          { title: 'Leading a Design Critique Session', grammarFocus: 'Constructive hedging & user-centric framing', vocabTheme: 'Usability, hierarchy, edge cases' },
          { title: 'Onboarding a New Remote Teammate', grammarFocus: 'Clear step-by-step explanations & empathy', vocabTheme: 'Repos, rituals, culture, expectations' },
          { title: 'Pronunciation Check: Rhythm & Stress in Tech', grammarFocus: 'Full B2 spoken fluency calibration', vocabTheme: 'Architecture & product narratives' },
          { title: 'Defending Technical Debt Paydown to PMs', grammarFocus: 'Translating tech risk into business impact', vocabTheme: 'Velocity, reliability, maintenance' },
          { title: 'Vendor Evaluation & Security Review Call', grammarFocus: 'Probing questions & compliance terms', vocabTheme: 'SOC2, encryption, SLA, pricing' },
          { title: 'Running an Effective Post-Mortem', grammarFocus: 'Blameless language & preventive actions', vocabTheme: 'Timeline, contributing factors, guardrails' },
          { title: 'Synthesizing Customer Feedback Themes', grammarFocus: 'Quantifiers + qualitative evidence', vocabTheme: 'Friction, feature requests, NPS' },
          { title: 'Shadowing a Product Launch Keynote', grammarFocus: 'Vocal energy, pacing & emphasis', vocabTheme: 'Storytelling, reveal, call to action' },
          { title: 'Handling Live Q&A on Tough Trade-Offs', grammarFocus: 'Concession-then-pivot framing', vocabTheme: 'Roadmap cuts, resource limits' },
          { title: 'Cross-Timezone Collaboration Workshop', grammarFocus: 'Async norms & clear handoffs', vocabTheme: 'Documentation, overlap hours' },
          { title: 'Reviewing Past Modals & Mixed Conditionals', grammarFocus: 'Rapid diagnostic & post-mortem grammar', vocabTheme: 'Incidents & lessons learned' },
          { title: 'Reviewing Cleft Sentences & Participles', grammarFocus: 'Polishing presentation rhetoric', vocabTheme: 'Executive summaries & demos' },
          { title: 'Pronunciation Drill: Confident Downward Pitch', grammarFocus: 'Sounding decisive in leadership moments', vocabTheme: 'Recommendations & sign-offs' },
          { title: 'High-Stakes Client Escalation Call', grammarFocus: 'Empathy, accountability & recovery plan', vocabTheme: 'SLA breach, root cause, goodwill' },
          { title: 'Unit 4 Final Boss: Live Product Launch War-Room', grammarFocus: 'Full B2 synthesis: triage, hedging, comms', vocabTheme: 'Rollback, comms, executive alignment' },
        ],
      },
    ],
  },
  {
    unitNumber: 5,
    unitTitle: 'Executive & Negotiation',
    cefrLevel: 'C1',
    targetCount: 85,
    modules: [
      {
        moduleName: 'Strategic Vision & Boardroom Presence',
        topics: [
          { title: 'Framing Multi-Year Strategic Vision', grammarFocus: 'Negative inversion ("Not only did we..., Rarely have...")', vocabTheme: 'Moat, positioning, horizon, thesis' },
          { title: 'Opening a Board Meeting with Authority', grammarFocus: 'Fronting for executive focus', vocabTheme: 'Agenda, headline metrics, governance' },
          { title: 'Vocal Authority & Measured Cadence', grammarFocus: 'Strategic pausing, breath control & low pitch', vocabTheme: 'Gravitas, conviction, boardroom pace' },
          { title: 'Diplomatic Disagreement in the C-Suite', grammarFocus: 'Subjunctive & formal hedging ("It is imperative that...")', vocabTheme: 'Fiduciary duty, risk appetite, alignment' },
          { title: 'Aligning Competing Executive Priorities', grammarFocus: 'Synthesizing tension into shared objectives', vocabTheme: 'Capital allocation, trade-offs, synergy' },
          { title: 'Presenting Quarterly Financial Performance', grammarFocus: 'Precision modifiers (marginally, substantially)', vocabTheme: 'EBITDA, burn rate, runway, gross margin' },
          { title: 'Explaining a Strategic Pivot Clearly', grammarFocus: 'Reframing sunk costs into forward momentum', vocabTheme: 'Inflection point, conviction, reallocation' },
          { title: 'Emphasis Through Pitch & Pause Contrast', grammarFocus: 'Highlighting strategic turning points vocally', vocabTheme: 'Keynotes, town halls, board decks' },
          { title: 'Evaluating M&A & Partnership Synergies', grammarFocus: 'Complex noun phrases & conditional caveats', vocabTheme: 'Due diligence, integration, valuation' },
          { title: 'Boardroom Strategy Defense', grammarFocus: 'Inversion, subjunctive & financial precision', vocabTheme: 'Guidance, capital efficiency, moat' },
        ],
      },
      {
        moduleName: 'High-Stakes Negotiation & Deals',
        topics: [
          { title: 'Setting the Anchor in Enterprise Deals', grammarFocus: 'Conditional bargaining (provided that, on condition that)', vocabTheme: 'ACV, multi-year, tiering, value' },
          { title: 'Making Strategic Concessions', grammarFocus: 'Reciprocal framing ("If we move on X, we\'d need Y")', vocabTheme: 'Give-and-get, terms, flexibility' },
          { title: 'Calm Pace & Silence as a Negotiation Tool', grammarFocus: 'Holding silence & neutral vocal tone', vocabTheme: 'Counteroffer, leverage, composure' },
          { title: 'Navigating Procurement & Legal Redlines', grammarFocus: 'Precise conditional clauses & qualifiers', vocabTheme: 'Indemnity, liability cap, SLA, renewal' },
          { title: 'Closing an Enterprise B2B Pilot', grammarFocus: 'Success criteria & conversion triggers', vocabTheme: 'Champion, procurement, rollout, KPI' },
          { title: 'Handling Aggressive Lowball Offers', grammarFocus: 'Firm non-defensive reframing', vocabTheme: 'Market benchmark, scope reduction, walk-away' },
          { title: 'Negotiating Partnership Revenue Shares', grammarFocus: 'Proportional & tiered condition framing', vocabTheme: 'Co-selling, referral, exclusivity, floor' },
          { title: 'Intonation for Firm Boundaries', grammarFocus: 'Warm yet unyielding final falling tone', vocabTheme: 'Non-negotiables, policy, timeline' },
          { title: 'Breaking a Negotiation Deadlock', grammarFocus: 'Creative third-option framing ("What if we structured...")', vocabTheme: 'Milestone payments, phased scope' },
          { title: 'Enterprise Contract Final Sign-Off', grammarFocus: 'Full C1 negotiation & redline resolution', vocabTheme: 'Term sheet, SLA, executive sponsor' },
        ],
      },
      {
        moduleName: 'Investor Pitches & Fundraising',
        topics: [
          { title: 'Crafting an Unforgettable 60-Second Hook', grammarFocus: 'Rhetorical triads & parallel structure', vocabTheme: 'Category, urgency, unfair advantage' },
          { title: 'Articulating Market Size & Why Now', grammarFocus: 'Analytical contrast & macro framing', vocabTheme: 'TAM, tailwinds, regulatory shift, adoption' },
          { title: 'Vocal Energy & Storytelling Arc in Pitches', grammarFocus: 'Dynamic range between problem and vision', vocabTheme: 'Stakes, traction, momentum' },
          { title: 'Explaining Unit Economics & Retention', grammarFocus: 'Precision quantitative phrasing', vocabTheme: 'Payback period, net dollar retention, cohort' },
          { title: 'Addressing Competitive Moat Questions', grammarFocus: 'Concession-then-differentiation ("While X..., our...")', vocabTheme: 'Defensibility, switching costs, data' },
          { title: 'Handling Skeptical Partner Q&A', grammarFocus: 'Mixed conditionals & calm evidence', vocabTheme: 'Bear case, assumptions, sensitivity' },
          { title: 'Discussing Valuation & Round Dynamics', grammarFocus: 'Tactful signaling without overplaying hand', vocabTheme: 'Lead investor, dilution, milestones' },
          { title: 'Eliminating Filler Words Under Pressure', grammarFocus: 'Replacing "um/like" with silent micro-pauses', vocabTheme: 'Composure, clarity, authority' },
          { title: 'Closing the Pitch with a Clear Ask', grammarFocus: 'Direct future-oriented commitment language', vocabTheme: 'Use of funds, 18-month milestones' },
          { title: 'Series A Partner Pitch & Grill', grammarFocus: 'Full investor presentation & tough Q&A', vocabTheme: 'Thesis, traction, moat, unit economics' },
        ],
      },
      {
        moduleName: 'Crisis Comms, PR & Policy',
        topics: [
          { title: 'Drafting a Transparent Crisis Statement', grammarFocus: 'Distancing & passive reporting ("It is understood that")', vocabTheme: 'Accountability, remediation, trust' },
          { title: 'Addressing Media & Press Inquiries', grammarFocus: 'Bridging techniques ("The core issue here is...")', vocabTheme: 'On the record, statement, verification' },
          { title: 'Measured Empathy in Crisis Delivery', grammarFocus: 'Slower tempo & sincere pitch modulation', vocabTheme: 'Affected users, apology, commitment' },
          { title: 'Briefing Regulators & Compliance Auditors', grammarFocus: 'Formal precision & evidence citation', vocabTheme: 'Mandate, governance, controls, attestation' },
          { title: 'Communicating Layoffs or Restructuring', grammarFocus: 'Dignified, unambiguous, compassionate framing', vocabTheme: 'Transition, support, clarity, respect' },
          { title: 'Analyzing Regulatory & Policy Impact', grammarFocus: 'Complex noun phrases & participle modifiers', vocabTheme: 'Enforcement, compliance, liability, grace period' },
          { title: 'Defending Ethical AI & Provenance Standards', grammarFocus: 'Principled argumentation & formal register', vocabTheme: 'Authenticity, C2PA, transparency, trust' },
          { title: 'Pronouncing Formal Latinate Vocabulary', grammarFocus: 'Stress shifts in executive & legal terms', vocabTheme: 'Jurisdiction, accountability, remediation' },
          { title: 'Rebuilding Trust After a Public Misstep', grammarFocus: 'Past acknowledgment + verifiable future commitments', vocabTheme: 'Audit, transparency report, guardrails' },
          { title: 'Live Press & Stakeholder Crisis Briefing', grammarFocus: 'Bridging, empathy & regulatory precision', vocabTheme: 'Incident, remediation, Q&A' },
        ],
      },
      {
        moduleName: 'Executive Leadership & People',
        topics: [
          { title: 'Delivering High-Candor Executive Feedback', grammarFocus: 'Empathetic framing & modal perfects (could have)', vocabTheme: 'Blind spots, impact, expectations' },
          { title: 'Mediating Conflict Between Senior Leaders', grammarFocus: 'Neutralizing language & shared-goal reframing', vocabTheme: 'Alignment, friction, charter, resolution' },
          { title: 'Warmth + Authority Vocal Balance', grammarFocus: 'Avoiding robotic stiffness while staying firm', vocabTheme: 'Mentorship, coaching, trust' },
          { title: 'Coaching High Performers Through Burnout', grammarFocus: 'Open reflective questioning & active support', vocabTheme: 'Sustainability, delegation, boundaries' },
          { title: 'Running an All-Hands Town Hall', grammarFocus: 'Inspiring rhetoric + transparent Q&A', vocabTheme: 'Culture, wins, headwinds, mission' },
          { title: 'Cross-Cultural Executive Nuance', grammarFocus: 'Register shifting (direct vs. high-context)', vocabTheme: 'Hierarchy, consensus, rapport, diplomacy' },
          { title: 'Writing Board-Ready Executive Memos', grammarFocus: 'Cohesive devices & pyramid principle structure', vocabTheme: 'BLUF, recommendation, trade-offs, appendix' },
          { title: 'Pronunciation & Rhythm in Keynote Openings', grammarFocus: 'Anaphora, contrast & deliberate cadence', vocabTheme: 'Hook, stakes, call to action' },
          { title: 'Moderating an Industry Panel Discussion', grammarFocus: 'Ellipsis, substitution & lively bridging', vocabTheme: 'Panelists, synthesis, audience Q&A' },
          { title: 'Executive Conflict & Turnaround Workshop', grammarFocus: 'Mediation, candor & alignment', vocabTheme: 'Ownership, reset, accountability' },
        ],
      },
      {
        moduleName: 'Analytical Synthesis & Impromptu Speaking',
        topics: [
          { title: 'Synthesizing Conflicting Research Reports', grammarFocus: 'Fronting & cleft clauses for analytical contrast', vocabTheme: 'Corroborate, diverge, caveat, methodology' },
          { title: 'Impromptu Speaking Under Time Pressure', grammarFocus: 'PREP framework (Point, Reason, Example, Point)', vocabTheme: 'Spontaneous questions, executive presence' },
          { title: 'Natural Discourse Markers for Buying Time', grammarFocus: 'Smooth transitions without sounding hesitant', vocabTheme: 'Let\'s unpack that, From a macro view' },
          { title: 'Evaluating Risk vs. Asymmetric Upside', grammarFocus: 'Hypothetical inversion ("Were we to delay...")', vocabTheme: 'Downside protection, optionality, bet' },
          { title: 'Debating Macro Trends & Industry Shifts', grammarFocus: 'Nuanced hedging & counter-examples', vocabTheme: 'Commoditization, consolidation, disruption' },
          { title: 'Distilling 1-Hour Meetings into 60 Seconds', grammarFocus: 'High-density appositives & summary framing', vocabTheme: 'Decisions, open questions, owners' },
          { title: 'Spotting & Countering Logical Fallacies', grammarFocus: 'Polite analytical pushback', vocabTheme: 'Premise, survivorship bias, false dichotomy' },
          { title: 'Intonation for Rhetorical Questions', grammarFocus: 'Engaging audiences without expecting answers', vocabTheme: 'Persuasion, reflection, emphasis' },
          { title: 'Advanced C1 Phrasal Verbs in Leadership', grammarFocus: 'Phase out, shore up, double down, boil down to', vocabTheme: 'Strategy, execution, focus' },
          { title: 'Live Fireside Chat & Impromptu Q&A', grammarFocus: 'Synthesis, humor & spontaneous precision', vocabTheme: 'Leadership lessons, market outlook' },
        ],
      },
      {
        moduleName: 'C1 Rhetoric & Stylistic Mastery',
        topics: [
          { title: 'Inversion Beyond "Not Only"', grammarFocus: 'Little did we know / Seldom have / Only then', vocabTheme: 'Case studies, turnarounds, keynotes' },
          { title: 'Subjunctive & Formal Mandates', grammarFocus: 'Recommend that he be / Insist that it remain', vocabTheme: 'Governance, policy, legal, board' },
          { title: 'Contrastive Stress in Complex Arguments', grammarFocus: 'Guiding listener attention in long sentences', vocabTheme: 'Debates, essays, proposals' },
          { title: 'Ellipsis & Substitution for Crisp Flow', grammarFocus: 'Avoiding clumsy repetition ("so do we", "if so")', vocabTheme: 'Natural executive dialogue' },
          { title: 'Advanced Concession Structures', grammarFocus: 'Much as I appreciate / Albeit / Notwithstanding', vocabTheme: 'Diplomacy, nuance, caveats' },
          { title: 'Nominalization for Formal Briefings', grammarFocus: 'Turning clauses into crisp noun phrases', vocabTheme: 'Reports, whitepapers, briefs' },
          { title: 'Avoiding Corporate Buzzword Bloat', grammarFocus: 'Translating jargon into vivid plain English', vocabTheme: 'Clarity, honesty, precision' },
          { title: 'Shadowing a World-Class Keynote Speech', grammarFocus: 'Cadence, pause timing & vocal resonance', vocabTheme: 'Visionary storytelling' },
          { title: 'Handling Hostile or Loaded Questions', grammarFocus: 'Reframing the premise calmly', vocabTheme: 'Press, debates, tough boards' },
          { title: 'Policy Debate & Counter-Argument', grammarFocus: 'Inversion, concession & evidence', vocabTheme: 'AI regulation, privacy, innovation' },
        ],
      },
      {
        moduleName: 'C1 Executive Capstone',
        topics: [
          { title: 'Leading a Company-Wide Strategy Offsite', grammarFocus: 'Vision, alignment & interactive Q&A', vocabTheme: 'Annual plan, bets, culture' },
          { title: 'Negotiating a Strategic Joint Venture', grammarFocus: 'Complex conditional structures & governance', vocabTheme: 'IP, revenue share, exit clauses' },
          { title: 'Pronunciation Audit: Executive Gravitas', grammarFocus: 'Stress, cadence & crisp endings', vocabTheme: 'Boardroom & keynote delivery' },
          { title: 'Defending an Unpopular Long-Term Bet', grammarFocus: 'Principled conviction + empirical caveats', vocabTheme: 'R&D, patience, competitive moat' },
          { title: 'Interviewing a VP or C-Level Candidate', grammarFocus: 'Probing leadership depth & culture fit', vocabTheme: 'Track record, judgment, scale' },
          { title: 'Presenting Annual Guidance to Analysts', grammarFocus: 'Precision modifiers & cautious optimism', vocabTheme: 'Forecast, headwinds, operating leverage' },
          { title: 'Navigating Cross-Border Legal Negotiations', grammarFocus: 'Formal qualifiers & diplomatic persistence', vocabTheme: 'Jurisdiction, compliance, milestones' },
          { title: 'Impromptu 2-Minute Executive Briefing', grammarFocus: 'Zero-prep structured clarity', vocabTheme: 'Crisis, opportunity, recommendation' },
          { title: 'Reviewing Inversion, Subjunctive & Clefts', grammarFocus: 'Rapid C1 structural mastery', vocabTheme: 'High-register persuasion' },
          { title: 'Reviewing Negotiation & Hedging Nuance', grammarFocus: 'Calibrating directness to context', vocabTheme: 'Deals, boards, peers' },
          { title: 'Shadowing an Investor Day Q&A', grammarFocus: 'Composure & analytical rhythm', vocabTheme: 'Financials & strategy' },
          { title: 'Writing & Delivering a Turnaround Plan', grammarFocus: 'Diagnosis, hard choices & rallying tone', vocabTheme: 'Focus, execution, accountability' },
          { title: 'Vocal Polish: Eliminating Hesitation & Uptalk', grammarFocus: 'Authoritative executive delivery', vocabTheme: 'Declarative confidence' },
          { title: 'Mock Boardroom Crisis & Pivot Vote', grammarFocus: 'High-stakes persuasion & consensus', vocabTheme: 'Runway, restructuring, approval' },
          { title: 'Unit 5 Final Boss: Full C-Suite Turnaround', grammarFocus: 'Full C1 synthesis: inversion, bargaining, gravitas', vocabTheme: 'Board, investors, press, leadership' },
        ],
      },
    ],
  },
  {
    unitNumber: 6,
    unitTitle: 'Native Mastery & Idioms',
    cefrLevel: 'C2',
    targetCount: 80,
    modules: [
      {
        moduleName: 'Idioms, Collocations & Figurative Depth',
        topics: [
          { title: 'Everyday American & British Idioms', grammarFocus: 'Fixed idiomatic expressions in natural context', vocabTheme: 'Ballpark, silver lining, bite the bullet' },
          { title: 'Business & Strategy Metaphors', grammarFocus: 'Extended metaphors without mixing them', vocabTheme: 'Move the needle, low-hanging fruit, tailwind' },
          { title: 'Native Rhythm: T-Flapping & Assimilation', grammarFocus: 'American flap /ɾ/ (water, better) & linking', vocabTheme: 'Rapid natural conversational speech' },
          { title: 'Precision Collocations & Near-Synonyms', grammarFocus: 'Mitigate vs. alleviate, staunch vs. ardent', vocabTheme: 'Journalistic, academic & executive nuance' },
          { title: 'Unscripted Idiomatic Storytelling', grammarFocus: 'Weaving idioms naturally without forcing them', vocabTheme: 'Anecdotes, mishaps, breakthroughs' },
          { title: 'Figurative Phrasal Verbs at C2', grammarFocus: 'Pan out, zero in on, flesh out, chalk up to', vocabTheme: 'Outcomes, analysis, creativity' },
          { title: 'Subtlety, Irony & British Understatement', grammarFocus: 'Litotes ("not entirely convinced", "rather")', vocabTheme: 'Dry humor, politeness, subtext' },
          { title: 'Connected Speech: Wanna, Gonna & Elision', grammarFocus: 'When natural reductions elevate vs. clash', vocabTheme: 'Casual native cadence' },
          { title: 'Register Switching Like a Native', grammarFocus: 'Shifting seamlessly from boardroom to pub', vocabTheme: 'Formal, consultative, casual, playful' },
          { title: 'Live Banter & Idiom Fluency Roundtable', grammarFocus: 'Rapid idiomatic response & humor', vocabTheme: 'Culture, work, travel, life' },
        ],
      },
      {
        moduleName: 'Wit, Humor & Conversational Spark',
        topics: [
          { title: 'Dry Humor, Deadpan & Timing', grammarFocus: 'Pragmatic tone & deliberate understatement', vocabTheme: 'Self-deprecation, irony, playful delivery' },
          { title: 'Wordplay, Puns & Double Meanings', grammarFocus: 'Lexical ambiguity & cultural callbacks', vocabTheme: 'Clever headlines, banter, wit' },
          { title: 'Vocal Timing & Comic Beat Pauses', grammarFocus: 'Setup-pause-punchline intonation', vocabTheme: 'Storytelling, icebreakers, speeches' },
          { title: 'Reading Between the Lines (Subtext)', grammarFocus: 'Decoding indirect refusals & polite criticism', vocabTheme: 'British/American workplace subtext' },
          { title: 'Podcasting & Unscripted Anecdotes', grammarFocus: 'Conversational asides, callbacks & pacing', vocabTheme: 'Vivid verbs, sensory detail, flow' },
          { title: 'Slang, Gen-Z & Internet Culture Fluency', grammarFocus: 'Knowing when slang fits vs. feels forced', vocabTheme: 'Lowkey, vibe, receipts, gatekeep, nuance' },
          { title: 'Navigating Sarcasm Without Missteps', grammarFocus: 'Pitch cues that signal warmth vs. hostility', vocabTheme: 'Friendly teasing, banter, boundaries' },
          { title: 'Accent Flexibility: US vs. UK Phrasing', grammarFocus: 'Lexical & phonological switching (US/UK)', vocabTheme: 'Flat/apartment, schedule, intonation' },
          { title: 'Charming Small Talk at High-Level Events', grammarFocus: 'Curiosity-driven follow-ups & memorable hooks', vocabTheme: 'Galas, conferences, dinners' },
          { title: 'Live Podcast Guest Appearance', grammarFocus: 'Rapid-fire banter, anecdotes & wit', vocabTheme: 'Tech, creativity, philosophy' },
        ],
      },
      {
        moduleName: 'Philosophy, Ethics & Critical Discourse',
        topics: [
          { title: 'Debating Free Will, Agency & Determinism', grammarFocus: 'Advanced concession & rhetorical questioning', vocabTheme: 'Agency, autonomy, causality, nuance' },
          { title: 'AI Consciousness & Human Creativity', grammarFocus: 'Nuanced modal stacking ("might well prove to be")', vocabTheme: 'Originality, craft, augmentation, ethos' },
          { title: 'Articulating Complex Philosophical Terms', grammarFocus: 'Stress & vowel precision in abstract lexicon', vocabTheme: 'Epistemology, utilitarian, dichotomy, ethos' },
          { title: 'Deconstructing Op-Eds & Longform Essays', grammarFocus: 'Stylistic inversion & periodic sentences', vocabTheme: 'Polemic, zeitgeist, premise, subtext' },
          { title: 'Steel-Manning an Opposing Viewpoint', grammarFocus: 'Charitable framing before refutation', vocabTheme: 'Intellectual honesty, synthesis, debate' },
          { title: 'Critiquing Film, Art & Architecture', grammarFocus: 'Evaluative adjectives & aesthetic hedging', vocabTheme: 'Juxtaposition, motif, restraint, resonance' },
          { title: 'Ethics of Technology & Attention Economy', grammarFocus: 'Complex cause-effect & moral framing', vocabTheme: 'Incentives, externalities, stewardship' },
          { title: 'Intonation for Nuanced Skepticism', grammarFocus: 'Expressing thoughtful doubt without arrogance', vocabTheme: 'Critical inquiry, academic debate' },
          { title: 'Synthesizing Competing Worldviews', grammarFocus: 'Dialectical framing (thesis, antithesis, synthesis)', vocabTheme: 'Pluralism, trade-offs, perspective' },
          { title: 'Oxford-Style Live Debate', grammarFocus: 'Opening argument, rebuttal & closing rhetoric', vocabTheme: 'Ethics, society, technology' },
        ],
      },
      {
        moduleName: 'Literary Craft & Evocative Expression',
        topics: [
          { title: 'Vivid Imagery & Sensory Description', grammarFocus: 'Absolute phrases ("Hands trembling, she...")', vocabTheme: 'Atmosphere, cadence, texture, mood' },
          { title: 'Precision Verbs Over Weak Adverbs', grammarFocus: 'Replacing "walked slowly" with "strolled/trudged"', vocabTheme: 'Evocative prose, storytelling craft' },
          { title: 'Prosody & Musicality in Spoken Prose', grammarFocus: 'Rhythm, alliteration & cadence control', vocabTheme: 'Essays, audio narration, scripts' },
          { title: 'Writing Magnetic Openings & Endings', grammarFocus: 'Circular structure & resonant final clauses', vocabTheme: 'Keynotes, newsletters, scripts' },
          { title: 'Mastering Tone: Urgent, Reflective, Playful', grammarFocus: 'Lexical density & sentence-length modulation', vocabTheme: 'Editorial voice, storytelling' },
          { title: 'Scripting Narration for Video & Audio', grammarFocus: 'Writing for the ear vs. writing for the eye', vocabTheme: 'Hooks, retention, pacing, breath' },
          { title: 'Using Metaphor & Analogy to Clarify', grammarFocus: 'Concrete anchors for abstract concepts', vocabTheme: 'Explainers, science, design' },
          { title: 'Voiceover Cadence & Emotional Inflection', grammarFocus: 'Micro-pauses, warmth & dramatic swell', vocabTheme: 'Documentary & essay narration' },
          { title: 'Editing Your Own Prose for Concision', grammarFocus: 'Cutting throat-clearing & nominal bloat', vocabTheme: 'Clarity, punch, elegance' },
          { title: 'Live Audio Essay Performance', grammarFocus: 'Literary style + native prosody', vocabTheme: 'Personal essay & cultural reflection' },
        ],
      },
      {
        moduleName: 'Legal, Policy & High-Precision Domains',
        topics: [
          { title: 'Reading & Explaining Contract Fine Print', grammarFocus: 'Formal qualifiers (notwithstanding, whereby)', vocabTheme: 'Indemnity, stipulation, precedent, breach' },
          { title: 'Intellectual Property & Licensing Nuance', grammarFocus: 'Precise scope & carve-out clauses', vocabTheme: 'Attribution, derivative, royalty, open-source' },
          { title: 'Pronouncing Dense Legal & Policy Terms', grammarFocus: 'Unflinching clarity on 5+ syllable words', vocabTheme: 'Arbitration, indemnification, jurisdiction' },
          { title: 'Navigating Ambiguity & Grey Areas', grammarFocus: 'Modal nuance (could conceivably, might well)', vocabTheme: 'Contingency, discretion, interpretation' },
          { title: 'Cross-Examining Claims with Precision', grammarFocus: 'Targeted clarification without hostility', vocabTheme: 'Evidence, scope, definition, edge case' },
          { title: 'Translating Legalese into Plain English', grammarFocus: 'Paraphrasing without losing legal accuracy', vocabTheme: 'Terms of service, privacy, consent' },
          { title: 'International Policy & Geopolitical Briefs', grammarFocus: 'Diplomatic hedging & formal attribution', vocabTheme: 'Sovereignty, multilateral, accord, sanction' },
          { title: 'Measured Cadence in High-Stakes Testimony', grammarFocus: 'Deliberate pacing & zero rambling', vocabTheme: 'Precision, recall, composure' },
          { title: 'Drafting Unambiguous Commitments', grammarFocus: 'Shall vs. must vs. may in formal agreements', vocabTheme: 'Obligations, remedies, timelines' },
          { title: 'Regulatory Hearing & Policy Defense', grammarFocus: 'Full C2 legal-policy fluency', vocabTheme: 'Compliance, standards, public interest' },
        ],
      },
      {
        moduleName: 'Visionary Leadership & Public Rhetoric',
        topics: [
          { title: 'Tech Leadership & Visionary Rhetoric', grammarFocus: 'Metaphor extension & evocative framing', vocabTheme: 'Craft, stewardship, inflection, ethos' },
          { title: 'Classical Rhetorical Devices in Modern Speech', grammarFocus: 'Chiasmus, anaphora & antithesis', vocabTheme: 'Memorable soundbites & keynotes' },
          { title: 'Commanding a Room with Silence & Pace', grammarFocus: 'Strategic contrast in speed and volume', vocabTheme: 'Stage presence, resonance' },
          { title: 'Unscripted Keynote & Town Hall Q&A', grammarFocus: 'Spontaneous rhetorical synthesis & empathy', vocabTheme: 'Vision, transparency, inspiration' },
          { title: 'Inspiring Teams Through Uncertainty', grammarFocus: 'Honest realism paired with resolute hope', vocabTheme: 'Resilience, clarity, conviction' },
          { title: 'Synthesizing & Summarizing on the Fly', grammarFocus: 'High-density appositives & core thesis', vocabTheme: 'Distillation, executive synthesis' },
          { title: 'Turning Complex Data into a Human Story', grammarFocus: 'Zooming from macro stat to single narrative', vocabTheme: 'Impact, empathy, persuasion' },
          { title: 'Shadowing Iconic Modern Oratory', grammarFocus: 'Breath phrasing & melodic intonation', vocabTheme: 'Inspiring public addresses' },
          { title: 'Handling Hecklers or Tough Live Critics', grammarFocus: 'Grace, wit & composed redirection', vocabTheme: 'Poise, perspective, dialogue' },
          { title: 'Global Summit Keynote Delivery', grammarFocus: 'Full C2 rhetoric, story & Q&A', vocabTheme: 'Future of work, creativity, ethics' },
        ],
      },
      {
        moduleName: 'Native Ear & Spontaneous Agility',
        topics: [
          { title: 'Catching Rapid Native Reductions', grammarFocus: 'Decoding "would\'ve", "shouldn\'t\'ve", "gotta"', vocabTheme: 'Fast dialogue, movies, podcasts' },
          { title: 'Self-Correcting Smoothly Mid-Sentence', grammarFocus: 'Natural repair ("—or rather,", "to put it better")', vocabTheme: 'Spontaneous fluency without panic' },
          { title: 'Native Intonation for Nuanced Emotion', grammarFocus: 'Conveying surprise, relief, irony & warmth', vocabTheme: 'Subtle tonal shifts' },
          { title: 'Thinking Directly in English Without Translating', grammarFocus: 'Chunking idioms & collocations automatically', vocabTheme: 'Mental fluency, rapid association' },
          { title: 'Explaining Untranslatable Cultural Concepts', grammarFocus: 'Vivid circumlocution & cultural bridges', vocabTheme: 'Traditions, food, humor, nuance' },
          { title: 'Switching Effortlessly Between Topics', grammarFocus: 'Organic conversational segues', vocabTheme: 'Dinners, interviews, podcasts' },
          { title: 'Mastering Archaic & Literary Expressions', grammarFocus: 'Be that as it may / Suffice it to say', vocabTheme: 'High-register wit & essays' },
          { title: 'Pronunciation Perfection: Connected Paragraphs', grammarFocus: 'Zero unnatural breaks across 60-second reads', vocabTheme: 'Native-like flow & stress' },
          { title: 'Spontaneous 3-Minute Monologue Challenge', grammarFocus: 'Cohesion, variety & effortless transitions', vocabTheme: 'Unscripted personal reflection' },
          { title: 'Improvisational Storytelling & Banter', grammarFocus: 'Creative agility & idiomatic spark', vocabTheme: 'Unexpected prompts & twists' },
        ],
      },
      {
        moduleName: 'C2 Grand Mastery Finale',
        topics: [
          { title: 'Refining Your Personal English Voice', grammarFocus: 'Signature cadence, vocabulary & clarity', vocabTheme: 'Authenticity over imitation' },
          { title: 'Nuanced Persuasion Across Cultures', grammarFocus: 'Adapting rhetoric to global audiences', vocabTheme: 'Diplomacy, empathy, universality' },
          { title: 'Final Phonetic Calibration: Rhythm & Intonation', grammarFocus: 'Full-spectrum ELSA clarity check', vocabTheme: 'Native stress, linking & pitch' },
          { title: 'Debating the Future of Humanity & AI', grammarFocus: 'High-level synthesis & ethical depth', vocabTheme: 'Progress, wisdom, stewardship' },
          { title: 'Masterclass in Concise Executive Wit', grammarFocus: 'Saying more with half the words', vocabTheme: 'Aphorisms, precision, elegance' },
          { title: 'Live Unscripted Media Panel', grammarFocus: 'Rapid interruption, wit & depth', vocabTheme: 'Global trends, culture, tech' },
          { title: 'C2 Grammar & Style Stress Test', grammarFocus: 'Inversion, subjunctive, ellipsis, idioms', vocabTheme: 'Zero-error native polish' },
          { title: 'Final Shadowing: Native Speed Mastery', grammarFocus: '1.2x conversational fluency drill', vocabTheme: 'Rapid idiomatic English' },
          { title: 'Legacy Keynote: Your Vision in 2 Minutes', grammarFocus: 'Rhetorical mastery & emotional resonance', vocabTheme: 'Purpose, craft, impact' },
          { title: 'Stage 500 Grand Finale: C2 Mastery Roundtable', grammarFocus: 'Complete C2 mastery across all registers', vocabTheme: 'Global leadership, culture, wit, native flow' },
        ],
      },
    ],
  },
];

export const UNIT_GUIDEBOOKS: UnitGuidebook[] = [
  {
    unitNumber: 1,
    unitTitle: 'Foundations',
    cefrLevel: 'A1',
    stageRange: [1, 80],
    summary: 'Build rock-solid everyday English from scratch: greetings, present simple, ordering food, navigating cities, and clear core pronunciation.',
    canDo: [
      'Introduce yourself, spell names, and handle everyday greetings confidently',
      'Order coffee, meals, and ask for directions or prices naturally',
      'Talk about daily routines, hobbies, family, weather, and simple future plans',
    ],
    keyPhrases: [
      { phrase: "Hi, I'm Alex. Nice to meet you!", note: 'Natural contracted greeting' },
      { phrase: 'Could I have an iced latte to go, please?', note: 'Polite cafe request' },
      { phrase: 'Excuse me, how do I get to the nearest station?', note: 'Asking directions clearly' },
      { phrase: 'I usually wake up at seven and go for a run.', note: 'Present simple + frequency adverb' },
    ],
    grammarTips: [
      'Use contractions ("I\'m", "don\'t", "it\'s") in spoken English to sound natural.',
      'Add -s or -es to present simple verbs for he/she/it ("She works", "He watches").',
      'Use "at" for exact times (at 7 PM), "on" for days (on Monday), and "in" for months/seasons.',
    ],
  },
  {
    unitNumber: 2,
    unitTitle: 'Everyday Survival',
    cefrLevel: 'A2',
    stageRange: [81, 165],
    summary: 'Handle real-world travel, past stories, shopping comparisons, clinic visits, and life experiences with confidence.',
    canDo: [
      'Tell clear stories about past trips, weekends, and interrupted events',
      'Compare products, handle hotel or restaurant issues, and describe symptoms',
      'Talk about life experiences and arrange future plans smoothly',
    ],
    keyPhrases: [
      { phrase: 'Have you ever tried street food in Bangkok?', note: 'Present perfect for life experiences' },
      { phrase: 'This laptop is much lighter than my old one.', note: 'Comparative adjective + modifier' },
      { phrase: 'I was walking to the station when it started pouring.', note: 'Past continuous + past simple' },
      { phrase: 'There seems to be an issue with my room keycard.', note: 'Polite hotel problem framing' },
    ],
    grammarTips: [
      'Past -ed has 3 sounds: /t/ (worked), /d/ (played), and /ɪd/ (decided/wanted).',
      'Use "some" in positive statements/offers and "any" in negatives and general questions.',
      'Use Present Continuous ("I\'m meeting Sarah tomorrow") for fixed future arrangements.',
    ],
  },
  {
    unitNumber: 3,
    unitTitle: 'Independent Speaker',
    cefrLevel: 'B1',
    stageRange: [166, 250],
    summary: 'Transition from survival phrases to independent conversation: opinions, conditionals, storytelling, interviews, and connected speech.',
    canDo: [
      'Express balanced opinions, agree/disagree tactfully, and debate everyday topics',
      'Narrate complex stories using past simple, continuous, and past perfect',
      'Navigate HR screening calls, customer escalations, and indirect questions',
    ],
    keyPhrases: [
      { phrase: 'I see your point, although I tend to think remote work boosts focus.', note: 'Tactful disagreement + softener' },
      { phrase: 'Could you tell me where the boarding gate is?', note: 'Polite indirect question word order' },
      { phrase: "I've been working on this project since January.", note: 'Present perfect continuous for duration' },
      { phrase: 'If I had known about the delay, I would have taken the train.', note: 'Third conditional for past regrets' },
    ],
    grammarTips: [
      'In indirect questions, keep statement word order ("where the gate is", not "where is the gate").',
      'Master /θ/ (think) and /ð/ (although) by placing your tongue lightly between your teeth.',
      'Use "used to" for past habits that no longer happen, and "be used to + -ing" for familiarity.',
    ],
  },
  {
    unitNumber: 4,
    unitTitle: 'Workplace & Tech Fluency',
    cefrLevel: 'B2',
    stageRange: [251, 335],
    summary: 'Operate smoothly in global tech and business teams: standups, code reviews, product demos, client discovery, and STAR interviews.',
    canDo: [
      'Run crisp standups, explain technical trade-offs, and give diplomatic peer feedback',
      'Lead cross-functional meetings, push back on scope creep, and narrate live demos',
      'Deliver structured STAR interview answers and handle client objections calmly',
    ],
    keyPhrases: [
      { phrase: 'What matters most right now is stabilizing checkout latency.', note: 'Cleft sentence for emphasis' },
      { phrase: 'We might want to add a fallback here in case the webhook times out.', note: 'Diplomatic code review hedging' },
      { phrase: 'If we add that feature to this sprint, the QA window will slip by three days.', note: 'Objective scope trade-off' },
      { phrase: 'So if I’m hearing you right, reliability matters more than speed for Q1.', note: 'Active listening paraphrase' },
    ],
    grammarTips: [
      'Use hedging modals ("might want to", "could we") to keep peer feedback collaborative.',
      'Use past modals of deduction ("must have caused", "might have triggered") during incident triage.',
      'Drop your pitch at the end of declarative recommendations to project confidence on remote calls.',
    ],
  },
  {
    unitNumber: 5,
    unitTitle: 'Executive & Negotiation',
    cefrLevel: 'C1',
    stageRange: [336, 420],
    summary: 'Lead at the highest professional level: boardroom strategy, B2B contract negotiation, investor pitches, crisis comms, and rhetorical polish.',
    canDo: [
      'Frame multi-year strategy, defend financial guidance, and handle skeptical board Q&A',
      'Anchor enterprise negotiations, navigate legal redlines, and break deadlocks',
      'Deliver calm crisis communications and persuasive investor pitches without filler',
    ],
    keyPhrases: [
      { phrase: 'Not only did we cut burn by 22%, we also doubled enterprise retention.', note: 'Negative inversion for boardroom impact' },
      { phrase: 'Provided that we lock in a two-year term, we can waive onboarding fees.', note: 'Conditional bargaining' },
      { phrase: 'It is imperative that our remediation timeline remain transparent.', note: 'Formal subjunctive register' },
      { phrase: 'While the near-term margin dips slightly, the long-term moat widens significantly.', note: 'Concession-then-pivot defense' },
    ],
    grammarTips: [
      'After negative openings ("Not only", "Rarely", "Seldom"), invert auxiliary + subject.',
      'Replace verbal fillers ("um", "you know") with deliberate 1-second micro-pauses.',
      'Use precision modifiers ("marginally", "substantially", "materially") instead of vague "very".',
    ],
  },
  {
    unitNumber: 6,
    unitTitle: 'Native Mastery & Idioms',
    cefrLevel: 'C2',
    stageRange: [421, 500],
    summary: 'Speak with effortless native agility: idioms, dry wit, rapid connected speech, literary craft, legal precision, and unscripted oratory.',
    canDo: [
      'Switch registers effortlessly from casual banter and humor to formal policy and keynotes',
      'Use idioms, figurative phrasal verbs, and subtle understatement naturally',
      'Speak with native prosody, T-flapping, elision, and spontaneous rhetorical poise',
    ],
    keyPhrases: [
      { phrase: 'Be that as it may, we can’t afford to cut corners on security.', note: 'High-register concession + idiom' },
      { phrase: "I’m not entirely convinced that bet will pan out by Q4.", note: 'Polite understatement + phrasal verb' },
      { phrase: 'Suffice it to say, the rollout was a bit of a baptism by fire.', note: 'Dry humor & vivid idiomatic phrasing' },
      { phrase: 'Notwithstanding the macro headwinds, our core thesis holds firm.', note: 'Legal/executive precision' },
    ],
    grammarTips: [
      'True C2 fluency isn’t about big words—it’s about choosing the exact register and rhythm for the room.',
      'Practice American flap-T (/ɾ/ in "better", "water") and smooth vowel-to-vowel glides.',
      'Use vivid verbs ("scrutinize", "unravel", "galvanize") instead of verb + weak adverb pairs.',
    ],
  },
];

export function generate500Stages(): StageSeed[] {
  const result: StageSeed[] = [];
  let globalStageId = 1;

  for (const unit of UNIT_BLUEPRINTS) {
    const flatTopics = unit.modules.flatMap((m) => m.topics);
    const halfPoint = Math.ceil(flatTopics.length / 2);
    for (let i = 0; i < flatTopics.length; i++) {
      const spec = flatTopics[i];
      const stageNumber = globalStageId;
      let stageType: 'lesson' | 'speaking_drill' | 'boss_roleplay' = 'lesson';
      if (stageNumber % 5 === 0) {
        stageType = 'boss_roleplay';
      } else if (stageNumber % 5 === 3) {
        stageType = 'speaking_drill';
      }

      result.push({
        id: globalStageId,
        unitNumber: unit.unitNumber,
        unitTitle: unit.unitTitle,
        cefrLevel: unit.cefrLevel,
        cefrPlus: (i < halfPoint ? unit.cefrLevel : `${unit.cefrLevel}+`) as CefrPlusLevel,
        stageNumber,
        title: spec.title,
        grammarFocus: spec.grammarFocus,
        vocabTheme: spec.vocabTheme,
        stageType,
        status: globalStageId === 1 ? 'unlocked' : 'locked',
        stars: 0,
        legendary: false,
      });
      globalStageId++;
    }
  }

  return result;
}
