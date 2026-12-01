const copy = {
  en: ["The 3D model could not load. You can keep learning in 2D.", "Retry 3D", "Heart cross-section", "Select a numbered marker on the diagram.", "Which description matches this structure?", "Correct answer: {label}"],
  zh: ["3D 模型加载失败，可以继续使用 2D 学习。", "重试 3D", "心脏剖面图", "在图上选择一个编号圆点。", "哪项描述符合这个结构？", "正确答案：{label}"],
  es: ["No se pudo cargar el modelo 3D. Puedes seguir aprendiendo en 2D.", "Reintentar 3D", "Corte del corazón", "Selecciona un punto numerado en el esquema.", "¿Qué descripción corresponde a esta estructura?", "Respuesta correcta: {label}"],
  hi: ["3D मॉडल लोड नहीं हुआ। आप 2D में सीखना जारी रख सकते हैं।", "3D फिर से लोड करें", "हृदय का काट-चित्र", "चित्र में क्रमांकित बिंदु चुनें।", "इस संरचना से कौन-सा वर्णन मेल खाता है?", "सही उत्तर: {label}"],
  ar: ["تعذّر تحميل النموذج ثلاثي الأبعاد. يمكنك متابعة التعلّم بالعرض ثنائي الأبعاد.", "إعادة تحميل النموذج", "مقطع القلب", "اختر علامة مرقّمة على الرسم.", "أي وصف يطابق هذه البنية؟", "الإجابة الصحيحة: {label}"],
  pt: ["Não foi possível carregar o modelo 3D. Você pode continuar em 2D.", "Tentar 3D novamente", "Corte do coração", "Selecione um ponto numerado no esquema.", "Qual descrição corresponde a esta estrutura?", "Resposta correta: {label}"],
  fr: ["Le modèle 3D n’a pas pu se charger. Tu peux continuer en 2D.", "Réessayer la 3D", "Coupe du cœur", "Sélectionne un repère numéroté sur le schéma.", "Quelle description correspond à cette structure ?", "Bonne réponse : {label}"],
  de: ["Das 3D-Modell konnte nicht geladen werden. Lerne in 2D weiter.", "3D erneut laden", "Herz im Querschnitt", "Wähle einen nummerierten Punkt in der Abbildung.", "Welche Beschreibung passt zu dieser Struktur?", "Richtige Antwort: {label}"],
  ja: ["3Dモデルを読み込めませんでした。2Dで学習を続けられます。", "3Dを再試行", "心臓の断面図", "図の番号がついた点を選んでね。", "この構造に当てはまる説明はどれかな？", "正解：{label}"],
  ru: ["Не удалось загрузить 3D-модель. Можно продолжить обучение в 2D.", "Загрузить 3D ещё раз", "Сердце в разрезе", "Выбери точку с номером на рисунке.", "Какое описание подходит этой структуре?", "Правильный ответ: {label}"],
  id: ["Model 3D gagal dimuat. Kamu bisa terus belajar dalam 2D.", "Coba muat ulang 3D", "Penampang jantung", "Pilih titik bernomor pada diagram.", "Deskripsi mana yang sesuai dengan struktur ini?", "Jawaban benar: {label}"],
  ko: ["3D 모델을 불러오지 못했습니다. 2D로 계속 학습할 수 있습니다.", "3D 다시 불러오기", "심장 단면도", "그림에서 번호가 붙은 점을 선택하세요.", "이 구조에 맞는 설명은 무엇인가요?", "정답: {label}"],
} satisfies Record<string, readonly [string, string, string, string, string, string]>;

export function getViewerCopy(locale: string) {
  const [modelError, retryModel, heartDiagram, diagramHint, descriptionHint, correctAnswer] = copy[locale as keyof typeof copy] ?? copy.en;
  return { modelError, retryModel, heartDiagram, diagramHint, descriptionHint, correctAnswer };
}

export type ViewerCopy = ReturnType<typeof getViewerCopy>;

const illustratedLabels = {
  en: "2D illustration", es: "Ilustración 2D", hi: "2D चित्र", zh: "2D 插图",
  ar: "رسم ثنائي الأبعاد", pt: "Ilustração 2D", fr: "Illustration 2D", de: "2D-Abbildung",
  ja: "2D イラスト", ru: "2D-иллюстрация", id: "Ilustrasi 2D", ko: "2D 그림",
} as const;

export function getIllustratedLabel(locale: string) {
  return illustratedLabels[locale as keyof typeof illustratedLabels] ?? illustratedLabels.en;
}
