export interface User {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  country: string;
  district: string;
  registrationDate: string;
}

export interface Surah {
  number: number;
  name: string;
  englishName: string;
  englishNameTranslation: string;
  numberOfAyahs: number;
  revelationType: string;
}

export interface Ayah {
  number: number;
  text: string;
  numberInSurah: number;
  juz: number;
  manzil: number;
  page: number;
  ruku: number;
  hizbQuarter: number;
  sajda: boolean;
}

export type ReadingMode = "arabic" | "urdu" | "ai";
