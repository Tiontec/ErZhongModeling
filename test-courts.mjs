// Run with node test-courts.mjs. No DOM or WebGL needed.
import assert from 'node:assert/strict'
import {hoops,shootingCourt,hoopStop,playerSpot,shotTarget,poleOffset,
        rimReach,coralCourt,practicePad,badminton,volleyball} from './src/courts.js'
import {locations} from './src/feature.js'
import {courtSteps} from './src/locations.js'

// The aerial photograph is oriented with the white stage on the right.
const rows=[...new Set(hoops.map(([x])=>x))].sort((a,b)=>b-a)
assert.deepEqual(rows.map(x=>hoops.filter(([u])=>x===u).length),[3,1,2,3])
assert(hoops.includes(coralCourt)&&coralCourt[0]===rows[0])
assert(hoops.includes(shootingCourt))
for(const n of [0,1])assert.equal(new Set(badminton.map(p=>p[n])).size,3)
assert.equal(badminton.length,9)
assert.equal(volleyball.length,2)
assert.equal(practicePad[0],rows.at(-1))

// Keep all painted courts and the full backstay footprints disjoint from
// the north bank, south stage and eastern bleachers.
const bounds=[
  ...hoops.map(p=>[...p,15,2*(poleOffset+.56)]),
  ...badminton.map(p=>[...p,6.1,13.4]),
  ...volleyball.map(p=>[...p,9,18]),
  practicePad,[7.5,250,23.5,13.68]
]
const edge=courtSteps.z+2*courtSteps.run+courtSteps.landing
for(const [i,[x,z,w,d]] of bounds.entries()){
  assert(x-w/2>-31 && x+w/2<42.62 && z-d/2>edge && z+d/2<257)
  for(const [a,b,u,v] of bounds.slice(0,i)){
    assert(Math.abs(x-a)>(w+u)/2||Math.abs(z-b)>(d+v)/2,'Overlap at '+[x,z,a,b])
  }
}
assert.deepEqual(locations.hoop.target.toArray(),shotTarget)
assert.deepEqual(locations.hoop.spot,hoopStop)
assert.equal(shotTarget[2],shootingCourt[1]-poleOffset+rimReach)
assert.equal(Math.hypot(hoopStop[0]-playerSpot[0],hoopStop[1]-playerSpot[1]),2)
console.log('PASS 9 basketball, 9 badminton, 2 smaller courts, photo target and approach')
