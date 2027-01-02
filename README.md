# Nusa Kirana

An original open-world island sandbox built with three.js, inspired by Indonesian cities.
One fixed, hand-seeded world: the island city of **Nusa Kirana**.

## Play

Open `index.html` in a desktop browser (double-click works, no server needed) and press **PLAY**. The game starts at once, with the mouse pointer free.

| Key | Action |
| --- | --- |
| W A S D | Walk / drive |
| Drag the mouse (either button), or the arrow keys | Look around |
| Mouse wheel, or I / O | Zoom; all the way in is first person |
| Space | Jump / handbrake |
| Shift | Run |
| E | Use what the floating sign shows: get in, talk, buy, help. You can also click the sign |
| F | Get in or out of any working vehicle: cars, bikes, carts, trucks, police cars, boats |
| V | Lock the camera behind you |
| 1 to 6 | The bar at the bottom: map, skills, radio, always run, lock view, mission book (also `J`) |
| E / N | Take a mission, or not now |
| Esc | Menu, with Resume, Reset character and Leave game |
| R / T | Next radio station / switch between game radio and live streams |
| H, M, G | Horn or bell, mute, nicer graphics on and off |

New players see five short first steps. **Reset character** puts you back in the nearest town when you are stuck; it costs nothing, but stars stay and a running mission ends.
The controls are in `src/play.js`, and `node test/play.mjs` checks them.

## What is in the world

- Left-hand traffic with motor scooters, angkot, taxis, sedans and sports cars
- Traditional Indonesian vehicles from across the centuries, all rideable: pedati sapi (ox cart, ancient tradition),
  delman (horse cart, 19th century), sepeda onthel (colonial era), becak (1930s), bemo (1960s) and bentor (today).
  They share the roads with modern traffic, and one of each is parked beside the alun-alun. Horse and oxen walk and trot with
  their hooves planted on the road, and your own character sits in the saddle or on the driver's bench
- **Hutan Lindung Rimba Kirana**: a protected rainforest and peat swamp west of the city (follow the dirt road out of the west side,
  or the lime dot on the minimap), with a ranger post, a customary-forest village, an illegal logging camp, an illegal oil-palm
  estate and burnt peat
- **Muara Kayu**: a timber town east of the city (take the road out of the east side) with a sawmill, log pond, timber quay
  and barge, plus the government quarter Praja Kirana: regent's office, forestry office, bank, the anti-graft commission,
  the Tipikor court and a timber boss's villa
- **Open sea (Selat Kirana)**: no invisible walls around the islands. Swim off any beach or take a long-tail fishing boat
  (perahu ketinting) from the jetty, the beaches, the forest coast or the timber quay. Cars driven into the water sink
- Districts: Segitiga Emas (towers), Ruko Raya (shophouses), Kampung Melati (tiled-roof houses),
  Pasar Lama (market), Pelabuhan Karang (harbour), Pantai Jingga (beach), Alun-Alun Kirana (central square)
- Landmarks: the alun-alun monument, a mosque, the jetty and a volcano across the strait
- Jobs (follow the blue light): Kurir Kilat deliveries, Mobil Titipan car pick-ups, Balap Liar checkpoint races
- Streets with power poles and hanging cables, food carts, warung tents, parked motorbikes, gates, bunting, traffic lights and bus shelters (`src/jalanan.js`)
- 27 kinds of animals, fireflies at night, kites on windy afternoons and smoke from kitchens (`src/satwa.js`)
- Real sound: recorded engines, horns, steps, crashes, animals, weather and places, and eight radio stations with their own songs, adverts and news (see [Sound and radio](#sound-and-radio))
- PBR materials, sky reflections, bloom, soft shadows, animated sea and clouds; drops to a fast mode automatically on slow machines
- Police wanted levels, a respray garage (green beam), 20 hidden batik tokens, day/night cycle, minimap

## Missions, medals and the mission book

A person stands beside every mission light. Walk in, hear what they need, then **E** to take it or **N** for not now (tap the buttons on a phone).

- **The way there:** arrows on the road and a line on the small map lead along the streets to the next place (`src/rute.js`).
- **Medals:** every mission has bonus goals such as a gold time, no police stars or no scratch on the car. Bronze pays the normal reward, silver 1.25 times and gold 1.5 times.
- **Not this time?** A failed mission can be tried again at once, on the spot.
- **Mission book** (`6`, or ☰ then **MISSIONS** on a phone): all 67 missions with their medals, the way to each one, and finished ones to play again.

| Story mission | Who asks | What you do | What stays |
| --- | --- | --- | --- |
| Kejar Setoran | Mas Joko, angkot driver | Drive five stops without shaking the passengers | |
| Potret Rimba, Album Nusantara | Rimbun | Photograph animals in the wild; close and sharp earns more stars | |
| Tukik Pulang | Nona Maria | Walk twenty baby turtles to the sea before the tide turns | |
| Bintang Jatuh | Lintang | Find five humming pieces of a star | Higher jumps |
| Mesin Jumat | Besi | Wake an old harbour machine by stopping the needle in the green | |
| Jaring Hantu | Segara | Pull lost fishing nets out of the sea | Faster swimming |
| Batu Panas | Bara | Carry a hot stone from fire to fire before it cools | You heal faster |
| Kebun Lentera | Kunang | Remember the order in which the lanterns light up | The garden stays lit |
| Damkar Serba Bisa | Bu Rini, fire crew | Drive the engine to three calls: a fire, a ring or a cat, a snake or a wasp nest | |
| Rayap Besi | Bu Rini | Catch three thieves of iron without a blow, then bolt six plates back on the footbridge | The bridge is whole again |
| Seribu Piring | Bu Nur, school kitchen | Measure five pots, take out the cold one, bring lunch to three schools while it is hot | |
| Karnaval Horeg | Mas Gilang, sound truck | Hit the drums for three crowds, and be silent beside the hospital and the mosque | |
| Om Telolet Om | Mas Gilang | Give the fans the horn while it eats the air of your brakes, until the ramp check | |
| Tot Tot Wuk Wuk | Mas Gilang | Drive an ambulance with a convoy of false strobes behind you | |
| Pacu Jalur | Datuk Rasyid, south beach | Set the rhythm of a longboat with 24 rowers and beat the green boat | |

**Village projects:** eight signs in the kampung streets show what the neighbours are saving for: a playground, clean water, a reading corner, solar lamps, a vegetable garden, a stage, a fish pond and a mural. Pay for one with **E** and it is built and stays.
Medals, gifts and buildings are part of your saved progress. The words are in `src/naskah.js`, the engine in `src/misi.js`, the story missions and projects in `src/cerita.js`, and `node test/misi.mjs` plays all 67 missions from start to finish.

## Street life of 2026

The city does what Indonesian cities do. Every minute or two something breaks out near you, and you can walk past it or step in with **E**: a bag snatcher with half the street behind him, debt collectors around a motorbike,
a convoy with forbidden strobes, an ambulance stuck behind it, iron thieves with a handcart, a stalled motorbike in flood water, a python in a fruit stall, a young crocodile washed up by a flood, a sound truck, a wild paper balloon,
a bus with a telolet horn. Parking men appear when you leave, pak ogah direct the traffic, silver people, ondel-ondel and pocong earn their rice at the lights, and neighbours plant banana trees in the potholes.
What you do is filmed: you gain **followers**, and each news card tells what really happened. Nobody is hit, no animal is hurt, and no real person, office, company or party is shown.

- **New vehicles** at real size, without any maker's name or logo: fire engine with a water cannon (hold **H**), sound truck (**H** bass), tourist bus with a double front window and a telolet horn that uses up brake air, pickup, automatic scooter.
  The taxi is a family van, because the big blue fleet retired its sedans in 2025. Nine of ten motorbikes are automatic scooters, as in the sales figures.
- **Traffic**: jams in the morning and evening rush, motorbikes against the stream, whole families and high loads on one bike.
- **New Year's Eve** every night: fireworks over the square around midnight.
- **Settings > Graphics > Street events** sets it to Off, Some or Many.

The events are in `src/ramai.js`, the missions in `src/heboh.js`, the beat bar and the rowing crew in `src/pacu.js`, the objects in `src/barang.js`. `node test/ramai.mjs` and `node test/misi.mjs heboh` play them.
Left out on purpose: fresh tragedies with deaths, such as the unrest in Papua in December 2026. They are not a game.

Sources, read on 1 January 2027:

| Subject | What the game takes from it | Source |
| --- | --- | --- |
| Fire crews | 455 rescue jobs in Pekanbaru in four months, 214 snakes, rings, padlocks; 287 snakes in Tarakan in 2025 | [Riau](https://mediacenter.riau.go.id/read/96420/serba-bisa-damkar-pekanbaru-bantu-warga-lepas.html), [detik](https://www.detik.com/kalimantan/berita/d-8385890/damkar-tarakan-tangani-545-nonkebakaran-salah-satunya-lepas-cincin-jenazah), [Infosatu](https://infosatu.co/bukan-cuma-kebakaran-damkar-juga-evakuasi-ular-hingga-lepas-cincin-di-jari-warga/) |
| Python, crocodile | 3 m python in a fruit stall in Ciamis; young crocodile in the Sidoarjo flood, December 2026 | [detik](https://www.detik.com/jabar/berita/d-8797604/lapak-buah-itu-berisi-sanca-3-meter), [detik](https://www.detik.com/jatim/berita/d-8818141/geger-buaya-muncul-saat-banjir-di-sidoarjo) |
| Sound horeg | 120 dB standing, 85 dB driving, silent places; signs and fences taken down for the trucks | [detik](https://www.detik.com/jatim/berita/d-8053542/isi-lengkap-aturan-sound-horeg-di-jawa-timur), [GridOto](https://www.gridoto.com/read/224285124/se-sound-horeg-jawa-timur-keluar-truk-pengangkut-wajib-matikan-suara-di-enam-lokasi-berikut), [Jakarta Post](https://www.thejakartapost.com/culture/2024/11/21/it-might-get-loud-how-horeg-sound-systems-rock-east-java-and-beyond) |
| "Tot tot wuk wuk" | Strobes and sirens of convoys frozen since September 2025, still banned in June 2026 | [detikOto](https://oto.detik.com/berita/d-8529082/sirene-tot-tot-wuk-wuk-buat-ngawal-masih-dilarang-cuma-boleh-buat-patroli-di-tol), [CNN Indonesia](https://www.cnnindonesia.com/nasional/20260601195338-20-1364256/korlantas-sebut-tot-tot-wuk-wuk-boleh-digunakan) |
| "Rayap besi" | Footbridges stripped of their steel floor | [Suara](https://www.suara.com/news/2026/12/29/153016/pelat-pijakan-ludes-dicuri-jembatan-taman-semanggi-kini-tinggal-rangka), [RMOL](https://rmol.id/nusantara/read/2026/02/12/697086/polisi-ciduk-rayap-besi-jembatan-sunter), [Suara](https://www.suara.com/news/2026/01/27/082926/sisi-gelap-penjarahan-fasilitas-jakarta-antara-desakan-perut-urban-dan-lemahnya-sistem-pengawasan) |
| School lunches | 72 pupils ill in Pondok Kelapa, 265 people in Pati, 162 in Sleman in 2026; 5 to 60 °C is the danger zone | [Kompas](https://megapolitan.kompas.com/read/2026/04/05/06145691/72-siswa-keracunan-usai-makan-mbg-dapur-sppg-pondok-kelapa-ditutup), [Espos](https://regional.espos.id/162-siswa-dan-guru-di-cangkringan-sleman-keracunan-mbg-pemkab-tutup-sppg-2266037), [WHO/PAHO](https://www.paho.org/sites/default/files/2021-06/5chaves-banner_ING.pdf) |
| Telolet horn | Banned since March 2024, uses the brake air; horns taken off in West Bandung in December 2025 | [detikOto](https://oto.detik.com/berita/d-7251397/klakson-telolet-makan-korban-pemerintah-turun-tangan), [detik](https://www.detik.com/jabar/wisata/d-8277483/sudah-dilarang-bus-pariwisata-ke-lembang-masih-bandel-pakai-telolet) |
| Pacu Jalur | 204 longboats at Tepian Narosa in August 2026; the roles on board | [InfoPublik](https://infopublik.id/kategori/nusantara/985131/tepian-narosa-kembali-bergemuruh-204-jalur-berebut-gelar-pacu-jalur-2026), [detikInet](https://inet.detik.com/cyberlife/d-7993277/pacu-jalur-viral-gerakan-anak-coki-jadi-tren-tiktok-global), [Akurat](https://www.akurat.co/nasional/1306238418/bocah-penari-pacu-jalur-mendunia-ternyata-ini-perannya-di-atas-sampan) |
| Banana trees in potholes | Blora, Garum (Blitar) and Ngunut (Tulungagung) | [Republika](https://news.republika.co.id/berita/tg40vo377/protes-warga-randublatung-blora-jateng-rajin-bayar-pajak-tapi-jalan-tetap-rusak), [RRI](https://rri.co.id/malang/regional/2616431/jalan-rusak-garum-kembali-diprotes-perbaikan-segera-dimulai), [detik](https://www.detik.com/jatim/berita/d-8112324/jalan-rusak-parah-warga-ngunut-tulungagung-tanami-pohon-pisang) |
| Debt collectors, snatchers | Taking a motorbike by force is a crime; a student chased her snatcher | [Metro TV](https://www.metrotvnews.com/read/K5nC7RZn-polisi-ancam-pidana-debt-collector-yang-rampas-motor-di-jalan), [detik](https://www.detik.com/jogja/berita/d-8351252/cerita-eviana-mahasiswi-jogja-sempat-overthinking-usai-kejar-tabrak-jambret) |
| Parking men, pak ogah | Parking at minimarkets is free by rule; raids in 2026 | [detikOto](https://oto.detik.com/berita/d-8300938/diminta-bayar-parkir-liar-jangan-kasih-senyumin-aja/amp), [Metro TV](https://www.metrotvnews.com/read/NrWC833j-kerap-picu-kemacetan-pak-ogah-di-sawah-besar-terjaring-razia), [Metro TV](https://www.metrotvnews.com/read/NnjCW7Jp-pengamen-dan-pak-ogah-diangkut-satpol-pp-ke-panti-sosial) |
| Street performers | Ondel-ondel and silver people in raids, ghost costumes in Bandung | [Kompas](https://megapolitan.kompas.com/read/2025/06/21/13301231/pemprov-dki-larang-ondel-ondel-dipakai-mengamen-perajin-mau-dikemanakan), [CNN Indonesia](https://www.cnnindonesia.com/nasional/20210324192456-20-621705/satpol-pp-razia-ondel-ondel-simbol-betawi-jangan-direndahkan), [West Java](https://jabarprov.go.id/en/berita/pemkot-bandung-perketat-pengawasan-cosplay-asia-afrika-demi-kenyamanan-wisatawan-23457) |
| Floods in Jakarta | 79 neighbourhoods under water on 17 December 2026 | [Databoks](https://databoks.katadata.co.id/lingkungan/statistik/6b2353de1de81/79-rt-di-jakarta-terendam-banjir-17-desember-2026-pukul-0600-wib), [VIVA](https://www.viva.co.id/berita/metro/1950787-banjir-kiriman-ciliwung-terjang-jakarta-35-rt-terendam-hingga-ketinggian-140-cm) |
| Paper balloons | 19 reports by pilots in the 2025 Lebaran season | [Metro TV](https://www.metrotvnews.com/read/KdZCjOzR-libur-lebaran-ditjen-hubud-terima-19-laporan-pilot-terganggu-balon-udara) |
| Traffic | Bandung slowest of Indonesia; wrong-way motorbikes | [detikOto](https://oto.detik.com/berita/d-8318769/5-kota-termacet-di-indonesia-nomor-1-bukan-jakarta), [detikOto](https://oto.detik.com/foto-oto/d-8719309/aksi-menantang-maut-pemotor-lawan-arah-di-menteng) |
| Vehicles | Van taxis, automatic scooters, pickups, double-glass buses, sound trucks too wide for the road | [Republika](https://ekonomi.republika.co.id/berita/th3e2m349/blue-bird-kini-100-persen-pakai-mpv-intip-peluang-gunakan-hybrid-untuk-armada-baru), [detikOto](https://oto.detik.com/motor/d-8303946/90-persen-motor-baru-terjual-di-indonesia-jenisnya-matic-ada-model-apa-saja), [detikOto](https://oto.detik.com/mobil/d-8441389/20-mobil-terlaris-maret-2026-tak-ada-byd-atto-1-gran-max-cs-jadi-raja), [detikOto](https://oto.detik.com/berita/d-6049919/bus-double-glass-bagus-dari-luar-tapi-tidak-nyaman-dari-dalam), [detikOto](https://oto.detik.com/kendaraan-niaga/d-8011870/truk-sound-horeg-meresahkan-pemerintah-perlu-tertibkan) |
| New Year | Fireworks allowed again in Jakarta | [CNN Indonesia](https://www.cnnindonesia.com/nasional/20261201182938-20-1433810/pramono-izinkan-kembang-api-pada-perayaan-tahun-baru-2027) |

## Animals

Hens and roosters, cats, dogs, goats, buffalo, Bali cattle and pigeons live around the houses and fields. In the wild: Sumatran elephants, tigers, orangutans, macaques, deer, hornbills, eagles, egrets and butterflies,
Komodo dragons and babirusa on their own islands, cassowaries and birds of paradise in Papua, turtles on the beach at night, dolphins and gulls at sea, and fruit bats at dusk. Tame ones can be petted with **E**. Wild ones keep their distance, and nothing in the game hurts them.

## Jaga Rimba ranger missions

Step into the lime beam at the ranger post (Pos Polhut) to start the next mission. The seven missions are fictional,
but each is modelled on real forest-protection work in Indonesia today.

| Mission | What you do | Real-world background |
| --- | --- | --- |
| Padamkan Karhutla | Put out four peat fires against the clock | Peat fires return every dry season; about 2.6 million ha burned in 2015. Manggala Agni is the forestry fire brigade |
| Sekat Kanal | Dam the plantation's drainage canal in three places | Drained peat burns; canal blocking rewets it |
| Operasi Gergaji | Find the logging camp and confiscate three chainsaws | Illegal logging of hardwoods such as ulin, merbau and meranti inside protected forest |
| Hadang Truk Kayu | Stop a log truck before it reaches the harbour, then drive it to the post | Legal timber needs SVLK certification and transport documents |
| Segel Kebun Sawit | Put up seizure boards and seal the excavator | Oil palm planted inside the state forest zone; the Satgas PKH task force (2025) reclaims such estates |
| Evakuasi Orangutan | Carry a stranded orangutan to the rescue crate | All three orangutan species are critically endangered |
| Tanam Kembali | Fetch seedlings from the village nursery and replant burnt peat | Customary forest (hutan adat) was recognised as not state forest by the Constitutional Court in 2012 |

## Buru Kayu and Buru Koruptor

Two case files in Muara Kayu: follow the logs, then follow the money. All names and people are fictional;
the methods are modelled on how such cases are worked in Indonesia.

**Buru Kayu** (orange beam at Pos Gakkum, the forestry law-enforcement post)

| Case | What you do | Background |
| --- | --- | --- |
| Jejak Truk | Tail a log truck from the city's west gate to its destination without being seen | Illegal logs are laundered through sawmills with borrowed documents |
| Cek Barcode | Scan four log stacks for barcode tags | Legal logs carry barcodes registered in the SIPUHH system |
| Gerebek Sawmill | Seize the ledger, stop the saw, then stop the fleeing boss | Investigators pursue financiers with money-laundering charges |
| Tahan Tongkang | Seal three mooring lines before the barge sails | Much illegal timber leaves by sea |

**Buru Koruptor** (red beam at the Komisi Antirasuah office)

| Case | What you do | Background |
| --- | --- | --- |
| Lindungi Pelapor | Drive a whistleblower to the commission against the clock | Witness protection by LPSK |
| Jejak Uang | Collect evidence at the forestry office, the bank and the sawmill | Permit bribery is a recurring pattern in forestry cases |
| Operasi Tangkap Tangan | Stake out a hand-over, then stop the courier's car | OTT sting operations |
| Sita Aset | Seal the villa and deliver the seized supercar | Asset seizure under the money-laundering law (TPPU) |
| Antar ke Tipikor | Arrest the regent and drive him to court | Special corruption (Tipikor) courts; the orange detainee vest |

## Vehicles and physics

The driving model is hand-written (no physics engine): forward and sideways velocity are handled separately for a grippy,
slightly drifty feel, the body pitches under braking and rolls into corners on springs, wheels spin and steer,
and each car collides with buildings, lamp posts and palms as an oriented box. Pressing F walks you to the driver's door,
which swings open before you get in.

Any vehicle can be replaced by your own glTF model: drop a file named after the vehicle type (for example `sedan.glb`)
onto the game window. See [models/README.md](models/README.md) for the part names.

The family car (Lestari Keluarga), taxi, police car, ambulance, angkot, bemo, becak, motorbike, timber truck, sports car, bentor, delman, ox cart, bicycle,
fishing boat, helicopter and bush plane are detailed models of our own at real size, with a driver, turning wheels, opening doors (open vehicles have none) and lamps that light up at night.
The helicopter has a 10 m rotor and a turning tail rotor. The plane has 13.7 m wings, and its ailerons, elevator and rudder follow the controls. The 6.5 m boat floats on two bamboo
outriggers and is steered by swinging its long-shaft engine, with your own character at the handle. Aircraft still bump into things with their cabin only, not with wings or rotor. Their files live in `vehicles/` and are fetched after the game starts, so they
need a web address; opened by double-click, or if a file is missing, the simple shapes stay. Each has three levels of
detail chosen by distance. `src/vehicles.js` shows them, `tools/vehicles/` builds them, and `node test/vehicles.mjs` checks them.

## Running, falling and flying off ramps

Everything pulls on its weight, still without a physics engine:

- **On foot**: running builds up over a few steps, leans into turns and needs a few steps to stop. A jump has its own poses and the knees give on landing.
  A small drop is walked off. Keep running through a longer one and you roll over your shoulder and run on; from higher up you tumble, lie still for a moment and get up. It costs some health.
- **Knocked down**: people hit by a vehicle are swept off their feet and tumble, slide along walls and over bonnets, stay down for a while, then push themselves up or sit up first, depending on how they landed.
  Bodies are thirteen points held together by the length of the bones, so no two falls are the same. There is no blood. A hard crash throws you off a motorbike, and running out of health is a fall, not a pose.
- **Vehicles** leave the ground over the plank ramps on the sand around the city, tip their nose, land on their springs and throw up dust. A hard hit from the side turns a car over: press any direction to rock it back onto its wheels.
  A motorbike lies on its side where it fell, and stands up when you take it again.
- **Loose things**: cones, barriers, drums, crates, chairs, stools, water gallons, bins, tyres, baskets and plant pots fall, roll and get knocked about by vehicles, people and explosions. They are back in place when you return later.
  Fast vehicles also break off street lamps. In the two places in full detail, what belongs to the street itself stays fixed.

`src/fall.js` makes bodies fall, `src/loose.js` moves the loose things, and `node test/motion.mjs` checks them (`people`, `vehicles`, `street` or `file` runs one part).

## People and characters

Nineteen detailed people fill the city: thirteen Indonesians from 23 to 70 years old and six beings of our own invention. Lintang comes from the stars, Segara from the Banda Sea, Rimbun from the forest and Bara from a sea volcano;
Kunang lights the night garden, and Besi is a harbour machine that woke up. The same detailed people give out the missions and walk the streets.
**Character** on the main page is a small photo studio: choose who you are and the colours, try movements and faces, change the three lights and the blur, and look inside at the wire frame, skeleton,
skin weights, UV checker, normals and roughness. Your choice is kept with your progress, and your own character also rides the motorbike.

Every body has 27 bones and up to four of them share each point of the skin. The feet are placed with two-bone IK on kerbs and steps, the walk follows the distance really covered, and faces blink, smile and talk.
Like the vehicles, the files in `people/` are fetched after the game starts; nobody is shown before their body is ready, and somebody whose file is missing borrows another body. Only when the game is opened by double-click do the simple figures stay. `src/people.js` moves them, `src/studio.js` is the
character page, [tools/people/](tools/people/README.md) builds them, and `node test/people.mjs` checks them.

## On a phone

Phones and tablets get on-screen buttons: a joystick under the left thumb (walk or steer), dragging elsewhere to look around, and
buttons that change between walking, driving and flying. Two fingers zoom, down to first person, and a tap on a floating sign uses the thing under it. **Hide buttons** / **Show buttons** switches them while playing;
the same switch (**Phone buttons: ON / OFF**) is on the main page of a touch device and under **How to play** everywhere, and is remembered.
Everything else (map, skills, radio, settings, pause) sits behind the ☰ button, and tapping the small map opens the big one.
The game starts with **fast** graphics; the richer looks are a choice (see [Graphics options](#graphics-options)). The code is in `src/touch.js`, and `node test/touch.mjs` checks it.

## Graphics options

**Settings** (main page, `Esc`, or ☰ on a phone) opens beside the game, so you see every change at once. The game starts fast and smooth; choose Balanced or High for the richer look, or press `G` while playing to switch between the two.

| Set | What you get |
|---|---|
| Auto (at the start) | Fast and smooth. If the game still gets slow it turns more down, a few things at a time, and the page says which |
| Lowest | For old devices: simple city, no shadows, short view, few people and vehicles |
| Fast | Simple city, light shadows |
| Balanced | Nicer: detailed streets and vehicles, no film effects |
| High | Nicest: everything on, for strong devices |
| Custom | Your own choice. It appears as soon as you change one switch |

Each feature has its own switch:

- **Picture**: sharpness, smooth edges, view distance, FPS limit (30, 60 or none)
- **Light and effects**: shadows, reflections, corner shading, glow, film look, lamp light at night
- **World**: detailed streets, surface detail, trees, grass and ferns, street objects, rain and mist, smoke and dust
- **Life**: detail of people and vehicles, people on the street, traffic, animals
- **Screen**: brightness, width of view, camera shake, show FPS

**If the game lags:** press **Find what slows my device**. It draws the place where you stand with each feature taken away in turn, shows how much of the work each one is, and offers to turn down
the most expensive ones. Without the test, try Sharpness, Detailed streets, Shadows, Reflections and Corner shading first. People keep their real bodies at every setting, and a mission always gets
its animals.

The choice is kept on the device, not in the saved game. The switches are in `src/grafik.js`, what they do is in `applyGraphics` in `src/game.js`, and `node test/grafik.mjs` checks them
(`switches`, `page`, `auto` or `street` runs one part).

The glow smears bright dots over the picture, so a single dot that is "not a number" would turn the whole screen black. Graphics cards make such dots where the software drawing of a test browser
does not, for example from a power of a negative number. `node test/layar.mjs` therefore draws the game under their strict rules (`sky`, `city`, `street` or `glow` runs one part); run it after
changing any shader.

## Develop

```bash
npm install
```

```bash
npm run build
```

Source lives in `src/game.js` and `src/template.html`; the build inlines everything into `index.html`.

## Sound and radio

| Station | What it plays |
| --- | --- |
| Senja FM 98.7 | Evening pop: *Pulang Lewat Veteran*, *Payung Berdua* |
| Radio Kirana 101.4 | Dangdut koplo: *Cicilan Motor*, *Jalan Berlubang* |
| Gamelan Malam 88.0 | Gamelan: *Lintang Kirana*, *Kembang Api Laut* |
| Lofi Warung 93.3 | Slow beats for late nights: *Mi Rebus Jam Dua*, *Hujan di Atap Seng* |
| Tempo Doeloe 78.5 | Keroncong: *Bulan di Pelabuhan*, *Melati di Tepi Kali* |
| Arcade 8-bit 90.9 | Chiptune, played by the computer itself |
| Jedag FM 105.5 | Jedag-jedug for the sound trucks: *Kaca Getar*, *Jedag Jedug Lewat Jembatan* |
| Kabar Kirana 92.0 | News all day |

- **The news is about you and your island.** A police chase, an escape, an arrest, a flood, a storm, a python in a fruit stall or a mission you finish is read out, and hot news interrupts the song.
- **A station keeps its own clock.** Songs, announcers, jingles and adverts follow each other whether you listen or not. Far from the towns the reception gets worse.
- **Engines** are loops at several speeds for each kind of vehicle (car, van, sports car, moped, motorbike, scooter, bemo, diesel, long-tail boat, helicopter, plane), mixed by revs and throttle, with gears. Passing traffic bends in pitch.
- **Places**: twenty backgrounds (city, village, market, beach, harbour, forest, rice field, river, each with its night where it differs; rain, storm, rain on a tin roof, wind, fire, a crowd and more) that change with the spot, the hour and the weather. Around you sellers call, cocks crow, geckos answer, trains pass.
- **Steps** follow the ground: asphalt, tiles, gravel, grass, sand, wood, metal, water.
- **Settings > Sound** has sliders for everything, effects, surroundings, people and radio.

The files are in `suara/` (28 MB). About 5 MB are fetched after you press Play; a place or a song is fetched when it is needed. Without the files, or opened
by double-click, the computer makes simpler sounds itself (`src/suara/sintetis.js`), so the game is never silent. The code is `src/audio.js` with `src/suara/`:
`inti.js` (mixing desk and files), `mesin.js` (engines), `tempat.js` (places), `radio.js` (stations). `tools/suara/` cuts the recordings, writes and sings the songs and packs
everything; the first lines of each script say what it needs. `node test/suara.mjs` checks it (`files`, `effects`, `engines`, `places`, `radio`, `settings`, `missing`, `file` or `phone` runs one part).

**Credits.** The recordings are public domain (CC0), by [Kenney](https://kenney.nl) and 96 people on Freesound, all named in [suara/SUMBER.md](suara/SUMBER.md). Instruments: Versilian Community Sample Library (CC0), Sonic Pi samples (CC0)
and the FluidR3 GM sound bank ([MIT](https://opensource.org/license/mit), Copyright (c) 2000-2002, 2008 Frank Wen). **All voices are computer voices** ([Supertonic 3](https://huggingface.co/Supertone/supertonic-3), OpenRAIL-M): nobody spoke or sang these lines.
The songs, adverts, products and news are invented.

## Live radio

Besides the built-in game radio, the pause menu lists real Indonesian stations fetched from the public Radio Browser directory, and lets you add any stream address yourself (saved in your browser). Live streams need internet access and only play when the game is opened from `index.html` or your own web host, not inside sandboxed previews.

## Climbing, hiding and flying

- **Climb**: hold `Space` against any building wall, tree or post to climb it (hold `Shift` to climb faster). You can walk on roofs.
  To get back down, step off the edge and hold `C` to climb down — a long free fall hurts or kills.
- **Hide**: press `C` on foot beside a building to duck inside. If no police car saw you go in, the wanted level drains twice as fast and you cannot be arrested. `F` or `C` to come out.
  Sitting high in a forest tree works the same way.
- **Helicopter** (`Space` up, `C` down, `W`/`S` forward/back, `A`/`D` turn): parked on the helipads at the south-beach airstrip, the ranger post and Muara Kayu. It can land on roofs.
- **Plane** (`W` throttle, `Space` climb once fast enough, `C` descend, `A`/`D` turn): parked on the airstrip on the south beach. You must land before you can get out.

## Retro radio

Two of the game's own stations look back: **Tempo Doeloe 78.5** (keroncong) and **Arcade 8-bit 90.9** (chiptune).
The live radio list also carries ten retro presets (oldies, 80s, dangdut, chiptune) taken from the community-run [Radio Browser](https://www.radio-browser.info/) directory, in addition to the top Indonesian stations it fetches from there. Live streams need the game to be opened from a normal web page or file; they do not play inside the Claude artifact viewer.

## Jakarta Pusat — a real map

North of the island, across the **Jembatan Thamrin** bridge (drive straight north up the central avenue, or go by boat, helicopter or plane), lies a 1.44 km square of **real central Jakarta at true scale**: Monas and its park, Masjid Istiqlal, the Cathedral, Istana Merdeka, Gambir station, the Ciliwung, and the streets around Medan Merdeka. It has 888 street and footpath segments, 858 building footprints, parks and water. The HUD shows the real street or building you are at, every building can be climbed or landed on, and vehicles are parked along the streets with a helicopter beside Monas.

Limits: building heights are real only where the map records floors (about 100 buildings); the rest are estimated from footprint size. There is no traffic, pedestrians, police or missions in this district yet.

**Data and licence.** `src/jakarta.js` is generated from the [Overture Maps](https://overturemaps.org/) release 2026-12-16.0, whose streets and most buildings come from **© OpenStreetMap contributors** ([ODbL 1.0](https://opendatacommons.org/licenses/odbl/)); some building footprints come from Google Open Buildings (CC BY 4.0) and Microsoft ML Buildings (ODbL). The derived data file is shared under the same ODbL terms.

## Two places in full detail

**Alun-Alun Kirana**, where the game starts: the square with its monument, the four streets around it, and the shops and towers that look onto them. It loads behind the title screen. Every wall stands where the plain city has it, so driving, climbing, missions and traffic work as before.

**Jalan Veteran**: one Jakarta street, Jalan Veteran I beside the Ciliwung canal. Both are built with photographed materials, shaped shopfronts, food stalls, trees, overhead cables, bounced light and a wet road that mirrors the signs. Press `P`, choose **Jalan Veteran (full detail)** and press Enter.

- They need **Detailed streets** switched on (Settings; it is on in Balanced and High) and a web address: the pictures and shapes live in the `jalan/` folder, about 18 MB, and are fetched when you come near. Opened by double-click, with the switch off, or if a file is missing, the plain streets stay. The rest of the city is still plain.
- Loose objects pick one of three levels of detail by distance; a phone starts at the second, draws fewer blades of grass and renews the shadows every other frame.
- Jalan Veteran and its canal follow the real map; the shops and their names are invented, and the shopfronts are not copies of the real buildings.
- `src/jalan/` holds the code: `kit.js` has the materials, shopfronts, stalls and objects, `square.js` and `world.js` build the two places with it, `gi.js` reads the bounced light, `index.js` loads and swaps them. `tools/jalan/` rebuilds the files: `pack.mjs` shrinks models and pictures, `dump.mjs` opens the built game and saves a place's shapes, `bake.mjs` works out its bounced light (two to four minutes); both take `square` or `veteran` as the last word. They need `@gltf-transform/core`, `@gltf-transform/extensions`, `meshoptimizer`, `sharp`, `three` and `three-mesh-bvh`. Run `dump.mjs` and `bake.mjs` again after changing the shape of a place.
- `node test/jalan.mjs` checks it.

**Credits.** People: bodies, skin and basic clothes made from [MakeHuman](http://www.makehumancommunity.org) data, CC0. Models and materials: [Poly Haven](https://polyhaven.com), all CC0; the authors are named in [samples/console-look/README.md](samples/console-look/README.md). Surfaces and leaves of the open world: photographs from Poly Haven, CC0, listed in `tools/nyata/`. Contact shadows: [n8ao](https://github.com/N8python/n8ao) (CC0). Light baking: [three-mesh-bvh](https://github.com/gkjohnson/three-mesh-bvh) (MIT).

## Real surfaces and objects

Every wall, roof, road, field, rock, plank and piece of cloth in the open world wears a photographed surface, laid on by world position so nothing stretches (`src/nyata.js`).
Windows have depth and rooms behind the glass. Trees, palms, grass and ferns are built from photographed leaves (`src/pohon.js`), and
the objects (stalls, tents, excavators, lorries, huts, traditional houses, cranes, boats, lamps and more) are modelled in code (`src/benda.js`).

- An object is only built when you come near, and removed again far away, so the world starts quickly and stays light on phones.
- The pictures sit in `nyata/` (5 MB) and are fetched while the title page shows. Without them the game keeps its plain colours.
- `tools/nyata/surfaces.py` and `tools/nyata/leaves.py` make those pictures again from the originals.
- `node test/nyata.mjs` checks it.

## Skills

Press `U` to open the upgrade panel and spend cash (number keys or click) on seven skills, five levels each: **Stamina** (run speed), **Climbing**, **Swimming**, **Health** (+20 max health per level, faster recovery), **Driving** (cars, bikes, boats), **Piloting** (aircraft) and **Stealth** (police lose your trail sooner). Each level costs Rp 200.000 more than the last. Skills are kept in the browser's local storage where that is available.

## Nusantara — the Indonesian archipelago

About 1.5 km south of the island lies **all of Indonesia in its real outline**: 38 provinces from Aceh to Papua Selatan at 1 m = 1.5 km (about 3.4 km wide in the game). Fly from the south-beach airstrip or sail from the jetty. The HUD names the province you are over, 31 towns stand at their real coordinates, volcanoes and Puncak Jaya can be climbed, and forest is thick where rainforest still stands. Every mission post has a helicopter, a boat, a car and a motorbike.

One mission per island group, each built on a real, current problem there:

| Island group | Post | Mission | Problem |
| --- | --- | --- | --- |
| Sumatra | Medan | Banjir Bandang Sumatra | The floods and landslides of late November 2025 in Aceh, North and West Sumatra: fly relief to cut-off districts |
| Java | Semarang | Banjir Rob Pantura | Land subsidence and tidal flooding on the north coast: Demak, Pekalongan, North Jakarta's sea wall |
| Kalimantan | Balikpapan | Lubang Tambang | Abandoned coal pits and illegal mining in Bukit Soeharto beside the new capital |
| Sulawesi | Kendari | Laut Merah Nikel | Nickel-mining runoff at Morowali, Pomalaa and Kabaena: collect water samples |
| Papua | Jayapura | Penerbangan Perintis | Highland districts with no road: fly medicine and food to Wamena, Dekai and Agats |
| Bali & Nusa Tenggara | Denpasar | Sampah dan Kemarau | Monsoon plastic on Kuta beach, an overfull landfill, and drought on Sumba and Timor |
| Maluku | Ambon | Jaga Laut Arafura | Blast fishing and unlicensed trawlers in the Banda and Arafura seas |

The mission texts are written from general knowledge of these issues and have not been checked against sources for this project; treat figures in them as approximate.

**Data and licence.** `src/nusantara.js` holds province outlines generated from the Overture Maps release 2026-12-16.0 (divisions), built on **© OpenStreetMap contributors** data, [ODbL 1.0](https://opendatacommons.org/licenses/odbl/). `tools/` has the scripts that fetch and convert the map data.

## The living islands — weather, disasters and relief work

The Indonesian archipelago (`P` → an island, or **Where help is needed now**) has 67 towns with regional houses, 52 trunk roads with traffic, warungs, and people who
work, talk about their own island, put up umbrellas in the rain and mostly sleep at night. 27 places show a real problem of 2025 and 2026:

| Problem | Where | What it does to you |
|---|---|---|
| Floods and tidal floods | Aceh Tamiang, Demak, and low city districts when it rains | Deep water slows and pushes you, engines stall and take damage |
| Landslides | Lima Puluh Kota, Trans-Papua | Rocks roll down the slope, more of them in rain |
| Forest and peat fires | Riau, Sebangau, Ketapang | Flames burn; smoke hurts your lungs unless you wear a mask or sit in a closed car |
| Illegal logging and clearing | Kerumutan, Mentawai, Merauke | Trees fall after a shout of "AWAS!" |
| Mines | Bangka (tin), Bukit Soeharto (coal), Morowali and Weda (nickel), Buru and Nabire (gold) | Walls collapse, blasting, trucks, poisoned ponds |
| Volcanoes | Sinabung, Anak Krakatau, Merapi, Semeru, Lewotobi, Ibu | Rocks land in the red rings, ash hurts lungs and aircraft engines |
| Earthquake and sea surge | Bitung, Flores, Ambon, Jayapura | When it shakes, climb at once: the sea comes 25 seconds later |
| Drought | Nagekeo, Sumba | Thirst: drink at a warung or you slow down |
| Rubbish | Suwung, Bali | The heaps slow you and the fumes hurt |

- **Weather** follows the climate of where you are: rain, thunderstorms (lightning prefers high places; a closed car is safe), smoke haze, dry heat. Wet roads have less grip, storms push aircraft.
- **Help**: each place has three green rings. Stand in one and press `E` for a few seconds. All three done pays Rp 500.000 in all and ♥ +3, calms the place for four minutes and improves that island.
- **Island condition** (the percentage on the map) slowly falls when nobody helps. A stripped island floods deeper. It is saved with your progress.
- **Warung**: water and a mask are free, a meal costs money. In Papua a meal costs more, because goods come by plane.

Positions are real (1 unit = 1.5 km), but the places are small stand-ins and the timing is a game's, not a forecast. No real company or official is named. Some figures come from advocacy groups or
companies. `src/pulau.js` holds the places, facts, towns and roads, `src/alam.js` the weather and disasters, and `node test/alam.mjs` checks them (`world`, `danger`, `water` or `help` runs one part).

Sources, read in December 2026: [BNPB](https://www.bnpb.go.id/berita/perkembangan-situasi-dan-penanganan-bencana-di-indonesia-pada-23-desember-2026),
[Mongabay, revoked permits](https://news.mongabay.com/2026/01/indonesia-revokes-forest-and-mine-permits-over-role-in-deadly-sumatra-landslides/),
[Jakarta Post, Riau](https://www.thejakartapost.com/indonesia/2026/08/29/illegal-logging-persists-in-riau-as-wildfires-sweep-province),
[The Star, Bangka](https://www.thestar.com.my/aseanplus/aseanplus-news/2026/02/04/six-killed-in-landslide-at-illegal-tin-mine-in-indonesia039s-bangka-region),
[Mongabay Indonesia, Kelabat bay](https://mongabay.co.id/2026/07/15/nelayan-menanti-keseriusan-pemerintah-setop-tambang-timah-di-teluk-kelabat/),
[GoodStats, volcanoes](https://goodstats.id/article/daftar-gunung-api-yang-paling-sering-erupsi-2026-U3ZvH),
[NU Online, volcano alert levels](https://nu.or.id/nasional/lima-gunung-api-berstatus-siaga-aktivitas-anak-krakatau-hingga-semeru-masih-terpantau-hyiIq),
[Metro TV, volcanoes](https://www.metrotvnews.com/read/N0BCgxGB-three-indonesian-volcanoes-at-alert-level-here-s-the-latest-activity),
[CNBC Indonesia, Demak](https://www.cnbcindonesia.com/news/20260504153630-4-732062/horor-kondisi-pantura-ahy-tunjukkan-tanah-di-demak-turun-20-cm-tahun/amp),
[Bisnis, Kalimantan fires](https://kabar24.bisnis.com/read/20261013/15/2012121/bnpb-karhutla-di-kalimantan-hingga-51389-hektare),
[Mongabay Indonesia, haze](https://mongabay.co.id/2026/11/09/kebakaran-hutan-masih-membara-ini-fakta-dan-dampaknya/amp/),
[Investortrust, Bukit Soeharto](https://investortrust.id/national/114719/satgas-pkh-tertibkan-dan-kuasai-111-71-hektare-lahan-ilegal-pt-singlurus-pratama),
[Mongabay, nickel](https://news.mongabay.com/2026/05/indonesias-nickel-boom-linked-to-rising-illness-and-worker-harm-reports-find/),
[BMKG, Bitung and Ternate](https://www.bmkg.go.id/en/gempabumi/berpotensi-tsunami/20260402093324),
[ESDM, Gunung Botak](https://esdm.go.id/id/media-center/arsip-berita/kementerian-esdm-bongkar-dugaan-tambang-ilegal-di-gunung-botak-maluku),
[Jakarta Post, Bali rubbish](https://thejakartapost.com/indonesia/2026/04/30/bali-drowning-in-trash-after-landfill-closed),
[Antara, Flores](https://www.antaranews.com/berita/5742196/bmkg-ingatkan-pentingnya-respons-cepat-hadapi-tsunami),
[Metro TV, Nagekeo](https://www.metrotvnews.com/read/bJECjGPq-kemarau-panjang-di-nagekeo-ntt-bikin-warga-berebut-air-embung-dengan-ternak),
[Greenpeace, Merauke](https://www.greenpeace.org/southeastasia/press/69295/greenpeace-responds-to-the-special-envoys-announcement-on-stopping-forest-clearing-for-rice-fields/),
[CNBC Indonesia, Nabire](https://www.cnbcindonesia.com/news/20260506113252-4-732685/satgas-pkh-geruduk-tambang-emas-ilegal-di-nabire-kapal-keruk-disita),
[MerahPutih, Trans-Papua](https://www.merahputih.com/post/read/trans-papua-jayapura-wamena-longsor-di-25-titik-ratusan-kendaraan-terjebak).

## Darurat Kirana — when the exposed strike back

This is fiction set on the invented island; it depicts no real government or person.

- **Retaliation.** After a timber or corruption case there is an even chance the network sends hired men after you: black cars hunt you for 50 seconds and cannot be shaken off the usual way. Hide (`C`), climb, swim, fly or outrun them. If they catch you, you are "disappeared" (`DILENYAPKAN`) and wake up back at the hospital.
- **The emergency campaign.** Once you have closed your first corruption case, a red marker appears at the people's post on Alun-Alun Kirana:

| # | Mission | What happens |
| --- | --- | --- |
| 1 | Fitnah | The exposed regent declares an emergency and signs a false warrant. Escape the city to the customary village in the forest |
| 2 | Siarkan Bukti | Upload the evidence from the ranger post while they close in, then carry the originals across the island to the commission |
| 3 | Rakyat Bergerak | Call the market traders and the kampung to the square, on foot, while hunted |
| 4 | Perang Kirana | Everything he has is on the streets. You do not fight: survive, then stand with the crowd as the real warrant is served |

The player never attacks anyone; the campaign is won by surviving, publishing the evidence and bringing people out.

## Interaction (`E`) and police rules

A small sign floats over whatever you can use. Press `E`, or click or tap the sign:

- **Residents**: talk to them; press `E` again to give Rp 10.000. Help up someone who has been knocked down. Each kind act adds a ♥; residents who like you make the police lose your trail a little sooner (up to +30%).
- **Warung** (blue food carts around town, at the ranger post, in Muara Kayu and at the Jakarta bridge): a meal for Rp 15.000 restores 50 health.
- **Hospital**: full health for Rp 50.000.
- **Police station**: with one or two stars you can pay the fine (Rp 150.000 per star) and walk away. Three stars or more is too serious.

The police come after you when you break a rule, and the screen says which one: hitting a pedestrian, taking someone's vehicle or a police car, ramming a police car, and, when a police car is within sight, driving over 100 km/h in town or crashing hard into traffic.

## World map (`P`)

Press `P` (or `Tab`) for the full map of everything: Nusa Kirana, the forest, Muara Kayu, Jakarta Pusat and all of Nusantara. The game pauses while it is open. Zoom with the mouse wheel or `+` / `−`, move with `WASD`, the arrows or the mouse, `0` centres on you, `P` or `Esc` closes. It shows you, every mission post, the current objective with a line to it, police in pursuit, and at closer zoom the towns, landmarks, warung, hospital and police station.

## Suara Rakyat — hard lives, taxes that give nothing back

Fiction set on the invented island, built on real patterns; no real government or person is depicted.

- **Amarah rakyat** (people's anger, shown in the status line) rises slowly on its own and jumps with each piece of bad news: a tax rise, a council allowance, prices up, a budget that vanished.
- **Pajak**: every 150 seconds the regency takes a cut of your cash (5% at the start) and gives nothing back.
- At **50%** anger a protest stands at Alun-Alun Kirana. At **80%** tyres burn at four crossroads in the centre. At **100%** nobody pays tax at all.
- You bring anger down by winning for people: Suara Rakyat missions (−22 and the tax rate drops 0.7 points, down to 1%), corruption and timber cases (−12), other missions (−5), and helping or giving to residents (−1).

The **Suara Rakyat** post is the orange marker in town:

| # | Mission | What it is about |
| --- | --- | --- |
| 1 | Beras Murah | Food prices: sell rice at cost in three kampung |
| 2 | Pajak Mencekik | A 250% land-tax rise: collect signatures and deliver the petition |
| 3 | Tunjangan Dewan | The council's allowance: photograph, escape with the photos, publish |
| 4 | Aksi Damai | Marshal a peaceful march, read the demands, get an injured marcher to hospital |
| 5 | Proyek Fiktif | Projects that exist only on paper: photograph them for the commission |
| 6 | Kawal Suara | Election day: guard the tally and escort the ballot box while hunted |

Each mission opens with a real-world fact (the 2025 land-tax protests, the parliamentary allowance protests and the "17+8 demands", "Indonesia Gelap", "Peringatan Darurat"). These are written from general knowledge and were not checked against sources for this project.

## Seven Indonesian cities on real streets

Nusantara (the whole archipelago) is drawn 1,500 times smaller than life, so it has real coastlines and town positions but no room for streets. To play on real streets across the islands, seven city-centre districts are built at **true scale** (about 900 m square each) from the same OpenStreetMap data as Jakarta Pusat:

| City | Island | What is there | Missions |
| --- | --- | --- | --- |
| Medan | Sumatra | Lapangan Merdeka, Jalan Balai Kota, Centre Point | Banjir Deli, Pungli Jalanan |
| Semarang | Java | Kota Lama, Stasiun Tawang | Rob Kota Lama, Tanah Turun |
| Samarinda | Kalimantan | Mahakam riverfront, Pasar Pagi | Lubang Tambang, Banjir Mahakam |
| Makassar | Sulawesi | Balai Kota, Karebosi area | Nelayan Losari, Pasir Laut |
| Jayapura | Papua | The bay front, Mal Jayapura | Buku untuk Papua, Harga di Timur |
| Kuta | Bali | The beach lanes, Beachwalk | Sampah Kiriman, Air untuk Warga |
| Ambon | Maluku | Al Fatah Mosque, Pasar, governor's office | Pela Gandong, Kota Musik |

- **Getting there:** press `P` and a number key to travel, or walk through the red-and-white gate beside each island post in Nusantara (`E`). Each district is also an island in the same sea, so you can fly or sail to it.
- Every district has real street and building names in the HUD, parked vehicles, a helicopter, two warung, and a mission post.
- **Street life:** traffic drives along the real street lines and pedestrians walk beside them, in all seven districts and in Jakarta Pusat. They are the same cars and residents as on Nusa Kirana: they move to whichever district you are in and go home when you leave. You can talk to them, help them, take their vehicles (an offence) and run into them, as on the home island. Police pursue you here too: break a rule and patrol cars come down the real streets after you, with the same stars, escape, fine and arrest rules as at home. Mission stops are real named places.
- Water inside a district (rivers, canals, the sea edge) is painted on the ground; you can walk over it.
- The missions are fiction about issues each place is known for. No real office or person is accused of anything. The facts shown were written from general knowledge and not checked against sources.

Data: Overture Maps release 2026-12-16.0, built on OpenStreetMap (© OpenStreetMap contributors, ODbL). `tools/fetch_cities.py` and `tools/build_cities.py` regenerate `src/kota.js`.

## Going everywhere, with or without a vehicle

- **On foot:** you can swim any distance; there is no drowning. Every island and district is in the same sea.
- **By boat:** boats wait off the north and south shore of every city district, at every Nusantara island post, and around Nusa Kirana.
- **By air:** a helicopter stands in every city district and at every island post; the plane is at the Nusa Kirana airstrip.
- **From the map (`P`):** choose any of 20 places with `Q` / `E` and press `Enter` (or `1`-`9` for the first nine): Nusa Kirana, Jakarta, the seven cities, the forest, Muara Kayu the seven Nusantara islands and the place where help is needed now. If you are in a vehicle it comes with you: cars and motorbikes by ferry, boats are moored in the nearest water, aircraft are set down at the arrival point.
- **Gates:** pressing `E` at a red-and-white gate also works from the driver's seat.
- Travel is refused while the police or the regent's men are after you.

## Officers on foot

When a patrol car gets close but cannot reach you, its officer gets out (everywhere: the home island, Jakarta and the cities).

- They run after you through lanes and around corners, climb low walls, and climb after you onto roofs and trees.
- If you hide inside a building they go to where they last saw you and search; standing next to your hiding place for a few seconds, they find you.
- An officer who stays within arm's reach for about a second and a half arrests you. They run at 6.4 m/s: faster than your walk, slower than your sprint.
- While you are inside a mission's task circle they keep their distance, so mission tasks stay possible under pursuit.
- They give up when you lose your stars, drive off fast, or get more than 140 m away.

If you are arrested or killed away from the home island you wake up where it happened: at the arrival gate of that city, the Jakarta bridge end, the nearest Nusantara island post, the ranger post in the forest, or Muara Kayu. The fine or hospital bill is the same.

## Hospitals, police stations and garages in every city

Each of the seven cities and Jakarta Pusat has a hospital, a police station and a repair garage; Muara Kayu has a puskesmas and a police post.

Hospitals and police keep their real names with a playful twist (*nama plesetan*). Muara Kayu is an invented town, so its names are plain.

| City | Hospital | Based on | Police | Based on |
| --- | --- | --- | --- | --- |
| Medan | RS Murni Teguk | RS Murni Teguh | Polsek Medan Timun | Polsek Medan Timur |
| Semarang | RS Panti Wilasa Cita Rasa | RS Panti Wilasa Citarum * | Polsek Semarang Udara | Polsek Semarang Utara |
| Samarinda | RS Ibu & Anak Kos Aisyiyah | RS Ibu & Anak Aisyiyah | Polsek Mulawarung | Polsek Mulawarman |
| Makassar | RSiap Sitti Khadijah | RSIA Sitti Khadijah | Polsek Ujung Rendang | Polsek Ujung Pandang |
| Jayapura | RS Provitamin Jayapura | RS Provita Jayapura | Poldadar Papua | Polda Papua |
| Kuta | BIMSalabim Hospital | BIMC Hospital * | Satgas Santai Kuta | Satgas Pantai Kuta * |
| Ambon | RS Sumber Hidung | RS Sumber Hidup | Polsek Sirimie | Polsek Sirimau |
| Jakarta Pusat | RS YPK Mentega | RS YPK Menteng | Polsek Metro Gambreng | Polsek Metro Gambir * |

Real names and positions come from OpenStreetMap / Overture Maps places, placed on the nearest street. `*` marks a place that in reality stands outside the district, so its spot here is the game's own. The same twist applies to other hospital and police names on area labels. The game is fiction and says nothing about the real places.

- **Hospital** (`E`): full health for Rp 50.000, and where you wake up when hurt in that city. A drivable ambulance is parked beside it.
- **Police station** (`E`): pay a fine for one or two stars, and where you wake up after arrest. Two patrol cars are parked outside; taking one is an offence.
- **Garage** (green ring): drive in slowly to repair and respray, which also clears your stars (Rp 200.000).
- **Ambulance calls:** in any ambulance press `E`, reach the patient, then get them to the nearest hospital before time runs out.
- **Side jobs:** the blue light now appears in the cities too: courier, ojek (passenger) and street race.

## Players and saved progress

The title and pause screens have a **Player** panel. Each player has their own progress.

- **Players:** up to 8, each with a name and an optional 4-digit PIN. You can rename or delete them. Pressing play without choosing makes one called "Pemain".
- **What is saved:** cash, skills, story and patrol stages, job and ambulance counts, reputation, collected tokens, anger and tax, time of day, health, wanted stars, the place you were standing and the road vehicle you were driving. Skills bought before this update go to the first player.
- **When:** every few seconds while playing, on pause, and when the tab is closed or hidden. A mission you are in the middle of is not saved; it starts again from its marker.
- **Where:** in this browser only (`localStorage`). There is no server account. **Copy save code** gives a text code that **Load a code** turns back into a player on another device or browser.
- **PIN:** it stops others on a shared computer from picking your player. It is not real security: the data is readable in the browser's storage. A forgotten PIN cannot be reset from the game.

The code is in `src/users.js`.

## Sign-in and online saves
Run your own server and players can register with Google, GitHub or Microsoft and keep their progress across devices.
See [server/README.md](server/README.md). The plain `index.html` works as before, without accounts.
