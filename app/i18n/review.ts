const labels = {
  en: ["Continue learning", "Today’s review", "Mistake notebook", "Nothing to review today", "Missed structures will be ready to review the next day.", "Review this structure"],
  zh: ["继续学习", "今日复习", "错题本", "今天没有待复习的题", "答错的结构会在次日进入复习。", "复习这个结构"],
  es: ["Continuar", "Repaso de hoy", "Cuaderno de errores", "Hoy no hay nada que repasar", "Podrás repasar mañana las estructuras que no acertaste.", "Repasar esta estructura"],
  hi: ["सीखना जारी रखें", "आज का अभ्यास", "गलतियों की सूची", "आज दोहराने के लिए कुछ नहीं है", "गलत पहचानी गई संरचनाओं का अभ्यास अगले दिन करें।", "इस संरचना का अभ्यास करें"],
  ar: ["متابعة التعلّم", "مراجعة اليوم", "دفتر الأخطاء", "لا توجد مراجعة اليوم", "يمكنك مراجعة التراكيب التي أخطأت فيها في اليوم التالي.", "راجع هذا التركيب"],
  pt: ["Continuar a aprender", "Revisão de hoje", "Caderno de erros", "Nada para revisar hoje", "Revise no dia seguinte as estruturas que você errou.", "Revisar esta estrutura"],
  fr: ["Continuer à apprendre", "Révision du jour", "Carnet d’erreurs", "Rien à réviser aujourd’hui", "Les structures manquées seront à revoir le lendemain.", "Réviser cette structure"],
  de: ["Weiterlernen", "Heute wiederholen", "Fehlerheft", "Heute steht keine Wiederholung an", "Falsch zugeordnete Strukturen kannst du am nächsten Tag üben.", "Diese Struktur üben"],
  ja: ["学習を続ける", "今日の復習", "まちがいノート", "今日の復習はありません", "まちがえた構造は翌日から復習できます。", "この構造を復習する"],
  ru: ["Продолжить обучение", "Повторение на сегодня", "Тетрадь ошибок", "Сегодня повторять нечего", "Структуры, в которых вы ошиблись, можно повторить на следующий день.", "Повторить эту структуру"],
  id: ["Lanjutkan belajar", "Ulasan hari ini", "Catatan kesalahan", "Tidak ada ulasan hari ini", "Struktur yang salah dijawab bisa diulas keesokan harinya.", "Ulas struktur ini"],
  ko: ["계속 학습하기", "오늘의 복습", "오답 노트", "오늘 복습할 문제가 없어요", "틀린 구조는 다음 날부터 복습할 수 있어요.", "이 구조 복습하기"],
} as const;

export function getReviewCopy(locale: string) {
  const [resume, today, notebook, none, schedule, practice] = labels[locale as keyof typeof labels] ?? labels.en;
  return { resume, today, notebook, none, schedule, practice };
}
