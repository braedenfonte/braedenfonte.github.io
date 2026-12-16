/* Things you can click in the dream house. To add a new joke, add a line here.
   at    = where it is [right, up, toward the front yard], in meters. Press P in the house (on localhost) to print where you stand and what you're looking at.
   r     = how big the clickable spot is
   dot   = true shows a small glowing dot; leave it out to keep it secret
   from  = where the camera goes for a closer look (leave out for no zoom)
   say   = caption
   label = what the "E" prompt says when you walk up to it
   act   = something that happens (built in app.js): drink, shoot, hearth, tv, bubbles
   Everything here counts toward "Found x of y". */
export const SECRETS = [
  { id: "stain", label: "Look at the stain",  dot: true, at: [-7.49, 3.95, -2.66], r: .28, from: [-7.15, 4.75, -1.75], say: "We don't talk about it." },
  { id: "milk", label: "Take the shot of milk",   dot: true, at: [.15, .98, -6.0], r: .14, act: "drink" },
  { id: "ball", label: "Shoot the ball",   dot: true, at: [21, .12, -10.8], r: .35, act: "shoot" },
  { id: "hearth", label: "Fire on / off", at: [-11.3, .4, -4.75], r: .5, act: "hearth" },
  { id: "tv", label: "TV on / off",     at: [-11.25, 1.95, -4.75], r: .6, act: "tv" },
  { id: "tub", label: "Bubbles on / off",    at: [-1, .4, -17.2], r: .9, act: "bubbles" }
];
// places in the Rooms menu: where you stand and what you face
export const ROOMS = [
  { name: "Front door", at: [0, -.15, 14.5], look: [0, 2.2, 6] },
  { name: "Foyer", at: [.9, 0, 4], look: [0, 1.75, -3] },
  { name: "Living room", at: [-4.9, 0, -7.9], look: [-11, 1, -4.4] },
  { name: "Kitchen", at: [-2.9, 0, -4.5], look: [3.4, 1.1, -7.2] },
  { name: "Dining room", at: [5.2, 0, 5], look: [9, .9, -.4] },
  { name: "Library", at: [-4.9, 0, 3.9], look: [-11, 1.3, 1.6] },
  { name: "Gym", at: [11.2, 0, -6.2], look: [7.4, 1, -7.8] },
  { name: "Main bedroom", at: [-5.3, 3.3, 2.9], look: [-8.4, 4, -3.4] },
  { name: "Pool table", at: [5.2, 3.3, 4.6], look: [9, 4.2, -.6] },
  { name: "Guest room", at: [10.9, 3.3, -5.6], look: [5, 4.1, -7.2] },
  { name: "Bathroom", at: [1.2, 3.3, -5.4], look: [-1.4, 4.2, -8.6] },
  { name: "Basketball court", at: [21, 0, -4], look: [21, 2, -17] },
  { name: "Pool", at: [4.6, 0, -28.5], look: [8, 1.2, -14] },
  { name: "Fire pit", at: [-3.6, -.15, -21.6], look: [-7.6, .9, -17] }
];
