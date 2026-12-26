import React from 'react';
import type { AdatRegionKey, ThemeTemplate } from '../types';

export const ADAT_REGION_OPTIONS: Array<{ key: AdatRegionKey; label: string }> = [
  { key: 'aceh', label: 'Aceh' },
  { key: 'batak', label: 'Sumatera Utara (Batak)' },
  { key: 'minang', label: 'Sumatera Barat (Minang)' },
  { key: 'melayu', label: 'Riau (Melayu)' },
  { key: 'palembang', label: 'Sumatera Selatan (Palembang)' },
  { key: 'lampung', label: 'Lampung' },
  { key: 'betawi', label: 'DKI Jakarta (Betawi)' },
  { key: 'sunda', label: 'Jawa Barat (Sunda)' },
  { key: 'jawa', label: 'Jawa (Kraton / Yogya / Solo)' },
  { key: 'madura', label: 'Madura' },
  { key: 'bali', label: 'Bali' },
  { key: 'sasak', label: 'NTB (Sasak Lombok)' },
  { key: 'sumba', label: 'NTT (Sumba)' },
  { key: 'flores', label: 'NTT (Flores)' },
  { key: 'banjar', label: 'Kalimantan Selatan (Banjar)' },
  { key: 'dayak', label: 'Kalimantan (Dayak)' },
  { key: 'kutai', label: 'Kalimantan Timur (Kutai)' },
  { key: 'bugis', label: 'Sulawesi Selatan (Bugis-Makassar)' },
  { key: 'toraja', label: 'Sulawesi Selatan (Toraja)' },
  { key: 'minahasa', label: 'Sulawesi Utara (Minahasa)' },
  { key: 'gorontalo', label: 'Gorontalo' },
  { key: 'maluku', label: 'Maluku (Ambon)' },
  { key: 'ternate', label: 'Maluku Utara (Ternate)' },
  { key: 'papua', label: 'Papua (Cendrawasih)' },
  { key: 'asmat', label: 'Papua Selatan (Asmat)' },
  { key: 'raja-ampat', label: 'Papua Barat Daya (Raja Ampat)' },
];

export type AdatPatternKind =
  | 'batik-parang'
  | 'melati-vine'
  | 'songket-diamond'
  | 'bali-mandala'
  | 'phinisi-wave'
  | 'gorga-zigzag'
  | 'aceh-arch'
  | 'kembang-radial'
  | 'sasirangan-wave'
  | 'ikat-stepped'
  | 'toraja-sunburst'
  | 'dayak-swirl'
  | 'karawo-lattice'
  | 'pearl-shell'
  | 'asmat-chevron'
  | 'raja-ampat-wave';

export interface AdatCulturalMeta {
  greeting: string;
  closing: string;
  coupleHeading: string;
  ceremonyTitle: string;
  giftLabel: string;
  motifName: string;
  secondaryColor: string;
  patternKind: AdatPatternKind;
  ornamentAccentLabel: string;
}

export const ADAT_CULTURAL_META: Record<AdatRegionKey, AdatCulturalMeta> = {
  jawa: {
    greeting: 'Sugeng Rawuh · Assalamu’alaikum',
    closing: 'Matur Nuwun Sanget',
    coupleHeading: 'Temanten Kakung & Putri',
    ceremonyTitle: 'Prosesi Ijab & Panggih',
    giftLabel: 'Tali Asih & Doa Restu',
    motifName: 'Gunungan Wayang & Batik Sogan',
    secondaryColor: '#5C3A1E',
    patternKind: 'batik-parang',
    ornamentAccentLabel: 'Gunungan · Kawung',
  },
  sunda: {
    greeting: 'Sampurasun · Assalamu’alaikum',
    closing: 'Hatur Nuhun Pisan',
    coupleHeading: 'Panganten Pameget & Istri',
    ceremonyTitle: 'Akad, Saweran & Resepsi',
    giftLabel: 'Kadeudeuh & Tanda Kasih',
    motifName: 'Siger Melati & Mega Mendung',
    secondaryColor: '#4F6D5A',
    patternKind: 'melati-vine',
    ornamentAccentLabel: 'Siger · Ronce Melati',
  },
  minang: {
    greeting: 'Assalamu’alaikum · Salam Adat',
    closing: 'Tarimo Kasih Banyak',
    coupleHeading: 'Marapulai & Anak Daro',
    ceremonyTitle: 'Baralek Gadang & Resepsi',
    giftLabel: 'Tando Kasiah & Doa',
    motifName: 'Songket Pucuk Rebung & Bagonjong',
    secondaryColor: '#8B1E2B',
    patternKind: 'songket-diamond',
    ornamentAccentLabel: 'Bagonjong · Suntiang',
  },
  bali: {
    greeting: 'Om Swastiastu',
    closing: 'Om Shanti Shanti Shanti Om · Suksma',
    coupleHeading: 'Mewiwaha · Pengantin',
    ceremonyTitle: 'Upacara Pawiwahan & Resepsi',
    giftLabel: 'Puniah & Tanda Kasih',
    motifName: 'Candi Bentar & Prada Kamboja',
    secondaryColor: '#2D5A3F',
    patternKind: 'bali-mandala',
    ornamentAccentLabel: 'Candi Bentar · Teratai',
  },
  bugis: {
    greeting: 'Assalamu’alaikum · Tabe’',
    closing: 'Kurru Sumanga’ · Terima Kasih',
    coupleHeading: 'Botting Oroane & Makkunrai',
    ceremonyTitle: 'Mappacci, Akad & Walimah',
    giftLabel: 'Passolo & Tanda Kasih',
    motifName: 'Layar Phinisi & Lipa Sabbe',
    secondaryColor: '#0F5C4E',
    patternKind: 'phinisi-wave',
    ornamentAccentLabel: 'Phinisi · Baju Bodo',
  },
  batak: {
    greeting: 'Horas · Salam Sejahtera',
    closing: 'Mauliate Godang · Horas',
    coupleHeading: 'Pangoli & Oroan',
    ceremonyTitle: 'Pemberkatan & Pesta Unjuk',
    giftLabel: 'Tumpak & Tanda Kasih',
    motifName: 'Ukiran Gorga & Ulos Ragidup',
    secondaryColor: '#8C1F22',
    patternKind: 'gorga-zigzag',
    ornamentAccentLabel: 'Gorga · Ulos Toba',
  },
  palembang: {
    greeting: 'Assalamu’alaikum · Tabik',
    closing: 'Terima Kasih · Salam Hormat',
    coupleHeading: 'Pengantin Aesan Gede',
    ceremonyTitle: 'Akad & Sedekah Walimah',
    giftLabel: 'Tanda Kasih Sriwijaya',
    motifName: 'Songket Lepus Benang Emas',
    secondaryColor: '#7D1924',
    patternKind: 'songket-diamond',
    ornamentAccentLabel: 'Aesan Gede · Lepus',
  },
  aceh: {
    greeting: 'Assalamu’alaikum · Saleum',
    closing: 'Teurimong Geunaseh',
    coupleHeading: 'Linto Baro & Dara Baro',
    ceremonyTitle: 'Intat Linto & Resepsi',
    giftLabel: 'Tanda Kasih & Doa Restu',
    motifName: 'Pintu Aceh & Kasab Emas',
    secondaryColor: '#1F3A2E',
    patternKind: 'aceh-arch',
    ornamentAccentLabel: 'Pintu Aceh · Kasab',
  },
  betawi: {
    greeting: 'Assalamu’alaikum · Salam Hangat',
    closing: 'Terima Kasih · Mpok & Abang',
    coupleHeading: 'Abang & None Manten',
    ceremonyTitle: 'Akad, Palang Pintu & Resepsi',
    giftLabel: 'Tanda Kasih Betawi',
    motifName: 'Kembang Goyang & Gigi Balang',
    secondaryColor: '#8C3B1E',
    patternKind: 'kembang-radial',
    ornamentAccentLabel: 'Gigi Balang · Melati',
  },
  banjar: {
    greeting: 'Assalamu’alaikum · Salam Banua',
    closing: 'Terima Kasih · Salam Hormat',
    coupleHeading: 'Pengantin Baamar Galung',
    ceremonyTitle: 'Akad & Badudus Resepsi',
    giftLabel: 'Tanda Kasih & Doa',
    motifName: 'Sasirangan Intan Martapura',
    secondaryColor: '#7A5B14',
    patternKind: 'sasirangan-wave',
    ornamentAccentLabel: 'Sasirangan · Intan',
  },
  melayu: {
    greeting: 'Assalamu’alaikum · Salam Melayu',
    closing: 'Terima Kasih · Beribu Hormat',
    coupleHeading: 'Raja & Ratu Sehari',
    ceremonyTitle: 'Tepuk Tepung Tawar & Resepsi',
    giftLabel: 'Tanda Kasih Diraja',
    motifName: 'Selembayung & Songket Riau',
    secondaryColor: '#1E5B3F',
    patternKind: 'songket-diamond',
    ornamentAccentLabel: 'Selembayung · Songket',
  },
  madura: {
    greeting: 'Assalamu’alaikum · Salam Panghormatan',
    closing: 'Mator Sakalangkong',
    coupleHeading: 'Panganten Lake’ & Bini’',
    ceremonyTitle: 'Akad & Walimatul Ursy',
    giftLabel: 'Tanda Kasih & Doa Restu',
    motifName: 'Batik Pesisir & Medali Kuningan',
    secondaryColor: '#7A2118',
    patternKind: 'kembang-radial',
    ornamentAccentLabel: 'Batik Gentongan',
  },
  sasak: {
    greeting: 'Assalamu’alaikum · Tiang Tabe’',
    closing: 'Tampiaseh · Terima Kasih',
    coupleHeading: 'Pengantin Adat Sasak',
    ceremonyTitle: 'Sorong Serah & Nyongkolan',
    giftLabel: 'Tanda Kasih Tenun Sasak',
    motifName: 'Songket Subahnale & Lumbung',
    secondaryColor: '#6B4226',
    patternKind: 'ikat-stepped',
    ornamentAccentLabel: 'Lumbung · Subahnale',
  },
  toraja: {
    greeting: 'Salama’ · Kurru Sumanga’',
    closing: 'Kurru Sumanga’ · Terima Kasih',
    coupleHeading: 'Pengantin Adat Toraja',
    ceremonyTitle: 'Pemberkatan & Rambu Tuka’',
    giftLabel: 'Tanda Kasih & Doa',
    motifName: 'Tongkonan & Pa’barre Allo',
    secondaryColor: '#8C271E',
    patternKind: 'toraja-sunburst',
    ornamentAccentLabel: 'Tongkonan · Ukiran',
  },
  lampung: {
    greeting: 'Tabik Pun · Assalamu’alaikum',
    closing: 'Terima Kasih · Tabik Pun',
    coupleHeading: 'Mulei & Meghanai',
    ceremonyTitle: 'Akad & Begawi Adat',
    giftLabel: 'Tanda Kasih Sai Bumi',
    motifName: 'Siger 9 Pucuk & Kain Tapis',
    secondaryColor: '#7A1F16',
    patternKind: 'songket-diamond',
    ornamentAccentLabel: 'Siger · Tapis Emas',
  },
  sumba: {
    greeting: 'Salam Damai · Kabora',
    closing: 'Terima Kasih · Ndia Na',
    coupleHeading: 'Pengantin Adat Sumba',
    ceremonyTitle: 'Prosesi Adat & Resepsi',
    giftLabel: 'Tanda Kasih & Doa Restu',
    motifName: 'Tenun Ikat & Mamuli Sumba',
    secondaryColor: '#6B2A1A',
    patternKind: 'ikat-stepped',
    ornamentAccentLabel: 'Mamuli · Tenun Ikat',
  },
  flores: {
    greeting: 'Salam Damai · Salama’',
    closing: 'Terima Kasih Banyak',
    coupleHeading: 'Pengantin Adat Flores',
    ceremonyTitle: 'Pemberkatan & Pesta Adat',
    giftLabel: 'Tanda Kasih & Doa',
    motifName: 'Tenun Songke & Kelimutu',
    secondaryColor: '#1F5C60',
    patternKind: 'ikat-stepped',
    ornamentAccentLabel: 'Songke · Kelimutu',
  },
  dayak: {
    greeting: 'Adil Ka’ Talino · Salam Damai',
    closing: 'Terima Kasih · Salam Borneo',
    coupleHeading: 'Pengantin Adat Dayak',
    ceremonyTitle: 'Prosesi Adat & Resepsi',
    giftLabel: 'Tanda Kasih Borneo',
    motifName: 'Burung Enggang & Ukiran Talawang',
    secondaryColor: '#9C3419',
    patternKind: 'dayak-swirl',
    ornamentAccentLabel: 'Enggang · Talawang',
  },
  kutai: {
    greeting: 'Assalamu’alaikum · Salam Hormat',
    closing: 'Terima Kasih · Salam Sejahtera',
    coupleHeading: 'Pengantin Adat Kutai',
    ceremonyTitle: 'Akad & Resepsi Keraton',
    giftLabel: 'Tanda Kasih & Doa Restu',
    motifName: 'Mahkota Sultanat & Ulap Doyo',
    secondaryColor: '#7A5A12',
    patternKind: 'songket-diamond',
    ornamentAccentLabel: 'Ulap Doyo · Mahkota',
  },
  minahasa: {
    greeting: 'Syalom · Salam Sejahtera',
    closing: 'Pakatuan Wo Pakalawiren · Terima Kasih',
    coupleHeading: 'Pengantin Adat Minahasa',
    ceremonyTitle: 'Pemberkatan & Mapalus Syukuran',
    giftLabel: 'Tanda Kasih & Doa',
    motifName: 'Sayap Burung Manguni',
    secondaryColor: '#1D4263',
    patternKind: 'dayak-swirl',
    ornamentAccentLabel: 'Manguni · Kabasaran',
  },
  gorontalo: {
    greeting: 'Assalamu’alaikum · Salam Adati',
    closing: 'Mopiyohu · Terima Kasih',
    coupleHeading: 'Tadua & Tiiloliyo',
    ceremonyTitle: 'Tolobalango, Akad & Resepsi',
    giftLabel: 'Tanda Kasih Karawo',
    motifName: 'Sulaman Benang Karawo',
    secondaryColor: '#692554',
    patternKind: 'karawo-lattice',
    ornamentAccentLabel: 'Sulam Karawo',
  },
  maluku: {
    greeting: 'Syalom · Ale Rasa Beta Rasa',
    closing: 'Dangke Banyak · Salam Damai',
    coupleHeading: 'Pengantin Adat Maluku',
    ceremonyTitle: 'Pemberkatan & Pesta Syukur',
    giftLabel: 'Tanda Kasih & Doa Restu',
    motifName: 'Mutiara Banda & Cengkeh',
    secondaryColor: '#1E5B5A',
    patternKind: 'pearl-shell',
    ornamentAccentLabel: 'Mutiara · Cengkeh',
  },
  ternate: {
    greeting: 'Assalamu’alaikum · Salam Moloku',
    closing: 'Suba Jou · Terima Kasih',
    coupleHeading: 'Pengantin Kesultanan Ternate',
    ceremonyTitle: 'Akad & Walimah Adat',
    giftLabel: 'Tanda Kasih & Doa',
    motifName: 'Bunga Cengkeh & Sulam Emas',
    secondaryColor: '#3E2B61',
    patternKind: 'pearl-shell',
    ornamentAccentLabel: 'Moloku · Sulam Emas',
  },
  papua: {
    greeting: 'Syalom · Salam Kasih Papua',
    closing: 'Terima Kasih · Tuhan Memberkati',
    coupleHeading: 'Pengantin Adat Papua',
    ceremonyTitle: 'Pemberkatan & Pesta Syukuran',
    giftLabel: 'Tanda Kasih & Doa Restu',
    motifName: 'Bulu Cendrawasih & Tifa',
    secondaryColor: '#7D4214',
    patternKind: 'asmat-chevron',
    ornamentAccentLabel: 'Cendrawasih · Tifa',
  },
  asmat: {
    greeting: 'Salam Kasih · Syalom',
    closing: 'Terima Kasih · Damai Menyertai',
    coupleHeading: 'Pengantin Adat Asmat',
    ceremonyTitle: 'Pemberkatan & Jamuan Syukur',
    giftLabel: 'Tanda Kasih & Doa',
    motifName: 'Ukiran Perisai Asmat',
    secondaryColor: '#6E2614',
    patternKind: 'asmat-chevron',
    ornamentAccentLabel: 'Ukiran Perisai Asmat',
  },
  'raja-ampat': {
    greeting: 'Salam Kasih · Damai Laut Timur',
    closing: 'Terima Kasih · Tuhan Memberkati',
    coupleHeading: 'Pengantin Raja Ampat',
    ceremonyTitle: 'Pemberkatan & Pesta Pesisir',
    giftLabel: 'Tanda Kasih & Doa Restu',
    motifName: 'Siluet Karst & Ombak Korowel',
    secondaryColor: '#1B5E6B',
    patternKind: 'raja-ampat-wave',
    ornamentAccentLabel: 'Karst · Korowel',
  },
};

/**
 * Safety resolver so any theme categorized as 'Adat' ALWAYS resolves to an authentic AdatRegionKey,
 * even if older cached localStorage entries were missing the explicit adatRegion property.
 */
export function resolveAdatRegion(theme: ThemeTemplate): AdatRegionKey | undefined {
  if (theme.adatRegion) return theme.adatRegion;
  if (theme.category !== 'Adat') return undefined;
  const hay = `${theme.id} ${theme.name} ${theme.regionLabel ?? ''}`.toLowerCase();
  if (hay.includes('sunda')) return 'sunda';
  if (hay.includes('minang')) return 'minang';
  if (hay.includes('bali')) return 'bali';
  if (hay.includes('bugis') || hay.includes('makassar')) return 'bugis';
  if (hay.includes('batak') || hay.includes('ulos')) return 'batak';
  if (hay.includes('palembang') || hay.includes('sriwijaya')) return 'palembang';
  if (hay.includes('aceh')) return 'aceh';
  if (hay.includes('betawi')) return 'betawi';
  if (hay.includes('banjar')) return 'banjar';
  if (hay.includes('melayu') || hay.includes('riau')) return 'melayu';
  if (hay.includes('madura')) return 'madura';
  if (hay.includes('sasak') || hay.includes('lombok')) return 'sasak';
  if (hay.includes('toraja')) return 'toraja';
  if (hay.includes('lampung')) return 'lampung';
  if (hay.includes('sumba')) return 'sumba';
  if (hay.includes('flores')) return 'flores';
  if (hay.includes('dayak') || hay.includes('borneo')) return 'dayak';
  if (hay.includes('kutai')) return 'kutai';
  if (hay.includes('minahasa') || hay.includes('manado')) return 'minahasa';
  if (hay.includes('gorontalo')) return 'gorontalo';
  if (hay.includes('ternate')) return 'ternate';
  if (hay.includes('maluku') || hay.includes('ambon')) return 'maluku';
  if (hay.includes('raja ampat') || hay.includes('raja-ampat')) return 'raja-ampat';
  if (hay.includes('asmat')) return 'asmat';
  if (hay.includes('papua') || hay.includes('cendrawasih')) return 'papua';
  return 'jawa';
}

function encodeSvgDataUri(svg: string): string {
  return `url("data:image/svg+xml,${encodeURIComponent(svg.trim())}")`;
}

/**
 * Rich, unmistakably visible regional textile/carving SVG background patterns.
 */
export function getRegionalPatternCss(
  region: AdatRegionKey,
  accent: string,
  isDark: boolean,
  strength: 'subtle' | 'medium' | 'bold' = 'medium'
): React.CSSProperties {
  const kind = ADAT_CULTURAL_META[region].patternKind;
  const o1 =
    strength === 'bold'
      ? isDark
        ? 0.28
        : 0.24
      : strength === 'medium'
        ? isDark
          ? 0.2
          : 0.17
        : isDark
          ? 0.15
          : 0.12;
  const o2 = o1 * 0.55;

  switch (kind) {
    case 'batik-parang':
      // Classic Javanese Parang & Kawung interlocking motif
      return {
        backgroundImage: encodeSvgDataUri(`
          <svg xmlns="http://www.w3.org/2000/svg" width="84" height="84" viewBox="0 0 84 84">
            <g fill="none" stroke="${accent}" stroke-opacity="${o1}" stroke-width="1.6">
              <path d="M-12 24 C8 4, 24 44, 44 24 S80 4, 100 24"/>
              <path d="M-12 66 C8 46, 24 86, 44 66 S80 46, 100 66"/>
              <ellipse cx="42" cy="42" rx="11" ry="5" transform="rotate(45 42 42)" fill="${accent}" fill-opacity="${o2}"/>
              <ellipse cx="42" cy="42" rx="11" ry="5" transform="rotate(-45 42 42)" fill="${accent}" fill-opacity="${o2}"/>
              <circle cx="42" cy="42" r="2.6" fill="${accent}" fill-opacity="${o1}"/>
              <circle cx="0" cy="0" r="8" stroke-opacity="${o2}"/>
              <circle cx="84" cy="0" r="8" stroke-opacity="${o2}"/>
              <circle cx="0" cy="84" r="8" stroke-opacity="${o2}"/>
              <circle cx="84" cy="84" r="8" stroke-opacity="${o2}"/>
            </g>
          </svg>
        `),
        backgroundSize: '84px 84px',
      };

    case 'melati-vine':
      // Sundanese Jasmine & Mega Mendung cloud curves
      return {
        backgroundImage: encodeSvgDataUri(`
          <svg xmlns="http://www.w3.org/2000/svg" width="76" height="76" viewBox="0 0 76 76">
            <g fill="${accent}" stroke="${accent}" stroke-opacity="${o1}" stroke-width="1.2">
              <circle cx="38" cy="38" r="2.4" fill-opacity="${o1}"/>
              <ellipse cx="38" cy="27" rx="4" ry="8" fill-opacity="${o2}"/>
              <ellipse cx="38" cy="49" rx="4" ry="8" fill-opacity="${o2}"/>
              <ellipse cx="27" cy="38" rx="8" ry="4" fill-opacity="${o2}"/>
              <ellipse cx="49" cy="38" rx="8" ry="4" fill-opacity="${o2}"/>
              <path d="M0 12 Q19 0 38 12 T76 12" fill="none" stroke-opacity="${o2}"/>
              <path d="M0 64 Q19 76 38 64 T76 64" fill="none" stroke-opacity="${o2}"/>
            </g>
          </svg>
        `),
        backgroundSize: '76px 76px',
      };

    case 'songket-diamond':
      // Authentic Minang / Palembang / Lampung / Melayu / Kutai Songket Star & Diamond weave
      return {
        backgroundImage: encodeSvgDataUri(`
          <svg xmlns="http://www.w3.org/2000/svg" width="68" height="68" viewBox="0 0 68 68">
            <g fill="none" stroke="${accent}" stroke-opacity="${o1}" stroke-width="1.4">
              <polygon points="34,4 64,34 34,64 4,34"/>
              <polygon points="34,14 54,34 34,54 14,34" fill="${accent}" fill-opacity="${o2}"/>
              <path d="M34 22 L38 30 L46 34 L38 38 L34 46 L30 38 L22 34 L30 30 Z" fill="${accent}" fill-opacity="${o1}"/>
              <circle cx="4" cy="4" r="3" fill="${accent}" fill-opacity="${o2}"/>
              <circle cx="64" cy="4" r="3" fill="${accent}" fill-opacity="${o2}"/>
              <circle cx="4" cy="64" r="3" fill="${accent}" fill-opacity="${o2}"/>
              <circle cx="64" cy="64" r="3" fill="${accent}" fill-opacity="${o2}"/>
            </g>
          </svg>
        `),
        backgroundSize: '68px 68px',
      };

    case 'bali-mandala':
      // Balinese Sacred Lotus & Temple Mandala tile
      return {
        backgroundImage: encodeSvgDataUri(`
          <svg xmlns="http://www.w3.org/2000/svg" width="90" height="90" viewBox="0 0 90 90">
            <g fill="none" stroke="${accent}" stroke-opacity="${o1}" stroke-width="1.3">
              <circle cx="45" cy="45" r="34" stroke-dasharray="4 4"/>
              <circle cx="45" cy="45" r="22"/>
              <path d="M45 11 C53 27 53 37 45 45 C37 37 37 27 45 11Z" fill="${accent}" fill-opacity="${o2}"/>
              <path d="M45 79 C53 63 53 53 45 45 C37 53 37 63 45 79Z" fill="${accent}" fill-opacity="${o2}"/>
              <path d="M11 45 C27 37 37 37 45 45 C37 53 27 53 11 45Z" fill="${accent}" fill-opacity="${o2}"/>
              <path d="M79 45 C63 37 53 37 45 45 C53 53 63 53 79 45Z" fill="${accent}" fill-opacity="${o2}"/>
              <circle cx="45" cy="45" r="4.5" fill="${accent}" fill-opacity="${o1}"/>
            </g>
          </svg>
        `),
        backgroundSize: '90px 90px',
      };

    case 'gorga-zigzag':
    case 'asmat-chevron':
      // Bold carved Gorga Batak / Asmat shield chevron pattern
      return {
        backgroundImage: encodeSvgDataUri(`
          <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">
            <g fill="none" stroke="${accent}" stroke-opacity="${o1}" stroke-width="2">
              <path d="M0 16 L16 0 L32 16 L48 0 L64 16"/>
              <path d="M0 48 L16 32 L32 48 L48 32 L64 48"/>
              <polygon points="16,14 24,24 16,34 8,24" fill="${accent}" fill-opacity="${o2}"/>
              <polygon points="48,14 56,24 48,34 40,24" fill="${accent}" fill-opacity="${o2}"/>
              <path d="M0 64 L32 48 L64 64" stroke-opacity="${o2}"/>
            </g>
          </svg>
        `),
        backgroundSize: '64px 64px',
      };

    case 'ikat-stepped':
      // NTT Sumba / Flores / Lombok Tenun Ikat stepped diamond loom
      return {
        backgroundImage: encodeSvgDataUri(`
          <svg xmlns="http://www.w3.org/2000/svg" width="80" height="56" viewBox="0 0 80 56">
            <g fill="none" stroke="${accent}" stroke-opacity="${o1}" stroke-width="1.5">
              <line x1="0" y1="6" x2="80" y2="6" stroke-dasharray="6 4"/>
              <line x1="0" y1="50" x2="80" y2="50" stroke-dasharray="6 4"/>
              <path d="M40 12 L48 20 L56 20 L64 28 L56 36 L48 36 L40 44 L32 36 L24 36 L16 28 L24 20 L32 20 Z" fill="${accent}" fill-opacity="${o2}"/>
              <polygon points="40,21 47,28 40,35 33,28" fill="${accent}" fill-opacity="${o1}"/>
              <circle cx="8" cy="28" r="2.5" fill="${accent}" fill-opacity="${o1}"/>
              <circle cx="72" cy="28" r="2.5" fill="${accent}" fill-opacity="${o1}"/>
            </g>
          </svg>
        `),
        backgroundSize: '80px 56px',
      };

    case 'toraja-sunburst':
      // Authentic Toraja Pa'barre Allo sunburst carving
      return {
        backgroundImage: encodeSvgDataUri(`
          <svg xmlns="http://www.w3.org/2000/svg" width="82" height="82" viewBox="0 0 82 82">
            <g fill="none" stroke="${accent}" stroke-opacity="${o1}" stroke-width="1.5">
              <rect x="6" y="6" width="70" height="70"/>
              <circle cx="41" cy="41" r="14" fill="${accent}" fill-opacity="${o2}"/>
              <circle cx="41" cy="41" r="6" fill="${accent}" fill-opacity="${o1}"/>
              <path d="M41 8 V24 M41 58 V74 M8 41 H24 M58 41 H74"/>
              <path d="M18 18 L29 29 M64 18 L53 29 M18 64 L29 53 M64 64 L53 53"/>
            </g>
          </svg>
        `),
        backgroundSize: '82px 82px',
      };

    case 'karawo-lattice':
      // Gorontalo open-work Karawo cross embroidery
      return {
        backgroundImage: encodeSvgDataUri(`
          <svg xmlns="http://www.w3.org/2000/svg" width="60" height="60" viewBox="0 0 60 60">
            <g fill="none" stroke="${accent}" stroke-opacity="${o1}" stroke-width="1.3">
              <path d="M0 30 L30 0 L60 30 L30 60 Z"/>
              <path d="M30 0 V60 M0 30 H60" stroke-opacity="${o2}"/>
              <polygon points="30,18 42,30 30,42 18,30" fill="${accent}" fill-opacity="${o2}"/>
              <circle cx="30" cy="30" r="3" fill="${accent}" fill-opacity="${o1}"/>
            </g>
          </svg>
        `),
        backgroundSize: '60px 60px',
      };

    case 'aceh-arch':
      // Pintu Aceh scalloped arch repeat
      return {
        backgroundImage: encodeSvgDataUri(`
          <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">
            <g fill="none" stroke="${accent}" stroke-opacity="${o1}" stroke-width="1.5">
              <path d="M10 64 V32 C10 16 32 6 32 6 C32 6 54 16 54 32 V64" fill="${accent}" fill-opacity="${o2}"/>
              <path d="M20 64 V36 C20 25 32 18 32 18 C32 18 44 25 44 36 V64"/>
              <polygon points="32,29 37,37 32,45 27,37" fill="${accent}" fill-opacity="${o1}"/>
            </g>
          </svg>
        `),
        backgroundSize: '64px 64px',
      };

    case 'kembang-radial':
      // Betawi & Madura coastal floral medallion
      return {
        backgroundImage: encodeSvgDataUri(`
          <svg xmlns="http://www.w3.org/2000/svg" width="76" height="76" viewBox="0 0 76 76">
            <g fill="none" stroke="${accent}" stroke-opacity="${o1}" stroke-width="1.3">
              <circle cx="38" cy="38" r="18" stroke-dasharray="3 3"/>
              <circle cx="38" cy="38" r="8" fill="${accent}" fill-opacity="${o2}"/>
              <path d="M38 12 L42 26 L38 30 L34 26 Z" fill="${accent}" fill-opacity="${o1}"/>
              <path d="M38 64 L42 50 L38 46 L34 50 Z" fill="${accent}" fill-opacity="${o1}"/>
              <path d="M12 38 L26 34 L30 38 L26 42 Z" fill="${accent}" fill-opacity="${o1}"/>
              <path d="M64 38 L50 34 L46 38 L50 42 Z" fill="${accent}" fill-opacity="${o1}"/>
            </g>
          </svg>
        `),
        backgroundSize: '76px 76px',
      };

    case 'sasirangan-wave':
    case 'phinisi-wave':
    case 'raja-ampat-wave':
      // Bugis Phinisi / Banjar Sasirangan / Raja Ampat ocean crests
      return {
        backgroundImage: encodeSvgDataUri(`
          <svg xmlns="http://www.w3.org/2000/svg" width="84" height="48" viewBox="0 0 84 48">
            <g fill="none" stroke="${accent}" stroke-opacity="${o1}" stroke-width="1.6">
              <path d="M0 16 Q21 2 42 16 T84 16"/>
              <path d="M0 30 Q21 16 42 30 T84 30" stroke-opacity="${o2}"/>
              <path d="M0 44 Q21 30 42 44 T84 44"/>
              <polygon points="42,6 46,12 42,18 38,12" fill="${accent}" fill-opacity="${o2}"/>
            </g>
          </svg>
        `),
        backgroundSize: '84px 48px',
      };

    case 'dayak-swirl':
      // Dayak Talawang / Minahasa Manguni interlocking curl motif
      return {
        backgroundImage: encodeSvgDataUri(`
          <svg xmlns="http://www.w3.org/2000/svg" width="86" height="86" viewBox="0 0 86 86">
            <g fill="none" stroke="${accent}" stroke-opacity="${o1}" stroke-width="1.6">
              <path d="M43 8 C24 22 24 44 43 43 C62 42 62 64 43 78"/>
              <path d="M8 43 C22 24 44 24 43 43 C42 62 64 62 78 43"/>
              <circle cx="43" cy="43" r="6" fill="${accent}" fill-opacity="${o2}"/>
              <circle cx="43" cy="43" r="2.2" fill="${accent}" fill-opacity="${o1}"/>
            </g>
          </svg>
        `),
        backgroundSize: '86px 86px',
      };

    case 'pearl-shell':
    default:
      // Maluku & Ternate clove star & Banda pearl scallops
      return {
        backgroundImage: encodeSvgDataUri(`
          <svg xmlns="http://www.w3.org/2000/svg" width="74" height="58" viewBox="0 0 74 58">
            <g fill="none" stroke="${accent}" stroke-opacity="${o1}" stroke-width="1.4">
              <path d="M0 58 C0 28 37 28 37 58 C37 28 74 28 74 58"/>
              <circle cx="37" cy="24" r="5" fill="${accent}" fill-opacity="${o2}"/>
              <path d="M37 12 L40 19 L37 22 L34 19 Z" fill="${accent}" fill-opacity="${o1}"/>
              <circle cx="0" cy="50" r="3" fill="${accent}" fill-opacity="${o2}"/>
              <circle cx="74" cy="50" r="3" fill="${accent}" fill-opacity="${o2}"/>
            </g>
          </svg>
        `),
        backgroundSize: '74px 58px',
      };
  }
}

/**
 * Rich, filled regional Indonesian cultural crown / architectural emblem.
 */
export function renderRegionalCrownSvg(
  region: AdatRegionKey,
  color: string,
  className = 'w-16 h-11'
): React.ReactNode {
  const sec = ADAT_CULTURAL_META[region].secondaryColor;

  switch (region) {
    case 'jawa':
      // Gunungan Wayang Kulit berlapis emas & sogan
      return (
        <svg viewBox="0 0 96 68" className={className} fill="none" aria-hidden="true">
          <path d="M48 4 C57 22 78 38 80 58 H16 C18 38 39 22 48 4Z" fill={sec} fillOpacity="0.65" stroke={color} strokeWidth="2.2" />
          <path d="M48 12 C54 26 68 38 70 55 H26 C28 38 42 26 48 12Z" fill={color} fillOpacity="0.28" stroke={color} strokeWidth="1.5" />
          <path d="M48 22 L56 36 L48 46 L40 36 Z" fill={color} />
          <rect x="40" y="46" width="16" height="11" rx="1.5" fill={color} fillOpacity="0.55" stroke={color} strokeWidth="1.2" />
          <path d="M10 61 H86" stroke={color} strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="48" cy="4" r="3" fill={color} />
        </svg>
      );

    case 'sunda':
      // Mahkota Siger Melati Sunda berlapis + untaian melati
      return (
        <svg viewBox="0 0 112 60" className={className} fill="none" aria-hidden="true">
          <path d="M8 40 Q28 32 40 16 L47 26 L56 6 L65 26 L72 16 Q84 32 104 40 Q56 50 8 40Z" fill={color} fillOpacity="0.35" stroke={color} strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M22 39 Q56 46 90 39" stroke={sec} strokeWidth="2" />
          <polygon points="56,22 63,31 56,40 49,31" fill={color} />
          <circle cx="56" cy="5" r="3.2" fill={color} />
          <circle cx="40" cy="14" r="2.5" fill={color} />
          <circle cx="72" cy="14" r="2.5" fill={color} />
          <circle cx="20" cy="45" r="2.4" fill="#FAF7EE" stroke={color} strokeWidth="1" />
          <circle cx="22" cy="51" r="2.4" fill="#FAF7EE" stroke={color} strokeWidth="1" />
          <circle cx="92" cy="45" r="2.4" fill="#FAF7EE" stroke={color} strokeWidth="1" />
          <circle cx="90" cy="51" r="2.4" fill="#FAF7EE" stroke={color} strokeWidth="1" />
        </svg>
      );

    case 'lampung':
      // Siger Emas Lampung 9 Pucuk megah
      return (
        <svg viewBox="0 0 116 60" className={className} fill="none" aria-hidden="true">
          <path
            d="M6 44 L14 28 L22 36 L30 20 L38 32 L46 14 L53 26 L58 6 L63 26 L70 14 L78 32 L86 20 L94 36 L102 28 L110 44 Q58 56 6 44Z"
            fill={sec}
            fillOpacity="0.58"
            stroke={color}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <polygon points="58,25 65,35 58,45 51,35" fill={color} />
          <circle cx="58" cy="5" r="3" fill={color} />
          <circle cx="30" cy="18" r="2" fill={color} />
          <circle cx="86" cy="18" r="2" fill={color} />
          <path d="M18 46 Q58 56 98 46" stroke={color} strokeWidth="1.8" />
        </svg>
      );

    case 'minang':
      // Atap Bagonjong Rumah Gadang gagah & penuh
      return (
        <svg viewBox="0 0 120 64" className={className} fill="none" aria-hidden="true">
          <path
            d="M6 12 Q20 34 38 32 Q44 22 47 10 Q53 28 60 28 Q67 28 73 10 Q76 22 82 32 Q100 34 114 12 L96 38 H24 Z"
            fill={sec}
            fillOpacity="0.72"
            stroke={color}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <rect x="26" y="38" width="68" height="17" fill={color} fillOpacity="0.28" stroke={color} strokeWidth="1.8" />
          <path d="M40 38 V55 M52 38 V55 M68 38 V55 M80 38 V55" stroke={color} strokeWidth="1.4" />
          <polygon points="60,22 66,30 60,37 54,30" fill={color} />
          <path d="M16 58 H104" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );

    case 'bali':
      // Candi Bentar megah + Bunga Teratai/Kamboja Bali
      return (
        <svg viewBox="0 0 108 66" className={className} fill="none" aria-hidden="true">
          <path d="M40 58 V10 L35 18 H27 L30 28 H22 L25 40 H16 V58 Z" fill={sec} fillOpacity="0.68" stroke={color} strokeWidth="2" />
          <path d="M68 58 V10 L73 18 H81 L78 28 H86 L83 40 H92 V58 Z" fill={sec} fillOpacity="0.68" stroke={color} strokeWidth="2" />
          <path d="M54 16 C48 26 48 34 54 42 C60 34 60 26 54 16Z" fill={color} />
          <path d="M54 42 C42 39 40 30 44 24 C49 29 51 35 54 42Z" fill={color} fillOpacity="0.7" />
          <path d="M54 42 C66 39 68 30 64 24 C59 29 57 35 54 42Z" fill={color} fillOpacity="0.7" />
          <path d="M10 61 H98" stroke={color} strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      );

    case 'toraja':
      // Atap Tongkonan & Roda Matahari Pa'barre Allo
      return (
        <svg viewBox="0 0 116 64" className={className} fill="none" aria-hidden="true">
          <path d="M8 12 Q26 40 58 38 Q90 40 108 12 L94 40 H22 Z" fill={sec} fillOpacity="0.72" stroke={color} strokeWidth="2.4" strokeLinejoin="round" />
          <circle cx="58" cy="22" r="9" fill={color} fillOpacity="0.35" stroke={color} strokeWidth="1.8" />
          <circle cx="58" cy="22" r="4" fill={color} />
          <path d="M58 6 V13 M58 31 V36 M42 22 H49 M67 22 H74 M47 11 L52 16 M69 11 L64 16" stroke={color} strokeWidth="1.6" />
          <rect x="36" y="40" width="44" height="16" fill={color} fillOpacity="0.28" stroke={color} strokeWidth="1.8" />
          <path d="M22 59 H94" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );

    case 'aceh':
      // Pintu Aceh emas & kasab hijau zamrud
      return (
        <svg viewBox="0 0 92 66" className={className} fill="none" aria-hidden="true">
          <path d="M18 58 V28 C18 12 46 4 46 4 C46 4 74 12 74 28 V58 Z" fill={sec} fillOpacity="0.7" stroke={color} strokeWidth="2.2" />
          <path d="M28 58 V30 C28 19 46 13 46 13 C46 13 64 19 64 30 V58" stroke={color} strokeWidth="1.6" fill={color} fillOpacity="0.18" />
          <polygon points="46,21 55,34 46,47 37,34" fill={color} fillOpacity="0.85" />
          <circle cx="46" cy="34" r="3" fill={sec} />
          <path d="M10 61 H82" stroke={color} strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      );

    case 'batak':
      // Gorga Batak / Ulos Toba merah-hitam-emas tegas
      return (
        <svg viewBox="0 0 112 58" className={className} fill="none" aria-hidden="true">
          <polygon points="56,4 86,29 56,54 26,29" fill={sec} fillOpacity="0.75" stroke={color} strokeWidth="2.2" />
          <polygon points="56,12 74,29 56,46 38,29" fill={color} fillOpacity="0.32" stroke={color} strokeWidth="1.6" />
          <path d="M6 29 H26 M86 29 H106" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M16 16 Q6 29 16 42 M96 16 Q106 29 96 42" stroke={color} strokeWidth="2" />
          <circle cx="56" cy="29" r="5" fill={color} />
        </svg>
      );

    case 'bugis':
      // Layar Phinisi emas di atas ombak emerald
      return (
        <svg viewBox="0 0 108 62" className={className} fill="none" aria-hidden="true">
          <path d="M50 6 L50 40 L26 40 Z" fill={color} fillOpacity="0.78" stroke={color} strokeWidth="1.6" />
          <path d="M56 12 L56 40 L82 40 Z" fill={color} fillOpacity="0.45" stroke={color} strokeWidth="1.6" />
          <path d="M16 42 H92 L82 52 H26 Z" fill={sec} fillOpacity="0.82" stroke={color} strokeWidth="2" />
          <path d="M8 57 Q24 51 40 57 T72 57 T100 57" stroke={color} strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'palembang':
    case 'banjar':
    case 'kutai':
      // Mahkota Songket / Sasirangan / Sultanat berlapis permata
      return (
        <svg viewBox="0 0 112 60" className={className} fill="none" aria-hidden="true">
          <path d="M12 44 L26 20 L42 32 L56 10 L70 32 L86 20 L100 44 Z" fill={sec} fillOpacity="0.7" stroke={color} strokeWidth="2.2" strokeLinejoin="round" />
          <polygon points="56,16 64,28 56,40 48,28" fill={color} />
          <circle cx="26" cy="18" r="2.6" fill={color} />
          <circle cx="86" cy="18" r="2.6" fill={color} />
          <path d="M18 50 Q56 58 94 50" stroke={color} strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      );

    case 'melayu':
      // Selembayung Riau & Songket Diraja
      return (
        <svg viewBox="0 0 112 60" className={className} fill="none" aria-hidden="true">
          <path d="M36 6 L76 42 M76 6 L36 42" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M20 46 L56 16 L92 46 Z" fill={sec} fillOpacity="0.68" stroke={color} strokeWidth="2" />
          <path d="M56 26 C50 32 50 39 56 44 C62 39 62 32 56 26Z" fill={color} />
          <path d="M14 52 H98" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );

    case 'betawi':
      // Kembang Goyang Betawi berkilau
      return (
        <svg viewBox="0 0 104 60" className={className} fill="none" aria-hidden="true">
          {[0, 30, 60, 90, 120, 150, 180].map((deg) => {
            const rad = ((deg - 180) * Math.PI) / 180;
            const x2 = 52 + Math.cos(rad) * 30;
            const y2 = 34 + Math.sin(rad) * 28;
            return (
              <g key={deg}>
                <line x1="52" y1="34" x2={x2} y2={y2} stroke={color} strokeWidth="1.9" />
                <circle cx={x2} cy={y2} r="3.4" fill={color} />
              </g>
            );
          })}
          <circle cx="52" cy="34" r="9" fill={sec} fillOpacity="0.85" stroke={color} strokeWidth="2" />
          <path d="M16 48 Q52 57 88 48" stroke={color} strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      );

    case 'madura':
      // Medali Batik Gentongan Madura
      return (
        <svg viewBox="0 0 108 58" className={className} fill="none" aria-hidden="true">
          <circle cx="54" cy="29" r="19" fill={sec} fillOpacity="0.68" stroke={color} strokeWidth="2.2" />
          <circle cx="54" cy="29" r="12" stroke={color} strokeWidth="1.5" strokeDasharray="3 3" />
          <circle cx="54" cy="29" r="5" fill={color} />
          <path d="M10 29 C20 12 28 46 35 29 M73 29 C80 12 88 46 98 29" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );

    case 'sasak':
    case 'sumba':
    case 'flores':
      // Tenun Ikat / Lumbung Sasak stepped medallion
      return (
        <svg viewBox="0 0 112 60" className={className} fill="none" aria-hidden="true">
          <polygon points="56,4 78,30 56,56 34,30" fill={sec} fillOpacity="0.7" stroke={color} strokeWidth="2.2" />
          <polygon points="56,14 68,30 56,46 44,30" fill={color} fillOpacity="0.65" />
          <polygon points="18,30 28,19 34,30 28,41" fill={color} fillOpacity="0.45" stroke={color} strokeWidth="1.4" />
          <polygon points="94,30 84,19 78,30 84,41" fill={color} fillOpacity="0.45" stroke={color} strokeWidth="1.4" />
          <path d="M6 30 H18 M94 30 H106" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );

    case 'dayak':
      // Burung Enggang & Perisai Talawang Kalimantan
      return (
        <svg viewBox="0 0 120 62" className={className} fill="none" aria-hidden="true">
          <path
            d="M60 48 C48 30 26 26 8 12 C22 18 36 10 48 22 C54 10 60 4 60 4 C60 4 66 10 72 22 C84 10 98 18 112 12 C94 26 72 30 60 48Z"
            fill={sec}
            fillOpacity="0.72"
            stroke={color}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <circle cx="60" cy="27" r="6" fill={color} />
          <path d="M26 44 Q60 56 94 44" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );

    case 'minahasa':
      // Sayap Burung Manguni Sulawesi Utara
      return (
        <svg viewBox="0 0 120 56" className={className} fill="none" aria-hidden="true">
          <path
            d="M60 34 C46 18 26 14 6 10 C18 24 32 30 46 34 L38 44 C48 41 56 39 60 48 C64 39 72 41 82 44 L74 34 C88 30 102 24 114 10 C94 14 74 18 60 34Z"
            fill={sec}
            fillOpacity="0.72"
            stroke={color}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <circle cx="60" cy="21" r="5" fill={color} />
        </svg>
      );

    case 'gorontalo':
      // Sulaman Karawo diamond crest
      return (
        <svg viewBox="0 0 108 58" className={className} fill="none" aria-hidden="true">
          <polygon points="18,29 54,6 90,29 54,52" fill={sec} fillOpacity="0.72" stroke={color} strokeWidth="2.2" />
          <path d="M36 17 L72 41 M72 17 L36 41 M54 6 V52 M18 29 H90" stroke={color} strokeWidth="1.6" />
          <circle cx="54" cy="29" r="5.5" fill={color} />
        </svg>
      );

    case 'maluku':
    case 'ternate':
      // Mutiara Banda & Cengkeh Emas
      return (
        <svg viewBox="0 0 108 60" className={className} fill="none" aria-hidden="true">
          <circle cx="54" cy="30" r="14" fill={sec} fillOpacity="0.65" stroke={color} strokeWidth="2" strokeDasharray="3 3" />
          <circle cx="54" cy="30" r="7.5" fill={color} />
          <path d="M54 4 L58 13 L54 16 L50 13 Z" fill={color} />
          <path d="M24 34 C16 24 10 34 26 42 M84 34 C92 24 98 34 82 42" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="30" cy="44" r="3" fill={color} />
          <circle cx="78" cy="44" r="3" fill={color} />
        </svg>
      );

    case 'papua':
    case 'asmat':
      // Mahkota Bulu Cendrawasih & Perisai Asmat
      return (
        <svg viewBox="0 0 116 62" className={className} fill="none" aria-hidden="true">
          <path d="M58 50 C44 30 22 18 8 24 C24 32 40 40 58 50" fill={color} fillOpacity="0.72" stroke={sec} strokeWidth="1.5" />
          <path d="M58 50 C72 30 94 18 108 24 C92 32 76 40 58 50" fill={color} fillOpacity="0.72" stroke={sec} strokeWidth="1.5" />
          <path d="M58 40 C48 22 36 10 24 8" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
          <path d="M58 40 C68 22 80 10 92 8" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
          <polygon points="58,6 64,24 58,42 52,24" fill={sec} stroke={color} strokeWidth="1.8" />
          <circle cx="58" cy="6" r="3" fill={color} />
        </svg>
      );

    case 'raja-ampat':
      // Kepulauan Karst Raja Ampat + Matahari Emas + Ombak Korowel
      return (
        <svg viewBox="0 0 116 60" className={className} fill="none" aria-hidden="true">
          <circle cx="58" cy="18" r="8" fill={color} fillOpacity="0.88" />
          <path d="M16 40 C20 26 32 26 36 40 Z" fill={sec} fillOpacity="0.8" stroke={color} strokeWidth="1.8" />
          <path d="M40 40 C44 19 72 19 76 40 Z" fill={sec} fillOpacity="0.88" stroke={color} strokeWidth="2" />
          <path d="M80 40 C84 27 96 27 100 40 Z" fill={sec} fillOpacity="0.8" stroke={color} strokeWidth="1.8" />
          <path d="M8 47 Q28 40 48 47 T88 47 T108 47" stroke={color} strokeWidth="2.6" strokeLinecap="round" />
          <path d="M14 54 Q32 48 50 54 T86 54 T102 54" stroke={color} strokeOpacity="0.6" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
  }
}

export type AdatStageStyle =
  | 'keraton-gunungan'
  | 'melati-siger'
  | 'atap-megah'
  | 'pura-mandala'
  | 'tenun-geometris'
  | 'pelayaran-pesisir'
  | 'rimba-sayap';

export const ADAT_STAGE_STYLE: Record<AdatRegionKey, AdatStageStyle> = {
  jawa: 'keraton-gunungan',
  kutai: 'keraton-gunungan',
  sunda: 'melati-siger',
  lampung: 'melati-siger',
  betawi: 'melati-siger',
  minang: 'atap-megah',
  toraja: 'atap-megah',
  sasak: 'atap-megah',
  bali: 'pura-mandala',
  madura: 'pura-mandala',
  banjar: 'pura-mandala',
  batak: 'tenun-geometris',
  sumba: 'tenun-geometris',
  flores: 'tenun-geometris',
  asmat: 'tenun-geometris',
  bugis: 'pelayaran-pesisir',
  melayu: 'pelayaran-pesisir',
  palembang: 'pelayaran-pesisir',
  'raja-ampat': 'pelayaran-pesisir',
  maluku: 'pelayaran-pesisir',
  dayak: 'rimba-sayap',
  minahasa: 'rimba-sayap',
  gorontalo: 'rimba-sayap',
  aceh: 'rimba-sayap',
  ternate: 'rimba-sayap',
  papua: 'rimba-sayap',
};

export interface AdatStageConfig {
  style: AdatStageStyle;
  portraitSizeClass: string;
  portraitOuterClass: string;
  portraitInnerClass: string;
  portraitOuterStyle?: React.CSSProperties;
  portraitInnerStyle?: React.CSSProperties;
  cardRadiusClass: string;
  cardBorderClass: string;
  buttonRadiusClass: string;
  countdownRadiusClass: string;
  galleryFrameClass: string;
  galleryImgClass: string;
  headingClass: string;
  crownAnimClass: string;
  cornerAnimClass: string;
  cornerAnimAltClass: string;
}

const OCTAGON_CLIP: React.CSSProperties = {
  clipPath: 'polygon(18% 0%, 82% 0%, 100% 14%, 100% 86%, 82% 100%, 18% 100%, 0% 86%, 0% 14%)',
};

const SHIELD_CLIP: React.CSSProperties = {
  clipPath: 'polygon(50% 0%, 96% 16%, 96% 74%, 50% 100%, 4% 74%, 4% 16%)',
};

const STAGE_CONFIG_MAP: Record<AdatStageStyle, AdatStageConfig> = {
  'keraton-gunungan': {
    style: 'keraton-gunungan',
    portraitSizeClass: 'w-44 h-56',
    portraitOuterClass: 'rounded-full border-4 border-double p-2 shadow-lg',
    portraitInnerClass: 'rounded-full',
    cardRadiusClass: 'rounded-xl',
    cardBorderClass: 'border-4 border-double',
    buttonRadiusClass: 'rounded-sm',
    countdownRadiusClass: 'rounded-lg border-double border-2',
    galleryFrameClass: 'rounded-lg p-1.5 border-2 border-double',
    galleryImgClass: 'rounded-md',
    headingClass: 'uppercase tracking-[0.14em] font-semibold',
    crownAnimClass: 'adat-fam-keraton-glow',
    cornerAnimClass: 'adat-anim-corner',
    cornerAnimAltClass: 'adat-anim-corner-alt',
  },
  'melati-siger': {
    style: 'melati-siger',
    portraitSizeClass: 'w-44 h-56',
    portraitOuterClass: 'rounded-t-full rounded-b-[2rem] border-2 p-2 shadow-md',
    portraitInnerClass: 'rounded-t-full rounded-b-[1.5rem]',
    cardRadiusClass: 'rounded-[1.75rem]',
    cardBorderClass: 'border-2',
    buttonRadiusClass: 'rounded-full',
    countdownRadiusClass: 'rounded-t-full rounded-b-xl border-2',
    galleryFrameClass: 'rounded-t-full rounded-b-lg p-1.5 border-2',
    galleryImgClass: 'rounded-t-full rounded-b-md',
    headingClass: 'italic font-medium tracking-normal',
    crownAnimClass: 'adat-fam-melati-drop',
    cornerAnimClass: 'adat-fam-melati-drop',
    cornerAnimAltClass: 'adat-fam-melati-drop-alt',
  },
  'atap-megah': {
    style: 'atap-megah',
    portraitSizeClass: 'w-48 h-52',
    portraitOuterClass: 'rounded-none border-[3px] p-1.5 shadow-lg',
    portraitInnerClass: 'rounded-none',
    cardRadiusClass: 'rounded-none',
    cardBorderClass: 'border-[3px]',
    buttonRadiusClass: 'rounded-none',
    countdownRadiusClass: 'rounded-none border-2',
    galleryFrameClass: 'rounded-none p-1 border-2',
    galleryImgClass: 'rounded-none',
    headingClass: 'uppercase tracking-[0.06em] font-bold',
    crownAnimClass: 'adat-fam-roof-rise',
    cornerAnimClass: 'adat-anim-corner',
    cornerAnimAltClass: 'adat-anim-corner-alt',
  },
  'pura-mandala': {
    style: 'pura-mandala',
    portraitSizeClass: 'w-48 h-48',
    portraitOuterClass: 'rounded-full border-[3px] ring-4 ring-offset-2 p-1.5 shadow-md',
    portraitInnerClass: 'rounded-full',
    cardRadiusClass: 'rounded-2xl',
    cardBorderClass: 'border-2',
    buttonRadiusClass: 'rounded-full',
    countdownRadiusClass: 'rounded-2xl border-2',
    galleryFrameClass: 'rounded-2xl p-1.5 border-2',
    galleryImgClass: 'rounded-xl',
    headingClass: 'tracking-[0.18em] uppercase font-medium',
    crownAnimClass: 'adat-fam-lotus-bloom',
    cornerAnimClass: 'adat-fam-lotus-bloom',
    cornerAnimAltClass: 'adat-fam-lotus-bloom',
  },
  'tenun-geometris': {
    style: 'tenun-geometris',
    portraitSizeClass: 'w-46 h-54',
    portraitOuterClass: 'border-[3px] p-2 shadow-lg',
    portraitInnerClass: '',
    portraitOuterStyle: OCTAGON_CLIP,
    portraitInnerStyle: OCTAGON_CLIP,
    cardRadiusClass: 'rounded-none',
    cardBorderClass: 'border-2 border-dashed',
    buttonRadiusClass: 'rounded-none',
    countdownRadiusClass: 'rounded-none border-2',
    galleryFrameClass: 'rounded-none p-1 border-2 border-dashed',
    galleryImgClass: 'rounded-none',
    headingClass: 'uppercase tracking-[0.2em] font-bold',
    crownAnimClass: 'adat-fam-pulse-sharp',
    cornerAnimClass: 'adat-fam-pulse-sharp',
    cornerAnimAltClass: 'adat-fam-pulse-sharp',
  },
  'pelayaran-pesisir': {
    style: 'pelayaran-pesisir',
    portraitSizeClass: 'w-48 h-48',
    portraitOuterClass: 'rounded-full border-2 outline-2 outline-offset-4 p-2 shadow-md',
    portraitInnerClass: 'rounded-full',
    cardRadiusClass: 'rounded-[2rem]',
    cardBorderClass: 'border-2',
    buttonRadiusClass: 'rounded-full',
    countdownRadiusClass: 'rounded-[1.5rem] border-2',
    galleryFrameClass: 'rounded-[1.5rem] p-1.5 border-2',
    galleryImgClass: 'rounded-[1.15rem]',
    headingClass: 'italic tracking-[0.04em] font-normal',
    crownAnimClass: 'adat-fam-sail-rock',
    cornerAnimClass: 'adat-fam-wave-drift',
    cornerAnimAltClass: 'adat-fam-sail-rock',
  },
  'rimba-sayap': {
    style: 'rimba-sayap',
    portraitSizeClass: 'w-46 h-58',
    portraitOuterClass: 'border-[3px] p-2 shadow-lg',
    portraitInnerClass: '',
    portraitOuterStyle: SHIELD_CLIP,
    portraitInnerStyle: SHIELD_CLIP,
    cardRadiusClass: 'rounded-tl-[2rem] rounded-br-[2rem] rounded-tr-md rounded-bl-md',
    cardBorderClass: 'border-2',
    buttonRadiusClass: 'rounded-tl-xl rounded-br-xl rounded-tr-sm rounded-bl-sm',
    countdownRadiusClass: 'rounded-tl-xl rounded-br-xl rounded-tr-sm rounded-bl-sm border-2',
    galleryFrameClass: 'rounded-tl-2xl rounded-br-2xl rounded-tr-sm rounded-bl-sm p-1.5 border-2',
    galleryImgClass: 'rounded-tl-xl rounded-br-xl rounded-tr-[2px] rounded-bl-[2px]',
    headingClass: 'tracking-[0.08em] font-semibold',
    crownAnimClass: 'adat-fam-wing-flap',
    cornerAnimClass: 'adat-fam-feather-float',
    cornerAnimAltClass: 'adat-fam-wing-flap',
  },
};

export function getAdatStageConfig(region: AdatRegionKey): AdatStageConfig {
  return STAGE_CONFIG_MAP[ADAT_STAGE_STYLE[region]];
}

/**
 * 7 genuinely distinct repeating cultural border bands — one unique silhouette per AdatStageStyle.
 */
export const AdatTumpalBand: React.FC<{
  region: AdatRegionKey;
  accentColor: string;
  height?: number;
  flip?: boolean;
  className?: string;
}> = ({ region, accentColor, height = 16, flip = false, className = '' }) => {
  const sec = ADAT_CULTURAL_META[region].secondaryColor;
  const style = ADAT_STAGE_STYLE[region];
  let tileW = 28;
  let animClass = 'adat-tumpal-band';
  let innerSvg = '';

  switch (style) {
    case 'melati-siger':
      // Hanging scalloped jasmine blossom garland
      tileW = 32;
      animClass = 'adat-fam-melati-drop';
      innerSvg = `
        <path d="M0 2 Q8 ${height - 2} 16 2 Q24 ${height - 2} 32 2" fill="none" stroke="${accentColor}" stroke-width="1.6"/>
        <circle cx="8" cy="${Math.round(height * 0.52)}" r="3" fill="#FAF7EE" stroke="${accentColor}" stroke-width="1"/>
        <circle cx="24" cy="${Math.round(height * 0.52)}" r="3" fill="#FAF7EE" stroke="${accentColor}" stroke-width="1"/>
        <circle cx="16" cy="3" r="2" fill="${sec}"/>
        <circle cx="8" cy="${height - 2.5}" r="1.7" fill="${accentColor}"/>
        <circle cx="24" cy="${height - 2.5}" r="1.7" fill="${accentColor}"/>
      `;
      break;

    case 'atap-megah':
      // Bold stepped carved wooden roof-beam blocks
      tileW = 40;
      animClass = 'adat-fam-beam-slide';
      innerSvg = `
        <rect width="40" height="${height}" fill="${sec}" fill-opacity="0.38"/>
        <path d="M0 ${height} V${height * 0.45} H8 V2 H32 V${height * 0.45} H40 V${height} Z" fill="${accentColor}" fill-opacity="0.88"/>
        <rect x="14" y="${Math.round(height * 0.35)}" width="12" height="${Math.round(height * 0.45)}" fill="${sec}" fill-opacity="0.85"/>
        <circle cx="20" cy="${Math.round(height * 0.57)}" r="1.8" fill="#FFF7DF"/>
      `;
      break;

    case 'pura-mandala':
      // Repeating blooming Balinese lotus petals
      tileW = 34;
      animClass = 'adat-tumpal-band';
      innerSvg = `
        <rect width="34" height="${height}" fill="${sec}" fill-opacity="0.22"/>
        <path d="M17 1 C24 ${height * 0.35} 26 ${height * 0.72} 17 ${height - 1} C8 ${height * 0.72} 10 ${height * 0.35} 17 1Z" fill="${accentColor}" fill-opacity="0.86"/>
        <path d="M17 ${height - 1} C24 ${height * 0.65} 30 ${height * 0.5} 34 ${height * 0.85} H0 C4 ${height * 0.5} 10 ${height * 0.65} 17 ${height - 1}Z" fill="${sec}" fill-opacity="0.58"/>
        <circle cx="17" cy="${Math.round(height * 0.52)}" r="2" fill="#FFF7DF"/>
      `;
      break;

    case 'tenun-geometris':
      // Bold tribal zig-zag chevron loom plank
      tileW = 30;
      animClass = 'adat-fam-weave-shift';
      innerSvg = `
        <rect width="30" height="${height}" fill="${sec}" fill-opacity="0.55"/>
        <path d="M0 ${height - 2} L7.5 2 L15 ${height - 2} L22.5 2 L30 ${height - 2}" fill="none" stroke="${accentColor}" stroke-width="3" stroke-linejoin="miter"/>
        <line x1="0" y1="1.2" x2="30" y2="1.2" stroke="${accentColor}" stroke-width="1.4"/>
        <line x1="0" y1="${height - 1.2}" x2="30" y2="${height - 1.2}" stroke="#FFF7DF" stroke-opacity="0.6" stroke-width="1"/>
      `;
      break;

    case 'pelayaran-pesisir':
      // Rolling multi-layer ocean wave crests
      tileW = 48;
      animClass = 'adat-fam-wave-drift';
      innerSvg = `
        <path d="M0 ${height} Q12 1 24 ${height * 0.6} T48 ${height * 0.6} V${height} Z" fill="${sec}" fill-opacity="0.62"/>
        <path d="M0 ${height * 0.72} Q12 ${height * 0.15} 24 ${height * 0.72} T48 ${height * 0.72}" fill="none" stroke="${accentColor}" stroke-width="2.2"/>
        <path d="M0 ${height} Q12 ${height * 0.52} 24 ${height} T48 ${height}" fill="${accentColor}" fill-opacity="0.72"/>
        <circle cx="12" cy="${Math.round(height * 0.25)}" r="1.5" fill="#FFF7DF"/>
        <circle cx="36" cy="${Math.round(height * 0.25)}" r="1.5" fill="#FFF7DF"/>
      `;
      break;

    case 'rimba-sayap':
      // Feathered plume & star-scroll vine
      tileW = 36;
      animClass = 'adat-tumpal-band';
      innerSvg = `
        <rect width="36" height="${height}" fill="${sec}" fill-opacity="0.25"/>
        <path d="M2 ${height - 2} C10 2 18 2 18 ${height - 2} C18 2 26 2 34 ${height - 2}" fill="none" stroke="${accentColor}" stroke-width="2.2" stroke-linecap="round"/>
        <polygon points="18,2 21,7 18,12 15,7" fill="${accentColor}"/>
        <circle cx="6" cy="${Math.round(height * 0.45)}" r="2" fill="${sec}"/>
        <circle cx="30" cy="${Math.round(height * 0.45)}" r="2" fill="${sec}"/>
      `;
      break;

    case 'keraton-gunungan':
    default:
      // Ornate Kawung & diamond gold keraton border
      tileW = 28;
      animClass = 'adat-tumpal-band';
      innerSvg = `
        <rect width="${tileW}" height="${height}" fill="${sec}" fill-opacity="0.34"/>
        <polygon points="0,${height} ${tileW / 2},1 ${tileW},${height}" fill="${accentColor}" fill-opacity="0.86"/>
        <polygon points="5,${height} ${tileW / 2},5 ${tileW - 5},${height}" fill="${sec}" fill-opacity="0.65"/>
        <circle cx="${tileW / 2}" cy="${height - 4}" r="1.6" fill="#FFF7DF"/>
        <line x1="0" y1="0.8" x2="${tileW}" y2="0.8" stroke="${accentColor}" stroke-width="1.3"/>
      `;
      break;
  }

  const bgUri = encodeSvgDataUri(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${tileW}" height="${height}" viewBox="0 0 ${tileW} ${height}">${innerSvg}</svg>`
  );

  return (
    <div
      className={`w-full pointer-events-none ${animClass} ${flip ? '-scale-y-100' : ''} ${className}`}
      style={{
        height: `${height}px`,
        backgroundImage: bgUri,
        backgroundRepeat: 'repeat-x',
        backgroundSize: `${tileW}px ${height}px`,
      }}
      aria-hidden="true"
    />
  );
};

/**
 * 7 distinct regional corner carving shapes keyed by AdatStageStyle.
 */
const CornerFiligree: React.FC<{
  styleKind?: AdatStageStyle;
  color: string;
  secondary?: string;
  className?: string;
}> = ({ styleKind = 'keraton-gunungan', color, secondary, className = '' }) => {
  const sec = secondary ?? color;

  switch (styleKind) {
    case 'melati-siger':
      // Round jasmine rosette & curving pearl vine
      return (
        <svg viewBox="0 0 60 60" className={className} fill="none" aria-hidden="true">
          <path d="M8 50 Q10 10 50 8" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="19" cy="19" r="9" fill={sec} fillOpacity="0.45" stroke={color} strokeWidth="1.6" />
          <circle cx="19" cy="19" r="4" fill="#FAF7EE" stroke={color} strokeWidth="1.2" />
          <circle cx="10" cy="34" r="3" fill="#FAF7EE" stroke={color} strokeWidth="1.2" />
          <circle cx="34" cy="10" r="3" fill="#FAF7EE" stroke={color} strokeWidth="1.2" />
          <circle cx="8" cy="46" r="2.2" fill={color} />
          <circle cx="46" cy="8" r="2.2" fill={color} />
        </svg>
      );

    case 'atap-megah':
      // Sharp stepped architectural wooden beam corner
      return (
        <svg viewBox="0 0 60 60" className={className} fill="none" aria-hidden="true">
          <path d="M2 56 V2 H56 V12 H12 V56 Z" fill={sec} fillOpacity="0.72" stroke={color} strokeWidth="2" />
          <rect x="14" y="14" width="12" height="12" fill={color} fillOpacity="0.88" />
          <rect x="28" y="14" width="14" height="5" fill={color} />
          <rect x="14" y="28" width="5" height="14" fill={color} />
          <circle cx="20" cy="20" r="2.4" fill="#FFF7DF" />
        </svg>
      );

    case 'pura-mandala':
      // Balinese lotus blossom medallion corner
      return (
        <svg viewBox="0 0 60 60" className={className} fill="none" aria-hidden="true">
          <path d="M6 48 A42 42 0 0 1 48 6" stroke={color} strokeWidth="2" strokeDasharray="4 3" />
          <circle cx="18" cy="18" r="12" fill={sec} fillOpacity="0.4" stroke={color} strokeWidth="1.8" />
          <path d="M18 6 C22 14 22 22 18 30 C14 22 14 14 18 6Z" fill={color} fillOpacity="0.82" />
          <path d="M6 18 C14 14 22 14 30 18 C22 22 14 22 6 18Z" fill={color} fillOpacity="0.82" />
          <circle cx="18" cy="18" r="3" fill="#FFF7DF" />
        </svg>
      );

    case 'tenun-geometris':
      // Stacked sharp right-angle tribal woven square
      return (
        <svg viewBox="0 0 60 60" className={className} fill="none" aria-hidden="true">
          <path d="M4 54 V4 H54" stroke={color} strokeWidth="3.2" />
          <path d="M12 44 V12 H44" stroke={sec} strokeWidth="2.8" />
          <polygon points="18,18 32,18 18,32" fill={color} fillOpacity="0.9" />
          <polygon points="36,4 46,12 36,20 26,12" fill={color} fillOpacity="0.85" />
          <polygon points="4,36 12,26 20,36 12,46" fill={color} fillOpacity="0.85" />
        </svg>
      );

    case 'pelayaran-pesisir':
      // Flowing coastal wave arc & compass pearl
      return (
        <svg viewBox="0 0 60 60" className={className} fill="none" aria-hidden="true">
          <path d="M6 52 Q6 24 22 16 Q30 6 52 6" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
          <path d="M14 48 Q16 30 28 24 Q34 16 48 14" stroke={sec} strokeWidth="2" strokeLinecap="round" />
          <path d="M20 8 L23 16 L31 19 L23 22 L20 30 L17 22 L9 19 L17 16 Z" fill={color} />
          <circle cx="20" cy="19" r="2.2" fill="#FFF7DF" />
        </svg>
      );

    case 'rimba-sayap':
      // Sweeping feathered wing & spiral plume corner
      return (
        <svg viewBox="0 0 60 60" className={className} fill="none" aria-hidden="true">
          <path d="M6 52 C4 26 14 14 52 6 C30 16 24 22 18 34 C14 42 10 46 6 52Z" fill={sec} fillOpacity="0.58" stroke={color} strokeWidth="2" />
          <path d="M14 42 C18 28 28 18 46 12" stroke={color} strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="16" cy="16" r="4" fill={color} />
          <circle cx="16" cy="16" r="1.6" fill="#FFF7DF" />
        </svg>
      );

    case 'keraton-gunungan':
    default:
      // Classic gilded Javanese / Kutai lung carving
      return (
        <svg viewBox="0 0 60 60" className={className} fill="none" aria-hidden="true">
          <path d="M4 52 V14 C4 8 8 4 14 4 H52 L44 12 H16 C13 12 12 13 12 16 V44 Z" fill={sec} fillOpacity="0.48" stroke={color} strokeWidth="2.2" />
          <path d="M10 46 V18 C10 13.5 13.5 10 18 10 H46" stroke={color} strokeWidth="1.4" />
          <circle cx="17" cy="17" r="4" fill={color} />
          <polygon points="30,4 36,11 30,18 24,11" fill={color} fillOpacity="0.88" />
          <polygon points="4,30 11,24 18,30 11,36" fill={color} fillOpacity="0.88" />
        </svg>
      );
  }
};

const MandalaHalo: React.FC<{ color: string; sizeClass: string; counter?: boolean }> = ({
  color,
  sizeClass,
  counter = false,
}) => (
  <svg
    viewBox="0 0 120 120"
    className={`${sizeClass} ${counter ? 'adat-fam-halo-counter' : 'adat-anim-mandala'}`}
    fill="none"
    stroke={color}
    strokeWidth="1.35"
    aria-hidden="true"
  >
    <circle cx="60" cy="60" r="50" strokeDasharray={counter ? '8 4' : '5 4'} strokeOpacity="0.72" />
    <circle cx="60" cy="60" r="37" fill={color} fillOpacity="0.09" strokeOpacity="0.62" />
    {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((angle) => {
      const rad = (angle * Math.PI) / 180;
      const x1 = 60 + Math.cos(rad) * 34;
      const y1 = 60 + Math.sin(rad) * 34;
      const x2 = 60 + Math.cos(rad) * 56;
      const y2 = 60 + Math.sin(rad) * 56;
      return <line key={angle} x1={x1} y1={y1} x2={x2} y2={y2} strokeOpacity="0.58" />;
    })}
    <polygon points="60,8 74,60 60,112 46,60" fill={color} fillOpacity="0.08" strokeOpacity="0.48" />
    <polygon points="8,60 60,46 112,60 60,74" fill={color} fillOpacity="0.08" strokeOpacity="0.48" />
  </svg>
);

const HangingPendant: React.FC<{
  color: string;
  secondary?: string;
  delayed?: boolean;
  compact?: boolean;
}> = ({ color, secondary, delayed = false, compact = false }) => (
  <div
    className={`${delayed ? 'adat-anim-sway-delayed' : 'adat-anim-sway'} flex flex-col items-center`}
    aria-hidden="true"
  >
    <span className={compact ? 'w-[1.5px] h-6' : 'w-[2px] h-14'} style={{ backgroundColor: color }} />
    <svg viewBox="0 0 24 44" className={compact ? 'w-3.5 h-6' : 'w-5 h-9'} fill="none">
      <polygon
        points="12,2 22,12 12,22 2,12"
        fill={secondary ?? color}
        fillOpacity="0.72"
        stroke={color}
        strokeWidth="1.8"
      />
      <circle cx="12" cy="12" r="2.8" fill={color} />
      <path d="M12 22 V40 M7 24 L4 38 M17 24 L20 38" stroke={color} strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="12" cy="40" r="1.8" fill={color} />
    </svg>
  </div>
);

/** Vertical hanging jasmine (ronce melati) garland for Sunda, Lampung & Betawi themes */
const MelatiStrand: React.FC<{
  color: string;
  length?: 'short' | 'medium' | 'long';
  delayed?: boolean;
  compact?: boolean;
}> = ({ color, length = 'medium', delayed = false, compact = false }) => {
  const count = compact
    ? length === 'long'
      ? 5
      : length === 'medium'
        ? 4
        : 3
    : length === 'long'
      ? 9
      : length === 'medium'
        ? 7
        : 5;
  const dotSz = compact ? 'w-1.5 h-1.5' : 'w-2.5 h-2.5';
  const gapSz = compact ? 'gap-1' : 'gap-1.5';

  return (
    <div
      className={`flex flex-col items-center ${gapSz} ${delayed ? 'adat-fam-melati-drop-alt' : 'adat-fam-melati-drop'}`}
      aria-hidden="true"
    >
      <span className="w-px h-2" style={{ backgroundColor: color }} />
      {Array.from({ length: count }).map((_, i) => (
        <span
          key={i}
          className={`${dotSz} rounded-full border shadow-xs`}
          style={{
            backgroundColor: i === count - 1 ? color : '#FAF8F0',
            borderColor: color,
          }}
        />
      ))}
    </div>
  );
};

/**
 * Twin large regional cultural wings flanking the cover or hero stage.
 */
export const AdatGateWings: React.FC<{
  region: AdatRegionKey;
  accentColor: string;
  compact?: boolean;
}> = ({ region, accentColor, compact = false }) => {
  const cfg = getAdatStageConfig(region);
  const sz = compact ? 'w-14 h-12 opacity-65' : 'w-24 h-20 sm:w-32 sm:h-24 opacity-58';
  const pos = compact ? 'bottom-8' : 'bottom-6 sm:bottom-8';

  // Skip twin bottom gate wings for melati-siger & pelayaran-pesisir so they keep distinct silhouettes
  if (cfg.style === 'melati-siger' || cfg.style === 'pelayaran-pesisir') {
    return null;
  }

  return (
    <div className="absolute inset-0 pointer-events-none z-[3] overflow-hidden" aria-hidden="true">
      <div className={`absolute ${pos} left-1 sm:left-3 ${cfg.style === 'rimba-sayap' ? 'adat-fam-wing-flap' : 'adat-anim-gate'}`}>
        {renderRegionalCrownSvg(region, accentColor, sz)}
      </div>
      <div className={`absolute ${pos} right-1 sm:right-3 -scale-x-100 ${cfg.style === 'rimba-sayap' ? 'adat-fam-wing-flap' : 'adat-anim-gate-delayed'}`}>
        {renderRegionalCrownSvg(region, accentColor, sz)}
      </div>
    </div>
  );
};

interface AdatOrnamentLayerProps {
  region: AdatRegionKey;
  accentColor: string;
  secondaryColor?: string;
  compact?: boolean;
}

/**
 * 7 genuinely DIFFERENT architectural & animated cultural stage compositions for covers and catalog cards.
 */
export const AdatOrnamentLayer: React.FC<AdatOrnamentLayerProps> = ({
  region,
  accentColor,
  compact = false,
}) => {
  const sec = ADAT_CULTURAL_META[region].secondaryColor;
  const cfg = getAdatStageConfig(region);
  const style = cfg.style;

  // ── 1. MELATI SIGER (Sunda, Lampung, Betawi): Draped vertical ronce melati garlands + floral rosettes ──
  if (style === 'melati-siger') {
    const strands = compact
      ? [
          { left: '6%', len: 'long' as const, d: false },
          { left: '16%', len: 'short' as const, d: true },
          { left: '28%', len: 'medium' as const, d: false },
          { left: '72%', len: 'medium' as const, d: true },
          { left: '84%', len: 'short' as const, d: false },
          { left: '94%', len: 'long' as const, d: true },
        ]
      : [
          { left: '5%', len: 'long' as const, d: false },
          { left: '13%', len: 'medium' as const, d: true },
          { left: '22%', len: 'long' as const, d: false },
          { left: '32%', len: 'short' as const, d: true },
          { left: '68%', len: 'short' as const, d: false },
          { left: '78%', len: 'long' as const, d: true },
          { left: '87%', len: 'medium' as const, d: false },
          { left: '95%', len: 'long' as const, d: true },
        ];

    return (
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-[5]" aria-hidden="true">
        <div className="absolute top-0 inset-x-0">
          <AdatTumpalBand region={region} accentColor={accentColor} height={compact ? 12 : 18} />
        </div>
        {strands.map((s, idx) => (
          <div key={idx} className="absolute top-1 -translate-x-1/2" style={{ left: s.left }}>
            <MelatiStrand color={accentColor} length={s.len} delayed={s.d} compact={compact} />
          </div>
        ))}
        {/* Prominent crown perched gently at top center (no spinning mandala) */}
        <div className={`absolute left-1/2 -translate-x-1/2 ${compact ? 'top-2.5' : 'top-5'} adat-fam-melati-drop`}>
          {renderRegionalCrownSvg(region, accentColor, compact ? 'w-14 h-9 drop-shadow-sm' : 'w-24 h-14 drop-shadow-md')}
        </div>
        {/* Bottom floral garland edge */}
        <div className="absolute bottom-0 inset-x-0 -scale-y-100">
          <AdatTumpalBand region={region} accentColor={accentColor} height={compact ? 10 : 16} />
        </div>
        <CornerFiligree styleKind={style} color={accentColor} secondary={sec} className={`absolute bottom-8 left-2 ${compact ? 'w-7 h-7' : 'w-14 h-14'} -scale-y-100 adat-fam-melati-drop`} />
        <CornerFiligree styleKind={style} color={accentColor} secondary={sec} className={`absolute bottom-8 right-2 ${compact ? 'w-7 h-7' : 'w-14 h-14'} -scale-x-100 -scale-y-100 adat-fam-melati-drop-alt`} />
      </div>
    );
  }

  // ── 2. ATAP MEGAH (Minang, Toraja, Sasak): Wide architectural roof truss + vertical carved posts ──
  if (style === 'atap-megah') {
    return (
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-[5]" aria-hidden="true">
        {/* Stepped carved timber beams top & bottom */}
        <div className="absolute top-0 inset-x-0">
          <AdatTumpalBand region={region} accentColor={accentColor} height={compact ? 13 : 22} flip />
        </div>
        <div className="absolute bottom-0 inset-x-0">
          <AdatTumpalBand region={region} accentColor={accentColor} height={compact ? 11 : 20} />
        </div>
        {/* Twin thick architectural side columns */}
        <div
          className={`absolute inset-y-0 left-0 ${compact ? 'w-1.5' : 'w-3'} border-r`}
          style={{ backgroundColor: `${sec}88`, borderColor: accentColor }}
        />
        <div
          className={`absolute inset-y-0 right-0 ${compact ? 'w-1.5' : 'w-3'} border-l`}
          style={{ backgroundColor: `${sec}88`, borderColor: accentColor }}
        />
        {/* Rising wide architectural roof crest at top */}
        <div className={`absolute left-1/2 -translate-x-1/2 ${compact ? 'top-2' : 'top-5'} adat-fam-roof-rise flex flex-col items-center`}>
          {renderRegionalCrownSvg(region, accentColor, compact ? 'w-20 h-11 drop-shadow-sm' : 'w-32 h-18 sm:w-40 sm:h-22 drop-shadow-lg')}
          <div className={compact ? 'w-24 h-1 mt-0.5' : 'w-44 h-1.5 mt-1'} style={{ backgroundColor: accentColor }} />
        </div>
        <CornerFiligree styleKind={style} color={accentColor} secondary={sec} className={`absolute ${compact ? 'top-3 left-2 w-7 h-7' : 'top-6 left-4 w-14 h-14'}`} />
        <CornerFiligree styleKind={style} color={accentColor} secondary={sec} className={`absolute ${compact ? 'top-3 right-2 w-7 h-7' : 'top-6 right-4 w-14 h-14'} -scale-x-100`} />
        {!compact && <AdatGateWings region={region} accentColor={accentColor} />}
      </div>
    );
  }

  // ── 3. PURA MANDALA (Bali, Madura, Banjar): Twin counter-rotating sacred mandalas + split-gate pillars ──
  if (style === 'pura-mandala') {
    return (
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-[5]" aria-hidden="true">
        <div className="absolute top-0 inset-x-0">
          <AdatTumpalBand region={region} accentColor={accentColor} height={compact ? 11 : 16} flip />
        </div>
        <div className="absolute bottom-0 inset-x-0">
          <AdatTumpalBand region={region} accentColor={accentColor} height={compact ? 10 : 16} />
        </div>
        {/* Left & right counter-rotating sacred lotus mandalas */}
        <div className={`absolute ${compact ? 'top-12 -left-6' : 'top-1/3 -left-14'} opacity-55`}>
          <MandalaHalo color={accentColor} sizeClass={compact ? 'w-20 h-20' : 'w-40 h-40 sm:w-48 sm:h-48'} />
        </div>
        <div className={`absolute ${compact ? 'top-12 -right-6' : 'top-1/3 -right-14'} opacity-55`}>
          <MandalaHalo color={accentColor} sizeClass={compact ? 'w-20 h-20' : 'w-40 h-40 sm:w-48 sm:h-48'} counter />
        </div>
        {/* Center blooming crown + counter halo */}
        <div className={`absolute left-1/2 -translate-x-1/2 ${compact ? 'top-2' : 'top-5'} flex items-center justify-center`}>
          <MandalaHalo color={accentColor} sizeClass={compact ? 'w-16 h-16 opacity-65' : 'w-32 h-32 opacity-55'} counter />
          <div className="absolute adat-fam-lotus-bloom">
            {renderRegionalCrownSvg(region, accentColor, compact ? 'w-13 h-8 drop-shadow-sm' : 'w-22 h-14 drop-shadow-md')}
          </div>
        </div>
        <CornerFiligree styleKind={style} color={accentColor} secondary={sec} className={`absolute ${compact ? 'bottom-9 left-2 w-7 h-7' : 'bottom-6 left-3 w-14 h-14'} adat-fam-lotus-bloom`} />
        <CornerFiligree styleKind={style} color={accentColor} secondary={sec} className={`absolute ${compact ? 'bottom-9 right-2 w-7 h-7' : 'bottom-6 right-3 w-14 h-14'} -scale-x-100 adat-fam-lotus-bloom`} />
        {!compact && <AdatGateWings region={region} accentColor={accentColor} />}
      </div>
    );
  }

  // ── 4. TENUN GEOMETRIS (Batak, Sumba, Flores, Asmat): Bold woven chevron planks + sharp pulsing corners ──
  if (style === 'tenun-geometris') {
    const sideTile = encodeSvgDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" width="14" height="36" viewBox="0 0 14 36">
        <rect width="14" height="36" fill="${sec}" fill-opacity="0.55"/>
        <path d="M2 0 L12 9 L2 18 L12 27 L2 36" fill="none" stroke="${accentColor}" stroke-width="2.4"/>
      </svg>
    `);
    return (
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-[5]" aria-hidden="true">
        <div className="absolute top-0 inset-x-0">
          <AdatTumpalBand region={region} accentColor={accentColor} height={compact ? 12 : 20} />
        </div>
        <div className="absolute bottom-0 inset-x-0">
          <AdatTumpalBand region={region} accentColor={accentColor} height={compact ? 12 : 20} />
        </div>
        {/* Bold left/right woven tribal chevron rails */}
        <div
          className={`absolute inset-y-0 left-0 ${compact ? 'w-2' : 'w-3.5'}`}
          style={{ backgroundImage: sideTile, backgroundRepeat: 'repeat-y', backgroundSize: '14px 36px' }}
        />
        <div
          className={`absolute inset-y-0 right-0 ${compact ? 'w-2' : 'w-3.5'} -scale-x-100`}
          style={{ backgroundImage: sideTile, backgroundRepeat: 'repeat-y', backgroundSize: '14px 36px' }}
        />
        <CornerFiligree styleKind={style} color={accentColor} secondary={sec} className={`absolute adat-fam-pulse-sharp ${compact ? 'top-3 left-2.5 w-8 h-8' : 'top-6 left-4 w-14 h-14'}`} />
        <CornerFiligree styleKind={style} color={accentColor} secondary={sec} className={`absolute adat-fam-pulse-sharp -scale-x-100 ${compact ? 'top-3 right-2.5 w-8 h-8' : 'top-6 right-4 w-14 h-14'}`} />
        <CornerFiligree styleKind={style} color={accentColor} secondary={sec} className={`absolute adat-fam-pulse-sharp -scale-y-100 ${compact ? 'bottom-9 left-2.5 w-7 h-7' : 'bottom-6 left-4 w-14 h-14'}`} />
        <CornerFiligree styleKind={style} color={accentColor} secondary={sec} className={`absolute adat-fam-pulse-sharp -scale-x-100 -scale-y-100 ${compact ? 'bottom-9 right-2.5 w-7 h-7' : 'bottom-6 right-4 w-14 h-14'}`} />
        <div className={`absolute left-1/2 -translate-x-1/2 ${compact ? 'top-2.5' : 'top-6'} adat-fam-pulse-sharp`}>
          {renderRegionalCrownSvg(region, accentColor, compact ? 'w-16 h-9 drop-shadow-sm' : 'w-24 h-14 drop-shadow-md')}
        </div>
        {!compact && <AdatGateWings region={region} accentColor={accentColor} />}
      </div>
    );
  }

  // ── 5. PELAYARAN PESISIR (Bugis, Melayu, Palembang, Raja Ampat, Maluku): Drifting wave bands + rocking sail ──
  if (style === 'pelayaran-pesisir') {
    return (
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-[5]" aria-hidden="true">
        {/* Double layered animated ocean wave borders */}
        <div className="absolute -inset-x-4 top-0 opacity-90 -scale-y-100">
          <AdatTumpalBand region={region} accentColor={accentColor} height={compact ? 14 : 24} />
        </div>
        <div className="absolute -inset-x-4 bottom-0 opacity-95">
          <AdatTumpalBand region={region} accentColor={accentColor} height={compact ? 18 : 30} />
        </div>
        <div className="absolute -inset-x-4 bottom-2 opacity-45">
          <AdatTumpalBand region={region} accentColor={sec} height={compact ? 14 : 22} />
        </div>
        {/* Rocking phinisi / karst / pearl emblem */}
        <div className={`absolute left-1/2 -translate-x-1/2 ${compact ? 'top-3' : 'top-7'} adat-fam-sail-rock`}>
          {renderRegionalCrownSvg(region, accentColor, compact ? 'w-16 h-10 drop-shadow-sm' : 'w-26 h-15 drop-shadow-md')}
        </div>
        {/* Compass-star coastal corners */}
        <CornerFiligree styleKind={style} color={accentColor} secondary={sec} className={`absolute ${compact ? 'top-3 left-2 w-8 h-8' : 'top-6 left-3 w-14 h-14'} adat-fam-sail-rock`} />
        <CornerFiligree styleKind={style} color={accentColor} secondary={sec} className={`absolute ${compact ? 'top-3 right-2 w-8 h-8' : 'top-6 right-3 w-14 h-14'} -scale-x-100 adat-fam-sail-rock`} />
      </div>
    );
  }

  // ── 6. RIMBA SAYAP (Dayak, Minahasa, Gorontalo, Aceh, Ternate, Papua): Flanking flapping wing plumes ──
  if (style === 'rimba-sayap') {
    return (
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-[5]" aria-hidden="true">
        <div className="absolute top-0 inset-x-0">
          <AdatTumpalBand region={region} accentColor={accentColor} height={compact ? 11 : 18} flip />
        </div>
        <div className="absolute bottom-0 inset-x-0">
          <AdatTumpalBand region={region} accentColor={accentColor} height={compact ? 10 : 18} />
        </div>
        {/* Large animated wing/plume silhouettes flanking left & right mid-edges */}
        <div className={`absolute ${compact ? 'top-1/3 -left-3' : 'top-1/3 -left-4'} adat-fam-feather-float opacity-70`}>
          {renderRegionalCrownSvg(region, accentColor, compact ? 'w-14 h-10 rotate-90' : 'w-28 h-18 rotate-90')}
        </div>
        <div className={`absolute ${compact ? 'top-1/3 -right-3' : 'top-1/3 -right-4'} adat-fam-feather-float opacity-70`}>
          {renderRegionalCrownSvg(region, accentColor, compact ? 'w-14 h-10 -rotate-90' : 'w-28 h-18 -rotate-90')}
        </div>
        <CornerFiligree styleKind={style} color={accentColor} secondary={sec} className={`absolute adat-fam-feather-float ${compact ? 'top-3 left-1.5 w-9 h-9' : 'top-5 left-3 w-16 h-16'}`} />
        <CornerFiligree styleKind={style} color={accentColor} secondary={sec} className={`absolute adat-fam-feather-float -scale-x-100 ${compact ? 'top-3 right-1.5 w-9 h-9' : 'top-5 right-3 w-16 h-16'}`} />
        <div className={`absolute left-1/2 -translate-x-1/2 ${compact ? 'top-2' : 'top-5'} adat-fam-wing-flap`}>
          {renderRegionalCrownSvg(region, accentColor, compact ? 'w-18 h-10 drop-shadow-sm' : 'w-28 h-16 drop-shadow-lg')}
        </div>
        {!compact && <AdatGateWings region={region} accentColor={accentColor} />}
      </div>
    );
  }

  // ── 7. KERATON GUNUNGAN (Jawa, Kutai): Radiant gilded spotlight arch + hanging wayang pendants ──
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden z-[5]" aria-hidden="true">
      {/* Warm royal spotlight halo behind Gunungan */}
      <div
        className={`absolute left-1/2 -translate-x-1/2 rounded-full pointer-events-none ${
          compact ? '-top-6 w-36 h-36 opacity-30' : '-top-10 w-64 h-64 opacity-28'
        }`}
        style={{ background: `radial-gradient(circle, ${accentColor} 0%, transparent 70%)` }}
      />
      <div className="absolute top-0 inset-x-0">
        <AdatTumpalBand region={region} accentColor={accentColor} height={compact ? 11 : 18} flip />
      </div>
      <div className="absolute bottom-0 inset-x-0">
        <AdatTumpalBand region={region} accentColor={accentColor} height={compact ? 10 : 18} />
      </div>
      <CornerFiligree styleKind={style} color={accentColor} secondary={sec} className={`absolute adat-anim-corner ${compact ? 'top-3 left-1.5 w-8 h-8' : 'top-5 left-3 w-14 h-14 sm:w-16 sm:h-16'}`} />
      <CornerFiligree styleKind={style} color={accentColor} secondary={sec} className={`absolute adat-anim-corner-alt -scale-x-100 ${compact ? 'top-3 right-1.5 w-8 h-8' : 'top-5 right-3 w-14 h-14 sm:w-16 sm:h-16'}`} />
      <CornerFiligree styleKind={style} color={accentColor} secondary={sec} className={`absolute adat-anim-corner-alt -scale-y-100 ${compact ? 'bottom-9 left-1.5 w-7 h-7' : 'bottom-5 left-3 w-14 h-14 sm:w-16 sm:h-16'}`} />
      <CornerFiligree styleKind={style} color={accentColor} secondary={sec} className={`absolute adat-anim-corner -scale-x-100 -scale-y-100 ${compact ? 'bottom-9 right-1.5 w-7 h-7' : 'bottom-5 right-3 w-14 h-14 sm:w-16 sm:h-16'}`} />
      <div className={`absolute left-1/2 -translate-x-1/2 flex items-center justify-center ${compact ? 'top-2.5' : 'top-5'}`}>
        <MandalaHalo color={accentColor} sizeClass={compact ? 'w-16 h-16 opacity-65' : 'w-32 h-32 sm:w-36 sm:h-36 opacity-55'} />
        <div className="absolute adat-fam-keraton-glow">
          {renderRegionalCrownSvg(region, accentColor, compact ? 'w-12 h-8 drop-shadow-sm' : 'w-22 h-15 sm:w-26 sm:h-18 drop-shadow-md')}
        </div>
      </div>
      <div className={`absolute ${compact ? 'top-2 left-8' : 'top-3 left-14 sm:left-20'}`}>
        <HangingPendant color={accentColor} secondary={sec} compact={compact} />
      </div>
      <div className={`absolute ${compact ? 'top-2 right-8' : 'top-3 right-14 sm:right-20'}`}>
        <HangingPendant color={accentColor} secondary={sec} delayed compact={compact} />
      </div>
      {!compact && <AdatGateWings region={region} accentColor={accentColor} />}
    </div>
  );
};

/**
 * Full-page visible regional textile backdrop + family-specific vertical border rails spanning the ENTIRE body.
 */
export const AdatFullPageBackdrop: React.FC<{
  region: AdatRegionKey;
  accentColor: string;
  secondaryColor?: string;
  isDark: boolean;
}> = ({ region, accentColor, isDark }) => {
  const sec = ADAT_CULTURAL_META[region].secondaryColor;
  const style = ADAT_STAGE_STYLE[region];
  const textileCss = getRegionalPatternCss(region, accentColor, isDark, 'medium');

  let sideBody = '';
  switch (style) {
    case 'melati-siger':
      sideBody = `<path d="M8 0 Q14 8 8 16 Q2 24 8 32" fill="none" stroke="${accentColor}" stroke-width="1.4"/><circle cx="8" cy="8" r="3.4" fill="#FAF7EE" stroke="${accentColor}" stroke-width="1"/><circle cx="8" cy="24" r="3.4" fill="#FAF7EE" stroke="${accentColor}" stroke-width="1"/>`;
      break;
    case 'atap-megah':
      sideBody = `<rect width="16" height="32" fill="${sec}" fill-opacity="0.45"/><rect x="2" y="2" width="12" height="12" fill="${accentColor}" fill-opacity="0.82"/><rect x="5" y="5" width="6" height="6" fill="${sec}"/><rect x="2" y="18" width="12" height="12" fill="${accentColor}" fill-opacity="0.5"/>`;
      break;
    case 'tenun-geometris':
      sideBody = `<rect width="16" height="32" fill="${sec}" fill-opacity="0.52"/><path d="M2 0 L13 8 L2 16 L13 24 L2 32" fill="none" stroke="${accentColor}" stroke-width="2.4"/>`;
      break;
    case 'pelayaran-pesisir':
      sideBody = `<path d="M2 0 Q14 8 2 16 Q14 24 2 32" fill="none" stroke="${accentColor}" stroke-width="2"/><path d="M7 0 Q15 8 7 16 Q15 24 7 32" fill="none" stroke="${sec}" stroke-width="1.4"/>`;
      break;
    case 'pura-mandala':
      sideBody = `<circle cx="8" cy="16" r="6" fill="${sec}" fill-opacity="0.35" stroke="${accentColor}" stroke-width="1.4"/><circle cx="8" cy="16" r="2.2" fill="${accentColor}"/><line x1="8" y1="0" x2="8" y2="10" stroke="${accentColor}" stroke-width="1.2"/><line x1="8" y1="22" x2="8" y2="32" stroke="${accentColor}" stroke-width="1.2"/>`;
      break;
    case 'rimba-sayap':
      sideBody = `<path d="M2 2 C14 8 14 24 2 30" fill="${sec}" fill-opacity="0.42" stroke="${accentColor}" stroke-width="1.6"/><circle cx="9" cy="16" r="2" fill="${accentColor}"/>`;
      break;
    case 'keraton-gunungan':
    default:
      sideBody = `<rect width="16" height="32" fill="${sec}" fill-opacity="0.32"/><polygon points="0,0 14,16 0,32" fill="${accentColor}" fill-opacity="0.82"/><polygon points="0,6 9,16 0,26" fill="${sec}" fill-opacity="0.68"/><circle cx="3" cy="16" r="1.4" fill="#FFF7DF"/>`;
      break;
  }

  const sideSvg = encodeSvgDataUri(
    `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="32" viewBox="0 0 16 32">${sideBody}</svg>`
  );

  return (
    <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden" aria-hidden="true">
      <div className="absolute inset-0 opacity-95" style={textileCss} />
      <div
        className="absolute inset-y-0 left-0 w-3 sm:w-4"
        style={{ backgroundImage: sideSvg, backgroundRepeat: 'repeat-y', backgroundSize: '16px 32px' }}
      />
      <div
        className="absolute inset-y-0 right-0 w-3 sm:w-4 -scale-x-100"
        style={{ backgroundImage: sideSvg, backgroundRepeat: 'repeat-y', backgroundSize: '16px 32px' }}
      />
    </div>
  );
};

/**
 * Shimmering woven ribbon strip used on cards & accents.
 */
export const AdatBorderRibbon: React.FC<{
  accentColor: string;
  secondaryColor?: string;
  className?: string;
}> = ({ accentColor, secondaryColor, className = 'h-1.5' }) => {
  const ribbonBg = `repeating-linear-gradient(125deg, ${accentColor}65 0px, ${accentColor}65 8px, transparent 8px, transparent 14px, ${secondaryColor ?? accentColor}99 14px, ${secondaryColor ?? accentColor}99 16px, transparent 16px, transparent 24px)`;
  return (
    <div
      className={`w-full adat-ribbon-shimmer pointer-events-none ${className}`}
      style={{ backgroundImage: ribbonBg }}
      aria-hidden="true"
    />
  );
};

/**
 * Family-matched 4-corner traditional filigree frame + top cultural border band for cards & forms.
 */
export const AdatCornerFrame: React.FC<{
  region?: AdatRegionKey;
  accentColor: string;
  secondaryColor?: string;
  size?: 'sm' | 'md';
  showRibbon?: boolean;
}> = ({ region, accentColor, secondaryColor, size = 'sm', showRibbon = true }) => {
  const cfg = region ? getAdatStageConfig(region) : undefined;
  const sec = region ? ADAT_CULTURAL_META[region].secondaryColor : secondaryColor;
  const sz = size === 'sm' ? 'w-8 h-8' : 'w-11 h-11';
  const tl = showRibbon ? (size === 'sm' ? 'top-2.5 left-1.5' : 'top-3 left-2') : 'top-1.5 left-1.5';
  const tr = showRibbon ? (size === 'sm' ? 'top-2.5 right-1.5' : 'top-3 right-2') : 'top-1.5 right-1.5';
  const bl = size === 'sm' ? 'bottom-1.5 left-1.5' : 'bottom-2 left-2';
  const br = size === 'sm' ? 'bottom-1.5 right-1.5' : 'bottom-2 right-2';
  const animA = cfg?.cornerAnimClass ?? 'adat-anim-corner';
  const animB = cfg?.cornerAnimAltClass ?? 'adat-anim-corner-alt';

  return (
    <div
      className="absolute inset-0 pointer-events-none overflow-hidden rounded-[inherit] z-[1]"
      aria-hidden="true"
    >
      {showRibbon &&
        (region ? (
          <AdatTumpalBand
            region={region}
            accentColor={accentColor}
            height={size === 'sm' ? 10 : 14}
            flip
            className="absolute top-0 inset-x-0"
          />
        ) : (
          <AdatBorderRibbon
            accentColor={accentColor}
            secondaryColor={secondaryColor}
            className="absolute top-0 inset-x-0 h-1.5"
          />
        ))}
      <CornerFiligree styleKind={cfg?.style} color={accentColor} secondary={sec} className={`absolute ${tl} ${animA} ${sz}`} />
      <CornerFiligree styleKind={cfg?.style} color={accentColor} secondary={sec} className={`absolute ${tr} -scale-x-100 ${animB} ${sz}`} />
      <CornerFiligree styleKind={cfg?.style} color={accentColor} secondary={sec} className={`absolute ${bl} -scale-y-100 ${animB} ${sz}`} />
      <CornerFiligree styleKind={cfg?.style} color={accentColor} secondary={sec} className={`absolute ${br} -scale-x-100 -scale-y-100 ${animA} ${sz}`} />
    </div>
  );
};

/**
 * Architectural regional roof/crown cap seated right above event cards & couple portrait frames.
 */
export const AdatCardArchCap: React.FC<{
  region: AdatRegionKey;
  accentColor: string;
  size?: 'sm' | 'md';
  className?: string;
}> = ({ region, accentColor, size = 'md', className = '' }) => {
  const cfg = getAdatStageConfig(region);
  const barShape =
    cfg.style === 'atap-megah' || cfg.style === 'tenun-geometris' ? 'rounded-none h-[3px]' : 'rounded-full h-[2px]';

  return (
    <div className={`flex flex-col items-center justify-center ${className}`} aria-hidden="true">
      <div className={cfg.crownAnimClass}>
        {renderRegionalCrownSvg(
          region,
          accentColor,
          size === 'sm' ? 'w-14 h-9 drop-shadow-xs' : 'w-20 h-13 drop-shadow-sm'
        )}
      </div>
      <span
        className={`${size === 'sm' ? 'w-16' : 'w-24'} ${barShape} -mt-0.5`}
        style={{ backgroundColor: accentColor }}
      />
    </div>
  );
};

/**
 * Family-matched heritage section divider.
 */
export const AdatSectionDivider: React.FC<{
  region: AdatRegionKey;
  accentColor: string;
  compact?: boolean;
  className?: string;
}> = ({ region, accentColor, compact = false, className = '' }) => {
  const cfg = getAdatStageConfig(region);

  return (
    <div className={`flex items-center justify-center gap-3 ${className}`} aria-hidden="true">
      <span
        className={`flex-1 max-w-20 sm:max-w-32 ${
          cfg.style === 'tenun-geometris' || cfg.style === 'atap-megah' ? 'h-[3px]' : 'h-[1.5px]'
        }`}
        style={{
          background:
            cfg.style === 'pelayaran-pesisir'
              ? `repeating-linear-gradient(90deg, ${accentColor} 0px, ${accentColor} 6px, transparent 6px, transparent 10px)`
              : `linear-gradient(to right, transparent, ${accentColor})`,
        }}
      />
      <span
        className={`w-2 h-2 inline-block ${
          cfg.style === 'melati-siger' || cfg.style === 'pelayaran-pesisir'
            ? 'rounded-full'
            : cfg.style === 'atap-megah'
              ? 'rounded-none'
              : 'rotate-45'
        }`}
        style={{ backgroundColor: accentColor }}
      />
      <div className={`${cfg.crownAnimClass} shrink-0`}>
        {renderRegionalCrownSvg(region, accentColor, compact ? 'w-12 h-8' : 'w-18 h-12')}
      </div>
      <span
        className={`w-2 h-2 inline-block ${
          cfg.style === 'melati-siger' || cfg.style === 'pelayaran-pesisir'
            ? 'rounded-full'
            : cfg.style === 'atap-megah'
              ? 'rounded-none'
              : 'rotate-45'
        }`}
        style={{ backgroundColor: accentColor }}
      />
      <span
        className={`flex-1 max-w-20 sm:max-w-32 ${
          cfg.style === 'tenun-geometris' || cfg.style === 'atap-megah' ? 'h-[3px]' : 'h-[1.5px]'
        }`}
        style={{
          background:
            cfg.style === 'pelayaran-pesisir'
              ? `repeating-linear-gradient(90deg, ${accentColor} 0px, ${accentColor} 6px, transparent 6px, transparent 10px)`
              : `linear-gradient(to left, transparent, ${accentColor})`,
        }}
      />
    </div>
  );
};

/**
 * Header badge for inner invitation sections styled by AdatStageStyle.
 */
export const AdatSectionHeaderBadge: React.FC<{
  region: AdatRegionKey;
  label?: string;
  accentColor: string;
  showMandala?: boolean;
}> = ({ region, label, accentColor, showMandala = false }) => {
  const cfg = getAdatStageConfig(region);
  const badgeShape =
    cfg.style === 'atap-megah' || cfg.style === 'tenun-geometris'
      ? 'rounded-none border-2'
      : cfg.style === 'rimba-sayap'
        ? 'rounded-tl-lg rounded-br-lg border'
        : 'rounded-full border';

  const useMandala = showMandala && (cfg.style === 'keraton-gunungan' || cfg.style === 'pura-mandala');

  return (
    <div className="flex flex-col items-center gap-2 mb-3" aria-hidden="true">
      <div className="relative flex items-center justify-center">
        {useMandala && (
          <MandalaHalo
            color={accentColor}
            sizeClass="w-26 h-26 sm:w-28 sm:h-28 opacity-55"
            counter={cfg.style === 'pura-mandala'}
          />
        )}
        <div className={`${useMandala ? 'absolute' : ''} ${cfg.crownAnimClass}`}>
          {renderRegionalCrownSvg(region, accentColor, useMandala ? 'w-18 h-12' : 'w-16 h-10')}
        </div>
      </div>
      {label && (
        <span
          className={`text-[10px] font-mono-data uppercase tracking-[0.26em] font-medium px-3 py-1 ${badgeShape}`}
          style={{
            color: accentColor,
            borderColor: `${accentColor}75`,
            backgroundColor: `${ADAT_CULTURAL_META[region].secondaryColor}28`,
          }}
        >
          {label}
        </span>
      )}
    </div>
  );
};

/**
 * Full inner hero decorative stage differentiated across all 7 AdatStageStyle families.
 */
export const AdatHeroBand: React.FC<{
  region: AdatRegionKey;
  accentColor: string;
  secondaryColor?: string;
}> = ({ region, accentColor }) => {
  const sec = ADAT_CULTURAL_META[region].secondaryColor;
  const cfg = getAdatStageConfig(region);
  const style = cfg.style;

  if (style === 'melati-siger') {
    return (
      <div className="absolute inset-0 pointer-events-none z-[2] overflow-hidden" aria-hidden="true">
        <div className="absolute top-0 inset-x-0">
          <AdatTumpalBand region={region} accentColor={accentColor} height={18} />
        </div>
        {['6%', '15%', '25%', '75%', '85%', '94%'].map((left, i) => (
          <div key={left} className="absolute top-1 -translate-x-1/2" style={{ left }}>
            <MelatiStrand color={accentColor} length={i % 2 === 0 ? 'long' : 'medium'} delayed={i % 2 === 1} />
          </div>
        ))}
        <div className="absolute bottom-0 inset-x-0 -scale-y-100">
          <AdatTumpalBand region={region} accentColor={accentColor} height={18} />
        </div>
      </div>
    );
  }

  if (style === 'pelayaran-pesisir') {
    return (
      <div className="absolute inset-0 pointer-events-none z-[2] overflow-hidden" aria-hidden="true">
        <div className="absolute -inset-x-4 top-0 -scale-y-100">
          <AdatTumpalBand region={region} accentColor={accentColor} height={24} />
        </div>
        <CornerFiligree styleKind={style} color={accentColor} secondary={sec} className="absolute top-6 left-4 w-16 h-16 adat-fam-sail-rock" />
        <CornerFiligree styleKind={style} color={accentColor} secondary={sec} className="absolute top-6 right-4 w-16 h-16 -scale-x-100 adat-fam-sail-rock" />
        <div className="absolute -inset-x-4 bottom-0 opacity-95">
          <AdatTumpalBand region={region} accentColor={accentColor} height={28} />
        </div>
      </div>
    );
  }

  return (
    <div className="absolute inset-0 pointer-events-none z-[2] overflow-hidden" aria-hidden="true">
      <div className="absolute top-0 inset-x-0">
        <AdatTumpalBand region={region} accentColor={accentColor} height={style === 'atap-megah' ? 22 : 18} flip />
      </div>
      <CornerFiligree
        styleKind={style}
        color={accentColor}
        secondary={sec}
        className={`absolute top-5 left-3 w-14 h-14 sm:w-18 sm:h-18 ${cfg.cornerAnimClass} opacity-95`}
      />
      <CornerFiligree
        styleKind={style}
        color={accentColor}
        secondary={sec}
        className={`absolute top-5 right-3 w-14 h-14 sm:w-18 sm:h-18 -scale-x-100 ${cfg.cornerAnimAltClass} opacity-95`}
      />
      {style === 'keraton-gunungan' && (
        <>
          <div className="absolute top-2 left-14 sm:left-20 opacity-95">
            <HangingPendant color={accentColor} secondary={sec} />
          </div>
          <div className="absolute top-2 right-14 sm:right-20 opacity-95">
            <HangingPendant color={accentColor} secondary={sec} delayed />
          </div>
        </>
      )}
      {style === 'pura-mandala' && (
        <>
          <div className="absolute top-1/3 -left-14 opacity-45">
            <MandalaHalo color={accentColor} sizeClass="w-40 h-40" />
          </div>
          <div className="absolute top-1/3 -right-14 opacity-45">
            <MandalaHalo color={accentColor} sizeClass="w-40 h-40" counter />
          </div>
        </>
      )}
      <AdatGateWings region={region} accentColor={accentColor} />
      <div className="absolute bottom-0 inset-x-0">
        <AdatTumpalBand region={region} accentColor={accentColor} height={20} />
      </div>
    </div>
  );
};
