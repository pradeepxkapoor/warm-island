# Warm Island: shot list and render plan
Loop 45.0 s. The join is hidden in the sky: the film ends looking up at stars; one falls, and it is the first letter.

| s | shot | event |
|---|---|---|
| 0-1.2 | tilt down from dawn sky, low over misty sea, sun ahead | a star falls and is the letter "a" |
| 1.2-4 | hold low, slow push | impact, crown of spray, island bursts up, water pours off its cliffs |
| 4-6.6 | close orbit | red tree unfurls, lanterns swing in |
| 6.6-9.8 | low angle, rising | windmill builds and catches the wind, houses stack floor by floor |
| 9.8-14 | crane up and back | the rest rises, whole place against the horizon |
| 14-17 | beside a bridge, eye level | planks roll out, people and a dog cross |
| 17-20 | tracking a fishing boat | gulls follow, it docks, someone waves |
| 20-26 | over the bay, then low | dark shape, gulls lift, breach, crash; ring wave rocks boats, wets beaches; flukes |
| 26-33 | windmill / lost boat / lighthouse | cloud front, bending trees, lightning, big seas; the beam finds the boat, harbour |
| 33-37 | long glide, low sun | rain thins, gold light, rainbow |
| 37-45 | village close-up, crane, tilt to sky | windows one by one, lanterns, blue wakes, shooting stars |

## Render
- One mood table (day, dawn, gold, storm, night) mixed on the CPU into colours used by every shader.
- Top-down **land height map**: true water depth, so clear shallows, exact foam and wet sand. Top-down **surface map** (rings, wakes, glow, fish, whale shadow) replaces every per-pixel loop.
- Water: projected grid, four rolling waves + event swell; same function on the CPU moves the boats.
- Mirror pass draws sky and land, so clouds, moon, lanterns reflect. Sky is painted: clouds, stars, rainbow.
- Hardware-filtered shadows, mist and distance haze, sun rays and flash in one full-screen pass.
- Tiers fixed before the first frame: pixels, map sizes, grass, rain, mirror rate.
