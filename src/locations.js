// Metres in plan coordinates. Gate origin, +x towards dormitories, +z towards track.
// Camera heading in radians from -z. Set after confirming the bamboo photograph.
export const spawn={x:-58.15,z:33.65,yaw:-1.971,pitch:-.14}
export const bambooPatches=[[-63.2,34.75,.4,-.9165],[-66.7,35.1,0,-1],[-62,25.5,.45,.89],[-11,282,.5,.866]]

// One street number per enclosed court. 3 is on the left of the west approach.
// The other three numbers are provisional pending photos of their signs.
export const residences=[[90,139.5,3],[148,139.5,1],[90,226.5,2],[148,226.5,4]]
export const courtSteps={x:-12,z:104.4,width:11.8,run:3.4,landing:1.45,height:1.7}

// 3.mov 04:19–04:53, photos 472–473. Looking at 孔子像 from the
// teaching area, this is to the left (+X) of the hall. Extents inferred.
export const shuren={
  stop:[-43.32,108.85,1.46,.083],
  paving:[-62.7,115,26.6,38],
  steps:{x:-100,front:65.7,width:13.6,rise:.13,run:.42,count:5},
  beds:[[-67.8,124.3,2.56,10.6],[-56.4,125.4,2.12,8.3],[-68.7,97.3,2.54,9.6],[-82.8,82.9,2.33,10.8]],
  ramp:{head:-75.5,foot:-48,front:105.98,back:110.52,rise:1.76}
}

// Sight line from the outer lanes along the straight, towards the stage.
export const podium={front:-53.32,z:321,flagZ:301.7,stop:[-65.6,294,-2.565,.204]}
