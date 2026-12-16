# The Compound: lodge rebuild (Design D)

World meters: x = east, y = up, z = toward the front driveway. The lake and the sunset are to -z.
Main house floors: y 0, UP 3.3, roof 6.6. Tower floors: 0, 3.3, 6.6, top deck 9.9.

## Fixed
- Kitchen (kitchen.js) stays at x -3.9..5.9, z -8.85..-3.1 and opens to the great room on its west side.

## Ground floor
- Entry: x -18..-8, z -5..5, two stories. Front door at (-13, 5).
  Twin curved stairs, mirror images, center (-13, 0), radii 3.6..5.0. Each runs from the front (phi 0.35) to the back (phi pi-0.35), phi = atan2(|dx|, dz).
  At the top they meet a balcony at x -14.5..-11.5, z -5..-3.6. You walk straight under it into the great room.
- Great room: x -22..-4.2, z -20..-5, two stories, glass wall to the lake at z -20, fireplace on the west wall.
- Dining: x -3.9..12, z -20..-8.85, glass to the lake.
- Terrace and pool: z -20..-34. The infinity edge faces the drop. The hill falls about 30 m to the lake (lake at y -30).

## Second floor (main house)
- Gallery: x -22..-4.2, z -5.5..-3.5, rails on both sides, linking the stair balcony, the tower link and the east wing.
- Bar lounge: x -3.9..12, z -20..-8.85, glass to the lake. Library and office above the kitchen.
- Great room and entry are open to below.

## Tower (west)
- Footprint x -41..-25, z -17..-1.
- Each floor has two bedrooms on the lake side: x -41..-33 and -33..-25, z -17..-8.9.
- Front half: a spiral stair wrapping a round glass lift, centered at (-33, -5), radius 3.2.
- A glass link at x -25..-22, z -5.5..-3.5 on floors 0 and 3.3. At 6.6 it leads out onto the main roof deck.
- Bedrooms: Josh and Braeden on 0, Ethan and Owen on 3.3, Bridger and Jess on 6.6. The top deck has the hot tub and the slide start.

## Steps
1. Site (hill, lake, mountains, sunset), lodge shell, tower shell, stairs, kitchen moved into the open plan. Controls: jump, crouch, fly-in twice as fast, smooth movement.
2. Bedrooms into the tower. The stain secret moves to Owen's bed. The milk glass stays on the kitchen counter. Signs and a mini map.
3. Sports pavilion (retractable court, gym, tennis), the 12-car garage building, the loop driveway and the walkway.
4. Go-kart track, par 3 hole, outdoor range, tower slide.
5. Basement and the secret tunnel to the garage. The car showroom is deleted.
