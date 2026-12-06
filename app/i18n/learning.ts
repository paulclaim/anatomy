import { getLocale, type LocaleCode } from "./config";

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
} satisfies Record<LocaleCode, LocaleRow>;

export function getLearningCopy(locale: string): LearningCopy {
  const row = translations[getLocale(locale).code];
  return Object.fromEntries(fields.map((field, index) => [field, row[index]])) as LearningCopy;
}
