// The skipper's ticket: Jo asks five of these, and four right will do. Standing rule: no three.js, no page.
/* [question, the right answer, wrong ones] */
const QUIZ = [
  ['Two boats are coming straight at each other. Which way do they both turn?', 'To the right', ['To the left', 'The bigger one goes straight', 'Close your eyes']],
  ['A boat is coming across in front of you, from your right. Who has to give way?', 'You do', ['They do', 'Nobody. You race', 'The one with less fuel']],
  ['It\'s dark. What does a red light on another boat tell you?', 'You are looking at its left side', ['It is stopping', 'It is angry', 'It sells ice']],
  ['How many life jackets do you need?', 'One for everybody on board', ['One, and you share', 'None, if you can swim', 'One for the esky']],
  ['Big black clouds are coming over the hills. A storm! What do you do?', 'Head for home', ['One more cast', 'Go further out, it\'s calm', 'Shout at the clouds']],
  ['How much fuel do you need for a trip?', 'A third to go, a third to come back, and a third spare', ['Just enough', 'None. You can push', 'Half to go, half to come back']],
  ['Somebody falls out of your boat. What do you do first?', 'Stop the motor, and throw them something that floats', ['Take a photo', 'Drive round and round them', 'Offer them a pie']],
  ['The tide is going out, and you stop on a sandbar. What happens?', 'You are stuck until the tide comes back', ['The sandbar swims away', 'Nothing', 'You get to keep the sandbar']]
];
const ASK = 5, PASS = 4;

export { QUIZ, ASK, PASS };
