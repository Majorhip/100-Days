// The skipper's ticket: Jo asks five of these, and four right will do. Standing rule: no three.js, no page.
/* [question, the right answer, wrong ones] */
const QUIZ = [
  ['Two boats, head on. Which way do you both turn?', 'To the right', ['To the left', 'Whoever is bigger goes straight', 'Close your eyes']],
  ['A boat is coming from your right, across your path. Who gives way?', 'You do', ['They do', 'Nobody, you race', 'The one with less fuel']],
  ['It\'s dark. What does a red light on another boat tell you?', 'You can see its left side', ['It is stopping', 'It is angry', 'It sells ice']],
  ['How many life jackets do you need?', 'One for everybody on board', ['One, and you share', 'None, if you can swim', 'One for the esky']],
  ['The sky goes black over the hills and the wind drops. What now?', 'Head for home', ['One more cast', 'Go further out, it\'s calm', 'Stand up and wave the rod about']],
  ['How much fuel should you plan with?', 'A third to go, a third to come back, a third spare', ['Just enough', 'Fuel is for cowards', 'Half to go, half to come back']],
  ['Somebody falls in. What do you do first?', 'Cut the motor, and throw them something that floats', ['Take a photo', 'Drive round them in circles', 'Offer them a pie']],
  ['The tide is going out over a sandbar. What happens if you stop on it?', 'You are there until the tide comes back', ['The bar moves', 'Nothing', 'You win the sandbar']]
];
const ASK = 5, PASS = 4;

export { QUIZ, ASK, PASS };
