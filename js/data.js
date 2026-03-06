/* ========================================
   data.js — 数据管理模块（游戏记录存取）
   ======================================== */

const DataManager = (() => {
    const RECORDS_PREFIX = 'snake_records_';

    /**
     * 获取用户游戏数据
     */
    function _getData(username) {
        const raw = localStorage.getItem(RECORDS_PREFIX + username);
        if (raw) {
            try { return JSON.parse(raw); }
            catch { /* fall through */ }
        }
        return {
            records: [],
            stats: { totalGames: 0, highScore: 0, totalScore: 0 }
        };
    }

    /**
     * 保存用户游戏数据
     */
    function _saveData(username, data) {
        localStorage.setItem(RECORDS_PREFIX + username, JSON.stringify(data));
    }

    /**
     * 保存一局游戏记录
     * @param {string} username
     * @param {object} record - { score, duration, foodEaten }
     * @returns {boolean} isNewHighScore
     */
    function saveGameRecord(username, record) {
        if (!username) return false;

        const data = _getData(username);
        const entry = {
            id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
            score: record.score || 0,
            duration: record.duration || 0,
            foodEaten: record.foodEaten || 0,
            date: new Date().toISOString()
        };

        data.records.unshift(entry); // newest first

        // Keep max 50 records
        if (data.records.length > 50) {
            data.records = data.records.slice(0, 50);
        }

        // Update stats
        const isNewHighScore = entry.score > data.stats.highScore;
        data.stats.totalGames += 1;
        data.stats.totalScore += entry.score;
        if (isNewHighScore) {
            data.stats.highScore = entry.score;
        }

        _saveData(username, data);
        return isNewHighScore;
    }

    /**
     * 获取用户所有游戏记录
     */
    function getRecords(username) {
        return _getData(username).records;
    }

    /**
     * 获取统计数据
     */
    function getStats(username) {
        const data = _getData(username);
        const avg = data.stats.totalGames > 0
            ? Math.round(data.stats.totalScore / data.stats.totalGames)
            : 0;
        return {
            ...data.stats,
            avgScore: avg
        };
    }

    /**
     * 获取最高分
     */
    function getHighScore(username) {
        return _getData(username).stats.highScore;
    }

    return { saveGameRecord, getRecords, getStats, getHighScore };
})();
