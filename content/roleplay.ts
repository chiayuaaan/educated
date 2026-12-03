import type { Choice, Condition, Person, Scene, Story } from "@/lib/roleplay";

export const historicalSources = [
  {
    id: "dynamo",
    title: "Operation Dynamo: things you need to know",
    publisher: "English Heritage",
    url: "https://www.english-heritage.org.uk/visit/places/dover-castle/history-and-stories/operation-dynamo-things-you-need-to-know",
    note: "The evacuation dates, scale, shipping and the important role of the East Mole.",
  },
  {
    id: "france",
    title: "The fall of France in 1940",
    publisher: "English Heritage",
    url: "https://www.english-heritage.org.uk/visit/places/dover-castle/history-and-stories/fall-of-france/",
    note: "The retreat and the wider military circumstances. French, Belgian and British defenders helped hold the evacuation perimeter.",
  },
  {
    id: "navy",
    title: "The 80th anniversary of Dunkirk",
    publisher: "Royal Navy",
    url: "https://www.royalnavy.mod.uk/news/2020/june/04/200604-brnc-dunkirk-ceremony",
    note: "Operation Dynamo ran from 26 May to 4 June 1940 and evacuated 338,226 soldiers.",
  },
];
export const historicalTimeline = [
  {
    date: "10 May 1940",
    title: "The western offensive",
    text: "German forces invade the Low Countries and France. The Allied position deteriorates rapidly.",
    source: "france",
  },
  {
    date: "26 May 1940",
    title: "Operation Dynamo begins",
    text: "An evacuation by sea is authorised. This fictional soldier’s story begins outside Bergues.",
    source: "dynamo",
  },
  {
    date: "Late May – early June",
    title: "A defended perimeter",
    text: "Allied troops hold a shrinking pocket while naval and civilian vessels evacuate soldiers. Waiting is dangerous; a place aboard is uncertain.",
    source: "france",
  },
  {
    date: "4 June 1940",
    title: "The evacuation ends",
    text: "338,226 troops have been brought to Britain. Many others are killed or captured. Evacuation does not end the war.",
    source: "navy",
  },
];
export const roleplayPlaces = [
  { id: "road", name: "Bergues outskirts", x: 70, y: 78 },
  { id: "village", name: "Village & billet", x: 52, y: 67 },
  { id: "canal", name: "Canal & perimeter", x: 73, y: 48 },
  { id: "aid", name: "Aid post", x: 49, y: 44 },
  { id: "beach", name: "Dunkirk beaches", x: 70, y: 29 },
  { id: "mole", name: "East Mole", x: 53, y: 23 },
  { id: "ship", name: "The Channel", x: 35, y: 17 },
  { id: "home", name: "Dover / later, home", x: 15, y: 11 },
];
export const roleplayImages: Record<string, { src: string; alt: string }> =
  Object.fromEntries(
    [
      [
        "road",
        "A muddy lane outside Bergues, with a retreating column in the distance.",
      ],
      [
        "billet",
        "A letter and enamel mug on a wooden bench in a Flemish barn.",
      ],
      ["village", "A damaged Flemish brick street with an abandoned bicycle."],
      [
        "aid",
        "A schoolroom converted into an aid post, with blankets and bandages.",
      ],
      [
        "canal",
        "A low brick bridge crossing a quiet canal on the evacuation perimeter.",
      ],
      [
        "beach",
        "Distant soldiers wait along a wide beach facing the grey Channel.",
      ],
      [
        "mole",
        "The East Mole stretches into the harbour toward a waiting ship.",
      ],
      ["ship", "An evacuation vessel’s rail, blankets and grey sea at dawn."],
      [
        "home",
        "An empty chair, letter and cup of tea in a modest English home.",
      ],
      [
        "tom",
        "Fictional Private Tom Ellis, speaking quietly inside the farm billet.",
      ],
      [
        "harris",
        "Fictional Sergeant Arthur Harris, listening in a temporary command room.",
      ],
      [
        "claire",
        "Fictional teacher Claire Morel, with a suitcase in a village doorway.",
      ],
      ["edith", "Fictional nurse Edith Walker at the makeshift aid post."],
    ].map(([id, alt]) => [
      id,
      {
        src: `/images/roleplay/${id}.webp`,
        alt: `${alt} AI-generated reconstruction, not an archival photograph.`,
      },
    ]),
  );
const gte = (
  stat:
    | "condition"
    | "morale"
    | "loyalty"
    | "leadership"
    | "delay"
    | "disobedience",
  min: number,
): Condition => ({ stat, min });
const lte = (
  stat: "condition" | "morale" | "delay",
  max: number,
): Condition => ({ stat, max });
const flag = (name: string): Condition => ({ flag: name });
const c = (
  id: string,
  label: string,
  detail: string,
  to: Choice["to"],
  effect: Choice["effect"],
  consequence: string,
  when?: Condition,
): Choice => ({
  id,
  label,
  detail,
  to,
  effect: effect
    ? {
        ...effect,
        stats: {
          ...effect.stats,
          reputation:
            (effect.stats?.leadership ?? 0) + (effect.stats?.loyalty ?? 0),
        },
      }
    : undefined,
  consequence,
  when,
});
const scene = (data: Omit<Scene, "alt">): Scene => ({
  ...data,
  alt: roleplayImages[data.image].alt,
});
const people: Person[] = [
  {
    id: "tom",
    name: "Tom Ellis",
    role: "Private · printer’s apprentice, 22",
    image: "tom",
    description:
      "He jokes when silence grows too heavy. He wants you both to get home; he does not always agree on how.",
    topics: [
      {
        id: "home",
        label: "What are you thinking about?",
        answer:
          "The noise of the press at work. Ridiculous, isn’t it? Spent years wanting it quiet. Now I’d give anything to hear it again.",
        variations: [
          {
            when: { relation: "tom", max: -1 },
            text: "Home. Same as everyone. I’m not sure we’re looking out for each other anymore.",
          },
          {
            when: flag("letter"),
            text: "You wrote home. I keep starting mine in my head. How do you say you’re frightened without making them frightened too?",
          },
        ],
      },
      {
        id: "trust",
        label: "Can we stay together?",
        answer:
          "I’d like that. But promise me you’ll tell me if the plan changes.",
        variations: [
          {
            when: flag("tom-abandoned"),
            text: "You left when I couldn’t walk. I understand being afraid. Understanding isn’t the same as trusting you.",
          },
          {
            when: { relation: "tom", min: 3 },
            text: "You came back for me. I won’t forget. Just don’t spend your last bit of strength pretending you’ve plenty left.",
          },
        ],
      },
      {
        id: "fear",
        label: "Are you afraid?",
        answer:
          "Every time I hear an engine. You? We don’t have to make a speech about it.",
      },
    ],
  },
  {
    id: "harris",
    name: "Arthur Harris",
    role: "Sergeant · career soldier, 34",
    image: "harris",
    description:
      "He trusts routine because he has little else to offer. His certainty thins when nobody brings new orders.",
    topics: [
      {
        id: "orders",
        label: "Do the orders still make sense?",
        answer:
          "They tell us where the others expect to find us. That matters. It doesn’t mean I know what’s happening everywhere.",
        variations: [
          {
            when: gte("disobedience", 2),
            text: "You’ve left your place more than once. I need an explanation, and I need to know who I can still account for.",
          },
        ],
      },
      {
        id: "lead",
        label: "What makes someone a leader?",
        answer:
          "Knowing who is missing before you start counting equipment. And admitting what you don’t know.",
        variations: [
          {
            when: gte("leadership", 3),
            text: "The others look to you now. It isn’t a decoration. It means they’ll live with the consequences of what you decide.",
          },
        ],
      },
      {
        id: "evacuation",
        label: "Will everyone get away?",
        answer:
          "I can’t promise that. I can give you the next task, and I can try not to waste the time you spend doing it.",
      },
    ],
  },
  {
    id: "claire",
    name: "Claire Morel",
    role: "Schoolteacher · civilian, 29",
    image: "claire",
    description:
      "Her pupils have scattered. She knows the lanes, but her help is not an unlimited resource for passing soldiers.",
    topics: [
      {
        id: "village",
        label: "Why are you still here?",
        answer:
          "My mother will not leave without knowing where my brother is. A uniform makes movement look simple. It isn’t simple for us.",
      },
      {
        id: "help",
        label: "Can you help us find a route?",
        answer:
          "I know a farm track. I don’t know whether it is safe today. Yesterday’s road is not a promise.",
        variations: [
          {
            when: { relation: "claire", min: 2 },
            text: "You helped with the water and carried the letter. I’ll tell you about the old farm, but I cannot promise shelter will stay hidden.",
          },
        ],
      },
      {
        id: "letter",
        label: "Who is the letter for?",
        answer:
          "My brother. If you ever find a postal service, let him know we stayed together. Do not invent a reassuring ending for us.",
      },
    ],
  },
  {
    id: "edith",
    name: "Edith Walker",
    role: "Nurse · temporary aid post, 31",
    image: "edith",
    description:
      "Kindness expressed as practical questions. She has a queue of people to help and too few supplies.",
    topics: [
      {
        id: "injury",
        label: "Can I keep going?",
        answer:
          "Tell me what hurts before telling me what you think I want to hear. I can dress it; I cannot give you back the sleep you’ve missed.",
        variations: [
          {
            when: lte("condition", 3),
            text: "Sit down. Exhaustion is not a lack of courage. You need treatment and help reaching the coast, not another task.",
          },
        ],
      },
      {
        id: "care",
        label: "How do you decide who to help?",
        answer:
          "Who needs something I can do now. It’s a dreadful question when the things we can do are fewer than the people waiting.",
      },
      {
        id: "after",
        label: "What happens afterwards?",
        answer:
          "First we get through today. Later, tell somebody what happened. You don’t have to carry every part of it alone.",
      },
    ],
  },
];

const scenes: Scene[] = [
  scene({
    id: "orders",
    chapter: 1,
    title: "The road north",
    date: "26 May 1940 · afternoon",
    place: "Outside Bergues, France",
    map: "road",
    image: "road",
    atmosphere: "rain",
    npc: "harris",
    dialogue:
      "Keep the section together. If you lose sight of us, ask for the canal road.",
    narrative:
      "Your boots have rubbed through the skin at one heel. Somewhere ahead, the column stops again. You are Private Daniel Reed, twenty-four, a railway porter from Leeds. Nobody has told you how far you must walk. Harris has a map that no longer explains where everybody is.",
    inspections: [
      {
        id: "map",
        label: "The folded orders",
        x: 65,
        y: 49,
        text: "A fictional section’s orders, repeatedly amended. The wider retreat and the evacuation perimeter are documented; this section and its exact route are invented.",
        source: "france",
      },
    ],
    choices: [
      c(
        "scout",
        "Offer to check the next turning",
        "You leave the familiar faces for a little while.",
        "billet",
        { stats: { leadership: 1, condition: -1 }, relations: { harris: 1 } },
        "Harris waits for your report before sending the others on.",
      ),
      c(
        "together",
        "Stay beside Tom",
        "He is walking more slowly than he admits.",
        "billet",
        { relations: { tom: 2 }, stats: { morale: 1 } },
        "Tom matches your pace. Neither of you mentions the distance.",
      ),
      c(
        "water",
        "Find water for the section",
        "The column may move before you return.",
        "billet",
        { stats: { supplies: 2, delay: 1, condition: 1 } },
        "The extra water helps, but you reach the billet after the rest.",
      ),
    ],
  }),
  scene({
    id: "billet",
    chapter: 1,
    title: "A place to put down your pack",
    date: "26 May · evening",
    place: "A farm billet",
    map: "village",
    image: "billet",
    atmosphere: "room",
    npc: "tom",
    dialogue: "If this is supper, I’d hate to see breakfast.",
    narrative:
      "For an hour, the barn is almost ordinary. A mug moves from hand to hand. Tom finds a blank corner of paper and offers it to you. Outside, lorries pass without stopping. You realise you have not told your sister where you are; you are not entirely sure yourself.",
    choices: [
      c(
        "write",
        "Write a few lines home",
        "A moment of honesty, even if the letter never leaves.",
        "junction",
        { flags: ["letter"], stats: { morale: 1 } },
        "You write that you are tired. You do not write that you are unafraid.",
      ),
      c(
        "share",
        "Share your last biscuit with Tom",
        "You are hungry too.",
        "junction",
        { relations: { tom: 2 }, stats: { supplies: -1, condition: -1 } },
        "Tom breaks his half again and slides a piece back.",
      ),
      c(
        "sleep",
        "Sleep while there is a chance",
        "Let somebody else keep watch this time.",
        "junction",
        { stats: { condition: 2 } },
        "You wake with straw on your sleeve and a little strength returned.",
      ),
    ],
    inspections: [
      {
        id: "letter",
        label: "An unfinished letter",
        x: 35,
        y: 55,
        text: "“Dear Elsie, I am still with Tom.” This is fictional personal writing, not a quotation from a soldier’s archive. Letters reveal an individual perspective; they do not describe an entire army.",
      },
    ],
  }),
  scene({
    id: "junction",
    chapter: 1,
    title: "Two directions",
    date: "27 May · morning",
    place: "The village turning",
    map: "village",
    image: "village",
    npc: "claire",
    dialogue: "If you are going past the pump, will you stop a moment?",
    narrative:
      "A woman beside a suitcase points back toward the houses. Harris is already taking the section toward the canal. You cannot see what she wants. Stopping may mean losing the section, but walking past is a decision too.",
    choices: [
      c(
        "help",
        "Stop at the house",
        "Find out what she needs before promising anything.",
        "civilian",
        {
          flags: ["met-claire"],
          status: { claire: "with-you" },
          stats: { delay: 1 },
        },
        "You step out of the column. Tom watches the turning for you.",
      ),
      c(
        "orders",
        "Follow the section to the canal",
        "Keep the rendezvous you were given.",
        "headquarters",
        { stats: { loyalty: 1 }, relations: { harris: 1 } },
        "The houses disappear behind you. You do not learn her name.",
      ),
    ],
  }),
  scene({
    id: "civilian",
    chapter: 1,
    title: "What can be carried",
    date: "27 May · morning",
    place: "Claire’s doorway",
    map: "village",
    image: "claire",
    npc: "claire",
    dialogue: "The case isn’t the trouble. My mother cannot carry the water.",
    narrative:
      "Claire has packed school exercise books under a little clothing. Her mother sits behind the door. There is no simple way to move everybody north. Claire asks for water, then asks whether you might carry a letter if you reach a post office.",
    inspections: [
      {
        id: "books",
        label: "The exercise books",
        x: 23,
        y: 57,
        text: "Fictional belongings make this civilian’s situation tangible. Military evacuation and civilian displacement are different experiences; the story cannot stand in for every French civilian’s history.",
      },
    ],
    choices: [
      c(
        "letter",
        "Fetch water and take the letter",
        "You spend time and strength without knowing the outcome.",
        "headquarters",
        {
          relations: { claire: 3 },
          stats: { condition: -1, delay: 1 },
          flags: ["claire-letter", "farm-route"],
          status: { claire: "separated" },
        },
        "Claire tells you of a farm track. She warns that no route is certain.",
      ),
      c(
        "directions",
        "Give her water, then ask directions",
        "Help within the time you think you have.",
        "headquarters",
        {
          relations: { claire: 1 },
          stats: { supplies: -1 },
          flags: ["farm-route"],
          status: { claire: "separated" },
        },
        "She explains the lane carefully. You promise nothing about the post.",
      ),
    ],
  }),
  scene({
    id: "headquarters",
    chapter: 2,
    title: "A map without answers",
    date: "27 May · afternoon",
    place: "Temporary section headquarters",
    map: "canal",
    image: "harris",
    npc: "harris",
    dialogue:
      "They need runners. They also need somebody to know where our own people are.",
    narrative:
      "Harris has found a room, a table and a telephone that works intermittently. Orders place the section near a canal crossing. He asks for help, not because he thinks you are ready, but because nobody here feels ready.",
    choices: [
      c(
        "runner",
        "Take a message to the next section",
        "Useful work, and a chance of losing the way.",
        "bridge",
        {
          stats: { leadership: 2, condition: -1 },
          relations: { harris: 1 },
          flags: ["runner"],
        },
        "You return with a reply and a clearer sense of who is still nearby.",
      ),
      c(
        "count",
        "Account for the men and their supplies",
        "A quieter task with consequences of its own.",
        "bridge",
        {
          stats: { loyalty: 1, supplies: 1 },
          relations: { harris: 1, tom: 1 },
        },
        "Harris crosses two names off his list of missing men.",
      ),
      c(
        "leave",
        "Go looking for a route out alone",
        "You do not tell Harris where you are going.",
        "bridge",
        {
          stats: { disobedience: 1, loyalty: -2, morale: -1 },
          relations: { harris: -2, tom: -1 },
          flags: ["left-orders"],
        },
        "The lane takes you back to the crossing. Your absence has been noticed.",
      ),
    ],
  }),
  scene({
    id: "bridge",
    chapter: 2,
    title: "The crossing",
    date: "28 May · morning",
    place: "A canal on the perimeter",
    map: "canal",
    image: "canal",
    npc: "harris",
    dialogue:
      "Stay until the next party comes through. After that, find us at the aid post.",
    narrative:
      "There are people on the far bank who have not reached the crossing. The noise beyond the trees is closer now. Harris cannot tell you precisely when another section will relieve you. Tom watches your hands while you decide.",
    choices: [
      c(
        "hold",
        "Stay at the crossing",
        "The waiting costs you strength.",
        "wounded",
        {
          stats: { condition: -2, loyalty: 2, leadership: 1, morale: -1 },
          relations: { harris: 1 },
        },
        "The last party reaches your side. You leave later, shaken and exhausted.",
      ),
      c(
        "pair",
        "Ask to organise a relay in pairs",
        "Share the task, but take responsibility for the arrangement.",
        "wounded",
        {
          stats: { leadership: 2, delay: 1 },
          relations: { tom: 1, harris: 1 },
        },
        "The pairs take turns. One frightened man follows because you say you will go with him.",
      ),
      c(
        "abandon",
        "Leave before relief arrives",
        "You cannot face another hour here.",
        "wounded",
        {
          stats: { disobedience: 1, loyalty: -2, morale: -1 },
          relations: { harris: -2 },
          flags: ["bridge-left"],
        },
        "You keep walking. Afterwards, nobody can tell you who used the crossing.",
      ),
    ],
    inspections: [
      {
        id: "perimeter",
        label: "The canal bank",
        x: 69,
        y: 39,
        text: "Allied troops defended a pocket around Dunkirk while the evacuation continued. This particular crossing and its orders are fictional.",
        source: "france",
      },
    ],
  }),
  scene({
    id: "wounded",
    chapter: 2,
    title: "Someone falls behind",
    date: "29 May · morning",
    place: "The lane to the aid post",
    map: "road",
    image: "road",
    npc: "tom",
    dialogue: "It’s the ankle. Give me a minute. Don’t look like that.",
    narrative:
      "Tom cannot put his weight on one foot. He says he can manage, then stops again. The section has rounded the bend. Helping him will slow you both; leaving him means trusting that someone else will stop.",
    choices: [
      c(
        "carry",
        "Support Tom all the way",
        "He needs your shoulder, even though you are exhausted.",
        "aid-post",
        {
          stats: { condition: -2, delay: 1 },
          relations: { tom: 3 },
          flags: ["helped-tom"],
          status: { tom: "wounded" },
        },
        "His arm stays over your shoulder. He stops saying he can manage alone.",
      ),
      c(
        "stretcher",
        "Find two others and improvise support",
        "You need them to believe you have a plan.",
        "aid-post",
        {
          stats: { condition: -1, leadership: 1, delay: 1 },
          relations: { tom: 2 },
          flags: ["helped-tom"],
          status: { tom: "wounded" },
        },
        "Two men turn back. Between you, Tom reaches the aid post.",
        gte("leadership", 2),
      ),
      c(
        "leave",
        "Go ahead without him",
        "Tell yourself the aid post is close.",
        "aid-post",
        {
          relations: { tom: -5 },
          stats: { morale: -2 },
          flags: ["tom-abandoned"],
          status: { tom: "separated" },
        },
        "When you look back, the curve in the lane has hidden him.",
      ),
    ],
  }),
  scene({
    id: "aid-post",
    chapter: 2,
    title: "A schoolroom full of waiting",
    date: "29 May · afternoon",
    place: "A temporary aid post",
    map: "aid",
    image: "aid",
    atmosphere: "room",
    npc: "edith",
    dialogue: "Sit for a moment. Tell me the truth about your foot.",
    narrative:
      "Desks have been pushed against the walls. Edith has more people waiting than she has chairs. Your heel has become difficult to ignore. You could stop for treatment, stay to help, or press on while the road remains open.",
    variations: [
      {
        when: flag("helped-tom"),
        text: "Edith takes Tom to a blanket-covered bench. His ankle needs attention, but he is awake and talking. She notices you leaning on the table. There is a place for you to sit too, if you will accept it.",
      },
    ],
    inspections: [
      {
        id: "tag",
        label: "A patient’s tag",
        x: 42,
        y: 58,
        text: "An invented patient tag, used here to show how identifying and moving people becomes a practical responsibility. It contains no real patient’s personal information.",
      },
    ],
    choices: [
      c(
        "treatment",
        "Accept treatment and a little rest",
        "You will lose time, but walking is getting harder.",
        "after-aid",
        {
          stats: { condition: 3, delay: 1 },
          relations: { edith: 2 },
          flags: ["treated", "met-edith"],
          status: { edith: "with-you" },
        },
        "The bandage changes how you walk. Accepting help feels unexpectedly difficult.",
      ),
      c(
        "assist",
        "Help Edith move the waiting men",
        "Leave with less strength than you arrived with.",
        "after-aid",
        {
          stats: { condition: -1, leadership: 1 },
          relations: { edith: 3 },
          flags: ["met-edith"],
          status: { edith: "with-you" },
        },
        "You learn names while carrying stretchers. Edith remembers yours.",
      ),
      c(
        "go",
        "Say you are fit and keep moving",
        "There is no guarantee of another aid post.",
        "after-aid",
        {
          stats: { condition: -1 },
          flags: ["met-edith", "refused-care"],
          status: { edith: "separated" },
        },
        "Edith gives you a strip of clean cloth anyway.",
      ),
    ],
  }),
  scene({
    id: "after-aid",
    chapter: 2,
    title: "A name in the queue",
    date: "29 May · evening",
    place: "Outside the aid post",
    map: "aid",
    image: "tom",
    npc: "tom",
    dialogue: "You found me. I wasn’t certain you would.",
    enter: [{ effect: { status: { edith: "separated" } } }],
    narrative:
      "By the time you leave, Tom is on a bench outside. Someone helped him in. He can walk with support. The question between you is larger than his ankle now.",
    variations: [
      {
        when: flag("tom-abandoned"),
        text: "Tom has reached the aid post with another party. He looks at your clean bandage, then away. Neither of you knows how to begin. Being reunited has not undone the decision in the lane.",
      },
      {
        when: flag("helped-tom"),
        text: "Tom tries a few steps beside the bench. You both know the road is not finished. He asks whether you will tell him before taking another assignment. It is a small request that sounds like a much larger one.",
      },
    ],
    choices: [
      c(
        "honest",
        "Admit that you were afraid",
        "You cannot make a promise about what comes next.",
        "dispatch",
        {
          relations: { tom: 1 },
          stats: { morale: 1 },
          status: { tom: "wounded" },
        },
        "Tom says he was afraid too. It does not settle everything.",
      ),
      c(
        "distance",
        "Keep the conversation practical",
        "Ask if he can walk, and nothing more.",
        "dispatch",
        { stats: { morale: -1 }, status: { tom: "wounded" } },
        "He answers the question you asked. The other one stays between you.",
      ),
    ],
  }),
  scene({
    id: "dispatch",
    chapter: 3,
    title: "Who will go?",
    date: "30 May · morning",
    place: "A temporary command room",
    map: "canal",
    image: "harris",
    npc: "harris",
    dialogue:
      "There are men who haven’t heard where to assemble. I need somebody they’ll listen to.",
    narrative:
      "A runner is needed again. Harris looks at you differently now, though you cannot tell whether it is trust or simply a shortage of alternatives. Taking responsibility could help the scattered party. It would also take you away from Tom.",
    choices: [
      c(
        "lead",
        "Bring the scattered party in",
        "You will be responsible for people you barely know.",
        "runners",
        {
          stats: { leadership: 2, condition: -1 },
          relations: { harris: 2 },
          flags: ["led-party"],
        },
        "Harris gives you a rendezvous, not a grand speech.",
        gte("leadership", 3),
      ),
      c(
        "stay",
        "Stay with Tom and the walking wounded",
        "Someone else must carry the message.",
        "cellar",
        { relations: { tom: 1 }, stats: { loyalty: 1 } },
        "Tom does not thank you aloud. He makes room beside him.",
      ),
      c(
        "slip",
        "Leave the room and find your own way",
        "For the second time, nobody knows your route.",
        "cellar",
        {
          stats: { disobedience: 1, loyalty: -1, morale: -1 },
          relations: { harris: -2 },
          flags: ["alone"],
        },
        "You reach the shelter without the rendezvous written down.",
      ),
    ],
  }),
  scene({
    id: "runners",
    chapter: 3,
    title: "People, not a head count",
    date: "30 May · midday",
    place: "A side street",
    map: "village",
    image: "village",
    narrative:
      "The party is smaller than Harris expected. One man insists that his brother is following. Another refuses to move until he has found his pack. They are waiting for you to know what to do. You do not.",
    choices: [
      c(
        "listen",
        "Give them time to explain, then move together",
        "Time spent listening may make the next instruction possible.",
        "cellar",
        { stats: { delay: 1, leadership: 1, morale: 1 } },
        "The man leaves his pack. He tells you his name as you walk.",
      ),
      c(
        "hurry",
        "Insist on leaving immediately",
        "You cannot keep searching every street.",
        "cellar",
        { stats: { morale: -1, loyalty: 1 } },
        "The party moves. You cannot stop wondering who might have followed.",
      ),
    ],
  }),
  scene({
    id: "cellar",
    chapter: 3,
    title: "An hour below the street",
    date: "30 May · night",
    place: "A village shelter",
    map: "village",
    image: "billet",
    atmosphere: "room",
    narrative:
      "Someone has found a dry corner, and for once nobody asks you to move. You hear a watch being wound. The quiet makes room for everything you have not wanted to think about.",
    inspections: [
      {
        id: "mug",
        label: "The enamel mug",
        x: 47,
        y: 55,
        text: "A shared drink is a fictional detail here. Domestic objects can make a wartime story legible without turning hardship into a collection of trophies.",
      },
    ],
    choices: [
      c(
        "rest",
        "Rest, without volunteering for anything",
        "You are allowed to need this.",
        "perimeter",
        { stats: { condition: 2, morale: 1 } },
        "For a little while, somebody else listens for orders.",
      ),
      c(
        "watch",
        "Take a turn watching the entrance",
        "You give the others an hour of sleep.",
        "perimeter",
        { stats: { condition: -1, loyalty: 1 }, relations: { tom: 1 } },
        "Tom wakes once, sees you there, and closes his eyes again.",
      ),
    ],
  }),
  scene({
    id: "perimeter",
    chapter: 3,
    title: "The list grows shorter",
    date: "31 May · morning",
    place: "The canal perimeter",
    map: "canal",
    image: "canal",
    npc: "harris",
    dialogue:
      "We move toward the coast tonight. First, I need to know who is still behind us.",
    narrative:
      "Harris asks for one more task before leaving. You have spent days measuring what your body can do and discovering that it can do less. A list of names lies on his map. Some spaces have been left blank.",
    choices: [
      c(
        "check",
        "Check the last shelter yourself",
        "Go far enough to be useful, even if it costs the evening.",
        "separation",
        {
          stats: { condition: -2, leadership: 1, delay: 1 },
          relations: { harris: 1 },
          flags: ["last-party"],
        },
        "You bring back two men and no answer for the others.",
      ),
      c(
        "report",
        "Pass on what you know and stay with the section",
        "Accept the limits of your information.",
        "separation",
        { stats: { loyalty: 1 } },
        "Harris marks uncertainty as uncertainty. He does not fill the gaps with guesses.",
      ),
      c(
        "break",
        "Refuse the task and walk away",
        "You no longer trust the promises attached to orders.",
        "separation",
        {
          stats: { disobedience: 1, loyalty: -1, morale: -1 },
          relations: { harris: -2 },
        },
        "Your name remains on the list, but no location is written beside it.",
      ),
    ],
  }),
  scene({
    id: "separation",
    chapter: 3,
    title: "When the road divides again",
    date: "31 May · evening",
    place: "The northern lanes",
    map: "road",
    image: "road",
    narrative:
      "The sign to the coast points one way. The lane Claire described turns the other. Your relationship with the section, the time you have lost and the people you have helped now shape the routes you can honestly take.",
    choices: [
      c(
        "section",
        "Return to the section’s coastal route",
        "You will have to answer for any absences.",
        "dunes",
        {},
        "You find the next party before dark.",
      ),
      c(
        "farm",
        "Look for Claire’s farm shelter",
        "You know the route because you stopped to help.",
        "farm",
        { stats: { disobedience: 1, delay: 1 }, flags: ["farm-detour"] },
        "You follow the track away from the column.",
        { all: [flag("farm-route"), gte("disobedience", 2)] },
      ),
      c(
        "shortcut",
        "Try an unmarked lane alone",
        "You are already late and do not know who holds it.",
        "cut-off",
        { stats: { delay: 1 }, flags: ["isolated"] },
        "The coastal signs disappear. Nobody here recognises your rendezvous.",
        gte("delay", 3),
      ),
    ],
  }),
  scene({
    id: "farm",
    chapter: 3,
    title: "A roof, not a way home",
    date: "1 June · morning",
    place: "A farm beyond the column",
    map: "village",
    image: "claire",
    npc: "claire",
    dialogue: "I can let you sleep. I cannot make you someone else.",
    narrative:
      "Claire has reached the farm. Staying would mean remaining away from your unit as the military situation changes around you. Going back means giving up the one place where nobody is ordering you to move. There is no safe promise in either direction.",
    choices: [
      c(
        "hide",
        "Remain hidden and leave the army behind",
        "Your earlier departures have brought you to this decision.",
        "end-desertion",
        {
          flags: ["deserted"],
          status: { harris: "separated", tom: "separated", claire: "with-you" },
        },
        "Claire offers food, not absolution. Your absence becomes a life you must explain.",
        { relation: "claire", min: 2 },
      ),
      c(
        "return",
        "Take the risk of returning to the coast",
        "Ask the section to hear your account later.",
        [{ to: "cut-off", when: gte("delay", 6) }, { to: "dunes" }],
        { flags: ["returned"] },
        "You leave the farm in daylight. The road may no longer be the road you remember.",
      ),
    ],
  }),
  scene({
    id: "cut-off",
    chapter: 3,
    title: "The road has changed hands",
    date: "1 June · afternoon",
    place: "An isolated lane",
    map: "road",
    image: "village",
    narrative:
      "A party ahead orders you to stop. There is no route back to your section in sight. You have been delayed, separated and unsure of your position for too long. The choice now is about how to meet captivity, not how to win a fight.",
    choices: [
      c(
        "surrender",
        "Surrender and stay with the other prisoners",
        "Survival will mean a different kind of uncertainty.",
        "end-captured",
        {
          flags: ["captured"],
          status: { tom: "separated", harris: "separated", edith: "separated" },
        },
        "Your name is taken. You do not know when you will be allowed to write home.",
      ),
      c(
        "wait",
        "Help an exhausted man before joining the prisoners",
        "You cannot change where the road has led.",
        "end-captured",
        { stats: { condition: -1 }, flags: ["captured", "helped-prisoner"] },
        "He gives you his name. It is the first ordinary conversation of a very different journey.",
      ),
    ],
  }),
  scene({
    id: "dunes",
    chapter: 4,
    title: "The sea, at last",
    date: "1 June · evening",
    place: "The dunes near Dunkirk",
    map: "beach",
    image: "beach",
    atmosphere: "sea",
    narrative:
      "For days the coast has been an idea. Now it is a wide stretch of sand and a sea that looks much larger than it did on a map. Lines of men stand still. Reaching the water has not meant reaching safety.",
    inspections: [
      {
        id: "ships",
        label: "The ships offshore",
        x: 67,
        y: 36,
        text: "Both large naval vessels and smaller craft were involved. Many soldiers embarked through the harbour’s East Mole; the story avoids suggesting that most escaped directly aboard little civilian boats.",
        source: "dynamo",
      },
    ],
    choices: [
      c(
        "queue",
        "Join the party waiting for the harbour",
        "Stay within the evacuation organisation.",
        "queue",
        { stats: { loyalty: 1 } },
        "A petty officer tells you to wait for the next movement toward the mole.",
      ),
      c(
        "shore",
        "Look for passage from the beach",
        "The water is open, but movement is uncertain.",
        "strand",
        { stats: { condition: -1 }, flags: ["beach-route"] },
        "You work your way along the sand, watching the boats offshore.",
      ),
    ],
  }),
  scene({
    id: "queue",
    chapter: 4,
    title: "A place in the line",
    date: "1 June · night",
    place: "The harbour approach",
    map: "beach",
    image: "tom",
    npc: "tom",
    dialogue: "You’d think I’d be better at waiting by now.",
    narrative:
      "Tom leans against a wall beside you. His ankle has not improved. Men pass carrying stretchers, then the line stops again. You have a little water left, or perhaps only the memory of having some.",
    variations: [
      {
        when: flag("tom-abandoned"),
        text: "Tom stands within sight but does not join you. He has found another group to lean on. You are relieved he is here. That relief does not tell you whether to approach him.",
      },
    ],
    choices: [
      c(
        "share",
        "Share what remains with the men beside you",
        "There may be a long wait yet.",
        "mole",
        { stats: { supplies: -1, morale: 1 }, relations: { tom: 1 } },
        "The bottle comes back lighter. So does the silence.",
      ),
      c(
        "save",
        "Keep your remaining water for the crossing",
        "Say plainly that you need it yourself.",
        "mole",
        { stats: { condition: 1 }, relations: { tom: -1 } },
        "You put the stopper back. Tom looks toward the water.",
      ),
    ],
  }),
  scene({
    id: "strand",
    chapter: 4,
    title: "Cold water",
    date: "2 June · before dawn",
    place: "The edge of the beach",
    map: "beach",
    image: "beach",
    atmosphere: "sea",
    narrative:
      "A boat is taking men to a larger vessel. The line in the water moves slowly. From here you can also turn toward the harbour, but you would lose the place you have waited for. Your legs shake before you have taken a step.",
    choices: [
      c(
        "wade",
        "Join the men wading out",
        "Use what strength you have left.",
        "boat",
        { stats: { condition: -2, morale: -1 }, flags: ["cold-water"] },
        "The cold makes the distance feel longer. Someone takes your wrist at the gunwale.",
      ),
      c(
        "harbour",
        "Abandon this line and seek the harbour",
        "Spend more time looking for an organised route.",
        "mole",
        { stats: { delay: 1 } },
        "You leave the water behind and follow the line of the shore.",
      ),
    ],
  }),
  scene({
    id: "mole",
    chapter: 4,
    title: "A narrow way out",
    date: "2 June · before dawn",
    place: "The East Mole, Dunkirk",
    map: "mole",
    image: "mole",
    atmosphere: "sea",
    narrative:
      "The walkway stretches into grey water. A ship takes shape beyond the men ahead. An officer asks for help moving the wounded toward embarkation. Nobody suggests that the ship is yours simply because you can see it.",
    choices: [
      c(
        "organise",
        "Help the wounded party move together",
        "One last task before your own place aboard.",
        "boat",
        {
          stats: { condition: -1, leadership: 1 },
          relations: { edith: 1 },
          flags: ["boarding-help"],
        },
        "The party reaches the gangway. You are counted with them.",
      ),
      c(
        "wait",
        "Remain in the line and wait your turn",
        "You have reached the limit of what you can carry.",
        "boat",
        { stats: { morale: -1 } },
        "When the line moves, you move with it.",
      ),
    ],
    inspections: [
      {
        id: "mole",
        label: "The harbour walkway",
        x: 54,
        y: 38,
        text: "The East Mole was crucial to embarkation. Large naval and merchant vessels carried much of the evacuation; the harbour mattered alongside the beaches.",
        source: "dynamo",
      },
    ],
  }),
  scene({
    id: "boat",
    chapter: 4,
    title: "Off the land",
    date: "2 June · dawn",
    place: "An evacuation vessel",
    map: "ship",
    image: "ship",
    atmosphere: "sea",
    narrative:
      "The deck moves under your boots. Only now do you notice how much effort it has taken to remain upright. A blanket is passed along the rail. Someone asks whether you can help a man who has collapsed from exhaustion.",
    choices: [
      c(
        "help",
        "Stay on your feet and help",
        "Your remaining strength will matter on the crossing.",
        "channel",
        { stats: { condition: -2, leadership: 1 }, flags: ["deck-help"] },
        "You lift together. Afterwards, your own hands will not stop trembling.",
      ),
      c(
        "accept",
        "Ask someone else to help; sit down",
        "Let your exhaustion be visible.",
        "channel",
        { stats: { condition: 1 } },
        "A sailor finds room for you beside the rail.",
      ),
    ],
  }),
  scene({
    id: "channel",
    chapter: 4,
    title: "Between two shores",
    date: "2 June · morning",
    place: "The English Channel",
    map: "ship",
    image: "ship",
    atmosphere: "sea",
    narrative:
      "The coastline is behind you. There are still hours in which things can go wrong. You think about the strength you spent, the help you accepted and the people whose names you can no longer find in the crowd. The crossing is not a judgement on who deserved to survive.",
    choices: [
      c(
        "cross",
        "Stay with the crossing",
        "You cannot see the next shore yet.",
        [{ to: "end-death", when: lte("condition", 1) }, { to: "dover" }],
        {},
        "The sea continues under the hull. What happens next belongs to this fictional journey, not a prediction about real soldiers.",
      ),
    ],
  }),
  scene({
    id: "dover",
    chapter: 5,
    title: "A station, a blanket, a question",
    date: "2 June · afternoon",
    place: "Dover, England",
    map: "home",
    image: "edith",
    npc: "edith",
    dialogue: "You are here. We can begin with that.",
    enter: [{ effect: { status: { edith: "safe", harris: "safe" } } }],
    narrative:
      "There is tea. There are names being checked. Being back in England does not mean going home for good. The war continues. Before the next train, you are asked to give an account of your section and say whether you need further care.",
    choices: [
      c(
        "account",
        "Give an honest account",
        "Include what you do not know, and the absences you must explain.",
        "reckoning",
        { flags: ["honest-account"] },
        "The clerk writes it down. Survival has not closed the story.",
      ),
      c(
        "silence",
        "Answer briefly and avoid the difficult parts",
        "It is hard to find words for any of it.",
        "reckoning",
        { stats: { morale: -1 }, flags: ["silent-account"] },
        "You hold the mug between both hands. Some of the questions remain unanswered.",
      ),
    ],
  }),
  scene({
    id: "reckoning",
    chapter: 5,
    title: "What comes afterwards",
    date: "After the evacuation",
    place: "England",
    map: "home",
    image: "home",
    narrative:
      "There is no single ending called “safe”. Your body, the section’s account of your actions and the relationships you bring back now shape the next part of Daniel’s imagined life. The outcome is not a measure of virtue.",
    choices: [
      c(
        "continue",
        "Read the next part of Daniel’s life",
        "An outcome shaped by the journey so far.",
        [
          { to: "end-discipline", when: gte("disobedience", 2) },
          { to: "end-injury", when: lte("condition", 4) },
          {
            to: "end-leadership",
            when: { all: [gte("leadership", 6), gte("loyalty", 5)] },
          },
          {
            to: "end-estranged",
            when: { all: [flag("tom-abandoned"), { relation: "tom", max: 0 }] },
          },
          { to: "end-burden", when: lte("morale", 3) },
          { to: "end-home" },
        ],
        {},
        "A possible life, not the inevitable result of a handful of choices.",
      ),
    ],
  }),
];
const endings: {
  id: string;
  title: string;
  image: string;
  date: string;
  map: string;
  tone: string;
  narrative: string;
  context: string;
  question: string;
}[] = [
  {
    id: "end-death",
    title: "The letter that did not arrive",
    image: "ship",
    date: "June 1940",
    map: "ship",
    tone: "A life interrupted",
    narrative:
      "Daniel does not survive the crossing. Exhaustion and accumulated injuries have left him unable to recover when an emergency strikes. His family later receives an official notice, not an explanation large enough for a life. The game ends here; his worth was never a score.",
    context:
      "This death is fictional. Ships and lives were lost during the evacuation. Survival depended on many circumstances beyond an individual soldier’s control.",
    question: "What did the choices leave outside your control?",
  },
  {
    id: "end-injury",
    title: "A different way of coming home",
    image: "aid",
    date: "1940 · recovery",
    map: "home",
    tone: "Survival with lasting injury",
    narrative:
      "Daniel reaches England and spends months recovering. His damaged foot never returns to what it was. Work, service and ordinary movement take a different shape. He has survived, but the word does not describe what he needs from other people.",
    context:
      "Daniel’s recovery is invented. Physical injury and disability shaped many wartime and post-war lives; this is not a medical simulation.",
    question: "When did accepting care become difficult, and why?",
  },
  {
    id: "end-leadership",
    title: "The names he keeps",
    image: "harris",
    date: "Later in 1940",
    map: "home",
    tone: "Responsibility, not a reward",
    narrative:
      "Harris recommends Daniel for promotion to corporal. He is asked to lead a section after further training. It is a modest change of rank with a heavy change of responsibility. Daniel keeps a list of names, including the people he could not bring back. Leadership has not made the war simple.",
    context:
      "The recommendation and promotion are fictional, not a claim about a documented unit. An ordinary private would not become a commanding officer within these few days.",
    question: "How did listening change the decisions you made for others?",
  },
  {
    id: "end-discipline",
    title: "An account to answer for",
    image: "billet",
    date: "1940 · after evacuation",
    map: "home",
    tone: "Survival and disciplinary consequences",
    narrative:
      "Daniel is questioned about repeated unauthorised absences. His explanation includes fear, incomplete orders and decisions he thought he could defend. The story places him under disciplinary restriction while that account is considered. Reaching England does not restore the section’s confidence overnight.",
    context:
      "This disciplinary outcome is hypothetical. It is not a legal finding or a reconstruction of a real court-martial; wartime procedures and circumstances varied.",
    question:
      "When did personal judgement conflict with responsibility to the section?",
  },
  {
    id: "end-estranged",
    title: "Two men on the same platform",
    image: "tom",
    date: "1940 · after evacuation",
    map: "home",
    tone: "Survival with a broken friendship",
    narrative:
      "Tom is alive, and Daniel sees him at the station. They exchange a few words about the train, not the lane where they were separated. Years later, Daniel still rehearses a conversation they did not have. Both men survived. Their friendship did not simply return with them.",
    context:
      "Tom and Daniel are fictional. The story explores damaged trust without claiming that every relationship can be repaired through one correct response.",
    question:
      "What would an apology need to acknowledge that an explanation would not?",
  },
  {
    id: "end-burden",
    title: "The quiet that follows",
    image: "home",
    date: "1945 · an imagined later life",
    map: "home",
    tone: "Survival with an unseen burden",
    narrative:
      "Years pass. Daniel returns to ordinary rooms, but certain noises and stretches of silence still bring him back to the road. He gradually begins to speak about the people he remembers. This is a possible later life, not a diagnosis and not the end of his capacity for joy or connection.",
    context:
      "Psychological experiences vary widely. This fictional epilogue does not diagnose the player or reduce a person’s mental health to the game’s hidden morale variable.",
    question:
      "Which quiet moment helped you understand the person behind the uniform?",
  },
  {
    id: "end-home",
    title: "An ordinary room",
    image: "home",
    date: "1945 · an imagined homecoming",
    map: "home",
    tone: "A life that continues",
    narrative:
      "In this possible later life, Daniel survives the rest of the war and returns to Leeds. Elsie keeps his first short letter. He goes back to work, with memories he sometimes shares and sometimes cannot. An ordinary room can hold relief, grief and affection at the same time. Home is a beginning too.",
    context:
      "The story jumps forward into a hypothetical post-war life. Evacuation in 1940 did not guarantee survival through the remaining years of the war.",
    question: "What does “getting home” leave unresolved?",
  },
  {
    id: "end-desertion",
    title: "A name left off the list",
    image: "claire",
    date: "June 1940 · an uncertain future",
    map: "village",
    tone: "Leaving the army behind",
    narrative:
      "Daniel stays away from the section. Claire’s shelter is temporary, and civilian life under advancing occupation is not an easy escape. His military status, his family’s uncertainty and the risks imposed on those helping him remain unresolved. He has left one set of responsibilities without leaving responsibility itself.",
    context:
      "This is a fictional desertion branch, not advice or a claim that hiding ensured safety. The future of this particular character is deliberately uncertain.",
    question: "Who carries the consequences when one person disappears?",
  },
  {
    id: "end-captured",
    title: "Another kind of waiting",
    image: "village",
    date: "June 1940 · captivity",
    map: "road",
    tone: "A prisoner of war",
    narrative:
      "Daniel is marched away with other prisoners. A route once chosen to gain time has led beyond the section’s reach. The next years are not played out here: captivity has its own histories, privations and relationships. He holds on to the names he can remember and the hope of a letter home.",
    context:
      "Many Allied troops were captured during the campaign. Daniel’s capture is invented, and this ending does not imply that captivity was the result of a personal moral failure.",
    question:
      "How much useful knowledge did Daniel actually have when he chose the lane?",
  },
];
export const dunkirkStory: Story = {
  id: "dunkirk",
  start: "orders",
  initial: {
    condition: 8,
    morale: 6,
    loyalty: 4,
    reputation: 3,
    leadership: 0,
    supplies: 2,
    delay: 0,
    disobedience: 0,
  },
  people,
  scenes: Object.fromEntries(
    [
      ...scenes,
      ...endings.map((e) =>
        scene({
          ...e,
          id: e.id,
          chapter: 5,
          place: "A fictional outcome",
          image: e.image,
          narrative: e.narrative,
          choices: [],
          enter:
            e.id === "end-desertion" ||
            e.id === "end-captured" ||
            e.id === "end-death"
              ? [
                  {
                    effect: {
                      status: {
                        tom: "separated",
                        harris: "separated",
                        edith: "separated",
                      },
                    },
                  },
                ]
              : [
                  {
                    effect: {
                      status: { tom: "safe", harris: "safe", edith: "safe" },
                    },
                  },
                ],
          ending: { tone: e.tone, context: e.context, question: e.question },
        }),
      ),
    ].map((s) => [s.id, s]),
  ),
};
