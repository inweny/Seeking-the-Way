import { useState } from 'react';

const FORMATS = [
  { value: 'gb7714', label: 'GB/T 7714（中文参考文献格式）' },
  { value: 'bibtex', label: 'BibTeX（LaTeX）' },
  { value: 'ris', label: 'RIS（Zotero/EndNote）' },
  { value: 'plain', label: '完整信息（纯文本）' },
];

// 设置弹窗：自动引用复制模块的开关、格式、提示方式
export default function SettingsModal({ settings, onUpdate, onClose }) {
  const [draft, setDraft] = useState({ ...settings });

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3 className="modal-title">⚙️ 设置</h3>

        <div className="setting-group">
          <label className="filter checkbox">
            <input
              type="checkbox"
              checked={draft.enabled}
              onChange={(e) => setDraft((d) => ({ ...d, enabled: e.target.checked }))}
            />
            点开文献时自动复制引用信息
          </label>
          <p className="setting-hint">点击论文标题 / 免费全文 / DOI 链接时，自动把引用信息复制到剪贴板。</p>
        </div>

        <div className="setting-group">
          <div className="setting-label">复制格式</div>
          {FORMATS.map((f) => (
            <label key={f.value} className="filter radio">
              <input
                type="radio"
                name="cite-format"
                checked={draft.format === f.value}
                onChange={() => setDraft((d) => ({ ...d, format: f.value }))}
              />
              {f.label}
            </label>
          ))}
        </div>

        <div className="setting-group">
          <div className="setting-label">复制后提示</div>
          <label className="filter radio">
            <input
              type="radio"
              name="hint-mode"
              checked={draft.hint}
              onChange={() => setDraft((d) => ({ ...d, hint: true }))}
            />
            每次复制都弹窗提示
          </label>
          <label className="filter radio">
            <input
              type="radio"
              name="hint-mode"
              checked={!draft.hint}
              onChange={() => setDraft((d) => ({ ...d, hint: false }))}
            />
            不再提示（静默复制）
          </label>
        </div>

        <div className="modal-actions">
          <button className="btn" onClick={onClose}>取消</button>
          <button
            className="btn btn-primary"
            onClick={() => {
              onUpdate(draft);
              onClose();
            }}
          >
            保存
          </button>
        </div>
      </div>
    </div>
  );
}
