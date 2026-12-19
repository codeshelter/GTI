# Nusa Kirana

An original open-world island sandbox built with three.js, inspired by Indonesian cities.
One fixed, hand-seeded world: the island city of **Nusa Kirana**.

## Play

Open `index.html` in a desktop browser (double-click works, no server needed) and click to start.

| Key | Action |
| --- | --- |
| W A S D | Walk / drive |
| Mouse (or Q / E, arrows) | Look around |
| Shift | Sprint |
| Space | Jump / handbrake |
| F | Get in or out of a car, angkot or motor |
| R | Next radio station |
| T | Switch between game radio and live streams |
| X | Toggle always-run |
| H | Horn |
| M | Mute |
| G | Graphics high / fast |
| Esc / P | Pause |

## What is in the world

- Left-hand traffic with motor scooters, angkot, taxis, sedans and sports cars
- Districts: Segitiga Emas (towers), Ruko Raya (shophouses), Kampung Melati (tiled-roof houses),
  Pasar Lama (market), Pelabuhan Karang (harbour), Pantai Jingga (beach), Alun-Alun Kirana (central square)
- Landmarks: the alun-alun monument, a mosque, the jetty and a volcano across the strait
- Jobs (follow the blue beam): Kurir Kilat deliveries, Mobil Titipan car pick-ups, Balap Liar checkpoint races
- Four original synthesised radio stations, engine, tyre, horn, siren, crash and ambient sound (all generated in `src/audio.js`, no audio files)
- PBR materials, sky reflections, bloom, soft shadows, animated sea and clouds; drops to a fast mode automatically on slow machines
- Police wanted levels, a respray garage (green beam), 20 hidden batik tokens, day/night cycle, minimap

## Develop

```bash
npm install
```

```bash
npm run build
```

Source lives in `src/game.js` and `src/template.html`; the build inlines everything into `index.html`.

## Live radio

Besides the built-in game radio, the pause menu lists real Indonesian stations fetched from the public Radio Browser directory, and lets you add any stream address yourself (saved in your browser). Live streams need internet access and only play when the game is opened from `index.html` or your own web host, not inside sandboxed previews.
