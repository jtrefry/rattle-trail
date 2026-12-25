// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What the screen on the "Rattle Trail" rack shows: real code, copied word
// for word from the server in this repository. Copy a page again if its
// original changes.

export interface CodePage {
  file: string;
  code: string;
}

export const PAGES: CodePage[]=[
  {file:"server/src/game/trip.rt",code:`if let Some(length) = far.loops {
    // The two ends look the same, so nobody sees this happen.
    if player.b.at.x > far.camp.x + length / 2.0 {
        player.b.at.x -= length;
    } else if player.b.at.x < far.camp.x - length / 2.0 {
        player.b.at.x += length;
    }
}`},
  {file:"server/src/game/worlds/hall.rt",code:`/// The robot has not moved. It has a great many servers left to do.
pub fn creature(_which: usize, _now: f64) -> Pt {
    pt(ROBOT.x, ROBOT.z)
}`},
  {file:"server/src/game/worlds/vesper.rt",code:`/// Where the light ends, in meters east of the middle.
fn line(now: f64) -> f64 {
    REACH * (TAU * turns(now)).sin()
}`},
  {file:"server/src/game/moments.rt",code:`pub enum When {
    /// The world's year is between these shares of the way through. The end
    /// may be smaller than the start, to go past the turn of the year.
    Phase(f64, f64),
    /// One of the world's dials is between these.
    Dial(usize, f64, f64),
    /// This player has had another of the world's moments.
    After(&'static str),`},
  {file:"server/src/game/worlds.rt",code:`/// The world a point is in.
pub fn of(at: Pt) -> &'static World {
    WORLDS.iter().copied().find(|world| world.holds(at)).unwrap_or(&valley::WORLD)
}`},
];
