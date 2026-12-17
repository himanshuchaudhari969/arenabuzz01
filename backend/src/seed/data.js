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
