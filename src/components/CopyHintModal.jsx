// 复制提示弹窗：告知用户引用信息已复制到剪贴板，可勾选"不再提示"
import { useState } from 'react';

export default function CopyHintModal({ text, formatLabel, onClose, onNeverHint }) {
  const [never, setNever] = useState(false);
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3 className="modal-title">✅ 已复制引用信息</h3>
        <p className="modal-sub">已将该文献的引用信息（{formatLabel}）复制到剪贴板，可直接粘贴到文章中：</p>
        <pre className="modal-cite">{text}</pre>
        <div className="modal-actions">
          <label className="filter checkbox">
            <input
              type="checkbox"
              checked={never}
              onChange={(e) => setNever(e.target.checked)}
            />
            不再提示
          </label>
          <button
            className="btn btn-primary"
            onClick={() => {
              if (never) onNeverHint();
              onClose();
            }}
          >
            知道了
          </button>
        </div>
      </div>
    </div>
  );
}
