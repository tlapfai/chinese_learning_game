export interface DogManQuestion {
  id: number;
  level: 1 | 2 | 3;
  q: string;
  o: [string, string, string, string];
  a: 0 | 1 | 2 | 3;
}

export interface ShuffledDogManQuestion {
  id: number;
  level: 1 | 2 | 3;
  q: string;
  options: string[];
  correctIdx: number;
}

export type DogManMode = 'level1' | 'level2' | 'level3' | 'mixed';

export interface DogManTrophyDef {
  id: string;
  reqCorrect: number;
  icon: string;
  name: string;
  enName: string;
  colorClass: string;
}

export const DOG_MAN_TROPHIES: DogManTrophyDef[] = [
  {
    id: 'trophy_bronze',
    reqCorrect: 30,
    icon: '🥉',
    name: 'Dog Man 新星漫畫銅盃',
    enName: 'Rookie Comic Reader (30+)',
    colorClass: 'bg-amber-50 border-amber-400 text-amber-900',
  },
  {
    id: 'trophy_silver',
    reqCorrect: 60,
    icon: '🥈',
    name: 'Supa Buddies 銀色漫畫盃',
    enName: 'Supa Buddies Ace (60+)',
    colorClass: 'bg-slate-100 border-slate-400 text-slate-900',
  },
  {
    id: 'trophy_gold',
    reqCorrect: 100,
    icon: '🏆',
    name: '終極 Dog Man 黃金漫畫大獎盃',
    enName: 'Master Bark Knight (100+)',
    colorClass: 'bg-yellow-100 border-yellow-500 text-yellow-950',
  },
];

export const DOG_MAN_QUESTIONS: DogManQuestion[] = [
  // ==================== LEVEL 1 (Easy: #1 - #40) ====================
  { id: 1, level: 1, q: "Which two characters were combined to create Dog Man?", o: ["Officer Knight and Greg the police dog", "Chief and Zuzu", "Petey and a shark", "George and Harold"], a: 0 },
  { id: 2, level: 1, q: "Who is the real-life author and illustrator of the Dog Man books?", o: ["J.K. Rowling", "Dav Pilkey", "Roald Dahl", "Jeff Kinney"], a: 1 },
  { id: 3, level: 1, q: "Which two kids draw the Dog Man comic books inside the story?", o: ["Petey and Chief", "Sarah and Molly", "George and Harold", "Crunky and Bub"], a: 2 },
  { id: 4, level: 1, q: "What color is Petey the cat's fur?", o: ["Black", "White", "Gray", "Orange"], a: 3 },
  { id: 5, level: 1, q: "Who is Li'l Petey a clone of?", o: ["Petey", "Dog Man", "Chief", "Flippy"], a: 0 },
  { id: 6, level: 1, q: "What is Sarah Hatoff's job?", o: ["A baker", "A news reporter", "A bus driver", "A dentist"], a: 1 },
  { id: 7, level: 1, q: "What is the name of Sarah Hatoff's pet poodle?", o: ["Flippy", "Greg", "Zuzu", "Molly"], a: 2 },
  { id: 8, level: 1, q: "Who is Dog Man's boss at the police station?", o: ["Petey", "Grampa", "Big Jim", "Chief"], a: 3 },
  { id: 9, level: 1, q: "What is the name of the friendly orange robot who takes care of Li'l Petey?", o: ["80-HD", "R2-D2", "Robo-Dog", "X-100"], a: 0 },
  { id: 10, level: 1, q: "Who built the robot 80-HD?", o: ["Chief", "Petey", "Sarah Hatoff", "Flippy"], a: 1 },
  { id: 11, level: 1, q: "Where does Petey get locked up again and again in the early books?", o: ["Dog Park", "City Zoo", "Cat Jail", "The Library"], a: 2 },
  { id: 12, level: 1, q: "What does Dog Man wear on his head?", o: ["A chef hat", "A crown", "A cowboy hat", "A blue police hat"], a: 3 },
  { id: 13, level: 1, q: "How does Dog Man often greet Chief?", o: ["By licking Chief's face", "By writing him a letter", "By singing opera", "By bowing politely"], a: 0 },
  { id: 14, level: 1, q: "Can Dog Man speak in full English sentences?", o: ["Yes, he gives long speeches", "No, he mostly barks and makes expressions", "Only when he is sleeping", "Only when he wears glasses"], a: 1 },
  { id: 15, level: 1, q: "What kind of animal is Flippy?", o: ["A turtle", "A bird", "A fish", "A rabbit"], a: 2 },
  { id: 16, level: 1, q: "What kind of animal is Zuzu?", o: ["A cat", "A frog", "A pig", "A poodle"], a: 3 },
  { id: 17, level: 1, q: "Who is Petey's grumpy father?", o: ["Grampa", "Chief", "Big Jim", "Officer Knight"], a: 0 },
  { id: 18, level: 1, q: "What did Petey call himself at the beginning of the series?", o: ["The Best Baker Alive", "The World's Most Evil Cat", "The Fastest Runner", "The King of Frogs"], a: 1 },
  { id: 19, level: 1, q: "What is Li'l Petey's favorite hobby with 80-HD?", o: ["Swimming in the ocean", "Fixing airplanes", "Making comic books", "Driving buses"], a: 2 },
  { id: 20, level: 1, q: "What is the name of the comic club that Li'l Petey starts?", o: ["Dog Man Fan Club", "Super Police Club", "Evil Fish Club", "Cat Kid Comic Club"], a: 3 },
  { id: 21, level: 1, q: "What kind of animal is Molly from Cat Kid Comic Club?", o: ["A frog", "A kitten", "A puppy", "A monkey"], a: 0 },
  { id: 22, level: 1, q: "What machine did Petey use to create Li'l Petey?", o: ["A time machine", "A cloning machine", "A popcorn machine", "A washing machine"], a: 1 },
  { id: 23, level: 1, q: "Why was Petey surprised when Li'l Petey came out of the machine?", o: ["He was a giant elephant", "He was invisible", "He was a tiny baby kitten instead of a grown-up", "He was made of ice cream"], a: 2 },
  { id: 24, level: 1, q: "What kind of house does Dog Man live in?", o: ["A castle", "A submarine", "A treehouse", "A doghouse"], a: 3 },
  { id: 25, level: 1, q: "What is the title of the second Dog Man book?", o: ["Dog Man: Unleashed", "Dog Man: Space Trip", "Dog Man: Pirate Gold", "Dog Man: Snow Day"], a: 0 },
  { id: 26, level: 1, q: "What is the title of the third Dog Man book?", o: ["Dog Man: Cat Party", "Dog Man: A Tale of Two Kitties", "Dog Man: Robo Attack", "Dog Man: Big Splash"], a: 1 },
  { id: 27, level: 1, q: "What is the title of the fourth Dog Man book?", o: ["Dog Man and the Shark", "Dog Man Goes to School", "Dog Man and Cat Kid", "Dog Man in Macau"], a: 2 },
  { id: 28, level: 1, q: "What is Li'l Petey's superhero name?", o: ["Super Fish", "Captain Orange", "Tiny Bark", "Cat Kid"], a: 3 },
  { id: 29, level: 1, q: "What color is Dog Man's fur?", o: ["Brown", "Green", "Purple", "Bright blue"], a: 0 },
  { id: 30, level: 1, q: "What happens when someone throws a ball near Dog Man?", o: ["He runs away scared", "He gets excited and chases it", "He falls asleep", "He turns into a robot"], a: 1 },
  { id: 31, level: 1, q: "What is the name of the friendly nurse who becomes close to Chief?", o: ["Doctor Cat", "Officer Sarah", "Nurse Lady", "Captain Molly"], a: 2 },
  { id: 32, level: 1, q: "What special power does Flippy have?", o: ["Breathing fire", "Running at light speed", "Turning into sand", "Telekinesis (moving things with his mind)"], a: 3 },
  { id: 33, level: 1, q: "What did Petey spray on things to make them come alive?", o: ["Living Spray", "Bubble Soap", "Orange Paint", "Lemon Juice"], a: 0 },
  { id: 34, level: 1, q: "What did Petey spray on himself in Book 1 to disappear?", o: ["Sleepy Spray", "Invisible Spray", "Freeze Spray", "Glitter Spray"], a: 1 },
  { id: 35, level: 1, q: "What is 80-HD's favorite creative activity besides making comics?", o: ["Playing soccer", "Baking bread", "Painting artwork", "Fishing"], a: 2 },
  { id: 36, level: 1, q: "What is the name of the big, friendly orange cat who loves knitting?", o: ["Piggy", "Flippy", "Grampa", "Big Jim"], a: 3 },
  { id: 37, level: 1, q: "What animal is Piggy, the villain who leads the FLEAS?", o: ["A pig", "A dog", "A frog", "A duck"], a: 0 },
  { id: 38, level: 1, q: "What animal is Crunky, one of Piggy's partners?", o: ["A tiger", "A monkey", "A whale", "A horse"], a: 1 },
  { id: 39, level: 1, q: "What animal is Bub, another member of the FLEAS?", o: ["A penguin", "A bear", "A crocodile", "A mouse"], a: 2 },
  { id: 40, level: 1, q: "What is the name of the superhero team formed by Dog Man, Li'l Petey, and 80-HD?", o: ["The Police Squad", "The Cat Gang", "The Robo Team", "The Supa Buddies"], a: 3 },

  // ==================== LEVEL 2 (Medium: #41 - #80) ====================
  { id: 41, level: 2, q: "In Book 1, who planted the bomb that injured Officer Knight and Greg?", o: ["Petey", "Flippy", "Piggy", "Dr. Scum"], a: 0 },
  { id: 42, level: 2, q: "In Book 1, what happened when Petey sucked all the words out of the city's books?", o: ["Everyone grew wings", "Everyone forgot how to read and think clearly", "The ocean dried up", "All cars turned into bicycles"], a: 1 },
  { id: 43, level: 2, q: "In Book 2 (Unleashed), what was Flat Petey originally made of?", o: ["Metal", "Wood", "A cardboard cutout", "Plastic bricks"], a: 2 },
  { id: 44, level: 2, q: "How did Flat Petey come to life in Book 2?", o: ["Lightning struck him", "Dog Man wished on a star", "He fell into the sea", "Petey sprayed him with Living Spray"], a: 3 },
  { id: 45, level: 2, q: "What tiny pills gave Flippy his super-smart brain and telekinetic powers?", o: ["Supa Brain Dots", "Magic Jellybeans", "Power Cookies", "Turbo Vitamins"], a: 0 },
  { id: 46, level: 2, q: "In Book 2, what giant objects did Flippy bring to life to attack the city?", o: ["Cruise ships", "City buildings", "Airplanes", "Mountains"], a: 1 },
  { id: 47, level: 2, q: "In Book 3 (A Tale of Two Kitties), what did Petey put Li'l Petey in when he tried to leave him on the street?", o: ["A suitcase", "A shopping cart", "A cardboard box", "A police car"], a: 2 },
  { id: 48, level: 2, q: "Who found Li'l Petey in the box and adopted him?", o: ["Chief", "Sarah Hatoff", "Grampa", "Dog Man"], a: 3 },
  { id: 49, level: 2, q: "What is Dog Man's superhero alter-ego name in the Supa Buddies?", o: ["The Bark Knight", "Super Pup", "Captain Bone", "Mighty Hound"], a: 0 },
  { id: 50, level: 2, q: "What is 80-HD's superhero name in the Supa Buddies?", o: ["Iron Bot", "Lightning Dude", "Mega Orange", "Laser Kid"], a: 1 },
  { id: 51, level: 2, q: "In Book 5 (Lord of the Fleas), what does the villain group name F.L.E.A.S. stand for?", o: ["Fast Lions Eating Apples Slowly", "Flying Lizards Everywhere At Sunset", "Fuzzy Little Evil Animal Squad", "Friendly Little Elephants And Sharks"], a: 2 },
  { id: 52, level: 2, q: "What is the title of the fifth Dog Man book?", o: ["Dog Man: Fetch-22", "Dog Man: Grime and Punishment", "Dog Man: Mothering Heights", "Dog Man: Lord of the Fleas"], a: 3 },
  { id: 53, level: 2, q: "What is Big Jim's superhero name?", o: ["Commander Cupcake", "Captain Yarn", "Super Donut", "Mighty Muffin"], a: 0 },
  { id: 54, level: 2, q: "In Book 6 (Brawl of the Wild), what happens to Dog Man after he is framed for a crime?", o: ["He moves to another planet", "He is sent to the Dog Pound (jail)", "He becomes the Mayor", "He opens a bakery"], a: 1 },
  { id: 55, level: 2, q: "Who helps clear Dog Man's name when he is locked up in Brawl of the Wild?", o: ["Only the Mayor", "The FLEAS", "The Supa Buddies and Petey", "A group of sharks"], a: 2 },
  { id: 56, level: 2, q: "Where does Petey's secret lab hide in the city?", o: ["Under Chief's desk", "Inside a bakery", "On top of a school bus", "In an abandoned building"], a: 3 },
  { id: 57, level: 2, q: "What does Li'l Petey call Petey after they become a family?", o: ["Papa", "Boss", "Captain", "Mr. Cat"], a: 0 },
  { id: 58, level: 2, q: "How does 80-HD usually express his feelings since he doesn't talk much?", o: ["By writing long essays", "Through his art, actions, and facial expressions", "By shouting into a megaphone", "By playing the drums"], a: 1 },
  { id: 59, level: 2, q: "In Book 4 (Dog Man and Cat Kid), who is the famous actress filming a movie in the city?", o: ["Sarah Hatoff", "Nurse Lady", "Yolay Caprese", "Molly"], a: 2 },
  { id: 60, level: 2, q: "Why does Petey dress up in a disguise in Dog Man and Cat Kid?", o: ["To win a cooking contest", "To drive a train", "To buy groceries", "To sneak onto the movie set"], a: 3 },
  { id: 61, level: 2, q: "What does Dog Man often accidentally destroy at the police station because he is clumsy?", o: ["Chief's furniture and papers", "The entire city bridge", "Petey's cloning machine", "Sarah's helicopter"], a: 0 },
  { id: 62, level: 2, q: "What is the name of the interactive comic page feature where you flip back and forth fast?", o: ["Speed-O-Page", "Flip-O-Rama", "Zoom-O-Book", "Spin-O-Toon"], a: 1 },
  { id: 63, level: 2, q: "What does Petey give up so he can spend more time taking care of Li'l Petey?", o: ["Eating fish", "Wearing orange fur", "Being a full-time supervillain", "Sleeping in a bed"], a: 2 },
  { id: 64, level: 2, q: "In Book 7 (For Whom the Ball Rolls), what vet item was Dog Man afraid of?", o: ["A thermometer", "A leash", "A toothbrush", "The plastic cone"], a: 3 },
  { id: 65, level: 2, q: "Who is the villainous scientist who builds a giant robot in For Whom the Ball Rolls?", o: ["Dr. Scum", "Dr. Cheese", "Dr. Bark", "Dr. Cloud"], a: 0 },
  { id: 66, level: 2, q: "Why was Petey officially released from Cat Jail in Book 7?", o: ["He dug a tunnel out", "He earned a pardon for doing good deeds", "The jail closed down", "Grampa paid a million dollars"], a: 1 },
  { id: 67, level: 2, q: "What does Grampa do when he first shows up at Petey's secret lab?", o: ["He cleans the whole lab", "He bakes cookies for Li'l Petey", "He steals Petey's stuff and acts mean", "He joins the police force"], a: 2 },
  { id: 68, level: 2, q: "Who is Flippy rebuilt into after his defeat in Book 2?", o: ["A wooden puppet", "A giant butterfly", "A regular goldfish", "A cyborg fish"], a: 3 },
  { id: 69, level: 2, q: "What does Sarah Hatoff always carry when she is working?", o: ["A microphone", "A frying pan", "A skateboard", "A fishing rod"], a: 0 },
  { id: 70, level: 2, q: "What color is the police uniform that Dog Man wears?", o: ["Red", "Blue", "Yellow", "Purple"], a: 1 },
  { id: 71, level: 2, q: "What does Chief do when Dog Man makes a huge mess?", o: ["He never notices", "He gives Dog Man a trophy", "He yells in frustration, then forgives him", "He moves to another country"], a: 2 },
  { id: 72, level: 2, q: "What is Big Jim's favorite calming hobby in jail?", o: ["Skateboarding", "Swimming", "Playing chess", "Knitting"], a: 3 },
  { id: 73, level: 2, q: "Which villain in the FLEAS is the bossy mastermind?", o: ["Piggy", "Crunky", "Bub", "Zuzu"], a: 0 },
  { id: 74, level: 2, q: "In Book 5, why do Crunky and Bub often mess up Piggy's evil plans?", o: ["They are secret police officers", "They get confused and aren't very bright", "They fall asleep every minute", "They are invisible"], a: 1 },
  { id: 75, level: 2, q: "What happened to Petey's tail in the early books?", o: ["It grew ten feet long", "It turned bright green", "It got flattened/bandaged in a mishap", "It could shoot lasers"], a: 2 },
  { id: 76, level: 2, q: "How does Li'l Petey travel quickly when he is with 80-HD?", o: ["On a train", "In a hot air balloon", "By swimming", "Riding on 80-HD's shoulder or hand"], a: 3 },
  { id: 77, level: 2, q: "Who teaches Dog Man and Li'l Petey how to work together as a family?", o: ["They learn together with Petey and 80-HD", "Only the Mayor", "Only Dr. Scum", "A spaceship computer"], a: 0 },
  { id: 78, level: 2, q: "In Book 1, what did Petey build to take over the police station?", o: ["A giant pizza", "A robot vacuum and mechanical traps", "A submarine", "A Ferris wheel"], a: 1 },
  { id: 79, level: 2, q: "What is the title of the sixth Dog Man book?", o: ["Dog Man: Unleashed", "Dog Man: Fetch-22", "Dog Man: Brawl of the Wild", "Dog Man: The Scarlet Shedder"], a: 2 },
  { id: 80, level: 2, q: "What is the title of the seventh Dog Man book?", o: ["Dog Man: Lord of the Fleas", "Dog Man: Mothering Heights", "Dog Man: Cat Kid", "Dog Man: For Whom the Ball Rolls"], a: 3 },

  // ==================== LEVEL 3 (Hard: #81 - #120) ====================
  { id: 81, level: 3, q: "In Book 8 (Fetch-22), why is the book called 'Fetch-22'?", o: ["Because 22 baby frogs (tadpoles) get superpowers and cause chaos", "Because Dog Man is 22 years old", "Because Petey builds 22 spaceships", "Because Chief owns 22 hats"], a: 0 },
  { id: 82, level: 3, q: "In Fetch-22, which TV character gets telekinetic powers and turns into a villain?", o: ["Sarah Hatoff", "Fair Fairy", "Nurse Lady", "Yolay Caprese"], a: 1 },
  { id: 83, level: 3, q: "Which smart baby frog from Fetch-22 becomes one of the leaders of Cat Kid Comic Club?", o: ["Zuzu", "Piggy", "Molly", "Bub"], a: 2 },
  { id: 84, level: 3, q: "How does Flippy change by the end of Fetch-22?", o: ["He moves to the moon", "He shrinks to the size of an ant", "He becomes the Mayor", "He turns good and adopts the baby frogs"], a: 3 },
  { id: 85, level: 3, q: "In Book 9 (Grime and Punishment), what bad thing happens to Dog Man at work?", o: ["The Mayor fires him and takes away his badge", "He gets promoted to President", "He loses his hat in the ocean", "He forgets how to bark"], a: 0 },
  { id: 86, level: 3, q: "In Grime and Punishment, who teams up with Grampa to cause trouble?", o: ["Chief and Sarah", "Crunky and Bub", "Molly and Flippy", "George and Harold"], a: 1 },
  { id: 87, level: 3, q: "What is the title of the tenth Dog Man book?", o: ["Dog Man: Brawl of the Wild", "Dog Man: Fetch-22", "Dog Man: Mothering Heights", "Dog Man: Unleashed"], a: 2 },
  { id: 88, level: 3, q: "In Mothering Heights, whose loving childhood memories with Petey are shown?", o: ["Chief's grandmother", "Dog Man's cousin", "Flippy's sister", "Petey's mom (Grace)"], a: 3 },
  { id: 89, level: 3, q: "In Book 11 (Twenty Thousand Fleas Under the Sea), what giant vehicle does Piggy build?", o: ["A giant pig-shaped submarine", "A giant carrot airplane", "A golden train", "A floating castle"], a: 0 },
  { id: 90, level: 3, q: "Which classic novel inspired the title 'Twenty Thousand Fleas Under the Sea'?", o: ["Treasure Island", "Twenty Thousand Leagues Under the Sea", "Alice in Wonderland", "Charlotte's Web"], a: 1 },
  { id: 91, level: 3, q: "In Book 12 (The Scarlet Shedder), what animal sprays Dog Man?", o: ["A porcupine", "A raccoon", "A skunk", "A squirrel"], a: 2 },
  { id: 92, level: 3, q: "In The Scarlet Shedder, what turns Dog Man's fur bright red?", o: ["Red paint", "Strawberry jam", "Cherry soda", "A bath in tomato juice"], a: 3 },
  { id: 93, level: 3, q: "Why did Dog Man get bathed in tomato juice in The Scarlet Shedder?", o: ["To wash away the terrible skunk smell", "To win a costume contest", "Because he fell into a soup pot", "Because Petey tricked him"], a: 0 },
  { id: 94, level: 3, q: "In The Scarlet Shedder, why is Dog Man called a 'shedder'?", o: ["He builds garden sheds", "He leaves red dog fur everywhere he goes", "He shreds paper at school", "He rides a red sled"], a: 1 },
  { id: 95, level: 3, q: "Which classic novel inspired the title 'A Tale of Two Kitties'?", o: ["The Cat in the Hat", "Black Beauty", "A Tale of Two Cities", "Peter Pan"], a: 2 },
  { id: 96, level: 3, q: "Which classic novel inspired the title 'Lord of the Fleas'?", o: ["The Jungle Book", "Little Women", "Moby-Dick", "Lord of the Flies"], a: 3 },
  { id: 97, level: 3, q: "Which classic novel inspired the title 'Grime and Punishment'?", o: ["Crime and Punishment", "Oliver Twist", "The Secret Garden", "Robinson Crusoe"], a: 0 },
  { id: 98, level: 3, q: "Which classic novel inspired the title 'Mothering Heights'?", o: ["Little House on the Prairie", "Wuthering Heights", "Heidi", "Anne of Green Gables"], a: 1 },
  { id: 99, level: 3, q: "Which classic novel inspired the title 'Brawl of the Wild'?", o: ["White Fang", "The Wind in the Willows", "The Call of the Wild", "Stuart Little"], a: 2 },
  { id: 100, level: 3, q: "In Cat Kid Comic Club, who is the bossy sister frog who often argues with Melvin?", o: ["Zuzu", "Sarah", "Grace", "Naomi"], a: 3 },
  { id: 101, level: 3, q: "In Cat Kid Comic Club, which brother frog loves silly jokes and argues with Naomi?", o: ["Melvin", "Grampa", "Officer Knight", "Dr. Scum"], a: 0 },
  { id: 102, level: 3, q: "How many baby frogs does Flippy take care of in Cat Kid Comic Club?", o: ["5", "21", "100", "3"], a: 1 },
  { id: 103, level: 3, q: "What school do George and Harold (the fictional creators of Dog Man) attend?", o: ["Sunny Side High", "Cat Kid Academy", "Jerome Horwitz Elementary School", "Bark Knight Middle School"], a: 2 },
  { id: 104, level: 3, q: "Who is the other famous superhero created by George and Harold in the same universe?", o: ["Super Fish", "Doctor Cat", "Mega Dog", "Captain Underpants"], a: 3 },
  { id: 105, level: 3, q: "In Book 7 (For Whom the Ball Rolls), how does Petey's dad (Grampa) treat Petey when Petey was a kitten?", o: ["He abandoned Petey and his mom", "He bought him a giant castle", "He trained him to be a police officer", "He took him around the world"], a: 0 },
  { id: 106, level: 3, q: "What does Li'l Petey call Grampa even though Grampa is grumpy?", o: ["Mr. Mean", "Grampa", "Captain Cat", "Uncle Orange"], a: 1 },
  { id: 107, level: 3, q: "In Fetch-22, what does Li'l Petey give to Flippy to help cheer him up?", o: ["A police badge", "A pile of gold coins", "Friendship, kindness, and comic-making", "A giant submarine"], a: 2 },
  { id: 108, level: 3, q: "What color is the cape that Cat Kid (Li'l Petey) wears?", o: ["Purple", "Black", "Green", "Red"], a: 3 },
  { id: 109, level: 3, q: "In Book 4 (Dog Man and Cat Kid), what does Petey use to try to steal the spotlight on the movie set?", o: ["A giant robot / disguise scheme", "A magic carpet", "A flock of pigeons", "A time-freezing watch"], a: 0 },
  { id: 110, level: 3, q: "What job does Milly have in the Dog Man series?", o: ["A news reporter", "A police officer", "A movie director", "A pet shop owner"], a: 1 },
  { id: 111, level: 3, q: "Who is the Mayor's assistant who later becomes Mayor in the series?", o: ["Grampa", "Big Jim", "A new kind Mayor (after the mean Mayor is removed)", "Piggy"], a: 2 },
  { id: 112, level: 3, q: "In Book 10 (Mothering Heights), what giant monster made of trash/objects do the heroes have to stop?", o: ["A giant ice cube", "A giant rubber duck", "A giant train", "A giant monster powered by Petey's old villain gear"], a: 3 },
  { id: 113, level: 3, q: "What does Big Jim do when he sees someone who is sad or angry?", o: ["He tries to cheer them up with kindness and snacks", "He runs away immediately", "He steals their bicycle", "He locks them in a box"], a: 0 },
  { id: 114, level: 3, q: "In Book 11 (Twenty Thousand Fleas Under the Sea), which three villains team up inside the submarine?", o: ["Chief, Sarah, and Zuzu", "Piggy, Crunky, and Bub", "Molly, Naomi, and Melvin", "Dog Man, Li'l Petey, and 80-HD"], a: 1 },
  { id: 115, level: 3, q: "What does 80-HD paint that makes everyone amazed in the books?", o: ["Blank white walls", "Only black dots", "Beautiful, expressive paintings and portraits", "Traffic signs"], a: 2 },
  { id: 116, level: 3, q: "Why does Dog Man split time taking care of Li'l Petey with Petey?", o: ["Because Dog Man moved to Mars", "Because Petey lost his house", "Because Chief ordered them to", "Because both Dog Man and Petey love Li'l Petey like family"], a: 3 },
  { id: 117, level: 3, q: "What does Petey build in Book 3 to help him do chores and watch Li'l Petey?", o: ["The robot 80-HD", "A flying bus", "A giant treehouse", "A pizza robot"], a: 0 },
  { id: 118, level: 3, q: "In Book 8 (Fetch-22), why was Li'l Petey feeling sad at the start of the story?", o: ["He lost his favorite shoe", "He felt like the world was full of mean people and Petey wouldn't stay", "He failed a math test", "He forgot how to draw"], a: 1 },
  { id: 119, level: 3, q: "What happens when Dog Man is sprayed with Living Spray or faces living objects?", o: ["He turns into a cat", "He hides under a bed", "He teams up with the Supa Buddies to stop the chaos", "He flies away"], a: 2 },
  { id: 120, level: 3, q: "What is the title of the twelfth Dog Man book?", o: ["Dog Man: Unleashed", "Dog Man: Fetch-22", "Dog Man: Lord of the Fleas", "Dog Man: The Scarlet Shedder"], a: 3 },
];

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function shuffleDogManOptions(q: DogManQuestion): ShuffledDogManQuestion {
  const indexed = q.o.map((text, idx) => ({ text, isCorrect: idx === q.a }));
  const shuffled = shuffleArray(indexed);
  const correctIdx = shuffled.findIndex((item) => item.isCorrect);
  return {
    id: q.id,
    level: q.level,
    q: q.q,
    options: shuffled.map((item) => item.text),
    correctIdx: correctIdx >= 0 ? correctIdx : 0,
  };
}

export function pickDogManRoundQuestions(
  mode: DogManMode,
  recentIds: number[] = [],
  count = 10
): ShuffledDogManQuestion[] {
  const pool =
    mode === 'level1'
      ? DOG_MAN_QUESTIONS.filter((q) => q.level === 1)
      : mode === 'level2'
        ? DOG_MAN_QUESTIONS.filter((q) => q.level === 2)
        : mode === 'level3'
          ? DOG_MAN_QUESTIONS.filter((q) => q.level === 3)
          : DOG_MAN_QUESTIONS;

  const recentSet = new Set(recentIds);
  const fresh = shuffleArray(pool.filter((q) => !recentSet.has(q.id)));
  const recycled = shuffleArray(pool.filter((q) => recentSet.has(q.id)));

  const picked: DogManQuestion[] = [];
  for (const q of fresh) {
    if (picked.length >= count) break;
    picked.push(q);
  }
  for (const q of recycled) {
    if (picked.length >= count) break;
    picked.push(q);
  }
  return picked.map(shuffleDogManOptions);
}
