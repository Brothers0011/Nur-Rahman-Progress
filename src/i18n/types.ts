import type ar from './ar';

/** اللغات المدعومة. الرمز بحرف كبير أولاً كما في الإعدادات المحفوظة في المتصفح. */
export type Language = 'Ar' | 'En' | 'Tr' | 'De' | 'Ru';

/** القاموس العربي هو المصدر: منه تُشتق المفاتيح المسموحة. */
type ArDict = typeof ar;

/** المجالات: ملف لكل مجال في كل لغة (src/i18n/<لغة>/<مجال>.ts). */
export type Domain = keyof ArDict;

/** مفاتيح مجال واحد. */
export type DomainKey<D extends Domain> = Extract<keyof ArDict[D], string>;

/** كل المفاتيح المعروفة في كل المجالات. */
export type TranslationKey = { [D in Domain]: DomainKey<D> }[Domain];

/** قاموس مجال لا بد أن يكون كاملاً (الإنجليزية والتركية، القرار ق4). */
export type FullDict<D extends Domain> = Record<DomainKey<D>, string>;

/** قاموس مجال يُسمح بنقصه (الألمانية والروسية تعرض الإنجليزية عند النقص). */
export type DomainDict<D extends Domain> = Partial<Record<DomainKey<D>, string>>;

/** قيم تُدرج في النص مكان {اسم}. الأرقام تُكتب بأرقام اللغة. */
export type TranslationParams = Record<string, string | number>;
