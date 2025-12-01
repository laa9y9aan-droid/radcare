export interface LocalizedText {
  en: string;
  ar: string;
}

export interface TreatmentArea {
  id: string;
  nameKey: string;
  iconSvg: string;
}

export interface TreatmentStage {
  id: number;
  titleKey: string;
  nameKey: string;
  whatHappensItems: string[];
  howToPrepareItems: string[];
  sideEffectsItems: string[];
  imageUrl: string;
}

export interface Reminder {
  id: string;
  title: LocalizedText;
  location?: LocalizedText;
  datetime?: LocalizedText;
  instructions?: LocalizedText;
  schedule?: LocalizedText;
  type: 'appointment' | 'medication';
}

export interface FAQ {
  id: string;
  question: string;
  answer: string;
  isOpen: boolean;
}

export interface UserPreference {
  id: number;
  userId: number;
  language: 'en' | 'ar';
  selectedAreaId: string | null;
  currentStage: number;
}

export interface User {
  id: number;
  username: string;
  password: string;
}
