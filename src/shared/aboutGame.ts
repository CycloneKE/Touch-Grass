import { BRAND_NAME } from './brand.ts';
import { EVENT_CATEGORIES } from './events.ts';

/**
 * Plain facts about the game, for the "How it works" page and for search engines and AI
 * assistants. Everything here must stay true: change it when the game changes.
 */
export const WHAT_IT_IS = `${BRAND_NAME} is a Kenyan quiz and party game that runs in a web browser. Friends, families, couples, offices and pubs play it on a TV or laptop with their phones as the buttons, on phones alone, or by passing one phone around.`;

export const HOW_TO_START: string[] = [
  'Open the game and press "Host a game". Say whether you are playing on a TV or laptop, on your own phones, or on one phone.',
  'Pick a ready-made game, such as Family gathering, Pub quiz or Date night, or choose your own categories.',
  'Friends scan the QR code or type the 4-letter room code on their phones. Nobody installs anything.',
  'Everyone answers on their phone. Points go up after each question, and there is a winner at the end.',
];

export const QUESTIONS_AND_ANSWERS: Array<{ q: string; a: string }> = [
  {
    q: 'What kind of questions are there?',
    a: `There are ${EVENT_CATEGORIES.length} categories. They include Kenyan slang, riddles (vitendawili), the 47 counties, Kenyan music, old TV and adverts, school days, food, matatus, football, movies, puzzles and icebreakers. Hosts can also add their own questions.`,
  },
  {
    q: 'How many people can play?',
    a: 'Two or more on separate phones. Up to 8 people play for points in one room. In the big group games, anyone who joins after that is in the audience. The pub bracket is for 4 to 16 teams.',
  },
  {
    q: 'Can I play alone?',
    a: 'Yes. The daily quiz has ten hard questions every day, the same for everybody, and Guess the reference has ten questions on cartoons and adverts.',
  },
  {
    q: 'Do we need a TV?',
    a: 'No. A TV or laptop is good for a big room, but you can also play on your own phones or pass one phone around.',
  },
  {
    q: 'Do I need to install an app?',
    a: 'No. It opens in the browser on a phone, laptop or smart TV. You can add it to your home screen if you want an icon.',
  },
  {
    q: 'Is it free?',
    a: 'Yes, it is free for up to 8 players.',
  },
  {
    q: 'Which languages can I play in?',
    a: 'English or Kiswahili. The host chooses before the game starts. Some questions are about Sheng and other Kenyan slang.',
  },
  // Only needed while the game shares its name with those apps. Remove it if the name changes.
  {
    q: `Is this the ${BRAND_NAME} screen-time app?`,
    a: `No. Several phone apps with the same name limit your screen time. This ${BRAND_NAME} is a quiz and party game about Kenya, and it is not connected to them.`,
  },
];
