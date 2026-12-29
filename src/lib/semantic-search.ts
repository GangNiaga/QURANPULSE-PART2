export type SemanticCategory = 'quran' | 'hadith' | 'doa' | 'fiqh'

export interface SemanticCorpusItem {
  id: string
  category: SemanticCategory
  title: string
  arabic: string
  translationMs: string
  reference: string
  tags: string[]
  embedText: string
}

export interface SemanticMatch extends SemanticCorpusItem {
  similarity: number
  matchPercent: number
}

export const SEMANTIC_CORPUS: SemanticCorpusItem[] = [
  // ==================== AL-QURAN ====================
  {
    id: 'q-insyirah-5-6',
    category: 'quran',
    title: 'Kesenangan Selepas Kesusahan',
    arabic: 'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا ۝ إِنَّ مَعَ الْعُسْرِ يُسْرًا',
    translationMs:
      'Oleh itu, maka (tetapkanlah kepercayaanmu) bahawa sesungguhnya tiap-tiap kesukaran disertai kemudahan. Bahawa sesungguhnya tiap-tiap kesukaran disertai kemudahan.',
    reference: 'Surah Al-Insyirah (94:5-6)',
    tags: ['ujian', 'sabar', 'stres', 'harapan', 'ketenangan'],
    embedText:
      'Surah Al-Insyirah 94:5-6 Kesusahan kemudahan ujian hidup stres sedih putus asa harapan motivasi ketenangan hati stress anxiety difficulty ease',
  },
  {
    id: 'q-baqarah-286',
    category: 'quran',
    title: 'Allah Tidak Membebani Melebihi Kemampuan',
    arabic: 'لَا يُكَلِّفُ اللَّهُ نَفْسًا إِلَّا وُسْعَهَا',
    translationMs:
      'Allah tidak memberati seseorang melainkan apa yang terdaya olehnya.',
    reference: 'Surah Al-Baqarah (2:286)',
    tags: ['beban', 'ujian', 'kekuatan', 'tawakal'],
    embedText:
      'Surah Al-Baqarah 2:286 Allah tidak memberati seseorang melainkan kemampuannya ujian berat burnout tekanan kerja keluarga tabah kuat',
  },
  {
    id: 'q-rad-28',
    category: 'quran',
    title: 'Ketenangan Hati Dengan Zikir',
    arabic: 'أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ',
    translationMs:
      'Ketahuilah dengan mengingati Allah itu, tenang tenteramlah hati manusia.',
    reference: 'Surah Ar-Ra\'d (13:28)',
    tags: ['zikir', 'tenang', 'gelisah', 'overthinking'],
    embedText:
      'Surah Ar-Rad 13:28 mengingati Allah zikir ketenangan hati gelisah cemas overthinking insomnia anxiety peace of heart',
  },
  {
    id: 'q-talaq-2-3',
    category: 'quran',
    title: 'Rezeki Dari Jalan Tidak Disangka',
    arabic: 'وَمَن يَتَّقِ اللَّهَ يَجْعَل لَّهُ مَخْرَجًا ۝ وَيَرْزُقْهُ مِنْ حَيْثُ لَا يَحْتَسِبُ',
    translationMs:
      'Sesiapa yang bertakwa kepada Allah, nescaya Allah akan mengadakan baginya jalan keluar serta memberinya rezeki dari jalan yang tidak terlintas di hatinya.',
    reference: 'Surah At-Talaq (65:2-3)',
    tags: ['rezeki', 'takwa', 'hutang', 'kerjaya', 'tawakal'],
    embedText:
      'Surah At-Talaq 65:2-3 ayat seribu dinar rezeki sempit masalah kewangan hutang kerja perniagaan takwa tawakal jalan keluar',
  },
  {
    id: 'q-duha-3',
    category: 'quran',
    title: 'Allah Tidak Pernah Meninggalkanmu',
    arabic: 'مَا وَدَّعَكَ رَبُّكَ وَمَا قَلَىٰ',
    translationMs:
      'Tuhanmu tidak meninggalkanmu, dan Ia tidak benci (kepadamu).',
    reference: 'Surah Ad-Duha (93:3)',
    tags: ['kesunyian', 'sedih', 'kasih-allah', 'pujukan'],
    embedText:
      'Surah Ad-Duha 93:3 rasa keseorangan sunyi sedih kecewa depression pujukan Allah tidak pernah meninggalkan hambaNya',
  },
  {
    id: 'q-zumar-53',
    category: 'quran',
    title: 'Jangan Berputus Asa Dari Rahmat Allah',
    arabic: 'قُلْ يَا عِبَادِيَ الَّذِينَ أَسْرَفُوا عَلَىٰ أَنفُسِهِمْ لَا تَقْنَطُوا مِن رَّحْمَةِ اللَّهِ',
    translationMs:
      'Katakanlah: Wahai hamba-hambaKu yang telah melampaui batas terhadap diri mereka sendiri, janganlah kamu berputus asa dari rahmat Allah.',
    reference: 'Surah Az-Zumar (39:53)',
    tags: ['taubat', 'dosa', 'keampunan', 'rahmat'],
    embedText:
      'Surah Az-Zumar 39:53 taubat dosa besar rasa bersalah keampunan Allah rahmat kembali ke pangkal jalan forgiveness repentance',
  },
  {
    id: 'q-isra-23',
    category: 'quran',
    title: 'Berbuat Baik Kepada Ibu Bapa',
    arabic: 'وَبِالْوَالِدَيْنِ إِحْسَانًا ۚ فَلَا تَقُل لَّهُمَا أُفٍّ وَلَا تَنْهَرْهُمَا',
    translationMs:
      'Hendaklah engkau berbuat baik kepada ibu bapa. Janganlah engkau berkata kepada mereka sebarang perkataan kasar sekalipun perkataan "Ah".',
    reference: 'Surah Al-Isra\' (17:23)',
    tags: ['ibu-bapa', 'keluarga', 'adab', 'birrul-walidain'],
    embedText:
      'Surah Al-Isra 17:23 berbuat baik kepada ibu bapa mak ayah hormat derhaka menjaga ibu bapa tua keluarga adab parents',
  },
  {
    id: 'q-baqarah-153',
    category: 'quran',
    title: 'Mohon Pertolongan Dengan Sabar & Solat',
    arabic: 'يَا أَيُّهَا الَّذِينَ آمَنُوا اسْتَعِينُوا بِالصَّبْرِ وَالصَّلَاةِ ۚ إِنَّ اللَّهَ مَعَ الصَّابِرِينَ',
    translationMs:
      'Wahai orang-orang yang beriman! Mintalah pertolongan dengan sabar dan mengerjakan solat; sesungguhnya Allah bersama orang-orang yang sabar.',
    reference: 'Surah Al-Baqarah (2:153)',
    tags: ['sabar', 'solat', 'pertolongan', 'dugaan'],
    embedText:
      'Surah Al-Baqarah 2:153 sabar dan solat menghadapi musibah kematian ujian kehilangan kesabaran ketabahan patience prayer',
  },
  {
    id: 'q-rum-21',
    category: 'quran',
    title: 'Sakinah, Mawaddah & Rahmah Dalam Rumah Tangga',
    arabic: 'وَجَعَلَ بَيْنَكُم مَّوَدَّةً وَرَحْمَةً',
    translationMs:
      'Dan dijadikanNya di antara kamu (suami isteri) perasaan kasih sayang dan belas kasihan.',
    reference: 'Surah Ar-Rum (30:21)',
    tags: ['perkahwinan', 'suami-isteri', 'rumah-tangga', 'kasih-sayang'],
    embedText:
      'Surah Ar-Rum 30:21 perkahwinan jodoh suami isteri rumah tangga tenang sakinah mawaddah rahmah kasih sayang marriage spouse',
  },
  {
    id: 'q-ibrahim-7',
    category: 'quran',
    title: 'Nikmat Bertambah Dengan Syukur',
    arabic: 'لَئِن شَكَرْتُمْ لَأَزِيدَنَّكُمْ',
    translationMs:
      'Demi sesungguhnya! Jika kamu bersyukur nescaya Aku akan tambahi nikmatKu kepada kamu.',
    reference: 'Surah Ibrahim (14:7)',
    tags: ['syukur', 'nikmat', 'rezeki', 'bahagia'],
    embedText:
      'Surah Ibrahim 14:7 bersyukur atas nikmat Allah terima kasih bahagia keberkatan rezeki bertambah gratitude thankfulness',
  },

  // ==================== HADIS SAHIH ====================
  {
    id: 'h-niat-bukhari',
    category: 'hadith',
    title: 'Setiap Amalan Bergantung Kepada Niat',
    arabic: 'إِنَّمَا الأَعْمَالُ بِالنِّيَّاتِ، وَإِنَّمَا لِكُلِّ امْرِئٍ مَا نَوَى',
    translationMs:
      'Sesungguhnya setiap amalan itu bergantung pada niat, dan sesungguhnya bagi setiap orang apa yang diniatkannya.',
    reference: 'Sahih al-Bukhari (No. 1) · Hadis 40 Imam Nawawi #1',
    tags: ['niat', 'ikhlas', 'amalan', 'kerja'],
    embedText:
      'Hadis niat ikhlas kerana Allah bekerja mencari rezeki belajar ibadah motivasi diri Sahih Bukhari Muslim Nawawi intentions sincerity',
  },
  {
    id: 'h-marah-bukhari',
    category: 'hadith',
    title: 'Jangan Marah & Kawalan Emosi',
    arabic: 'لَا تَغْضَبْ',
    translationMs:
      'Seorang lelaki meminta nasihat kepada Nabi SAW, lalu Baginda bersabda: "Jangan marah." Baginda mengulanginya beberapa kali.',
    reference: 'Sahih al-Bukhari (No. 6116)',
    tags: ['marah', 'emosi', 'sabar', 'akhlak'],
    embedText:
      'Hadis jangan marah tahan amarah panas baran konflik tempat kerja bergaduh kawal emosi berwuduk anger management temper control',
  },
  {
    id: 'h-senyum-tirmizi',
    category: 'hadith',
    title: 'Senyuman Itu Sedekah',
    arabic: 'تَبَسُّمُكَ فِي وَجْهِ أَخِيكَ لَكَ صَدَقَةٌ',
    translationMs:
      'Senyumanmu di hadapan saudaramu adalah satu sedekah bagimu.',
    reference: 'Jami\' at-Tirmizi (No. 1956 · Hasan Sahih)',
    tags: ['sedekah', 'akhlak', 'ukhuwah', 'senyum'],
    embedText:
      'Hadis senyum sedekah kebaikan kecil murah hati berbuat baik kepada jiran kawan masyarakat charity kindness smiling',
  },
  {
    id: 'h-mudahkan-muslim',
    category: 'hadith',
    title: 'Mudahkan Urusan Orang Lain',
    arabic: 'مَنْ نَفَّسَ عَنْ مُؤْمِنٍ كُرْبَةً مِنْ كُرَبِ الدُّنْيَا نَفَّسَ اللَّهُ عَنْهُ كُرْبَةً مِنْ كُرَبِ يَوْمِ الْقِيَامَةِ',
    translationMs:
      'Sesiapa yang melapangkan satu kesusahan seorang mukmin di dunia, nescaya Allah akan melapangkan baginya satu kesusahan di hari kiamat.',
    reference: 'Sahih Muslim (No. 2699)',
    tags: ['tolong', 'kesusahan', 'komuniti', 'pahala'],
    embedText:
      'Hadis membantu orang susah derma sukarelawan kesusahan hidup jiran sahabat tolong menolong helping others relief hardship',
  },
  {
    id: 'h-ilmu-muslim',
    category: 'hadith',
    title: 'Jalan Menuntut Ilmu Ke Syurga',
    arabic: 'مَنْ سَلَكَ طَرِيقًا يَلْتَمِسُ فِيهِ عِلْمًا سَهَّلَ اللَّهُ لَهُ بِهِ طَرِيقًا إِلَى الْجَنَّةِ',
    translationMs:
      'Sesiapa yang menempuh suatu jalan untuk menuntut ilmu, maka Allah akan mudahkan baginya jalan menuju ke syurga.',
    reference: 'Sahih Muslim (No. 2699)',
    tags: ['ilmu', 'belajar', 'peperiksaan', 'pelajar'],
    embedText:
      'Hadis menuntut ilmu belajar peperiksaan universiti sekolah malas belajar motivasi pelajar seeking knowledge exam study',
  },
  {
    id: 'h-quran-syafaat',
    category: 'hadith',
    title: 'Al-Quran Sebagai Pemberi Syafaat',
    arabic: 'اقْرَءُوا الْقُرْآنَ فَإِنَّهُ يَأْتِي يَوْمَ الْقِيَامَةِ شَفِيعًا لِأَصْحَابِهِ',
    translationMs:
      'Bacalah Al-Quran, kerana sesungguhnya ia akan datang pada hari kiamat sebagai pemberi syafaat kepada pembacanya.',
    reference: 'Sahih Muslim (No. 804)',
    tags: ['quran', 'tilawah', 'tadarus', 'syafaat'],
    embedText:
      'Hadis kelebihan membaca Al-Quran khatam tadarus harian pahala huruf syafaat di akhirat reciting quran benefits',
  },
  {
    id: 'h-mukmin-ajaib',
    category: 'hadith',
    title: 'Keajaiban Urusan Orang Mukmin',
    arabic: 'عَجَبًا لِأَمْرِ الْمُؤْمِنِ إِنَّ أَمْرَهُ كُلَّهُ خَيْرٌ',
    translationMs:
      'Sungguh ajaib urusan orang mukmin; jika mendapat kesenangan dia bersyukur, dan jika ditimpa kesusahan dia bersabar. Kedua-duanya baik baginya.',
    reference: 'Sahih Muslim (No. 2999)',
    tags: ['reda', 'sabar', 'syukur', 'positif'],
    embedText:
      'Hadis reda takdir musibah syukur sabar ketenangan jiwa perspektif positif menghadapi dugaan sakit kehilangan gratitude patience',
  },
  {
    id: 'h-kebersihan-muslim',
    category: 'hadith',
    title: 'Kebersihan Sebahagian Daripada Iman',
    arabic: 'الطُّهُورُ شَطْرُ الإِيمَانِ',
    translationMs:
      'Bersuci (kebersihan) itu adalah sebahagian daripada iman.',
    reference: 'Sahih Muslim (No. 223)',
    tags: ['bersih', 'wuduk', 'iman', 'taharah'],
    embedText:
      'Hadis kebersihan bersuci wuduk mandi wajib menjaga diri kesihatan iman purity cleanliness hygiene wudu',
  },

  // ==================== DOA HARIAN & MUSTAJAB ====================
  {
    id: 'd-gelisah-hutang',
    category: 'doa',
    title: 'Doa Hindari Kerisauan, Kesedihan & Hutang',
    arabic: 'اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْهَمِّ وَالْحَزَنِ، وَأَعُوذُ بِكَ مِنَ الْعَجْزِ وَالْكَسَلِ، وَأَعُوذُ بِكَ مِنَ الْجُبْنِ وَالْبُخْلِ، وَأَعُوذُ بِكَ مِنْ غَلَبَةِ الدَّيْنِ وَقَهْرِ الرِّجَالِ',
    translationMs:
      'Ya Allah, aku berlindung denganMu daripada kerisauan dan kesedihan, daripada kelemahan dan sifat malas, daripada sifat pengecut dan kedekut, serta daripada bebanan hutang dan tekanan manusia.',
    reference: 'Sahih al-Bukhari (No. 6369)',
    tags: ['risau', 'sedih', 'malas', 'hutang', 'stres'],
    embedText:
      'Doa hilang stres risau sedih malas bangun beban hutang masalah kewangan anxiety depression laziness debt relief',
  },
  {
    id: 'd-musa-mudah',
    category: 'doa',
    title: 'Doa Nabi Musa (Lapangkan Dada & Mudahkan Urusan)',
    arabic: 'رَبِّ اشْرَحْ لِي صَدْرِي ۝ وَيَسِّرْ لِي أَمْرِي ۝ وَاحْلُلْ عُقْدَةً مِّن لِّسَانِي ۝ يَفْقَهُوا قَوْلِي',
    translationMs:
      'Wahai Tuhanku, lapangkanlah dadaku, mudahkanlah tugasku, dan lepaskanlah simpulan dari lidahku supaya mereka faham perkataanku.',
    reference: 'Surah Taha (20:25-28)',
    tags: ['temuduga', 'peperiksaan', 'pembentangan', 'keyakinan'],
    embedText:
      'Doa Nabi Musa temuduga kerja interview presentation peperiksaan exam gementar bercakap di khalayak mudahkan urusan confidence',
  },
  {
    id: 'd-yunus-kesulitan',
    category: 'doa',
    title: 'Doa Nabi Yunus Ketika Buntu & Terhimpit',
    arabic: 'لَا إِلَٰهَ إِلَّا أَنتَ سُبْحَانَكَ إِنِّي كُنتُ مِنَ الظَّالِمِينَ',
    translationMs:
      'Tiada Tuhan melainkan Engkau, Maha Suci Engkau! Sesungguhnya aku adalah daripada orang-orang yang menganiaya diri sendiri.',
    reference: 'Surah Al-Anbiya\' (21:87)',
    tags: ['buntu', 'kecemasan', 'taubat', 'mustajab'],
    embedText:
      'Doa Nabi Yunus dalam perut ikan paus saat buntu kecemasan terdesak masalah besar mustajab distress emergency stuck',
  },
  {
    id: 'd-ibu-bapa',
    category: 'doa',
    title: 'Doa Keampunan & Rahmat Untuk Ibu Bapa',
    arabic: 'رَّبِّ ارْحَمْهُمَا كَمَا رَبَّيَانِي صَغِيرًا',
    translationMs:
      'Wahai Tuhanku! Cucurilah rahmat kepada mereka berdua sebagaimana mereka telah mencurahkan kasih sayangnya memelihara dan mendidikku semasa kecil.',
    reference: 'Surah Al-Isra\' (17:24)',
    tags: ['ibu-bapa', 'keluarga', 'rahmat', 'arwah'],
    embedText:
      'Doa untuk ibu bapa mak ayah yang masih hidup atau telah meninggal dunia arwah sedekah pahala parents mercy',
  },
  {
    id: 'd-musafir-kenderaan',
    category: 'doa',
    title: 'Doa Menaiki Kenderaan & Bermusafir',
    arabic: 'سُبْحَانَ الَّذِي سَخَّرَ لَنَا هَٰذَا وَمَا كُنَّا لَهُ مُقْرِنِينَ وَإِنَّا إِلَىٰ رَبِّنَا لَمُنقَلِبُونَ',
    translationMs:
      'Maha Suci Tuhan yang telah memudahkan kenderaan ini untuk kami, sedang kami sebelum ini tidak terdaya menguasainya, dan sesungguhnya kepada Tuhan kamilah kami akan kembali.',
    reference: 'Surah Az-Zukhruf (43:13-14) · Sahih Muslim',
    tags: ['musafir', 'kereta', 'kapal-terbang', 'umrah', 'selamat'],
    embedText:
      'Doa naik kereta kapal terbang bas balik kampung perjalanan jauh umrah haji bermusafir keselamatan jalan raya travel journey',
  },
  {
    id: 'd-kesihatan-sembuh',
    category: 'doa',
    title: 'Doa Mohon Kesembuhan Penyakit',
    arabic: 'اللَّهُمَّ رَبَّ النَّاسِ أَذْهِبِ الْبَاسَ، اشْفِهِ وَأَنْتَ الشَّافِي، لَا شِفَاءَ إِلَّا شِفَاؤُكَ، شِفَاءً لَا يُغَادِرُ سَقَمًا',
    translationMs:
      'Ya Allah, Tuhan sekalian manusia, hilangkanlah penyakit, sembuhkanlah kerana Engkaulah Maha Penyembuh; tiada kesembuhan melainkan kesembuhan dariMu yang tidak meninggalkan sebarang penyakit.',
    reference: 'Sahih al-Bukhari (No. 5675)',
    tags: ['sakit', 'sembuh', 'hospital', 'ziarah', 'kesihatan'],
    embedText:
      'Doa orang sakit melawat hospital demam pembedahan sembuh penyakit kesihatan diri keluarga healing illness sick hospital',
  },
  {
    id: 'd-dunia-akhirat',
    category: 'doa',
    title: 'Doa Kebaikan Dunia & Akhirat (Sapu Jagat)',
    arabic: 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ',
    translationMs:
      'Wahai Tuhan kami, berilah kami kebaikan di dunia dan kebaikan di akhirat, dan peliharalah kami dari azab neraka.',
    reference: 'Surah Al-Baqarah (2:201)',
    tags: ['umum', 'kebahagiaan', 'tawaf', 'selamat'],
    embedText:
      'Doa kebaikan dunia akhirat sapu jagat bacaan antara rukun yamani dan hajar aswad umrah haji kebahagiaan hidup',
  },
  {
    id: 'd-tidur',
    category: 'doa',
    title: 'Doa Sebelum Tidur & Ketenangan Malam',
    arabic: 'بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا',
    translationMs:
      'Dengan namaMu ya Allah, aku mati (tidur) dan aku hidup (bangun kembali).',
    reference: 'Sahih al-Bukhari (No. 6324)',
    tags: ['tidur', 'malam', 'insomnia', 'sunnah'],
    embedText:
      'Doa sebelum tidur malam sukar tidur insomnia mimpi buruk sunnah sebelum tidur bacaan ayat kursi sleep night rest',
  },

  // ==================== FIQH SYAFIE (MALAYSIA) ====================
  {
    id: 'f-solat-jamak-qasar',
    category: 'fiqh',
    title: 'Syarat Solat Jamak & Qasar Musafir (Mazhab Syafie)',
    arabic: 'وَإِذَا ضَرَبْتُمْ فِي الْأَرْضِ فَلَيْسَ عَلَيْكُمْ جُنَاحٌ أَن تَقْصُرُوا مِنَ الصَّلَاةِ',
    translationMs:
      'Perjalanan melebihi 2 marhalah (~81-89 km), bukan tujuan maksiat, melepasi sempadan mukim asal, dan niat bermukim tidak melebihi 3 hari penuh (tidak termasuk hari tiba dan bertolak).',
    reference: 'Fiqh Mazhab Syafie · Panduan JAKIM',
    tags: ['musafir', 'jamak', 'qasar', 'solat', 'balik-kampung'],
    embedText:
      'Hukum solat jamak taqdim takhir qasar musafir jarak 2 marhalah 81km balik kampung outstation perjalanan jauh mazhab syafie jakim',
  },
  {
    id: 'f-wuduk-batal',
    category: 'fiqh',
    title: 'Perkara Yang Membatalkan Wuduk (Mazhab Syafie)',
    arabic: 'يَا أَيُّهَا الَّذِينَ آمَنُوا إِذَا قُمْتُمْ إِلَى الصَّلَاةِ فَاغْسِلُوا وُجُوهَكُمْ',
    translationMs:
      'Enam perkara membatalkan wuduk dalam Mazhab Syafie: keluar sesuatu dari qubul/dubur, hilang akal/tidur tidak tetap punggung, bersentuhan kulit lelaki & perempuan ajnabi tanpa lapik, menyentuh kemaluan dengan tapak tangan.',
    reference: 'Kitab Matla\' al-Badrain · Mazhab Syafie',
    tags: ['wuduk', 'taharah', 'solat', 'batal'],
    embedText:
      'Perkara membatalkan wuduk batal air sembahyang sentuh suami isteri tidur kentut syafie panduan bersuci wudu invalidators',
  },
  {
    id: 'f-puasa-qada-fidyah',
    category: 'fiqh',
    title: 'Ganti Puasa (Qada) & Fidyah Ramadan',
    arabic: 'فَعِدَّةٌ مِّنْ أَيَّامٍ أُخَرَ',
    translationMs:
      'Puasa Ramadan yang ditinggalkan kerana uzur syarie (haid, sakit, musafir) wajib diqada sebelum tiba Ramadan berikutnya. Jika dilewatkan tanpa uzur sehingga melangkaui Ramadan seterusnya, wajib qada dan membayar fidyah secupak beras setiap hari.',
    reference: 'Panduan Puasa & Fidyah JAKIM / Pejabat Mufti WP',
    tags: ['puasa', 'qada', 'fidyah', 'haid', 'ramadan'],
    embedText:
      'Hukum ganti puasa qada ramadan bayar fidyah ibu mengandung menyusu haid sakit tua kiraan fidyah malaysia mufti wilayah',
  },
  {
    id: 'f-zakat-pendapatan',
    category: 'fiqh',
    title: 'Zakat Pendapatan & Nisab Semasa',
    arabic: 'خُذْ مِنْ أَمْوَالِهِمْ صَدَقَةً تُطَهِّرُهُمْ وَتُزَكِّيهِم بِهَا',
    translationMs:
      'Kadar zakat pendapatan ialah 2.5% apabila jumlah pendapatan bersih tahunan mencapai nisab (bersamaan nilai 85 gram emas semasa) setelah ditolak perbelanjaan asasi (had kifayah) diri dan tanggungan.',
    reference: 'Muzakarah Jawatankuasa Fatwa Kebangsaan · PPZ / LZS',
    tags: ['zakat', 'gaji', 'nisab', 'kewangan', 'harta'],
    embedText:
      'Cara kira zakat pendapatan gaji simpanan emas 2.5 peratus nisab 85 gram emas had kifayah potongan cukai PPZ Selangor Malaysia',
  },
  {
    id: 'f-solat-duduk-sakit',
    category: 'fiqh',
    title: 'Rukhsah Solat Ketika Sakit (Duduk / Berbaring)',
    arabic: 'صَلِّ قَائِمًا، فَإِنْ لَمْ تَسْتَطِعْ فَقَاعِدًا، فَإِنْ لَمْ تَسْتَطِعْ فَعَلَى جَنْبٍ',
    translationMs:
      'Solatlah secara berdiri; jika tidak mampu maka secara duduk (di atas lantai atau kerusi), jika tidak mampu maka berbaring mengiring menghadap kiblat, dan jika masih tidak mampu maka dengan isyarat mata atau hati.',
    reference: 'Sahih al-Bukhari (No. 1117) · Panduan Ibadah Pesakit KKM/JAKIM',
    tags: ['sakit', 'solat', 'kerusi', 'hospital', 'rukhsah'],
    embedText:
      'Cara solat orang sakit atas kerusi baring katil hospital tidak boleh berdiri rukhsah solat tayammum pesakit',
  },
  {
    id: 'f-tayammum-air',
    category: 'fiqh',
    title: 'Panduan Tayammum Ketika Tiada Air Atau Uzur',
    arabic: 'فَتَيَمَّمُوا صَعِيدًا طَيِّبًا فَامْسَحُوا بِوُجُوهِكُمْ وَأَيْدِيكُم مِّنْهُ',
    translationMs:
      'Tayammum dibolehkan apabila ketiadaan air setelah berusaha mencarinya atau mudarat menggunakan air (luka/sakit). Menggunakan debu tanah suci: sapu muka sekali dan kedua-dua tangan hingga siku sekali dengan niat mengharuskan solat.',
    reference: 'Surah An-Nisa\' (4:43) · Fiqh Syafie',
    tags: ['tayammum', 'wuduk', 'sakit', 'debu', 'taharah'],
    embedText:
      'Cara bertayammum tiada air gangguan bekalan air luka balutan simen simen patah tangan hospital debu suci tayammum',
  },
]

/**
 * Pure cosine similarity between two equal-length embedding vectors.
 * Returns a value in [-1, 1], or 0 for empty/zero vectors.
 */
export function cosineSimilarity(a: number[], b: number[]): number {
  if (!a.length || !b.length || a.length !== b.length) return 0
  let dot = 0
  let normA = 0
  let normB = 0
  for (let i = 0; i < a.length; i++) {
    const va = a[i]
    const vb = b[i]
    dot += va * vb
    normA += va * va
    normB += vb * vb
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB)
  if (!Number.isFinite(denom) || denom === 0) return 0
  return Math.max(-1, Math.min(1, dot / denom))
}

/**
 * Maps cosine similarity into an intuitive 0..100 match percentage.
 * Embedding similarities for semantic matches typically fall in [0.35, 0.92].
 */
export function normalizeScore(similarity: number): number {
  if (!Number.isFinite(similarity) || similarity <= 0) return 0
  const scaled = Math.round(((Math.max(0.25, Math.min(0.95, similarity)) - 0.25) / 0.7) * 100)
  return Math.max(1, Math.min(99, scaled))
}

export interface RankSemanticOptions {
  category?: SemanticCategory | 'all'
  topK?: number
  minSimilarity?: number
}

/**
 * Pure ranking function for semantic search results (unit-tested).
 */
export function rankSemanticMatches(
  queryVector: number[],
  corpusEntries: Array<{ item: SemanticCorpusItem; vector: number[] }>,
  options: RankSemanticOptions = {}
): SemanticMatch[] {
  const { category = 'all', topK = 6, minSimilarity = -1 } = options
  const limit = Math.max(1, Math.min(20, topK))

  return corpusEntries
    .filter(({ item }) => category === 'all' || item.category === category)
    .map(({ item, vector }) => {
      const similarity = cosineSimilarity(queryVector, vector)
      return {
        ...item,
        similarity,
        matchPercent: normalizeScore(similarity),
      }
    })
    .filter((entry) => entry.similarity >= minSimilarity)
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, limit)
}
