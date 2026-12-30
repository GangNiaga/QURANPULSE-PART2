/**
 * Curated Doa & Zikir Catalog for QuranPulse Malaysia
 * Organized into Utama (Core), Harian (Daily), and Emosi (Emotions)
 * Inspired by illustrated Dhikr & Dua bento taxonomies with authentic references.
 */

export type DoaTab = 'utama' | 'harian' | 'emosi'

export type DoaIllustrationKey =
  | 'ruqyah'
  | 'pujian'
  | 'selawat'
  | 'quran'
  | 'sunnah'
  | 'istighfar'
  | 'asma'
  | 'makan'
  | 'rumah'
  | 'masjid'
  | 'istikharah'
  | 'musafir'
  | 'haji'
  | 'keluarga'
  | 'gelisah'
  | 'sedih'
  | 'syukur'
  | 'marah'
  | 'lindung'
  | 'taubat'

export interface DoaEntry {
  id: string
  title: string
  arabic: string
  rumi: string
  meaningMs: string
  source: string
  repeat?: number
}

export interface DoaCategory {
  id: string
  tab: DoaTab
  title: string
  subtitle: string
  illustration: DoaIllustrationKey
  bgGradient: string
  accentColor: string
  wide?: boolean
  duas: DoaEntry[]
}

export const DOA_CATEGORIES: DoaCategory[] = [
  // ═══ UTAMA (Main) ═══
  {
    id: 'ruqyah-kesihatan',
    tab: 'utama',
    title: 'Ruqyah & Kesihatan',
    subtitle: 'Doa syifa & kesembuhan',
    illustration: 'ruqyah',
    bgGradient: 'linear-gradient(135deg, #FCD8D4 0%, #F7C5B8 100%)',
    accentColor: '#9A2E25',
    wide: true,
    duas: [
      {
        id: 'syifa-utama',
        title: 'Doa Memohon Kesembuhan Penyakit',
        arabic: 'اللَّهُمَّ رَبَّ النَّاسِ أَذْهِبِ الْبَأْسَ، اشْفِهِ وَأَنْتَ الشَّافِي، لَا شِفَاءَ إِلَّا شِفَاؤُكَ، شِفَاءً لَا يُغَادِرُ سَقَمًا',
        rumi: 'Allahumma rabban-nasi azhibil-ba’s, isyfihi wa antasy-syafi, la syifa’a illa syifa’uk, syifa’an la yughadiru saqama.',
        meaningMs: 'Ya Allah Tuhan sekalian manusia, hilangkanlah kesakitan ini. Sembuhkanlah dia kerana Engkaulah Maha Penyembuh; tiada kesembuhan selain kesembuhan-Mu yang tidak meninggalkan kesan sakit.',
        source: 'Sahih Al-Bukhari (5743) & Muslim',
        repeat: 3,
      },
      {
        id: 'ruqyah-sakit-badan',
        title: 'Doa Meletakkan Tangan Pada Tempat Sakit',
        arabic: 'بِسْمِ اللَّهِ (٣×) أَعُوذُ بِاللَّهِ وَقُدْرَتِهِ مِنْ شَرِّ مَا أَجِدُ وَأُحَاذِرُ (٧×)',
        rumi: 'Bismillah (3x). A’uzu billahi wa qudratihi min syarri ma ajidu wa uhazir (7x).',
        meaningMs: 'Dengan nama Allah. Aku berlindung kepada Allah dan kekuasaan-Nya daripada keburukan apa yang aku rasai dan aku khuatiri.',
        source: 'Sahih Muslim (2202)',
        repeat: 7,
      },
    ],
  },
  {
    id: 'puji-pujian',
    tab: 'utama',
    title: 'Puji-Pujian Allah',
    subtitle: 'Tasbih & tahmid agung',
    illustration: 'pujian',
    bgGradient: 'linear-gradient(135deg, #D5EEF9 0%, #BCE0F5 100%)',
    accentColor: '#134B6E',
    duas: [
      {
        id: 'kalimat-ringan',
        title: 'Dua Kalimah Berat di Timbangan',
        arabic: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ',
        rumi: 'Subhanallahi wa bihamdihi, subhanallahil-‘azim.',
        meaningMs: 'Maha Suci Allah dengan segala pujian bagi-Nya, Maha Suci Allah Yang Maha Agung.',
        source: 'Sahih Al-Bukhari (6406)',
        repeat: 33,
      },
      {
        id: 'empat-kalimah',
        title: 'Empat Kalimah Paling Dicintai Allah',
        arabic: 'سُبْحَانَ اللَّهِ، وَالْحَمْدُ لِلَّهِ، وَلَا إِلَٰهَ إِلَّا اللَّهُ، وَاللَّهُ أَكْبَرُ',
        rumi: 'Subhanallah, walhamdulillah, wa la ilaha illallah, wallahu akbar.',
        meaningMs: 'Maha Suci Allah, segala puji bagi Allah, tiada Tuhan melainkan Allah, dan Allah Maha Besar.',
        source: 'Sahih Muslim (2137)',
        repeat: 33,
      },
    ],
  },
  {
    id: 'selawat-nabi',
    tab: 'utama',
    title: 'Selawat Nabi',
    subtitle: 'Salam ke atas Rasulullah ﷺ',
    illustration: 'selawat',
    bgGradient: 'linear-gradient(135deg, #D2F1E8 0%, #B3E5D8 100%)',
    accentColor: '#0E5648',
    duas: [
      {
        id: 'selawat-ringkas',
        title: 'Selawat Ringkas Harian',
        arabic: 'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ',
        rumi: 'Allahumma salli ‘ala Muhammadin wa ‘ala ali Muhammad.',
        meaningMs: 'Ya Allah, limpahkanlah rahmat ke atas Nabi Muhammad SAW dan keluarga baginda.',
        source: 'Sahih Muslim (408)',
        repeat: 10,
      },
      {
        id: 'selawat-ibrahimiyyah',
        title: 'Selawat Ibrahimiyyah',
        arabic: 'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ كَمَا صَلَّيْتَ عَلَى إِبْرَاهِيمَ وَعَلَى آلِ إِبْرَاهِيمَ إِنَّكَ حَمِيدٌ مَجِيدٌ',
        rumi: 'Allahumma salli ‘ala Muhammadin wa ‘ala ali Muhammad kama sallaita ‘ala Ibrahima wa ‘ala ali Ibrahima innaka hamidum majid.',
        meaningMs: 'Ya Allah, berilah selawat kepada Muhammad dan keluarga Muhammad sebagaimana Engkau telah memberi selawat kepada Ibrahim dan keluarga Ibrahim. Sesungguhnya Engkau Maha Terpuji lagi Maha Mulia.',
        source: 'Sahih Al-Bukhari (3370)',
        repeat: 1,
      },
    ],
  },
  {
    id: 'doa-quran',
    tab: 'utama',
    title: 'Doa Al-Quran',
    subtitle: 'Rabbana daripada Mushaf',
    illustration: 'quran',
    bgGradient: 'linear-gradient(135deg, #F8DFD6 0%, #F2CFC4 100%)',
    accentColor: '#7A3022',
    duas: [
      {
        id: 'rabbana-atina',
        title: 'Doa Kebaikan Dunia & Akhirat',
        arabic: 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ',
        rumi: 'Rabbana atina fid-dunya hasanatan wa fil-akhirati hasanatan wa qina ‘azaban-nar.',
        meaningMs: 'Wahai Tuhan kami, kurniakanlah kami kebaikan di dunia dan kebaikan di akhirat, serta peliharalah kami daripada azab neraka.',
        source: 'Surah Al-Baqarah (2:201)',
      },
      {
        id: 'rabbana-la-tuzigh',
        title: 'Doa Tetapkan Hati Atas Hidayah',
        arabic: 'رَبَّنَا لَا تُزِغْ قُلُوبَنَا بَعْدَ إِذْ هَدَيْتَنَا وَهَبْ لَنَا مِن لَّدُنكَ رَحْمَةً ۚ إِنَّكَ أَنتَ الْوَهَّابُ',
        rumi: 'Rabbana la tuzigh qulubana ba’da iz hadaitana wa hab lana min ladunka rahmah, innaka antal-wahhab.',
        meaningMs: 'Wahai Tuhan kami, janganlah Engkau pesongkan hati kami setelah Engkau memberi petunjuk kepada kami, dan kurniakanlah kami rahmat daripada sisi-Mu.',
        source: 'Surah Ali Imran (3:8)',
      },
    ],
  },
  {
    id: 'doa-sunnah',
    tab: 'utama',
    title: 'Doa Sunnah',
    subtitle: 'Amalan harian Nabi ﷺ',
    illustration: 'sunnah',
    bgGradient: 'linear-gradient(135deg, #FBF0C9 0%, #F4DF9E 100%)',
    accentColor: '#6C4907',
    duas: [
      {
        id: 'ilmu-rezeki-amal',
        title: 'Doa Ilmu Bermanfaat & Rezeki Halal',
        arabic: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ عِلْمًا نَافِعًا، وَرِزْقًا طَيِّبًا، وَعَمَلًا مُتَقَبَّلًا',
        rumi: 'Allahumma inni as’aluka ‘ilman nafi’a, wa rizqan tayyiba, wa ‘amalan mutaqabbala.',
        meaningMs: 'Ya Allah, sesungguhnya aku memohon kepada-Mu ilmu yang bermanfaat, rezeki yang baik lagi halal, dan amalan yang diterima.',
        source: 'Sunan Ibnu Majah (925) · Dibaca selepas Subuh',
      },
      {
        id: 'muqallibal-qulub',
        title: 'Doa Keteguhan Iman',
        arabic: 'يَا مُقَلِّبَ الْقُلُوبِ ثَبِّتْ قَلْبِي عَلَى دِينِكَ',
        rumi: 'Ya muqallibal-qulub, thabbit qalbi ‘ala dinik.',
        meaningMs: 'Wahai Tuhan yang membolak-balikkan hati, tetapkanlah hatiku di atas agama-Mu.',
        source: 'Jami’ At-Tirmidzi (2140)',
      },
    ],
  },
  {
    id: 'istighfar',
    tab: 'utama',
    title: 'Istighfar',
    subtitle: 'Penyucian jiwa & hati',
    illustration: 'istighfar',
    bgGradient: 'linear-gradient(135deg, #FCE7C6 0%, #F8D3A3 100%)',
    accentColor: '#7C3E0B',
    duas: [
      {
        id: 'sayyidul-istighfar',
        title: 'Sayyidul Istighfar (Penghulu Istighfar)',
        arabic: 'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَٰهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ',
        rumi: 'Allahumma anta rabbi la ilaha illa anta, khalaqtani wa ana ‘abduka... faghfir li fa innahu la yaghfiruz-zunuba illa anta.',
        meaningMs: 'Ya Allah, Engkaulah Tuhanku, tiada Tuhan melainkan Engkau yang menciptakanku dan aku hamba-Mu. Aku mengakui nikmat-Mu ke atasku dan aku mengakui dosaku, maka ampunilah aku kerana tiada yang mengampuni dosa melainkan Engkau.',
        source: 'Sahih Al-Bukhari (6306)',
      },
      {
        id: 'istighfar-ringkas',
        title: 'Istighfar Agung',
        arabic: 'أَسْتَغْفِرُ اللَّهَ الْعَظِيمَ الَّذِي لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ وَأَتُوبُ إِلَيْهِ',
        rumi: 'Astaghfirullahal-‘azimallazi la ilaha illa huwal-hayyul-qayyumu wa atubu ilaih.',
        meaningMs: 'Aku memohon keampunan kepada Allah Yang Maha Agung, tiada Tuhan selain Dia Yang Maha Hidup lagi Maha Berdiri Sendiri, dan aku bertaubat kepada-Nya.',
        source: 'Sunan Abu Daud (1517)',
        repeat: 3,
      },
    ],
  },
  {
    id: 'asmaul-husna',
    tab: 'utama',
    title: 'Asmaul Husna',
    subtitle: '99 Nama Allah Yang Indah',
    illustration: 'asma',
    bgGradient: 'linear-gradient(135deg, #D9E2FB 0%, #C2D1F7 100%)',
    accentColor: '#1E3A7A',
    wide: true,
    duas: [
      {
        id: 'doa-asma-husna',
        title: 'Berdoa Dengan Nama-Nama Allah',
        arabic: 'يَا حَيُّ يَا قَيُّومُ بِرَحْمَتِكَ أَسْتَغِيثُ، أَصْلِحْ لِي شَأْنِي كُلَّهُ وَلَا تَكِلْنِي إِلَى نَفْسِي طَرْفَةَ عَيْنٍ',
        rumi: 'Ya Hayyu ya Qayyum birahmatika astaghith, aslih li sya’ni kullahu wa la takilni ila nafsi tarfata ‘ain.',
        meaningMs: 'Wahai Yang Maha Hidup, wahai Yang Maha Berdiri Sendiri, dengan rahmat-Mu aku memohon pertolongan; perbaikilah segala urusanku dan janganlah Engkau serahkan aku kepada diriku sendiri walau sekelip mata.',
        source: 'Al-Mustadrak Al-Hakim · Sahih',
      },
    ],
  },

  // ═══ HARIAN (Other / Daily) ═══
  {
    id: 'makan-minum',
    tab: 'harian',
    title: 'Makan & Minum',
    subtitle: 'Sebelum & selepas makan',
    illustration: 'makan',
    bgGradient: 'linear-gradient(135deg, #FDE4C8 0%, #F8CCA0 100%)',
    accentColor: '#7C3A0B',
    duas: [
      {
        id: 'sebelum-makan',
        title: 'Doa Sebelum Makan',
        arabic: 'بِسْمِ اللَّهِ ۝ اللَّهُمَّ بَارِكْ لَنَا فِيمَا رَزَقْتَنَا وَقِنَا عَذَابَ النَّارِ',
        rumi: 'Bismillah. Allahumma barik lana fima razaqtana wa qina ‘azaban-nar.',
        meaningMs: 'Dengan nama Allah. Ya Allah, berkatilah kami pada rezeki yang Engkau kurniakan kepada kami dan peliharalah kami daripada azab neraka.',
        source: 'Amalan Sunnah & Hisnul Muslim',
      },
      {
        id: 'selepas-makan',
        title: 'Doa Selepas Makan',
        arabic: 'الْحَمْدُ لِلَّهِ الَّذِي أَطْعَمَنَا وَسَقَانَا وَجَعَلَنَا مُسْلِمِينَ',
        rumi: 'Alhamdulillahillazi at’amana wa saqana wa ja’alana muslimin.',
        meaningMs: 'Segala puji bagi Allah yang telah memberi kami makan dan minum serta menjadikan kami golongan Muslimin.',
        source: 'Sunan Abu Daud (3850)',
      },
    ],
  },
  {
    id: 'rumah',
    tab: 'harian',
    title: 'Masuk & Keluar Rumah',
    subtitle: 'Tawakal langkah harian',
    illustration: 'rumah',
    bgGradient: 'linear-gradient(135deg, #F6DCD9 0%, #ECC4C0 100%)',
    accentColor: '#7C2926',
    duas: [
      {
        id: 'keluar-rumah',
        title: 'Doa Keluar Rumah',
        arabic: 'بِسْمِ اللَّهِ تَوَكَّلْتُ عَلَى اللَّهِ، لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ',
        rumi: 'Bismillahi tawakkaltu ‘alallah, la haula wa la quwwata illa billah.',
        meaningMs: 'Dengan nama Allah, aku bertawakal kepada Allah; tiada daya dan kekuatan melainkan dengan pertolongan Allah.',
        source: 'Sunan Abu Daud (5095)',
      },
    ],
  },
  {
    id: 'masjid-azan',
    tab: 'harian',
    title: 'Azan & Masjid',
    subtitle: 'Masuk masjid & selepas azan',
    illustration: 'masjid',
    bgGradient: 'linear-gradient(135deg, #D9E6FA 0%, #BFD6F5 100%)',
    accentColor: '#1C3F72',
    duas: [
      {
        id: 'masuk-masjid',
        title: 'Doa Masuk Masjid',
        arabic: 'اللَّهُمَّ افْتَحْ لِي أَبْوَابَ رَحْمَتِكَ',
        rumi: 'Allahummaftah li abwaba rahmatik.',
        meaningMs: 'Ya Allah, bukakanlah bagiku pintu-pintu rahmat-Mu.',
        source: 'Sahih Muslim (713)',
      },
      {
        id: 'selepas-azan',
        title: 'Doa Selepas Azan',
        arabic: 'اللَّهُمَّ رَبَّ هَٰذِهِ الدَّعْوَةِ التَّامَّةِ وَالصَّلَاةِ الْقَائِمَةِ آتِ مُحَمَّدًا الْوَسِيلَةَ وَالْفَضِيلَةَ',
        rumi: 'Allahumma rabba hazihid-da’watit-tammah was-salatil-qa’imah ati Muhammadanil-wasilata wal-fadilah.',
        meaningMs: 'Ya Allah, Tuhan seruan yang sempurna ini dan solat yang akan didirikan, kurniakanlah Nabi Muhammad SAW al-wasilah dan kelebihan.',
        source: 'Sahih Al-Bukhari (614)',
      },
    ],
  },
  {
    id: 'istikharah',
    tab: 'harian',
    title: 'Istikharah',
    subtitle: 'Mohon petunjuk pilihan terbaik',
    illustration: 'istikharah',
    bgGradient: 'linear-gradient(135deg, #CEF0E0 0%, #ADE2C9 100%)',
    accentColor: '#11533B',
    duas: [
      {
        id: 'doa-istikharah',
        title: 'Intipati Doa Istikharah',
        arabic: 'اللَّهُمَّ إِنِّي أَسْتَخِيرُكَ بِعِلْمِكَ، وَأَسْتَقْدِرُكَ بِقُدْرَتِكَ، وَأَسْأَلُكَ مِنْ فَضْلِكَ الْعَظِيمِ',
        rumi: 'Allahumma inni astakhiruka bi’ilmika, wa astaqdiruka biqudratika, wa as’aluka min fadlikal-‘azim.',
        meaningMs: 'Ya Allah, sesungguhnya aku memohon pilihan yang terbaik dengan ilmu-Mu, memohon kekuatan dengan kekuasaan-Mu, dan memohon limpah kurnia-Mu yang agung.',
        source: 'Sahih Al-Bukhari (1162)',
      },
    ],
  },
  {
    id: 'musafir',
    tab: 'harian',
    title: 'Musafir & Perjalanan',
    subtitle: 'Naik kenderaan & balik kampung',
    illustration: 'musafir',
    bgGradient: 'linear-gradient(135deg, #F8E0D4 0%, #F1CBB8 100%)',
    accentColor: '#7A341C',
    duas: [
      {
        id: 'naik-kenderaan',
        title: 'Doa Menaiki Kenderaan',
        arabic: 'سُبْحَانَ الَّذِي سَخَّرَ لَنَا هَٰذَا وَمَا كُنَّا لَهُ مُقْرِنِينَ وَإِنَّا إِلَىٰ رَبِّنَا لَمُنقَلِبُونَ',
        rumi: 'Subhanallazi sakhkhara lana haza wa ma kunna lahu muqrinin, wa inna ila rabbina lamunqalibun.',
        meaningMs: 'Maha Suci Tuhan yang telah memudahkan kenderaan ini bagi kami, sedang kami sebelum itu tidak terdaya menguasainya, dan sesungguhnya kepada Tuhan kami, kami akan kembali.',
        source: 'Surah Az-Zukhruf (43:13–14)',
      },
    ],
  },
  {
    id: 'haji-umrah',
    tab: 'harian',
    title: 'Haji & Umrah',
    subtitle: 'Talbiyah & doa di Tanah Suci',
    illustration: 'haji',
    bgGradient: 'linear-gradient(135deg, #D5EFE0 0%, #BAE3CC 100%)',
    accentColor: '#134D33',
    duas: [
      {
        id: 'talbiyah',
        title: 'Lafaz Talbiyah',
        arabic: 'لَبَّيْكَ اللَّهُمَّ لَبَّيْكَ، لَبَّيْكَ لَا شَرِيكَ لَكَ لَبَّيْكَ، إِنَّ الْحَمْدَ وَالنِّعْمَةَ لَكَ وَالْمُلْكَ، لَا شَرِيكَ لَكَ',
        rumi: 'Labbaikallahumma labbaik, labbaika la syarika laka labbaik. Innal-hamda wan-ni’mata laka wal-mulk, la syarika lak.',
        meaningMs: 'Hamba-Mu datang menyahut panggilan-Mu ya Allah, tiada sekutu bagi-Mu. Sesungguhnya segala pujian, nikmat dan kerajaan adalah milik-Mu.',
        source: 'Sahih Al-Bukhari (1549)',
      },
    ],
  },
  {
    id: 'keluarga-zuriat',
    tab: 'harian',
    title: 'Keluarga & Zuriat',
    subtitle: 'Ibu bapa & penyejuk mata',
    illustration: 'keluarga',
    bgGradient: 'linear-gradient(135deg, #FADCE1 0%, #F4C4CC 100%)',
    accentColor: '#7F1D3A',
    duas: [
      {
        id: 'doa-ibu-bapa',
        title: 'Doa Untuk Kedua Ibu Bapa',
        arabic: 'رَّبِّ ارْحَمْهُمَا كَمَا رَبَّيَانِي صَغِيرًا',
        rumi: 'Rabbirhamhuma kama rabbayani saghira.',
        meaningMs: 'Wahai Tuhanku, cucurilah rahmat kepada mereka berdua sebagaimana mereka telah mencurahkan kasih sayang memelihara dan mendidikku semasa kecil.',
        source: 'Surah Al-Isra’ (17:24)',
      },
      {
        id: 'doa-keluarga',
        title: 'Doa Keluarga Penyejuk Mata',
        arabic: 'رَبَّنَا هَبْ لَنَا مِنْ أَزْوَاجِنَا وَذُرِّيَّاتِنَا قُرَّةَ أَعْيُنٍ وَاجْعَلْنَا لِلْمُتَّقِينَ إِمَامًا',
        rumi: 'Rabbana hab lana min azwajina wa zurriyyatina qurrata a’yunin waj’alna lil-muttaqina imama.',
        meaningMs: 'Wahai Tuhan kami, kurniakanlah kami pasangan hidup dan zuriat keturunan yang menjadi penyejuk mata, serta jadikanlah kami pemimpin bagi orang yang bertakwa.',
        source: 'Surah Al-Furqan (25:74)',
      },
    ],
  },

  // ═══ EMOSI (Emotions) ═══
  {
    id: 'gelisah-risau',
    tab: 'emosi',
    title: 'Gelisah & Risau',
    subtitle: 'Ketenangan jiwa diuji',
    illustration: 'gelisah',
    bgGradient: 'linear-gradient(135deg, #D5EAFA 0%, #B8DAF4 100%)',
    accentColor: '#13466E',
    duas: [
      {
        id: 'doa-hilang-duka',
        title: 'Doa Menghilangkan Resah & Hutang',
        arabic: 'اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْهَمِّ وَالْحَزَنِ، وَالْعَجْزِ وَالْكَسَلِ، وَالْبُخْلِ وَالْجُبْنِ، وَضَلَعِ الدَّيْنِ وَغَلَبَةِ الرِّجَالِ',
        rumi: 'Allahumma inni a’uzu bika minal-hammi wal-hazan, wal-‘ajzi wal-kasal, wal-bukhli wal-jubn, wa dala’id-daini wa ghalabatir-rijal.',
        meaningMs: 'Ya Allah, aku berlindung kepada-Mu daripada rasa sedih dan gelisah, kelemahan dan kemalasan, sifat bakhil dan penakut, serta beban hutang dan tekanan manusia.',
        source: 'Sahih Al-Bukhari (6369)',
      },
    ],
  },
  {
    id: 'sedih-diuji',
    tab: 'emosi',
    title: 'Sedih & Diuji',
    subtitle: 'Doa Nabi Yunus & kelapangan',
    illustration: 'sedih',
    bgGradient: 'linear-gradient(135deg, #E2E0F9 0%, #CEC9F4 100%)',
    accentColor: '#362B7A',
    duas: [
      {
        id: 'doa-nabi-yunus',
        title: 'Doa Nabi Yunus a.s. Ketika Kesusahan',
        arabic: 'لَا إِلَٰهَ إِلَّا أَنتَ سُبْحَانَكَ إِنِّي كُنتُ مِنَ الظَّالِمِينَ',
        rumi: 'La ilaha illa anta subhanaka inni kuntu minaz-zalimin.',
        meaningMs: 'Tiada Tuhan melainkan Engkau, Maha Suci Engkau; sesungguhnya aku termasuk dalam kalangan orang yang menzalimi diri sendiri.',
        source: 'Surah Al-Anbiya’ (21:87)',
      },
    ],
  },
  {
    id: 'syukur-gembira',
    tab: 'emosi',
    title: 'Syukur & Gembira',
    subtitle: 'Hargai nikmat Allah',
    illustration: 'syukur',
    bgGradient: 'linear-gradient(135deg, #FBF0C4 0%, #F4DF8F 100%)',
    accentColor: '#6D4B06',
    duas: [
      {
        id: 'doa-syukur-nikmat',
        title: 'Doa Ketika Menerima Berita Gembira',
        arabic: 'الْحَمْدُ لِلَّهِ الَّذِي بِنِعْمَتِهِ تَتِمُّ الصَّالِحَاتُ',
        rumi: 'Alhamdulillahillazi bini’matihi tatimmus-salihat.',
        meaningMs: 'Segala puji bagi Allah yang dengan nikmat-Nya sempurnalah segala kebaikan.',
        source: 'Sunan Ibnu Majah (3803)',
      },
    ],
  },
  {
    id: 'marah-sabar',
    tab: 'emosi',
    title: 'Marah & Sabar',
    subtitle: 'Meredakan amarah',
    illustration: 'marah',
    bgGradient: 'linear-gradient(135deg, #FADBD2 0%, #F4C0B2 100%)',
    accentColor: '#832919',
    duas: [
      {
        id: 'redakan-marah',
        title: 'Doa Ketika Marah',
        arabic: 'أَعُوذُ بِاللَّهِ مِنَ الشَّيْطَانِ الرَّجِيمِ',
        rumi: 'A’uzu billahi minasy-syaitanir-rajim.',
        meaningMs: 'Aku berlindung dengan Allah daripada godaan syaitan yang direjam.',
        source: 'Sahih Al-Bukhari (3282)',
      },
    ],
  },
  {
    id: 'perlindungan',
    tab: 'emosi',
    title: 'Mohon Perlindungan',
    subtitle: 'Benteng daripada ketakutan',
    illustration: 'lindung',
    bgGradient: 'linear-gradient(135deg, #CFEFE6 0%, #AEE2D5 100%)',
    accentColor: '#0E5245',
    duas: [
      {
        id: 'hasbunallah',
        title: 'Cukuplah Allah Sebagai Penolong',
        arabic: 'حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ',
        rumi: 'Hasbunallahu wa ni’mal-wakil.',
        meaningMs: 'Cukuplah Allah menjadi Penolong kami dan Dia sebaik-baik Pelindung.',
        source: 'Surah Ali Imran (3:173)',
      },
    ],
  },
  {
    id: 'keampunan',
    tab: 'emosi',
    title: 'Insaf & Bertaubat',
    subtitle: 'Kembali kepada kasih Allah',
    illustration: 'taubat',
    bgGradient: 'linear-gradient(135deg, #F6E5D0 0%, #ECD0AE 100%)',
    accentColor: '#6E3E11',
    duas: [
      {
        id: 'doa-taubat-adam',
        title: 'Doa Taubat Nabi Adam a.s.',
        arabic: 'رَبَّنَا ظَلَمْنَا أَنفُسَنَا وَإِن لَّمْ تَغْفِرْ لَنَا وَتَرْحَمْنَا لَنَكُونَنَّ مِنَ الْخَاسِرِينَ',
        rumi: 'Rabbana zalamna anfusana wa in lam taghfir lana wa tarhamna lanakunanna minal-khasirin.',
        meaningMs: 'Wahai Tuhan kami, kami telah menganiaya diri kami sendiri; jika Engkau tidak mengampunkan kami dan tidak merahmati kami, nescaya jadilah kami daripada golongan yang rugi.',
        source: 'Surah Al-A’raf (7:23)',
      },
    ],
  },
]

export function filterDoaCategories(tab: DoaTab, query = ''): DoaCategory[] {
  const normalized = query.trim().toLowerCase()
  return DOA_CATEGORIES.filter((cat) => {
    if (cat.tab !== tab && !normalized) return false
    if (!normalized) return true
    if (cat.title.toLowerCase().includes(normalized) || cat.subtitle.toLowerCase().includes(normalized)) {
      return true
    }
    return cat.duas.some(
      (d) =>
        d.title.toLowerCase().includes(normalized) ||
        d.meaningMs.toLowerCase().includes(normalized) ||
        d.rumi.toLowerCase().includes(normalized)
    )
  })
}

export function getDoaCategoryById(id: string): DoaCategory | undefined {
  return DOA_CATEGORIES.find((cat) => cat.id === id)
}

export function getTotalDoaCount(): number {
  return DOA_CATEGORIES.reduce((sum, cat) => sum + cat.duas.length, 0)
}
