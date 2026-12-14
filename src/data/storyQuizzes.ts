export interface StoryQuizQuestion {
  id: string;
  question: string;
  choices: string[];
  answerIdx: number;
}

export const STORY_QUIZZES: Record<string, StoryQuizQuestion[]> = {
  'unit-1': [
    {
      id: 'u1_q1',
      question: 'Where did the fat cat sit?',
      choices: ['On a mat', 'In a pond', 'In a tree'],
      answerIdx: 0,
    },
    {
      id: 'u1_q2',
      question: 'Who ran into the hat at the end?',
      choices: ['A pig', 'A rat', 'A dog'],
      answerIdx: 1,
    },
  ],
  'unit-2': [
    {
      id: 'u2_q1',
      question: 'What did the big pig love to do?',
      choices: ['Dig a pit', 'Fly a kite', 'Sail a ship'],
      answerIdx: 0,
    },
    {
      id: 'u2_q2',
      question: 'How did the pig feel at the end of the story?',
      choices: ['Sad', 'Happy to win', 'Sleepy'],
      answerIdx: 1,
    },
  ],
  'unit-3': [
    {
      id: 'u3_q1',
      question: 'What was the weather like in the story?',
      choices: ['Hot and sunny', 'Cold and snowy', 'Rainy'],
      answerIdx: 0,
    },
    {
      id: 'u3_q2',
      question: 'Where did the dog hop and sit?',
      choices: ['On a red log', 'On a boat', 'In a car'],
      answerIdx: 0,
    },
  ],
  'unit-4': [
    {
      id: 'u4_q1',
      question: 'What sound did the frog make jumping into the pond?',
      choices: ['Plop!', 'Zoom!', 'Clap!'],
      answerIdx: 0,
    },
    {
      id: 'u4_q2',
      question: 'What did the frog do in the pond?',
      choices: ['Swim and hop', 'Bake a cake', 'Ride a bike'],
      answerIdx: 0,
    },
  ],
  'unit-5': [
    {
      id: 'u5_q1',
      question: 'Who sat on the ship with the fish?',
      choices: ['A moth', 'A frog', 'A cat'],
      answerIdx: 0,
    },
    {
      id: 'u5_q2',
      question: 'What snack did the fish share with the moth?',
      choices: ['A chip', 'A plum', 'Some corn'],
      answerIdx: 0,
    },
  ],
  'unit-6': [
    {
      id: 'u6_q1',
      question: 'How did they travel to the lake?',
      choices: ['On a bike', 'In a red car', 'On a ship'],
      answerIdx: 0,
    },
    {
      id: 'u6_q2',
      question: 'What special treat did they bake by the lake?',
      choices: ['A cake', 'A chip', 'A plum'],
      answerIdx: 0,
    },
  ],
  'unit-7': [
    {
      id: 'u7_q1',
      question: 'Where did the little bee live?',
      choices: ['In a tall tree', 'In a red barn', 'On a boat'],
      answerIdx: 0,
    },
    {
      id: 'u7_q2',
      question: 'What came out in the sky at the end?',
      choices: ['The bright moon', 'Gray rain clouds', 'Soft snow'],
      answerIdx: 0,
    },
  ],
  'unit-8': [
    {
      id: 'u8_q1',
      question: 'What did the pig and dog eat at the farm?',
      choices: ['Sweet corn', 'Berry cake', 'Green seeds'],
      answerIdx: 0,
    },
    {
      id: 'u8_q2',
      question: 'What did they see when it got dark?',
      choices: ['A big star', 'A rainbow', 'A kite'],
      answerIdx: 0,
    },
  ],
  'unit-9': [
    {
      id: 'u9_q1',
      question: 'Which animal comes out to glide on the wet trail?',
      choices: ['A snail', 'A bee', 'A pig'],
      answerIdx: 0,
    },
    {
      id: 'u9_q2',
      question: 'What can appear in the sky when sun meets rain?',
      choices: ['A rainbow', 'A barn', 'Snow'],
      answerIdx: 0,
    },
  ],
  'unit-10': [
    {
      id: 'u10_q1',
      question: 'Why does a brown toad blend into leaves on the ground?',
      choices: ['To stay safe and hidden', 'To fly like a bird', 'To drive a boat'],
      answerIdx: 0,
    },
    {
      id: 'u10_q2',
      question: 'Where does a toad rest when winter snow falls?',
      choices: ['Underground in a cozy burrow', 'On top of a boat', 'High in a tree'],
      answerIdx: 0,
    },
  ],
  'unit-11': [
    {
      id: 'u11_q1',
      question: 'Which colorful fish swim in the Kyoto garden pond?',
      choices: ['Koi fish', 'Sharks', 'Frogs'],
      answerIdx: 0,
    },
    {
      id: 'u11_q2',
      question: 'What lights up the Kyoto street at twilight?',
      choices: ['Warm paper lanterns', 'Snowflakes', 'Big stars on a farm'],
      answerIdx: 0,
    },
  ],
  'unit-12': [
    {
      id: 'u12_q1',
      question: 'What tall ancient landmarks rise high near the Nile River?',
      choices: ['Golden pyramids', 'Red barns', 'Pink cherry trees'],
      answerIdx: 0,
    },
    {
      id: 'u12_q2',
      question: 'What shines bright above the Nile at night?',
      choices: ['Lanterns and stars in the night sky', 'Rain clouds', 'Snow'],
      answerIdx: 0,
    },
  ],
  'unit-13': [
    {
      id: 'u13_q1',
      question: 'What colors make Earth stand out from outer space?',
      choices: ['Blue oceans and white clouds', 'Pink blossoms', 'Red bricks'],
      answerIdx: 0,
    },
    {
      id: 'u13_q2',
      question: 'What do all the big planets spin around?',
      choices: ['The sun', 'A rocket', 'A cloud'],
      answerIdx: 0,
    },
  ],
  'unit-14': [
    {
      id: 'u14_q1',
      question: 'Which ocean animal glides past the bright coral?',
      choices: ['A sea turtle', 'A giant panda', 'A frog'],
      answerIdx: 0,
    },
    {
      id: 'u14_q2',
      question: 'How do the tiny tropical reef fish move together?',
      choices: ['In a fast bright swirl', 'On a bicycle', 'Under the snow'],
      answerIdx: 0,
    },
  ],
  'unit-15': [
    {
      id: 'u15_q1',
      question: 'How do people travel under the stone bridges in Venice?',
      choices: ['In sleek boats on the water', 'On snow sleds', 'In rockets'],
      answerIdx: 0,
    },
    {
      id: 'u15_q2',
      question: 'What warm food did they enjoy at the Venice feast?',
      choices: ['Warm pizza and fruit', 'Green bamboo', 'Sweet corn'],
      answerIdx: 0,
    },
  ],
  'unit-16': [
    {
      id: 'u16_q1',
      question: 'What favorite plant does the giant panda eat on the rock?',
      choices: ['Fresh green bamboo', 'Berry cake', 'Sea fern'],
      answerIdx: 0,
    },
    {
      id: 'u16_q2',
      question: 'What rings softly beside the glowing red lanterns?',
      choices: ['Brass chimes', 'A ship horn', 'A school bell'],
      answerIdx: 0,
    },
  ],
};
