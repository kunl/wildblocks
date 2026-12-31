// paper_words.js: the jokes, the grown-up tips and the open questions that go on paper.
import { t, isZh } from '../i18n.js';
import { STRANDS } from './plan.js';

// Said by the Professor (p) or by Blip (b). One for every page; the week's own joke goes on Story Day.
export const JOKES_DATA = [
  ['b', 'I ate my homework. It was a piece of cake!'],
  ['p', 'Why was 6 afraid of 7? Because 7 8 9. Then 7 burped.'],
  ['b', 'My pencil is so sharp, it told ME the answer.'],
  ['p', 'A circle walked into a square. It said: you have some sharp corners, sir!'],
  ['b', 'I can count to ten with my eyes closed. But then I bump into things.'],
  ['p', "What do you call a number that will not sit still? A roamin' numeral."],
  ['b', 'I am not lost. I am just between two numbers.'],
  ['p', 'Why did the ruler go to bed? It had been a long day. Twelve inches long.'],
  ['b', 'I put my numbers in the freezer. Now they are cool facts.'],
  ['p', "What is a snake's favorite kind of math? Adding. It is an adder!"],
  ['b', 'I tried to weigh a burp. It was light.'],
  ['p', 'Parallel lines have so much in common. Too bad they will never meet.'],
  ['b', 'Zero is my hero. It does nothing all day!'],
  ['p', 'My clock is hungry. It always goes back for seconds.'],
  ['b', 'I shared my cookie fairly. One half for me, and the other half for me later.'],
  ['p', 'Why are fish so smart? They live in schools.'],
  ['b', 'I have 10 toes and 10 fingers. That is why I am so good at ten!'],
  ['p', 'What did the plus say to the minus? You are so negative.'],
  ['b', 'Can I count sheep? They keep falling asleep first.'],
  ['p', 'Why did the two 4s skip lunch? They already 8.'],
  ['b', 'Rubbing out is not cheating. It is thinking backwards!'],
  ['p', 'What is the best tool for math? Multi-pliers.'],
  ['b', 'My sock has a hole in it. So it has one hole and one whole.'],
  ['p', 'Never argue with a right angle. It is always right.'],
  ['b', 'I drew a triangle. It fell over. Still a triangle!'],
  ['p', 'What do you get when you cross a monster and a clock? Tick tock BURP.'],
  ['b', 'I am one in a million. That is a lot of zeros!'],
  ['p', 'Why was the fraction worried? It had to marry a decimal, and convert.'],
  ['b', 'A number line walks into a room. It goes on and on.'],
  ['p', 'How do you make seven even? Take away the s.'],
  ['b', 'If I eat 3 bananas and then 3 more, what do I have? A tummy ache.'],
  ['p', 'I would tell you a joke about pi, but it never ends.'],
  ['b', 'My favorite shape is a pizza.'],
  ['p', 'Why did the coin go to school? To get some cents.'],
  ['b', 'I estimated my bedtime. Mom rounded it down.'],
  ['p', 'Where do numbers sleep? On a math-tress.'],
  ['b', 'I can lift a ten with one finger. It is a stick.'],
  ['p', 'What did the hungry clock do? It ate its own hands.'],
  ['b', 'I lost a tooth. Now I count to 19.'],
  ['p', 'Why is the corner of the room so warm? It is 90 degrees.'],
  ['b', 'Mistakes are just answers with a hat on.'],
  ['p', 'What do you call friends who love math? Alge-bros.'],
  ['b', 'I asked my pillow a hard question. It said: sleep on it.'],
  ['p', 'Why did the number break up with the letter? It had too many problems.'],
  ['b', 'My bow tie is a number 8 taking a nap.'],
  ['p', 'How does a whale do sums? With its multi-flippers.'],
  ['b', 'I counted all my burps today. I ran out of fingers.'],
  ['p', 'What kind of tree does homework? A geome-tree.'],
  ['b', 'I put 2 and 2 together. They held hands.'],
  ['p', 'Why was the equal sign so humble? It knew it was not less than or greater than anyone.'],
  ['b', 'Half of me wants to sleep. The other half is already asleep.'],
  ['p', 'What do elves learn first? The elf-abet. And then their gnome-bers.'],
];

export function jokeAt(i) {
  const n = JOKES_DATA.length;
  const idx = ((i % n) + n) % n;
  const [who, en] = JOKES_DATA[idx];
  return [who, t(`paper.joke.${idx}`, en)];
}
/** @deprecated use jokeAt */
export const JOKES = JOKES_DATA;

export function named(text, name) {
  const n = String(name || '').trim(),
    nice = n === n.toUpperCase() ? n[0] + n.slice(1).toLowerCase() : n;
  return n ? text.replace(/\b(he|him|his)\b/gi, (q) => (q.toLowerCase() === 'his' ? `${nice}'s` : nice)) : text;
}

export const TIPS_DATA = [
  [
    'Ask: how do you know? Do it for right answers, too.',
    'Let him show it with real things first: coins, cereal, socks.',
    'If he is stuck, ask what he does know. Do not say the answer.',
    'Praise the thinking: I like how you checked that.',
    'Do the first one together and think out loud.',
    'A finished page is not the goal. Two that he can explain beat ten that he guessed.',
  ],
  [
    'Messy drawings are fine. Quick lines and dots are what we want.',
    'Ask him to teach you. Play a little dumb.',
    'Let him build it with blocks or coins, then draw what he built.',
    'Point at a part of his drawing and ask: what is this in the sum?',
    'Wait ten quiet seconds before you help. It feels long, and it works.',
    'His own way is welcome. Ask if it always works.',
  ],
  [
    'Read the story aloud. Ask what happens in it, not what to calculate.',
    'Cover the question, read only the story, and let him draw it.',
    'Ask at the end: does the answer make sense in the story?',
    'Let him act it out with toys if the drawing will not come.',
    'Have him say the answer as a whole sentence.',
    'Change the names in the story to people he knows. It helps.',
  ],
  [
    'Stop the facts after about 3 minutes, finished or not. Little and often wins.',
    'Never time him against a clock on the puzzle. Slow is good here.',
    'If he solved the puzzle, ask: could there be another answer?',
    'Give a hint only when he asks for one.',
    'Let him sleep on the puzzle. Tomorrow it is often easy.',
    "Mark the facts he had to count for. Those go on tomorrow's list.",
  ],
  [
    'Two or three of these a day are plenty. The whole page is for the week.',
    'Neat columns first, speed later. Most mistakes here are crooked numbers.',
    'Let him find his own mistake: say that one of these is off, not which one.',
    'Ask: about how big will the answer be? Do that before he writes anything.',
    'If he is sure of the first two of a kind, let him skip the rest of them.',
    'Let him check one answer the other way around: plus for minus, times for divide.',
  ],
];
export const TIPS = TIPS_DATA;

export function tipAt(day, idx, name) {
  const row = TIPS_DATA[day - 1];
  const j = idx % row.length;
  const en = row[j];
  if (isZh()) return t(`paper.tip.${day - 1}.${j}`, en);
  return named(en, name);
}

const OPEN_DATA = {
  number: ['Pick a number you like. Show it in three different ways.', 'Which number are you today? Draw it and say why.'],
  facts: ['Write three sums that make the same number. Circle your favorite.', 'Draw a trick that helps you with a hard fact.'],
  addsub: ['Make up your own monster story with plus or minus. Draw it.', 'Write a sum that is easy, and one that is hard. What makes it hard?'],
  muldiv: [
    'Draw something that comes in equal groups. Write the plus sentence.',
    'Draw a snack that you share fairly with a friend. How much does each one get?',
  ],
  fractions: ['Draw one half in three different ways.', 'Draw a pizza for your family. Cut it so that everybody gets the same.'],
  decimals: ['Where have you seen a number with a dot? Draw it.', 'Open a monster shop. Draw three things with prices.'],
  measure: ['Find something in your room. Guess its size, then measure it. Draw it.', 'Measure three things at home. Write down what you found.'],
  time: ['Draw your day on a line. When do you eat, play and sleep?', 'What takes about one minute? Try it.'],
  money: ['Open a monster shop. Draw three things with prices.', 'You have one dollar. What would you buy? How much is left?'],
  geometry: ['Draw a monster made only of shapes. Name the shapes.', 'Find a shape in your kitchen. Draw it and count its corners.'],
  data: ['Ask three people a question. Draw a graph of what they say.', 'What could you count this week? Make a table for it.'],
  algebra: ['Make a pattern for someone to finish.', 'Think of a secret rule. Write three lines and let someone guess it.'],
};

const YOURS_DATA = {
  '3-02': 'Draw 12 things in equal rows. Then find two more ways to do it.',
  '3-04': 'Draw rows for 4 × 6. Now draw different rows with the same total.',
  '3-06': 'Draw a shape with 4 sides that is not a rectangle and not a rhombus. What makes it different?',
  '3-08': 'Make up a story for 24 ÷ 4 where you count the bags. Draw it.',
  '3-10': 'Pick three numbers that make a times and divide family. Write all four facts.',
  '3-12': 'Draw a clock for the time when you are always hungry. What time is it 10 minutes earlier?',
  '3-14': 'Write two 3-digit numbers that add up to about 700. Check how close you got.',
  '3-16': 'Look at 9, 18, 27, 36, 45. Write down every pattern you can find.',
  '3-18': 'Make a picture graph where one picture stands for 5. You choose what it is about.',
  '3-20': 'Draw three different shapes that all cover 8 squares.',
  '3-22': 'Draw an L shape. Cut it in two different ways. Do you get the same area both times?',
  '3-24': 'Draw two different yards that both need 16 feet of fence. Which one has more grass?',
  '3-26': 'Draw a line from 0 to 1. Put 1/2, 1/4 and 3/4 on it. What else fits in between?',
  '3-28': 'Make up a story with two steps: one with times and one with minus. Use a letter for the mystery number.',
  '3-30': 'Plan your perfect hour on a time line. Three things, and how many minutes each one takes.',
  '3-32': 'Write three times facts that all have the answer 240.',
  '3-34': 'Draw three worms that are between 2 and 3 inches long. Write how long each one is, to the quarter inch.',
  '3-36': 'Give one pen in your zoo a new shape with the same area. Did the fence get longer or shorter?',
  '4-01': 'Cut 7 × 8 into easy facts in two different ways. Draw them.',
  '4-03': 'Write a number where one digit is worth 100 times as much as the same digit in another place.',
  '4-05': 'Find four numbers that round to 3,000 when you go to the nearest thousand. Two of them must be smaller than 3,000.',
  '4-07': 'Make up a problem with two 4-digit numbers that needs exactly two trades. Then solve it.',
  '4-09': 'Which number under 40 has the most factors? Show how you know.',
  '4-11': 'Which one is bigger: 3 × 4,250 or 4 × 3,250? Guess first. Then prove it.',
  '4-13': 'Draw the four boxes for 23 × 45. Which box is the biggest, and why?',
  '4-15': 'Start with 3 cookies. Draw 5 more. Next to it, draw 5 times as many.',
  '4-17': 'Make up a dividing problem that has exactly 2 left over. How did you find it?',
  '4-19': 'Find three different 4-digit numbers that 3 monsters can share with nothing left over.',
  '4-21': 'Write five different names for 3/4. What do you do to the top and the bottom every time?',
  '4-23': 'Write 7/8 as a sum in four different ways.',
  '4-25': 'Draw 2 1/3 pizzas. Write it as one fraction, and show how you know.',
  '4-27': 'Which is more: 4 copies of 2/3, or 3 copies of 3/4? Draw both.',
  '4-29': 'Draw a picture of 0.3 and a picture of 0.30. What do you see?',
  '4-31': 'Write three decimals between 0.4 and 0.5. Pick one that would trick Blip, and say why.',
  '4-33': 'Look around the room for angles. Draw one of about 45 degrees, one of 90, and one bigger than 120.',
  '4-35': 'A trip starts at 9:40 and costs $7.50. Make up the rest of the story, and ask a question about it.',
  '5-02': 'Use 2, 3, 4 and 5 once each, with parentheses. How big can you make the answer? How small?',
  '5-04': 'Write three numbers between 0.12 and 0.13. Could there be more? How many?',
  '5-06': 'Find five numbers that round to 4.7. Which one is the smallest you can find?',
  '5-08': 'Find two prices that add up to exactly $10.00. No whole dollars! Then find two more pairs.',
  '5-10': 'Use the digits 1 to 5 once each: □□□ × □□. How big can you make the answer?',
  '5-12': 'Find every box that you can build with exactly 24 cubes. Write how long, wide and tall.',
  '5-14': 'Make up a problem with a 2-digit divisor that comes out even. What was your trick?',
  '5-16': 'Find two mixed numbers with different denominators that add up to exactly 5.',
  '5-18': 'Draw a shape on a grid. Write down its corner points, so that somebody else can draw it without looking.',
  '5-20': 'Write three different problems with a fraction of a number. The answer is always 12.',
  '5-22': 'Do not work it out. Put these in order: 48 × 3/4, 48 × 1, 48 × 5/4. How did you know?',
  '5-24': 'Draw the family tree of the four-sided shapes. Where does the square go, and why?',
  '5-26': 'Find three pairs of numbers that multiply to 0.24. At least one number in each pair has a dot.',
  '5-28': '$7.50 is shared fairly, and it comes out even to the penny. How many monsters could there be? Find three answers.',
  '5-30': 'Make up two rules that both start at 0. Write five pairs, and draw the dots. What is the link?',
  '5-32': 'How tall are you? Write it in inches, in feet, in centimeters and in meters.',
  '5-34': 'Draw a castle made of two boxes that uses 60 cubes in all. Write down all the lengths.',
  '5-36': 'Invent a new job for your island that needs fractions. Solve it, and show your steps.',
};

export function openQuestion(w) {
  if (YOURS_DATA[w.id]) return t(`paper.yours.${w.id}`, YOURS_DATA[w.id]);
  const strand = w.strand || 'addsub';
  const idx = (w.week >> 1) % 2;
  const en = (OPEN_DATA[strand] || OPEN_DATA.addsub)[idx];
  return t(`paper.open.${strand}.${idx}`, en);
}

const STRAND_KEY = {
  number: 'school.strand.number',
  facts: 'school.strand.facts',
  addsub: 'school.strand.addsub',
  muldiv: 'school.strand.muldiv',
  fractions: 'school.strand.fractions',
  decimals: 'school.strand.decimals',
  measure: 'school.strand.measure',
  time: 'school.strand.time',
  money: 'school.strand.money',
  geometry: 'school.strand.geometry',
  data: 'school.strand.data',
  algebra: 'school.strand.algebra',
};
export function strandName(s) {
  const en = STRANDS[s] || '';
  const key = STRAND_KEY[s];
  return key && en ? t(key, en) : en;
}