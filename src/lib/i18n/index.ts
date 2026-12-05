import { idDictionary } from './id';
import { enDictionary } from './en';

export type Locale = 'id' | 'en';

export function getDictionary(locale: Locale = 'id') {
  return locale === 'en' ? enDictionary : idDictionary;
}
