/* ========================================
   ui.js — UI 工具函数（Toast、动画、DOM）
   ======================================== */

const UI = (() => {
    /**
     * 显示 Toast 通知
     * @param {string} message - 通知内容
     * @param {'success'|'error'|'warning'|'info'} type - 通知类型
     * @param {number} duration - 持续时间(ms)
     */
    function toast(message, type = 'info', duration = 3000) {
        const container = document.getElementById('toast-container');
        const el = document.createElement('div');
        el.className = `toast toast-${type}`;
        el.textContent = message;
        el.style.animationDelay = `0s, ${(duration - 350) / 1000}s`;
        container.appendChild(el);

        setTimeout(() => {
            if (el.parentNode) el.parentNode.removeChild(el);
        }, duration);
    }

    /**
     * 切换视图
     * @param {string} viewId - 目标视图的 id
     */
    function switchView(viewId) {
        document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
        const target = document.getElementById(viewId);
        if (target) {
            target.classList.add('active');
        }
    }

    /**
     * 给元素添加弹跳动画
     */
    function bounce(element) {
        element.classList.remove('score-bounce');
        void element.offsetWidth; // trigger reflow
        element.classList.add('score-bounce');
    }

    /**
     * 给元素添加抖动动画
     */
    function shake(element) {
        element.classList.remove('shake');
        void element.offsetWidth;
        element.classList.add('shake');
    }

    /**
     * 格式化日期时间
     * @param {string} isoString - ISO 时间字符串
     * @returns {string}
     */
    function formatDate(isoString) {
        if (!isoString) return '—';
        const d = new Date(isoString);
        const pad = n => String(n).padStart(2, '0');
        return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
    }

    /**
     * 格式化游戏时长
     * @param {number} seconds - 秒数
     * @returns {string}
     */
    function formatDuration(seconds) {
        const m = Math.floor(seconds / 60);
        const s = seconds % 60;
        return m > 0 ? `${m}分${s}秒` : `${s}秒`;
    }

    return { toast, switchView, bounce, shake, formatDate, formatDuration };
})();
