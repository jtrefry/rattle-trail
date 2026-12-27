// Made by rattle-framework-typescript from the server's routes and types. Do not edit.

export interface Settings {
  /** `local`, `test`, or `production`. */
  env: string;
  /** One machine alone, with no API. */
  practice: boolean;
  /** The stone rings are open. */
  worlds: boolean;
}

export interface Session {
  signedIn: boolean;
}

export interface Leaving {
  /** End the session on every device, not only here. */
  everywhere?: boolean | null;
}

/** What a player sees of their own account. */
export interface Account {
  username: string;
  passkeys: Array<SavedPasskey>;
  /** Proof of a passkey used just now. It allows one change to them. */
  pass?: string | null;
}

export interface SavedPasskey {
  id: string;
  /** Whether a copy is kept off the device. */
  backedUp: boolean;
}

export interface NewName {
  username: string;
}

/** A new passkey, in base64url as the browser gave it. */
export interface NewPasskey {
  clientData: string;
  authenticatorData: string;
  /** Needed after the first passkey. */
  pass?: string | null;
}

export interface Ask {
  /** `create`, `confirm`, or `sign-in`. */
  for: string;
}

/** What the browser needs to ask the device for a passkey. */
export interface Challenge {
  challenge: string;
  /** The host the passkey belongs to. */
  site: string;
  /** The signed-in player's account. Not there to sign in, nor are the next two. */
  account?: string | null;
  username?: string | null;
  /** Ids of the passkeys the account has. */
  passkeys?: Array<string> | null;
}

/** A challenge signed by a passkey, in base64url as the browser gave it. */
export interface Signed {
  id: string;
  clientData: string;
  authenticatorData: string;
  signature: string;
}

export interface Unwanted {
  id: string;
  pass?: string | null;
}

/** What a hiker wears. */
export interface Look {
  body: string;
  height: number;
  skin: string;
  hair: string;
  shirt: string;
  pants: string;
  boots: string;
  pack: string;
}

/** The camp journal: what a player has built up, and all there is to find. */
export interface Legend {
  /** Runs that this player dropped out of, the latest first. */
  waits: Array<WaitingRun>;
  rank: number;
  title: string;
  /** Points into this rank, of `cost`. */
  into: number;
  cost: number;
  /** Craft points left to spend. */
  points: number;
  sky: number;
  skyMs: number;
  /** Milliseconds left in the day. */
  dayEnds: number;
  mastery: Record<string, number>;
  contracts: Array<Contract>;
  profile: Profile;
  goods: Goods;
  legends: Array<Renowned>;
  week: Array<Renowned>;
  omen: Forecast;
  pack: Pack;
  /** The finds that this player carries, the rarest first, if they are on the trail. */
  carried?: Array<Held> | null;
  versions?: Array<Version> | null;
  vials?: Array<Tonic> | null;
  /** A board for each far world that this player has seen. */
  longest?: Array<LongestBoard> | null;
  /** The one thing to do next. */
  next: string;
  /** The journal's page that says more of it, as `section/leaf`. */
  nextPage?: string | null;
  /** Where it is, on the map of where they stand. */
  nextAt?: Goal | null;
  /** On a far world, what waits after that, at home or elsewhere. */
  then?: string | null;
  /** What somebody who has been to the end can do for others. */
  also?: string | null;
  /** Notes that somebody has written in it, in answer to what they did. */
  margins: Array<Margin>;
  /** Snakes that have bitten this player, the last one first. */
  met: Array<Met>;
  /** Kinds of snakes of far worlds that this player has met. */
  kinds: Array<string>;
  /** Who understood each creature first, for those that this player has met. */
  firsts: Array<First>;
  curtain: Curtain;
}

export interface WaitingRun {
  role: Role;
  /** Which snake. */
  snake?: string | null;
  /** "on Vesper", or "in the valley". */
  where: string;
  /** How many finds it carries. */
  finds: number;
  /** Milliseconds until it is over. It stays if the server broke it off. */
  left?: number | null;
}

export type Role = "hiker" | "snake";

export interface Contract {
  id: string;
  text: string;
  count: number;
  need: number;
  xp: number;
  amber: number;
  weekly: boolean;
  /** Whose request it is: a world's id, and its name. */
  world: string;
  place: string;
}

export interface Profile {
  xp: number;
  amber: number;
  finds: Record<string, number>;
  pets: Array<string>;
  places: Array<string>;
  perks: Record<string, number>;
  wares: Array<string>;
  trail: string;
  pet: string;
  snakes: Record<string, number>;
  tally: Record<string, number>;
  day: number;
  week: number;
  weekXp: number;
  days: number;
  gift: number;
  tasks: Record<string, number>;
  stores: Record<string, number>;
  pack: Array<string>;
  tonics: Array<string>;
  steeped: Array<string>;
  worn: Array<string>;
  known: Array<string>;
  visits: Record<string, number>;
  guested: Record<string, number>;
  farTasks: Record<string, number>;
  farDay: number;
  farWeek: number;
  longest: Record<string, number>;
  helped: Record<string, number>;
  fallen?: Fallen | null;
  /** The same, of what was gathered for the pot. */
  dropped?: Fallen | null;
  /** What was gathered for the pot, and goes along on every run. */
  pocket: Array<string>;
  /** What was packed for each world the last time. */
  kits: Record<string, Array<string>>;
  /** The pack is new since the last trip. */
  picked: boolean;
  /** The tips that they have read. */
  tips: Array<string>;
  /** The parts of the screen that they have met, for as long as they are new. */
  met: Array<string>;
}

export interface Fallen {
  x: number;
  z: number;
  finds: Array<string>;
}

/** Everything there is to find, learn, and buy. */
export interface Goods {
  sets: Array<FindSet>;
  perks: Array<Perk>;
  wares: Array<Ware>;
  landmarks: Array<Landmark>;
  feats: Array<Feat>;
}

export interface FindSet {
  id: string;
  name: string;
  pet: string;
  petName: string;
  finds: Array<Find>;
  /** Some of it is on worlds that are not ready yet. */
  more?: boolean | null;
}

export interface Find {
  /** Its place in the tray, from 0. */
  tray: number;
  /** Neither, until this player has found one. */
  id?: string | null;
  name?: string | null;
  rarity: number;
  hint: string;
}

export interface Perk {
  id: string;
  name: string;
  text: string;
}

export interface Ware {
  id: string;
  name: string;
  text: string;
  kind: WareKind;
  price: number;
  /** The rank it takes to buy one. */
  rank: number;
}

export type WareKind = "trail" | "charm";

export interface Landmark {
  id: string;
  name: string;
  x: number;
  z: number;
}

export interface Feat {
  deed: string;
  name: string;
  text: string;
  steps: Array<number>;
}

export interface Renowned {
  name: string;
  rank: number;
  title: string;
  xp: number;
  self?: boolean | null;
}

/** The great event now, or how long until the next. */
export interface Forecast {
  now?: string | null;
  next?: number | null;
}

export interface Pack {
  slots: number;
  used: number;
  items: Array<Packable>;
}

export interface Packable {
  id: string;
  name: string;
  text: string;
  kind: ItemKind;
  have: number;
  packed: number;
  /** There is one more of it, and room for it. */
  fits: boolean;
}

export type ItemKind = "charm" | "medicine" | "gear" | "worn";

/** Finds of one kind, on their way home. */
export interface Held {
  id: string;
  name: string;
  rarity: number;
  many: number;
}

/** A nicer version of something in the pack. */
export interface Version {
  id: string;
  /** What it is a version of. */
  item: string;
  name: string;
  text: string;
  have: boolean;
  worn: boolean;
  /** Missing for one that was found. */
  price?: number | null;
  rank?: number | null;
}

export interface Tonic {
  id: string;
  name: string;
  have: boolean;
  effect: string;
  /** The world that it opens the ring to, once it is brewed. */
  opens?: string | null;
  needs: Array<Needed>;
}

export interface Needed {
  name: string;
  hint: string;
  have: boolean;
}

/** The longest times out on one far world, on two tanks and home again. */
export interface LongestBoard {
  id: string;
  name: string;
  /** Some of its air is good, and the watch waits there. */
  clear?: boolean | null;
  /** The reader's own best, in seconds. */
  yours?: number | null;
  rows: Array<LongestRow>;
}

export interface LongestRow {
  name: string;
  seconds: number;
  self?: boolean | null;
}

export interface Goal {
  x: number;
  z: number;
  /** How far round it to look, in meters. Without this it is the place itself. */
  about?: number | null;
}

export interface Margin {
  /** Which note it is, for the page to put it beside what it answers. */
  id: string;
  /** `snakes`, `vials`, `treasures`, `pack`, a world, or `snake:ID`. */
  page: string;
  text: string;
}

export interface Met {
  id: string;
  bites: number;
  at: number;
  place: string;
  /** Who played it. Empty for a wild one. */
  owner: string;
  snake: SnakeProfile;
}

/** What anyone may read about a snake. */
export interface SnakeProfile {
  lineage?: string | null;
  /** Names of its three pictures: small, whole, and close. */
  pictures?: Array<string> | null;
  /** The standard snake, which every player may use. */
  loaner?: boolean | null;
  distinction?: string | null;
  stage?: Stage | null;
  ageDays?: number | null;
  palette?: string | null;
  pattern?: string | null;
  markSeed?: number | null;
  rare?: string | null;
  contrast?: string | null;
  belly?: string | null;
  eye?: string | null;
  tailBand?: string | null;
  rattleCount?: number | null;
  build?: string | null;
  hue?: number | null;
  headMark?: string | null;
  homage?: string | null;
  temperament?: string | null;
  pupil?: string | null;
  birthplace?: string | null;
  fangs?: string | null;
  epic?: string | null;
  /** How its world colors it, over its own markings. */
  finish?: string | null;
}

export type Stage = "newborn" | "juvenile" | "adult";

export interface First {
  /** What the acts `sign` and `decline` take. */
  id: string;
  world: string;
  creature: string;
  /** The same inside a sentence. */
  called: string;
  /** It was this player. */
  mine: boolean;
  answer: Answer;
  /** Missing until they say yes, except to themselves. */
  name?: string | null;
}

export type Answer = "asked" | "yes" | "no";

/** Secrets that begin in the code, which only a reader of it can find. */
export interface Curtain {
  /** Those that this player has done. */
  secrets: Array<Behind>;
  /** Whether there are others. It says so only to somebody who has done one. */
  more: boolean;
}

export interface Behind {
  /** The moment, as journals name it. */
  id: string;
  /** What happened. */
  text: string;
  /** The file it begins in, and the lines that give it away. */
  file: string;
  line: number;
  code: Array<string>;
}

/** What one player has found out. A page is never sent what they have not. */
export interface Book {
  /** The server's clock, for the star map. */
  now: number;
  worlds: Array<Planet>;
  /** There is at least one more world to find a way to. */
  more: boolean;
}

/** A world that this player has a way to. They read `full` when they have been. */
export interface Planet {
  id: string;
  name: string;
  home: boolean;
  visited: boolean;
  /** How long its clock takes to come round, in milliseconds. */
  year: number;
  line: string;
  sky: string;
  air: string;
  danger: string;
  bring: Array<Bring>;
  hours: Array<Hour>;
  /** Its star, and all that goes round it, the middle one first. */
  system: Array<Body>;
  full?: PlanetPage | null;
}

export interface Bring {
  what: string;
  why: string;
}

/** What its clock says, from this share of the year on. */
export interface Hour {
  from: number;
  says: string;
}

/** A star, a planet, or a moon. `where_is` in `book.rt` says how it moves. */
export interface Body {
  id: string;
  name: string;
  line?: string | null;
  shape: BodyShape;
  around?: string | null;
  away: number;
  size: number;
  turns: number;
  starts: number;
  stretch: number;
  nearest: number;
  /** It keeps one side toward what it goes round, and the ring is this far round from the middle of that side. */
  locked?: number | null;
  /** When the ring sees its sun come up, and go down. */
  day?: [number, number] | null;
  light: string;
  dark: string;
}

export type BodyShape = "sun" | "world" | "giant" | "moon";

export interface PlanetPage {
  beside: Array<Beside>;
  star: string;
  real: string;
  bent: string;
  wobble?: string | null;
  places: Array<Seen>;
  /** How many of its places this player has not been to. */
  unseen: number;
  lives: Array<Being>;
  /** Where to look for whoever is not met yet. */
  look: string;
  story: string;
  question: string;
  pieces: Array<Piece>;
  /** How many more pieces of it are on the world overhead, until this player has been there. */
  overhead?: number | null;
  growing: Array<Piece>;
  traces: Array<Piece>;
  secrets: Array<Piece>;
}

/** Something here, and the same thing at home. */
export interface Beside {
  what: string;
  here: string;
  home: string;
}

export interface Seen {
  id: string;
  name: string;
  line: string;
}

/** Somebody who lives here. Until they are met there is only the kind. */
export interface Being {
  kind: BeingKind;
  /** 0 not met, 1 seen, 2 watched, 3 understood. */
  step: number;
  id?: string | null;
  name?: string | null;
  /** What to draw. */
  model?: string | null;
  /** What each step told. */
  says?: Array<string> | null;
  wobble?: string | null;
  needs?: Array<Need> | null;
  /** How to take the next step. */
  hint?: string | null;
}

export type BeingKind = "creature" | "plant" | "snake";

/** Who it depends on. Whoever is not met yet has no name here. */
export interface Need {
  /** The sentence up to the other's name: `They eat`. */
  how: string;
  id?: string | null;
  /** The name as it stands inside a sentence. */
  name?: string | null;
  /** For the other's own page, after this one's name: `eat them`. */
  back?: string | null;
}

export interface Piece {
  known: boolean;
  /** Which one it is, for the drawing of it. Only once it is known. */
  id?: string | null;
  /** What happened, or a hint of what could. */
  text?: string | null;
  wobble?: string | null;
  /** The end of the story. */
  ending?: boolean | null;
}

export interface CampAct {
  /** `buy`, `learn`, or `wear`, among others. */
  act: string;
  /** What to do it to. */
  id: string;
}

/** A player's snakes and, in practice, their records. */
export interface Status {
  /** One machine alone, with no API. The rest is there only then. */
  local: boolean;
  collection: Array<Snake>;
  snakes?: number | null;
  /** Coat patterns found so far. */
  found?: Array<string> | null;
  records?: Array<Life> | null;
  clues?: Array<string> | null;
  offer?: Share | null;
  help?: Share | null;
  journal?: Progress | null;
  rankings?: Rankings | null;
  /** The last snake that bit this player. */
  lastBite?: Biter | null;
}

/** A snake, as its owner's collection keeps it. */
export interface Snake {
  id: string;
  name?: string | null;
  account?: string | null;
  claimNumber?: number | null;
  badge?: string | null;
  bornAt?: number | null;
  claimedAt?: number | null;
  /** Names of its three pictures: small, whole, and close. */
  pictures?: Array<string> | null;
  birth?: Spot | null;
  stage?: Stage | null;
  ageDays?: number | null;
  lineage?: string | null;
  palette?: string | null;
  pattern?: string | null;
  markSeed?: number | null;
  rare?: string | null;
  contrast?: string | null;
  belly?: string | null;
  eye?: string | null;
  tailBand?: string | null;
  rattleCount?: number | null;
  build?: string | null;
  hue?: number | null;
  headMark?: string | null;
  homage?: string | null;
  temperament?: string | null;
  pupil?: string | null;
  birthplace?: string | null;
  fangs?: string | null;
  epic?: string | null;
}

export interface Spot {
  x: number;
  z: number;
}

/** One snake's history, across all its owners. */
export interface Life {
  id: string;
  name: string;
  bornAt: number;
  bites: number;
  stops: number;
  hunts: number;
  bonds: number;
  trades: number;
  best?: number | null;
  marks: Array<string>;
  history: Array<Note>;
}

export interface Note {
  at: number;
  label: string;
}

/** How much extra each role is offered. */
export interface Share {
  hiker: number;
  snake: number;
}

/** Points toward the next clue. */
export interface Progress {
  total: number;
  leads: Array<string>;
  next: number;
}

export interface Rankings {
  run: Array<Ranked>;
  hiker: Array<Ranked>;
  snake: Array<Ranked>;
  total: Array<Ranked>;
  individual: Array<RankedSnake>;
}

export interface Ranked {
  name: string;
  points: number;
  /** The reader's own row. */
  self: boolean;
}

export interface RankedSnake {
  id: string;
  name: string;
  points: number;
  place: number;
  self: boolean;
  life?: Life | null;
}

/** The snake that just bit this hiker. */
export interface Biter {
  /** The player's name. A wild snake has none. */
  owner?: string | null;
  snake: SnakeProfile;
}

/** The page of one snake, for whoever owns it. */
export interface SnakeStory {
  id: string;
  worlds: Array<Visited>;
  lines: Array<StoryLine>;
  /** Somebody else's note in the margin. It is always the same one. */
  wobble: string;
}

export interface Visited {
  /** The id and the name of a world. */
  id: string;
  name: string;
  visits: number;
  /** The palest and the darkest it turned there, from 0 to 1. */
  pale: number;
  dark: number;
  /** The same in words. Empty if it kept its own color. */
  changed: string;
}

export interface StoryLine {
  /** When it happened, if it happened once. */
  at?: number | null;
  text: string;
}

/** The best hikers and snakes of all time, and the reader's own points. */
export interface Leaders {
  hikers: Array<Leader>;
  snakes: Array<Leader>;
  you: Points;
}

export interface Leader {
  name: string;
  points: number;
  /** The reader's own row. */
  mine: boolean;
}

/** One player's all-time points as each role. */
export interface Points {
  hiker: number;
  snake: number;
}

/** What stands in the valley and its mines for their stories. The page has the map itself. */
export interface Home {
  things: Array<Things>;
  scenes: Array<SceneLaid>;
}

/** Everything of one kind that stands in a world. */
export interface Things {
  kind: string;
  /** For each: x, z, how wide it is to walk into, size, and turn. */
  at: Array<[number, number, number, number, number]>;
}

/** A scene as it always goes: each step, and the second it begins. */
export interface SceneLaid {
  id: string;
  steps: Array<[string, number]>;
}

/** Everything about a far world that never changes. */
export interface Realm {
  id: string;
  name: string;
  /** West, east, north, and south. */
  ground: Array<number>;
  year: number;
  camp: Spot;
  breathes: boolean;
  /** How far it is round, where there is no end and no map. */
  loops?: number | null;
  /** How far it is round, where there is a map with two ends, and somebody may come over one of them to the other. */
  round?: number | null;
  trails: Array<[number, number, number, number]>;
  rings: Array<[number, number]>;
  /** Those of the rings that lead nowhere yet. */
  cold: Array<[number, number]>;
  sources: Array<[number, number]>;
  places: Array<PlaceSeen>;
  creatures: Array<string>;
  rides: Array<Ride>;
  scenes: Array<SceneLaid>;
  /** The valley's is 1. */
  gravity: number;
  loft?: Loft | null;
  things: Array<Things>;
  ledges: Array<Ledge>;
}

export interface PlaceSeen {
  id: string;
  name: string;
  at: Spot;
  range: number;
}

/** A creature that lets people come along. */
export interface Ride {
  /** Its place in the list of creatures. */
  which: number;
  /** What to say while it lasts. */
  says: string;
  /** Where there is room: meters to its left, and ahead of its middle. */
  places: Array<[number, number]>;
  /** Whoever goes along hangs in the air, and does not walk. */
  hangs: boolean;
  /** Whoever goes along comes after it, where it walked. */
  follows: boolean;
  /** Where it is at even times through one year of its world, and how high above the ground. The first is where the year begins. */
  way: Array<[number, number, number]>;
  /** `shade`, `warmth`, `air`, `speed`, `path`, or `light`. */
  gives: Array<string>;
}

/** What a world has for whoever leaves the ground. */
export interface Loft {
  /** Each column of rising air: its middle, how wide, and how tall. */
  columns: Array<[number, number, number, number]>;
  launches: Array<Branch>;
  /** Where wild snakes lie, to come down from. */
  perches: Array<Branch>;
  /** Where great leaves can be picked up. */
  leaves: Array<[number, number]>;
}

/** Somewhere to go up at the foot, and off at the tip. */
export interface Branch {
  foot: Spot;
  tip: Spot;
  /** Meters above the ground at the tip. */
  up: number;
  /** The wind goes up it, so it takes a leaf and no climbing. */
  wind: boolean;
}

/** A shelf that only a rope reaches. */
export interface Ledge {
  id: string;
  name: string;
  foot: Spot;
  /** The middle of the shelf, how far from it there is to walk, and how high it is. A hole goes below the ground. */
  shelf: Spot;
  wide: number;
  high: number;
}

export interface SwapAct {
  /** `status`, `cancel`, or a step of a trade. */
  action: string;
  id?: string | null;
  code?: string | null;
  want?: string | null;
}

/** Where a swap stands. */
export interface Swapped {
  offer?: Offer | null;
  complete?: boolean | null;
  /** The id of the snake that came. */
  received?: string | null;
}

export interface Offer {
  /** The offer cannot go on, and nothing else is here. */
  error?: string | null;
  code?: string | null;
  expires?: number | null;
  mine?: boolean | null;
  outgoing?: string | null;
  incoming?: Life | null;
}

/** Proofs that births were fair. */
export interface Proofs {
  commitments: Array<string>;
  reveals: Array<Proof>;
}

/** Shows that a nest was drawn fairly: the commitment is public from birth, and the seed follows once the snake is claimed. */
export interface Proof {
  version: number;
  id: string;
  seed: string;
  x: number;
  z: number;
  commitment: string;
}

/** What a player asks the trail to do. */
export type ToTrail = Join | { type: "heartbeat" } | Present | { type: "depart" } | Move | Strike | Fish | Train | Equip | Claim | Bond | { type: "cancelBond" } | Ascend | { type: "descend" } | { type: "cover" } | { type: "crouch" } | { type: "jump" } | { type: "climb" } | { type: "rattle" } | { type: "hide" } | { type: "coil" } | { type: "hunt" } | { type: "pick" } | { type: "shaft" } | { type: "torch" } | { type: "mine" } | { type: "staff" } | { type: "sweep" } | { type: "kin" } | { type: "finish" } | { type: "players" } | Morph | Say | Through | Packing | Leaving2 | { type: "awake" } | Tie | Act | Treat | Brew | Brew2 | Take | Play | Play2 | Fly | MoveClock | StandAt | Begin | Reading | Meeting | Looking;

export interface Join {
  type: "join";
  /** Used in practice only. An account has a username. */
  name: string;
  role: Role;
  /** Which trailhead to start from. */
  start: number;
  snakeId: string;
  /** Any word that no other page has, so that a page which lost its connection is not taken for a second window. */
  page: string;
  /** Which of this page's connections it is. The highest one counts. */
  turn: number;
  /** How long ago its player pressed the button to enter, in milliseconds. Of two pages, the one that was pressed last has the game. */
  asked: number;
}

export interface Present {
  type: "here";
  /** Whether it has a picture yet. Until then nobody breathes, and nothing bites. */
  drawn: boolean;
}

export interface Move {
  type: "move";
  x: number;
  z: number;
  sprint?: boolean | null;
}

export interface Strike {
  type: "jumpBite";
  dx: number;
  dz: number;
}

export interface Fish {
  type: "fish";
  /** Such as `cast`, or a chore at the river bank. */
  job: string;
  dx?: number | null;
  dz?: number | null;
}

export interface Train {
  type: "trainer";
  mode: string;
  pace: number;
  /** Where the player looks, so the hiker starts in view. */
  yaw: number;
}

export interface Equip {
  type: "equip";
  item: string;
}

export interface Claim {
  type: "claim";
  kind: string;
  id?: string | null;
}

export interface Bond {
  type: "bond";
  id: string;
}

export interface Ascend {
  type: "ascend";
  /** Which cabin to come up in. */
  exit: number;
}

export interface Morph {
  type: "morph";
  role: Role;
  /** One of the player's own snakes. Empty is the standard one. */
  snakeId: string;
}

export interface Say {
  type: "say";
  /** The id of a phrase on the page. The trail ignores any other. */
  phrase: string;
}

export interface Through {
  type: "ring";
  /** The world on the other side. */
  to: string;
}

export interface Packing {
  type: "outfit";
  /** The world on the other side. */
  to: string;
  /** The ids of what to take. Without it, the last kit for that world. */
  pack?: Array<string> | null;
}

export interface Leaving2 {
  type: "setOut";
  /** The world on the other side. */
  to: string;
  /** The ids of what to take. */
  pack: Array<string>;
  /** The page has said that nobody is on the rope any more. */
  alone?: boolean | null;
}

export interface Tie {
  type: "tie";
  /** The guide's id. Empty is to untie. */
  whom: string;
}

export interface Act {
  type: "act";
  id: string;
}

export interface Treat {
  type: "treat";
  what: string;
  /** The hiker's id. Empty is oneself. */
  whom: string;
}

export interface Brew {
  type: "brew";
  /** An item's id, or `tonic` for whatever was gathered. */
  what: string;
}

export interface Brew2 {
  type: "leave";
  /** An item's id, or `tonic` for whatever was gathered. */
  what: string;
}

export interface Take {
  type: "take";
  id: number;
}

export interface Play {
  type: "gear";
  what: string;
  /** Which one, or how much. */
  value: number;
}

export interface Play2 {
  type: "play";
  what: string;
  /** Which one, or how much. */
  value: number;
}

export interface Fly {
  type: "fly";
  /** From -1 for left to 1 for right. */
  lean: number;
  /** From 0 to 1, to go slower. */
  pull: number;
}

export interface MoveClock {
  type: "clock";
  /** Go to the next time that this world is this far through its year, from 0 to 1. */
  world: string;
  phase: number;
}

export interface StandAt {
  type: "stand";
  x: number;
  z: number;
}

export interface Begin {
  type: "omen";
  kind: OmenKind;
}

export type OmenKind = "starfall" | "stag" | "thunder" | "rush" | "sails" | "seeds" | "spring" | "hum" | "letters" | "lamps" | "restart";

export interface Reading {
  type: "read";
  tips: Array<string>;
}

export interface Meeting {
  type: "met";
  parts: Array<string>;
}

export interface Looking {
  type: "look";
  /** What the page draws there, or a place as `place/ID`. */
  what: string;
}

/** What the trail tells a player. */
export type ToPlayer = Welcome | View | Refusal | { type: "full" } | Notice | Struck | Warning | Gift | Gain | Found | Banked | ContractDone | FeatDone | Mastery | RankUp | SetDone | Tasks | OmenBegins | OmenOver | Players | Biter2 | Tale | Tip | NewHere | Name | Vial | Clock | { type: "heard" } | Lasting | FarVoice | Outfit | Noise;

export interface Welcome {
  type: "welcome";
  id: string;
  /** The trail's own time, in Unix milliseconds. A browser's may be wrong. */
  now: number;
  /** How far this player sees, in meters. */
  sight: number;
  cabinDrill: boolean;
}

/** Everything a player can see now. */
export interface View {
  type: "view";
  you: You;
  /** Where the sky is in its day, from 0 to 1. */
  sky?: number | null;
  omen?: Omen | null;
  playing: Playing;
  /** Ids of cracks with dust still in the air. */
  dust: Array<string>;
  canFork: boolean;
  canFling: boolean;
  canLatch: boolean;
  fish: Array<FishSeen>;
  signal?: Signal | null;
  tracks: Array<Track>;
  trainer?: TrainerSeen | null;
  hikers: Array<Hiker>;
  /** This one says nothing about hikers farther off: they are as they were. */
  nearOnly?: boolean | null;
  snakes: Array<SnakeSeen>;
  newborns: Array<NewbornSeen>;
  gems: Array<Gem>;
  food: Array<Food>;
}

/** The player this view is for. Times are the server's, in milliseconds. */
export interface You {
  id: string;
  name: string;
  role: Role;
  /** When this player last changed form, and when they may again. */
  morphedAt?: number | null;
  morphUntil?: number | null;
  x: number;
  z: number;
  facingX: number;
  facingZ: number;
  stance: Stance;
  water?: Water | null;
  jumping: boolean;
  jumpUntil: number;
  /** Meters above the ground, if it is not a jump. */
  up?: number | null;
  /** So high up that the legs have nothing to do. */
  aloft?: boolean | null;
  along?: Along | null;
  hose?: Hose | null;
  flight?: Flight | null;
  /** When a long fall ended in a roll. */
  rolledAt?: number | null;
  climbing: boolean;
  /** Holding a great leaf. */
  leaf?: boolean | null;
  /** How far up to a branch, from 0 to 1. */
  climbed?: number | null;
  bites: number;
  /** How long this player has been lying on the ground, out of air. */
  fallAge?: number | null;
  stagger?: Stagger | null;
  bitten?: Bitten | null;
  healed?: number | null;
  score: number;
  total: number;
  scoreSaved?: boolean | null;
  bonus: number;
  help: number;
  claimPoints?: number | null;
  biteCredits?: number | null;
  honors?: Array<string> | null;
  journal?: Progress | null;
  look?: Look | null;
  snake?: Snake | null;
  kit?: Kit | null;
  line?: Line | null;
  cellar?: Cellar | null;
  stowed?: boolean | null;
  says?: Said | null;
  cabinDrill: boolean;
  drill: boolean;
  carrying?: string | null;
  /** What is in both arms, and slows them down. */
  load?: string | null;
  carriedBy?: string | null;
  flashAt?: number | null;
  sweepUntil?: number | null;
  staffUntil?: number | null;
  stunUntil?: number | null;
  attempted?: boolean | null;
  boostUntil?: number | null;
  recoverUntil?: number | null;
  uncoilUntil?: number | null;
  safeUntil?: number | null;
  /** Their page has no picture yet, and so nothing happens to them. */
  held?: boolean | null;
  /** A hiker who was the wild snake on this run, and can be it again. */
  wild?: boolean | null;
  spawnUntil: number;
  cooldownMs: number;
  stamina?: Stamina | null;
  bond?: Bonding | null;
  latched: boolean;
  /** True for a snake that hides. Its rattle and its crown show all the same. */
  hidden?: boolean | null;
  /** The hollow log the player is in. */
  hollow?: Spot | null;
  passageUntil?: number | null;
  nextPassage?: number | null;
  pick: boolean;
  torch: boolean;
  lit: boolean;
  miningUntil: number;
  /** Hits on each vein so far. */
  strikes: Record<string, number>;
  collected: Array<string>;
  nestEdge: boolean;
  claimedId?: string | null;
  claimedForm?: string | null;
  firstForm?: boolean | null;
  guide: Guide;
  legend?: Standing | null;
  flair?: Flair | null;
  /** Where the ring beside this player can lead. */
  ring?: Array<Door> | null;
  company?: Company | null;
  /** Everybody at this ring who could take them along, or go with them. */
  offers?: Array<Ropemate> | null;
  parcels?: Array<Parcel> | null;
  /** What this player could plant or leave here for good. */
  leaves?: Array<Leavable> | null;
  /** Sunshades that the wind took. */
  adrift?: Array<Adrift> | null;
  chance?: Chance | null;
  health?: Health | null;
  cupped?: Cupped | null;
  /** What this player's own hands could do here: send one back with `gear`. */
  handy?: Array<Doable> | null;
  gear?: Array<Carried> | null;
  /** The packet of seeds on their pack. */
  sprout?: Sprout | null;
  climb?: Climb | null;
  heavedAt?: number | null;
  /** What goes out in their hand now, for want of a jar. */
  slipped?: Slipped | null;
  /** Their staff has a snake carved round it. */
  carved?: boolean | null;
  there?: There | null;
  /** What there is to see in the valley and its mines. */
  home?: HomeNow | null;
  atFinish: boolean;
  finished: boolean;
  /** Finished without a bite. */
  clean: boolean;
}

export type Stance = "stand" | "crouch" | "coil" | "crawl";

export type Water = "wade" | "swim";

/** Who goes along with a creature: which of the world's rides, and which place beside it. */
export interface Along {
  ride: number;
  place: number;
  /** They had too little air to walk home, and it brings them nearer. */
  nearer: boolean;
}

/** A hose between two hikers: who is at the other end, and which way the air goes. */
export interface Hose {
  to: string;
  gives: boolean;
}

/** Somebody in the air, for the page to go on with between two views. */
export interface Flight {
  /** `leaf`, `ribs`, `nothing`, or `bark`: sliding down a trunk. */
  wing: string;
  /** Meters over the world's zero, and not over the ground. */
  high: number;
  /** Where it goes: 0 is south, and a quarter turn is east. */
  way: number;
  /** Radians a second, to the right. */
  turning: number;
  /** Meters a second. */
  ahead: number;
  climb: number;
}

/** A stumble after a bite. */
export interface Stagger {
  at: number;
  duration: number;
  /** Which way, -1 or 1. */
  side: number;
  force: number;
}

/** A bite that just landed. */
export interface Bitten {
  /** The id of the snake. */
  by: string;
  at: number;
}

/** What a hiker holds and has gathered. */
export interface Kit {
  hand: string;
  /** How many willow poles are cut, of three. */
  cuts: number;
  tools: boolean;
  flax: boolean;
  rod: boolean;
  busy: number;
  fedUntil: number;
  twine?: boolean | null;
  job?: string | null;
  target?: Spot | null;
  willow?: Spot | null;
  flaxAt?: Spot | null;
  meal?: Meal | null;
  species?: Species | null;
  cooking?: number | null;
  troutUsed?: boolean | null;
  doseUsed?: boolean | null;
  doseReady?: boolean | null;
}

export type Meal = "raw" | "cooked";

export type Species = "trout" | "salmon";

/** A cast line. */
export interface Line {
  x: number;
  z: number;
  age: number;
  tug: number;
  reel?: number | null;
}

export interface Cellar {
  home: number;
  x: number;
  z: number;
}

/** A phrase over a hiker. A new one has a new time. */
export interface Said {
  text: string;
  at: number;
  /** What they do instead of saying it. */
  does?: Gesture | null;
}

export type Gesture = "hat";

export interface Stamina {
  ms: number;
  locked: boolean;
  running: boolean;
}

export interface Bonding {
  id: string;
  /** Time left. */
  ms: number;
  duration: number;
}

/** What a player knows of the coat patterns. */
export interface Guide {
  owned: Array<string>;
  earned: Array<string>;
  clues: Array<string>;
  hints: Record<string, Hint>;
  /** How hard snakes are to find, for everybody. */
  pressure: number;
}

export interface Hint {
  habitat?: string | null;
  hint?: string | null;
  pattern: string;
}

/** What a player has built up, for the trail's own readouts. */
export interface Standing {
  rank: number;
  title: string;
  into: number;
  cost: number;
  amber: number;
  nerve: number;
  /** The rarity of each find carried. */
  satchel: Array<number>;
  /** The same finds, one line for each kind. */
  carried?: Array<Held> | null;
  room: number;
  /** How they make their finds safe where they are, in so many words. */
  bank: string;
  /** Finds in sight: id, x, z, rarity, and which one. */
  glints: Array<[number, number, number, number, string]>;
  pack: Array<string>;
  /** What was gathered for the pot. */
  bundle: Array<string>;
  /** At a stove: the common finds that would go into the next medicine. */
  stove?: Array<ForThePot> | null;
  /** The worlds whose seeds are in a pocket. */
  seeds?: Array<string> | null;
}

/** A find that would go into a pot. */
export interface ForThePot {
  id: string;
  name: string;
}

/** What others see of a player's rank. */
export interface Flair {
  rank: number;
  title: string;
  trail: string;
  pet: string;
  mastery?: number | null;
}

export interface Door {
  to: string;
  name: string;
  open: boolean;
  /** How many people are on the other side now. */
  here: number;
  /** There is no air there, so the Outfitter packs for it first. */
  kit?: boolean | null;
  /** It takes one at a time, and somebody is on the rope. */
  alone?: boolean | null;
}

/** Whoever is on the same rope, or came along. */
export interface Company {
  id: string;
  name: string;
  /** What the other one is to this player. */
  part: Part;
  /** They are tied together, and ready to step through. */
  tied: boolean;
  /** Where they are, once both are on a far world. */
  at?: Spot | null;
}

export type Part = "guide" | "guest";

/** Somebody at the same ring, to tie on to, or who could tie on. */
export interface Ropemate {
  id: string;
  name: string;
  part: Part;
  /** They have somebody on the rope already. */
  taken: boolean;
}

/** Something a player left for others. */
export interface Parcel {
  id: number;
  x: number;
  z: number;
  what: string;
  name: string;
  /** This player left it. */
  own: boolean;
  /** How many more days it waits here. */
  days: number;
}

/** Send its `what` back with `play`, and the number of a choice, or 0. */
export interface Leavable {
  what: string;
  /** Whether it can be left now. */
  open: boolean;
  /** The words on its button. If it is not open, this says why not. */
  words: string;
  /** The words for each choice, if there is one. */
  choices: Array<string>;
}

export interface Adrift {
  id: number;
  from: Spot;
  to: Spot;
  /** Seconds since the wind took it, and how many it tumbles. */
  age: number;
  lasts: number;
  look?: string | null;
}

/** Something this player could do here. */
export interface Chance {
  id: string;
  /** The words on its button. */
  act: string;
  /** How far along it is, from 0 to 1, once begun. */
  done?: number | null;
}

/** How a hiker is. It is left out when all is well. */
export interface Health {
  ails: Array<Ail>;
  /** Medicines that still show on the body, by the item's id. */
  worn: Array<string>;
  /** When they coughed last. */
  coughedAt?: number | null;
  care?: Care | null;
  sip?: Sip | null;
  /** The hat that a tonic brought, once it has come down. */
  hat?: boolean | null;
}

export interface Ail {
  kind: Trouble;
  /** From 1 to 0. */
  left: number;
  /** What is making it better: `shade`, `warm`, `fresh`, or `camp`. */
  eased?: string | null;
}

export type Trouble = "bite" | "burn" | "chill" | "cough";

/** A medicine in this hiker's hands, half on. */
export interface Care {
  what: string;
  /** The patient's id. It may be their own. */
  whom: string;
  since: number;
  until: number;
}

/** A tonic just sipped, and its side effect for ten seconds. */
export interface Sip {
  id: string;
  at: number;
}

export interface Cupped {
  from: From;
  x: number;
  z: number;
  /** When they began. */
  at: number;
}

export type From = "bell" | "pool" | "mug";

export interface Doable {
  what: string;
  value: number;
  /** The words on its button. */
  words: string;
}

/** Something a hiker has with them, to draw on them. */
export interface Carried {
  /** An item, `satchel` for the finds, or `vials` for the tonics. */
  id: string;
  /** The nicer version, if it is not the plain one. */
  look?: string | null;
  /** How many, if it is not one. For finds, how many slots they fill. */
  much?: number | null;
  /** A lamp that is lit, a sunshade that is open, a mask on a face, a coat that is worn, or a rope that hangs at a ledge. */
  on?: boolean | null;
  /** From 0 to 1, how close the wind is to taking it. */
  pull?: number | null;
  /** What lives or glows in the jars, or which tonics are on the belt. */
  holds?: Array<string> | null;
}

/** Seeds that somebody carries to the world where they grow. */
export interface Sprout {
  /** The world they are from. */
  from: string;
  /** Whether there is a shoot, as there is anywhere but at home. */
  out?: boolean | null;
  /** Where it leans to. */
  x?: number | null;
  z?: number | null;
}

/** Somebody on a ledge, or on their way. */
export interface Climb {
  ledge: string;
  /** `rope`, `slide`, or `float`, until they are there. */
  how?: string | null;
  /** They are still throwing the rope. */
  throws?: boolean | null;
}

export interface Slipped {
  id: string;
  at: number;
}

/** The far world around a player, now. `Realm` has what never changes. */
export interface There {
  id: string;
  /** How far through its year it is, from 0 to 1. */
  phase: number;
  /** Numbers that change with its clock. Its own file says what they are. */
  dials: Array<number>;
  /** Where each is, and how far above the ground. */
  creatures: Array<[number, number, number]>;
  /** Which sources of air are full, for this player. From 100 on, these are the gardens that players planted, by their bed. */
  full: Array<number>;
  scenes: Array<Scene>;
  /** Which of its moments this player has had. */
  known: Array<string>;
  /** Which of its places and ledges this player has found. */
  found: Array<string>;
  /** What players have changed here. */
  marks: Array<Mark>;
  /** What this player can do here just now: send one back with `play`. */
  acts: Array<Doable>;
  ropes: Array<Rope>;
  caches: Array<Cache>;
  /** Where the wind goes, in meters a second along x and z. */
  wind: [number, number];
  /** The last name that somebody left here. */
  signed?: string | null;
  /** The last few of them, the newest first. */
  plates?: Array<string> | null;
  /** Nothing bites here, and the air is free. */
  haven: boolean;
  /** Where this player's finds lie, from a bad end. */
  fallen?: Spot | null;
  gauge?: Gauge | null;
}

/** Something everybody can watch. */
export interface Scene {
  id: string;
  x: number;
  z: number;
  /** Seconds since it began, and how many it takes. */
  age: number;
  lasts: number;
  /** This player began it, or could have. */
  mine: boolean;
  /** The name of whoever began it. */
  by: string;
  /** The end of a story. Nothing on the screen may cover it. */
  ending?: boolean | null;
  /** Everybody in the world can see it, however far from it they are. */
  wide?: boolean | null;
}

/** One thing that players changed, such as a bell that rings. */
export interface Mark {
  kind: string;
  /** Which one of its kind. */
  which: number;
  x: number;
  z: number;
  /** How much, how high, or how far along. Its world's file says. */
  value: number;
}

/** A rope that hangs from a ledge. */
export interface Rope {
  ledge: string;
  look?: string | null;
}

/** Something that somebody left on a ledge. */
export interface Cache {
  ledge: string;
  item: string;
  look: string;
  /** It still lies there for this player. */
  lies: boolean;
  /** Somebody is taking theirs at this moment, and it is in their hand. */
  taken: boolean;
}

/** All in seconds. */
export interface Gauge {
  air: number;
  most: number;
  /** What it takes to walk home. Never too little. */
  home: number;
  /** Where that is, if it is not the camp: a ring that is nearer, where the tanks are filled as well. */
  to?: string | null;
  /** The way home is over ice, and for this many seconds more there is time to set out. After that it is the long way round. */
  ice?: number | null;
  tank: number;
  /** `burn`, `chill`, or `cough`. */
  ails: Array<string>;
  /** `hot`, `cold`, or `foul`, while that eats air. */
  harsh: string;
  /** How long they have been out on their tanks. None at camp. */
  out?: number | null;
  /** Why that does not go up, or not on the board: `clear` air, `still` feet, or air that somebody `helped` them to. */
  waits?: string | null;
  /** The air is good here, and no tank is used. */
  clear: boolean;
  /** Meters up to good air, from the middle of a fog. */
  over?: number | null;
  /** What keeps it from being worse: a sunshade of their `own` or a `friend`'s, a shadow that `stands` there, or a `lamp`. */
  relief?: string | null;
}

/** The stories of the valley and its mines, now. `Home` has what never changes. */
export interface HomeNow {
  scenes: Array<Scene>;
  /** Which moments of this place this player has had. */
  known: Array<string>;
}

/** A great event under way. */
export interface Omen {
  kind: OmenKind;
  name: string;
  /** Time left. */
  left: number;
  x: number;
  z: number;
  got: number;
  need: number;
  /** Carried and not handed in, or how far into a pattern. For the stag, 1 while somebody has startled it. */
  held: number;
  /** It is about others so far: a newcomer sees it, and nothing asks them to join in. */
  quiet?: boolean | null;
  /** Things to gather: id, x, z, milliseconds until each lands, and how high it is. */
  motes: Array<[number, number, number, number, number]>;
  /** Where a strike or a light will land: x, z, and milliseconds until it does. */
  tells: Array<[number, number, number]>;
}

/** How many are playing now. */
export interface Playing {
  hikers: number;
  snakes: number;
}

export interface FishSeen {
  id: number;
  x: number;
  z: number;
  heading: number;
  fast: boolean;
  /** How far a hooked fish is out of the water. */
  lift?: number | null;
}

/** The scent of the nearest unclaimed snake. */
export interface Signal {
  /** The eighth of the compass it lies in. */
  sector: number;
  fresh: boolean;
}

export interface Track {
  id: string;
  kind: string;
  x: number;
  z: number;
  fresh: boolean;
  direction?: string | null;
}

export interface TrainerSeen {
  mode: string;
  bites: number;
}

export interface Hiker {
  id: string;
  name: string;
  /** When this player last changed form. */
  morphedAt?: number | null;
  x: number;
  z: number;
  stance: Stance;
  water?: Water | null;
  sprinting: boolean;
  jumping: boolean;
  jumpUntil: number;
  /** Meters above the ground, if it is not a jump. */
  up?: number | null;
  along?: Along | null;
  hose?: Hose | null;
  flight?: Flight | null;
  /** When a long fall ended in a roll. */
  rolledAt?: number | null;
  bites: number;
  fallAge?: number | null;
  stagger?: Stagger | null;
  bitten?: Bitten | null;
  carrying?: string | null;
  /** What is in both arms, and slows them down. */
  load?: string | null;
  /** The id of the guide this hiker is tied on to. */
  tied?: string | null;
  sweepUntil?: number | null;
  line?: Line | null;
  /** The practice hiker has none. */
  kit?: Kit | null;
  pick: boolean;
  /** The torch of a mine burns in their hand. */
  lit?: boolean | null;
  miningUntil: number;
  /** Holding a great leaf. */
  leaf?: boolean | null;
  /** Nobody is at the controls: their connection is gone, or their page has no picture yet. */
  gone?: boolean | null;
  /** How far up to a branch, from 0 to 1. */
  climbed?: number | null;
  look: Look;
  flair?: Flair | null;
  gear?: Array<Carried> | null;
  /** The packet of seeds on their pack. */
  sprout?: Sprout | null;
  climb?: Climb | null;
  heavedAt?: number | null;
  /** What goes out in their hand now, for want of a jar. */
  slipped?: Slipped | null;
  /** Their staff has a snake carved round it. */
  carved?: boolean | null;
  /** Only hikers are told. */
  says?: Said | null;
  health?: Health | null;
  cupped?: Cupped | null;
}

/** A snake on the trail, a player's or wild. */
export interface SnakeSeen {
  id: string;
  /** When its player last changed form. */
  morphedAt?: number | null;
  /** How close, in meters, a hiker can be bitten now. Missing when it cannot bite. */
  threat?: number | null;
  /** Milliseconds until a coiled wild snake lunges. */
  lungeIn?: number | null;
  name?: string | null;
  x: number;
  z: number;
  facingX: number;
  facingZ: number;
  stance: Stance;
  jumping: boolean;
  jumpUntil: number;
  /** Meters above the ground, if it is not a jump. */
  up?: number | null;
  along?: Along | null;
  flight?: Flight | null;
  /** When a long fall ended in a roll. */
  rolledAt?: number | null;
  hidden: boolean;
  rattled: boolean;
  eating: boolean;
  carriedBy?: string | null;
  flungAt?: number | null;
  flingFrom?: Spot | null;
  distinction?: string | null;
  flair?: Flair | null;
  /** How far a world has changed its shade: 1 is as pale as it goes, and -1 as dark. Missing when it has its own color. */
  shade?: number | null;
  stage?: Stage | null;
  ageDays?: number | null;
  palette?: string | null;
  pattern?: string | null;
  markSeed?: number | null;
  rare?: string | null;
  contrast?: string | null;
  belly?: string | null;
  eye?: string | null;
  tailBand?: string | null;
  rattleCount?: number | null;
  build?: string | null;
  hue?: number | null;
  headMark?: string | null;
  homage?: string | null;
  temperament?: string | null;
  pupil?: string | null;
  birthplace?: string | null;
  fangs?: string | null;
  epic?: string | null;
  /** How its world colors it, over its own markings. */
  finish?: string | null;
  /** How many times as long as a snake of the valley. */
  size?: number | null;
}

/** An unclaimed snake. */
export interface NewbornSeen {
  id: string;
  x: number;
  z: number;
  traits: Traits;
  stage: Stage;
  bornAt: number;
  unclaimed: boolean;
  inReach: boolean;
  glow: boolean;
}

/** How a snake looks. */
export interface Traits {
  lineage?: string | null;
  palette?: string | null;
  pattern?: string | null;
  markSeed?: number | null;
  rare?: string | null;
  contrast?: string | null;
  belly?: string | null;
  eye?: string | null;
  tailBand?: string | null;
  rattleCount?: number | null;
  build?: string | null;
  hue?: number | null;
  headMark?: string | null;
  homage?: string | null;
  temperament?: string | null;
  pupil?: string | null;
  birthplace?: string | null;
  fangs?: string | null;
  epic?: string | null;
}

export interface Gem {
  id: string;
  x: number;
  z: number;
  name: string;
  found: boolean;
}

export interface Food {
  id: string;
  x: number;
  z: number;
  kind: string;
}

/** The player cannot join, and why. */
export interface Refusal {
  type: "error";
  message: string;
}

export interface Notice {
  type: "notice";
  message: string;
}

export interface Struck {
  type: "strike";
  outcome: Outcome;
  /** How many times the hiker is bitten now. */
  bites?: number | null;
  /** The wait after a miss. */
  seconds?: number | null;
}

export type Outcome = "bite" | "miss" | "prey";

/** A rattle. */
export interface Warning {
  type: "warning";
  distant?: boolean | null;
  /** The eighth of the compass it came from. */
  sector?: number | null;
}

export interface Gift {
  type: "gift";
  amber: number;
  days: number;
}

export interface Gain {
  type: "gain";
  why: string;
  xp: number;
  amber: number;
  /** The world it was gained in. */
  world: string;
}

export interface Found {
  type: "find";
  id: string;
  name: string;
  rarity: number;
  new: boolean;
  /** The satchel is full now. */
  full?: boolean | null;
  /** There was no room for it, so it went home by itself, and paid this. */
  home?: SentHome | null;
}

export interface SentHome {
  xp: number;
  amber: number;
}

export interface Banked {
  type: "bank";
  why: string;
  finds: Array<BankedFind>;
  lost: number;
  nerve: number;
  xp: number;
  amber: number;
}

export interface BankedFind {
  id: string;
  name: string;
  rarity: number;
  new?: boolean | null;
}

export interface ContractDone {
  type: "contract";
  text: string;
  xp: number;
  amber: number;
}

export interface FeatDone {
  type: "feat";
  name: string;
  text: string;
  count: number;
  grade: string;
  xp: number;
  amber: number;
}

export interface Mastery {
  type: "mastery";
  level: number;
}

export interface RankUp {
  type: "rank";
  rank: number;
  title: string;
  newTitle: boolean;
  amber: number;
}

export interface SetDone {
  type: "set";
  name: string;
  pet: string;
  petName: string;
}

export interface Tasks {
  type: "tasks";
  tasks: Array<Contract>;
}

export interface OmenBegins {
  type: "omen";
  kind: OmenKind;
  world: string;
  name: string;
  text: string;
}

export interface OmenOver {
  type: "omenOver";
  world: string;
  name: string;
  text: string;
  won: boolean;
}

/** Who is on the trail now. Where they are stays private. */
export interface Players {
  type: "players";
  hikers: Array<HikerPlaying>;
  snakes: Array<SnakePlaying>;
}

export interface HikerPlaying {
  id: string;
  name: string;
  score: number;
  bites: number;
  flair?: Flair | null;
}

export interface SnakePlaying {
  id: string;
  /** The player's name. */
  owner: string;
  snake: SnakeProfile;
}

/** The snake that just bit this hiker. */
export interface Biter2 {
  type: "biter";
  /** The player's name. A wild snake has none. */
  owner?: string | null;
  snake: SnakeProfile;
}

/** Something noticed, for the journal. */
export interface Tale {
  type: "tale";
  title: string;
  text: string;
  /** A note in the margin, in another hand. */
  wobble?: string | null;
  /** For the edge of the screen, and not for the middle. */
  quiet?: boolean | null;
  /** The world it is told in. */
  world: string;
  /** They asked for it, or it helps them there and then. So it does not wait for a snake to go. */
  asked?: boolean | null;
}

/** Something to know about what has just happened, once in a player's life. */
export interface Tip {
  type: "tip";
  id: string;
  title: string;
  text: string;
  /** The world that it is about. Without one it is true anywhere. */
  world?: string | null;
}

/** Somebody is new, and their screen still grows. */
export interface NewHere {
  type: "met";
  /** What they have met of it, on any screen. */
  parts: Array<string>;
  /** Nothing of theirs was ever safe at home yet, so numbers mean nothing. */
  early: boolean;
}

/** The name of what somebody is looking at, and one line about it. */
export interface Name {
  type: "name";
  what: string;
  name: string;
  line: string;
  /** There are better words for it, once they have met it. */
  more: boolean;
}

/** A tonic is finished. */
export interface Vial {
  type: "vial";
  id: string;
  name: string;
}

/** The practice clock moved. */
export interface Clock {
  type: "clock";
  now: number;
}

/** What players planted, built, and left, where this player can see it. It comes when they arrive in a world, and with each change. */
export interface Lasting {
  type: "lasting";
  world: string;
  kinds: Array<LastingKind>;
}

export interface LastingKind {
  kind: string;
  /** Milliseconds until one is full grown, or 0. */
  grows: number;
  things: Array<LastingThing>;
}

export interface LastingThing {
  /** Which of the choices it is. */
  what: string;
  /** What to say of it, before the name of who left it. */
  told: string;
  /** Its place among the spots of its kind. */
  spot: number;
  x: number;
  z: number;
  since: number;
  /** Who left it. */
  name: string;
  /** This player left it. */
  mine: boolean;
  /** How many strangers it has helped. */
  helped: number;
}

/** An echo, a whisper, or a flash of a lamp, on its way. */
export interface FarVoice {
  type: "carried";
  how: Carries;
  /** Where it arrives. */
  world: string;
  /** One of the phrases. It is empty for a flash, and for whoever sees it go by and cannot hear it. */
  words: string;
  from: Spot;
  to: Spot;
  /** Seconds until it arrives. */
  after: number;
  /** Milliseconds that it had to wait for somebody to come, or 0. */
  waited: number;
}

export type Carries = "echo" | "whisper" | "lamp";

/** The Outfitter's counter: what is packed for a world, what else there is, and how the last hikers got on. */
export interface Outfit {
  type: "outfit";
  to: string;
  name: string;
  /** Nobody chooses for a first trip. It comes packed. */
  first: boolean;
  /** This is the last kit for that world, back again. */
  again: boolean;
  /** This is what they packed in the journal since their last trip. */
  picked: boolean;
  /** As much of the last kit for that world as there is. */
  took: Array<string>;
  /** What the Outfitter has to say. */
  says: string;
  pack: Array<string>;
  /** These work for the whole run, and stay in the pack. */
  charms: Array<string>;
  /** The names of what the last kit had, and the shelf has no more of. */
  short: Array<string>;
  /** Slots filled, with the two tanks that everybody has. */
  used: number;
  /** Finds in the pack now, and how many this kit leaves room for. */
  finds: number;
  room: number;
  shelf: Pack;
  others: Array<Hiked>;
}

/** Somebody's trip. Never whose. */
export interface Hiked {
  pack: Array<string>;
  how: string;
  /** What the Outfitter thinks of it. */
  says: string;
  home: boolean;
  minutesAgo: number;
  yours?: boolean | null;
}

/** Something that only snakes are told of: a cough, and where. */
export interface Noise {
  type: "noise";
  what: string;
  x: number;
  z: number;
}

export interface Health2 {
  ok: boolean;
}

/** Every route that takes JSON or files, or answers with JSON. */
export interface Routes {
  /** How this trail runs */
  "GET /config": { body: undefined; answer: Settings };
  /** Whether this browser is signed in */
  "GET /session": { body: undefined; answer: Session };
  /** Keep this browser's account, or give it a new one */
  "POST /session": { body: undefined; answer: Session };
  /** Sign out here, or everywhere */
  "POST /sign-out": { body: Leaving; answer: Session };
  /** The player's own account */
  "GET /me": { body: undefined; answer: Account };
  /** Take a username */
  "PUT /me/username": { body: NewName; answer: Account };
  /** Add a passkey */
  "POST /passkeys": { body: NewPasskey; answer: Account };
  /** Start using a passkey */
  "POST /passkeys/challenge": { body: Ask; answer: Challenge };
  /** Use a passkey again, for a pass to change them */
  "POST /passkeys/confirm": { body: Signed; answer: Account };
  /** Remove a passkey, and sign out everywhere else */
  "POST /passkeys/remove": { body: Unwanted; answer: Account };
  /** Open an account with its passkey */
  "POST /passkeys/sign-in": { body: Signed; answer: Account };
  /** What the player's hiker wears */
  "GET /look": { body: undefined; answer: Look };
  /** Change what the hiker wears */
  "PUT /look": { body: Look; answer: Look };
  /** What the player has built up, and everything there is to find */
  "GET /legend": { body: undefined; answer: Legend };
  /** The journal's own pages: every world and life that the player has found */
  "GET /book": { body: undefined; answer: Book };
  /** Spend, learn, or wear something at camp */
  "POST /legend": { body: CampAct; answer: Legend };
  /** The player's snakes and records */
  "GET /account": { body: undefined; answer: Status };
  /** The page of one of the player's snakes: where it has been, and its life story */
  "GET /snakes/{id}": { path: { id: string }; body: undefined; answer: SnakeStory };
  /** The best hikers and snakes of all time */
  "GET /leaders": { body: undefined; answer: Leaders };
  /** What stands in the valley and its mines for their stories. Only while the rings are open */
  "GET /home": { body: undefined; answer: Home };
  /** A far world, as it always is. Only while the rings are open */
  "GET /worlds/{id}": { path: { id: string }; body: undefined; answer: Realm };
  /** Trade snakes, in practice only */
  "POST /practice-swap": { body: SwapAct; answer: Swapped };
  /** Proofs that births were fair */
  "GET /spawn-proofs": { body: undefined; answer: Proofs };
  /** The season, from the API */
  "GET /api/season": { body: undefined; answer: unknown };
  /** All-time points, from the API */
  "GET /api/totals": { body: undefined; answer: unknown };
  /** Whether the API answers */
  "GET /api/health": { body: undefined; answer: Health2 };
}

/** Every WebSocket route, with the messages it takes and sends. */
export interface Sockets {
  /** The live trail */
  "/ws": { takes: ToTrail; sends: ToPlayer };
}

const types: Record<string, Shape> = {
  Settings: {"type":"object","properties":{"env":{"type":"string"},"practice":{"type":"boolean"},"worlds":{"type":"boolean"}},"required":["env","practice","worlds"]},
  Session: {"type":"object","properties":{"signedIn":{"type":"boolean"}},"required":["signedIn"]},
  Leaving: {"type":"object","properties":{"everywhere":{"anyOf":[{"type":"boolean"},{"type":"null"}]}},"required":[]},
  Account: {"type":"object","properties":{"username":{"type":"string"},"passkeys":{"type":"array","items":{"$ref":"SavedPasskey"}},"pass":{"anyOf":[{"type":"string"},{"type":"null"}]}},"required":["username","passkeys"]},
  SavedPasskey: {"type":"object","properties":{"id":{"type":"string"},"backedUp":{"type":"boolean"}},"required":["id","backedUp"]},
  NewName: {"type":"object","properties":{"username":{"type":"string"}},"required":["username"]},
  NewPasskey: {"type":"object","properties":{"clientData":{"type":"string"},"authenticatorData":{"type":"string"},"pass":{"anyOf":[{"type":"string"},{"type":"null"}]}},"required":["clientData","authenticatorData"]},
  Ask: {"type":"object","properties":{"for":{"type":"string"}},"required":["for"]},
  Challenge: {"type":"object","properties":{"challenge":{"type":"string"},"site":{"type":"string"},"account":{"anyOf":[{"type":"string"},{"type":"null"}]},"username":{"anyOf":[{"type":"string"},{"type":"null"}]},"passkeys":{"anyOf":[{"type":"array","items":{"type":"string"}},{"type":"null"}]}},"required":["challenge","site"]},
  Signed: {"type":"object","properties":{"id":{"type":"string"},"clientData":{"type":"string"},"authenticatorData":{"type":"string"},"signature":{"type":"string"}},"required":["id","clientData","authenticatorData","signature"]},
  Unwanted: {"type":"object","properties":{"id":{"type":"string"},"pass":{"anyOf":[{"type":"string"},{"type":"null"}]}},"required":["id"]},
  Look: {"type":"object","properties":{"body":{"type":"string"},"height":{"type":"integer"},"skin":{"type":"string"},"hair":{"type":"string"},"shirt":{"type":"string"},"pants":{"type":"string"},"boots":{"type":"string"},"pack":{"type":"string"}},"required":["body","height","skin","hair","shirt","pants","boots","pack"]},
  Legend: {"type":"object","properties":{"waits":{"type":"array","items":{"$ref":"WaitingRun"}},"rank":{"type":"number"},"title":{"type":"string"},"into":{"type":"number"},"cost":{"type":"number"},"points":{"type":"number"},"sky":{"type":"number"},"skyMs":{"type":"number"},"dayEnds":{"type":"number"},"mastery":{"type":"object","additionalProperties":{"type":"number"}},"contracts":{"type":"array","items":{"$ref":"Contract"}},"profile":{"$ref":"Profile"},"goods":{"$ref":"Goods"},"legends":{"type":"array","items":{"$ref":"Renowned"}},"week":{"type":"array","items":{"$ref":"Renowned"}},"omen":{"$ref":"Forecast"},"pack":{"$ref":"Pack"},"carried":{"anyOf":[{"type":"array","items":{"$ref":"Held"}},{"type":"null"}]},"versions":{"anyOf":[{"type":"array","items":{"$ref":"Version"}},{"type":"null"}]},"vials":{"anyOf":[{"type":"array","items":{"$ref":"Tonic"}},{"type":"null"}]},"longest":{"anyOf":[{"type":"array","items":{"$ref":"LongestBoard"}},{"type":"null"}]},"next":{"type":"string"},"nextPage":{"anyOf":[{"type":"string"},{"type":"null"}]},"nextAt":{"anyOf":[{"$ref":"Goal"},{"type":"null"}]},"then":{"anyOf":[{"type":"string"},{"type":"null"}]},"also":{"anyOf":[{"type":"string"},{"type":"null"}]},"margins":{"type":"array","items":{"$ref":"Margin"}},"met":{"type":"array","items":{"$ref":"Met"}},"kinds":{"type":"array","items":{"type":"string"}},"firsts":{"type":"array","items":{"$ref":"First"}},"curtain":{"$ref":"Curtain"}},"required":["waits","rank","title","into","cost","points","sky","skyMs","dayEnds","mastery","contracts","profile","goods","legends","week","omen","pack","next","margins","met","kinds","firsts","curtain"]},
  WaitingRun: {"type":"object","properties":{"role":{"$ref":"Role"},"snake":{"anyOf":[{"type":"string"},{"type":"null"}]},"where":{"type":"string"},"finds":{"type":"number"},"left":{"anyOf":[{"type":"number"},{"type":"null"}]}},"required":["role","where","finds"]},
  Role: {"type":"string","enum":["hiker","snake"]},
  Contract: {"type":"object","properties":{"id":{"type":"string"},"text":{"type":"string"},"count":{"type":"number"},"need":{"type":"number"},"xp":{"type":"number"},"amber":{"type":"number"},"weekly":{"type":"boolean"},"world":{"type":"string"},"place":{"type":"string"}},"required":["id","text","count","need","xp","amber","weekly","world","place"]},
  Profile: {"type":"object","properties":{"xp":{"type":"number"},"amber":{"type":"number"},"finds":{"type":"object","additionalProperties":{"type":"number"}},"pets":{"type":"array","items":{"type":"string"}},"places":{"type":"array","items":{"type":"string"}},"perks":{"type":"object","additionalProperties":{"type":"number"}},"wares":{"type":"array","items":{"type":"string"}},"trail":{"type":"string"},"pet":{"type":"string"},"snakes":{"type":"object","additionalProperties":{"type":"number"}},"tally":{"type":"object","additionalProperties":{"type":"number"}},"day":{"type":"number"},"week":{"type":"number"},"weekXp":{"type":"number"},"days":{"type":"number"},"gift":{"type":"number"},"tasks":{"type":"object","additionalProperties":{"type":"number"}},"stores":{"type":"object","additionalProperties":{"type":"number"}},"pack":{"type":"array","items":{"type":"string"}},"tonics":{"type":"array","items":{"type":"string"}},"steeped":{"type":"array","items":{"type":"string"}},"worn":{"type":"array","items":{"type":"string"}},"known":{"type":"array","items":{"type":"string"}},"visits":{"type":"object","additionalProperties":{"type":"number"}},"guested":{"type":"object","additionalProperties":{"type":"number"}},"farTasks":{"type":"object","additionalProperties":{"type":"number"}},"farDay":{"type":"number"},"farWeek":{"type":"number"},"longest":{"type":"object","additionalProperties":{"type":"number"}},"helped":{"type":"object","additionalProperties":{"type":"number"}},"fallen":{"anyOf":[{"$ref":"Fallen"},{"type":"null"}]},"dropped":{"anyOf":[{"$ref":"Fallen"},{"type":"null"}]},"pocket":{"type":"array","items":{"type":"string"}},"kits":{"type":"object","additionalProperties":{"type":"array","items":{"type":"string"}}},"picked":{"type":"boolean"},"tips":{"type":"array","items":{"type":"string"}},"met":{"type":"array","items":{"type":"string"}}},"required":["xp","amber","finds","pets","places","perks","wares","trail","pet","snakes","tally","day","week","weekXp","days","gift","tasks","stores","pack","tonics","steeped","worn","known","visits","guested","farTasks","farDay","farWeek","longest","helped","pocket","kits","picked","tips","met"]},
  Fallen: {"type":"object","properties":{"x":{"type":"number"},"z":{"type":"number"},"finds":{"type":"array","items":{"type":"string"}}},"required":["x","z","finds"]},
  Goods: {"type":"object","properties":{"sets":{"type":"array","items":{"$ref":"FindSet"}},"perks":{"type":"array","items":{"$ref":"Perk"}},"wares":{"type":"array","items":{"$ref":"Ware"}},"landmarks":{"type":"array","items":{"$ref":"Landmark"}},"feats":{"type":"array","items":{"$ref":"Feat"}}},"required":["sets","perks","wares","landmarks","feats"]},
  FindSet: {"type":"object","properties":{"id":{"type":"string"},"name":{"type":"string"},"pet":{"type":"string"},"petName":{"type":"string"},"finds":{"type":"array","items":{"$ref":"Find"}},"more":{"anyOf":[{"type":"boolean"},{"type":"null"}]}},"required":["id","name","pet","petName","finds"]},
  Find: {"type":"object","properties":{"tray":{"type":"number"},"id":{"anyOf":[{"type":"string"},{"type":"null"}]},"name":{"anyOf":[{"type":"string"},{"type":"null"}]},"rarity":{"type":"number"},"hint":{"type":"string"}},"required":["tray","rarity","hint"]},
  Perk: {"type":"object","properties":{"id":{"type":"string"},"name":{"type":"string"},"text":{"type":"string"}},"required":["id","name","text"]},
  Ware: {"type":"object","properties":{"id":{"type":"string"},"name":{"type":"string"},"text":{"type":"string"},"kind":{"$ref":"WareKind"},"price":{"type":"number"},"rank":{"type":"number"}},"required":["id","name","text","kind","price","rank"]},
  WareKind: {"type":"string","enum":["trail","charm"]},
  Landmark: {"type":"object","properties":{"id":{"type":"string"},"name":{"type":"string"},"x":{"type":"number"},"z":{"type":"number"}},"required":["id","name","x","z"]},
  Feat: {"type":"object","properties":{"deed":{"type":"string"},"name":{"type":"string"},"text":{"type":"string"},"steps":{"type":"array","items":{"type":"number"}}},"required":["deed","name","text","steps"]},
  Renowned: {"type":"object","properties":{"name":{"type":"string"},"rank":{"type":"number"},"title":{"type":"string"},"xp":{"type":"number"},"self":{"anyOf":[{"type":"boolean"},{"type":"null"}]}},"required":["name","rank","title","xp"]},
  Forecast: {"type":"object","properties":{"now":{"anyOf":[{"type":"string"},{"type":"null"}]},"next":{"anyOf":[{"type":"number"},{"type":"null"}]}},"required":[]},
  Pack: {"type":"object","properties":{"slots":{"type":"number"},"used":{"type":"number"},"items":{"type":"array","items":{"$ref":"Packable"}}},"required":["slots","used","items"]},
  Packable: {"type":"object","properties":{"id":{"type":"string"},"name":{"type":"string"},"text":{"type":"string"},"kind":{"$ref":"ItemKind"},"have":{"type":"number"},"packed":{"type":"number"},"fits":{"type":"boolean"}},"required":["id","name","text","kind","have","packed","fits"]},
  ItemKind: {"type":"string","enum":["charm","medicine","gear","worn"]},
  Held: {"type":"object","properties":{"id":{"type":"string"},"name":{"type":"string"},"rarity":{"type":"number"},"many":{"type":"number"}},"required":["id","name","rarity","many"]},
  Version: {"type":"object","properties":{"id":{"type":"string"},"item":{"type":"string"},"name":{"type":"string"},"text":{"type":"string"},"have":{"type":"boolean"},"worn":{"type":"boolean"},"price":{"anyOf":[{"type":"number"},{"type":"null"}]},"rank":{"anyOf":[{"type":"number"},{"type":"null"}]}},"required":["id","item","name","text","have","worn"]},
  Tonic: {"type":"object","properties":{"id":{"type":"string"},"name":{"type":"string"},"have":{"type":"boolean"},"effect":{"type":"string"},"opens":{"anyOf":[{"type":"string"},{"type":"null"}]},"needs":{"type":"array","items":{"$ref":"Needed"}}},"required":["id","name","have","effect","needs"]},
  Needed: {"type":"object","properties":{"name":{"type":"string"},"hint":{"type":"string"},"have":{"type":"boolean"}},"required":["name","hint","have"]},
  LongestBoard: {"type":"object","properties":{"id":{"type":"string"},"name":{"type":"string"},"clear":{"anyOf":[{"type":"boolean"},{"type":"null"}]},"yours":{"anyOf":[{"type":"number"},{"type":"null"}]},"rows":{"type":"array","items":{"$ref":"LongestRow"}}},"required":["id","name","rows"]},
  LongestRow: {"type":"object","properties":{"name":{"type":"string"},"seconds":{"type":"number"},"self":{"anyOf":[{"type":"boolean"},{"type":"null"}]}},"required":["name","seconds"]},
  Goal: {"type":"object","properties":{"x":{"type":"number"},"z":{"type":"number"},"about":{"anyOf":[{"type":"number"},{"type":"null"}]}},"required":["x","z"]},
  Margin: {"type":"object","properties":{"id":{"type":"string"},"page":{"type":"string"},"text":{"type":"string"}},"required":["id","page","text"]},
  Met: {"type":"object","properties":{"id":{"type":"string"},"bites":{"type":"number"},"at":{"type":"number"},"place":{"type":"string"},"owner":{"type":"string"},"snake":{"$ref":"SnakeProfile"}},"required":["id","bites","at","place","owner","snake"]},
  SnakeProfile: {"type":"object","properties":{"lineage":{"anyOf":[{"type":"string"},{"type":"null"}]},"pictures":{"anyOf":[{"type":"array","items":{"type":"string"}},{"type":"null"}]},"loaner":{"anyOf":[{"type":"boolean"},{"type":"null"}]},"distinction":{"anyOf":[{"type":"string"},{"type":"null"}]},"stage":{"anyOf":[{"$ref":"Stage"},{"type":"null"}]},"ageDays":{"anyOf":[{"type":"number"},{"type":"null"}]},"palette":{"anyOf":[{"type":"string"},{"type":"null"}]},"pattern":{"anyOf":[{"type":"string"},{"type":"null"}]},"markSeed":{"anyOf":[{"type":"number"},{"type":"null"}]},"rare":{"anyOf":[{"type":"string"},{"type":"null"}]},"contrast":{"anyOf":[{"type":"string"},{"type":"null"}]},"belly":{"anyOf":[{"type":"string"},{"type":"null"}]},"eye":{"anyOf":[{"type":"string"},{"type":"null"}]},"tailBand":{"anyOf":[{"type":"string"},{"type":"null"}]},"rattleCount":{"anyOf":[{"type":"number"},{"type":"null"}]},"build":{"anyOf":[{"type":"string"},{"type":"null"}]},"hue":{"anyOf":[{"type":"number"},{"type":"null"}]},"headMark":{"anyOf":[{"type":"string"},{"type":"null"}]},"homage":{"anyOf":[{"type":"string"},{"type":"null"}]},"temperament":{"anyOf":[{"type":"string"},{"type":"null"}]},"pupil":{"anyOf":[{"type":"string"},{"type":"null"}]},"birthplace":{"anyOf":[{"type":"string"},{"type":"null"}]},"fangs":{"anyOf":[{"type":"string"},{"type":"null"}]},"epic":{"anyOf":[{"type":"string"},{"type":"null"}]},"finish":{"anyOf":[{"type":"string"},{"type":"null"}]}},"required":[]},
  Stage: {"type":"string","enum":["newborn","juvenile","adult"]},
  First: {"type":"object","properties":{"id":{"type":"string"},"world":{"type":"string"},"creature":{"type":"string"},"called":{"type":"string"},"mine":{"type":"boolean"},"answer":{"$ref":"Answer"},"name":{"anyOf":[{"type":"string"},{"type":"null"}]}},"required":["id","world","creature","called","mine","answer"]},
  Answer: {"type":"string","enum":["asked","yes","no"]},
  Curtain: {"type":"object","properties":{"secrets":{"type":"array","items":{"$ref":"Behind"}},"more":{"type":"boolean"}},"required":["secrets","more"]},
  Behind: {"type":"object","properties":{"id":{"type":"string"},"text":{"type":"string"},"file":{"type":"string"},"line":{"type":"number"},"code":{"type":"array","items":{"type":"string"}}},"required":["id","text","file","line","code"]},
  Book: {"type":"object","properties":{"now":{"type":"number"},"worlds":{"type":"array","items":{"$ref":"Planet"}},"more":{"type":"boolean"}},"required":["now","worlds","more"]},
  Planet: {"type":"object","properties":{"id":{"type":"string"},"name":{"type":"string"},"home":{"type":"boolean"},"visited":{"type":"boolean"},"year":{"type":"number"},"line":{"type":"string"},"sky":{"type":"string"},"air":{"type":"string"},"danger":{"type":"string"},"bring":{"type":"array","items":{"$ref":"Bring"}},"hours":{"type":"array","items":{"$ref":"Hour"}},"system":{"type":"array","items":{"$ref":"Body"}},"full":{"anyOf":[{"$ref":"PlanetPage"},{"type":"null"}]}},"required":["id","name","home","visited","year","line","sky","air","danger","bring","hours","system"]},
  Bring: {"type":"object","properties":{"what":{"type":"string"},"why":{"type":"string"}},"required":["what","why"]},
  Hour: {"type":"object","properties":{"from":{"type":"number"},"says":{"type":"string"}},"required":["from","says"]},
  Body: {"type":"object","properties":{"id":{"type":"string"},"name":{"type":"string"},"line":{"anyOf":[{"type":"string"},{"type":"null"}]},"shape":{"$ref":"BodyShape"},"around":{"anyOf":[{"type":"string"},{"type":"null"}]},"away":{"type":"number"},"size":{"type":"number"},"turns":{"type":"number"},"starts":{"type":"number"},"stretch":{"type":"number"},"nearest":{"type":"number"},"locked":{"anyOf":[{"type":"number"},{"type":"null"}]},"day":{"anyOf":[{"type":"array","prefixItems":[{"type":"number"},{"type":"number"}]},{"type":"null"}]},"light":{"type":"string"},"dark":{"type":"string"}},"required":["id","name","shape","away","size","turns","starts","stretch","nearest","light","dark"]},
  BodyShape: {"type":"string","enum":["sun","world","giant","moon"]},
  PlanetPage: {"type":"object","properties":{"beside":{"type":"array","items":{"$ref":"Beside"}},"star":{"type":"string"},"real":{"type":"string"},"bent":{"type":"string"},"wobble":{"anyOf":[{"type":"string"},{"type":"null"}]},"places":{"type":"array","items":{"$ref":"Seen"}},"unseen":{"type":"number"},"lives":{"type":"array","items":{"$ref":"Being"}},"look":{"type":"string"},"story":{"type":"string"},"question":{"type":"string"},"pieces":{"type":"array","items":{"$ref":"Piece"}},"overhead":{"anyOf":[{"type":"number"},{"type":"null"}]},"growing":{"type":"array","items":{"$ref":"Piece"}},"traces":{"type":"array","items":{"$ref":"Piece"}},"secrets":{"type":"array","items":{"$ref":"Piece"}}},"required":["beside","star","real","bent","places","unseen","lives","look","story","question","pieces","growing","traces","secrets"]},
  Beside: {"type":"object","properties":{"what":{"type":"string"},"here":{"type":"string"},"home":{"type":"string"}},"required":["what","here","home"]},
  Seen: {"type":"object","properties":{"id":{"type":"string"},"name":{"type":"string"},"line":{"type":"string"}},"required":["id","name","line"]},
  Being: {"type":"object","properties":{"kind":{"$ref":"BeingKind"},"step":{"type":"number"},"id":{"anyOf":[{"type":"string"},{"type":"null"}]},"name":{"anyOf":[{"type":"string"},{"type":"null"}]},"model":{"anyOf":[{"type":"string"},{"type":"null"}]},"says":{"anyOf":[{"type":"array","items":{"type":"string"}},{"type":"null"}]},"wobble":{"anyOf":[{"type":"string"},{"type":"null"}]},"needs":{"anyOf":[{"type":"array","items":{"$ref":"Need"}},{"type":"null"}]},"hint":{"anyOf":[{"type":"string"},{"type":"null"}]}},"required":["kind","step"]},
  BeingKind: {"type":"string","enum":["creature","plant","snake"]},
  Need: {"type":"object","properties":{"how":{"type":"string"},"id":{"anyOf":[{"type":"string"},{"type":"null"}]},"name":{"anyOf":[{"type":"string"},{"type":"null"}]},"back":{"anyOf":[{"type":"string"},{"type":"null"}]}},"required":["how"]},
  Piece: {"type":"object","properties":{"known":{"type":"boolean"},"id":{"anyOf":[{"type":"string"},{"type":"null"}]},"text":{"anyOf":[{"type":"string"},{"type":"null"}]},"wobble":{"anyOf":[{"type":"string"},{"type":"null"}]},"ending":{"anyOf":[{"type":"boolean"},{"type":"null"}]}},"required":["known"]},
  CampAct: {"type":"object","properties":{"act":{"type":"string"},"id":{"type":"string"}},"required":["act","id"]},
  Status: {"type":"object","properties":{"local":{"type":"boolean"},"collection":{"type":"array","items":{"$ref":"Snake"}},"snakes":{"anyOf":[{"type":"number"},{"type":"null"}]},"found":{"anyOf":[{"type":"array","items":{"type":"string"}},{"type":"null"}]},"records":{"anyOf":[{"type":"array","items":{"$ref":"Life"}},{"type":"null"}]},"clues":{"anyOf":[{"type":"array","items":{"type":"string"}},{"type":"null"}]},"offer":{"anyOf":[{"$ref":"Share"},{"type":"null"}]},"help":{"anyOf":[{"$ref":"Share"},{"type":"null"}]},"journal":{"anyOf":[{"$ref":"Progress"},{"type":"null"}]},"rankings":{"anyOf":[{"$ref":"Rankings"},{"type":"null"}]},"lastBite":{"anyOf":[{"$ref":"Biter"},{"type":"null"}]}},"required":["local","collection"]},
  Snake: {"type":"object","properties":{"id":{"type":"string"},"name":{"anyOf":[{"type":"string"},{"type":"null"}]},"account":{"anyOf":[{"type":"string"},{"type":"null"}]},"claimNumber":{"anyOf":[{"type":"number"},{"type":"null"}]},"badge":{"anyOf":[{"type":"string"},{"type":"null"}]},"bornAt":{"anyOf":[{"type":"number"},{"type":"null"}]},"claimedAt":{"anyOf":[{"type":"number"},{"type":"null"}]},"pictures":{"anyOf":[{"type":"array","items":{"type":"string"}},{"type":"null"}]},"birth":{"anyOf":[{"$ref":"Spot"},{"type":"null"}]},"stage":{"anyOf":[{"$ref":"Stage"},{"type":"null"}]},"ageDays":{"anyOf":[{"type":"number"},{"type":"null"}]},"lineage":{"anyOf":[{"type":"string"},{"type":"null"}]},"palette":{"anyOf":[{"type":"string"},{"type":"null"}]},"pattern":{"anyOf":[{"type":"string"},{"type":"null"}]},"markSeed":{"anyOf":[{"type":"number"},{"type":"null"}]},"rare":{"anyOf":[{"type":"string"},{"type":"null"}]},"contrast":{"anyOf":[{"type":"string"},{"type":"null"}]},"belly":{"anyOf":[{"type":"string"},{"type":"null"}]},"eye":{"anyOf":[{"type":"string"},{"type":"null"}]},"tailBand":{"anyOf":[{"type":"string"},{"type":"null"}]},"rattleCount":{"anyOf":[{"type":"number"},{"type":"null"}]},"build":{"anyOf":[{"type":"string"},{"type":"null"}]},"hue":{"anyOf":[{"type":"number"},{"type":"null"}]},"headMark":{"anyOf":[{"type":"string"},{"type":"null"}]},"homage":{"anyOf":[{"type":"string"},{"type":"null"}]},"temperament":{"anyOf":[{"type":"string"},{"type":"null"}]},"pupil":{"anyOf":[{"type":"string"},{"type":"null"}]},"birthplace":{"anyOf":[{"type":"string"},{"type":"null"}]},"fangs":{"anyOf":[{"type":"string"},{"type":"null"}]},"epic":{"anyOf":[{"type":"string"},{"type":"null"}]}},"required":["id"]},
  Spot: {"type":"object","properties":{"x":{"type":"number"},"z":{"type":"number"}},"required":["x","z"]},
  Life: {"type":"object","properties":{"id":{"type":"string"},"name":{"type":"string"},"bornAt":{"type":"number"},"bites":{"type":"number"},"stops":{"type":"number"},"hunts":{"type":"number"},"bonds":{"type":"number"},"trades":{"type":"number"},"best":{"anyOf":[{"type":"number"},{"type":"null"}]},"marks":{"type":"array","items":{"type":"string"}},"history":{"type":"array","items":{"$ref":"Note"}}},"required":["id","name","bornAt","bites","stops","hunts","bonds","trades","marks","history"]},
  Note: {"type":"object","properties":{"at":{"type":"number"},"label":{"type":"string"}},"required":["at","label"]},
  Share: {"type":"object","properties":{"hiker":{"type":"number"},"snake":{"type":"number"}},"required":["hiker","snake"]},
  Progress: {"type":"object","properties":{"total":{"type":"number"},"leads":{"type":"array","items":{"type":"string"}},"next":{"type":"number"}},"required":["total","leads","next"]},
  Rankings: {"type":"object","properties":{"run":{"type":"array","items":{"$ref":"Ranked"}},"hiker":{"type":"array","items":{"$ref":"Ranked"}},"snake":{"type":"array","items":{"$ref":"Ranked"}},"total":{"type":"array","items":{"$ref":"Ranked"}},"individual":{"type":"array","items":{"$ref":"RankedSnake"}}},"required":["run","hiker","snake","total","individual"]},
  Ranked: {"type":"object","properties":{"name":{"type":"string"},"points":{"type":"number"},"self":{"type":"boolean"}},"required":["name","points","self"]},
  RankedSnake: {"type":"object","properties":{"id":{"type":"string"},"name":{"type":"string"},"points":{"type":"number"},"place":{"type":"number"},"self":{"type":"boolean"},"life":{"anyOf":[{"$ref":"Life"},{"type":"null"}]}},"required":["id","name","points","place","self"]},
  Biter: {"type":"object","properties":{"owner":{"anyOf":[{"type":"string"},{"type":"null"}]},"snake":{"$ref":"SnakeProfile"}},"required":["snake"]},
  SnakeStory: {"type":"object","properties":{"id":{"type":"string"},"worlds":{"type":"array","items":{"$ref":"Visited"}},"lines":{"type":"array","items":{"$ref":"StoryLine"}},"wobble":{"type":"string"}},"required":["id","worlds","lines","wobble"]},
  Visited: {"type":"object","properties":{"id":{"type":"string"},"name":{"type":"string"},"visits":{"type":"number"},"pale":{"type":"number"},"dark":{"type":"number"},"changed":{"type":"string"}},"required":["id","name","visits","pale","dark","changed"]},
  StoryLine: {"type":"object","properties":{"at":{"anyOf":[{"type":"number"},{"type":"null"}]},"text":{"type":"string"}},"required":["text"]},
  Leaders: {"type":"object","properties":{"hikers":{"type":"array","items":{"$ref":"Leader"}},"snakes":{"type":"array","items":{"$ref":"Leader"}},"you":{"$ref":"Points"}},"required":["hikers","snakes","you"]},
  Leader: {"type":"object","properties":{"name":{"type":"string"},"points":{"type":"integer"},"mine":{"type":"boolean"}},"required":["name","points","mine"]},
  Points: {"type":"object","properties":{"hiker":{"type":"integer"},"snake":{"type":"integer"}},"required":["hiker","snake"]},
  Home: {"type":"object","properties":{"things":{"type":"array","items":{"$ref":"Things"}},"scenes":{"type":"array","items":{"$ref":"SceneLaid"}}},"required":["things","scenes"]},
  Things: {"type":"object","properties":{"kind":{"type":"string"},"at":{"type":"array","items":{"type":"array","prefixItems":[{"type":"number"},{"type":"number"},{"type":"number"},{"type":"number"},{"type":"number"}]}}},"required":["kind","at"]},
  SceneLaid: {"type":"object","properties":{"id":{"type":"string"},"steps":{"type":"array","items":{"type":"array","prefixItems":[{"type":"string"},{"type":"number"}]}}},"required":["id","steps"]},
  Realm: {"type":"object","properties":{"id":{"type":"string"},"name":{"type":"string"},"ground":{"type":"array","items":{"type":"number"}},"year":{"type":"number"},"camp":{"$ref":"Spot"},"breathes":{"type":"boolean"},"loops":{"anyOf":[{"type":"number"},{"type":"null"}]},"round":{"anyOf":[{"type":"number"},{"type":"null"}]},"trails":{"type":"array","items":{"type":"array","prefixItems":[{"type":"number"},{"type":"number"},{"type":"number"},{"type":"number"}]}},"rings":{"type":"array","items":{"type":"array","prefixItems":[{"type":"number"},{"type":"number"}]}},"cold":{"type":"array","items":{"type":"array","prefixItems":[{"type":"number"},{"type":"number"}]}},"sources":{"type":"array","items":{"type":"array","prefixItems":[{"type":"number"},{"type":"number"}]}},"places":{"type":"array","items":{"$ref":"PlaceSeen"}},"creatures":{"type":"array","items":{"type":"string"}},"rides":{"type":"array","items":{"$ref":"Ride"}},"scenes":{"type":"array","items":{"$ref":"SceneLaid"}},"gravity":{"type":"number"},"loft":{"anyOf":[{"$ref":"Loft"},{"type":"null"}]},"things":{"type":"array","items":{"$ref":"Things"}},"ledges":{"type":"array","items":{"$ref":"Ledge"}}},"required":["id","name","ground","year","camp","breathes","trails","rings","cold","sources","places","creatures","rides","scenes","gravity","things","ledges"]},
  PlaceSeen: {"type":"object","properties":{"id":{"type":"string"},"name":{"type":"string"},"at":{"$ref":"Spot"},"range":{"type":"number"}},"required":["id","name","at","range"]},
  Ride: {"type":"object","properties":{"which":{"type":"number"},"says":{"type":"string"},"places":{"type":"array","items":{"type":"array","prefixItems":[{"type":"number"},{"type":"number"}]}},"hangs":{"type":"boolean"},"follows":{"type":"boolean"},"way":{"type":"array","items":{"type":"array","prefixItems":[{"type":"number"},{"type":"number"},{"type":"number"}]}},"gives":{"type":"array","items":{"type":"string"}}},"required":["which","says","places","hangs","follows","way","gives"]},
  Loft: {"type":"object","properties":{"columns":{"type":"array","items":{"type":"array","prefixItems":[{"type":"number"},{"type":"number"},{"type":"number"},{"type":"number"}]}},"launches":{"type":"array","items":{"$ref":"Branch"}},"perches":{"type":"array","items":{"$ref":"Branch"}},"leaves":{"type":"array","items":{"type":"array","prefixItems":[{"type":"number"},{"type":"number"}]}}},"required":["columns","launches","perches","leaves"]},
  Branch: {"type":"object","properties":{"foot":{"$ref":"Spot"},"tip":{"$ref":"Spot"},"up":{"type":"number"},"wind":{"type":"boolean"}},"required":["foot","tip","up","wind"]},
  Ledge: {"type":"object","properties":{"id":{"type":"string"},"name":{"type":"string"},"foot":{"$ref":"Spot"},"shelf":{"$ref":"Spot"},"wide":{"type":"number"},"high":{"type":"number"}},"required":["id","name","foot","shelf","wide","high"]},
  SwapAct: {"type":"object","properties":{"action":{"type":"string"},"id":{"anyOf":[{"type":"string"},{"type":"null"}]},"code":{"anyOf":[{"type":"string"},{"type":"null"}]},"want":{"anyOf":[{"type":"string"},{"type":"null"}]}},"required":["action"]},
  Swapped: {"type":"object","properties":{"offer":{"anyOf":[{"$ref":"Offer"},{"type":"null"}]},"complete":{"anyOf":[{"type":"boolean"},{"type":"null"}]},"received":{"anyOf":[{"type":"string"},{"type":"null"}]}},"required":[]},
  Offer: {"type":"object","properties":{"error":{"anyOf":[{"type":"string"},{"type":"null"}]},"code":{"anyOf":[{"type":"string"},{"type":"null"}]},"expires":{"anyOf":[{"type":"number"},{"type":"null"}]},"mine":{"anyOf":[{"type":"boolean"},{"type":"null"}]},"outgoing":{"anyOf":[{"type":"string"},{"type":"null"}]},"incoming":{"anyOf":[{"$ref":"Life"},{"type":"null"}]}},"required":[]},
  Proofs: {"type":"object","properties":{"commitments":{"type":"array","items":{"type":"string"}},"reveals":{"type":"array","items":{"$ref":"Proof"}}},"required":["commitments","reveals"]},
  Proof: {"type":"object","properties":{"version":{"type":"integer"},"id":{"type":"string"},"seed":{"type":"string"},"x":{"type":"number"},"z":{"type":"number"},"commitment":{"type":"string"}},"required":["version","id","seed","x","z","commitment"]},
  ToTrail: {"anyOf":[{"$ref":"Join"},{"type":"object","properties":{"type":{"type":"string","enum":["heartbeat"]}},"required":["type"]},{"$ref":"Present"},{"type":"object","properties":{"type":{"type":"string","enum":["depart"]}},"required":["type"]},{"$ref":"Move"},{"$ref":"Strike"},{"$ref":"Fish"},{"$ref":"Train"},{"$ref":"Equip"},{"$ref":"Claim"},{"$ref":"Bond"},{"type":"object","properties":{"type":{"type":"string","enum":["cancelBond"]}},"required":["type"]},{"$ref":"Ascend"},{"type":"object","properties":{"type":{"type":"string","enum":["descend"]}},"required":["type"]},{"type":"object","properties":{"type":{"type":"string","enum":["cover"]}},"required":["type"]},{"type":"object","properties":{"type":{"type":"string","enum":["crouch"]}},"required":["type"]},{"type":"object","properties":{"type":{"type":"string","enum":["jump"]}},"required":["type"]},{"type":"object","properties":{"type":{"type":"string","enum":["climb"]}},"required":["type"]},{"type":"object","properties":{"type":{"type":"string","enum":["rattle"]}},"required":["type"]},{"type":"object","properties":{"type":{"type":"string","enum":["hide"]}},"required":["type"]},{"type":"object","properties":{"type":{"type":"string","enum":["coil"]}},"required":["type"]},{"type":"object","properties":{"type":{"type":"string","enum":["hunt"]}},"required":["type"]},{"type":"object","properties":{"type":{"type":"string","enum":["pick"]}},"required":["type"]},{"type":"object","properties":{"type":{"type":"string","enum":["shaft"]}},"required":["type"]},{"type":"object","properties":{"type":{"type":"string","enum":["torch"]}},"required":["type"]},{"type":"object","properties":{"type":{"type":"string","enum":["mine"]}},"required":["type"]},{"type":"object","properties":{"type":{"type":"string","enum":["staff"]}},"required":["type"]},{"type":"object","properties":{"type":{"type":"string","enum":["sweep"]}},"required":["type"]},{"type":"object","properties":{"type":{"type":"string","enum":["kin"]}},"required":["type"]},{"type":"object","properties":{"type":{"type":"string","enum":["finish"]}},"required":["type"]},{"type":"object","properties":{"type":{"type":"string","enum":["players"]}},"required":["type"]},{"$ref":"Morph"},{"$ref":"Say"},{"$ref":"Through"},{"$ref":"Packing"},{"$ref":"Leaving2"},{"type":"object","properties":{"type":{"type":"string","enum":["awake"]}},"required":["type"]},{"$ref":"Tie"},{"$ref":"Act"},{"$ref":"Treat"},{"$ref":"Brew"},{"$ref":"Brew2"},{"$ref":"Take"},{"$ref":"Play"},{"$ref":"Play2"},{"$ref":"Fly"},{"$ref":"MoveClock"},{"$ref":"StandAt"},{"$ref":"Begin"},{"$ref":"Reading"},{"$ref":"Meeting"},{"$ref":"Looking"}]},
  Join: {"type":"object","properties":{"type":{"type":"string","enum":["join"]},"name":{"type":"string"},"role":{"$ref":"Role"},"start":{"type":"number"},"snakeId":{"type":"string"},"page":{"type":"string"},"turn":{"type":"number"},"asked":{"type":"number"}},"required":["type","name","role","start","snakeId","page","turn","asked"]},
  Present: {"type":"object","properties":{"type":{"type":"string","enum":["here"]},"drawn":{"type":"boolean"}},"required":["type","drawn"]},
  Move: {"type":"object","properties":{"type":{"type":"string","enum":["move"]},"x":{"type":"number"},"z":{"type":"number"},"sprint":{"anyOf":[{"type":"boolean"},{"type":"null"}]}},"required":["type","x","z"]},
  Strike: {"type":"object","properties":{"type":{"type":"string","enum":["jumpBite"]},"dx":{"type":"number"},"dz":{"type":"number"}},"required":["type","dx","dz"]},
  Fish: {"type":"object","properties":{"type":{"type":"string","enum":["fish"]},"job":{"type":"string"},"dx":{"anyOf":[{"type":"number"},{"type":"null"}]},"dz":{"anyOf":[{"type":"number"},{"type":"null"}]}},"required":["type","job"]},
  Train: {"type":"object","properties":{"type":{"type":"string","enum":["trainer"]},"mode":{"type":"string"},"pace":{"type":"number"},"yaw":{"type":"number"}},"required":["type","mode","pace","yaw"]},
  Equip: {"type":"object","properties":{"type":{"type":"string","enum":["equip"]},"item":{"type":"string"}},"required":["type","item"]},
  Claim: {"type":"object","properties":{"type":{"type":"string","enum":["claim"]},"kind":{"type":"string"},"id":{"anyOf":[{"type":"string"},{"type":"null"}]}},"required":["type","kind"]},
  Bond: {"type":"object","properties":{"type":{"type":"string","enum":["bond"]},"id":{"type":"string"}},"required":["type","id"]},
  Ascend: {"type":"object","properties":{"type":{"type":"string","enum":["ascend"]},"exit":{"type":"number"}},"required":["type","exit"]},
  Morph: {"type":"object","properties":{"type":{"type":"string","enum":["morph"]},"role":{"$ref":"Role"},"snakeId":{"type":"string"}},"required":["type","role","snakeId"]},
  Say: {"type":"object","properties":{"type":{"type":"string","enum":["say"]},"phrase":{"type":"string"}},"required":["type","phrase"]},
  Through: {"type":"object","properties":{"type":{"type":"string","enum":["ring"]},"to":{"type":"string"}},"required":["type","to"]},
  Packing: {"type":"object","properties":{"type":{"type":"string","enum":["outfit"]},"to":{"type":"string"},"pack":{"anyOf":[{"type":"array","items":{"type":"string"}},{"type":"null"}]}},"required":["type","to"]},
  Leaving2: {"type":"object","properties":{"type":{"type":"string","enum":["setOut"]},"to":{"type":"string"},"pack":{"type":"array","items":{"type":"string"}},"alone":{"anyOf":[{"type":"boolean"},{"type":"null"}]}},"required":["type","to","pack"]},
  Tie: {"type":"object","properties":{"type":{"type":"string","enum":["tie"]},"whom":{"type":"string"}},"required":["type","whom"]},
  Act: {"type":"object","properties":{"type":{"type":"string","enum":["act"]},"id":{"type":"string"}},"required":["type","id"]},
  Treat: {"type":"object","properties":{"type":{"type":"string","enum":["treat"]},"what":{"type":"string"},"whom":{"type":"string"}},"required":["type","what","whom"]},
  Brew: {"type":"object","properties":{"type":{"type":"string","enum":["brew"]},"what":{"type":"string"}},"required":["type","what"]},
  Brew2: {"type":"object","properties":{"type":{"type":"string","enum":["leave"]},"what":{"type":"string"}},"required":["type","what"]},
  Take: {"type":"object","properties":{"type":{"type":"string","enum":["take"]},"id":{"type":"number"}},"required":["type","id"]},
  Play: {"type":"object","properties":{"type":{"type":"string","enum":["gear"]},"what":{"type":"string"},"value":{"type":"number"}},"required":["type","what","value"]},
  Play2: {"type":"object","properties":{"type":{"type":"string","enum":["play"]},"what":{"type":"string"},"value":{"type":"number"}},"required":["type","what","value"]},
  Fly: {"type":"object","properties":{"type":{"type":"string","enum":["fly"]},"lean":{"type":"number"},"pull":{"type":"number"}},"required":["type","lean","pull"]},
  MoveClock: {"type":"object","properties":{"type":{"type":"string","enum":["clock"]},"world":{"type":"string"},"phase":{"type":"number"}},"required":["type","world","phase"]},
  StandAt: {"type":"object","properties":{"type":{"type":"string","enum":["stand"]},"x":{"type":"number"},"z":{"type":"number"}},"required":["type","x","z"]},
  Begin: {"type":"object","properties":{"type":{"type":"string","enum":["omen"]},"kind":{"$ref":"OmenKind"}},"required":["type","kind"]},
  OmenKind: {"type":"string","enum":["starfall","stag","thunder","rush","sails","seeds","spring","hum","letters","lamps","restart"]},
  Reading: {"type":"object","properties":{"type":{"type":"string","enum":["read"]},"tips":{"type":"array","items":{"type":"string"}}},"required":["type","tips"]},
  Meeting: {"type":"object","properties":{"type":{"type":"string","enum":["met"]},"parts":{"type":"array","items":{"type":"string"}}},"required":["type","parts"]},
  Looking: {"type":"object","properties":{"type":{"type":"string","enum":["look"]},"what":{"type":"string"}},"required":["type","what"]},
  ToPlayer: {"anyOf":[{"$ref":"Welcome"},{"$ref":"View"},{"$ref":"Refusal"},{"type":"object","properties":{"type":{"type":"string","enum":["full"]}},"required":["type"]},{"$ref":"Notice"},{"$ref":"Struck"},{"$ref":"Warning"},{"$ref":"Gift"},{"$ref":"Gain"},{"$ref":"Found"},{"$ref":"Banked"},{"$ref":"ContractDone"},{"$ref":"FeatDone"},{"$ref":"Mastery"},{"$ref":"RankUp"},{"$ref":"SetDone"},{"$ref":"Tasks"},{"$ref":"OmenBegins"},{"$ref":"OmenOver"},{"$ref":"Players"},{"$ref":"Biter2"},{"$ref":"Tale"},{"$ref":"Tip"},{"$ref":"NewHere"},{"$ref":"Name"},{"$ref":"Vial"},{"$ref":"Clock"},{"type":"object","properties":{"type":{"type":"string","enum":["heard"]}},"required":["type"]},{"$ref":"Lasting"},{"$ref":"FarVoice"},{"$ref":"Outfit"},{"$ref":"Noise"}]},
  Welcome: {"type":"object","properties":{"type":{"type":"string","enum":["welcome"]},"id":{"type":"string"},"now":{"type":"number"},"sight":{"type":"number"},"cabinDrill":{"type":"boolean"}},"required":["type","id","now","sight","cabinDrill"]},
  View: {"type":"object","properties":{"type":{"type":"string","enum":["view"]},"you":{"$ref":"You"},"sky":{"anyOf":[{"type":"number"},{"type":"null"}]},"omen":{"anyOf":[{"$ref":"Omen"},{"type":"null"}]},"playing":{"$ref":"Playing"},"dust":{"type":"array","items":{"type":"string"}},"canFork":{"type":"boolean"},"canFling":{"type":"boolean"},"canLatch":{"type":"boolean"},"fish":{"type":"array","items":{"$ref":"FishSeen"}},"signal":{"anyOf":[{"$ref":"Signal"},{"type":"null"}]},"tracks":{"type":"array","items":{"$ref":"Track"}},"trainer":{"anyOf":[{"$ref":"TrainerSeen"},{"type":"null"}]},"hikers":{"type":"array","items":{"$ref":"Hiker"}},"nearOnly":{"anyOf":[{"type":"boolean"},{"type":"null"}]},"snakes":{"type":"array","items":{"$ref":"SnakeSeen"}},"newborns":{"type":"array","items":{"$ref":"NewbornSeen"}},"gems":{"type":"array","items":{"$ref":"Gem"}},"food":{"type":"array","items":{"$ref":"Food"}}},"required":["type","you","playing","dust","canFork","canFling","canLatch","fish","tracks","hikers","snakes","newborns","gems","food"]},
  You: {"type":"object","properties":{"id":{"type":"string"},"name":{"type":"string"},"role":{"$ref":"Role"},"morphedAt":{"anyOf":[{"type":"number"},{"type":"null"}]},"morphUntil":{"anyOf":[{"type":"number"},{"type":"null"}]},"x":{"type":"number"},"z":{"type":"number"},"facingX":{"type":"number"},"facingZ":{"type":"number"},"stance":{"$ref":"Stance"},"water":{"anyOf":[{"$ref":"Water"},{"type":"null"}]},"jumping":{"type":"boolean"},"jumpUntil":{"type":"number"},"up":{"anyOf":[{"type":"number"},{"type":"null"}]},"aloft":{"anyOf":[{"type":"boolean"},{"type":"null"}]},"along":{"anyOf":[{"$ref":"Along"},{"type":"null"}]},"hose":{"anyOf":[{"$ref":"Hose"},{"type":"null"}]},"flight":{"anyOf":[{"$ref":"Flight"},{"type":"null"}]},"rolledAt":{"anyOf":[{"type":"number"},{"type":"null"}]},"climbing":{"type":"boolean"},"leaf":{"anyOf":[{"type":"boolean"},{"type":"null"}]},"climbed":{"anyOf":[{"type":"number"},{"type":"null"}]},"bites":{"type":"number"},"fallAge":{"anyOf":[{"type":"number"},{"type":"null"}]},"stagger":{"anyOf":[{"$ref":"Stagger"},{"type":"null"}]},"bitten":{"anyOf":[{"$ref":"Bitten"},{"type":"null"}]},"healed":{"anyOf":[{"type":"number"},{"type":"null"}]},"score":{"type":"number"},"total":{"type":"number"},"scoreSaved":{"anyOf":[{"type":"boolean"},{"type":"null"}]},"bonus":{"type":"number"},"help":{"type":"number"},"claimPoints":{"anyOf":[{"type":"number"},{"type":"null"}]},"biteCredits":{"anyOf":[{"type":"number"},{"type":"null"}]},"honors":{"anyOf":[{"type":"array","items":{"type":"string"}},{"type":"null"}]},"journal":{"anyOf":[{"$ref":"Progress"},{"type":"null"}]},"look":{"anyOf":[{"$ref":"Look"},{"type":"null"}]},"snake":{"anyOf":[{"$ref":"Snake"},{"type":"null"}]},"kit":{"anyOf":[{"$ref":"Kit"},{"type":"null"}]},"line":{"anyOf":[{"$ref":"Line"},{"type":"null"}]},"cellar":{"anyOf":[{"$ref":"Cellar"},{"type":"null"}]},"stowed":{"anyOf":[{"type":"boolean"},{"type":"null"}]},"says":{"anyOf":[{"$ref":"Said"},{"type":"null"}]},"cabinDrill":{"type":"boolean"},"drill":{"type":"boolean"},"carrying":{"anyOf":[{"type":"string"},{"type":"null"}]},"load":{"anyOf":[{"type":"string"},{"type":"null"}]},"carriedBy":{"anyOf":[{"type":"string"},{"type":"null"}]},"flashAt":{"anyOf":[{"type":"number"},{"type":"null"}]},"sweepUntil":{"anyOf":[{"type":"number"},{"type":"null"}]},"staffUntil":{"anyOf":[{"type":"number"},{"type":"null"}]},"stunUntil":{"anyOf":[{"type":"number"},{"type":"null"}]},"attempted":{"anyOf":[{"type":"boolean"},{"type":"null"}]},"boostUntil":{"anyOf":[{"type":"number"},{"type":"null"}]},"recoverUntil":{"anyOf":[{"type":"number"},{"type":"null"}]},"uncoilUntil":{"anyOf":[{"type":"number"},{"type":"null"}]},"safeUntil":{"anyOf":[{"type":"number"},{"type":"null"}]},"held":{"anyOf":[{"type":"boolean"},{"type":"null"}]},"wild":{"anyOf":[{"type":"boolean"},{"type":"null"}]},"spawnUntil":{"type":"number"},"cooldownMs":{"type":"number"},"stamina":{"anyOf":[{"$ref":"Stamina"},{"type":"null"}]},"bond":{"anyOf":[{"$ref":"Bonding"},{"type":"null"}]},"latched":{"type":"boolean"},"hidden":{"anyOf":[{"type":"boolean"},{"type":"null"}]},"hollow":{"anyOf":[{"$ref":"Spot"},{"type":"null"}]},"passageUntil":{"anyOf":[{"type":"number"},{"type":"null"}]},"nextPassage":{"anyOf":[{"type":"number"},{"type":"null"}]},"pick":{"type":"boolean"},"torch":{"type":"boolean"},"lit":{"type":"boolean"},"miningUntil":{"type":"number"},"strikes":{"type":"object","additionalProperties":{"type":"number"}},"collected":{"type":"array","items":{"type":"string"}},"nestEdge":{"type":"boolean"},"claimedId":{"anyOf":[{"type":"string"},{"type":"null"}]},"claimedForm":{"anyOf":[{"type":"string"},{"type":"null"}]},"firstForm":{"anyOf":[{"type":"boolean"},{"type":"null"}]},"guide":{"$ref":"Guide"},"legend":{"anyOf":[{"$ref":"Standing"},{"type":"null"}]},"flair":{"anyOf":[{"$ref":"Flair"},{"type":"null"}]},"ring":{"anyOf":[{"type":"array","items":{"$ref":"Door"}},{"type":"null"}]},"company":{"anyOf":[{"$ref":"Company"},{"type":"null"}]},"offers":{"anyOf":[{"type":"array","items":{"$ref":"Ropemate"}},{"type":"null"}]},"parcels":{"anyOf":[{"type":"array","items":{"$ref":"Parcel"}},{"type":"null"}]},"leaves":{"anyOf":[{"type":"array","items":{"$ref":"Leavable"}},{"type":"null"}]},"adrift":{"anyOf":[{"type":"array","items":{"$ref":"Adrift"}},{"type":"null"}]},"chance":{"anyOf":[{"$ref":"Chance"},{"type":"null"}]},"health":{"anyOf":[{"$ref":"Health"},{"type":"null"}]},"cupped":{"anyOf":[{"$ref":"Cupped"},{"type":"null"}]},"handy":{"anyOf":[{"type":"array","items":{"$ref":"Doable"}},{"type":"null"}]},"gear":{"anyOf":[{"type":"array","items":{"$ref":"Carried"}},{"type":"null"}]},"sprout":{"anyOf":[{"$ref":"Sprout"},{"type":"null"}]},"climb":{"anyOf":[{"$ref":"Climb"},{"type":"null"}]},"heavedAt":{"anyOf":[{"type":"number"},{"type":"null"}]},"slipped":{"anyOf":[{"$ref":"Slipped"},{"type":"null"}]},"carved":{"anyOf":[{"type":"boolean"},{"type":"null"}]},"there":{"anyOf":[{"$ref":"There"},{"type":"null"}]},"home":{"anyOf":[{"$ref":"HomeNow"},{"type":"null"}]},"atFinish":{"type":"boolean"},"finished":{"type":"boolean"},"clean":{"type":"boolean"}},"required":["id","name","role","x","z","facingX","facingZ","stance","jumping","jumpUntil","climbing","bites","score","total","bonus","help","cabinDrill","drill","spawnUntil","cooldownMs","latched","pick","torch","lit","miningUntil","strikes","collected","nestEdge","guide","atFinish","finished","clean"]},
  Stance: {"type":"string","enum":["stand","crouch","coil","crawl"]},
  Water: {"type":"string","enum":["wade","swim"]},
  Along: {"type":"object","properties":{"ride":{"type":"number"},"place":{"type":"number"},"nearer":{"type":"boolean"}},"required":["ride","place","nearer"]},
  Hose: {"type":"object","properties":{"to":{"type":"string"},"gives":{"type":"boolean"}},"required":["to","gives"]},
  Flight: {"type":"object","properties":{"wing":{"type":"string"},"high":{"type":"number"},"way":{"type":"number"},"turning":{"type":"number"},"ahead":{"type":"number"},"climb":{"type":"number"}},"required":["wing","high","way","turning","ahead","climb"]},
  Stagger: {"type":"object","properties":{"at":{"type":"number"},"duration":{"type":"number"},"side":{"type":"number"},"force":{"type":"number"}},"required":["at","duration","side","force"]},
  Bitten: {"type":"object","properties":{"by":{"type":"string"},"at":{"type":"number"}},"required":["by","at"]},
  Kit: {"type":"object","properties":{"hand":{"type":"string"},"cuts":{"type":"number"},"tools":{"type":"boolean"},"flax":{"type":"boolean"},"rod":{"type":"boolean"},"busy":{"type":"number"},"fedUntil":{"type":"number"},"twine":{"anyOf":[{"type":"boolean"},{"type":"null"}]},"job":{"anyOf":[{"type":"string"},{"type":"null"}]},"target":{"anyOf":[{"$ref":"Spot"},{"type":"null"}]},"willow":{"anyOf":[{"$ref":"Spot"},{"type":"null"}]},"flaxAt":{"anyOf":[{"$ref":"Spot"},{"type":"null"}]},"meal":{"anyOf":[{"$ref":"Meal"},{"type":"null"}]},"species":{"anyOf":[{"$ref":"Species"},{"type":"null"}]},"cooking":{"anyOf":[{"type":"number"},{"type":"null"}]},"troutUsed":{"anyOf":[{"type":"boolean"},{"type":"null"}]},"doseUsed":{"anyOf":[{"type":"boolean"},{"type":"null"}]},"doseReady":{"anyOf":[{"type":"boolean"},{"type":"null"}]}},"required":["hand","cuts","tools","flax","rod","busy","fedUntil"]},
  Meal: {"type":"string","enum":["raw","cooked"]},
  Species: {"type":"string","enum":["trout","salmon"]},
  Line: {"type":"object","properties":{"x":{"type":"number"},"z":{"type":"number"},"age":{"type":"number"},"tug":{"type":"number"},"reel":{"anyOf":[{"type":"number"},{"type":"null"}]}},"required":["x","z","age","tug"]},
  Cellar: {"type":"object","properties":{"home":{"type":"number"},"x":{"type":"number"},"z":{"type":"number"}},"required":["home","x","z"]},
  Said: {"type":"object","properties":{"text":{"type":"string"},"at":{"type":"number"},"does":{"anyOf":[{"$ref":"Gesture"},{"type":"null"}]}},"required":["text","at"]},
  Gesture: {"type":"string","enum":["hat"]},
  Stamina: {"type":"object","properties":{"ms":{"type":"number"},"locked":{"type":"boolean"},"running":{"type":"boolean"}},"required":["ms","locked","running"]},
  Bonding: {"type":"object","properties":{"id":{"type":"string"},"ms":{"type":"number"},"duration":{"type":"number"}},"required":["id","ms","duration"]},
  Guide: {"type":"object","properties":{"owned":{"type":"array","items":{"type":"string"}},"earned":{"type":"array","items":{"type":"string"}},"clues":{"type":"array","items":{"type":"string"}},"hints":{"type":"object","additionalProperties":{"$ref":"Hint"}},"pressure":{"type":"number"}},"required":["owned","earned","clues","hints","pressure"]},
  Hint: {"type":"object","properties":{"habitat":{"anyOf":[{"type":"string"},{"type":"null"}]},"hint":{"anyOf":[{"type":"string"},{"type":"null"}]},"pattern":{"type":"string"}},"required":["pattern"]},
  Standing: {"type":"object","properties":{"rank":{"type":"number"},"title":{"type":"string"},"into":{"type":"number"},"cost":{"type":"number"},"amber":{"type":"number"},"nerve":{"type":"number"},"satchel":{"type":"array","items":{"type":"number"}},"carried":{"anyOf":[{"type":"array","items":{"$ref":"Held"}},{"type":"null"}]},"room":{"type":"number"},"bank":{"type":"string"},"glints":{"type":"array","items":{"type":"array","prefixItems":[{"type":"number"},{"type":"number"},{"type":"number"},{"type":"number"},{"type":"string"}]}},"pack":{"type":"array","items":{"type":"string"}},"bundle":{"type":"array","items":{"type":"string"}},"stove":{"anyOf":[{"type":"array","items":{"$ref":"ForThePot"}},{"type":"null"}]},"seeds":{"anyOf":[{"type":"array","items":{"type":"string"}},{"type":"null"}]}},"required":["rank","title","into","cost","amber","nerve","satchel","room","bank","glints","pack","bundle"]},
  ForThePot: {"type":"object","properties":{"id":{"type":"string"},"name":{"type":"string"}},"required":["id","name"]},
  Flair: {"type":"object","properties":{"rank":{"type":"number"},"title":{"type":"string"},"trail":{"type":"string"},"pet":{"type":"string"},"mastery":{"anyOf":[{"type":"number"},{"type":"null"}]}},"required":["rank","title","trail","pet"]},
  Door: {"type":"object","properties":{"to":{"type":"string"},"name":{"type":"string"},"open":{"type":"boolean"},"here":{"type":"number"},"kit":{"anyOf":[{"type":"boolean"},{"type":"null"}]},"alone":{"anyOf":[{"type":"boolean"},{"type":"null"}]}},"required":["to","name","open","here"]},
  Company: {"type":"object","properties":{"id":{"type":"string"},"name":{"type":"string"},"part":{"$ref":"Part"},"tied":{"type":"boolean"},"at":{"anyOf":[{"$ref":"Spot"},{"type":"null"}]}},"required":["id","name","part","tied"]},
  Part: {"type":"string","enum":["guide","guest"]},
  Ropemate: {"type":"object","properties":{"id":{"type":"string"},"name":{"type":"string"},"part":{"$ref":"Part"},"taken":{"type":"boolean"}},"required":["id","name","part","taken"]},
  Parcel: {"type":"object","properties":{"id":{"type":"number"},"x":{"type":"number"},"z":{"type":"number"},"what":{"type":"string"},"name":{"type":"string"},"own":{"type":"boolean"},"days":{"type":"number"}},"required":["id","x","z","what","name","own","days"]},
  Leavable: {"type":"object","properties":{"what":{"type":"string"},"open":{"type":"boolean"},"words":{"type":"string"},"choices":{"type":"array","items":{"type":"string"}}},"required":["what","open","words","choices"]},
  Adrift: {"type":"object","properties":{"id":{"type":"number"},"from":{"$ref":"Spot"},"to":{"$ref":"Spot"},"age":{"type":"number"},"lasts":{"type":"number"},"look":{"anyOf":[{"type":"string"},{"type":"null"}]}},"required":["id","from","to","age","lasts"]},
  Chance: {"type":"object","properties":{"id":{"type":"string"},"act":{"type":"string"},"done":{"anyOf":[{"type":"number"},{"type":"null"}]}},"required":["id","act"]},
  Health: {"type":"object","properties":{"ails":{"type":"array","items":{"$ref":"Ail"}},"worn":{"type":"array","items":{"type":"string"}},"coughedAt":{"anyOf":[{"type":"number"},{"type":"null"}]},"care":{"anyOf":[{"$ref":"Care"},{"type":"null"}]},"sip":{"anyOf":[{"$ref":"Sip"},{"type":"null"}]},"hat":{"anyOf":[{"type":"boolean"},{"type":"null"}]}},"required":["ails","worn"]},
  Ail: {"type":"object","properties":{"kind":{"$ref":"Trouble"},"left":{"type":"number"},"eased":{"anyOf":[{"type":"string"},{"type":"null"}]}},"required":["kind","left"]},
  Trouble: {"type":"string","enum":["bite","burn","chill","cough"]},
  Care: {"type":"object","properties":{"what":{"type":"string"},"whom":{"type":"string"},"since":{"type":"number"},"until":{"type":"number"}},"required":["what","whom","since","until"]},
  Sip: {"type":"object","properties":{"id":{"type":"string"},"at":{"type":"number"}},"required":["id","at"]},
  Cupped: {"type":"object","properties":{"from":{"$ref":"From"},"x":{"type":"number"},"z":{"type":"number"},"at":{"type":"number"}},"required":["from","x","z","at"]},
  From: {"type":"string","enum":["bell","pool","mug"]},
  Doable: {"type":"object","properties":{"what":{"type":"string"},"value":{"type":"number"},"words":{"type":"string"}},"required":["what","value","words"]},
  Carried: {"type":"object","properties":{"id":{"type":"string"},"look":{"anyOf":[{"type":"string"},{"type":"null"}]},"much":{"anyOf":[{"type":"number"},{"type":"null"}]},"on":{"anyOf":[{"type":"boolean"},{"type":"null"}]},"pull":{"anyOf":[{"type":"number"},{"type":"null"}]},"holds":{"anyOf":[{"type":"array","items":{"type":"string"}},{"type":"null"}]}},"required":["id"]},
  Sprout: {"type":"object","properties":{"from":{"type":"string"},"out":{"anyOf":[{"type":"boolean"},{"type":"null"}]},"x":{"anyOf":[{"type":"number"},{"type":"null"}]},"z":{"anyOf":[{"type":"number"},{"type":"null"}]}},"required":["from"]},
  Climb: {"type":"object","properties":{"ledge":{"type":"string"},"how":{"anyOf":[{"type":"string"},{"type":"null"}]},"throws":{"anyOf":[{"type":"boolean"},{"type":"null"}]}},"required":["ledge"]},
  Slipped: {"type":"object","properties":{"id":{"type":"string"},"at":{"type":"number"}},"required":["id","at"]},
  There: {"type":"object","properties":{"id":{"type":"string"},"phase":{"type":"number"},"dials":{"type":"array","items":{"type":"number"}},"creatures":{"type":"array","items":{"type":"array","prefixItems":[{"type":"number"},{"type":"number"},{"type":"number"}]}},"full":{"type":"array","items":{"type":"number"}},"scenes":{"type":"array","items":{"$ref":"Scene"}},"known":{"type":"array","items":{"type":"string"}},"found":{"type":"array","items":{"type":"string"}},"marks":{"type":"array","items":{"$ref":"Mark"}},"acts":{"type":"array","items":{"$ref":"Doable"}},"ropes":{"type":"array","items":{"$ref":"Rope"}},"caches":{"type":"array","items":{"$ref":"Cache"}},"wind":{"type":"array","prefixItems":[{"type":"number"},{"type":"number"}]},"signed":{"anyOf":[{"type":"string"},{"type":"null"}]},"plates":{"anyOf":[{"type":"array","items":{"type":"string"}},{"type":"null"}]},"haven":{"type":"boolean"},"fallen":{"anyOf":[{"$ref":"Spot"},{"type":"null"}]},"gauge":{"anyOf":[{"$ref":"Gauge"},{"type":"null"}]}},"required":["id","phase","dials","creatures","full","scenes","known","found","marks","acts","ropes","caches","wind","haven"]},
  Scene: {"type":"object","properties":{"id":{"type":"string"},"x":{"type":"number"},"z":{"type":"number"},"age":{"type":"number"},"lasts":{"type":"number"},"mine":{"type":"boolean"},"by":{"type":"string"},"ending":{"anyOf":[{"type":"boolean"},{"type":"null"}]},"wide":{"anyOf":[{"type":"boolean"},{"type":"null"}]}},"required":["id","x","z","age","lasts","mine","by"]},
  Mark: {"type":"object","properties":{"kind":{"type":"string"},"which":{"type":"number"},"x":{"type":"number"},"z":{"type":"number"},"value":{"type":"number"}},"required":["kind","which","x","z","value"]},
  Rope: {"type":"object","properties":{"ledge":{"type":"string"},"look":{"anyOf":[{"type":"string"},{"type":"null"}]}},"required":["ledge"]},
  Cache: {"type":"object","properties":{"ledge":{"type":"string"},"item":{"type":"string"},"look":{"type":"string"},"lies":{"type":"boolean"},"taken":{"type":"boolean"}},"required":["ledge","item","look","lies","taken"]},
  Gauge: {"type":"object","properties":{"air":{"type":"number"},"most":{"type":"number"},"home":{"type":"number"},"to":{"anyOf":[{"type":"string"},{"type":"null"}]},"ice":{"anyOf":[{"type":"number"},{"type":"null"}]},"tank":{"type":"number"},"ails":{"type":"array","items":{"type":"string"}},"harsh":{"type":"string"},"out":{"anyOf":[{"type":"number"},{"type":"null"}]},"waits":{"anyOf":[{"type":"string"},{"type":"null"}]},"clear":{"type":"boolean"},"over":{"anyOf":[{"type":"number"},{"type":"null"}]},"relief":{"anyOf":[{"type":"string"},{"type":"null"}]}},"required":["air","most","home","tank","ails","harsh","clear"]},
  HomeNow: {"type":"object","properties":{"scenes":{"type":"array","items":{"$ref":"Scene"}},"known":{"type":"array","items":{"type":"string"}}},"required":["scenes","known"]},
  Omen: {"type":"object","properties":{"kind":{"$ref":"OmenKind"},"name":{"type":"string"},"left":{"type":"number"},"x":{"type":"number"},"z":{"type":"number"},"got":{"type":"number"},"need":{"type":"number"},"held":{"type":"number"},"quiet":{"anyOf":[{"type":"boolean"},{"type":"null"}]},"motes":{"type":"array","items":{"type":"array","prefixItems":[{"type":"number"},{"type":"number"},{"type":"number"},{"type":"number"},{"type":"number"}]}},"tells":{"type":"array","items":{"type":"array","prefixItems":[{"type":"number"},{"type":"number"},{"type":"number"}]}}},"required":["kind","name","left","x","z","got","need","held","motes","tells"]},
  Playing: {"type":"object","properties":{"hikers":{"type":"number"},"snakes":{"type":"number"}},"required":["hikers","snakes"]},
  FishSeen: {"type":"object","properties":{"id":{"type":"number"},"x":{"type":"number"},"z":{"type":"number"},"heading":{"type":"number"},"fast":{"type":"boolean"},"lift":{"anyOf":[{"type":"number"},{"type":"null"}]}},"required":["id","x","z","heading","fast"]},
  Signal: {"type":"object","properties":{"sector":{"type":"number"},"fresh":{"type":"boolean"}},"required":["sector","fresh"]},
  Track: {"type":"object","properties":{"id":{"type":"string"},"kind":{"type":"string"},"x":{"type":"number"},"z":{"type":"number"},"fresh":{"type":"boolean"},"direction":{"anyOf":[{"type":"string"},{"type":"null"}]}},"required":["id","kind","x","z","fresh"]},
  TrainerSeen: {"type":"object","properties":{"mode":{"type":"string"},"bites":{"type":"number"}},"required":["mode","bites"]},
  Hiker: {"type":"object","properties":{"id":{"type":"string"},"name":{"type":"string"},"morphedAt":{"anyOf":[{"type":"number"},{"type":"null"}]},"x":{"type":"number"},"z":{"type":"number"},"stance":{"$ref":"Stance"},"water":{"anyOf":[{"$ref":"Water"},{"type":"null"}]},"sprinting":{"type":"boolean"},"jumping":{"type":"boolean"},"jumpUntil":{"type":"number"},"up":{"anyOf":[{"type":"number"},{"type":"null"}]},"along":{"anyOf":[{"$ref":"Along"},{"type":"null"}]},"hose":{"anyOf":[{"$ref":"Hose"},{"type":"null"}]},"flight":{"anyOf":[{"$ref":"Flight"},{"type":"null"}]},"rolledAt":{"anyOf":[{"type":"number"},{"type":"null"}]},"bites":{"type":"number"},"fallAge":{"anyOf":[{"type":"number"},{"type":"null"}]},"stagger":{"anyOf":[{"$ref":"Stagger"},{"type":"null"}]},"bitten":{"anyOf":[{"$ref":"Bitten"},{"type":"null"}]},"carrying":{"anyOf":[{"type":"string"},{"type":"null"}]},"load":{"anyOf":[{"type":"string"},{"type":"null"}]},"tied":{"anyOf":[{"type":"string"},{"type":"null"}]},"sweepUntil":{"anyOf":[{"type":"number"},{"type":"null"}]},"line":{"anyOf":[{"$ref":"Line"},{"type":"null"}]},"kit":{"anyOf":[{"$ref":"Kit"},{"type":"null"}]},"pick":{"type":"boolean"},"lit":{"anyOf":[{"type":"boolean"},{"type":"null"}]},"miningUntil":{"type":"number"},"leaf":{"anyOf":[{"type":"boolean"},{"type":"null"}]},"gone":{"anyOf":[{"type":"boolean"},{"type":"null"}]},"climbed":{"anyOf":[{"type":"number"},{"type":"null"}]},"look":{"$ref":"Look"},"flair":{"anyOf":[{"$ref":"Flair"},{"type":"null"}]},"gear":{"anyOf":[{"type":"array","items":{"$ref":"Carried"}},{"type":"null"}]},"sprout":{"anyOf":[{"$ref":"Sprout"},{"type":"null"}]},"climb":{"anyOf":[{"$ref":"Climb"},{"type":"null"}]},"heavedAt":{"anyOf":[{"type":"number"},{"type":"null"}]},"slipped":{"anyOf":[{"$ref":"Slipped"},{"type":"null"}]},"carved":{"anyOf":[{"type":"boolean"},{"type":"null"}]},"says":{"anyOf":[{"$ref":"Said"},{"type":"null"}]},"health":{"anyOf":[{"$ref":"Health"},{"type":"null"}]},"cupped":{"anyOf":[{"$ref":"Cupped"},{"type":"null"}]}},"required":["id","name","x","z","stance","sprinting","jumping","jumpUntil","bites","pick","miningUntil","look"]},
  SnakeSeen: {"type":"object","properties":{"id":{"type":"string"},"morphedAt":{"anyOf":[{"type":"number"},{"type":"null"}]},"threat":{"anyOf":[{"type":"number"},{"type":"null"}]},"lungeIn":{"anyOf":[{"type":"number"},{"type":"null"}]},"name":{"anyOf":[{"type":"string"},{"type":"null"}]},"x":{"type":"number"},"z":{"type":"number"},"facingX":{"type":"number"},"facingZ":{"type":"number"},"stance":{"$ref":"Stance"},"jumping":{"type":"boolean"},"jumpUntil":{"type":"number"},"up":{"anyOf":[{"type":"number"},{"type":"null"}]},"along":{"anyOf":[{"$ref":"Along"},{"type":"null"}]},"flight":{"anyOf":[{"$ref":"Flight"},{"type":"null"}]},"rolledAt":{"anyOf":[{"type":"number"},{"type":"null"}]},"hidden":{"type":"boolean"},"rattled":{"type":"boolean"},"eating":{"type":"boolean"},"carriedBy":{"anyOf":[{"type":"string"},{"type":"null"}]},"flungAt":{"anyOf":[{"type":"number"},{"type":"null"}]},"flingFrom":{"anyOf":[{"$ref":"Spot"},{"type":"null"}]},"distinction":{"anyOf":[{"type":"string"},{"type":"null"}]},"flair":{"anyOf":[{"$ref":"Flair"},{"type":"null"}]},"shade":{"anyOf":[{"type":"number"},{"type":"null"}]},"stage":{"anyOf":[{"$ref":"Stage"},{"type":"null"}]},"ageDays":{"anyOf":[{"type":"number"},{"type":"null"}]},"palette":{"anyOf":[{"type":"string"},{"type":"null"}]},"pattern":{"anyOf":[{"type":"string"},{"type":"null"}]},"markSeed":{"anyOf":[{"type":"number"},{"type":"null"}]},"rare":{"anyOf":[{"type":"string"},{"type":"null"}]},"contrast":{"anyOf":[{"type":"string"},{"type":"null"}]},"belly":{"anyOf":[{"type":"string"},{"type":"null"}]},"eye":{"anyOf":[{"type":"string"},{"type":"null"}]},"tailBand":{"anyOf":[{"type":"string"},{"type":"null"}]},"rattleCount":{"anyOf":[{"type":"number"},{"type":"null"}]},"build":{"anyOf":[{"type":"string"},{"type":"null"}]},"hue":{"anyOf":[{"type":"number"},{"type":"null"}]},"headMark":{"anyOf":[{"type":"string"},{"type":"null"}]},"homage":{"anyOf":[{"type":"string"},{"type":"null"}]},"temperament":{"anyOf":[{"type":"string"},{"type":"null"}]},"pupil":{"anyOf":[{"type":"string"},{"type":"null"}]},"birthplace":{"anyOf":[{"type":"string"},{"type":"null"}]},"fangs":{"anyOf":[{"type":"string"},{"type":"null"}]},"epic":{"anyOf":[{"type":"string"},{"type":"null"}]},"finish":{"anyOf":[{"type":"string"},{"type":"null"}]},"size":{"anyOf":[{"type":"number"},{"type":"null"}]}},"required":["id","x","z","facingX","facingZ","stance","jumping","jumpUntil","hidden","rattled","eating"]},
  NewbornSeen: {"type":"object","properties":{"id":{"type":"string"},"x":{"type":"number"},"z":{"type":"number"},"traits":{"$ref":"Traits"},"stage":{"$ref":"Stage"},"bornAt":{"type":"number"},"unclaimed":{"type":"boolean"},"inReach":{"type":"boolean"},"glow":{"type":"boolean"}},"required":["id","x","z","traits","stage","bornAt","unclaimed","inReach","glow"]},
  Traits: {"type":"object","properties":{"lineage":{"anyOf":[{"type":"string"},{"type":"null"}]},"palette":{"anyOf":[{"type":"string"},{"type":"null"}]},"pattern":{"anyOf":[{"type":"string"},{"type":"null"}]},"markSeed":{"anyOf":[{"type":"number"},{"type":"null"}]},"rare":{"anyOf":[{"type":"string"},{"type":"null"}]},"contrast":{"anyOf":[{"type":"string"},{"type":"null"}]},"belly":{"anyOf":[{"type":"string"},{"type":"null"}]},"eye":{"anyOf":[{"type":"string"},{"type":"null"}]},"tailBand":{"anyOf":[{"type":"string"},{"type":"null"}]},"rattleCount":{"anyOf":[{"type":"number"},{"type":"null"}]},"build":{"anyOf":[{"type":"string"},{"type":"null"}]},"hue":{"anyOf":[{"type":"number"},{"type":"null"}]},"headMark":{"anyOf":[{"type":"string"},{"type":"null"}]},"homage":{"anyOf":[{"type":"string"},{"type":"null"}]},"temperament":{"anyOf":[{"type":"string"},{"type":"null"}]},"pupil":{"anyOf":[{"type":"string"},{"type":"null"}]},"birthplace":{"anyOf":[{"type":"string"},{"type":"null"}]},"fangs":{"anyOf":[{"type":"string"},{"type":"null"}]},"epic":{"anyOf":[{"type":"string"},{"type":"null"}]}},"required":[]},
  Gem: {"type":"object","properties":{"id":{"type":"string"},"x":{"type":"number"},"z":{"type":"number"},"name":{"type":"string"},"found":{"type":"boolean"}},"required":["id","x","z","name","found"]},
  Food: {"type":"object","properties":{"id":{"type":"string"},"x":{"type":"number"},"z":{"type":"number"},"kind":{"type":"string"}},"required":["id","x","z","kind"]},
  Refusal: {"type":"object","properties":{"type":{"type":"string","enum":["error"]},"message":{"type":"string"}},"required":["type","message"]},
  Notice: {"type":"object","properties":{"type":{"type":"string","enum":["notice"]},"message":{"type":"string"}},"required":["type","message"]},
  Struck: {"type":"object","properties":{"type":{"type":"string","enum":["strike"]},"outcome":{"$ref":"Outcome"},"bites":{"anyOf":[{"type":"number"},{"type":"null"}]},"seconds":{"anyOf":[{"type":"number"},{"type":"null"}]}},"required":["type","outcome"]},
  Outcome: {"type":"string","enum":["bite","miss","prey"]},
  Warning: {"type":"object","properties":{"type":{"type":"string","enum":["warning"]},"distant":{"anyOf":[{"type":"boolean"},{"type":"null"}]},"sector":{"anyOf":[{"type":"number"},{"type":"null"}]}},"required":["type"]},
  Gift: {"type":"object","properties":{"type":{"type":"string","enum":["gift"]},"amber":{"type":"number"},"days":{"type":"number"}},"required":["type","amber","days"]},
  Gain: {"type":"object","properties":{"type":{"type":"string","enum":["gain"]},"why":{"type":"string"},"xp":{"type":"number"},"amber":{"type":"number"},"world":{"type":"string"}},"required":["type","why","xp","amber","world"]},
  Found: {"type":"object","properties":{"type":{"type":"string","enum":["find"]},"id":{"type":"string"},"name":{"type":"string"},"rarity":{"type":"number"},"new":{"type":"boolean"},"full":{"anyOf":[{"type":"boolean"},{"type":"null"}]},"home":{"anyOf":[{"$ref":"SentHome"},{"type":"null"}]}},"required":["type","id","name","rarity","new"]},
  SentHome: {"type":"object","properties":{"xp":{"type":"number"},"amber":{"type":"number"}},"required":["xp","amber"]},
  Banked: {"type":"object","properties":{"type":{"type":"string","enum":["bank"]},"why":{"type":"string"},"finds":{"type":"array","items":{"$ref":"BankedFind"}},"lost":{"type":"number"},"nerve":{"type":"number"},"xp":{"type":"number"},"amber":{"type":"number"}},"required":["type","why","finds","lost","nerve","xp","amber"]},
  BankedFind: {"type":"object","properties":{"id":{"type":"string"},"name":{"type":"string"},"rarity":{"type":"number"},"new":{"anyOf":[{"type":"boolean"},{"type":"null"}]}},"required":["id","name","rarity"]},
  ContractDone: {"type":"object","properties":{"type":{"type":"string","enum":["contract"]},"text":{"type":"string"},"xp":{"type":"number"},"amber":{"type":"number"}},"required":["type","text","xp","amber"]},
  FeatDone: {"type":"object","properties":{"type":{"type":"string","enum":["feat"]},"name":{"type":"string"},"text":{"type":"string"},"count":{"type":"number"},"grade":{"type":"string"},"xp":{"type":"number"},"amber":{"type":"number"}},"required":["type","name","text","count","grade","xp","amber"]},
  Mastery: {"type":"object","properties":{"type":{"type":"string","enum":["mastery"]},"level":{"type":"number"}},"required":["type","level"]},
  RankUp: {"type":"object","properties":{"type":{"type":"string","enum":["rank"]},"rank":{"type":"number"},"title":{"type":"string"},"newTitle":{"type":"boolean"},"amber":{"type":"number"}},"required":["type","rank","title","newTitle","amber"]},
  SetDone: {"type":"object","properties":{"type":{"type":"string","enum":["set"]},"name":{"type":"string"},"pet":{"type":"string"},"petName":{"type":"string"}},"required":["type","name","pet","petName"]},
  Tasks: {"type":"object","properties":{"type":{"type":"string","enum":["tasks"]},"tasks":{"type":"array","items":{"$ref":"Contract"}}},"required":["type","tasks"]},
  OmenBegins: {"type":"object","properties":{"type":{"type":"string","enum":["omen"]},"kind":{"$ref":"OmenKind"},"world":{"type":"string"},"name":{"type":"string"},"text":{"type":"string"}},"required":["type","kind","world","name","text"]},
  OmenOver: {"type":"object","properties":{"type":{"type":"string","enum":["omenOver"]},"world":{"type":"string"},"name":{"type":"string"},"text":{"type":"string"},"won":{"type":"boolean"}},"required":["type","world","name","text","won"]},
  Players: {"type":"object","properties":{"type":{"type":"string","enum":["players"]},"hikers":{"type":"array","items":{"$ref":"HikerPlaying"}},"snakes":{"type":"array","items":{"$ref":"SnakePlaying"}}},"required":["type","hikers","snakes"]},
  HikerPlaying: {"type":"object","properties":{"id":{"type":"string"},"name":{"type":"string"},"score":{"type":"number"},"bites":{"type":"number"},"flair":{"anyOf":[{"$ref":"Flair"},{"type":"null"}]}},"required":["id","name","score","bites"]},
  SnakePlaying: {"type":"object","properties":{"id":{"type":"string"},"owner":{"type":"string"},"snake":{"$ref":"SnakeProfile"}},"required":["id","owner","snake"]},
  Biter2: {"type":"object","properties":{"type":{"type":"string","enum":["biter"]},"owner":{"anyOf":[{"type":"string"},{"type":"null"}]},"snake":{"$ref":"SnakeProfile"}},"required":["type","snake"]},
  Tale: {"type":"object","properties":{"type":{"type":"string","enum":["tale"]},"title":{"type":"string"},"text":{"type":"string"},"wobble":{"anyOf":[{"type":"string"},{"type":"null"}]},"quiet":{"anyOf":[{"type":"boolean"},{"type":"null"}]},"world":{"type":"string"},"asked":{"anyOf":[{"type":"boolean"},{"type":"null"}]}},"required":["type","title","text","world"]},
  Tip: {"type":"object","properties":{"type":{"type":"string","enum":["tip"]},"id":{"type":"string"},"title":{"type":"string"},"text":{"type":"string"},"world":{"anyOf":[{"type":"string"},{"type":"null"}]}},"required":["type","id","title","text"]},
  NewHere: {"type":"object","properties":{"type":{"type":"string","enum":["met"]},"parts":{"type":"array","items":{"type":"string"}},"early":{"type":"boolean"}},"required":["type","parts","early"]},
  Name: {"type":"object","properties":{"type":{"type":"string","enum":["name"]},"what":{"type":"string"},"name":{"type":"string"},"line":{"type":"string"},"more":{"type":"boolean"}},"required":["type","what","name","line","more"]},
  Vial: {"type":"object","properties":{"type":{"type":"string","enum":["vial"]},"id":{"type":"string"},"name":{"type":"string"}},"required":["type","id","name"]},
  Clock: {"type":"object","properties":{"type":{"type":"string","enum":["clock"]},"now":{"type":"number"}},"required":["type","now"]},
  Lasting: {"type":"object","properties":{"type":{"type":"string","enum":["lasting"]},"world":{"type":"string"},"kinds":{"type":"array","items":{"$ref":"LastingKind"}}},"required":["type","world","kinds"]},
  LastingKind: {"type":"object","properties":{"kind":{"type":"string"},"grows":{"type":"number"},"things":{"type":"array","items":{"$ref":"LastingThing"}}},"required":["kind","grows","things"]},
  LastingThing: {"type":"object","properties":{"what":{"type":"string"},"told":{"type":"string"},"spot":{"type":"number"},"x":{"type":"number"},"z":{"type":"number"},"since":{"type":"number"},"name":{"type":"string"},"mine":{"type":"boolean"},"helped":{"type":"number"}},"required":["what","told","spot","x","z","since","name","mine","helped"]},
  FarVoice: {"type":"object","properties":{"type":{"type":"string","enum":["carried"]},"how":{"$ref":"Carries"},"world":{"type":"string"},"words":{"type":"string"},"from":{"$ref":"Spot"},"to":{"$ref":"Spot"},"after":{"type":"number"},"waited":{"type":"number"}},"required":["type","how","world","words","from","to","after","waited"]},
  Carries: {"type":"string","enum":["echo","whisper","lamp"]},
  Outfit: {"type":"object","properties":{"type":{"type":"string","enum":["outfit"]},"to":{"type":"string"},"name":{"type":"string"},"first":{"type":"boolean"},"again":{"type":"boolean"},"picked":{"type":"boolean"},"took":{"type":"array","items":{"type":"string"}},"says":{"type":"string"},"pack":{"type":"array","items":{"type":"string"}},"charms":{"type":"array","items":{"type":"string"}},"short":{"type":"array","items":{"type":"string"}},"used":{"type":"number"},"finds":{"type":"number"},"room":{"type":"number"},"shelf":{"$ref":"Pack"},"others":{"type":"array","items":{"$ref":"Hiked"}}},"required":["type","to","name","first","again","picked","took","says","pack","charms","short","used","finds","room","shelf","others"]},
  Hiked: {"type":"object","properties":{"pack":{"type":"array","items":{"type":"string"}},"how":{"type":"string"},"says":{"type":"string"},"home":{"type":"boolean"},"minutesAgo":{"type":"number"},"yours":{"anyOf":[{"type":"boolean"},{"type":"null"}]}},"required":["pack","how","says","home","minutesAgo"]},
  Noise: {"type":"object","properties":{"type":{"type":"string","enum":["noise"]},"what":{"type":"string"},"x":{"type":"number"},"z":{"type":"number"}},"required":["type","what","x","z"]},
  Health2: {"type":"object","properties":{"ok":{"type":"boolean"}},"required":["ok"]},
};

const answers: Partial<Record<keyof Routes, Shape>> = {
  "GET /config": {"$ref":"Settings"},
  "GET /session": {"$ref":"Session"},
  "POST /session": {"$ref":"Session"},
  "POST /sign-out": {"$ref":"Session"},
  "GET /me": {"$ref":"Account"},
  "PUT /me/username": {"$ref":"Account"},
  "POST /passkeys": {"$ref":"Account"},
  "POST /passkeys/challenge": {"$ref":"Challenge"},
  "POST /passkeys/confirm": {"$ref":"Account"},
  "POST /passkeys/remove": {"$ref":"Account"},
  "POST /passkeys/sign-in": {"$ref":"Account"},
  "GET /look": {"$ref":"Look"},
  "PUT /look": {"$ref":"Look"},
  "GET /legend": {"$ref":"Legend"},
  "GET /book": {"$ref":"Book"},
  "POST /legend": {"$ref":"Legend"},
  "GET /account": {"$ref":"Status"},
  "GET /snakes/{id}": {"$ref":"SnakeStory"},
  "GET /leaders": {"$ref":"Leaders"},
  "GET /home": {"$ref":"Home"},
  "GET /worlds/{id}": {"$ref":"Realm"},
  "POST /practice-swap": {"$ref":"Swapped"},
  "GET /spawn-proofs": {"$ref":"Proofs"},
  "GET /api/season": {},
  "GET /api/totals": {},
  "GET /api/health": {"$ref":"Health2"},
};

const sends: Record<keyof Sockets, Shape> = {
  "/ws": {"$ref":"ToPlayer"},
};

/** The part of JSON Schema that the server's types use. */
interface Shape {
  type?: string;
  $ref?: string;
  enum?: string[];
  anyOf?: Shape[];
  items?: Shape;
  prefixItems?: Shape[];
  properties?: Record<string, Shape>;
  additionalProperties?: Shape;
  required?: string[];
}

/** A refusal from the server, or an answer that could not be used. */
export class ApiError extends Error {
  /** The HTTP status, or 0 when the server did not answer. */
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** The `type` that every message of this shape has. */
function tag(shape: Shape): string | undefined {
  const named = shape.$ref === undefined ? shape : types[shape.$ref];
  return named?.properties?.["type"]?.enum?.[0];
}

/** What is wrong with `value`, or nothing. Fields it does not know are fine: the server may be newer. */
function problem(shape: Shape, value: unknown, at: string): string | undefined {
  if (shape.$ref !== undefined) {
    const named = types[shape.$ref];
    return named ? problem(named, value, at) : `${at}: unknown type ${shape.$ref}`;
  }
  if (shape.anyOf) {
    // Of messages told apart by `type`, only one is worth checking.
    const type = isObject(value) ? value["type"] : undefined;
    const meant = typeof type === "string" ? shape.anyOf.find((one) => tag(one) === type) : undefined;
    if (meant) return problem(meant, value, at);
    return shape.anyOf.some((one) => problem(one, value, at) === undefined) ? undefined : `${at}: fits no choice`;
  }
  if (shape.enum) {
    return typeof value === "string" && shape.enum.includes(value) ? undefined : `${at}: unknown name`;
  }
  switch (shape.type) {
    case undefined:
      return undefined;
    case "null":
      return value === null ? undefined : `${at}: expected null`;
    case "integer":
      return Number.isInteger(value) ? undefined : `${at}: expected an integer`;
    case "array": {
      if (!Array.isArray(value)) return `${at}: expected an array`;
      if (shape.prefixItems && shape.prefixItems.length !== value.length) return `${at}: wrong length`;
      for (const [index, item] of value.entries()) {
        const found = problem(shape.prefixItems?.[index] ?? shape.items ?? {}, item, `${at}[${index}]`);
        if (found !== undefined) return found;
      }
      return undefined;
    }
    case "object": {
      if (!isObject(value)) return `${at}: expected an object`;
      for (const [name, inner] of Object.entries(shape.properties ?? {})) {
        if (value[name] === undefined) {
          if (shape.required?.includes(name)) return `${at}.${name}: missing`;
          continue;
        }
        const found = problem(inner, value[name], `${at}.${name}`);
        if (found !== undefined) return found;
      }
      if (shape.additionalProperties) {
        for (const [name, item] of Object.entries(value)) {
          const found = problem(shape.additionalProperties, item, `${at}.${name}`);
          if (found !== undefined) return found;
        }
      }
      return undefined;
    }
    default:
      return typeof value === shape.type ? undefined : `${at}: expected a ${shape.type}`;
  }
}

/** The values that go in a route's URL, and how to send the request. */
export type Options<R extends keyof Routes> =
  & (Routes[R] extends { path: infer P } ? { path: P } : unknown)
  & (Routes[R] extends { query: infer Q } ? (Record<never, never> extends Q ? { query?: Q } : { query: Q }) : unknown)
  & { headers?: Record<string, string>; signal?: AbortSignal };

type Rest<R extends keyof Routes> = Record<never, never> extends Options<R>
  ? (Routes[R]["body"] extends undefined
    ? [body?: undefined, options?: Options<R>]
    : [body: Routes[R]["body"], options?: Options<R>])
  : [body: Routes[R]["body"], options: Options<R>];

/** The URL of a route, with its values in place. */
function address(pattern: string, path: Record<string, unknown> = {}, query: Record<string, unknown> = {}): string {
  const values = new URLSearchParams();
  for (const [name, value] of Object.entries(query)) {
    for (const one of Array.isArray(value) ? value : [value]) if (one !== undefined) values.append(name, String(one));
  }
  const filled = pattern.replace(/\{(\w+)\}/g, (_, name: string) => encodeURIComponent(String(path[name])));
  return values.size > 0 ? `${filled}?${values}` : filled;
}

/**
 * Call a route, such as `api("PUT /me/username", {username: "ada"})`.
 * A route that takes files needs a `FormData`, such as `new FormData(form)`.
 * Resolves to its checked answer, or throws an `ApiError` with the server's
 * own message.
 */
export async function api<R extends keyof Routes>(route: R, ...[body, given]: Rest<R>): Promise<Routes[R]["answer"]> {
  const [method = "GET", pattern = "/"] = route.split(" ");
  const options: { path?: Record<string, unknown>; query?: Record<string, unknown>; headers?: Record<string, string>; signal?: AbortSignal } = given ?? {};
  const path = address(pattern, options.path, options.query);
  const init: RequestInit = { method, headers: { ...options.headers } };
  if (body instanceof FormData) {
    // The browser adds the Content-Type, with the boundary that it chose.
    init.body = body;
  } else if (body !== undefined) {
    init.headers = { ...options.headers, "Content-Type": "application/json" };
    init.body = JSON.stringify(body);
  }
  if (options.signal) init.signal = options.signal;
  let response: Response;
  try {
    response = await fetch(path, init);
  } catch (cause) {
    if (options.signal?.aborted) throw cause;
    throw new ApiError(0, "The server did not answer. Try again.");
  }
  const answer: unknown = await response.json().catch(() => undefined);
  if (!response.ok) {
    const message = isObject(answer) && typeof answer["error"] === "string" ? answer["error"] : "Something went wrong. Try again.";
    throw new ApiError(response.status, message);
  }
  const shape = answers[route];
  const wrong = shape && problem(shape, answer, route);
  if (wrong !== undefined) {
    console.error(`unexpected answer: ${wrong}`);
    throw new ApiError(response.status, "The server's answer could not be read. Reload the page.");
  }
  return answer as Routes[R]["answer"];
}

/** An open WebSocket, from `connect`. */
export interface Connection<P extends keyof Sockets> {
  readonly socket: WebSocket;
  /** Send a message. Before the socket opens and after it closes, does nothing. */
  send(message: Sockets[P]["takes"]): void;
}

/**
 * Open the WebSocket at `path`, on the page's own host. `hear` gets each
 * message, checked. One of the wrong shape is reported in the console and
 * goes no further.
 */
export function connect<P extends keyof Sockets>(path: P, hear: (message: Sockets[P]["sends"]) => void): Connection<P> {
  const socket = new WebSocket(`${location.protocol === "https:" ? "wss" : "ws"}://${location.host}${path}`);
  socket.addEventListener("message", (event) => {
    let message: unknown;
    try {
      message = JSON.parse(String(event.data));
    } catch {
      message = undefined;
    }
    const wrong = problem(sends[path], message, path);
    if (wrong === undefined) hear(message as Sockets[P]["sends"]);
    else console.error(`unexpected message: ${wrong}`);
  });
  return {
    socket,
    send(message) {
      if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message));
    },
  };
}
