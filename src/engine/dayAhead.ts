/**
 * Fuller daily guidance for each place the Moon can hold. DRAFT: written for this
 * app from the traditional subjects of the twelve houses, and not yet reviewed by
 * an astrologer. Keep it plain, hopeful and free of claims about what will happen.
 */
export interface DayAhead {
  work: string;
  people: string;
  energy: string;
  goodFor: [string, string, string];
  goEasyOn: [string, string];
}

/** Same order as MOON_PLACES: index 0 = the Moon is in your birth Moon sign. */
export const DAY_AHEAD: DayAhead[] = [
  {
    work: 'You may care more than usual about how your work feels. Begin with a task you know well, then move to a harder one.',
    people: 'You could be easier to touch and easier to hurt today. Tell someone how you are instead of waiting for them to guess.',
    energy: 'Your mood can set the pace. Regular meals and a short walk help you stay even.',
    goodFor: ['Looking after yourself', 'Starting something small', 'Saying how you feel'],
    goEasyOn: ['Taking remarks personally', 'Filling every free hour'],
  },
  {
    work: 'Clear words help today. It suits emails, prices, lists and explaining an idea simply.',
    people: 'Family may be on your mind. A warm tone at home will matter more than being right.',
    energy: 'Comfort is tempting. Enjoy good food slowly, and notice when you have had enough.',
    goodFor: ['A meal with family', 'Sorting out a budget', 'Saying thank you'],
    goEasyOn: ['Sharp replies', 'Buying things to feel better'],
  },
  {
    work: 'It suits making the first move: the call, the message or the draft you have been putting off.',
    people: 'Brothers, sisters, neighbours and old friends are good company today. A short message can restart a bond.',
    energy: 'You may feel more willing to try. Give that energy one clear job, so it does not scatter.',
    goodFor: ['A first step', 'Short trips and calls', 'Practising a skill'],
    goEasyOn: ['Starting five things at once', 'Rushing other people'],
  },
  {
    work: 'Quiet, private work may go better than meetings. Put the loud tasks on another day if you can.',
    people: 'Home is where the heart is today. Time with your mother, or anyone who cares for you, can feel good.',
    energy: 'You might tire sooner than usual. A calm evening is a good plan, not a lazy one.',
    goodFor: ['Tidying your space', 'An early evening', 'Calling home'],
    goEasyOn: ['Late nights', 'Heated discussions at home'],
  },
  {
    work: 'Ideas may come more easily than details. Write them all down first and choose later.',
    people: 'It suits play, romance and time with children. Laugh with someone and keep it light.',
    energy: 'Doing something you enjoy can lift you. A hobby counts as rest.',
    goodFor: ['Creative work', 'Studying what you love', 'Having some fun'],
    goEasyOn: ['Doubting a new idea too early', 'Risky bets for excitement'],
  },
  {
    work: 'This is a strong day for practical work. Clear the small jobs, and fix the thing that keeps annoying you.',
    people: 'Help is a kind of love today. Keep disagreements about the problem, not about the person.',
    energy: 'Routine is your friend. Drink water, move a little and stop at a sensible hour.',
    goodFor: ['Clearing a backlog', 'Repairs and paperwork', 'Restarting a good habit'],
    goEasyOn: ['Arguing over small things', 'Taking on everyone’s work'],
  },
  {
    work: 'Work goes better with someone beside you. It suits meetings, agreements and asking for a second opinion.',
    people: 'Your partner or a close friend may need your full attention. Ask one more question before you answer.',
    energy: 'Other people can lift you or drain you today. Choose your company with a little care.',
    goodFor: ['Time with a partner', 'Working in a pair', 'Mending a disagreement'],
    goEasyOn: ['Deciding for both of you', 'Keeping score'],
  },
  {
    work: 'Progress may feel slow, so give tasks extra time. Research and careful checking suit the day.',
    people: 'Someone may be quieter than usual, and it may have nothing to do with you. Be patient and kind.',
    energy: 'Go at a softer pace. Rest between tasks, and keep the evening simple.',
    goodFor: ['Looking deeper into a subject', 'Backing up and checking', 'A quiet hour alone'],
    goEasyOn: ['Big decisions in a hurry', 'Imagining the worst'],
  },
  {
    work: 'Step back and look at where your work is heading. It suits learning, planning and asking for advice.',
    people: 'A teacher, father figure or older friend may have useful words. You may be that person for someone else.',
    energy: 'A change of scene can refresh you. Even a new route home will do.',
    goodFor: ['Learning something new', 'Asking for guidance', 'Prayer or quiet thought'],
    goEasyOn: ['Lecturing others', 'Waiting for a perfect plan'],
  },
  {
    work: 'Your work may be noticed more today. Choose the one task that matters most and finish it well.',
    people: 'Duties can crowd out the people you love. Let them know when you will be free, and keep to it.',
    energy: 'You may have more drive than usual. Take a real lunch break so that it lasts.',
    goodFor: ['An important task', 'Speaking to a manager', 'Keeping a promise'],
    goEasyOn: ['Skipping breaks', 'Bringing work stress home'],
  },
  {
    work: 'Good things may come through people. Share your progress, ask a contact, or offer to help a group.',
    people: 'It is a friendly day. Meet someone, reply to old messages, or tell a friend what you are hoping for.',
    energy: 'Good company can recharge you. Leave a little quiet time at the end.',
    goodFor: ['Meeting friends', 'Asking for support', 'Planning ahead'],
    goEasyOn: ['Saying yes to everything', 'Comparing yourself with others'],
  },
  {
    work: 'It suits finishing more than starting. Close open tasks and leave tomorrow a short, clear list.',
    people: 'You may want more space than usual. Say so kindly, so that nobody has to wonder.',
    energy: 'Energy may run low. Sleep, silence and less screen time are worth more than one more task.',
    goodFor: ['Finishing and letting go', 'An early night', 'Giving quietly'],
    goEasyOn: ['Overspending', 'Replaying old worries'],
  },
];

export type DayTone = 'open' | 'steady' | 'gentle';

export const DAY_TONES: Record<DayTone, { title: string; text: string }> = {
  open: { title: 'An open day', text: 'Tradition sees this as a supportive day, so it suits moving something forward.' },
  steady: { title: 'A steady day', text: 'Tradition sees a mix of push and pause today, so keep a normal pace and choose well.' },
  gentle: { title: 'A gentle day', text: 'Tradition suggests a softer pace today, so plan a little less and be kind to yourself.' },
};

// Traditional counts from the birth Moon sign and the birth star, starting at 1
const MOON_HELPS = [1, 3, 6, 7, 10, 11];
const MOON_ASKS_CARE = [4, 8, 12];
const STAR_HELPS = [2, 4, 6, 8, 9];
const STAR_ASKS_CARE = [3, 5, 7];

/** Weighs the two counts together. Both arguments start at 0. */
export function dayTone(house: number, star: number): DayTone {
  const weigh = (n: number, helps: number[], care: number[]) => (helps.includes(n) ? 1 : care.includes(n) ? -1 : 0);
  const sum = weigh(house + 1, MOON_HELPS, MOON_ASKS_CARE) + weigh(star + 1, STAR_HELPS, STAR_ASKS_CARE);
  return sum > 0 ? 'open' : sum < 0 ? 'gentle' : 'steady';
}
