import type { DailyHabitState } from './auth';
import type { ThemeKey } from './types';

/**
 * Daily reading copy. DRAFT: written for this app and not yet reviewed by an
 * astrologer. Keep it plain, hopeful and free of claims about what will happen.
 */
export interface MoonPlace {
  theme: ThemeKey;
  /** What this part of the chart is traditionally about */
  about: string;
  meaning: string;
  headlines: [string, string, string];
}

/** Index 0 = the Moon is in your birth Moon sign, 1 = the next sign, and so on. */
export const MOON_PLACES: MoonPlace[] = [
  { theme: 'calm', about: 'yourself and how you feel', meaning: 'Your own mood deserves attention today. A little care for yourself helps everything else.',
    headlines: ['A good day to look after yourself.', 'Start with how you feel.', 'Be on your own side today.'] },
  { theme: 'connection', about: 'family, speech and what you value', meaning: 'Words carry weight today. Speaking gently at home can lift the whole day.',
    headlines: ['Kind words go a long way today.', 'Make a little time for home.', 'Notice what you already have.'] },
  { theme: 'creativity', about: 'courage and effort', meaning: 'This is a natural day to try something. A small brave step can feel very good.',
    headlines: ['A good day to take the first step.', 'Your effort has somewhere to go.', 'Try the thing you keep imagining.'] },
  { theme: 'calm', about: 'home and inner peace', meaning: 'You may want comfort more than noise. Slowing down is a useful choice, not a setback.',
    headlines: ['Make some room to slow down.', 'A quieter day can restore you.', 'Comfort is allowed today.'] },
  { theme: 'creativity', about: 'learning, play and ideas', meaning: 'Your mind may enjoy playing with ideas. Make something without needing it to be perfect.',
    headlines: ['Give one idea a chance.', 'Learn something just because.', 'A little play helps you think.'] },
  { theme: 'career', about: 'daily work and clearing obstacles', meaning: 'Practical jobs suit today. Clearing one small problem can bring real relief.',
    headlines: ['A good day to clear a backlog.', 'Small fixes add up today.', 'Finish one thing and feel lighter.'] },
  { theme: 'connection', about: 'partnership and teamwork', meaning: 'Doing things with others may feel easier than going alone. Listen before you answer.',
    headlines: ['Two heads are better today.', 'Listen a little longer.', 'A good day to meet halfway.'] },
  { theme: 'growth', about: 'change and patience', meaning: 'Things may feel slower or unsettled. That is a good reason to go gently and leave big choices some breathing space.',
    headlines: ['Go gently and give things time.', 'Patience is your strength today.', 'A steady breath before a big step.'] },
  { theme: 'growth', about: 'learning, teachers and meaning', meaning: 'Look a little further than today’s to-do list. Advice from someone experienced may help.',
    headlines: ['Look at the bigger picture.', 'Ask someone who has been there.', 'Feed your curiosity today.'] },
  { theme: 'career', about: 'work and responsibility', meaning: 'Your effort at work is in focus. Choose the task that matters most and give it your best.',
    headlines: ['Put your energy into what matters.', 'A good day to show your work.', 'One important task, done well.'] },
  { theme: 'connection', about: 'friends, hopes and support', meaning: 'Support may be closer than you think. A good day to reconnect and to share a hope aloud.',
    headlines: ['Your people can help today.', 'Reach out to a friend.', 'Share one hope out loud.'] },
  { theme: 'calm', about: 'rest and letting go', meaning: 'Energy may dip. Rest, tidy up loose ends and let go of one thing you cannot control.',
    headlines: ['Rest is useful work today.', 'Let one worry wait.', 'Close the day softly.'] },
];

export interface StarTone {
  expect: string;
  nudge: string;
}

/** The nine-step count from your birth star to the Moon's star today. */
export const STAR_TONES: StarTone[] = [
  { expect: 'You may notice your feelings more than usual.', nudge: 'Eat, drink water and pause before reacting.' },
  { expect: 'Small efforts may feel rewarding.', nudge: 'Say thank you for one thing that went your way.' },
  { expect: 'Something may need a second look.', nudge: 'Check details once, calmly, then move on.' },
  { expect: 'You may feel more settled and able to cope.', nudge: 'Use the calm to do one thing you have delayed.' },
  { expect: 'Plans might change shape.', nudge: 'Keep a simple backup and stay open to it.' },
  { expect: 'Steady practice may show some progress.', nudge: 'Repeat one good habit, even briefly.' },
  { expect: 'The day may feel heavier in places.', nudge: 'Shrink the task and ask for help if you need it.' },
  { expect: 'Friendly moments may come easily.', nudge: 'Offer help to someone without being asked.' },
  { expect: 'There may be a sense of support around you.', nudge: 'Accept a kindness instead of brushing it off.' },
];

export interface DailyAction {
  habit: keyof DailyHabitState;
  text: string;
}

export const ACTIONS: Record<keyof DailyHabitState, string[]> = {
  meditation: [
    'Sit quietly and follow your breath for 5 minutes.',
    'Take a 10 minute walk without your phone.',
    'Stretch your neck, shoulders and back slowly.',
    'Watch the sky for a few minutes and breathe.',
    'Put your phone away 30 minutes before sleep.',
    'Take five slow breaths before your next task.',
    'Do ten minutes of any movement you enjoy.',
  ],
  food: [
    'Eat one home-cooked meal slowly, without a screen.',
    'Add a fruit or a fresh vegetable to one meal.',
    'Drink a glass of water now and another at lunch.',
    'Share a meal or a snack with someone.',
    'Choose a lighter dinner and eat it a little earlier.',
    'Swap one packaged snack for something fresh.',
    'Prepare something simple for tomorrow morning.',
  ],
  helpOthers: [
    'Message someone you have not spoken to in a while.',
    'Tell one person what you appreciate about them.',
    'Help with a small chore without being asked.',
    'Listen to someone for five minutes without advising.',
    'Thank a person whose work usually goes unnoticed.',
    'Share something useful you know with a colleague or friend.',
    'Make peace with one small disagreement.',
  ],
  animals: [
    'Put out clean water for birds.',
    'Offer suitable food to a stray animal, from a safe distance.',
    'Spend a few gentle minutes with a pet.',
    'Water a plant or a tree near you.',
    'Pick up some litter where animals or children pass.',
    'Refill a water bowl outside your door or window.',
    'Notice one living thing and give it a moment of care.',
  ],
  mindset: [
    'Write down three things you are grateful for.',
    'Finish one small task you have been putting off.',
    'Note one thing you handled well this week.',
    'Spend 15 minutes learning something new.',
    'Tidy one shelf, drawer or folder.',
    'Write the next step for a goal you care about.',
    'Replace one harsh thought with what you would tell a friend.',
  ],
};
