"""Everything that is said aloud in the game, in Indonesian. All of it is written for this game and spoken by a computer voice.
Names of places, shops, singers and songs are invented. voice: 0-4 are higher voices, 5-9 lower ones."""
# station: (voice, speed, lines). Lines starting with a time of day are only used then; 'lagu' lines name the song that follows.
RADIO = {
 'senja': (1, 1.0, {
  'id1': 'Sembilan puluh delapan koma tujuh, Senja FM. Temani jalan pulangmu.',
  'id2': 'Kamu masih di Senja FM. Jangan buru-buru, langitnya lagi bagus.',
  'id3': 'Senja FM, musik untuk kota yang tidak pernah benar-benar tidur.',
  'dj1': 'Buat kamu yang masih terjebak di perempatan, tarik napas dulu. Lampu merahnya cuma sembilan puluh detik, kok. Rasanya saja yang sembilan tahun.',
  'dj2': 'Ada titipan salam dari Rani di Kampung Melati, buat Mas yang tiap sore beli gorengan. Katanya, jangan lupa bayar utangnya.',
  'pagi': 'Selamat pagi, Nusa Kirana. Kopinya sudah? Kalau belum, warung di pojok jalan pasti sudah buka.',
  'malam': 'Sudah malam, tapi jalanan masih ramai. Pelan-pelan saja, yang penting sampai rumah.',
  'lagu1': 'Ini dia, Layang Senja, dengan lagu Pulang Lewat Veteran.',
  'lagu2': 'Berikutnya dari Kota Hujan, judulnya Payung Berdua.'}),
 'koplo': (7, 1.12, {
  'id1': 'Seratus satu koma empat, Radio Kirana! Goyang terus, macet lupa!',
  'id2': 'Radio Kirana! Radionya wong cilik, suaranya paling asyik!',
  'id3': 'Masih bareng Mas Bejo di Radio Kirana. Yang di pojok, ayo, jempolnya mana?',
  'dj1': 'Salam goyang buat bapak-bapak sopir truk di jalur pantai. Ngopi dulu, Pak, jangan ngantuk! Muatan boleh berat, hati harus enteng.',
  'dj2': 'Kemarin ada yang tanya, Mas Bejo, kenapa harga cabai naik terus? Lho, saya ini penyiar, bukan menteri. Kalau saya menteri, sambalnya gratis!',
  'pagi': 'Pagi, pagi, pagi! Yang mau ke pasar, yang mau ke pabrik, yang mau ke sawah, semangat! Rezeki tidak ke mana, asal kita ke sana.',
  'malam': 'Malam semuanya. Yang ronda, yang jaga warung, yang masih nunggu pesanan, ini buat kalian.',
  'lagu1': 'Langsung saja, Orkes Melodi Kirana Jaya, judulnya, Cicilan Motor!',
  'lagu2': 'Nah ini yang ditunggu-tunggu. Orkes Melodi Kirana Jaya, Jalan Berlubang!'}),
 'gamelan': (6, 0.92, {
  'id1': 'Delapan puluh delapan koma nol, Gamelan Malam. Menemani sunyi.',
  'id2': 'Gamelan Malam. Dengarkan ruang di antara dua pukulan gong.',
  'dj1': 'Laras slendro punya lima nada dengan jarak yang hampir sama. Karena itu, tiap perangkat gamelan punya suara sendiri. Tidak ada dua yang persis sama.',
  'dj2': 'Gong besar selalu dipukul di akhir satu putaran. Di situlah semua nada pulang.',
  'lagu1': 'Ketawang Lintang Kirana, laras slendro.',
  'lagu2': 'Dari tanah timur, irama cepat untuk dini hari. Kembang Api Laut.'}),
 'lofi': (3, 0.95, {
  'id1': 'Lofi Warung, sembilan puluh tiga koma tiga. Kopi masih hangat, tugas masih banyak.',
  'id2': 'Kamu dengar hujan di atap seng? Itu bagian dari lagunya.',
  'dj1': 'Kalau mi instannya sudah matang, jangan lupa matikan kompornya. Terus kembali ke sini, ya.',
  'dj2': 'Tidak apa-apa kalau hari ini belum selesai. Besok warungnya buka lagi.',
  'malam': 'Yang masih begadang, minum air putih dulu segelas.'}),
 'keroncong': (9, 0.93, {
  'id1': 'Inilah Radio Tempo Doeloe, pada gelombang tujuh puluh delapan koma lima.',
  'id2': 'Tuan dan puan, selamat mendengarkan kembali irama keroncong kita.',
  'dj1': 'Konon, dahulu sebuah gerobak sapi menempuh jalan ini dalam dua jam. Sekarang, dengan mobil, ya, dua jam juga.',
  'dj2': 'Lagu berikut dipersembahkan untuk nenek di Kampung Melati, yang hari ini genap berusia delapan puluh tahun.',
  'lagu1': 'Orkes Keroncong Tjahaja Kirana, membawakan Bulan di Pelabuhan.',
  'lagu2': 'Sebuah langgam, Melati di Tepi Kali.'}),
 'arcade': (4, 1.1, {
  'id1': 'Masukkan koin. Radio delapan bit, sembilan puluh koma sembilan.',
  'id2': 'Level berikutnya! Jangan kedip!'}),
 'jedag': (5, 1.15, {
  'id1': 'Seratus lima koma lima, Jedag FM! Kencangkan sabuk, longgarkan pinggang!',
  'id2': 'Jedag FM! Kalau kaca tetangga belum getar, berarti belum kencang!',
  'id3': 'Awas bas! Ini Jedag FM!',
  'dj1': 'Ingat ya, bosku. Dekat rumah sakit, dekat sekolah, dekat tempat ibadah, kecilkan. Kita jedag-jedug, tapi tahu adat.',
  'dj2': 'Tarik, Bang! Satu kampung siap? Satu, dua, tiga!',
  'lagu1': 'Dari sound system kesayangan kita, Kaca Getar!',
  'lagu2': 'Mainkan! Jedag Jedug Lewat Jembatan!'}),
 'kabar': (0, 1.03, {
  'id1': 'Sembilan puluh dua koma nol, Kabar Kirana. Dua puluh empat jam, apa adanya.',
  'id2': 'Anda mendengarkan Kabar Kirana. Kabar dulu, gosip belakangan.',
  'buka': 'Selamat datang di Kabar Kirana. Berikut rangkuman berita untuk Anda.',
  'tutup': 'Demikian Kabar Kirana. Tetap waspada, tetap ramah, dan jangan percaya pesan berantai.'}),
}
# short news, read by the two newsreaders in turn (0, 8). They are played when the thing happens in the game, and on the news station at any time.
KABAR = {
  'kejar1': 'Kabar lalu lintas. Polisi sedang mengejar sebuah kendaraan di pusat kota. Pengguna jalan diminta menepi dan tidak merekam sambil menyetir.',
  'kejar2': 'Pengejaran masih berlangsung. Saksi mata menyebut pengemudinya nekat, tapi lupa menyalakan lampu sein.',
  'lolos': 'Kendaraan yang dikejar polisi tadi menghilang. Polisi meminta warga melapor bila melihatnya. Ciri-cirinya, ngebut.',
  'tangkap': 'Pelaku ugal-ugalan di pusat kota sudah diamankan polisi. Jalan kembali dibuka.',
  'hujan': 'Hujan turun di Nusa Kirana. Jalan licin, genangan mulai muncul. Jangan berteduh di bawah jalan layang, kasihan yang mau lewat.',
  'badai': 'Peringatan cuaca. Hujan lebat disertai petir dan angin kencang. Jauhi pohon besar, tiang listrik, dan baliho.',
  'asap': 'Kabut asap menebal. Gunakan masker dan kurangi kegiatan di luar. Petugas pemadam sudah dikirim ke titik api.',
  'panas': 'Hari ini panas sekali. Minum air putih, istirahat di tempat teduh, dan jangan tinggalkan siapa pun di dalam mobil.',
  'banjir': 'Genangan sudah setinggi lutut di beberapa kampung. Warga menyiapkan perahu, dan dapur umum mulai memasak.',
  'macet': 'Jam pulang kerja. Semua jalan menuju pusat kota padat merayap. Yang merayap motornya, yang padat emosinya.',
  'juara': 'Warga membicarakan seorang pengendara yang hari ini menolong banyak orang. Namanya belum diketahui, tapi fotonya sudah di mana-mana.',
  'korupsi': 'Dokumen anggaran yang hilang akhirnya ditemukan. Warga berkumpul di alun-alun dan menuntut agar uang rakyat dikembalikan.',
  'hutan': 'Pembalakan liar di hutan lindung terbongkar. Gergaji berhenti, dan burung rangkong kembali terlihat.',
  'damkar': 'Petugas pemadam kebakaran kembali melepas cincin dari jari seorang warga. Ini panggilan kelima hari ini. Tidak ada api.',
  'horeg': 'Karnaval suara membuat genting rumah warga bergeser. Panitia berjanji mengecilkan volume. Warga berjanji mengganti genting.',
  'ular': 'Seekor ular sanca ditemukan tidur di lapak buah. Pedagang selamat, ular selamat, mangganya tinggal separuh.',
  'harga': 'Harga beras dan cabai kembali naik. Ibu-ibu di pasar menyebut dompet mereka sekarang bisa dilipat dua kali.',
  'lubang': 'Warga menanam pohon pisang di jalan berlubang. Sudah berbuah, jalannya belum diperbaiki.',
  'kirim': 'Kabar dari Pelabuhan Karang. Gelombang cukup tinggi, kapal kecil diminta menunggu. Nelayan pulang membawa tongkol.',
}
IKLAN = {      # adverts for things that do not exist, each in one or two voices
  'kopi': [(7, 1.05, 'Ngantuk di lampu merah?'), (2, 1.05, 'Kopi Tubruk Cap Becak! Sekali teguk, langsung melek sampai lampu hijau berikutnya.'), (7, 1.05, 'Kopi Tubruk Cap Becak. Ampasnya juga semangat.')],
  'bengkel': [(6, 1.08, 'Motor mogok? Motor batuk? Motor ngambek? Bawa ke Bengkel Maju Mundur! Masuk mundur, keluar maju.'), (4, 1.1, 'Kalau tidak maju, kami dorong!')],
  'jashujan': [(3, 1.05, 'Jas Hujan Anti Badai. Tahan hujan, tahan angin, tahan omelan mertua. Tersedia ukuran berdua.')],
  'kerupuk': [(8, 1.02, 'Dengar ini?'), (8, 1.02, 'Kerupuk Kaleng Bunyi. Makan satu, satu kampung tahu.')],
  'judi': [(0, 1.0, 'Katanya sekali putar langsung kaya. Kenyataannya, sekali putar, motornya hilang. Judi daring bukan jalan keluar. Berhenti sekarang, cerita ke orang yang kamu percaya.')],
  'helm': [(9, 1.0, 'Kepala cuma satu. Helm bisa dibeli lagi. Pakai helmmu, klik talinya. Juga kalau cuma ke warung.')],
  'sampah': [(1, 1.0, 'Sungai bukan tempat sampah. Ikan tidak suka plastik, kita juga tidak suka banjir.')],
}
# voices on the street: (voice, speed, text)
JALAN = {
  'sate': (7, 0.85, 'Te... sateee!'), 'bakso': (8, 0.9, 'Baksooo, bakso!'), 'sayur': (2, 0.88, 'Sayuuur! Sayur, Bu!'), 'roti': (5, 0.92, 'Roti, rotiii!'), 'nasgor': (6, 0.95, 'Nasi goreng, nasi goreng!'), 'tahu': (9, 1.05, 'Tahu anget, tahu anget! Baru diangkat dari wajan, seribuan saja!'),
  'rongsok': (8, 1.0, 'Rongsok, rongsok! Kardus, besi tua, panci bocor!'), 'buah': (3, 1.0, 'Mangganya manis, Kak! Boleh dicoba dulu!'), 'ikan': (0, 1.05, 'Ikan segar, ikan segar! Baru turun dari perahu!'), 'murah': (4, 1.1, 'Ayo, murah, murah! Tiga sepuluh ribu!'), 'esdoger': (5, 1.0, 'Es, es, esnya, Kak! Panas-panas begini!'),
  'angkot1': (7, 1.15, 'Terminal, terminal, terminal! Masih kosong, Bu!'), 'angkot2': (5, 1.1, 'Ayo, masuk, masuk! Geser sedikit, Mbak!'), 'kiri': (2, 1.0, 'Kiri, Bang!'), 'parkir1': (6, 1.1, 'Terus, terus, terus. Kanan dikit. Hop!'), 'parkir2': (6, 1.05, 'Dua ribu, Bos!'),
  'awas1': (2, 1.15, 'Awas!'), 'awas2': (7, 1.1, 'Woi, awas!'), 'awas3': (5, 1.15, 'Hati-hati, dong!'), 'awas4': (3, 1.15, 'Ya ampun, pelan-pelan!'), 'awas5': (8, 1.1, 'Minggir, minggir!'), 'awas6': (0, 1.1, 'Aduh!'), 'awas7': (9, 1.1, 'Astaga!'), 'awas8': (4, 1.15, 'Lihat-lihat kalau jalan!'), 'awas9': (6, 1.1, 'Hei! Matanya di mana?'), 'awas10': (1, 1.1, 'Kaget aku!'),
  'pol1': (6, 1.1, 'Berhenti! Pinggirkan kendaraannya!'), 'pol2': (8, 1.1, 'Jangan lari! Polisi!'), 'pol3': (9, 1.05, 'Semua unit, target bergerak ke arah alun-alun.'), 'pol4': (0, 1.08, 'Target masih terlihat. Jaga jarak, jangan membahayakan warga.'), 'pol5': (9, 1.05, 'Target hilang. Sisir gang-gangnya.'), 'pol6': (6, 1.05, 'Sudah, tenang. Ikut kami dulu.'),
  'halo1': (2, 1.0, 'Selamat siang!'), 'halo2': (7, 1.0, 'Mau ke mana, Mas?'), 'halo3': (3, 1.0, 'Halo, Kak!'), 'halo4': (9, 0.95, 'Mari, mampir dulu.'), 'halo5': (5, 1.0, 'Wah, apa kabar?'), 'halo6': (1, 1.0, 'Hati-hati di jalan, ya.'), 'halo7': (8, 1.0, 'Panas ya, hari ini.'), 'halo8': (4, 1.0, 'Permisi!'), 'halo9': (0, 1.0, 'Sudah makan belum?'), 'halo10': (6, 1.0, 'Siap, Bos!'),
  'terima1': (3, 1.0, 'Terima kasih banyak!'), 'terima2': (8, 1.0, 'Wah, makasih ya, Mas!'), 'terima3': (1, 1.0, 'Semoga rezekinya lancar.'), 'sorak1': (5, 1.1, 'Mantap!'), 'sorak2': (2, 1.1, 'Hore!'), 'sorak3': (7, 1.1, 'Ayo! Ayo!'), 'telolet': (4, 1.15, 'Om, telolet, Om!'), 'ampun': (7, 1.1, 'Ampun, Bang! Ampun!'), 'tolong': (2, 1.05, 'Tolong! Tolong!'), 'maling': (3, 1.1, 'Jambret! Jambret!'),
  'kapal': (1, 0.95, 'Perhatian. Kapal menuju pulau seberang segera diberangkatkan. Penumpang dimohon naik ke kapal.'), 'bandara': (3, 0.95, 'Perhatian. Penumpang tujuan Nusa Seberang dipersilakan masuk ke pesawat.'),
}
# everyday talk, many voices over each other: the murmur of a market, a food stall and a square. Nobody is meant to follow it.
RAMAI = ['Berapa sekilo, Bu? Kemarin masih dua puluh ribu.', 'Kalau ambil dua, saya kasih lima belas.', 'Iya, anak saya sudah kelas tiga sekarang.', 'Nanti sore ada rapat di balai warga, jangan lupa.', 'Cabainya pedas tidak, Pak?', 'Pedas sekali, Bu, sudah banyak korbannya.', 'Tadi pagi air naik lagi sampai ke teras.', 'Katanya jalannya mau diperbaiki bulan depan. Katanya.',
 'Kopi satu, gulanya sedikit saja.', 'Gorengannya masih hangat, silakan, silakan.', 'Motornya saya titip sebentar, ya.', 'Saya tunggu dari tadi, angkotnya tidak lewat-lewat.', 'Uangnya pas saja, Kak, tidak ada kembalian.', 'Eh, itu bukannya anaknya Bu Siti?', 'Besok kita masak yang banyak, ada tamu dari kampung.', 'Ikan tongkolnya baru datang, masih segar.',
 'Wah, mahal sekali. Boleh kurang sedikit?', 'Harganya sudah pas, Bu, untungnya tinggal seribu.', 'Sudah, duduk dulu, minum dulu.', 'Kemarin listriknya mati dari jam enam.', 'Bungkus dua, yang satu jangan pakai sambal.', 'Semalam bolanya seru sekali, sampai perpanjangan waktu.', 'Ayo cepat, nanti hujan.', 'Titip salam buat ibu, ya.',
 'Tomatnya setengah kilo, bawang merahnya seperempat.', 'Sinyalnya hilang terus di sini.', 'Katanya mau pindah ke kota, jadi tidak?', 'Jadi, tapi tunggu panen dulu.', 'Ya begitulah, namanya juga usaha.', 'Permisi, permisi, numpang lewat.']
