import type { TabooCategoryInfo } from "../business/games/taboo/categories";
import type { Difficulty, TabooCard } from "../business/games/taboo/model";

/**
 * The cards of the explanation style "pantomime": only a term, nothing is forbidden, nothing is said. They are
 * kept apart from the Taboo cards (no forbidden words) and are only used when the style "pantomime" is chosen.
 * Every term has a German and an English version; the ids are stable.
 */

type Entry = readonly [string, string];
type Terms = Readonly<Record<Difficulty, readonly Entry[]>>;

const groups: readonly (readonly [string, string, string, Terms])[] = [
  [
    "mime-actions",
    "Tätigkeiten",
    "Actions",
    {
      easy: [
        ["Zähneputzen", "Brushing teeth"],
        ["Schlafen", "Sleeping"],
        ["Telefonieren", "Making a phone call"],
        ["Schwimmen", "Swimming"],
        ["Kochen", "Cooking"],
        ["Tanzen", "Dancing"],
      ],
      medium: [
        ["Auto waschen", "Washing a car"],
        ["Zelt aufbauen", "Pitching a tent"],
        ["Geschenk einpacken", "Wrapping a present"],
        ["Fenster putzen", "Cleaning a window"],
        ["Angeln", "Fishing"],
        ["Koffer packen", "Packing a suitcase"],
      ],
      hard: [
        ["Schnürsenkel binden", "Tying shoelaces"],
        ["Flaschenpost verschicken", "Sending a message in a bottle"],
        ["Bett machen", "Making a bed"],
        ["Kuchen verzieren", "Decorating a cake"],
        ["Ein Rad wechseln", "Changing a wheel"],
        ["Eine Blume pflanzen", "Planting a flower"],
      ],
    },
  ],
  [
    "mime-jobs",
    "Berufe",
    "Jobs",
    {
      easy: [
        ["Bäcker", "Baker"],
        ["Arzt", "Doctor"],
        ["Friseur", "Hairdresser"],
        ["Feuerwehrmann", "Firefighter"],
        ["Koch", "Chef"],
        ["Polizist", "Police officer"],
      ],
      medium: [
        ["Zahnarzt", "Dentist"],
        ["Schornsteinfeger", "Chimney sweep"],
        ["Pilot", "Pilot"],
        ["Dirigent", "Conductor"],
        ["Maler", "Painter"],
        ["Busfahrer", "Bus driver"],
      ],
      hard: [
        ["Schiedsrichter", "Referee"],
        ["Zauberer", "Magician"],
        ["Fotograf", "Photographer"],
        ["Imker", "Beekeeper"],
        ["Taucher", "Diver"],
        ["Dompteur", "Lion tamer"],
      ],
    },
  ],
  [
    "mime-animals",
    "Tiere",
    "Animals",
    {
      easy: [
        ["Hund", "Dog"],
        ["Katze", "Cat"],
        ["Vogel", "Bird"],
        ["Frosch", "Frog"],
        ["Elefant", "Elephant"],
        ["Affe", "Monkey"],
      ],
      medium: [
        ["Känguru", "Kangaroo"],
        ["Pinguin", "Penguin"],
        ["Schlange", "Snake"],
        ["Krebs", "Crab"],
        ["Fledermaus", "Bat"],
        ["Giraffe", "Giraffe"],
      ],
      hard: [
        ["Faultier", "Sloth"],
        ["Seepferdchen", "Seahorse"],
        ["Chamäleon", "Chameleon"],
        ["Flamingo", "Flamingo"],
        ["Gürteltier", "Armadillo"],
        ["Schmetterling", "Butterfly"],
      ],
    },
  ],
  [
    "mime-film",
    "Filme und Figuren",
    "Films and characters",
    {
      easy: [
        ["Piratin", "Pirate"],
        ["Zombie", "Zombie"],
        ["Roboter", "Robot"],
        ["Superheld", "Superhero"],
        ["Gespenst", "Ghost"],
        ["Cowboy", "Cowboy"],
      ],
      medium: [
        ["Titanic", "Titanic"],
        ["Dracula", "Dracula"],
        ["Rotkäppchen", "Little Red Riding Hood"],
        ["Tarzan", "Tarzan"],
        ["Meerjungfrau", "Mermaid"],
        ["King Kong", "King Kong"],
      ],
      hard: [
        ["Der Pate", "The Godfather"],
        ["Rocky", "Rocky"],
        ["Forrest Gump", "Forrest Gump"],
        ["Der Herr der Ringe", "The Lord of the Rings"],
        ["Pinocchio", "Pinocchio"],
        ["Der Zauberer von Oz", "The Wizard of Oz"],
      ],
    },
  ],
  [
    "mime-feelings",
    "Gefühle und Situationen",
    "Feelings and situations",
    {
      easy: [
        ["Wütend sein", "Being angry"],
        ["Müde sein", "Being tired"],
        ["Frieren", "Feeling cold"],
        ["Lachen", "Laughing"],
        ["Weinen", "Crying"],
        ["Erschrecken", "Being startled"],
      ],
      medium: [
        ["Eifersüchtig sein", "Being jealous"],
        ["Nervös sein", "Being nervous"],
        ["Zu spät kommen", "Arriving late"],
        ["Sich verlaufen", "Getting lost"],
        ["Etwas suchen", "Looking for something"],
        ["Verliebt sein", "Being in love"],
      ],
      hard: [
        ["Peinlich berührt sein", "Being embarrassed"],
        ["Heimweh haben", "Being homesick"],
        ["Lampenfieber haben", "Having stage fright"],
        ["Überrascht werden", "Being surprised"],
        ["Sich langweilen", "Being bored"],
        ["Vor Freude springen", "Jumping for joy"],
      ],
    },
  ],
  [
    "mime-sports",
    "Sport und Hobbys",
    "Sports and hobbies",
    {
      easy: [
        ["Fußball", "Football"],
        ["Tennis", "Tennis"],
        ["Radfahren", "Cycling"],
        ["Skifahren", "Skiing"],
        ["Boxen", "Boxing"],
        ["Joggen", "Jogging"],
      ],
      medium: [
        ["Bogenschießen", "Archery"],
        ["Golf", "Golf"],
        ["Gewichtheben", "Weightlifting"],
        ["Surfen", "Surfing"],
        ["Reiten", "Horse riding"],
        ["Klettern", "Climbing"],
      ],
      hard: [
        ["Synchronschwimmen", "Synchronised swimming"],
        ["Curling", "Curling"],
        ["Stabhochsprung", "Pole vault"],
        ["Fechten", "Fencing"],
        ["Eiskunstlauf", "Figure skating"],
        ["Kegeln", "Bowling"],
      ],
    },
  ],
];

/** The categories of the pantomime cards, with their names in both languages. */
export const pantomimeCategories: readonly TabooCategoryInfo[] = groups.map(([id, de, en]) => ({
  id,
  names: { de, en },
}));

/** All pantomime cards of both languages. */
export const pantomimeCards: readonly TabooCard[] = groups.flatMap(([categoryId, , , terms]) =>
  (["easy", "medium", "hard"] as const).flatMap((difficulty) =>
    terms[difficulty].flatMap(([de, en], index) =>
      (
        [
          ["de", de],
          ["en", en],
        ] as const
      ).map(([language, term]) => ({
        categoryId,
        difficulty,
        forbiddenWords: ["", "", "", ""] as const,
        id: `${categoryId}-${difficulty}-${index + 1}-${language}`,
        language,
        mime: true as const,
        term,
      })),
    ),
  ),
);
