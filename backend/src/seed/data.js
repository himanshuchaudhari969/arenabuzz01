// Sample data. All teams, players and tournaments here are made up.

export const games = [
  {
    code: "BGMI",
    name: "BGMI",
    maps: ["Erangel", "Miramar", "Sanhok"],
    pointsTable: [10, 6, 5, 4, 3, 2, 1, 1],
    mainTournament: "ArenaBuzz Pro Series",
    upcomingTournament: "Campus Cup",
    completedTournament: "Winter Showdown",
    teams: [
      ["Team Phoenix", "TP", ["Skyline", "Raze", "Kairo", "Zenith"]],
      ["Velocity Esports", "VE", ["Viper", "Echo", "Drift", "Nyx"]],
      ["Night Owls", "NO", ["Blitz", "Hawk", "Moon", "Shade"]],
      ["Apex Kings", "AK", ["Leo", "Kai", "Rex", "Ivan"]],
      ["Iron Wolves", "IW", ["Ronin", "Fang", "Grit", "Bolt"]],
      ["Blaze Gaming", "BG", ["Ember", "Flick", "Ash", "Spark"]],
      ["Ghost Unit", "GU", ["Ace", "Wraith", "Specter", "Mist"]],
      ["Hydra Esports", "HE", ["Coral", "Tide", "Reef", "Wave"]],
      ["Red Raptors", "RR", ["Jin", "Talon", "Claw", "Beak"]],
      ["Storm X", "SX", ["Zed", "Gale", "Volt", "Rain"]],
      ["Nova Squad", "NS", ["Orbit", "Comet", "Luna", "Star"]],
      ["Titan Rising", "TR", ["Atlas", "Brute", "Crag", "Golem"]],
    ],
  },
  {
    code: "FREE_FIRE",
    name: "Free Fire",
    maps: ["Bermuda", "Purgatory", "Kalahari"],
    pointsTable: [12, 9, 8, 7, 6, 5, 4, 3, 2, 1],
    mainTournament: "Clash League",
    upcomingTournament: "Rush Masters",
    completedTournament: "Booyah Bash",
    teams: [
      ["Storm Clan", "SC", ["Thunder", "Squall", "Cyclone", "Hail"]],
      ["Nova FF", "NFF", ["Pulsar", "Quasar", "Nebula", "Cosmo"]],
      ["Hydra FF", "HFF", ["Kraken", "Marlin", "Abyss", "Current"]],
      ["Red Raptors FF", "RRF", ["Raptor", "Crimson", "Scar", "Hunter"]],
      ["Zero Lag", "ZL", ["Ping", "Turbo", "Frame", "Sync"]],
      ["Pixel Army", "PA", ["Pixel", "Glitch", "Byte", "Sprite"]],
      ["Fire Ants", "FA", ["Scorch", "Flare", "Cinder", "Torch"]],
      ["Blue Haze", "BH", ["Azure", "Cobalt", "Indigo", "Frost"]],
      ["Lava Kings", "LK", ["Magma", "Basalt", "Vulcan", "Ignite"]],
      ["Desert Foxes", "DF", ["Dune", "Mirage", "Sahara", "Oasis"]],
      ["Neon Rush", "NR", ["Neon", "Laser", "Strobe", "Prism"]],
      ["Shadow Pack", "SP", ["Dusk", "Onyx", "Raven", "Umbra"]],
    ],
  },
];

// One role per squad slot.
export const roles = ["Assaulter", "IGL", "Support", "Sniper"];

export const hometowns = ["Delhi", "Mumbai", "Jaipur", "Lucknow", "Pune", "Indore"];

export const devices = ["Phone · 4 finger claw", "Phone · 3 finger claw", "Phone · Thumbs"];

// Sample news and videos per game. `hoursAgo` is turned into a date when seeding.
// `tournament` names a tournament above; the video is linked to it.
// Never write "WWCD" here: the site says chicken dinner (BGMI) or Booyah! (Free Fire).
export const content = {
  BGMI: {
    news: [
      {
        tag: "Top story",
        title: "Team Phoenix stay on top going into the last matches of the Pro Series finals",
        summary: "Two chicken dinners in the last four matches have given them a clear lead over Velocity Esports.",
        hoursAgo: 0.5,
        featured: true,
        tournament: "ArenaBuzz Pro Series",
      },
      { tag: "Transfers", title: "Velocity Esports sign a new IGL ahead of the finals", hoursAgo: 5 },
      { tag: "Schedule", title: "Campus Cup Grand Finals start in three days", hoursAgo: 8 },
      { tag: "Results", title: "Iron Wolves win a Miramar match with 12 finishes", hoursAgo: 26 },
      { tag: "Interviews", title: "Skyline on playing assaulter for Team Phoenix", hoursAgo: 50 },
      { tag: "Recap", title: "Winter Showdown: how Team Phoenix took the title", hoursAgo: 480, tournament: "Winter Showdown" },
    ],
    videos: [
      { category: "highlights", title: "Grand Finals day 1 highlights", minutes: 9.1, hoursAgo: 20, tournament: "ArenaBuzz Pro Series" },
      { category: "highlights", title: "Skyline 5-finish clutch on Erangel", minutes: 1.8, hoursAgo: 46, tournament: "ArenaBuzz Pro Series" },
      { category: "highlights", title: "Iron Wolves chicken dinner on Miramar", minutes: 4.2, hoursAgo: 26, tournament: "ArenaBuzz Pro Series" },
      { category: "full-match", title: "Semi Finals Match 4 · full match", minutes: 31, hoursAgo: 110, tournament: "ArenaBuzz Pro Series" },
      { category: "full-match", title: "Winter Showdown final match · full match", minutes: 33, hoursAgo: 490, tournament: "Winter Showdown" },
      { category: "interview", title: "Raze on calling zones as IGL", minutes: 7.7, hoursAgo: 70 },
    ],
  },
  FREE_FIRE: {
    news: [
      {
        tag: "Top story",
        title: "Storm Clan grab another Booyah! in the Clash League finals",
        summary: "Their third Booyah! of the week puts them in front with matches to spare.",
        hoursAgo: 1,
        featured: true,
        tournament: "Clash League",
      },
      { tag: "Schedule", title: "Rush Masters finals lineup confirmed", hoursAgo: 6, tournament: "Rush Masters" },
      { tag: "Transfers", title: "Zero Lag bring in a new rusher from Pixel Army", hoursAgo: 30 },
      { tag: "Interviews", title: "Thunder on Storm Clan's Bermuda rotations", hoursAgo: 54 },
      { tag: "Recap", title: "Booyah Bash: the final day in numbers", hoursAgo: 470 },
    ],
    videos: [
      { category: "highlights", title: "Clash League best plays of the week", minutes: 6.5, hoursAgo: 4, tournament: "Clash League" },
      { category: "highlights", title: "Storm Clan Booyah! on Purgatory", minutes: 3.4, hoursAgo: 9, tournament: "Clash League" },
      { category: "full-match", title: "Clash League Semi Finals Match 2 · full match", minutes: 22, hoursAgo: 100, tournament: "Clash League" },
      { category: "interview", title: "Pulsar on leading Nova FF", minutes: 5.2, hoursAgo: 60 },
    ],
  },
};
