/** All texts of the Werewolf game; the shared app texts live in `common.ts`. */
export const werewolfTexts = {
  werewolfLineup: {
    label: "Line-up",
    playersTab: "Players ({{minimum}}-{{maximum}})",
    seatsTab: "Seats",
    noPlayers: "Add players first.",
    noNarrator: "Choose a narrator among the participants.",
    tooFew: "At least {{minimum}} players are needed besides the narrator ({{count}} so far).",
    tooMany: "At most {{maximum}} players can take part besides the narrator ({{count}} so far).",
    narratorLabel: "Narrator",
    narratorNotChosen: "Not chosen yet",
    narratorHint: "The narrator leads the game and plays no role.",
    narratorChoose: "Choose\nnarrator",
    narratorChange: "Change\nnarrator",
    narratorTitle: "Choose the narrator",
    narratorNone: "No narrator",
    narratorBadge: "Narrator",
    listLabel: "Participants ({{count}})",
    countLabel: "{{count}} of {{maximum}} people (with the narrator)",
    seatsHint:
      "Drag the names into the order the players really sit: seat 1 is right next to the narrator on the left, then clockwise.",
    seatsEmpty: "Add players first and choose a narrator.",
    start: "Start game",
    startFailed:
      "These roles cannot be played with this number of players. Change the configuration.",
  },
};
