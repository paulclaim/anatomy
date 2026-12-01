const fields = [
  "systemsIntro", "lessonsTitle", "lessonsIntro", "libraryIntro", "notesIntro",
  "openModel", "search", "allSystems", "noResults", "back", "previous", "nextStep",
  "startQuiz", "overview", "functionQuestion", "structureQuestion", "save", "saved",
  "unsaved", "storageError", "note", "noteHint", "startLesson", "resumePathway", "pathwayCompleted", "pathwaysTitle",
] as const;

type Field = typeof fields[number];
export type LearningCopy = Record<Field, string>;
type StringTuple<T extends readonly unknown[]> = { [K in keyof T]: string };
type LocaleRow = StringTuple<typeof fields>;

// Shared organ and quiz vocabulary stays in the existing UI dictionaries.
const translations = {
  zh: [
    "按人体系统查看器官，认识它们各自的工作。", "儿童分步课程",
    "先认识器官，再找位置、看结构，最后做两道小测验。",
    "查找器官、结构、组织和相关术语。", "每个器官有一页笔记。笔记保存在当前浏览器。",
    "查看 3D 模型", "搜索器官或结构", "全部系统", "没有找到相关资料。", "返回列表", "上一步", "下一步",
    "开始测验", "认识它", "{organ}主要负责什么？", "下面哪一个是{organ}的一部分？",
    "保存笔记", "已保存", "有未保存的修改", "无法保存，请检查浏览器的存储权限或空间。",
    "学习笔记", "用自己的话写下今天的发现，或记下一个想问的问题。", "开始学习",
    "继续学习", "已完成", "器官协同讲解",
  ],
  en: [
    "Browse organs by body system and discover what they do.", "Step-by-step lessons for children",
    "Meet an organ, find where it lives, discover its parts, and try two quiz questions.",
    "Look up organs, structures, tissues, and related terms.", "Each organ has a page. Your notes are saved in this browser.",
    "View 3D model", "Search organs or structures", "All systems", "No matching resources.", "Back to list", "Previous step", "Next step",
    "Start quiz", "Meet the organ", "What is the main job of the {organ}?", "Which of these is part of the {organ}?",
    "Save note", "Saved", "Unsaved changes", "Could not save. Check available space or browser storage permissions.",
    "Learning notes", "Write what you discovered today or a question you want to ask.", "Start lesson",
    "Resume lesson", "Completed", "How organs work together",
  ],
  es: [
    "Explora los órganos por sistemas del cuerpo.", "Cursos paso a paso", "Conoce un órgano, ubícalo, explora sus partes y responde dos preguntas.",
    "Consulta órganos, estructuras, tejidos y términos.", "Cada órgano tiene una página. Las notas se guardan en este navegador.",
    "Ver modelo 3D", "Buscar órganos o estructuras", "Todos los sistemas", "No se encontraron recursos.", "Volver a la lista", "Paso anterior", "Siguiente paso",
    "Iniciar cuestionario", "Conoce el órgano", "¿Cuál es la función principal de este órgano ({organ})?", "¿Cuál de estas estructuras forma parte de este órgano ({organ})?",
    "Guardar nota", "Guardada", "Cambios sin guardar", "No se pudo guardar. Revisa el almacenamiento del navegador.",
    "Notas de estudio", "Anota lo que descubriste o una pregunta que quieras hacer.", "Empezar lección",
    "Continuar lección", "Completada", "Cómo trabajan juntos los órganos",
  ],
  hi: [
    "शरीर की प्रणालियों के अनुसार अंग देखें।", "चरणबद्ध पाठ", "अंग, उसकी जगह और उसके हिस्से जानें, फिर दो सवालों के जवाब दें।",
    "अंग, संरचनाएँ, ऊतक और शब्द खोजें।", "हर अंग का एक पन्ना है। नोट इस ब्राउज़र में सहेजे जाते हैं।",
    "3D मॉडल देखें", "अंग या संरचना खोजें", "सभी प्रणालियाँ", "कोई जानकारी नहीं मिली।", "सूची पर जाएँ", "पिछला चरण", "अगला चरण",
    "प्रश्नोत्तरी शुरू करें", "अंग को जानें", "{organ} का मुख्य काम क्या है?", "इनमें से कौन सा {organ} का हिस्सा है?",
    "नोट सहेजें", "सहेजा गया", "बदलाव सहेजे नहीं गए", "नोट नहीं सहेजा गया। ब्राउज़र का संग्रहण जाँचें।",
    "अध्ययन नोट", "अपनी कोई खोज या सवाल लिखें।", "पाठ शुरू करें",
    "पाठ जारी रखें", "पूरा हुआ", "अंग मिलकर कैसे काम करते हैं",
  ],
  ar: [
    "تصفّح الأعضاء بحسب أجهزة الجسم.", "دروس خطوة بخطوة", "تعرّف على العضو وموقعه وأجزائه ثم أجب عن سؤالين.",
    "ابحث عن الأعضاء والبنى والأنسجة والمصطلحات.", "لكل عضو صفحة. تُحفظ ملاحظاتك في هذا المتصفح.",
    "عرض النموذج ثلاثي الأبعاد", "البحث عن عضو أو بنية", "جميع الأجهزة", "لا توجد نتائج مطابقة.", "العودة إلى القائمة", "الخطوة السابقة", "الخطوة التالية",
    "بدء الاختبار", "تعرّف على العضو", "ما الوظيفة الأساسية لهذا العضو ({organ})؟", "أيّ من هذه البنى جزء من هذا العضو ({organ})؟",
    "حفظ الملاحظة", "تم الحفظ", "تغييرات غير محفوظة", "تعذّر الحفظ. تحقّق من مساحة التخزين أو الأذونات.",
    "ملاحظات التعلّم", "دوّن ما اكتشفته أو سؤالًا تود طرحه.", "بدء الدرس",
    "متابعة الدرس", "مكتمل", "كيف تعمل الأعضاء معًا",
  ],
  pt: [
    "Explore os órgãos por sistema do corpo.", "Aulas passo a passo", "Conheça um órgão, veja onde ele fica e suas partes e responda a duas perguntas.",
    "Consulte órgãos, estruturas, tecidos e termos.", "Cada órgão tem uma página. As notas ficam salvas neste navegador.",
    "Ver modelo 3D", "Buscar órgãos ou estruturas", "Todos os sistemas", "Nenhum recurso encontrado.", "Voltar à lista", "Etapa anterior", "Próxima etapa",
    "Iniciar quiz", "Conheça o órgão", "Qual é a principal função deste órgão ({organ})?", "Qual destas estruturas faz parte deste órgão ({organ})?",
    "Salvar nota", "Salva", "Alterações não salvas", "Não foi possível salvar. Verifique o armazenamento do navegador.",
    "Notas de estudo", "Anote o que descobriu ou uma pergunta que queira fazer.", "Começar aula",
    "Continuar aula", "Concluída", "Como os órgãos trabalham juntos",
  ],
  fr: [
    "Explore les organes par système du corps.", "Cours étape par étape", "Découvre un organe, son emplacement et ses parties, puis réponds à deux questions.",
    "Consulte les organes, les structures, les tissus et les termes associés.", "Chaque organe a une page. Tes notes sont enregistrées dans ce navigateur.",
    "Voir le modèle 3D", "Rechercher un organe ou une structure", "Tous les systèmes", "Aucune ressource trouvée.", "Retour à la liste", "Étape précédente", "Étape suivante",
    "Démarrer le quiz", "Découvre l’organe", "Quel est le rôle principal de cet organe ({organ}) ?", "Quelle structure fait partie de cet organe ({organ}) ?",
    "Enregistrer la note", "Enregistrée", "Modifications non enregistrées", "Impossible d’enregistrer. Vérifie le stockage du navigateur.",
    "Notes d’apprentissage", "Écris ta découverte du jour ou une question à poser.", "Commencer le cours",
    "Reprendre le cours", "Terminé", "Comment les organes travaillent ensemble",
  ],
  de: [
    "Entdecke Organe nach Körpersystem.", "Kurse Schritt für Schritt", "Lerne ein Organ, seine Lage und seine Teile kennen und beantworte zwei Fragen.",
    "Schlage Organe, Strukturen, Gewebe und Begriffe nach.", "Jedes Organ hat eine Seite. Notizen werden in diesem Browser gespeichert.",
    "3D-Modell ansehen", "Organe oder Strukturen suchen", "Alle Systeme", "Keine passenden Einträge.", "Zurück zur Liste", "Vorheriger Schritt", "Nächster Schritt",
    "Quiz starten", "Das Organ kennenlernen", "Was ist die Hauptaufgabe dieses Organs ({organ})?", "Welche Struktur ist Teil dieses Organs ({organ})?",
    "Notiz speichern", "Gespeichert", "Ungespeicherte Änderungen", "Speichern fehlgeschlagen. Prüfe den Browserspeicher.",
    "Lernnotizen", "Schreibe auf, was du entdeckt hast oder fragen möchtest.", "Lektion beginnen",
    "Lektion fortsetzen", "Abgeschlossen", "Wie Organe zusammenarbeiten",
  ],
  ja: [
    "体の器官を系統別に見てみよう。", "ステップで学ぶレッスン", "器官の働き、場所、つくりを学び、最後に二つの問題に答えよう。",
    "器官、構造、組織、関連用語を調べよう。", "器官ごとに一ページあります。メモはこのブラウザーに保存されます。",
    "3Dモデルを見る", "器官や構造を検索", "すべての系統", "該当する資料がありません。", "一覧に戻る", "前のステップ", "次のステップ",
    "クイズを始める", "器官を知る", "{organ}の主な働きは何かな？", "どれが{organ}の一部かな？",
    "メモを保存", "保存済み", "未保存の変更があります", "保存できません。ブラウザーのストレージを確認してください。",
    "学習メモ", "今日の発見や知りたいことを書いてみよう。", "レッスンを始める",
    "学習を再開", "完了", "器官はどう協力するの？",
  ],
  ru: [
    "Изучай органы по системам организма.", "Пошаговые уроки", "Узнай об органе, его расположении и частях, а затем ответь на два вопроса.",
    "Ищи органы, структуры, ткани и термины.", "Для каждого органа есть страница. Заметки сохраняются в этом браузере.",
    "Открыть 3D-модель", "Поиск органов или структур", "Все системы", "Подходящих материалов нет.", "К списку", "Предыдущий шаг", "Следующий шаг",
    "Начать тест", "Знакомство с органом", "Какова основная задача этого органа ({organ})?", "Какая структура входит в состав этого органа ({organ})?",
    "Сохранить заметку", "Сохранено", "Есть несохранённые изменения", "Не удалось сохранить. Проверь хранилище браузера.",
    "Учебные заметки", "Запиши открытие или вопрос, который хочешь задать.", "Начать урок",
    "Продолжить урок", "Пройден", "Как органы работают вместе",
  ],
  id: [
    "Jelajahi organ menurut sistem tubuh.", "Pelajaran langkah demi langkah", "Kenali organ, letak dan bagiannya, lalu jawab dua pertanyaan.",
    "Cari organ, struktur, jaringan, dan istilah terkait.", "Setiap organ memiliki satu halaman. Catatan disimpan di browser ini.",
    "Lihat model 3D", "Cari organ atau struktur", "Semua sistem", "Tidak ada hasil yang cocok.", "Kembali ke daftar", "Langkah sebelumnya", "Langkah berikutnya",
    "Mulai kuis", "Kenali organ", "Apa tugas utama organ ini ({organ})?", "Manakah yang merupakan bagian dari organ ini ({organ})?",
    "Simpan catatan", "Tersimpan", "Perubahan belum tersimpan", "Gagal menyimpan. Periksa penyimpanan browser.",
    "Catatan belajar", "Tulis penemuanmu hari ini atau sebuah pertanyaan.", "Mulai pelajaran",
    "Lanjutkan pelajaran", "Selesai", "Cara organ bekerja sama",
  ],
  ko: [
    "몸의 기관을 계통별로 살펴보세요.", "단계별 수업", "기관의 역할, 위치와 구조를 알아보고 두 문제를 풀어 보세요.",
    "기관, 구조, 조직 및 관련 용어를 찾아보세요.", "기관마다 한 페이지가 있습니다. 메모는 이 브라우저에 저장됩니다.",
    "3D 모델 보기", "기관 또는 구조 검색", "모든 계통", "검색 결과가 없습니다.", "목록으로 돌아가기", "이전 단계", "다음 단계",
    "퀴즈 시작", "기관 알아보기", "{organ}의 주된 역할은 무엇인가요?", "어느 것이 {organ}의 일부인가요?",
    "메모 저장", "저장됨", "저장하지 않은 변경 사항", "저장할 수 없습니다. 브라우저 저장 공간을 확인하세요.",
    "학습 메모", "오늘 발견한 것이나 궁금한 점을 적어 보세요.", "수업 시작",
    "학습 이어서 하기", "완료", "기관은 어떻게 함께 일할까요?",
  ],
} satisfies Record<string, LocaleRow>;

export function getLearningCopy(locale: string): LearningCopy {
  const row = translations[locale as keyof typeof translations] ?? translations.en;
  return Object.fromEntries(fields.map((field, index) => [field, row[index]])) as LearningCopy;
}
