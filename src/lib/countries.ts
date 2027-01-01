import countries from 'i18n-iso-countries';
import de from 'i18n-iso-countries/langs/de.json';
countries.registerLocale(de);
const names = countries.getNames('de');
export const COUNTRY_OPTIONS = Object.entries(names).sort((a, b) => a[1].localeCompare(b[1], 'de'));
export const countryName = (c: string | null | undefined) => (c ? names[c] ?? c : '');
export const numericOf = (c: string) => countries.alpha2ToNumeric(c);
