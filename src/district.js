import { buildTrains, nakanogo } from './railway.js'
import { Builder } from './model.js'
import { buildTerminals, terminalIds } from './terminals.js'
import { buildAquarium, aquariumIds } from './aquarium.js'
import { buildPearl, pearlIds } from './pearl.js'
import { buildBoats, buildPiers } from './boats.js'
import { buildGulls } from './gulls.js'
import { buildVisitors } from './visitors.js'
import { buildPromenade } from './promenade.js'
import { buildPlaza, plazaIds } from './fountain.js'
import { buildStation, stationIds } from './station.js'
import { buildStreets, buildRailway, buildHouses } from './town.js'

// Shared by the app and the collision tests. Every prop adds its own footprint.
export function buildDistrict(stage,art,map,collision) {
  const town=new Builder(art,collision)
  buildStreets(town,map)
  buildRailway(town,map)
  buildHouses(town,map,new Set([...stationIds,...plazaIds,...pearlIds,...aquariumIds,...terminalIds,nakanogo]))
  buildStation(town,map)
  const animateFountain=buildPlaza(stage,town,map)
  buildPromenade(town,map)
  buildPiers(town,map)
  buildPearl(town,map)
  buildAquarium(town,map)
  buildTerminals(town,map)
  const animateTrains=buildTrains(stage,town,map)
  const cull=town.place(stage.scene)
  const animateBoats=buildBoats(stage,art,map)
  const animateGulls=buildGulls(stage,art)
  const animatePeople=buildVisitors(stage,art,collision)
  return time=>{
    const {x,z}=stage.camera.position
    cull(x,z)
    animateBoats(time)
    animateGulls(time)
    animatePeople(time)
    animateTrains(time)
    animateFountain(time)
  }
}
