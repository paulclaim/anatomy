import { getLocale } from "./config";
import type { Organ } from "./merge";
import { format, type UiDictionary } from "./types";
import type { Narration } from "../lib/narration";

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

const results = {
  en: ["Correct on the first try: {score} of {total}", "Organs to practice", "Retry missed organs", "Retry all questions"],
  zh: ["首次答对 {score} / {total} 题", "需要再练的器官", "只练错题", "重做全部"],
  es: ["Aciertos al primer intento: {score} de {total}", "Órganos para repasar", "Repetir solo los fallos", "Repetir todas las preguntas"],
  hi: ["पहली कोशिश में सही: {total} में से {score}", "अभ्यास के लिए अंग", "सिर्फ गलत सवाल फिर करें", "सभी सवाल फिर करें"],
  ar: ["إجابات صحيحة من المحاولة الأولى: {score} من {total}", "أعضاء تحتاج إلى تدريب", "أعد الأسئلة الخاطئة فقط", "أعد جميع الأسئلة"],
  pt: ["Acertos na primeira tentativa: {score} de {total}", "Órgãos para praticar", "Refazer só os erros", "Refazer todas as perguntas"],
  fr: ["Bonnes réponses du premier coup : {score} sur {total}", "Organes à revoir", "Refaire les questions ratées", "Refaire toutes les questions"],
  de: ["Beim ersten Versuch richtig: {score} von {total}", "Diese Organe noch üben", "Nur Fehler wiederholen", "Alle Fragen wiederholen"],
  ja: ["一回目で正解：{total}問中{score}問", "もう一度練習する臓器", "まちがえた問題だけ練習", "すべての問題をやり直す"],
  ru: ["Верно с первой попытки: {score} из {total}", "Органы для повторения", "Повторить только ошибки", "Повторить все вопросы"],
  id: ["Benar pada percobaan pertama: {score} dari {total}", "Organ untuk dilatih", "Ulangi soal yang salah saja", "Ulangi semua soal"],
  ko: ["첫 시도에 {total}문제 중 {score}문제 정답", "다시 연습할 장기", "틀린 문제만 다시 풀기", "모든 문제 다시 풀기"],
} satisfies Record<keyof typeof labels, [firstTryScore: string, missed: string, retryMissed: string, retryAll: string]>;

const progress = {
  en: ["Resume practice", "Pause practice", "Last result"],
  zh: ["继续练习", "暂停练习", "上次成绩"],
  es: ["Continuar práctica", "Pausar práctica", "Último resultado"],
  hi: ["अभ्यास जारी रखें", "अभ्यास रोकें", "पिछला परिणाम"],
  ar: ["متابعة التدريب", "إيقاف التدريب مؤقتًا", "النتيجة الأخيرة"],
  pt: ["Continuar prática", "Pausar prática", "Último resultado"],
  fr: ["Reprendre l’exercice", "Mettre en pause", "Dernier résultat"],
  de: ["Übung fortsetzen", "Übung pausieren", "Letztes Ergebnis"],
  ja: ["練習を再開", "練習を一時中断", "前回の結果"],
  ru: ["Продолжить упражнение", "Приостановить упражнение", "Последний результат"],
  id: ["Lanjutkan latihan", "Jeda latihan", "Hasil terakhir"],
  ko: ["연습 이어 하기", "연습 일시 중지", "지난 결과"],
} satisfies Record<keyof typeof labels, [resume: string, pause: string, lastResult: string]>;

const speakPrompts = {
  en: "Point to the {organ} on the body map.",
  zh: "请在人体地图上指出：{organ}",
  es: "Señala el órgano en el mapa del cuerpo: {organ}.",
  hi: "शरीर के नक्शे पर {organ} को चुनें।",
  ar: "أشر على {organ} في خريطة الجسم.",
  pt: "Aponte para {organ} no mapa do corpo.",
  fr: "Montre cet organe sur la carte du corps : {organ}.",
  de: "Zeige auf der Körperkarte auf dieses Organ: {organ}.",
  ja: "からだマップで{organ}の位置を選んでね。",
  ru: "Укажите на карте тела: {organ}.",
  id: "Tunjukkan {organ} pada peta tubuh.",
  ko: "인체 지도에서 {organ} 위치를 찾아 눌러 보세요.",
} satisfies Record<keyof typeof labels, string>;

export function getBodyMapCopy(locale: string) {
  const code = locale as keyof typeof labels;
  const [title, front, back, quiz, prompt, marker, tryAgain] = labels[code] ?? labels.en;
  const [firstTryScore, missed, retryMissed, retryAll] = results[code] ?? results.en;
  const [resume, pause, lastResult] = progress[code] ?? progress.en;
  const speakPrompt = speakPrompts[code] ?? speakPrompts.en;
  const speechLang = getLocale(locale).intl.replace("_", "-");
  return {
    title, front, back, quiz, prompt, marker, tryAgain,
    firstTryScore, missed, retryMissed, retryAll, resume, pause, lastResult,
    speakPrompt, speechLang,
  };
}

export function bodyMapOrganNarration(organ: Organ, locale: string, childrenMode = false): Narration {
  const copy = getBodyMapCopy(locale);
  const sep = locale === "zh" ? "。 " : ". ";
  const summary = childrenMode && organ.childDescription ? organ.childDescription : organ.description;
  return {
    id: `body-map:organ:${organ.id}`,
    kind: "organ",
    title: organ.name,
    text: `${organ.name}${sep}${summary}`,
    lang: copy.speechLang,
  };
}

export function bodyMapQuizNarration(organ: Organ, locale: string): Narration {
  const copy = getBodyMapCopy(locale);
  return {
    id: `body-map:quiz:${organ.id}`,
    kind: "quiz",
    title: copy.quiz,
    text: format(copy.speakPrompt, { organ: organ.name }),
    lang: copy.speechLang,
  };
}

export function bodyMapFeedbackNarration(
  organ: Organ,
  locale: string,
  t: UiDictionary,
  correct: boolean,
  revealed = false,
): Narration {
  const copy = getBodyMapCopy(locale);
  const sep = locale === "zh" ? "。 " : ". ";
  const title = correct ? t.quiz.correct : t.quiz.wrong;
  const detail = correct ? organ.name : revealed ? format(t.quiz.answer, { label: organ.name }) : copy.tryAgain;
  return {
    id: `body-map:feedback:${organ.id}:${correct ? "ok" : "no"}`,
    kind: "feedback",
    title,
    text: `${title}${sep}${detail}`,
    lang: copy.speechLang,
  };
}
