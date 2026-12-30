import balancedReader from '../design/mascots/balanced_reader.png'
import cheerleader from '../design/mascots/cheerleader.png'
import classicist from '../design/mascots/classicist.png'
import comfortRereader from '../design/mascots/comfort_rereader.png'
import completionist from '../design/mascots/completionist.png'
import harshCritic from '../design/mascots/harsh_critic.png'
import impulseReader from '../design/mascots/impulse_reader.png'
import meticulousPlanner from '../design/mascots/meticulous_planner.png'
import seriesBinger from '../design/mascots/series_binger.png'
import tomSlayer from '../design/mascots/tom_slayer.png'
import trendReader from '../design/mascots/trend_reader.png'

const MASCOT_MAP = {
  booktoker: trendReader,
  classicist,
  'tome-slayer': tomSlayer,
  'genre-explorer': balancedReader,
  'genre-loyalist': balancedReader,
  'harsh-critic': harshCritic,
  cheerleader,
  'comfort-rereader': comfortRereader,
  'series-binger': seriesBinger,
  'impulse-reader': impulseReader,
  'meticulous-planner': meticulousPlanner,
  completionist,
  'balanced-reader': balancedReader,
}

export function getPersonaMascot(personaId) {
  return MASCOT_MAP[personaId] ?? balancedReader
}
