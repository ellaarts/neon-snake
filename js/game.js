/* ========================================
   game.js — 贪吃蛇游戏引擎
   ======================================== */

const Game = (() => {
    // ---- Canvas & Config ----
    let canvas, ctx;
    const GRID_SIZE = 20; // 每个格子的像素
    let GRID_COUNT;       // 网格数量

    // ---- Speed Presets (ms per tick) ----
    const SPEED = {
        easy: { base: 180, min: 100 },
        normal: { base: 130, min: 60 },
        hard: { base: 80, min: 35 }
    };

    // ---- Game State ----
    let state = 'ready'; // ready | playing | paused | gameover
    let snake = [];
    let food = null;
    let direction = 'right';
    let nextDirection = 'right';
    let score = 0;
    let foodEaten = 0;
    let gameLoopTimer = null;
    let currentSpeed = SPEED.normal.base;
    let difficulty = 'normal';
    let startTime = 0;
    let particles = [];

    // ---- Callbacks ----
    let onScoreChange = null;
    let onGameOver = null;
    let onGameStart = null;
    let onGamePause = null;
    let onGameResume = null;

    /**
     * 初始化游戏
     */
    function init(canvasId, callbacks = {}) {
        canvas = document.getElementById(canvasId);
        ctx = canvas.getContext('2d');
        GRID_COUNT = canvas.width / GRID_SIZE;

        onScoreChange = callbacks.onScoreChange || null;
        onGameOver = callbacks.onGameOver || null;
        onGameStart = callbacks.onGameStart || null;
        onGamePause = callbacks.onGamePause || null;
        onGameResume = callbacks.onGameResume || null;

        // 键盘控制
        document.addEventListener('keydown', handleKeyDown);

        // 移动端方向按钮
        document.querySelectorAll('.dir-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const dir = btn.dataset.dir;
                if (dir) setDirection(dir);
            });
        });

        // 初始绘制
        drawGrid();
    }

    /**
     * 键盘事件处理
     */
    function handleKeyDown(e) {
        const key = e.key.toLowerCase();

        // Direction keys
        const dirMap = {
            'arrowup': 'up', 'arrowdown': 'down', 'arrowleft': 'left', 'arrowright': 'right',
            'w': 'up', 's': 'down', 'a': 'left', 'd': 'right'
        };

        if (dirMap[key]) {
            e.preventDefault();
            if (state === 'playing') {
                setDirection(dirMap[key]);
            }
        }

        // Space / P for pause / start
        if (key === ' ' || key === 'p') {
            e.preventDefault();
            if (state === 'ready' || state === 'gameover') {
                start();
            } else if (state === 'playing') {
                pause();
            } else if (state === 'paused') {
                resume();
            }
        }
    }

    /**
     * 设置方向（防止 180° 掉头）
     */
    function setDirection(dir) {
        const opposites = { up: 'down', down: 'up', left: 'right', right: 'left' };
        if (dir !== opposites[direction]) {
            nextDirection = dir;
        }
    }

    /**
     * 设置难度
     */
    function setDifficulty(diff) {
        if (SPEED[diff]) {
            difficulty = diff;
        }
    }

    /**
     * 开始游戏
     */
    function start() {
        // Reset state
        snake = [
            { x: 5, y: Math.floor(GRID_COUNT / 2) },
            { x: 4, y: Math.floor(GRID_COUNT / 2) },
            { x: 3, y: Math.floor(GRID_COUNT / 2) }
        ];
        direction = 'right';
        nextDirection = 'right';
        score = 0;
        foodEaten = 0;
        particles = [];
        currentSpeed = SPEED[difficulty].base;
        startTime = Date.now();

        spawnFood();
        state = 'playing';

        if (onScoreChange) onScoreChange(score);

        // Start game loop
        clearInterval(gameLoopTimer);
        gameLoopTimer = setInterval(tick, currentSpeed);

        if (onGameStart) onGameStart();
    }

    /**
     * 暂停
     */
    function pause() {
        if (state !== 'playing') return;
        state = 'paused';
        clearInterval(gameLoopTimer);
        if (onGamePause) onGamePause();
    }

    /**
     * 恢复
     */
    function resume() {
        if (state !== 'paused') return;
        state = 'playing';
        gameLoopTimer = setInterval(tick, currentSpeed);
        if (onGameResume) onGameResume();
    }

    /**
     * 获取当前状态
     */
    function getState() {
        return state;
    }

    /**
     * 生成食物
     */
    function spawnFood() {
        let pos;
        do {
            pos = {
                x: Math.floor(Math.random() * GRID_COUNT),
                y: Math.floor(Math.random() * GRID_COUNT)
            };
        } while (snake.some(s => s.x === pos.x && s.y === pos.y));
        food = pos;
    }

    /**
     * 游戏主循环（每个 tick）
     */
    function tick() {
        if (state !== 'playing') return;

        direction = nextDirection;

        // 计算新头部位置
        const head = { ...snake[0] };
        switch (direction) {
            case 'up': head.y -= 1; break;
            case 'down': head.y += 1; break;
            case 'left': head.x -= 1; break;
            case 'right': head.x += 1; break;
        }

        // 碰撞检测 - 墙壁
        if (head.x < 0 || head.x >= GRID_COUNT || head.y < 0 || head.y >= GRID_COUNT) {
            return gameOver();
        }

        // 碰撞检测 - 自身
        if (snake.some(s => s.x === head.x && s.y === head.y)) {
            return gameOver();
        }

        // 移动蛇
        snake.unshift(head);

        // 吃到食物
        if (food && head.x === food.x && head.y === food.y) {
            score += 10;
            foodEaten += 1;
            if (onScoreChange) onScoreChange(score);

            // 生成粒子效果
            createParticles(food.x * GRID_SIZE + GRID_SIZE / 2, food.y * GRID_SIZE + GRID_SIZE / 2);

            spawnFood();

            // 每吃 5 个食物加速
            if (foodEaten % 5 === 0) {
                const minSpeed = SPEED[difficulty].min;
                currentSpeed = Math.max(currentSpeed - 12, minSpeed);
                clearInterval(gameLoopTimer);
                gameLoopTimer = setInterval(tick, currentSpeed);
            }
        } else {
            snake.pop(); // 没吃到食物就去掉尾巴
        }

        // 渲染
        render();
    }

    /**
     * 游戏结束
     */
    function gameOver() {
        state = 'gameover';
        clearInterval(gameLoopTimer);

        const duration = Math.round((Date.now() - startTime) / 1000);

        // 画面抖动
        const wrapper = canvas.closest('.canvas-wrapper');
        if (wrapper) {
            wrapper.classList.add('shake');
            setTimeout(() => wrapper.classList.remove('shake'), 500);
        }

        // 最终渲染（红色闪烁效果）
        render(true);

        if (onGameOver) {
            onGameOver({ score, foodEaten, duration });
        }
    }

    /**
     * 创建粒子效果
     */
    function createParticles(x, y) {
        const colors = ['#22d3ee', '#06b6d4', '#e879f9', '#d946ef', '#10b981'];
        for (let i = 0; i < 12; i++) {
            particles.push({
                x, y,
                vx: (Math.random() - 0.5) * 6,
                vy: (Math.random() - 0.5) * 6,
                life: 1,
                decay: 0.02 + Math.random() * 0.03,
                size: 2 + Math.random() * 3,
                color: colors[Math.floor(Math.random() * colors.length)]
            });
        }
    }

    /**
     * 更新粒子
     */
    function updateParticles() {
        for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles[i];
            p.x += p.vx;
            p.y += p.vy;
            p.life -= p.decay;
            p.vx *= 0.96;
            p.vy *= 0.96;
            if (p.life <= 0) {
                particles.splice(i, 1);
            }
        }
    }

    /**
     * 绘制粒子
     */
    function drawParticles() {
        particles.forEach(p => {
            ctx.save();
            ctx.globalAlpha = p.life;
            ctx.fillStyle = p.color;
            ctx.shadowColor = p.color;
            ctx.shadowBlur = 8;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        });
    }

    /**
     * 绘制网格背景
     */
    function drawGrid() {
        ctx.fillStyle = '#0a0f1e';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
        ctx.lineWidth = 0.5;
        for (let i = 0; i <= GRID_COUNT; i++) {
            ctx.beginPath();
            ctx.moveTo(i * GRID_SIZE, 0);
            ctx.lineTo(i * GRID_SIZE, canvas.height);
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(0, i * GRID_SIZE);
            ctx.lineTo(canvas.width, i * GRID_SIZE);
            ctx.stroke();
        }
    }

    /**
     * 绘制蛇
     */
    function drawSnake(isGameOver) {
        const len = snake.length;
        // 先画身体（从尾到头），这样头部会覆盖在身体之上
        for (let i = len - 1; i >= 1; i--) {
            const seg = snake[i];
            const t = len > 1 ? i / (len - 1) : 0;
            const r = Math.round(6 + (233 - 6) * t);
            const g = Math.round(182 + (121 - 182) * t);
            const b = Math.round(212 + (249 - 212) * t);
            const color = `rgb(${r}, ${g}, ${b})`;

            const x = seg.x * GRID_SIZE;
            const y = seg.y * GRID_SIZE;
            const padding = 1;

            ctx.fillStyle = isGameOver ? '#f43f5e' : color;
            ctx.shadowColor = isGameOver ? '#f43f5e' : color;
            ctx.shadowBlur = 5;

            const size = GRID_SIZE - padding * 2;
            roundRect(ctx, x + padding, y + padding, size, size, 3);
            ctx.fill();
            ctx.shadowBlur = 0;
        }

        // 画卡通蛇头
        if (len > 0) {
            drawCartoonHead(snake[0], direction, isGameOver);
        }
    }

    /**
     * 绘制卡通蛇头
     */
    function drawCartoonHead(head, dir, isGameOver) {
        const cx = head.x * GRID_SIZE + GRID_SIZE / 2;
        const cy = head.y * GRID_SIZE + GRID_SIZE / 2;
        const headSize = GRID_SIZE * 0.7;

        ctx.save();

        // 旋转画布使蛇头朝向正确方向
        ctx.translate(cx, cy);
        let angle = 0;
        switch (dir) {
            case 'right': angle = 0; break;
            case 'down': angle = Math.PI / 2; break;
            case 'left': angle = Math.PI; break;
            case 'up': angle = -Math.PI / 2; break;
        }
        ctx.rotate(angle);

        // 蛇头主体 — 稍微拉长的椭圆形
        const headColor = isGameOver ? '#f43f5e' : '#22d3ee';
        const headColorDark = isGameOver ? '#be123c' : '#0891b2';
        const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, headSize);
        grad.addColorStop(0, headColor);
        grad.addColorStop(1, headColorDark);

        ctx.fillStyle = grad;
        ctx.shadowColor = headColor;
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.ellipse(2, 0, headSize * 1.05, headSize * 0.9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        // 蛇鳞花纹 — 两条浅色弧线
        ctx.strokeStyle = 'rgba(255,255,255,0.15)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(-1, -3, 5, 0.3, 1.8);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(-1, 3, 5, -1.8, -0.3);
        ctx.stroke();

        // 眼睛 — 白色眼白 + 黑色瞳孔 + 高光
        const eyeOffX = 3;
        const eyeOffY = 5;
        const eyeR = 3.5;
        const pupilR = 2;
        const highlightR = 1;

        [-1, 1].forEach(sign => {
            const ex = eyeOffX;
            const ey = sign * eyeOffY;

            // 眼白
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.arc(ex, ey, eyeR, 0, Math.PI * 2);
            ctx.fill();

            // 瞳孔（稍微靠前方）
            ctx.fillStyle = '#0a0f1e';
            ctx.beginPath();
            ctx.arc(ex + 1, ey, pupilR, 0, Math.PI * 2);
            ctx.fill();

            // 高光
            ctx.fillStyle = 'rgba(255,255,255,0.85)';
            ctx.beginPath();
            ctx.arc(ex + 2, ey - 1 * sign, highlightR, 0, Math.PI * 2);
            ctx.fill();
        });

        // 鼻孔 — 两个小点
        ctx.fillStyle = headColorDark;
        [-1, 1].forEach(sign => {
            ctx.beginPath();
            ctx.arc(headSize * 0.72, sign * 2, 1, 0, Math.PI * 2);
            ctx.fill();
        });

        // 舌头 — 红色分叉
        if (!isGameOver) {
            const tongueWag = Math.sin(Date.now() / 120) * 1.5;
            ctx.strokeStyle = '#f43f5e';
            ctx.lineWidth = 1.5;
            ctx.lineCap = 'round';

            // 舌头主干
            ctx.beginPath();
            ctx.moveTo(headSize * 0.9, tongueWag * 0.5);
            ctx.lineTo(headSize * 1.3, tongueWag);
            ctx.stroke();

            // 分叉上
            ctx.beginPath();
            ctx.moveTo(headSize * 1.3, tongueWag);
            ctx.lineTo(headSize * 1.55, tongueWag - 2.5);
            ctx.stroke();

            // 分叉下
            ctx.beginPath();
            ctx.moveTo(headSize * 1.3, tongueWag);
            ctx.lineTo(headSize * 1.55, tongueWag + 2.5);
            ctx.stroke();
        }

        // 可爱腮红
        if (!isGameOver) {
            ctx.fillStyle = 'rgba(244, 63, 94, 0.18)';
            [-1, 1].forEach(sign => {
                ctx.beginPath();
                ctx.ellipse(-2, sign * 7.5, 3, 2, 0, 0, Math.PI * 2);
                ctx.fill();
            });
        }

        ctx.restore();
    }

    /**
     * 绘制食物（苹果）
     */
    function drawFood() {
        if (!food) return;

        const cx = food.x * GRID_SIZE + GRID_SIZE / 2;
        const cy = food.y * GRID_SIZE + GRID_SIZE / 2;
        const pulse = 1 + Math.sin(Date.now() / 300) * 0.06;
        const r = (GRID_SIZE / 2 - 1) * pulse;

        ctx.save();

        // 苹果身体发光
        ctx.shadowColor = '#f43f5e';
        ctx.shadowBlur = 12;

        // 苹果主体 — 渐变红色椭圆
        const appleGrad = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.2, r * 0.15, cx, cy, r);
        appleGrad.addColorStop(0, '#ff6b7a');
        appleGrad.addColorStop(0.6, '#e11d48');
        appleGrad.addColorStop(1, '#9f1239');
        ctx.fillStyle = appleGrad;

        // 绘制苹果形状 — 用两个重叠的圆弧模拟苹果的双瓣
        ctx.beginPath();
        ctx.arc(cx - r * 0.25, cy + r * 0.1, r * 0.82, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(cx + r * 0.25, cy + r * 0.1, r * 0.82, 0, Math.PI * 2);
        ctx.fill();

        ctx.shadowBlur = 0;

        // 苹果底部小凹陷
        ctx.fillStyle = '#9f1239';
        ctx.beginPath();
        ctx.ellipse(cx, cy + r * 0.85, r * 0.22, r * 0.1, 0, 0, Math.PI * 2);
        ctx.fill();

        // 茎 — 棕色曲线
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 1.8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx, cy - r * 0.55);
        ctx.quadraticCurveTo(cx + r * 0.15, cy - r * 1.1, cx + r * 0.05, cy - r * 1.2);
        ctx.stroke();

        // 叶子 — 绿色小叶片
        ctx.fillStyle = '#22c55e';
        ctx.beginPath();
        ctx.ellipse(cx + r * 0.35, cy - r * 0.85, r * 0.4, r * 0.18, 0.5, 0, Math.PI * 2);
        ctx.fill();

        // 叶脉
        ctx.strokeStyle = '#15803d';
        ctx.lineWidth = 0.6;
        ctx.beginPath();
        ctx.moveTo(cx + r * 0.15, cy - r * 0.8);
        ctx.lineTo(cx + r * 0.5, cy - r * 0.9);
        ctx.stroke();

        // 高光 — 白色弧形反光
        ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.beginPath();
        ctx.ellipse(cx - r * 0.3, cy - r * 0.15, r * 0.22, r * 0.35, -0.3, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }

    /**
     * 圆角矩形辅助函数
     */
    function roundRect(ctx, x, y, w, h, r) {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.lineTo(x + w - r, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + r);
        ctx.lineTo(x + w, y + h - r);
        ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        ctx.lineTo(x + r, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - r);
        ctx.lineTo(x, y + r);
        ctx.quadraticCurveTo(x, y, x + r, y);
        ctx.closePath();
    }

    /**
     * 主渲染函数
     */
    function render(isGameOver = false) {
        drawGrid();
        updateParticles();
        drawFood();
        drawSnake(isGameOver);
        drawParticles();

        // 如果有粒子还在运动，继续渲染
        if (particles.length > 0 && state !== 'playing') {
            requestAnimationFrame(() => {
                updateParticles();
                drawGrid();
                drawFood();
                drawSnake(isGameOver);
                drawParticles();
            });
        }
    }

    /**
     * 清理（切换页面时）
     */
    function destroy() {
        clearInterval(gameLoopTimer);
        state = 'ready';
        particles = [];
    }

    return {
        init, start, pause, resume, getState, setDifficulty, destroy
    };
})();
