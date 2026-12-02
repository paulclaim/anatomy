"use client";

import { useId, useRef, useState } from "react";
import { Download, Upload } from "lucide-react";
import { format } from "../i18n/types";
import { makeStudyBackup, maxStudyBackupBytes, restoreStudyBackup } from "../lib/study-backup";

const labels = {
  zh: {
    title: "学习记录备份",
    hint: "用一个文件备份笔记、收藏、进度和错题。导入时保留此浏览器已有的记录。",
    export: "导出备份",
    import: "导入备份",
    exported: "学习记录备份已生成。",
    imported: "已合并学习记录。",
    checked: "已检查这份备份。",
    conflicts: "其中 {count} 项有冲突，已保留此浏览器的版本。",
    invalid: "无法识别此文件。请选择本站导出的学习记录备份。",
    tooLarge: "备份文件最大支持 1 MB。",
    storage: "浏览器存储暂时无法读写，备份操作未完成。",
    partial: "导入中断，浏览器未能恢复部分记录。请查看档案中的当前内容。",
  },
  en: {
    title: "Learning backup",
    hint: "Keep notes, favorites, progress and mistakes in one file. Import keeps records already in this browser.",
    export: "Export backup",
    import: "Import backup",
    exported: "Your learning backup is ready.",
    imported: "Your learning records have been merged.",
    checked: "This backup has been checked.",
    conflicts: "For {count} conflicting records, this browser’s version was kept.",
    invalid: "This file could not be read. Choose a learning backup exported by this site.",
    tooLarge: "Backups can be up to 1 MB.",
    storage: "Browser storage is unavailable. The backup operation could not finish.",
    partial: "Import was interrupted and the browser could not restore some records. Check your current profile data.",
  },
};

export function StudyBackupControls({ locale, onRestore }: { locale: string; onRestore: (changed: readonly string[]) => void }) {
  const lang = locale === "zh" ? "zh" : "en";
  const copy = labels[lang];
  const heading = useId();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ text: string; error?: boolean } | null>(null);

  function exportBackup() {
    try {
      const now = new Date();
      const backup = makeStudyBackup(window.localStorage, now);
      const day = new Intl.DateTimeFormat("sv-SE", { day: "2-digit", month: "2-digit", year: "numeric" }).format(now);
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `anatomy-learning-${day}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 60000);
      setStatus({ text: copy.exported });
    } catch { setStatus({ text: copy.storage, error: true }); }
  }

  function notifyChanged(keys: readonly string[], storage: Storage) {
    // The browser sends storage events to other tabs. Notify the importing tab too.
    for (const key of keys) {
      try {
        window.dispatchEvent(new StorageEvent("storage", { key, storageArea: storage }));
      } catch {
        window.dispatchEvent(new Event("storage"));
      }
    }
    onRestore(keys);
  }

  async function importBackup(file: File) {
    if (file.size > maxStudyBackupBytes) {
      setStatus({ text: copy.tooLarge, error: true });
      return;
    }
    setBusy(true);
    setStatus(null);
    try {
      let text: string;
      try {
        text = await file.text();
      } catch {
        setStatus({ text: copy.invalid, error: true });
        return;
      }
      const storage = window.localStorage;
      const result = restoreStudyBackup(text, storage);
      if (result.state === "ok") {
        notifyChanged(result.changed, storage);
        const lead = result.changed.length ? copy.imported : copy.checked;
        const conflicts = result.conflicts ? ` ${format(copy.conflicts, { count: String(result.conflicts) })}` : "";
        setStatus({ text: lead + conflicts });
      } else {
        if (result.state === "partial") notifyChanged(result.changed, storage);
        setStatus({ text: copy[result.state], error: true });
      }
    } catch { setStatus({ text: copy.storage, error: true }); }
    finally { setBusy(false); }
  }

  return (
    <section className="profile-backup" lang={lang} dir="ltr" aria-labelledby={heading} aria-busy={busy}>
      <h3 id={heading}>{copy.title}</h3>
      <p>{copy.hint}</p>
      <div className="profile-backup-actions">
        <button type="button" disabled={busy} onClick={exportBackup}><Download size={16} aria-hidden />{copy.export}</button>
        <button type="button" disabled={busy} onClick={() => input.current?.click()}><Upload size={16} aria-hidden />{copy.import}</button>
        <input ref={input} hidden type="file" accept=".json,application/json" onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = "";
          if (file) void importBackup(file);
        }} />
      </div>
      <div className="profile-backup-status" role="status" data-error={status?.error}>{status?.text}</div>
    </section>
  );
}
