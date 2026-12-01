const translations = {
  en: ["Learner profile", "Display name", "Save profile", "Completed lessons", "Save {organ} to favorites", "Remove {organ} from favorites", "No saved organs yet.", "Replay from the beginning", "Numbered choices match the markers. Focus the model and use arrow keys to rotate, then use Tab and Enter to answer."],
  zh: ["学习者档案", "显示名称", "保存档案", "已完成课程", "收藏{organ}", "取消收藏{organ}", "暂无收藏的器官。", "从头播放", "选项编号与模型上的圆点对应。在模型上用方向键旋转，再用 Tab 选择编号，按 Enter 作答。"],
  es: ["Perfil de estudiante", "Nombre visible", "Guardar perfil", "Lecciones completadas", "Guardar {organ} en favoritos", "Quitar {organ} de favoritos", "Aún no hay órganos guardados.", "Reproducir desde el inicio", "Los números corresponden a los puntos del modelo. Enfoca el modelo y usa las flechas para girarlo; usa Tab y Enter para responder."],
  hi: ["शिक्षार्थी प्रोफ़ाइल", "दिखने वाला नाम", "प्रोफ़ाइल सहेजें", "पूरे किए गए पाठ", "{organ} पसंद में जोड़ें", "{organ} पसंद से हटाएँ", "अभी कोई अंग सहेजा नहीं गया है।", "शुरू से चलाएँ", "विकल्पों के नंबर मॉडल के बिंदुओं जैसे हैं। मॉडल पर तीर कुंजियों से घुमाएँ और Tab व Enter से जवाब दें।"],
  ar: ["ملف المتعلّم", "الاسم المعروض", "حفظ الملف", "الدروس المكتملة", "إضافة {organ} إلى المفضلة", "إزالة {organ} من المفضلة", "لا توجد أعضاء محفوظة بعد.", "إعادة التشغيل من البداية", "تطابق الأرقام علامات النموذج. ركّز على النموذج ودوّره بمفاتيح الأسهم، ثم استخدم Tab وEnter للإجابة."],
  pt: ["Perfil de estudante", "Nome de exibição", "Salvar perfil", "Aulas concluídas", "Salvar {organ} nos favoritos", "Remover {organ} dos favoritos", "Nenhum órgão salvo.", "Reproduzir do início", "Os números correspondem aos pontos do modelo. Foque o modelo, gire com as setas e use Tab e Enter para responder."],
  fr: ["Profil d’apprentissage", "Nom affiché", "Enregistrer le profil", "Cours terminés", "Ajouter {organ} aux favoris", "Retirer {organ} des favoris", "Aucun organe enregistré.", "Rejouer depuis le début", "Les numéros correspondent aux repères du modèle. Place le focus sur le modèle, tourne-le avec les flèches, puis réponds avec Tab et Entrée."],
  de: ["Lernprofil", "Anzeigename", "Profil speichern", "Abgeschlossene Lektionen", "{organ} zu Favoriten hinzufügen", "{organ} aus Favoriten entfernen", "Noch keine Organe gespeichert.", "Von vorn abspielen", "Die Nummern entsprechen den Punkten am Modell. Modell mit den Pfeiltasten drehen und mit Tab und Eingabe antworten."],
  ja: ["学習プロフィール", "表示名", "プロフィールを保存", "完了したレッスン", "{organ}をお気に入りに追加", "{organ}をお気に入りから削除", "お気に入りの器官はまだありません。", "最初から再生", "選択肢の番号は模型の点に対応します。模型にフォーカスして矢印キーで回転し、Tab と Enter で答えます。"],
  ru: ["Профиль ученика", "Отображаемое имя", "Сохранить профиль", "Пройденные уроки", "Добавить {organ} в избранное", "Убрать {organ} из избранного", "Пока нет сохранённых органов.", "Воспроизвести с начала", "Номера совпадают с метками на модели. Выберите модель, вращайте её стрелками и ответьте с помощью Tab и Enter."],
  id: ["Profil pelajar", "Nama tampilan", "Simpan profil", "Pelajaran selesai", "Tambahkan {organ} ke favorit", "Hapus {organ} dari favorit", "Belum ada organ tersimpan.", "Putar dari awal", "Angka pilihan cocok dengan penanda pada model. Fokuskan model, putar dengan tombol panah, lalu gunakan Tab dan Enter untuk menjawab."],
  ko: ["학습자 프로필", "표시 이름", "프로필 저장", "완료한 수업", "{organ} 즐겨찾기에 추가", "{organ} 즐겨찾기에서 제거", "저장한 기관이 없습니다.", "처음부터 재생", "선택지 번호는 모델의 점과 같습니다. 모델에서 방향키로 회전하고 Tab과 Enter로 답하세요."],
} satisfies Record<string, readonly [string, string, string, string, string, string, string, string, string]>;

export function getInteractionCopy(locale: string) {
  const [profile, displayName, saveProfile, completed, addFavorite, removeFavorite, emptyFavorites, replayAnimation, keyboardHint] =
    translations[locale as keyof typeof translations] ?? translations.en;
  return { profile, displayName, saveProfile, completed, addFavorite, removeFavorite, emptyFavorites, replayAnimation, keyboardHint };
}

export type InteractionCopy = ReturnType<typeof getInteractionCopy>;
