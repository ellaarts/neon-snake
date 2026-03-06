/* ========================================
   app.js — 应用入口 & 视图路由
   ======================================== */

(function () {
    'use strict';

    // ========== DOM References ==========
    const $ = id => document.getElementById(id);

    // Auth view
    const viewAuth = $('view-auth');
    const tabLogin = $('tab-login');
    const tabRegister = $('tab-register');
    const formLogin = $('form-login');
    const formRegister = $('form-register');
    const btnLogin = $('btn-login');
    const btnRegister = $('btn-register');
    const btnGuest = $('btn-guest');

    // Game view
    const viewGame = $('view-game');
    const navUsername = $('nav-username');
    const guestBadge = $('guest-badge');
    const currentScoreEl = $('current-score');
    const bestScoreEl = $('best-score');
    const btnRecords = $('btn-records');
    const btnLogout = $('btn-logout');
    const gameOverlay = $('game-overlay');
    const overlayTitle = $('overlay-title');
    const overlayMsg = $('overlay-message');
    const overlayScoreDisplay = $('overlay-score-display');
    const finalScoreEl = $('final-score');
    const btnStart = $('btn-start');
    const btnPause = $('btn-pause');
    const speedSelect = $('speed-select');

    // Data view
    const viewData = $('view-data');
    const btnBackGame = $('btn-back-game');
    const dataUsername = $('data-username');
    const dataHighscore = $('data-highscore');
    const dataTotalGames = $('data-total-games');
    const dataAvgScore = $('data-avg-score');
    const dataCreated = $('data-created');
    const dataLastLogin = $('data-last-login');
    const recordsTbody = $('records-tbody');
    const noRecords = $('no-records');

    // ========== Auth Tab Switching ==========
    function switchAuthTab(tab) {
        if (tab === 'login') {
            tabLogin.classList.add('active');
            tabRegister.classList.remove('active');
            formLogin.classList.add('active');
            formRegister.classList.remove('active');
        } else {
            tabRegister.classList.add('active');
            tabLogin.classList.remove('active');
            formRegister.classList.add('active');
            formLogin.classList.remove('active');
        }
    }

    tabLogin.addEventListener('click', () => switchAuthTab('login'));
    tabRegister.addEventListener('click', () => switchAuthTab('register'));

    // ========== Login ==========
    formLogin.addEventListener('submit', (e) => {
        e.preventDefault();
        const username = $('login-username').value;
        const password = $('login-password').value;
        const result = Auth.login(username, password);

        if (result.success) {
            UI.toast(result.message, 'success');
            formLogin.reset();
            enterGame();
        } else {
            UI.toast(result.message, 'error');
        }
    });

    // ========== Register ==========
    formRegister.addEventListener('submit', (e) => {
        e.preventDefault();
        const username = $('reg-username').value;
        const password = $('reg-password').value;
        const confirm = $('reg-password-confirm').value;

        if (password !== confirm) {
            UI.toast('两次密码输入不一致', 'error');
            return;
        }

        const result = Auth.register(username, password);
        if (result.success) {
            UI.toast(result.message, 'success');
            formRegister.reset();
            enterGame();
        } else {
            UI.toast(result.message, 'error');
        }
    });

    // ========== Guest Mode ==========
    btnGuest.addEventListener('click', () => {
        Auth.loginAsGuest();
        UI.toast('欢迎体验！注册账号可保存游戏记录', 'info');
        enterGame();
    });

    // ========== Enter Game View ==========
    function enterGame() {
        const session = Auth.getSession();
        if (!session) return;

        // Update nav
        const displayName = Auth.getCurrentUsername();
        navUsername.textContent = displayName;

        if (session.isGuest) {
            guestBadge.style.display = 'inline';
            btnRecords.style.display = 'none';
            bestScoreEl.textContent = '0';
        } else {
            guestBadge.style.display = 'none';
            btnRecords.style.display = '';
            const highScore = DataManager.getHighScore(session.username);
            bestScoreEl.textContent = highScore;
        }

        currentScoreEl.textContent = '0';

        // Show overlay
        showOverlay('准备开始', '按空格键或点击下方按钮开始游戏', false);

        // Switch view
        UI.switchView('view-game');

        // Init game
        Game.init('game-canvas', {
            onScoreChange: handleScoreChange,
            onGameOver: handleGameOver,
            onGameStart: handleGameStart,
            onGamePause: handleGamePause,
            onGameResume: handleGameResume
        });
    }

    // ========== Overlay Helpers ==========
    function showOverlay(title, message, showScore, scoreValue) {
        overlayTitle.textContent = title;
        overlayMsg.textContent = message;
        overlayScoreDisplay.style.display = showScore ? 'block' : 'none';
        if (showScore) finalScoreEl.textContent = scoreValue;
        btnStart.textContent = showScore ? '再来一局' : '开始游戏';
        gameOverlay.classList.remove('hidden');
        btnPause.disabled = true;
    }

    function hideOverlay() {
        gameOverlay.classList.add('hidden');
        btnPause.disabled = false;
    }

    // ========== Game Callbacks ==========
    function handleScoreChange(score) {
        currentScoreEl.textContent = score;
        UI.bounce(currentScoreEl);
    }

    function handleGameOver(result) {
        const session = Auth.getSession();
        let isNewHighScore = false;
        let message = '继续努力吧！';

        // Save record (non-guest only)
        if (session && !session.isGuest) {
            isNewHighScore = DataManager.saveGameRecord(session.username, result);
            const highScore = DataManager.getHighScore(session.username);
            bestScoreEl.textContent = highScore;

            if (isNewHighScore) {
                UI.bounce(bestScoreEl);
            }
        }

        if (isNewHighScore) {
            message = '🎉 新纪录！恭喜你！';
        } else if (result.score === 0) {
            message = '别灰心，再试一次！';
        } else if (result.score >= 100) {
            message = '太棒了！挑战更高分！';
        }

        showOverlay(
            isNewHighScore ? '🏆 新纪录!' : '💀 Game Over',
            message,
            true,
            result.score
        );

        if (isNewHighScore) {
            overlayTitle.classList.add('celebrate');
            setTimeout(() => overlayTitle.classList.remove('celebrate'), 600);
        }
    }

    // ========== Game State Callbacks ==========
    function handleGameStart() {
        hideOverlay();
        btnPause.textContent = '⏸️ 暂停';
    }

    function handleGamePause() {
        btnPause.textContent = '▶️ 继续';
        showOverlay('⏸️ 暂停中', '按空格键或点击继续', false);
        btnStart.textContent = '继续游戏';
    }

    function handleGameResume() {
        hideOverlay();
        btnPause.textContent = '⏸️ 暂停';
    }

    // ========== Game Controls ==========
    btnStart.addEventListener('click', () => {
        Game.setDifficulty(speedSelect.value);
        const gameState = Game.getState();
        if (gameState === 'paused') {
            Game.resume();
        } else {
            Game.start();
        }
    });

    btnPause.addEventListener('click', () => {
        const gameState = Game.getState();
        if (gameState === 'playing') {
            Game.pause();
        } else if (gameState === 'paused') {
            Game.resume();
        }
    });

    speedSelect.addEventListener('change', () => {
        Game.setDifficulty(speedSelect.value);
    });

    // ========== Records / Data View ==========
    btnRecords.addEventListener('click', () => {
        if (Auth.isGuest()) {
            UI.toast('游客模式不支持查看记录，请注册账号', 'warning');
            return;
        }
        showDataView();
    });

    function showDataView() {
        const session = Auth.getSession();
        if (!session || session.isGuest) return;

        Game.destroy();

        const username = session.username;
        const userInfo = Auth.getUserInfo(username);
        const stats = DataManager.getStats(username);
        const records = DataManager.getRecords(username);

        // Fill user info
        dataUsername.textContent = username;
        dataHighscore.textContent = stats.highScore;
        dataTotalGames.textContent = stats.totalGames;
        dataAvgScore.textContent = stats.avgScore;
        dataCreated.textContent = userInfo ? UI.formatDate(userInfo.createdAt) : '—';
        dataLastLogin.textContent = userInfo ? UI.formatDate(userInfo.lastLoginAt) : '—';

        // Fill records table
        recordsTbody.innerHTML = '';
        if (records.length === 0) {
            noRecords.style.display = 'block';
        } else {
            noRecords.style.display = 'none';
            records.forEach((rec, i) => {
                const tr = document.createElement('tr');
                tr.innerHTML = `
          <td>${i + 1}</td>
          <td style="color: var(--cyan-400); font-weight: 600;">${rec.score}</td>
          <td>${rec.foodEaten}</td>
          <td>${UI.formatDuration(rec.duration)}</td>
          <td>${UI.formatDate(rec.date)}</td>
        `;
                recordsTbody.appendChild(tr);
            });
        }

        UI.switchView('view-data');
    }

    btnBackGame.addEventListener('click', () => {
        enterGame();
    });

    // ========== Logout ==========
    btnLogout.addEventListener('click', () => {
        Game.destroy();
        Auth.logout();
        UI.toast('已退出登录', 'info');
        UI.switchView('view-auth');
    });

    // ========== App Init ==========
    function initApp() {
        // Check existing session
        const session = Auth.getSession();
        if (session) {
            enterGame();
        } else {
            UI.switchView('view-auth');
        }
    }

    // Run on load
    initApp();
})();
