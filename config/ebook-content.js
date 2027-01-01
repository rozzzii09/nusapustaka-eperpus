'use strict';

/**
 * Modul konten e-book untuk roziE-perpus.
 * Menyediakan teks bacaan 3 bab untuk 24 buku bawaan serta parser bab
 * untuk konten kustom yang diinput admin melalui kolom buku.konten_ebook.
 *
 * Catatan hak cipta: seluruh bab di bawah merupakan ringkasan edukatif dan
 * catatan bacaan orisinal berbahasa Indonesia untuk keperluan perpustakaan kampus.
 */

const EBOOK_LIBRARY = {
  'BK-2026-001': [
    {
      judul: 'Bab 1: Mengenali Apa yang Bisa Kita Kendalikan',
      paragraf: [
        'Banyak orang kelelahan secara mental bukan semata karena masalah yang berat, melainkan karena terlalu lama memikirkan hal di luar kendali. Komentar orang lain, kemacetan pagi, cuaca mendadak, atau keputusan atasan sering menyita energi lebih besar daripada tindakan nyata yang bisa kita lakukan.',
        'Filsafat Stoa menawarkan satu pemisahan sederhana yang disebut dikotomi kendali. Di satu sisi ada hal-hal yang sepenuhnya berada di tangan kita, seperti opini, niat, usaha belajar, dan cara merespons situasi. Di sisi lain ada hal-hal yang tidak bisa kita paksa sesuai keinginan.',
        'Ketika perhatian mulai berpindah dari kekhawatiran menuju tindakan yang berada dalam kendali, kecemasan biasanya menurun. Kita tidak lagi menghabiskan hari untuk berharap orang lain berubah, tetapi mulai menata langkah sendiri yang lebih tenang dan jelas.',
      ],
    },
    {
      judul: 'Bab 2: Memberi Jeda Sebelum Bereaksi',
      paragraf: [
        'Di antara kejadian dan emosi, sebenarnya selalu ada ruang jeda. Emosi seperti marah atau panik sering muncul cepat karena otak langsung memberi label buruk pada suatu peristiwa. Padahal kejadian itu sendiri netral sampai kita menafsirkannya.',
        'Latihan praktis yang mudah dicoba adalah metode S-T-A-R: berhenti sejenak (Stop), pikirkan apakah tafsir kita sesuai fakta (Think), pertimbangkan pilihan respons (Assess), lalu baru bertindak (Respond). Kebiasaan ini sangat membantu saat menghadapi pesan singkat yang terdengar ketus atau kritik tajam di depan kelas.',
        'Menjadi tenang bukan berarti tidak punya perasaan atau berpura-pura baik-baik saja. Stoikisme justru mengajak kita mengenali emosi yang muncul dengan jujur, lalu memilih tindakan yang tidak kita sesali esok hari.',
      ],
    },
    {
      judul: 'Bab 3: Melatih Ketahanan dalam Keseharian',
      paragraf: [
        'Mental yang kuat jarang terbentuk dari nasihat panjang, melainkan dari latihan kecil yang diulang tiap hari. Membiasakan diri menulis refleksi singkat di malam hari membantu kita melihat kejadian apa yang memicu emosi dan bagian mana yang sebenarnya bisa ditangani lebih baik.',
        'Prinsip penting lainnya adalah membayangkan kemungkinan terburuk secara wajar agar tidak mudah panik ketika rencana meleset. Saat kita sudah punya cadangan tindakan bila presentasi gagal atau proyek tertunda, rasa takut biasanya kehilangan daya tekannya.',
        'Pada akhirnya, ketenangan bukan tujuan akhir yang bebas masalah. Ia adalah keterampilan merawat pikiran supaya tetap jernih di tengah kesibukan kuliah, pekerjaan, dan hubungan sosial sehari-hari.',
      ],
    },
  ],
  'BK-2026-002': [
    {
      judul: 'Bab 1: Mengapa Kode Mudah Dibaca Itu Penting',
      paragraf: [
        'Sebagian besar waktu programmer bukan habis untuk menulis fitur baru, melainkan untuk membaca ulang kode lama. Saat sebuah fungsi sulit dipahami, perubahan kecil bisa menimbulkan bug baru yang memakan waktu berjam-jam untuk dilacak.',
        'Kode yang bersih tidak harus terlihat pintar atau memakai trik singkat yang membingungkan. Justru sebaliknya, kode yang baik terasa jelas saat dibaca rekan satu tim tanpa perlu penjelasan panjang lewat pesan chat.',
        'Kebiasaan menulis nama variabel yang menjelaskan maksud adalah langkah paling cepat meningkatkan keterbacaan. Nama seperti "daysSinceLastLogin" jauh lebih berguna daripada singkatan "d" yang memaksa pembaca menebak isi datanya.',
      ],
    },
    {
      judul: 'Bab 2: Fungsi Kecil dengan Satu Tugas',
      paragraf: [
        'Fungsi yang terlalu panjang biasanya mencampur validasi input, perhitungan bisnis, kueri database, dan format tampilan dalam satu blok. Ketika salah satu bagian berubah, risiko merusak bagian lain ikut naik.',
        'Pecahlah fungsi besar menjadi potongan kecil yang masing-masing mengerjakan satu tugas jelas. Pastikan juga tingkat abstraksi di dalam satu fungsi konsisten sehingga alur logikanya terbaca dari atas ke bawah seperti paragraf yang rapi.',
        'Komentar sebaiknya menjelaskan alasan di balik keputusan teknis, bukan mengulang apa yang sudah tampak di baris kode. Bila kode sudah perlu komentar panjang untuk menjelaskan cara kerjanya, biasanya kode itu bisa disederhanakan terlebih dahulu.',
      ],
    },
    {
      judul: 'Bab 3: Menjaga Kebersihan Lewat Refactoring dan Tes',
      paragraf: [
        'Aturan Boy Scout menyarankan hal sederhana: tinggalkan kode dalam kondisi sedikit lebih rapi daripada saat pertama kali kita membukanya. Tidak perlu merombak seluruh proyek sekaligus; cukup bersihkan bagian yang sedang disentuh.',
        'Refactoring aman hanya bisa dilakukan jika kita punya pengujian otomatis yang cepat dijalankan. Pengujian tersebut berfungsi sebagai jaring pengaman yang langsung memberi tahu ketika perubahan merusak perilaku lama.',
        'Dengan menggabungkan penamaan yang jujur, fungsi ringkas, dan tes otomatis, proyek perangkat lunak akan tetap enak dikembangkan meski anggota tim bertambah dan jadwal rilis makin padat.',
      ],
    },
  ],
  'BK-2026-003': [
    {
      judul: 'Bab 1: Minke dan Pertemuan dengan Dunia Baru',
      paragraf: [
        'Berlatar akhir abad ke-19 di Hindia Belanda, kisah ini dibuka dari sudut pandang Minke, seorang pemuda pribumi yang beruntung bisa mengenyam pendidikan sekolah Eropa. Kemampuannya membaca dan menulis membuatnya cepat menyerap gagasan modern tentang ilmu pengetahuan dan keadilan.',
        'Namun status pribumi tetap menempatkannya pada posisi yang timpang di hadapan hukum kolonial. Di sekolah ia dipuji sebagai murid cerdas, tetapi di luar gerbang sekolah ia masih bisa diperlakukan rendah oleh mereka yang berkuasa.',
        'Perjalanan Minke berubah ketika ia diajak berkunjung ke kediaman keluarga Mellema. Di sana ia bertemu Annelies dan ibunya, Nyai Ontosoroh, sosok perempuan tangguh yang membalik anggapan umum tentang kaum terjajah.',
      ],
    },
    {
      judul: 'Bab 2: Belajar Melawan Lewat Pengetahuan',
      paragraf: [
        'Nyai Ontosoroh tidak pernah duduk di bangku sekolah formal, tetapi ia menguasai pembukuan, manajemen pertanian, dan bahasa Belanda dengan tekun. Ia membuktikan bahwa martabat manusia tidak ditentukan oleh asal darah atau gelar yang diberikan penguasa.',
        'Melalui percakapan panjang bersama Nyai Ontosoroh, Minke mulai menyadari bahwa pendidikan seharusnya bukan sekadar tangga menuju jabatan nyaman. Pengetahuan juga menjadi alat untuk memahami ketimpangan sosial yang selama ini dianggap wajar.',
        'Konflik memuncak ketika aturan hukum kolonial dipakai untuk merampas hak atas tanah dan keluarga. Minke dan Nyai Ontosoroh terpaksa menghadapi kenyataan bahwa suara keadilan sering kalah bila tidak diperjuangkan bersama.',
      ],
    },
    {
      judul: 'Bab 3: Harga Diri dan Awal Kesadaran Bangsa',
      paragraf: [
        'Pengalaman pahit di pengadilan menjadi titik balik kedewasaan Minke. Ia belajar bahwa diam di hadapan ketidakadilan hanya memperpanjang penindasan bagi generasi berikutnya.',
        'Roman ini menonjolkan pentingnya tulisan dan pers sebagai ruang perjuangan pikiran. Lewat bahasa, pengalaman pribadi seorang pemuda diangkat menjadi potret bersama sebuah masyarakat yang mulai bangun dari tidur panjang.',
        'Pembaca masa kini tetap bisa memetik pelajaran yang dekat: berpihak pada akal sehat, menghormati hak orang lain tanpa melihat latar belakang, dan berani bersuara ketika melihat kepincangan di sekitar.',
      ],
    },
  ],
  'BK-2026-004': [
    {
      judul: 'Bab 1: Kekuatan Perubahan Kecil 1 Persen',
      paragraf: [
        'Kita sering mengira perubahan besar membutuhkan tekad luar biasa dan hasil yang langsung terlihat dalam seminggu. Kenyataannya, kebiasaan sehari-hari bekerja seperti bunga majemuk yang efeknya terasa setelah berminggu-minggu dan berbulan-bulan.',
        'Memperbaiki satu hal kecil sebesar 1 persen setiap hari mungkin terasa sepele pada minggu pertama. Namun jika diulang terus selama satu tahun, akumulasi perubahan tersebut jauh melampaui usaha besar yang hanya bertahan tiga hari.',
        'Kuncinya adalah berfokus pada sistem, bukan sekadar target. Target memberi tahu hasil yang ingin dicapai, sedangkan sistem adalah rangkaian proses kecil yang benar-benar menentukan apakah kita sampai ke sana.',
      ],
    },
    {
      judul: 'Bab 2: Empat Hukum Perubahan Perilaku',
      paragraf: [
        'Setiap kebiasaan mengikuti empat tahap: petunjuk (cue), keinginan (craving), respons (response), dan ganjaran (reward). Untuk membangun kebiasaan baik, buatlah ia terlihat jelas, menarik, mudah dilakukan, dan memuaskan.',
        'Lingkungan sering lebih berpengaruh daripada motivasi. Jika ingin rutin membaca buku sebelum tidur, letakkan buku langsung di atas bantal dan jauhkan ponsel dari jangkauan tangan.',
        'Ketika memulai kebiasaan baru, pakai aturan dua menit: kecilkan langkah pertama sampai sangat mudah dilakukan, misalnya membaca satu halaman atau membuka buku catatan kuliah selama dua menit.',
      ],
    },
    {
      judul: 'Bab 3: Identitas dan Konsistensi Jangka Panjang',
      paragraf: [
        'Perubahan paling tahan lama terjadi ketika ia terhubung dengan identitas diri. Ada perbedaan besar antara berkata "saya sedang mencoba membaca" dan "saya adalah orang yang gemar membaca setiap malam".',
        'Setiap tindakan kecil adalah suara dukungan untuk identitas baru yang sedang kita bangun. Kita tidak perlu menunggu sempurna seratus persen; yang penting adalah tidak melewatkan kebiasaan dua hari berturut-turut.',
        'Ketika jadwal berantakan, kembali segera ke versi paling kecil dari kebiasaan tersebut. Konsistensi sederhana jauh lebih berharga dibanding semangat tinggi yang cepat padam.',
      ],
    },
  ],
  'BK-2026-005': [
    {
      judul: 'Bab 1: Keandalan, Skalabilitas, dan Keterawatan',
      paragraf: [
        'Aplikasi modern jarang sekadar menampilkan halaman statis. Di balik layar, sistem harus menyimpan data, melayani banyak permintaan bersamaan, dan tetap berjalan meski sebagian server mengalami gangguan.',
        'Tiga ukuran utama dalam merancang arsitektur data adalah keandalan (reliable), skalabilitas (scalable), dan keterawatan (maintainable). Sistem andal tetap berfungsi benar saat terjadi kesalahan perangkat keras maupun manusia.',
        'Sebelum memilih teknologi canggih, engineer perlu memahami pola beban kerja terlebih dahulu: seberapa sering data dibaca, seberapa sering ditulis, dan bagaimana ukuran data tumbuh selama satu tahun ke depan.',
      ],
    },
    {
      judul: 'Bab 2: Model Data dan Penyimpanan',
      paragraf: [
        'Pilihan model data sangat memengaruhi cara tim menulis kode dan kueri. Database relasional seperti PostgreSQL dan MySQL sangat kuat untuk data terstruktur yang saling terhubung, seperti transaksi peminjaman dan keanggotaan.',
        'Sementara itu, penyimpanan dokumen dan indeks pencarian cocok untuk data yang strukturnya lebih lentur atau membutuhkan pencarian teks cepat. Di banyak aplikasi nyata, kedua pendekatan ini bisa dipakai berdampingan.',
        'Di balik antarmuka kueri, mesin penyimpanan menggunakan struktur seperti B-Tree dan LSM-Tree agar pembacaan maupun penulisan ribuan baris tetap cepat pada media penyimpanan disk.',
      ],
    },
    {
      judul: 'Bab 3: Replikasi, Partisi, dan Konsistensi',
      paragraf: [
        'Ketika satu server database tidak lagi cukup, data biasanya disalin ke beberapa node (replikasi) agar ketersediaan meningkat dan jarak jaringan ke pengguna berkurang. Tantangannya muncul saat salinan tersebut tertinggal beberapa detik.',
        'Untuk data yang terlampau besar bagi satu mesin, dataset dibagi menjadi beberapa potongan kecil yang disebut partisi atau shard. Desain kunci partisi yang tepat mencegah satu server menanggung beban berlebih.',
        'Memahami kompromi antara konsistensi ketat dan latensi rendah membantu developer mengambil keputusan arsitektur yang masuk akal sesuai kebutuhan bisnis, bukan sekadar mengikuti tren.',
      ],
    },
  ],
  'BK-2026-006': [
    {
      judul: 'Bab 1: Persahabatan di Rumah Seyegan',
      paragraf: [
        'Novel ini membawa pembaca kembali ke Yogyakarta pada awal 1990-an. Biru Laut dan teman-teman mahasiswanya hidup sederhana di sebuah rumah kontrakan yang dipenuhi tumpukan buku, diskusi panjang, dan cita-cita tentang kebebasan berbicara.',
        'Detail kecil seperti aroma masakan rumahan, lagu yang diputar larut malam, dan kehangatan keluarga membuat para tokohnya terasa sangat dekat. Mereka bukan pahlawan tanpa rasa takut, melainkan anak muda biasa yang peduli pada nasib banyak orang.',
        'Pembaca perlahan diajak merasakan ketegangan zaman ketika diskusi sastra dan solidaritas sosial mulai dianggap ancaman oleh aparat berwenang.',
      ],
    },
    {
      judul: 'Bab 2: Malam Penangkapan dan Ketidakpastian',
      paragraf: [
        'Situasi berubah drastis ketika ruang gerak kelompok aktivis makin sempit. Penangkapan mendadak memisahkan Biru Laut dari sahabat dan keluarganya tanpa kejelasan hukum maupun tempat penahanan.',
        'Struktur penceritaan bergeser pada sudut pandang Asmara Jati, adik Laut yang terus mencari kepastian di tengah kebisuan. Setiap pertemuan dengan keluarga korban lain memperlihatkan betapa panjang duka yang harus ditanggung orang yang ditinggalkan.',
        'Di sini buku menunjukkan sisi lain dari sejarah besar: bukan hanya tanggal dan peristiwa di berita, melainkan kursi makan yang selalu kosong setiap Minggu sore.',
      ],
    },
    {
      judul: 'Bab 3: Merawat Ingatan Bersama',
      paragraf: [
        'Di tengah kehilangan, para sahabat dan keluarga memilih menolak lupa. Mengumpulkan potongan cerita, menjaga komunikasi, dan merawat ingatan menjadi bentuk keberanian tersendiri agar peristiwa serupa tidak terulang.',
        'Bahasa yang tenang namun jujur membuat kisah berat tetap mudah diikuti hingga halaman terakhir. Pembaca diajak merenungkan makna kebebasan sipil yang hari ini mungkin terasa biasa.',
        'Buku ini menjadi pengingat bahwa sejarah bangsa selalu terdiri dari kisah manusia nyata yang pantas didengar dan dihormati.',
      ],
    },
  ],
  'BK-2026-007': [
    {
      judul: 'Bab 1: Perilaku Mengalahkan Rumus Rumit',
      paragraf: [
        'Keberhasilan mengelola uang ternyata lebih dekat dengan perilaku sehari-hari daripada kemampuan berhitung tingkat tinggi. Seseorang berpenghasilan biasa yang disiplin menabung dan sabar bisa jauh lebih tenang daripada orang berpendapatan besar yang hidup penuh tekanan utang.',
        'Setiap orang tumbuh dengan pengalaman ekonomi yang berbeda. Apa yang terasa aman bagi satu keluarga bisa terasa berisiko bagi keluarga lain, sehingga menilai keputusan finansial orang lain dengan kacamata sendiri sering kali keliru.',
        'Langkah awal paling sehat adalah mengenali batas "cukup". Tanpa definisi cukup yang jelas, pencapaian baru hanya akan mendorong standar gaya hidup terus naik.',
      ],
    },
    {
      judul: 'Bab 2: Kekayaan yang Tidak Terlihat',
      paragraf: [
        'Ada perbedaan besar antara terlihat kaya dan benar-benar memiliki kebebasan finansial. Mobil mahal dan barang mewah menunjukkan uang yang sudah dibelanjakan, sedangkan tabungan dan investasi adalah uang yang masih bertahan di tangan pemiliknya.',
        'Kebebasan paling berharga dari pengelolaan uang yang baik adalah kendali atas waktu. Memiliki dana darurat memberi ruang bernapas ketika terjadi keadaan mendadak atau saat ingin berpindah ke pekerjaan yang lebih baik.',
        'Menyisihkan sebagian kecil pendapatan secara rutin tanpa menunggu sisa di akhir bulan adalah kebiasaan sederhana yang sangat efektif untuk membangun ruang aman tersebut.',
      ],
    },
    {
      judul: 'Bab 3: Memberi Ruang untuk Kesalahan',
      paragraf: [
        'Tidak ada rencana keuangan yang berjalan persis sesuai hitungan kertas. Selalu sisakan ruang kesalahan (margin of safety) supaya kejutan hidup tidak langsung mengguncang stabilitas bulanan.',
        'Waktu panjang dan ketenangan pikiran jauh lebih berharga dibanding mengejar keuntungan cepat yang berisiko tinggi. Rencana yang cukup baik tetapi mampu dijalankan selama bertahun-tahun akan mengalahkan strategi agresif yang mudah runtuh.',
        'Kelola uang agar hidup menjadi lebih tenang dan bermanfaat, bukan sebaliknya.',
      ],
    },
  ],
  'BK-2026-008': [
    {
      judul: 'Bab 1: Revolusi Kognitif dan Kekuatan Cerita',
      paragraf: [
        'Sekitar tujuh puluh ribu tahun lalu, Homo sapiens masih menjadi spesies biasa di antara manusia purba lainnya. Keunggulan utama yang mengubah segalanya adalah kemampuan berbahasa untuk berbagi informasi rumit dan membangun cerita bersama.',
        'Melalui imajinasi kolektif, jutaan manusia yang tidak saling mengenal bisa bekerja sama dalam aturan yang sama. Negara, hukum, perusahaan, hingga uang adalah kesepakatan bersama yang hanya kuat karena dipercaya banyak orang.',
        'Kemampuan bekerja sama dalam skala besar inilah yang memungkinkan lahirnya kota, sistem pendidikan, dan jaringan perdagangan lintas benua.',
      ],
    },
    {
      judul: 'Bab 2: Dari Pertanian ke Era Sains',
      paragraf: [
        'Revolusi pertanian menyediakan lebih banyak makanan bagi populasi manusia, tetapi juga membawa pekerjaan berat, ketergantungan pada panen, dan munculnya hierarki sosial yang kaku.',
        'Berabad-abad kemudian, revolusi sains mengubah cara manusia menghadapi ketidaktahuan. Alih-alih menganggap semua jawaban sudah lengkap di masa lalu, sains berani mengakui bahwa masih banyak hal yang belum diketahui lalu mengujinya lewat pengamatan.',
        'Gabungan antara rasa ingin tahu ilmiah, dukungan pendanaan, dan teknologi cetak mempercepat penemuan yang mengubah wajah dunia modern dalam waktu relatif singkat.',
      ],
    },
    {
      judul: 'Bab 3: Pertanyaan untuk Masa Depan',
      paragraf: [
        'Di bagian akhir, pembaca diajak berhenti sejenak dan mengajukan pertanyaan penting: apakah kemajuan teknologi otomatis membuat manusia lebih bahagia dan lebih bijak?',
        'Sejarah memberi kita konteks luas bahwa cara hidup hari ini bukanlah satu-satunya kemungkinan. Banyak kebiasaan modern yang baru muncul beberapa dekade lalu dan terus berubah.',
        'Dengan memahami perjalanan panjang umat manusia, kita dapat menilai perkembangan zaman secara lebih tenang dan kritis.',
      ],
    },
  ],
  'BK-2026-009': [
    {
      judul: 'Bab 1: Hierarki Visual Sebelum Warna',
      paragraf: [
        'Kesalahan paling sering saat merancang antarmuka adalah langsung menambahkan banyak warna, bayangan tebal, dan dekorasi. Padahal tampilan yang enak dilihat dimulai dari kejelasan hierarki informasi.',
        'Mulailah mendesain dalam warna hitam putih terlebih dahulu. Gunakan variasi ukuran teks, ketebalan font, dan warna abu-abu untuk membedakan mana informasi utama, pendukung, dan catatan kecil.',
        'Ketika struktur halaman sudah jelas tanpa bantuan warna mencolok, warna aksen cukup dipakai secara hemat pada tombol utama dan elemen penting yang perlu langsung ditemukan pengguna.',
      ],
    },
    {
      judul: 'Bab 2: Spasi, Tipografi, dan Keterbacaan',
      paragraf: [
        'Ruang kosong bukan area yang terbuang percuma. Jarak yang lega antar kartu dan paragraf membantu mata pengguna memindai halaman dengan cepat tanpa merasa sesak.',
        'Gunakan skala ukuran jarak dan font yang terbatas agar ritme tampilan konsisten di seluruh halaman. Untuk teks panjang, jaga lebar baris di kisaran 45 sampai 75 karakter dengan jarak antar baris sekitar 1,5 sampai 1,8.',
        'Pilih kontras warna teks dan latar belakang yang nyaman dibaca baik di ruangan terang maupun saat layar dipakai pada malam hari.',
      ],
    },
    {
      judul: 'Bab 3: Kedalaman dan Detail Kecil yang Rapi',
      paragraf: [
        'Tidak semua pemisah butuh garis border gelap. Terkadang perubahan warna latar yang sangat halus antara panel dan permukaan kartu sudah cukup menciptakan pemisahan yang bersih.',
        'Perhatikan juga konsistensi sudut membulat, perataan teks dengan angka tabular pada statistik, serta kondisi kosong (empty state) yang tetap ramah dan jelas memberi tahu langkah berikutnya.',
        'Perbaikan kecil yang dilakukan secara disiplin pada setiap komponen biasanya menghasilkan perbedaan visual yang jauh lebih terasa dibanding menambahkan efek rumit.',
      ],
    },
  ],
  'BK-2026-010': [
    {
      judul: 'Bab 1: Pantai Samudra Kosmik',
      paragraf: [
        'Alam semesta memiliki skala yang hampir sulit dibayangkan oleh pikiran sehari-hari. Bumi tempat kita tinggal hanyalah satu planet kecil yang mengorbit satu bintang biasa di antara ratusan miliar bintang di galaksi Bima Sakti.',
        'Meski tampak kecil, rasa ingin tahu manusia berhasil menembus batas tersebut. Lewat teleskop, perhitungan matematis, dan misi luar angkasa, kita dapat mempelajari cahaya dari galaksi yang jaraknya jutaan tahun cahaya.',
        'Pendekatan populer yang hangat membuat astronomi terasa bukan hanya milik ilmuwan laboratorium, melainkan milik siapa saja yang pernah menatap langit malam.',
      ],
    },
    {
      judul: 'Bab 2: Cahaya, Bintang, dan Unsur Kehidupan',
      paragraf: [
        'Bintang tidak sekadar titik terang penghias langit. Di inti bintang terjadi reaksi fusi yang membentuk unsur-unsur penting seperti karbon, nitrogen, dan oksigen yang kemudian tersebar saat bintang tua meledak.',
        'Artinya, unsur kimia yang menyusun tubuh manusia, air di lautan, dan batu di pegunungan berasal dari materi bintang yang berusia miliaran tahun.',
        'Melihat hubungan antara fisika bintang dan kehidupan di Bumi memberi rasa kagum sekaligus tanggung jawab terhadap keberlangsungan planet ini.',
      ],
    },
    {
      judul: 'Bab 3: Merawat Semangat Bertanya',
      paragraf: [
        'Sains bukan sekadar daftar fakta yang dihafal untuk ujian. Ia adalah cara berpikir yang mengutamakan bukti, keterbukaan terhadap koreksi, dan keberanian menguji dugaan sendiri.',
        'Sejarah menunjukkan bahwa kemajuan besar sering lahir dari kerja sama lintas budaya dan kesabaran menyalin, menerjemahkan, serta mengembangkan pengetahuan dari generasi ke generasi.',
        'Selama kita menjaga rasa ingin tahu dan kerendahan hati intelektual, ruang untuk belajar tidak akan pernah habis.',
      ],
    },
  ],
  'BK-2026-011': [
    {
      judul: 'Bab 1: Kepemilikan dan Sikap Profesional',
      paragraf: [
        'Menjadi programmer yang andal dimulai dari cara menyikapi masalah. Alih-alih langsung menyalahkan alat atau rekan kerja ketika terjadi bug, biasakan datang dengan opsi solusi yang konkret.',
        'Prinsip DRY (Don\'t Repeat Yourself) mengingatkan kita agar setiap pengetahuan penting di sistem hanya memiliki satu sumber kebenaran. Saat aturan bisnis berubah, kita cukup mengubah satu tempat tanpa memburu salinannya di sepuluh file berbeda.',
        'Pelajari juga alat kerja harian seperti editor kode, terminal, dan Git sampai benar-benar nyaman supaya pikiran bisa fokus pada pemecahan masalah.',
      ],
    },
    {
      judul: 'Bab 2: Kode yang Lentur dan Mudah Diubah',
      paragraf: [
        'Perangkat lunak yang baik mudah beradaptasi ketika kebutuhan berubah. Pisahkan logika inti dari detail eksternal seperti jenis database atau format layanan pihak ketiga agar perubahan di satu sisi tidak merembet ke mana-mana.',
        'Bangun prototipe kecil ketika menghadapi bagian sistem yang masih belum pasti. Menguji asumsi lebih awal selalu lebih murah daripada menulis ratusan baris kode berdasarkan tebakan.',
        'Biasakan mengirim perubahan dalam irisan kecil yang langsung bisa dijalankan dan diuji dari ujung ke ujung (tracer bullet), bukan menumpuk pekerjaan besar sampai akhir minggu.',
      ],
    },
    {
      judul: 'Bab 3: Menguji, Mendebug, dan Terus Belajar',
      paragraf: [
        'Ketika mencari penyebab bug, kumpulkan fakta terlebih dahulu sebelum mengubah kode secara acak. Gunakan log, reproduksi masalah paling kecil, dan uji satu hipotesis dalam satu waktu.',
        'Anggap kemampuan belajar sebagai investasi rutin. Mempelajari satu bahasa baru, membaca dokumentasi primer, atau meninjau ulang kode lama setiap beberapa bulan menjaga ketajaman teknis dalam jangka panjang.',
        'Kebiasaan kerja yang rapi membuat proyek perangkat lunak lebih dapat dipercaya dan mengurangi stres saat tenggat waktu mendekat.',
      ],
    },
  ],
  'BK-2026-012': [
    {
      judul: 'Bab 1: Peran Basis Data dalam Sistem Informasi',
      paragraf: [
        'Hampir semua aplikasi modern bergantung pada basis data untuk menyimpan informasi secara teratur, cepat dicari, dan aman dari kehilangan. Mulai dari sistem perpustakaan, toko daring, sampai catatan akademik kampus memakai konsep relasional yang serupa.',
        'Dibanding menyimpan data pada berkas teks terpisah, sistem manajemen basis data (DBMS) membantu menghindari duplikasi data, menjaga konsistensi antar tabel, serta mengatur hak akses pengguna.',
        'Langkah pertama sebelum menulis SQL adalah memahami entitas apa saja yang terlibat beserta hubungan di antara entitas tersebut.',
      ],
    },
    {
      judul: 'Bab 2: Pemodelan ER dan Normalisasi',
      paragraf: [
        'Diagram Entity-Relationship (ER) menggambarkan objek utama seperti Buku, Anggota, dan Peminjaman beserta relasi satu-ke-banyak di antaranya. Model visual ini memudahkan diskusi dengan pengguna non-teknis sebelum membuat tabel.',
        'Setelah itu, proses normalisasi merapikan struktur tabel agar tidak muncul anomali saat menambah, mengubah, atau menghapus data. Umumnya desain aplikasi sudah cukup stabil pada bentuk normal ketiga (3NF).',
        'Penggunaan kunci utama (primary key) dan kunci asing (foreign key) memastikan setiap transaksi peminjaman selalu merujuk pada buku dan anggota yang valid.',
      ],
    },
    {
      judul: 'Bab 3: Kueri SQL yang Tepat dan Aman',
      paragraf: [
        'Perintah dasar SQL terbagi menjadi definisi struktur (DDL), manipulasi data (DML), dan pengambilan laporan menggunakan JOIN serta agregasi seperti COUNT dan SUM.',
        'Di lingkungan aplikasi web, selalu gunakan prepared statement atau parameter terikat saat menyisipkan input pengguna ke kueri untuk mencegah celah keamanan SQL injection.',
        'Tambahkan indeks pada kolom yang sering dipakai untuk pencarian dan relasi agar kinerja aplikasi tetap responsif seiring bertambahnya jumlah baris data.',
      ],
    },
  ],
  'BK-2026-013': [
    {
      judul: 'Bab 1: Hari Pertama di SD Muhammadiyah',
      paragraf: [
        'Pagi itu suasana di sebuah sekolah dasar sederhana di Belitung terasa penuh harap sekaligus cemas. Sekolah hanya membutuhkan sepuluh murid baru agar tidak ditutup oleh pengawas pendidikan setempat.',
        'Di bawah atap yang nyaris miring, Bu Muslimah dan Pak Harfan menyambut anak-anak dari keluarga pekerja dengan penuh kesungguhan. Kehadiran murid kesepuluh menjadi penentu yang memulai kisah persahabatan panjang.',
        'Latar desa yang bersahaja langsung memperlihatkan betapa mahalnya arti akses pendidikan bagi sebagian keluarga Indonesia.',
      ],
    },
    {
      judul: 'Bab 2: Mimpi Besar di Ruang Kelas Sederhana',
      paragraf: [
        'Setiap anggota kelompok Laskar Pelangi membawa watak unik: Lintang yang jenius matematika meski harus mengayuh sepeda puluhan kilometer, Mahar yang kaya imajinasi seni, hingga Ikal yang merekam semua cerita dengan hangat.',
        'Keterbatasan fasilitas tidak mematikan semangat belajar mereka. Justru lewat kerja sama, lomba cerdas cermat, dan pentas seni sederhana, mereka belajar percaya pada kemampuan sendiri.',
        'Sosok guru yang tulus menjadi pengingat bahwa kualitas pendidikan sangat ditentukan oleh kepedulian pendidik kepada murid-muridnya.',
      ],
    },
    {
      judul: 'Bab 3: Persahabatan dan Realitas Hidup',
      paragraf: [
        'Seiring berjalannya waktu, realitas ekonomi memaksa sebagian dari mereka menempuh jalan yang berbeda dari mimpi masa kecil. Namun ikatan persahabatan dan nilai kejujuran yang ditanamkan sejak sekolah dasar tetap membekas.',
        'Cerita ini tidak hanya menghadirkan tawa dan nostalgia, tetapi juga mengajak pembaca melihat ketimpangan fasilitas pendidikan dengan empati.',
        'Semangat terus belajar dalam kondisi apa pun tetap menjadi pesan paling kuat yang mudah diingat setelah menutup buku.',
      ],
    },
  ],
  'BK-2026-014': [
    {
      judul: 'Bab 1: Kota Halimunda dan Kisah Dewi Ayu',
      paragraf: [
        'Berlatar kota pesisir fiktif bernama Halimunda, novel ini membuka penceritaan dengan gaya bertutur yang berani dan dekat dengan tradisi dongeng lisan. Sejarah panjang daerah tersebut terpantul lewat perjalanan keluarga Dewi Ayu.',
        'Di balik peristiwa-peristiwa ganjil yang dibalut humor gelap, tersimpan potret kerasnya perubahan sosial dari akhir masa kolonial, pendudukan Jepang, sampai pergolakan politik setelah kemerdekaan.',
        'Keunikan buku ini terletak pada caranya menceritakan sejarah bukan sebagai catatan resmi kaku, melainkan lewat nasib warga biasa yang terseret arus zaman.',
      ],
    },
    {
      judul: 'Bab 2: Antara Mitos dan Kenangan',
      paragraf: [
        'Tokoh-tokoh dalam cerita bergerak di antara kepercayaan rakyat dan kenyataan hidup sehari-hari. Elemen realisme magis dipakai bukan untuk melarikan diri dari fakta, tetapi untuk menyoroti luka dan ironi yang sulit diungkapkan secara datar.',
        'Hubungan antar generasi di keluarga besar itu menunjukkan bagaimana trauma masa lalu sering terbawa diam-diam hingga ke anak dan cucu.',
        'Gaya bahasa yang luwes membuat pembaca terus penasaran mengikuti alur maju-mundur yang dirangkai rapi.',
      ],
    },
    {
      judul: 'Bab 3: Satire terhadap Kekuasaan',
      paragraf: [
        'Melalui kontras antara ambisi tokoh berkuasa dan ketangguhan perempuan-perempuan di kota tersebut, pembaca diajak mempertanyakan siapa sebenarnya yang menggerakkan sejarah.',
        'Karya ini menunjukkan kekayaan sastra Indonesia modern yang mampu memadukan budaya lokal dengan teknik penceritaan kontemporer.',
        'Membacanya dengan tenang membantu kita menikmati humor satire sekaligus merenungi sisi kemanusiaan di balik setiap konflik.',
      ],
    },
  ],
  'BK-2026-015': [
    {
      judul: 'Bab 1: Menciptakan Nilai Baru (0 ke 1)',
      paragraf: [
        'Kemajuan bisa bergerak dengan dua cara: menyalin sesuatu yang sudah ada menjadi sedikit lebih banyak (1 ke n), atau menciptakan cara baru yang belum ada sebelumnya (0 ke 1).',
        'Persaingan ketat sering membuat banyak bisnis terjebak meniru harga dan fitur kompetitor sampai margin keuntungan menipis. Usaha yang benar-benar kuat justru lahir ketika pendirinya menemukan masalah penting yang masih terlewat banyak orang.',
        'Pertanyaan sederhana namun menantang untuk menguji ide baru adalah: kebenaran penting apa yang kita lihat, tetapi belum disepakati sebagian besar orang?',
      ],
    },
    {
      judul: 'Bab 2: Fokus Pasar Awal dan Tim Kecil',
      paragraf: [
        'Daripada langsung mengejar pasar nasional yang luas dengan sumber daya terbatas, mulailah dengan melayani kelompok kecil pengguna yang benar-benar membutuhkan solusi tersebut.',
        'Ketika produk sudah sangat kuat di satu ceruk kecil, perluasan ke segmen berikutnya berjalan lebih alami. Strategi ini menjaga fokus tim agar tidak kelelahan membangun terlalu banyak fitur sekaligus.',
        'Fondasi tim awal juga krusial. Kesamaan tujuan, pembagian peran yang jelas, dan saling percaya mencegah retaknya kerja sama saat bisnis menghadapi tekanan.',
      ],
    },
    {
      judul: 'Bab 3: Produk Bagus Perlu Distribusi',
      paragraf: [
        'Banyak produk teknis yang bagus gagal dikenal bukan karena kurang fitur, melainkan karena pembuatnya meremehkan cara menjangkau pengguna.',
        'Penjualan, komunikasi sederhana, dan saluran distribusi harus dirancang sejak awal sebagai bagian dari produk itu sendiri, bukan tugas tambahan di akhir.',
        'Menyatukan visi jangka panjang dengan langkah eksekusi yang terukur membuat usaha baru lebih tahan banting menghadapi perubahan pasar.',
      ],
    },
  ],
  'BK-2026-016': [
    {
      judul: 'Bab 1: Menguji Asumsi Sebelum Membangun Besar',
      paragraf: [
        'Banyak proyek gagal bukan karena tim tidak mampu menyelesaikan coding, melainkan karena mereka terlalu lama membangun produk yang ternyata tidak dibutuhkan pengguna.',
        'Pendekatan Lean Startup mengajak kita memperlakukan ide awal sebagai kumpulan dugaan yang harus diuji cepat. Sebelum membuat versi lengkap, cari tahu dulu apakah pengguna benar-benar mengalami masalah yang kita bayangkan.',
        'Tujuannya adalah belajar secara tervalidasi dengan waktu dan biaya sekecil mungkin.',
      ],
    },
    {
      judul: 'Bab 2: Siklus Build-Measure-Learn',
      paragraf: [
        'Buat versi paling sederhana yang cukup untuk menguji nilai utama ide, yang dikenal sebagai Minimum Viable Product (MVP). MVP tidak harus mewah; yang penting bisa dipakai pengguna nyata dan menghasilkan umpan balik jujur.',
        'Ukur perilaku nyata pengguna, bukan sekadar metrik ramai seperti jumlah kunjungan halaman yang tidak menunjukkan manfaat.',
        'Berdasarkan data tersebut, tentukan apakah ide perlu diteruskan, disempurnakan, atau diarahkan ulang (pivot) ke pendekatan yang lebih tepat.',
      ],
    },
    {
      judul: 'Bab 3: Iterasi Cepat dan Disiplin Fokus',
      paragraf: [
        'Bekerja dalam siklus eksperimen kecil membantu tim merespons perubahan kebutuhan dengan tenang tanpa merasa gagal saat rencana awal berubah.',
        'Metode ini juga relevan dipakai mahasiswa saat mengerjakan proyek perangkat lunak atau tugas akhir: rilis fitur inti lebih awal, minta masukan dosen atau teman, lalu perbaiki bertahap.',
        'Disiplin belajar dari bukti nyata selalu mengalahkan rencana tebal yang hanya berbasis asumsi.',
      ],
    },
  ],
  'BK-2026-017': [
    {
      judul: 'Bab 1: Melepaskan Cara Berpikir Tahayul',
      paragraf: [
        'Ditulis di tengah masa pelarian politik pada awal 1940-an, buku ini lahir dari kegelisahan Tan Malaka melihat cara berpikir masyarakat yang masih mudah tunduk pada mitos tanpa menguji fakta.',
        'Ia menekankan pentingnya berani menggunakan akal sehat dan pengamatan nyata sebelum memercayai sebuah cerita atau kebiasaan turun-temurun.',
        'Sikap kritis bukan berarti tidak menghormati budaya, melainkan membedakan mana nilai luhur dan mana anggapan yang menghambat kemajuan bersama.',
      ],
    },
    {
      judul: 'Bab 2: Materialisme, Dialektika, dan Logika',
      paragraf: [
        'Tiga pilar yang dibahas saling melengkapi. Materialisme mengajak kita berangkat dari kenyataan fisik dan bukti yang bisa diuji, bukan sekadar angan-angan.',
        'Dialektika melihat bahwa masyarakat dan gagasan terus berubah melalui proses tarik-menarik antar kondisi. Sementara logika membantu menyusun argumen yang runtut agar terhindar dari kesimpulan melompat.',
        'Ketiganya diarahkan sebagai alat belajar praktis bagi masyarakat umum, bukan istilah rumit yang hanya dipakai dalam ruang seminar.',
      ],
    },
    {
      judul: 'Bab 3: Relevansi Nalar Kritis Hari Ini',
      paragraf: [
        'Di era arus informasi cepat seperti sekarang, pesan berantai dan berita setengah benar sangat mudah menyebar lewat layar ponsel.',
        'Kebiasaan memeriksa sumber, membandingkan bukti, dan menarik kesimpulan secara runtut membuat pembaca tidak gampang terbawa emosi oleh judul sensasional.',
        'Membaca gagasan Tan Malaka mengajak kita merawat kemerdekaan berpikir sebagai fondasi warga negara yang dewasa.',
      ],
    },
  ],
  'BK-2026-018': [
    {
      judul: 'Bab 1: Surat Misterius di Kotak Pos',
      paragraf: [
        'Kisah dibuka ketika Sophie Amundsen, seorang remaja berusia empat belas tahun, pulang sekolah dan menemukan secarik surat tanpa pengirim di kotak suratnya. Isinya hanya satu pertanyaan pendek: "Siapakah kamu?"',
        'Surat-surat berikutnya datang silih berganti, mengajak Sophie menengok hal-hal sehari-hari dengan rasa heran layaknya anak kecil. Kebiasaan heran inilah yang disebut sebagai awal lahirnya filsafat.',
        'Lewat alur cerita novel yang ringan, sejarah pemikiran manusia yang biasanya terasa berat menjadi jauh lebih akrab diikuti.',
      ],
    },
    {
      judul: 'Bab 2: Berjalan dari Athena ke Zaman Modern',
      paragraf: [
        'Sophie perlahan mengenal tokoh-tokoh besar seperti Socrates yang suka bertanya untuk menguji keyakinan, Plato dengan gagasan dunia ideal, hingga Aristoteles yang tekun mengamati alam.',
        'Perjalanan berlanjut melewati masa Abad Pertengahan, kebangkitan Renaisans, perdebatan rasionalisme dan empirisme, sampai pemikiran modern tentang kebebasan individu.',
        'Setiap babak sejarah diperlihatkan bukan sebagai hafalan nama, melainkan jawaban berbeda atas pertanyaan manusia yang mirip dari zaman ke zaman.',
      ],
    },
    {
      judul: 'Bab 3: Mengenal Diri Lewat Pertanyaan',
      paragraf: [
        'Seiring misteri surat makin dalam, Sophie menyadari bahwa membaca filsafat bukan soal menemukan satu jawaban baku yang mengakhiri diskusi.',
        'Tujuan utamanya adalah melatih kebiasaan bertanya dengan jujur, mendengar sudut pandang lain, dan tidak mudah menerima kebiasaan hidup tanpa memahami alasannya.',
        'Buku ini sangat ramah bagi pembaca pemula yang ingin mulai mengenal dunia filsafat sambil menikmati alur cerita fiksi.',
      ],
    },
  ],
  'BK-2026-019': [
    {
      judul: 'Bab 1: Kesalahan Pengguna atau Kesalahan Desain?',
      paragraf: [
        'Kita sering merasa bodoh saat mendorong pintu yang ternyata harus ditarik, atau bingung menyalakan keran di kamar hotel. Kenyataannya, kebingungan semacam itu hampir selalu berasal dari desain yang gagal memberi petunjuk jelas.',
        'Produk yang baik membuat pengguna langsung mengerti cara memakainya tanpa perlu membaca buku manual tebal atau menempelkan stiker bertuliskan "Dorong" di samping gagang pintu.',
        'Prinsip utama yang harus dipegang perancang adalah kemudahan pemahaman dan kejelasan umpan balik setelah pengguna bertindak.',
      ],
    },
    {
      judul: 'Bab 2: Affordance, Signifier, dan Pemetaan',
      paragraf: [
        'Affordance adalah kemungkinan tindakan yang dimiliki sebuah benda, sedangkan signifier adalah petunjuk visual atau fisik yang memberi tahu di mana tindakan itu dilakukan. Tombol yang tampak menonjol memberi tanda bahwa ia bisa ditekan.',
        'Pemetaan yang alami (natural mapping) membuat hubungan antara kontrol dan hasilnya mudah ditebak, misalnya deretan saklar yang disusun sejajar mengikuti letak lampu di ruangan.',
        'Umpan balik langsung seperti bunyi klik, perubahan warna, atau indikator loading meyakinkan pengguna bahwa sistem sudah menerima perintah mereka.',
      ],
    },
    {
      judul: 'Bab 3: Merancang untuk Manusia Nyata',
      paragraf: [
        'Perancang produk sangat akrab dengan hasil buatannya sendiri sehingga sering lupa bagaimana orang baru melihat layar itu untuk pertama kali.',
        'Mengamati beberapa orang mencoba produk tanpa diberi bocoran jawaban akan cepat menyingkap tombol mana yang tersembunyi atau istilah mana yang membingungkan.',
        'Desain yang baik menghormati waktu dan perhatian pengguna dalam kehidupan sehari-hari.',
      ],
    },
  ],
  'BK-2026-020': [
    {
      judul: 'Bab 1: Jangan Membuat Pengguna Berpikir',
      paragraf: [
        'Hukum pertama usability web sangat sederhana: ketika membuka sebuah halaman, pengguna seharusnya langsung paham halaman apa itu, apa yang bisa dilakukan, dan tombol mana yang perlu diklik.',
        'Setiap kalimat membingungkan atau menu berbelit menambah beban pikiran kecil yang membuat pengunjung cepat menutup tab dan beralih ke situs lain.',
        'Gunakan label yang umum dipakai orang banyak. Istilah kreatif boleh dipakai di tempat yang tepat, tetapi navigasi utama tetap lebih baik jelas dan langsung.',
      ],
    },
    {
      judul: 'Bab 2: Cara Nyata Orang Membaca Layar',
      paragraf: [
        'Sebagian besar pengunjung web tidak membaca halaman kata demi kata seperti novel. Mereka memindai judul, subjudul, tombol tebal, dan baris pertama paragraf sampai menemukan kata yang dicari.',
        'Karena itu, susun halaman dengan hierarki visual yang tegas, pecah paragraf panjang menjadi blok ringkas, dan hilangkan kalimat basa-basi yang tidak membantu pengguna menyelesaikan tugas.',
        'Di layar ponsel, ukuran tombol yang mudah disentuh ibu jari dan kejelasan kontras makin menentukan kenyamanan membaca.',
      ],
    },
    {
      judul: 'Bab 3: Uji Usability Ringkas',
      paragraf: [
        'Pengujian antarmuka tidak harus menunggu anggaran besar atau ruang laboratorium khusus. Mengajak tiga sampai lima pengguna asli mencoba tugas utama sambil menceritakan apa yang mereka pikirkan sudah mampu menemukan sebagian besar masalah penting.',
        'Lakukan pengujian singkat secara rutin di tengah proses pembuatan aplikasi, bukan baru setelah semuanya selesai dirilis.',
        'Perbaikan kecil berdasarkan pengamatan langsung selalu jauh lebih tepat sasaran dibanding perdebatan panjang tanpa bukti.',
      ],
    },
  ],
  'BK-2026-021': [
    {
      judul: 'Bab 1: Karya Lahir dari Referensi',
      paragraf: [
        'Tidak ada karya kreatif yang benar-benar muncul dari ruang kosong. Setiap penulis, desainer, maupun programmer menyerap gagasan dari hal-hal yang mereka baca, lihat, dan kagumi sebelumnya.',
        'Perbedaan antara meniru mentah-mentah dan belajar secara kreatif terletak pada jumlah serta kedalaman referensi. Meniru satu sumber terasa seperti plagiarisme, tetapi meramu pengaruh dari banyak sumber lalu mengolahnya dengan pengalaman pribadi melahirkan gaya sendiri.',
        'Biasakan mengumpulkan catatan, potongan desain, dan kutipan menarik dalam satu tempat sebagai bahan bakar saat sedang buntu ide.',
      ],
    },
    {
      judul: 'Bab 2: Mulai Sebelum Merasa Siap',
      paragraf: [
        'Menunggu inspirasi sempurna sering kali hanya menjadi alasan rapi untuk menunda pekerjaan. Cara terbaik menemukan arah adalah mulai membuat versi awal meski terasa kasar.',
        'Tangan yang terus bergerak memberi umpan balik bagi pikiran. Di tengah proses mengerjakan sketsa, menulis draf, atau merakit kode, ide yang jauh lebih menarik biasanya muncul sendiri.',
        'Kerjakan proyek sampingan dengan rasa ingin tahu tanpa langsung membebani diri dengan tuntutan harus sempurna.',
      ],
    },
    {
      judul: 'Bab 3: Bagikan Proses dan Jaga Ritme',
      paragraf: [
        'Berbagi karya dan catatan belajar secara rutin membantu kita mendapat masukan sekaligus terhubung dengan orang yang memiliki minat serupa.',
        'Susun jadwal kerja sederhana yang konsisten meski hanya satu jam per hari, dan lindungi waktu tersebut dari gangguan notifikasi yang tidak mendesak.',
        'Kreativitas juga membutuhkan batasan. Justru dengan alat sederhana dan waktu terbatas, kita terdorong memilih inti yang paling penting.',
      ],
    },
  ],
  'BK-2026-022': [
    {
      judul: 'Bab 1: Mengubah Gambaran Ruang dan Waktu',
      paragraf: [
        'Dalam kehidupan sehari-hari, kita terbiasa menganggap ruang dan waktu berjalan tetap sama bagi semua orang. Fisika modern pada abad ke-20 mengubah pandangan itu secara mendasar.',
        'Teori relativitas menjelaskan bahwa kecepatan waktu bisa sedikit berbeda tergantung kecepatan gerak dan kekuatan medan gravitasi. Meski perbedaannya sangat kecil di Bumi, efek ini bahkan harus diperhitungkan agar sistem GPS ponsel tetap akurat.',
        'Buku ini mengulas gagasan besar tersebut memakai analogi visual yang membantu pembaca awam mengikuti alur logikanya.',
      ],
    },
    {
      judul: 'Bab 2: Dentuman Besar dan Alam yang Mengembang',
      paragraf: [
        'Pengamatan terhadap cahaya galaksi menunjukkan bahwa alam semesta tidak diam, melainkan terus mengembang. Jika pergerakan ini ditelusuri mundur ke masa lalu, semua materi pernah berkumpul pada keadaan awal yang sangat padat dan panas.',
        'Pemahaman ini membuka pembahasan tentang asal-usul waktu serta bagaimana bintang dan galaksi pertama kali terbentuk di bawah tarikan gravitasi.',
        'Setiap penemuan baru sering memunculkan pertanyaan lanjutan yang terus mendorong para fisikawan menyempurnakan teori mereka.',
      ],
    },
    {
      judul: 'Bab 3: Lubang Hitam dan Batas Pengetahuan',
      paragraf: [
        'Ketika bintang bermassa sangat besar kehabisan bahan bakar dan runtuh, gravitasinya bisa begitu kuat hingga cahaya sekalipun tidak sanggup keluar. Objek ini dikenal sebagai lubang hitam.',
        'Meski awalnya dianggap benar-benar gelap, kajian fisika kuantum menunjukkan bahwa fenomena radiasi tipis tetap bisa terjadi di sekitar batas permukaannya.',
        'Penelusuran kosmologi mengingatkan pembaca betapa banyak rahasia alam semesta yang masih menunggu untuk dipahami lewat kerja ilmiah.',
      ],
    },
  ],
  'BK-2026-023': [
    {
      judul: 'Bab 1: Dua Sistem Berpikir Manusia',
      paragraf: [
        'Otak manusia bekerja melalui dua mode utama. Sistem 1 bergerak cepat, otomatis, dan intuitif, misalnya saat membaca ekspresi wajah teman atau menjawab 2 tambah 2.',
        'Sistem 2 bergerak lebih lambat, sadar, dan membutuhkan energi lebih besar, seperti saat menghitung perkalian rumit atau meninjau kontrak penting.',
        'Pembagian kerja ini sangat efisien untuk kehidupan sehari-hari, tetapi terkadang Sistem 1 melompat mengambil kesimpulan keliru ketika berhadapan dengan persoalan yang butuh ketelitian.',
      ],
    },
    {
      judul: 'Bab 2: Jalan Pintas dan Bias Kognitif',
      paragraf: [
        'Salah satu jebakan umum adalah bias ketersediaan: kita menilai sesuatu lebih sering terjadi hanya karena contohnya baru saja muncul di berita atau media sosial.',
        'Ada pula efek jangkar (anchoring), yaitu kecenderungan angka pertama yang kita dengar memengaruhi perkiraan berikutnya meski angka tersebut sebenarnya tidak relevan, misalnya saat melihat harga coret di promo belanja.',
        'Mengenali pola bias ini tidak langsung menghilangkan kesalahan secara otomatis, tetapi memberi tanda peringatan kapan kita perlu melambatkan keputusan.',
      ],
    },
    {
      judul: 'Bab 3: Mengambil Keputusan Lebih Tenang',
      paragraf: [
        'Saat menghadapi pilihan besar, tuliskan alasan utama dan kemungkinan risiko di kertas sebelum memutuskan. Langkah sederhana ini mengaktifkan Sistem 2 dan mengurangi pengaruh emosi sesaat.',
        'Berhati-hati juga terhadap rasa terlalu yakin pada prediksi sendiri. Memeriksa data masa lalu atau meminta pendapat teman yang bersedia mengkritik ide membantu menjaga sudut pandang tetap seimbang.',
        'Berpikir jernih adalah keterampilan praktis yang langsung terasa manfaatnya di ruang kuliah, tempat kerja, maupun keputusan pribadi.',
      ],
    },
  ],
  'BK-2026-024': [
    {
      judul: 'Bab 1: Melihat Evolusi dari Sudut Pandang Gen',
      paragraf: [
        'Dalam penjelasan biologi populer, evolusi sering digambarkan seolah-olah hanya tentang makhluk hidup yang saling bersaing demi kelangsungan spesies. Buku ini menawarkan cara pandang berbeda dengan memusatkan perhatian pada unit informasi terkecil yang diwariskan, yaitu gen.',
        'Organisme hidup seperti tumbuhan, hewan, dan manusia dijelaskan sebagai wahana tempat gen bertahan serta diteruskan dari generasi ke generasi melalui seleksi alam.',
        'Perubahan sudut pandang ini membantu menjawab berbagai teka-teki perilaku alam, termasuk mengapa sifat tertentu bertahan selama ribuan tahun.',
      ],
    },
    {
      judul: 'Bab 2: Kerja Sama di Tengah Persaingan',
      paragraf: [
        'Meski judulnya terdengar keras, buku ini tidak mengajarkan bahwa manusia harus bersikap egois. Justru sebaliknya, banyak bagian membahas bagaimana kerja sama, saling membantu, dan pengorbanan untuk kerabat dapat muncul secara alami.',
        'Melalui contoh permainan strategi berulang, terlihat bahwa sikap kooperatif yang adil dan tegas sering meraih hasil jangka panjang lebih baik daripada kecurangan.',
        'Pelajaran penting ini membedakan mekanisme biologis di alam dari pilihan etika manusia yang sadar.',
      ],
    },
    {
      judul: 'Bab 3: Budaya dan Gagasan yang Menyebar',
      paragraf: [
        'Di bab penutup, pembaca dikenalkan pada istilah "meme" untuk menggambarkan gagasan, lagu, kebiasaan, atau gaya bahasa yang menular dari satu pikiran ke pikiran lain dalam budaya manusia.',
        'Seperti gen dalam biologi, sebagian gagasan bertahan lama karena mudah diingat dan berguna, sementara gagasan lain cepat hilang seiring waktu.',
        'Dengan memahami keduanya, kita diingatkan bahwa manusia tetap punya kesadaran untuk memilih nilai dan kebiasaan baik mana yang ingin diteruskan.',
      ],
    },
  ],
};

function splitParagraphs(text) {
  return String(text || '')
    .replace(/\r\n/g, '\n')
    .split(/\n\s*\n+/)
    .map((p) => p.replace(/\n+/g, ' ').trim())
    .filter(Boolean);
}

/**
 * Mengurai teks e-book bebas menjadi daftar bab terstruktur.
 * Gunakan baris diawali `## Judul Bab` untuk membagi bab.
 */
function parseChaptersFromText(rawText, book = {}) {
  const cleaned = String(rawText || '').replace(/\r\n/g, '\n').trim();
  if (!cleaned) return [];

  const headingRegex = /^##\s+(.+)$/gm;
  const matches = [...cleaned.matchAll(headingRegex)];

  if (matches.length === 0) {
    const paragraf = splitParagraphs(cleaned);
    if (paragraf.length === 0) return [];
    return [
      {
        nomor: 1,
        judul: `Bab 1: ${book.judul || 'Isi Buku'}`,
        paragraf,
      },
    ];
  }

  const chapters = [];
  // Paragraf pembuka sebelum heading ## pertama ikut dimasukkan jika ada
  const intro = cleaned.slice(0, matches[0].index).trim();
  if (intro) {
    const introP = splitParagraphs(intro);
    if (introP.length > 0) {
      chapters.push({
        nomor: chapters.length + 1,
        judul: 'Pengantar',
        paragraf: introP,
      });
    }
  }

  for (let i = 0; i < matches.length; i++) {
    const title = matches[i][1].trim();
    const start = matches[i].index + matches[i][0].length;
    const end = i + 1 < matches.length ? matches[i + 1].index : cleaned.length;
    const body = cleaned.slice(start, end).trim();
    const paragraf = splitParagraphs(body);
    chapters.push({
      nomor: chapters.length + 1,
      judul: title || `Bab ${chapters.length + 1}`,
      paragraf: paragraf.length > 0 ? paragraf : ['Belum ada isi pada bab ini.'],
    });
  }

  return chapters;
}

function buildSummaryFallback(book = {}) {
  const judul = book.judul || 'Buku Ini';
  const penulis = book.penulis || 'penulis';
  const desc = String(book.deskripsi || '').trim();

  const ch1Paragraf = desc
    ? [desc]
    : [`Buku "${judul}" karya ${penulis} tersedia di katalog perpustakaan roziE-perpus.`];

  ch1Paragraf.push(
    `Koleksi ini tercatat pada kategori ${book.kategori || 'Umum'} dan dapat ditemukan di ${book.lokasi_rak || 'rak perpustakaan'} apabila Anda ingin membaca versi cetak.`
  );

  const infoParts = [];
  if (book.penerbit) infoParts.push(`Diterbitkan oleh ${book.penerbit}.`);
  if (book.tahun_terbit) infoParts.push(`Tahun terbit ${book.tahun_terbit}.`);
  if (book.isbn) infoParts.push(`Nomor ISBN ${book.isbn}.`);
  infoParts.push(`Saat ini tersedia ${book.stok_tersedia ?? 0} dari ${book.stok_total ?? 0} eksemplar untuk dipinjam.`);

  return [
    {
      nomor: 1,
      judul: 'Ringkasan Buku',
      paragraf: ch1Paragraf,
    },
    {
      nomor: 2,
      judul: 'Informasi Edisi',
      paragraf: [
        infoParts.join(' '),
        'Konten bab lengkap belum ditambahkan oleh admin untuk judul ini. Admin dapat mengisi teks e-book melalui menu Edit Buku di katalog.',
      ],
    },
  ];
}

function countWords(chapters) {
  let total = 0;
  for (const ch of chapters) {
    total += String(ch.judul || '').split(/\s+/).filter(Boolean).length;
    for (const p of ch.paragraf || []) {
      total += String(p || '').split(/\s+/).filter(Boolean).length;
    }
  }
  return total;
}

/**
 * Mengembalikan isi e-book terstruktur beserta metrik bacaan.
 * Urutan prioritas:
 * 1. `book.konten_ebook` dari database (source: 'database')
 * 2. `EBOOK_LIBRARY[book.kode_buku]` (source: 'curated')
 * 3. Ringkasan metadata buku (source: 'summary')
 */
function getBookReaderContent(book = {}) {
  let source = 'summary';
  let chapters = [];

  if (String(book.konten_ebook || '').trim()) {
    chapters = parseChaptersFromText(book.konten_ebook, book);
    if (chapters.length > 0) {
      source = 'database';
    }
  }

  if (chapters.length === 0 && book.kode_buku && Array.isArray(EBOOK_LIBRARY[book.kode_buku])) {
    source = 'curated';
    chapters = EBOOK_LIBRARY[book.kode_buku].map((ch, idx) => ({
      nomor: idx + 1,
      judul: ch.judul,
      paragraf: [...ch.paragraf],
    }));
  }

  if (chapters.length === 0) {
    source = 'summary';
    chapters = buildSummaryFallback(book);
  }

  const totalKata = countWords(chapters);
  const estimasiMenit = Math.max(1, Math.round(totalKata / 180));

  return {
    source,
    total_bab: chapters.length,
    total_kata: totalKata,
    estimasi_menit: estimasiMenit,
    bab: chapters,
  };
}

module.exports = {
  EBOOK_LIBRARY,
  parseChaptersFromText,
  getBookReaderContent,
};
