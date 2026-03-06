/* ========================================
   auth.js — 用户认证模块
   ======================================== */

const Auth = (() => {
    const USERS_KEY = 'snake_users';
    const SESSION_KEY = 'snake_session';

    /**
     * 获取所有用户数据
     */
    function _getUsers() {
        const raw = localStorage.getItem(USERS_KEY);
        if (raw) {
            try { return JSON.parse(raw); }
            catch { /* fall through */ }
        }
        return {};
    }

    /**
     * 保存用户数据
     */
    function _saveUsers(users) {
        localStorage.setItem(USERS_KEY, JSON.stringify(users));
    }

    /**
     * 简单哈希（仅用于前端演示，非安全加密）
     */
    function _hash(str) {
        let hash = 0;
        for (let i = 0; i < str.length; i++) {
            const char = str.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash; // Convert to 32-bit integer
        }
        return 'h_' + Math.abs(hash).toString(36);
    }

    /**
     * 注册新用户
     * @returns {{ success: boolean, message: string }}
     */
    function register(username, password) {
        username = (username || '').trim();
        password = (password || '').trim();

        if (!username || !password) {
            return { success: false, message: '用户名和密码不能为空' };
        }
        if (username.length < 2 || username.length > 16) {
            return { success: false, message: '用户名需要 2-16 个字符' };
        }
        if (password.length < 3) {
            return { success: false, message: '密码至少需要 3 个字符' };
        }

        const users = _getUsers();
        if (users[username]) {
            return { success: false, message: '用户名已被占用' };
        }

        const now = new Date().toISOString();
        users[username] = {
            password: _hash(password),
            createdAt: now,
            lastLoginAt: now
        };
        _saveUsers(users);

        // Auto login after register
        _setSession(username, false);

        return { success: true, message: '注册成功！' };
    }

    /**
     * 用户登录
     * @returns {{ success: boolean, message: string }}
     */
    function login(username, password) {
        username = (username || '').trim();
        password = (password || '').trim();

        if (!username || !password) {
            return { success: false, message: '请输入用户名和密码' };
        }

        const users = _getUsers();
        const user = users[username];
        if (!user) {
            return { success: false, message: '用户不存在' };
        }
        if (user.password !== _hash(password)) {
            return { success: false, message: '密码错误' };
        }

        // Update last login time
        user.lastLoginAt = new Date().toISOString();
        _saveUsers(users);

        _setSession(username, false);
        return { success: true, message: `欢迎回来，${username}！` };
    }

    /**
     * 游客模式登录
     */
    function loginAsGuest() {
        _setSession('__guest__', true);
    }

    /**
     * 退出登录
     */
    function logout() {
        sessionStorage.removeItem(SESSION_KEY);
    }

    /**
     * 设置会话
     */
    function _setSession(username, isGuest) {
        sessionStorage.setItem(SESSION_KEY, JSON.stringify({ username, isGuest }));
    }

    /**
     * 获取当前会话
     * @returns {{ username: string, isGuest: boolean } | null}
     */
    function getSession() {
        const raw = sessionStorage.getItem(SESSION_KEY);
        if (raw) {
            try { return JSON.parse(raw); }
            catch { /* fall through */ }
        }
        return null;
    }

    /**
     * 获取当前用户名（游客返回 '游客'）
     */
    function getCurrentUsername() {
        const session = getSession();
        if (!session) return null;
        return session.isGuest ? '游客' : session.username;
    }

    /**
     * 是否为游客模式
     */
    function isGuest() {
        const session = getSession();
        return session ? session.isGuest : false;
    }

    /**
     * 获取用户详细信息
     */
    function getUserInfo(username) {
        const users = _getUsers();
        return users[username] || null;
    }

    return {
        register, login, loginAsGuest, logout,
        getSession, getCurrentUsername, isGuest, getUserInfo
    };
})();
