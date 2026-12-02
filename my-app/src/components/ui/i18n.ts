/**
 * Lightweight UI localization dictionary matching learn-esp32.vercel.app's Language flyout.
 */

export interface LanguageOption {
  code: string
  name: string
  native: string
  badge?: string
  rtl?: boolean
}

export const LANGUAGES: LanguageOption[] = [
  { code: 'en', name: 'English', native: 'English' },
  { code: 'th', name: 'Thai', native: 'ภาษาไทย', badge: 'TH' },
  { code: 'es', name: 'Spanish', native: 'Español' },
  { code: 'pt', name: 'Portuguese', native: 'Português' },
  { code: 'fr', name: 'French', native: 'Français' },
  { code: 'it', name: 'Italian', native: 'Italiano' },
  { code: 'de', name: 'German', native: 'Deutsch' },
  { code: 'nl', name: 'Dutch', native: 'Nederlands' },
  { code: 'pl', name: 'Polish', native: 'Polski' },
  { code: 'tr', name: 'Turkish', native: 'Türkçe' },
  { code: 'id', name: 'Indonesian', native: 'Bahasa Indonesia' },
  { code: 'vi', name: 'Vietnamese', native: 'Tiếng Việt' },
  { code: 'zh', name: 'Simplified Chinese', native: '简体中文' },
  { code: 'ja', name: 'Japanese', native: '日本語' },
  { code: 'ko', name: 'Korean', native: '한국어' },
  { code: 'hi', name: 'Hindi', native: 'हिन्दी' },
  { code: 'ar', name: 'Arabic', native: 'العربية', rtl: true },
]

const THAI: Record<string, string> = {
  Home: 'หน้าแรก',
  Lessons: 'บทเรียน',
  Components: 'อุปกรณ์',
  Lab: 'แล็บต่อเอง',
  Reference: 'คีย์ลัด',
  Settings: 'ตั้งค่า',
  Language: 'ภาษา',
  Tutor: 'ผู้ช่วย AI',
  Explore: 'สำรวจ',
  Build: 'ต่อวงจร',
  Connect: 'เชื่อมต่อ',
  Create: 'สร้างสรรค์',
  Overview: 'ภาพรวม',
  Pinout: 'ขาต่อสาย',
  Example: 'การทำงาน',
  Specifications: 'สเปก',
  'Try it yourself': 'ลองรันโค้ดด้วยตัวเอง',
  'Serial monitor': 'ซีเรียลมอนิเตอร์',
  Schematic: 'ผังวงจร',
  'How the code works': 'หลักการทำงานของโค้ด',
  'How this circuit is wired.': 'รายละเอียดการต่อสายของวงจรนี้',
  'Reset progress': 'รีเซ็ตความคืบหน้า',
  Controls: 'การควบคุม',
  'Advanced / Healthcare IoT': 'ขั้นสูง / IoT เพื่อสุขภาพ',
  'Advanced Healthcare IoT': 'ขั้นสูง / IoT เพื่อสุขภาพ',
  'SmartGrip — Smart Hand Grip Trainer': 'SmartGrip — อุปกรณ์ฝึกแรงบีบมืออัจฉริยะ',
  'GENU-Flex — Smart Knee Rehabilitation': 'GENU-Flex — อุปกรณ์ฟื้นฟูข้อเข่าอัจฉริยะ',
  Dashboard: 'แดชบอร์ด',
  Theme: 'ธีมหน้าจอ',
}

export function t(lang: string, key: string): string {
  if (lang === 'th' && THAI[key]) return THAI[key]
  return key
}
