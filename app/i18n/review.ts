const labels = {
  en: ["Continue learning", "Today’s review", "Mistake notebook", "Nothing to review today", "Missed questions will be ready to review the next day.", "Review", "Structure labels", "Find the organ", "Pathway order"],
  zh: ["继续学习", "今日复习", "错题本", "今天没有待复习的题", "答错的题会在次日进入复习。", "复习", "结构标注", "人体定位", "路线排序"],
  es: ["Continuar", "Repaso de hoy", "Cuaderno de errores", "Hoy no hay nada que repasar", "Podrás repasar mañana las preguntas que fallaste.", "Repasar", "Estructuras", "Localizar órganos", "Orden del recorrido"],
  hi: ["सीखना जारी रखें", "आज का अभ्यास", "गलतियों की सूची", "आज दोहराने के लिए कुछ नहीं है", "गलत सवालों का अभ्यास अगले दिन करें।", "दोहराएँ", "संरचनाएँ", "अंग का स्थान", "मार्ग का क्रम"],
  ar: ["متابعة التعلّم", "مراجعة اليوم", "دفتر الأخطاء", "لا توجد مراجعة اليوم", "يمكنك مراجعة الأسئلة التي أخطأت فيها في اليوم التالي.", "راجع", "تحديد التراكيب", "تحديد موضع الأعضاء", "ترتيب المسار"],
  pt: ["Continuar a aprender", "Revisão de hoje", "Caderno de erros", "Nada para revisar hoje", "Revise no dia seguinte as perguntas que você errou.", "Revisar", "Estruturas", "Localizar órgãos", "Ordem do percurso"],
  fr: ["Continuer à apprendre", "Révision du jour", "Carnet d’erreurs", "Rien à réviser aujourd’hui", "Les questions manquées seront à revoir le lendemain.", "Réviser", "Structures", "Localiser les organes", "Ordre du parcours"],
  de: ["Weiterlernen", "Heute wiederholen", "Fehlerheft", "Heute steht keine Wiederholung an", "Falsche Antworten kannst du am nächsten Tag üben.", "Wiederholen", "Strukturen", "Organe finden", "Reihenfolge der Stationen"],
  ja: ["学習を続ける", "今日の復習", "まちがいノート", "今日の復習はありません", "まちがえた問題は翌日から復習できます。", "復習する", "構造の名前", "臓器の位置", "経路の順番"],
  ru: ["Продолжить обучение", "Повторение на сегодня", "Тетрадь ошибок", "Сегодня повторять нечего", "Вопросы с ошибками можно повторить на следующий день.", "Повторить", "Строение", "Расположение органов", "Порядок этапов"],
  id: ["Lanjutkan belajar", "Ulasan hari ini", "Catatan kesalahan", "Tidak ada ulasan hari ini", "Soal yang salah dijawab bisa diulas keesokan harinya.", "Ulas", "Struktur", "Letak organ", "Urutan jalur"],
  ko: ["계속 학습하기", "오늘의 복습", "오답 노트", "오늘 복습할 문제가 없어요", "틀린 문제는 다음 날부터 복습할 수 있어요.", "복습하기", "구조 이름", "장기 위치", "경로 순서"],
} as const;

export function getReviewCopy(locale: string) {
  const [resume, today, notebook, none, schedule, practice, structure, map, pathway] = labels[locale as keyof typeof labels] ?? labels.en;
  return { resume, today, notebook, none, schedule, practice, kinds: { structure, map, pathway } };
}
