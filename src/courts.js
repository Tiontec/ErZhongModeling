// The white stage fixes the south end (right of the aerial photograph).
// Photo rows run from east (+X) to west. Dimensions are in scene metres.
export const shootingCourt=[0,128.5]
export const coralCourt=[33,232]
export const hoops=[
  [33,161],[33,198],coralCourt,
  [16.5,161],
  shootingCourt,[0,161],
  [-18,128.5],[-18,161],[-18,198]
]
export const volleyball=[[33,128],[16.5,128]]
export const badminton=[-1,8,17].flatMap(x=>[189,208,227].map(z=>[x,z]))
export const practicePad=[-18,237,16.5,34]

// The map, the five-shot challenge, the actor and the photo task all use
// this one basket. The north ring faces south towards the free throw line.
const [x,z]=shootingCourt
export const hoopStop=[x-1,z-7.5]
export const playerSpot=[x+1,z-7.5]
export const poleOffset=15.1,boardReach=1.44,rimReach=1.77,rimHeight=3.05
export const shotTarget=[x,rimHeight,z-poleOffset+rimReach]
