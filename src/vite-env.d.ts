/// <reference types="vite/client" />

declare module 'rtl-arabic' {
    class RTLArabic extends String {
        constructor(str: string, config?: { harakat?: boolean; numbers?: boolean; multiline?: boolean });
        convert(): string;
        static isArabic(text: string): boolean;
    }
    export default RTLArabic;
}
