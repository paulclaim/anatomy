const labels = {
  en: ["Body map", "Front", "Back", "Find the organ", "Pick a marker for {organ}. You can turn the body around.", "Marker {number}", "Try another marker."],
  zh: ["人体地图", "正面", "背面", "找器官", "找出{organ}的位置，也可以把人体翻到另一面。", "标记 {number}", "再找找，试试另一个标记。"],
  es: ["Mapa del cuerpo", "Frente", "Espalda", "Encuentra el órgano", "Elige la marca de {organ}. Puedes girar el cuerpo.", "Marca {number}", "Prueba con otra marca."],
  hi: ["शरीर का नक्शा", "सामने", "पीछे", "अंग खोजें", "{organ} का निशान चुनें। आप शरीर को घुमा सकते हैं।", "निशान {number}", "दूसरा निशान आज़माएँ।"],
  ar: ["خريطة الجسم", "الأمام", "الخلف", "اعثر على العضو", "اختر موضع {organ}. يمكنك تدوير الجسم.", "العلامة {number}", "جرّب علامة أخرى."],
  pt: ["Mapa do corpo", "Frente", "Costas", "Encontre o órgão", "Escolha o marcador de {organ}. Você pode girar o corpo.", "Marcador {number}", "Tente outro marcador."],
  fr: ["Carte du corps", "Face", "Dos", "Trouve l’organe", "Choisis le repère de cet organe : {organ}. Tu peux retourner le corps.", "Repère {number}", "Essaie un autre repère."],
  de: ["Körperkarte", "Vorne", "Hinten", "Finde das Organ", "Wähle die Markierung für {organ}. Du kannst den Körper drehen.", "Markierung {number}", "Versuch eine andere Markierung."],
  ja: ["からだマップ", "正面", "背面", "臓器を探そう", "{organ}の位置を選ぼう。からだを裏返すこともできるよ。", "マーカー {number}", "別のマーカーを選んでみよう。"],
  ru: ["Карта тела", "Спереди", "Сзади", "Найди орган", "Выбери метку для органа «{organ}». Тело можно повернуть.", "Метка {number}", "Попробуй выбрать другую метку."],
  id: ["Peta tubuh", "Depan", "Belakang", "Temukan organ", "Pilih penanda untuk {organ}. Kamu bisa membalik tubuh.", "Penanda {number}", "Coba penanda lain."],
  ko: ["인체 지도", "앞면", "뒷면", "장기 찾기", "{organ}의 위치를 골라 보세요. 몸을 뒤집어 볼 수 있어요.", "표시 {number}", "다른 위치를 골라 보세요."],
} as const;

export function getBodyMapCopy(locale: string) {
  const [title, front, back, quiz, prompt, marker, tryAgain] = labels[locale as keyof typeof labels] ?? labels.en;
  return { title, front, back, quiz, prompt, marker, tryAgain };
}
