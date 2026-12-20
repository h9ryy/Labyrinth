// =======================================================
// УПРАВЛЕНИЕ УРОВНЯМИ И ИГРОВОЙ ПРОЦЕСС DUNGEONS & GEMS
// =======================================================

// 1. DOM Элементы
const canvas = document.getElementById('viewCanvas');
const ctx = canvas.getContext('2d');
const gemCountEl = document.getElementById('gemCount');
const portalHintEl = document.getElementById('portalHint');
const levelHintEl = document.getElementById('levelHint');
const hudChapterBarEl = document.getElementById('hudChapterBar');
const modalChapterProgressEl = document.getElementById('modalChapterProgress');
const timerValEl = document.getElementById('timerVal');
const levelTitleEl = document.getElementById('levelTitle');
const soundBtn = document.getElementById('soundBtn');
const restartBtn = document.getElementById('restartBtn');
const levelsBtn = document.getElementById('levelsBtn');
const levelsModal = document.getElementById('levels-modal');
const closeLevelsBtn = document.getElementById('closeLevelsBtn');
const levelsGrid = document.getElementById('levelsGrid');
const levelsProgressText = document.getElementById('levelsProgressText');
const settingsBtn = document.getElementById('settingsBtn');
const settingsModal = document.getElementById('settings-modal');
const closeSettingsBtn = document.getElementById('closeSettingsBtn');
const settingsSoundBtn = document.getElementById('settingsSoundBtn');
const resetProgressBtn = document.getElementById('resetProgressBtn');
const victoryModal = document.getElementById('victory-modal');
const nextLevelBtn = document.getElementById('nextLevelBtn');
const controlsHintEl = document.querySelector('.controls-hint');
const caughtModal = document.getElementById('caught-modal');
const continueInvisBtn = document.getElementById('continueInvisBtn');
const restartFromCaughtBtn = document.getElementById('restartFromCaughtBtn');

// 3. Размеры экрана и Canvas
let W = window.innerWidth;
let H = window.innerHeight;

function resizeCanvas() {
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = W * window.devicePixelRatio;
    canvas.height = H * window.devicePixelRatio;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

const CELL_SIZE = 64;
const WALL_DEPTH = 12;

// 4. Состояние игры
let currentLevelIndex = 0;
const initialProgress = window.YandexManager ? window.YandexManager.getLocalProgress() : { unlockedLevel: 0, cleanLevels: [] };
const UNLOCK_ALL_LEVELS_FOR_TEST = true; // Временно для теста: открыты все уровни (перед релизом поставить false)
let unlockedLevel = UNLOCK_ALL_LEVELS_FOR_TEST
    ? window.LEVELS.length - 1
    : Math.min(initialProgress.unlockedLevel, window.LEVELS.length - 1);
const cleanLevelsSet = new Set(initialProgress.cleanLevels);
let wasCaughtThisLevel = false;
let levelHintTimer = null;
let wasPausedBeforeLevels = false;
let isGamePaused = false;
let isAdvActive = false;
let levelSeconds = 0;
let timerTimer = null;

// Игрок
const player = {
    x: 1.5,
    y: 1.5,
    radius: 0.28,
    speed: 4.4,
    bounce: 0,
    angle: 0,
    gemsCollected: 0,
    stepTimer: 0
};

// Камера
const camera = {
    x: 0,
    y: 0
};

// Портал
const portal = {
    x: 0,
    y: 0,
    active: false,
    angle: 0
};

// Кристаллы, ключи, двери и частицы
let currentGems = [];
let currentKeys = [];
let currentDoors = [];
let currentSpikes = [];
let currentStatues = [];
let currentTeleports = [];
let currentOrbs = []; // Сферы Тени (подбираемый бонус невидимости), не более 1 на уровень
let currentPlates = [];
let currentBarriers = [];
let levelFogOfWar = false;
let teleportCooldown = 0;      // (устарело, не используется)
let portalReveal = null;        // эффект открытия портала {t}
let idleHint = { idle: 0, show: 0, sig: '' }; // стрелка-подсказка при долгом бездействии
const TELEPORT_RECHARGE = 5;    // перезарядка пары телепортов после использования, сек

// --- ЩИТ И СФЕРА ТЕНИ ---
const ORB_INVIS_TIME = 3.5;       // длительность невидимости от Сферы Тени, сек
const STATUE_BLIND_DIST = 0.6;    // «слепая зона» статуи вокруг пьедестала: клетку самой статуи можно пересекать без риска
const SHIELD_GRACE_TIME = 2.0;    // неуязвимость после поломки щита, сек
const FREE_SHIELD_LEVELS = 3;      // уровни 1–3: щит выдаётся бесплатно (мягкий старт)
const GEM_CUE_LEVELS = 2;          // уровни 1–2: яркая подсказка, дорожка и стрелка к ближайшему кристаллу
const HINT_ARROW_LEVELS = 10;      // ненавязчивая стрелка-подсказка только на уровнях 1–10
const SHIELD_FROM_LEVEL_INDEX = Infinity; // авто-щита на поздних уровнях нет; щит на любом уровне можно включить флагом shield: true в данных уровня
let shieldActive = false;         // щит цел и ждёт удара
let shieldEnabled = false;        // на этом уровне вообще есть щит
let shieldGrace = 0;              // оставшиеся секунды неуязвимости после поломки щита
let mechanicTime = 0;
let particles = [];

const KEY_COLORS = {
    gold: { main: '#fbbf24', glow: '#f59e0b', dark: '#92400e', name: 'Золотой' },
    ruby: { main: '#f43f5e', glow: '#e11d48', dark: '#881337', name: 'Рубиновый' },
    sapphire: { main: '#38bdf8', glow: '#0284c7', dark: '#0c4a6e', name: 'Сапфировый' }
};

// --- ОХРАННИКИ ---
let guards = [];

// --- НЕВИДИМОСТЬ ---
let playerInvisible = false;
let invisibilityTimer = 0;
let invisibilityMax = 5.0; // полная длительность текущей невидимости (для шкалы)

// --- СОСТОЯНИЕ ПОИМКИ ---
let caughtModalShown = false;
let rewardUsedThisLevel = false;

// =======================================================
// ЧИСТЫЙ МЕНЕДЖЕР УРОВНЕЙ
// =======================================================

function buildChapterStepsHtml(chapterIdx, activeLevelIdx, markActiveDone = false) {
    const startIdx = chapterIdx * 5;
    const endIdx = Math.min(startIdx + 5, window.LEVELS.length);
    let stepsHtml = '<div class="chapter-steps">';
    for (let i = startIdx; i < endIdx; i++) {
        let cls = 'chapter-step';
        if (i < unlockedLevel || (markActiveDone && i === activeLevelIdx)) {
            cls += ' done';
        }
        stepsHtml += `<span class="${cls}"></span>`;
    }
    stepsHtml += '</div>';
    return stepsHtml;
}

function updateHudChapterBar() {
    if (!hudChapterBarEl) return;
    const chapters = window.CHAPTERS || [];
    const chapterIdx = Math.floor(currentLevelIndex / 5);
    const startIdx = chapterIdx * 5;
    const endIdx = Math.min(startIdx + 5, window.LEVELS.length);
    let doneCount = 0;
    for (let i = startIdx; i < endIdx; i++) {
        if (i < unlockedLevel) doneCount++;
    }
    const curChapter = chapters[chapterIdx] || { name: `Глава ${chapterIdx + 1}` };
    const stepsHtml = buildChapterStepsHtml(chapterIdx, currentLevelIndex, false);
    hudChapterBarEl.innerHTML = `<span class="chapter-hud-label">Глава ${chapterIdx + 1}: ${curChapter.name}</span>${stepsHtml}<span class="chapter-count">${doneCount}/${endIdx - startIdx}</span>`;
}

function setupLevel(index) {
    currentLevelIndex = index;
    const levelData = window.LEVELS[currentLevelIndex];

    // Название уровня и центральная шкала главы
    if (levelTitleEl) {
        levelTitleEl.textContent = `🏰 ${levelData.name}`;
    }
    updateHudChapterBar();

    // Подсказка управления (только на 1-м уровне)
    if (controlsHintEl) {
        if (currentLevelIndex === 0) {
            controlsHintEl.style.display = 'block';
            controlsHintEl.classList.remove('fade-out');
        } else {
            controlsHintEl.classList.add('fade-out');
            setTimeout(() => {
                if (currentLevelIndex !== 0) controlsHintEl.style.display = 'none';
            }, 600);
        }
    }

    // Однострочная подсказка уровня (если задана)
    if (levelHintTimer) {
        clearTimeout(levelHintTimer);
        levelHintTimer = null;
    }
    if (levelHintEl) {
        if (levelData.hint) {
            levelHintEl.textContent = `💡 ${levelData.hint}`;
            levelHintEl.classList.remove('fade-out');
            levelHintEl.style.display = 'block';
            levelHintTimer = setTimeout(() => {
                levelHintEl.classList.add('fade-out');
                levelHintTimer = setTimeout(() => {
                    levelHintEl.style.display = 'none';
                }, 600);
            }, 5500);
        } else {
            levelHintEl.style.display = 'none';
        }
    }

    // Координаты игрока
    player.x = levelData.spawn.x;
    player.y = levelData.spawn.y;
    player.bounce = 0;
    player.gemsCollected = 0;
    player.stepTimer = 0;

    // Центрируем камеру сразу на спавне
    camera.x = player.x * CELL_SIZE;
    camera.y = player.y * CELL_SIZE;

    // Инициализация кристаллов уровня
    currentGems = levelData.gems.map((g, i) => ({
        x: g.x,
        y: g.y,
        collected: false,
        floatOffset: i * 1.5
    }));

    // Инициализация ключей и дверей
    currentKeys = (levelData.keys || []).map((k, i) => ({
        x: k.x,
        y: k.y,
        color: k.color || 'gold',
        collected: false,
        floatOffset: i * 1.2
    }));

    currentDoors = (levelData.doors || []).map(d => ({
        x: d.x,
        y: d.y,
        color: d.color || 'gold',
        opened: false
    }));

    // Инициализация новых механик (шипы, статуи, телепорты, тени, плиты, барьеры, туман)
    currentSpikes = (levelData.spikes || []).map(s => ({
        x: s.x,
        y: s.y,
        period: s.period || 3.5,
        activeTime: s.activeTime || 1.4,
        offset: s.offset || 0
    }));

    currentStatues = (levelData.statues || []).map(st => ({
        x: st.x,
        y: st.y,
        angle: st.angle !== undefined ? st.angle : 0,
        rotSpeed: st.rotSpeed !== undefined ? st.rotSpeed : 0.9,
        minAngle: st.minAngle,
        maxAngle: st.maxAngle,
        dir: 1,
        viewDist: st.viewDist || 3.2,
        viewAngle: st.viewAngle || 0.44,
        alertFlash: 0
    }));

    currentTeleports = (levelData.teleports || []).map(tp => ({
        a: { x: tp.a.x, y: tp.a.y },
        b: { x: tp.b.x, y: tp.b.y },
        color: tp.color || 'cyan',
        cd: 0 // перезарядка этой пары рун, сек
    }));

    currentOrbs = (levelData.shadows || []).slice(0, 1).map(o => ({ x: o.x, y: o.y, collected: false }));

    currentPlates = (levelData.plates || []).map(pl => ({
        x: pl.x,
        y: pl.y,
        id: pl.id || 1,
        pressed: false
    }));

    currentBarriers = (levelData.barriers || []).map(b => ({
        x: b.x,
        y: b.y,
        plateId: b.plateId || 1,
        opened: false
    }));

    levelFogOfWar = Boolean(levelData.fogOfWar);
    teleportCooldown = 0;
    shieldEnabled = typeof levelData.shield === 'boolean' ? levelData.shield : (currentLevelIndex >= SHIELD_FROM_LEVEL_INDEX || currentLevelIndex < FREE_SHIELD_LEVELS);
    shieldActive = shieldEnabled;
    shieldGrace = 0;
    mechanicTime = 0;

    // Поиск координат портала в текущей карте
    portalReveal = null;
    idleHint = { idle: 0, show: 0, sig: '' };
    portal.active = false;
    portal.angle = 0;
    portal.x = 0;
    portal.y = 0;

    for (let r = 0; r < levelData.map.length; r++) {
        for (let c = 0; c < levelData.map[r].length; c++) {
            if (levelData.map[r][c] === 2) {
                portal.x = c + 0.5;
                portal.y = r + 0.5;
                break;
            }
        }
    }

    // --- Инициализация охранников ---
    guards = (levelData.guards || []).map(g => {
        const path = g.path;
        const loop = Boolean(g.loop);
        const startIdx = (typeof g.startIdx === 'number' && g.startIdx >= 0 && g.startIdx < path.length) ? g.startIdx : 0;
        const nextIdx = (startIdx + 1 < path.length) ? startIdx + 1 : (loop ? 0 : Math.max(0, startIdx - 1));
        const startPos = path[startIdx];
        const secondPos = path[nextIdx];
        const initAngle = Math.atan2(secondPos.y - startPos.y, secondPos.x - startPos.x);
        return {
            path: path,
            speed: g.speed,
            viewAngle: g.viewAngle || 0.44,
            viewDist: g.viewDist || 3.0,
            loop: loop,
            x: startPos.x,
            y: startPos.y,
            angle: initAngle,
            targetIdx: nextIdx,
            dir: (nextIdx >= startIdx) ? 1 : -1,
            alertFlash: 0
        };
    });

    // Сброс состояния невидимости и поимки
    playerInvisible = false;
    invisibilityTimer = 0;
    invisibilityMax = 5.0;
    caughtModalShown = false;
    rewardUsedThisLevel = false;
    wasCaughtThisLevel = false;

    // Сброс интерфейса и таймера
    gemCountEl.textContent = `0 / ${currentGems.length}`;
    portalHintEl.style.display = 'none';
    victoryModal.style.display = 'none';
    if (caughtModal) caughtModal.style.display = 'none';
    isGamePaused = false;
    isAdvActive = false;
    particles = [];
    if (window.YandexManager) window.YandexManager.gameplayStart();

    // Запуск таймера
    clearInterval(timerTimer);
    levelSeconds = 0;
    updateTimerDisplay();
    timerTimer = setInterval(() => {
        if (!isGamePaused) {
            levelSeconds++;
            updateTimerDisplay();
        }
    }, 1000);
}

function updateTimerDisplay() {
    const mins = Math.floor(levelSeconds / 60).toString().padStart(2, '0');
    const secs = (levelSeconds % 60).toString().padStart(2, '0');
    timerValEl.textContent = `${mins}:${secs}`;
}

// Завершение уровня (Победа)
function onLevelComplete() {
    if (isGamePaused) return;
    isGamePaused = true;
    portal.active = false;
    if (window.YandexManager) window.YandexManager.gameplayStop();

    if (window.sounds) window.sounds.playVictorySound();

    // Сохраняем прогресс (открываем следующий уровень + фиксируем «Чистый проход»)
    if (currentLevelIndex + 1 > unlockedLevel && currentLevelIndex + 1 < window.LEVELS.length) {
        unlockedLevel = currentLevelIndex + 1;
    }
    if (!wasCaughtThisLevel) {
        cleanLevelsSet.add(currentLevelIndex);
    }
    if (window.YandexManager) {
        window.YandexManager.saveProgress(unlockedLevel, Array.from(cleanLevelsSet));
    }

    const mins = Math.floor(levelSeconds / 60).toString().padStart(2, '0');
    const secs = (levelSeconds % 60).toString().padStart(2, '0');
    document.getElementById('modalTime').textContent = `${mins}:${secs}`;
    document.getElementById('modalGems').textContent = `${player.gemsCollected} / ${currentGems.length}`;

    let stars = '⭐⭐⭐';
    if (levelSeconds > 90) stars = '⭐';
    else if (levelSeconds > 45) stars = '⭐⭐';
    document.getElementById('modalStars').textContent = stars;

    // Прогресс главы и тизер следующей цели (визуальная шкала + короткий текст)
    if (modalChapterProgressEl) {
        const chapters = window.CHAPTERS || [];
        const chapterIdx = Math.floor(currentLevelIndex / 5);
        const posInChapter = (currentLevelIndex % 5) + 1;
        const curChapter = chapters[chapterIdx] || { name: `Глава ${chapterIdx + 1}`, desc: '' };
        const nextChapter = chapters[chapterIdx + 1];
        const stepsHtml = buildChapterStepsHtml(chapterIdx, currentLevelIndex, true);
        const cleanText = !wasCaughtThisLevel ? ' • 👑 Чистый проход' : '';

        if (posInChapter === 5) {
            modalChapterProgressEl.classList.add('chapter-complete');
            const sub = nextChapter
                ? `Открыта Глава ${chapterIdx + 2}: «${nextChapter.name}» — ${nextChapter.desc}`
                : `Все доступные главы завершены!${cleanText}`;
            modalChapterProgressEl.innerHTML = `<div class="chapter-modal-title">🏆 Глава ${chapterIdx + 1} «${curChapter.name}» пройдена!</div>${stepsHtml}<div class="chapter-modal-sub">${sub}</div>`;
        } else {
            modalChapterProgressEl.classList.remove('chapter-complete');
            const remaining = 5 - posInChapter;
            const teaser = nextChapter ? `Дальше: ${nextChapter.name}` : 'Финал доступных глав';
            modalChapterProgressEl.innerHTML = `<div class="chapter-modal-title">Глава ${chapterIdx + 1}: «${curChapter.name}» (${posInChapter}/5)${cleanText}</div>${stepsHtml}<div class="chapter-modal-sub">До новой главы: ${remaining} ур. • ${teaser}</div>`;
        }
    }

    if (currentLevelIndex === window.LEVELS.length - 1) {
        document.getElementById('modalSubtitle').textContent = 'Потрясающе! Ты прошёл все подземелья!';
        nextLevelBtn.textContent = 'Начать с начала 🔄';
    } else {
        document.getElementById('modalSubtitle').textContent = 'Отличная работа! Портал открыт!';
        nextLevelBtn.textContent = 'Следующий уровень ➔';
    }

    victoryModal.style.display = 'flex';
}

// Клик по кнопке «Следующий уровень»
nextLevelBtn.onclick = function(e) {
    e.stopPropagation();
    e.preventDefault();
    if (isAdvActive) return;
    isAdvActive = true;
    victoryModal.style.display = 'none';

    // Фиксируем следующий уровень СРАЗУ, до асинхронного вызова рекламы
    const targetLevel = (currentLevelIndex + 1) % window.LEVELS.length;

    if (window.YandexManager) {
        window.YandexManager.showFullscreen({
            onClose: () => {
                isAdvActive = false;
                setupLevel(targetLevel);
            }
        });
    } else {
        isAdvActive = false;
        setupLevel(targetLevel);
    }
};

// Рестарт текущего уровня
restartBtn.onclick = function() {
    setupLevel(currentLevelIndex);
};

// Звук
function updateSoundButtonsUI(isEnabled) {
    if (soundBtn) soundBtn.textContent = isEnabled ? '🔊' : '🔇';
    if (settingsSoundBtn) settingsSoundBtn.textContent = isEnabled ? '🔊 Звук: Вкл' : '🔇 Звук: Выкл';
}

soundBtn.onclick = function() {
    if (window.sounds) {
        updateSoundButtonsUI(window.sounds.toggle());
    }
};

// Настройки и сброс прогресса
let resetConfirmTimer = null;
let resetConfirmArmed = false;

function resetConfirmState() {
    resetConfirmArmed = false;
    if (resetConfirmTimer) {
        clearTimeout(resetConfirmTimer);
        resetConfirmTimer = null;
    }
    if (resetProgressBtn) resetProgressBtn.textContent = '🗑️ Сбросить прогресс';
}

function openSettingsModal() {
    if (!settingsModal || isAdvActive) return;
    wasPausedBeforeLevels = isGamePaused;
    isGamePaused = true;
    if (window.YandexManager) window.YandexManager.gameplayStop();
    if (window.sounds) updateSoundButtonsUI(window.sounds.enabled);
    resetConfirmState();
    settingsModal.style.display = 'flex';
}

function closeSettingsModal() {
    if (!settingsModal) return;
    settingsModal.style.display = 'none';
    resetConfirmState();
    if (!caughtModalShown && victoryModal.style.display !== 'flex' && (!levelsModal || levelsModal.style.display !== 'flex')) {
        isGamePaused = wasPausedBeforeLevels;
        if (!isGamePaused && window.YandexManager) window.YandexManager.gameplayStart();
    }
}

if (settingsBtn) settingsBtn.onclick = openSettingsModal;
if (closeSettingsBtn) closeSettingsBtn.onclick = closeSettingsModal;
if (settingsModal) {
    settingsModal.addEventListener('click', (e) => {
        if (e.target === settingsModal) closeSettingsModal();
    });
}
if (settingsSoundBtn) {
    settingsSoundBtn.onclick = () => {
        if (window.sounds) updateSoundButtonsUI(window.sounds.toggle());
    };
}
if (resetProgressBtn) {
    resetProgressBtn.onclick = () => {
        if (!resetConfirmArmed) {
            resetConfirmArmed = true;
            resetProgressBtn.textContent = '⚠️ Нажмите ещё раз для сброса';
            resetConfirmTimer = setTimeout(resetConfirmState, 3500);
            return;
        }
        resetConfirmState();
        unlockedLevel = 0;
        cleanLevelsSet.clear();
        if (window.YandexManager && typeof window.YandexManager.resetProgress === 'function') {
            window.YandexManager.resetProgress();
        }
        if (settingsModal) settingsModal.style.display = 'none';
        setupLevel(0);
    };
}

// Меню выбора уровней (по главам с короной «Чистый проход»)
function renderLevelsGrid() {
    if (!levelsGrid) return;
    levelsGrid.innerHTML = '';

    const completedCount = unlockedLevel >= window.LEVELS.length - 1 && currentLevelIndex === window.LEVELS.length - 1 && victoryModal.style.display === 'flex'
        ? window.LEVELS.length
        : unlockedLevel;

    if (levelsProgressText) {
        levelsProgressText.textContent = `${completedCount} / ${window.LEVELS.length} • 👑 ${cleanLevelsSet.size}`;
    }

    const chapters = window.CHAPTERS || [];
    const totalChapters = Math.ceil(window.LEVELS.length / 5);

    for (let ch = 0; ch < totalChapters; ch++) {
        const startIdx = ch * 5;
        const endIdx = Math.min(startIdx + 5, window.LEVELS.length);
        const chapterInfo = chapters[ch] || { name: `Глава ${ch + 1}`, desc: '' };
        const isChapterUnlocked = unlockedLevel >= startIdx;

        let doneInChapter = 0;
        for (let i = startIdx; i < endIdx; i++) {
            if (i < unlockedLevel || (i === unlockedLevel && completedCount === window.LEVELS.length)) {
                doneInChapter++;
            }
        }

        const section = document.createElement('div');
        section.className = 'chapter-section' + (isChapterUnlocked ? '' : ' locked-chapter');

        const header = document.createElement('div');
        header.className = 'chapter-header';
        header.innerHTML = `<span>${isChapterUnlocked ? '📖' : '🔒'} Глава ${ch + 1}: ${chapterInfo.name}</span><span class="chapter-count">${doneInChapter} / ${endIdx - startIdx}</span>`;
        section.appendChild(header);

        if (chapterInfo.desc) {
            const teaser = document.createElement('div');
            teaser.className = 'chapter-teaser';
            teaser.textContent = isChapterUnlocked ? chapterInfo.desc : `Откроется после ${startIdx} уровня: ${chapterInfo.desc}`;
            section.appendChild(teaser);
        }

        const grid = document.createElement('div');
        grid.className = 'chapter-grid';

        for (let idx = startIdx; idx < endIdx; idx++) {
            const lvl = window.LEVELS[idx];
            const btn = document.createElement('button');
            const isUnlocked = idx <= unlockedLevel;
            const isCompleted = idx < unlockedLevel || (idx === unlockedLevel && completedCount === window.LEVELS.length);
            const isClean = cleanLevelsSet.has(idx);
            const isCurrentUnlocked = idx === unlockedLevel && !isCompleted;

            btn.className = 'level-cell';
            if (!isUnlocked) btn.classList.add('locked');
            else if (isCompleted) {
                btn.classList.add('completed');
                if (isClean) btn.classList.add('clean');
            } else if (isCurrentUnlocked) {
                btn.classList.add('current');
            }
            if (idx === currentLevelIndex) btn.classList.add('active-now');

            const statusIcon = !isUnlocked ? '🔒' : (isClean ? '👑' : (isCompleted ? '✓' : '▶'));
            btn.title = isClean ? `${lvl.name} (Чистый проход)` : lvl.name;
            btn.innerHTML = `<span>${idx + 1}</span><span class="level-cell-status">${statusIcon}</span>`;

            if (isUnlocked) {
                btn.onclick = () => {
                    closeLevelsModal();
                    setupLevel(idx);
                };
            }
            grid.appendChild(btn);
        }

        section.appendChild(grid);
        levelsGrid.appendChild(section);
    }
}

function openLevelsModal() {
    if (!levelsModal || isAdvActive) return;
    wasPausedBeforeLevels = isGamePaused;
    isGamePaused = true;
    if (window.YandexManager) window.YandexManager.gameplayStop();
    renderLevelsGrid();
    levelsModal.style.display = 'flex';
}

function closeLevelsModal() {
    if (!levelsModal) return;
    levelsModal.style.display = 'none';
    if (!caughtModalShown && victoryModal.style.display !== 'flex') {
        isGamePaused = wasPausedBeforeLevels;
        if (!isGamePaused && window.YandexManager) window.YandexManager.gameplayStart();
    }
}

if (levelsBtn) levelsBtn.onclick = openLevelsModal;
if (levelTitleEl) levelTitleEl.onclick = openLevelsModal;
if (hudChapterBarEl) hudChapterBarEl.onclick = openLevelsModal;
if (closeLevelsBtn) closeLevelsBtn.onclick = closeLevelsModal;
if (levelsModal) {
    levelsModal.addEventListener('click', (e) => {
        if (e.target === levelsModal) closeLevelsModal();
    });
}

// =======================================================
// ОХРАННИКИ — ПОИМКА И НЕВИДИМОСТЬ
// =======================================================

// Ломает щит: игрок не пойман, но получает короткую неуязвимость
function breakShield() {
    shieldActive = false;
    shieldGrace = SHIELD_GRACE_TIME;
    spawnSparkles(player.x * CELL_SIZE, player.y * CELL_SIZE, '#fbbf24', 26);
    spawnSparkles(player.x * CELL_SIZE, player.y * CELL_SIZE, '#7dd3fc', 16);
    if (window.sounds) window.sounds.playShieldBreakSound();
}

// Возвращает true, если игрок действительно пойман (показана модалка)
function onPlayerCaught() {
    if (caughtModalShown || playerInvisible || isGamePaused) return false;
    if (shieldGrace > 0) return false;
    if (shieldActive) {
        breakShield();
        return false;
    }
    caughtModalShown = true;
    wasCaughtThisLevel = true;
    isGamePaused = true;
    if (window.YandexManager) window.YandexManager.gameplayStop();

    if (window.sounds) window.sounds.playAlertSound();

    const isDevInfinite = Boolean(window.YandexManager && window.YandexManager.isDevLocalMode());

    // Обновляем кнопку «Продолжить» в зависимости от использования награды (в dev-режиме — безлимит)
    if (rewardUsedThisLevel && !isDevInfinite) {
        continueInvisBtn.disabled = true;
        continueInvisBtn.textContent = '▶ Невидимость (уже использована)';
        continueInvisBtn.style.opacity = '0.5';
    } else {
        continueInvisBtn.disabled = false;
        continueInvisBtn.textContent = isDevInfinite
            ? '▶ 🧪 Тест: Невидимость 5 сек (∞)'
            : '▶ 🎬 Продолжить (Невидимость 5 сек)';
        continueInvisBtn.style.opacity = '1';
    }

    if (caughtModal) caughtModal.style.display = 'flex';
    return true;
}

function grantInvisibilityReward() {
    rewardUsedThisLevel = true;
    playerInvisible = true;
    invisibilityTimer = 5.0;
    invisibilityMax = 5.0;
    caughtModalShown = false;
    if (caughtModal) caughtModal.style.display = 'none';
}

// Кнопка «Продолжить с невидимостью» (добровольный просмотр rewarded-рекламы)
if (continueInvisBtn) {
    continueInvisBtn.onclick = function() {
        const isDevInfinite = Boolean(window.YandexManager && window.YandexManager.isDevLocalMode());
        if ((rewardUsedThisLevel && !isDevInfinite) || isAdvActive) return;

        if (!window.YandexManager) {
            continueInvisBtn.textContent = '▶ Реклама недоступна';
            continueInvisBtn.disabled = true;
            return;
        }

        isAdvActive = true;
        continueInvisBtn.disabled = true;
        let adError = null;

        window.YandexManager.showRewarded({
            onRewarded: () => {
                // Награда начисляется строго внутри onRewarded
                grantInvisibilityReward();
            },
            onError: (err) => {
                adError = err;
            },
            onClose: (_wasShown, rewarded) => {
                isAdvActive = false;
                if (rewarded) {
                    isGamePaused = false;
                    if (window.YandexManager) window.YandexManager.gameplayStart();
                    if (window.sounds) window.sounds.playInvisSound();
                } else {
                    // Награда не получена — остаёмся в модальном окне паузы, игру не запускаем
                    isGamePaused = true;
                    continueInvisBtn.disabled = rewardUsedThisLevel;
                    if (adError === 'SDK_UNAVAILABLE') {
                        continueInvisBtn.textContent = '▶ Реклама недоступна (локальный режим)';
                    }
                }
            }
        });
    };
}

// Кнопка «Начать уровень заново»
if (restartFromCaughtBtn) {
    restartFromCaughtBtn.onclick = function() {
        if (caughtModal) caughtModal.style.display = 'none';
        caughtModalShown = false;
        setupLevel(currentLevelIndex);
    };
}

// =======================================================
// ЧАСТИЦЫ
// =======================================================
function spawnSparkles(worldX, worldY, color, count = 18) {
    for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 2 + Math.random() * 4.5;
        particles.push({
            x: worldX,
            y: worldY,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            life: 1.0,
            color: color || '#38bdf8',
            size: 2.5 + Math.random() * 2
        });
    }
}

// =======================================================
// УПРАВЛЕНИЕ
// =======================================================
const keys = {};
window.addEventListener('keydown', e => {
    keys[e.code] = true;
    keys[e.key.toLowerCase()] = true;
    if (window.sounds) window.sounds.init();
});
window.addEventListener('keyup', e => {
    keys[e.code] = false;
    keys[e.key.toLowerCase()] = false;
});

// Сенсорный стик
let touchStart = null;
let touchCurrent = null;

canvas.addEventListener('pointerdown', e => {
    e.preventDefault();
    if (window.sounds) window.sounds.init();
    touchStart = { x: e.clientX, y: e.clientY };
    touchCurrent = { x: e.clientX, y: e.clientY };
});
canvas.addEventListener('pointermove', e => {
    if (!touchStart) return;
    touchCurrent = { x: e.clientX, y: e.clientY };
});
window.addEventListener('pointerup', () => {
    touchStart = null;
    touchCurrent = null;
});

// Проверка закрытой двери или барьера в клетке (cx, cy)
function isDoorBlocking(cx, cy) {
    return currentDoors.some(d => !d.opened && d.x === cx && d.y === cy) ||
        currentBarriers.some(b => !b.opened && b.x === cx && b.y === cy);
}

// Состояние напольных шипов ('retracted' | 'warning' | 'active')
function getSpikeState(spike, time) {
    const phase = (time + spike.offset) % spike.period;
    const activeStart = spike.period - spike.activeTime;
    if (phase >= activeStart) return 'active';
    if (phase >= activeStart - 0.55) return 'warning';
    return 'retracted';
}

// Коллизии со стенами и закрытыми дверями
function isCollidingWithWall(px, py, r) {
    const curMap = window.LEVELS[currentLevelIndex].map;
    const minX = Math.floor(px - r);
    const maxX = Math.floor(px + r);
    const minY = Math.floor(py - r);
    const maxY = Math.floor(py + r);

    for (let cy = minY; cy <= maxY; cy++) {
        for (let cx = minX; cx <= maxX; cx++) {
            if (cy < 0 || cx < 0 || cy >= curMap.length || cx >= curMap[0].length) return true;
            if (curMap[cy][cx] === 1 || curMap[cy][cx] === 3 || isDoorBlocking(cx, cy)) {
                const closestX = Math.max(cx, Math.min(px, cx + 1));
                const closestY = Math.max(cy, Math.min(py, cy + 1));
                const distX = px - closestX;
                const distY = py - closestY;
                if ((distX * distX + distY * distY) < (r * r)) return true;
            }
        }
    }
    return false;
}

// Проверка прямой видимости между двумя точками (защита от взгляда сквозь стены и закрытые двери)
function hasLineOfSight(x1, y1, x2, y2) {
    const curMap = window.LEVELS[currentLevelIndex].map;
    const dist = Math.hypot(x2 - x1, y2 - y1);
    if (dist < 0.2) return true;
    const steps = Math.ceil(dist * 5);
    const dx = (x2 - x1) / steps;
    const dy = (y2 - y1) / steps;
    for (let i = 1; i < steps; i++) {
        const cx = Math.floor(x1 + dx * i);
        const cy = Math.floor(y1 + dy * i);
        if (cy >= 0 && cy < curMap.length && cx >= 0 && cx < curMap[0].length) {
            if (curMap[cy][cx] === 1 || curMap[cy][cx] === 3 || isDoorBlocking(cx, cy)) return false;
        }
    }
    return true;
}

// Нормализация угла в диапазон [-π, π]
function normalizeAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
}

// Отключение системного контекстного меню (требование Яндекс Игр)
window.addEventListener('contextmenu', e => e.preventDefault());

// Сброс клавиш, глушение звука и пауза GameplayAPI при потере фокуса / смене вкладки
function onAppBlur() {
    for (const k in keys) keys[k] = false;
    touchStart = null;
    touchCurrent = null;
    if (window.sounds) window.sounds.setFocusMuted(true);
    if (window.YandexManager) window.YandexManager.gameplayStop();
}

function onAppFocus() {
    if (document.hidden || isAdvActive || (window.YandexManager && window.YandexManager.isAdOpen)) return;
    if (window.sounds) window.sounds.setFocusMuted(false);
    if (!isGamePaused && window.YandexManager) window.YandexManager.gameplayStart();
}

window.addEventListener('blur', onAppBlur);
window.addEventListener('focus', onAppFocus);
document.addEventListener('visibilitychange', () => {
    if (document.hidden) onAppBlur();
    else onAppFocus();
});

// =======================================================
// ОБНОВЛЕНИЕ ЛОГИКИ (UPDATE)
// =======================================================
let lastFrameTime = performance.now();

function update(dt) {
    if (isGamePaused) return;

    let dx = 0;
    let dy = 0;

    if (keys['KeyW'] || keys['w'] || keys['ц'] || keys['ArrowUp'] || keys['arrowup']) dy -= 1;
    if (keys['KeyS'] || keys['s'] || keys['ы'] || keys['ArrowDown'] || keys['arrowdown']) dy += 1;
    if (keys['KeyA'] || keys['a'] || keys['ф'] || keys['ArrowLeft'] || keys['arrowleft']) dx -= 1;
    if (keys['KeyD'] || keys['d'] || keys['в'] || keys['ArrowRight'] || keys['arrowright']) dx += 1;

    if (touchStart && touchCurrent) {
        const sx = touchCurrent.x - touchStart.x;
        const sy = touchCurrent.y - touchStart.y;
        const dist = Math.hypot(sx, sy);
        if (dist > 12) {
            dx = sx / dist;
            dy = sy / dist;
        }
    }

    const len = Math.hypot(dx, dy);
    if (len > 0) {
        dx /= len;
        dy /= len;
        player.angle = Math.atan2(dy, dx);
        player.bounce += dt * 18;

        player.stepTimer += dt;
        if (player.stepTimer > 0.3) {
            player.stepTimer = 0;
            if (window.sounds) window.sounds.playStepSound();
        }
    } else {
        player.bounce = 0;
        player.stepTimer = 0.2;
    }

    const step = player.speed * dt;
    const nx = player.x + dx * step;
    const ny = player.y + dy * step;

    if (!isCollidingWithWall(nx, player.y, player.radius)) player.x = nx;
    if (!isCollidingWithWall(player.x, ny, player.radius)) player.y = ny;

    // Плавная камера за игроком
    let targetPx = player.x * CELL_SIZE;
    let targetPy = player.y * CELL_SIZE;
    if (portalReveal) {
        // камера остаётся на игроке (без резких «заглядываний» в сторону портала); эффект рисуется на самом портале
        portalReveal.t += dt;
        if (portalReveal.t > 5.2) portalReveal = null;
    }
    updateIdleHint(dt);
    camera.x += (targetPx - camera.x) * (dt * 8);
    camera.y += (targetPy - camera.y) * (dt * 8);

    // --- Таймер невидимости и механик ---
    mechanicTime += dt;
    for (const tp of currentTeleports) { if (tp.cd > 0) tp.cd = Math.max(0, tp.cd - dt); }

    if (shieldGrace > 0) shieldGrace = Math.max(0, shieldGrace - dt);

    // --- Подбор Сферы Тени: невидимость на 3.5 сек ---
    for (const orb of currentOrbs) {
        if (!orb.collected && Math.hypot(player.x - (orb.x + 0.5), player.y - (orb.y + 0.5)) < 0.6) {
            orb.collected = true;
            if (ORB_INVIS_TIME > invisibilityTimer) {
                invisibilityTimer = ORB_INVIS_TIME;
                invisibilityMax = ORB_INVIS_TIME;
            }
            playerInvisible = true;
            spawnSparkles((orb.x + 0.5) * CELL_SIZE, (orb.y + 0.5) * CELL_SIZE, '#a78bfa', 26);
            if (window.sounds) window.sounds.playOrbSound();
        }
    }

    if (playerInvisible) {
        invisibilityTimer -= dt;
        if (invisibilityTimer <= 0) {
            playerInvisible = false;
            invisibilityTimer = 0;
        }
    }

    // --- Проверка напольных шипов ---
    if (!playerInvisible) {
        for (const spike of currentSpikes) {
            if (getSpikeState(spike, mechanicTime) === 'active') {
                if (Math.abs(player.x - (spike.x + 0.5)) < 0.36 && Math.abs(player.y - (spike.y + 0.5)) < 0.36) {
                    if (onPlayerCaught()) return;
                }
            }
        }
    }

    // --- Проверка телепортов-рун (у каждой пары своя перезарядка TELEPORT_RECHARGE сек) ---
    for (const tp of currentTeleports) {
        if (tp.cd > 0) continue;
        const distA = Math.hypot(player.x - (tp.a.x + 0.5), player.y - (tp.a.y + 0.5));
        const distB = Math.hypot(player.x - (tp.b.x + 0.5), player.y - (tp.b.y + 0.5));
        let from = null, to = null;
        if (distA < 0.38) { from = tp.a; to = tp.b; }
        else if (distB < 0.38) { from = tp.b; to = tp.a; }
        if (!from) continue;
        const col = tp.color === 'amber' ? '#fbbf24' : '#38bdf8';
        spawnSparkles((from.x + 0.5) * CELL_SIZE, (from.y + 0.5) * CELL_SIZE, col, 18);
        player.x = to.x + 0.5;
        player.y = to.y + 0.5;
        tp.cd = TELEPORT_RECHARGE;
        if (window.sounds) window.sounds.playTeleportSound();
        spawnSparkles(player.x * CELL_SIZE, player.y * CELL_SIZE, col, 24);
        break;
    }

    // --- Проверка нажимных плит и барьеров ---
    for (const plate of currentPlates) {
        if (!plate.pressed) {
            const dist = Math.hypot(player.x - (plate.x + 0.5), player.y - (plate.y + 0.5));
            if (dist < 0.48) {
                plate.pressed = true;
                if (window.sounds) window.sounds.playPlateSound();
                spawnSparkles((plate.x + 0.5) * CELL_SIZE, (plate.y + 0.5) * CELL_SIZE, '#34d399', 20);
                currentBarriers.forEach(b => {
                    if (!b.opened && b.plateId === plate.id) {
                        b.opened = true;
                        spawnSparkles((b.x + 0.5) * CELL_SIZE, (b.y + 0.5) * CELL_SIZE, '#22d3ee', 26);
                    }
                });
            }
        }
    }

    // --- Обновление статуй-дозорных ---
    for (const statue of currentStatues) {
        if (statue.minAngle !== undefined && statue.maxAngle !== undefined) {
            statue.angle += statue.rotSpeed * statue.dir * dt;
            if (statue.angle >= statue.maxAngle) {
                statue.angle = statue.maxAngle;
                statue.dir = -1;
            } else if (statue.angle <= statue.minAngle) {
                statue.angle = statue.minAngle;
                statue.dir = 1;
            }
        } else {
            statue.angle = normalizeAngle(statue.angle + statue.rotSpeed * dt);
        }
        if (statue.alertFlash > 0) statue.alertFlash -= dt * 3;

        if (!playerInvisible) {
            const pdx = player.x - statue.x;
            const pdy = player.y - statue.y;
            const forwardX = Math.cos(statue.angle);
            const forwardY = Math.sin(statue.angle);
            const perpX = -forwardY;
            const perpY = forwardX;
            const forwardDist = pdx * forwardX + pdy * forwardY;
            const lateralDist = Math.abs(pdx * perpX + pdy * perpY);
            const maxViewDist = statue.viewDist || 3.2;

            if (forwardDist > STATUE_BLIND_DIST && forwardDist <= maxViewDist && lateralDist <= 0.42) {
                if (hasLineOfSight(statue.x, statue.y, player.x, player.y)) {
                    statue.alertFlash = 1;
                    onPlayerCaught();
                }
            }
        }
    }

    // --- Обновление охранников ---
    for (const guard of guards) {
        // Движение к текущей цели маршрута с мгновенным разворотом
        const target = guard.path[guard.targetIdx];
        const gdx = target.x - guard.x;
        const gdy = target.y - guard.y;
        const gdist = Math.hypot(gdx, gdy);
        const moveStep = guard.speed * dt;

        if (gdist <= moveStep) {
            guard.x = target.x;
            guard.y = target.y;
            if (guard.path.length > 1) {
                if (guard.loop) {
                    guard.targetIdx = (guard.targetIdx + 1) % guard.path.length;
                } else {
                    let next = guard.targetIdx + guard.dir;
                    if (next >= guard.path.length || next < 0) {
                        guard.dir *= -1;
                        next = guard.targetIdx + guard.dir;
                    }
                    guard.targetIdx = next;
                }
                const nextTarget = guard.path[guard.targetIdx];
                guard.angle = Math.atan2(nextTarget.y - guard.y, nextTarget.x - guard.x);
            }
        } else {
            guard.x += (gdx / gdist) * moveStep;
            guard.y += (gdy / gdist) * moveStep;
            guard.angle = Math.atan2(gdy, gdx);
        }

        // Мигание тревоги затухает
        if (guard.alertFlash > 0) guard.alertFlash -= dt * 3;

        // --- Проверка обнаружения игрока ---
        if (!playerInvisible) {
            const pdx = player.x - guard.x;
            const pdy = player.y - guard.y;
            const pdist = Math.hypot(pdx, pdy);

            // 1. Физическое касание (только прямой контакт тело в тело)
            if (pdist < 0.32) {
                if (hasLineOfSight(guard.x, guard.y, player.x, player.y)) {
                    guard.alertFlash = 1;
                    onPlayerCaught();
                    continue;
                }
            }

            // 2. Направление взгляда стражника
            const forwardX = Math.cos(guard.angle);
            const forwardY = Math.sin(guard.angle);
            const perpX = -forwardY;
            const perpY = forwardX;

            // Расстояние строго впереди по коридору и смещение вбок (в клетках)
            const forwardDist = pdx * forwardX + pdy * forwardY;
            const lateralDist = Math.abs(pdx * perpX + pdy * perpY);
            const maxViewDist = guard.viewDist || 3.0;

            // 3. Зрение: строго спереди на maxViewDist клеток, БЕЗ бокового обзора
            if (forwardDist > 0 && forwardDist <= maxViewDist && lateralDist <= 0.38) {
                if (hasLineOfSight(guard.x, guard.y, player.x, player.y)) {
                    guard.alertFlash = 1;
                    onPlayerCaught();
                }
            }
        }
    }

    // Сбор ключей и открытие дверей
    currentKeys.forEach(keyObj => {
        if (!keyObj.collected) {
            keyObj.floatOffset += dt * 3.5;
            const dist = Math.hypot(player.x - keyObj.x, player.y - keyObj.y);
            if (dist < 0.6) {
                keyObj.collected = true;
                const palette = KEY_COLORS[keyObj.color] || KEY_COLORS.gold;
                if (window.sounds) window.sounds.playKeySound();
                spawnSparkles(keyObj.x * CELL_SIZE, keyObj.y * CELL_SIZE, palette.main, 22);

                currentDoors.forEach(door => {
                    if (!door.opened && door.color === keyObj.color) {
                        door.opened = true;
                        spawnSparkles((door.x + 0.5) * CELL_SIZE, (door.y + 0.5) * CELL_SIZE, palette.main, 28);
                    }
                });
            }
        }
    });

    // Сбор кристаллов
    currentGems.forEach(gem => {
        if (!gem.collected) {
            gem.floatOffset += dt * 4;
            const dist = Math.hypot(player.x - gem.x, player.y - gem.y);
            if (dist < 0.6) {
                gem.collected = true;
                player.gemsCollected++;
                gemCountEl.textContent = `${player.gemsCollected} / ${currentGems.length}`;
                if (window.sounds) window.sounds.playGemSound();
                spawnSparkles(gem.x * CELL_SIZE, gem.y * CELL_SIZE, '#38bdf8', 25);

                if (player.gemsCollected >= currentGems.length) {
                    portal.active = true;
                    portalHintEl.style.display = 'block';
                    if (window.sounds) window.sounds.playPortalOpenSound();
                    spawnSparkles(portal.x * CELL_SIZE, portal.y * CELL_SIZE, '#d946ef', 50);
                    portalReveal = { t: 0 };
                    if (levelHintTimer) { clearTimeout(levelHintTimer); levelHintTimer = null; }
                    if (levelHintEl) levelHintEl.style.display = 'none';
                    for (let a = 0; a < 3; a++) spawnSparkles(portal.x * CELL_SIZE, portal.y * CELL_SIZE, a === 1 ? '#fbbf24' : '#f0abfc', 30);
                }
            }
        }
    });

    // Портал
    portal.angle += dt * 3;
    if (portal.active && player.gemsCollected >= currentGems.length) {
        const distToPortal = Math.hypot(player.x - portal.x, player.y - portal.y);
        if (distToPortal < 0.65) {
            spawnSparkles(portal.x * CELL_SIZE, portal.y * CELL_SIZE, '#fbbf24', 60);
            onLevelComplete();
        }
    }

    // Частицы
    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.life -= dt * 1.6;
        if (p.life <= 0) particles.splice(i, 1);
    }
}

// =======================================================
// ОТРИСОВКА (RENDER)
// =======================================================
function drawFloor(x, y) {
    const px = x * CELL_SIZE;
    const py = y * CELL_SIZE;

    const grad = ctx.createLinearGradient(px, py, px + CELL_SIZE, py + CELL_SIZE);
    grad.addColorStop(0, '#1b2333');
    grad.addColorStop(1, '#121824');
    ctx.fillStyle = grad;
    ctx.fillRect(px, py, CELL_SIZE, CELL_SIZE);

    ctx.strokeStyle = '#0a0d14';
    ctx.lineWidth = 1;
    ctx.strokeRect(px, py, CELL_SIZE, CELL_SIZE);
}

function drawWall(x, y, curMap) {
    const px = x * CELL_SIZE;
    const py = y * CELL_SIZE;
    const hasFloorBelow = (y + 1 < curMap.length && curMap[y + 1][x] !== 1);

    const topGrad = ctx.createLinearGradient(px, py, px + CELL_SIZE, py + CELL_SIZE);
    topGrad.addColorStop(0, '#475569');
    topGrad.addColorStop(1, '#334155');
    ctx.fillStyle = topGrad;
    ctx.fillRect(px, py, CELL_SIZE, CELL_SIZE);

    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(px, py, CELL_SIZE, CELL_SIZE);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px + 1, py + CELL_SIZE - 1);
    ctx.lineTo(px + 1, py + 1);
    ctx.lineTo(px + CELL_SIZE - 1, py + 1);
    ctx.stroke();

    if (hasFloorBelow) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.fillRect(px, py + CELL_SIZE - WALL_DEPTH, CELL_SIZE, WALL_DEPTH);
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1;
        ctx.strokeRect(px, py + CELL_SIZE - WALL_DEPTH, CELL_SIZE, WALL_DEPTH);
    }
}

function drawTorch(x, y, time) {
    const px = x * CELL_SIZE + CELL_SIZE / 2;
    const py = y * CELL_SIZE + CELL_SIZE / 2;
    const flicker = Math.sin(time * 12) * 2.5;

    const glow = ctx.createRadialGradient(px, py, 4, px, py, 75);
    glow.addColorStop(0, 'rgba(255, 170, 50, 0.4)');
    glow.addColorStop(0.5, 'rgba(255, 90, 10, 0.12)');
    glow.addColorStop(1, 'transparent');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(px, py, 75, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(px, py, 5 + flicker * 0.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ea580c';
    ctx.beginPath();
    ctx.arc(px, py + 1, 3, 0, Math.PI * 2);
    ctx.fill();
}


// --- Ненавязчивая подсказка: после долгого бездействия рядом с героем мягко появляется стрелка по маршруту ---
function findObjectivePath(only) {
    const map = window.LEVELS[currentLevelIndex].map, H = map.length, W = map[0].length;
    const sx = Math.floor(player.x), sy = Math.floor(player.y);
    const blocked = new Set();
    currentDoors.forEach(d => { if (!d.opened) blocked.add(d.x + ',' + d.y); });
    currentBarriers.forEach(b => { if (!b.opened) blocked.add(b.x + ',' + b.y); });
    const prev = new Map([[sx + ',' + sy, null]]);
    const q = [[sx, sy]];
    const targets = new Map();
    const addT = (x, y, pr) => { const k = Math.floor(x) + ',' + Math.floor(y); if (!targets.has(k)) targets.set(k, pr); };
    const gemsLeft = currentGems.filter(g => !g.collected);
    if (only && typeof only === 'object') {
        addT(only.x, only.y, 1);          // путь к конкретной цели
    } else {
        if (only !== 'portal') gemsLeft.forEach(g => addT(g.x, g.y, 1));
        if (only !== 'portal' && only !== 'gems') currentKeys.filter(k => !k.collected).forEach(k => addT(k.x, k.y, 2));
        if (portal.active) addT(portal.x, portal.y, 0);
    }
    let best = null;
    for (let h = 0; h < q.length && !best; h++) {
        const [x, y] = q[h];
        const here = targets.get(x + ',' + y);
        if (here !== undefined && !(x === sx && y === sy)) {
            // ключ — цель только если кристаллов за дверью не достать; иначе предпочитаем ближайшую цель любого типа
            best = [x, y];
            break;
        }
        for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const nx = x + a, ny = y + b, k = nx + ',' + ny;
            if (nx < 0 || ny < 0 || nx >= W || ny >= H || prev.has(k)) continue;
            const c = map[ny][nx];
            if (c === 1 || c === 3 || blocked.has(k)) continue;
            prev.set(k, [x, y]);
            q.push([nx, ny]);
        }
    }
    if (!best) return null;
    const path = [];
    let cur = best;
    while (cur) { path.push(cur); cur = prev.get(cur[0] + ',' + cur[1]); }
    path.reverse(); // от игрока к цели
    return path;
}

function updateIdleHint(dt) {
    if (currentLevelIndex >= HINT_ARROW_LEVELS || victoryModal.style.display === 'flex') { idleHint.show = 0; return; }
    const sig = player.gemsCollected + '|' + currentKeys.filter(k => k.collected).length + '|' + (portal.active ? 1 : 0);
    if (sig !== idleHint.sig) { idleHint.sig = sig; idleHint.idle = 0; idleHint.shown = 0; }
    idleHint.idle += dt;
    const wait = currentLevelIndex < 5 ? 9 : 13;
    if (idleHint.idle > wait && idleHint.shown < 7) {
        idleHint.show = Math.min(1, idleHint.show + dt * 1.5);
        idleHint.shown += dt;
    } else {
        idleHint.show = Math.max(0, idleHint.show - dt * 2);
        if (idleHint.shown >= 7) { idleHint.idle = wait - 5; idleHint.shown = 0; }
    }
}

function drawIdleHint(timeNow) {
    if (idleHint.show <= 0.01) return;
    const path = findObjectivePath();
    if (!path || path.length < 3) return;
    const wp = path[Math.min(3, path.length - 1)];
    const ang = Math.atan2(wp[1] + 0.5 - player.y, wp[0] + 0.5 - player.x);
    const px = player.x * CELL_SIZE, py = player.y * CELL_SIZE;
    const pulse = 0.65 + 0.35 * Math.sin(timeNow * 5);
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(ang);
    ctx.globalAlpha = idleHint.show * 0.6 * pulse;
    for (let i = 0; i < 2; i++) {
        const off = 40 + i * 10 + Math.sin(timeNow * 5) * 3;
        ctx.beginPath();
        ctx.moveTo(off, -8); ctx.lineTo(off + 9, 0); ctx.lineTo(off, 8);
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = '#fde68a';
        ctx.shadowColor = '#fbbf24';
        ctx.shadowBlur = 10;
        ctx.stroke();
    }
    ctx.restore();
}

// --- Вспомогательное: звёздочка-блик и пунктирная «дорожка» из бегущих огоньков вдоль маршрута ---
function drawStar4(x, y, r, alpha, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let k = 0; k < 8; k++) {
        const rr = k % 2 === 0 ? r : r * 0.28, a = k * Math.PI / 4 - Math.PI / 2;
        ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
}

function drawTrail(path, timeNow, alpha, color, glow) {
    if (!path || path.length < 2) return;
    const pts = [{ x: player.x * CELL_SIZE, y: player.y * CELL_SIZE }];
    for (let i = 1; i < path.length; i++) pts.push({ x: (path[i][0] + 0.5) * CELL_SIZE, y: (path[i][1] + 0.5) * CELL_SIZE });
    const lens = [];
    let total = 0;
    for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y); lens.push(l); total += l; }
    const step = 26, off = (timeNow * 80) % step;
    ctx.save();
    ctx.shadowColor = glow;
    ctx.shadowBlur = 12;
    ctx.fillStyle = color;
    for (let sd = off + 36; sd < total - 22; sd += step) {
        let rem = sd, k = 0;
        while (k < lens.length - 1 && rem > lens[k]) { rem -= lens[k]; k++; }
        const f = lens[k] > 0 ? rem / lens[k] : 0;
        const x = pts[k].x + (pts[k + 1].x - pts[k].x) * f, y = pts[k].y + (pts[k + 1].y - pts[k].y) * f;
        const wave = 0.55 + 0.45 * Math.sin(timeNow * 6 - sd * 0.06);
        ctx.globalAlpha = alpha * wave * Math.min(1, (sd - 30) / 60);
        ctx.beginPath();
        ctx.arc(x, y, 3.2 + wave * 1.6, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();
}

// --- Первый уровень: вместо текста — сияние и искры у кристаллов, дорожка и крупная стрелка к ближайшему ---
function drawGemCue(timeNow) {
    if (currentLevelIndex >= GEM_CUE_LEVELS || victoryModal.style.display === 'flex') return;
    const left = currentGems.filter(g => !g.collected);
    if (!left.length) return;
    // дорожка и стрелка — только к ближайшему кристаллу; взял его — появляется путь к следующему
    let target = null;
    let np = findObjectivePath('gems');
    if (np && np.length) {
        const e = np[np.length - 1];
        target = left.find(g => Math.floor(g.x) === e[0] && Math.floor(g.y) === e[1]) || null;
    } else {
        np = findObjectivePath();      // кристаллы за закрытой дверью — ведём к ключу
    }
    drawTrail(np, timeNow, 0.95, '#fde68a', '#fbbf24');
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    left.forEach((g, i) => {
        const gx = g.x * CELL_SIZE, gy = g.y * CELL_SIZE;
        const isT = g === target;
        const pulse = 0.5 + 0.5 * Math.sin(timeNow * 3.2 + i);
        // мягкое сияние
        const R = 46 + pulse * 12 + (isT ? 10 : 0);
        const gr = ctx.createRadialGradient(gx, gy, 4, gx, gy, R);
        gr.addColorStop(0, `rgba(125, 211, 252, ${0.42 + pulse * 0.22})`);
        gr.addColorStop(0.55, 'rgba(56, 189, 248, 0.16)');
        gr.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.globalAlpha = 1;
        ctx.fillStyle = gr;
        ctx.beginPath();
        ctx.arc(gx, gy, R, 0, Math.PI * 2);
        ctx.fill();
        // два расходящихся кольца
        for (let r = 0; r < 2; r++) {
            const ph = (timeNow * 0.75 + i * 0.31 + r * 0.5) % 1;
            ctx.beginPath();
            ctx.arc(gx, gy, 12 + ph * 34, 0, Math.PI * 2);
            ctx.globalAlpha = (1 - ph) * 0.85;
            ctx.strokeStyle = isT ? '#fde68a' : '#7dd3fc';
            ctx.lineWidth = 3 - ph * 1.6;
            ctx.stroke();
        }
        // искры-блики вокруг
        for (let k = 0; k < 4; k++) {
            const a = timeNow * 1.1 + k * (Math.PI / 2) + i * 1.3;
            const rr = 26 + Math.sin(timeNow * 2 + k * 1.7 + i) * 6;
            const tw = 0.5 + 0.5 * Math.sin(timeNow * 5 + k * 2.1 + i);
            drawStar4(gx + Math.cos(a) * rr, gy + Math.sin(a) * rr * 0.8 - 3, 3 + tw * 4, 0.35 + tw * 0.6, '#e0f2fe');
        }
    });
    ctx.restore();
    if (target) {
        // крупная стрелка с лёгким покачиванием и свечением
        const bounce = Math.abs(Math.sin(timeNow * 4)) * 9;
        const ax = target.x * CELL_SIZE, ay = target.y * CELL_SIZE - 46 - bounce;
        ctx.save();
        ctx.shadowColor = '#f59e0b';
        ctx.shadowBlur = 18;
        ctx.fillStyle = '#fde047';
        ctx.strokeStyle = '#fff7cc';
        ctx.lineWidth = 2;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(ax - 7, ay - 16); ctx.lineTo(ax + 7, ay - 16); ctx.lineTo(ax + 7, ay - 4);
        ctx.lineTo(ax + 15, ay - 4); ctx.lineTo(ax, ay + 13); ctx.lineTo(ax - 15, ay - 4);
        ctx.lineTo(ax - 7, ay - 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
    }
}

// --- Дорожка к порталу после его открытия (камера не двигается, а игрок видит, куда идти) ---
function drawPortalTrail(timeNow) {
    if (!portalReveal || !portal.active) return;
    const t = portalReveal.t;
    if (t < 0.6) return;
    const fadeIn = Math.min(1, (t - 0.6) / 0.4), fadeOut = t > 4.6 ? Math.max(0, (5.2 - t) / 0.6) : 1;   // ≈ 4 секунды в полную силу
    drawTrail(findObjectivePath('portal'), timeNow, 0.95 * fadeIn * fadeOut, '#f5d0fe', '#d946ef');
}

// --- Эффектное открытие портала: волны, световой столб, «выскакивание» из ничего ---
function drawPortalWithReveal(timeNow) {
    const px = portal.x * CELL_SIZE, py = portal.y * CELL_SIZE;
    if (!portalReveal) { drawPortal(px, py, portal.active, portal.angle); return; }
    const t = portalReveal.t;
    const TAU = Math.PI * 2;
    // 3. сам портал: «пружинистое» появление с закруткой
    const u = Math.min(1, t / 0.7), c1 = 1.70158, c3 = c1 + 1;
    const sc = u >= 1 ? 1 : 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2);
    ctx.save();
    ctx.translate(px, py);
    ctx.scale(Math.max(0.01, sc), Math.max(0.01, sc));
    ctx.translate(-px, -py);
    drawPortal(px, py, true, portal.angle + (t < 1.2 ? (1.2 - t) * 9 : 0));
    ctx.restore();
}

// Световые эффекты открытия портала рисуются поверх стен, чтобы вспышку и столб света не обрезало
function drawPortalRevealFx(timeNow) {
    if (!portalReveal) return;
    const px = portal.x * CELL_SIZE, py = portal.y * CELL_SIZE;
    const t = portalReveal.t;
    const TAU = Math.PI * 2;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    // 1. ослепительная вспышка в момент открытия
    if (t < 0.8) {
        const k = t / 0.8, r = 40 + k * 190;
        const g = ctx.createRadialGradient(px, py, 0, px, py, r);
        g.addColorStop(0, `rgba(255,255,255,${(1 - k) * 0.95})`);
        g.addColorStop(0.3, `rgba(244,194,255,${(1 - k) * 0.65})`);
        g.addColorStop(1, 'rgba(168,85,247,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(px, py, r, 0, TAU); ctx.fill();
    }
    // 2. столб света: широкое свечение, яркое ядро и бегущие вверх штрихи
    if (t < 2.8) {
        const fade = t < 0.25 ? t / 0.25 : Math.max(0, 1 - (t - 0.25) / 2.55);
        const h = 300, w = 46 + Math.sin(timeNow * 9) * 4;
        const g = ctx.createLinearGradient(0, py - h, 0, py + 12);
        g.addColorStop(0, 'rgba(232,121,249,0)');
        g.addColorStop(0.55, `rgba(232,121,249,${0.45 * fade})`);
        g.addColorStop(1, `rgba(255,236,190,${0.9 * fade})`);
        ctx.fillStyle = g;
        ctx.fillRect(px - w / 2, py - h, w, h + 12);
        const g2 = ctx.createLinearGradient(0, py - h * 0.8, 0, py + 12);
        g2.addColorStop(0, 'rgba(255,255,255,0)');
        g2.addColorStop(1, `rgba(255,255,255,${0.85 * fade})`);
        ctx.fillStyle = g2;
        ctx.fillRect(px - w * 0.17, py - h * 0.8, w * 0.34, h * 0.8 + 12);
        for (let i = 0; i < 7; i++) {
            const yy = (timeNow * 190 + i * 47) % h;
            const xx = px + Math.sin(i * 2.4) * w * 0.4;
            ctx.globalAlpha = fade * (1 - yy / h) * 0.9;
            ctx.fillStyle = '#fff3c4';
            ctx.fillRect(xx - 1.5, py - yy - 14, 3, 14);
        }
        ctx.globalAlpha = 1;
    }
    ctx.restore();
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    // 4. расходящиеся волны (4 штуки, розовые и золотые)
    for (let i = 0; i < 4; i++) {
        const tt = t - i * 0.2 - 0.05;
        if (tt <= 0 || tt >= 1.6) continue;
        ctx.beginPath();
        ctx.arc(px, py, 20 + tt * 210, 0, TAU);
        ctx.lineWidth = Math.max(1, 6 - tt * 3.6);
        ctx.strokeStyle = (i % 2 ? 'rgba(251,191,36,' : 'rgba(240,171,252,') + (1 - tt / 1.6) * 0.9 + ')';
        ctx.stroke();
    }
    // 5. искры по спирали, разлетающиеся от портала
    if (t < 2.4) {
        for (let i = 0; i < 22; i++) {
            const k = (t * 0.9 + i * 0.045) % 1;
            const a = i * 2.399 + t * 2.4;
            const rr = 18 + k * 95;
            const al = (1 - k) * Math.min(1, t * 3) * (t > 1.8 ? (2.4 - t) / 0.6 : 1);
            drawStar4(px + Math.cos(a) * rr, py + Math.sin(a) * rr - k * 30, 2.5 + (1 - k) * 4.5, al, i % 3 === 0 ? '#fde68a' : '#f5d0fe');
        }
    }
    // 6. руны-огоньки, кружащиеся вокруг портала
    if (t > 0.5) {
        const fa = Math.min(1, (t - 0.5) / 0.5) * (t > 4.6 ? Math.max(0, (5.2 - t) / 0.6) : 1);
        for (let i = 0; i < 8; i++) {
            const a = timeNow * 2.2 + i * TAU / 8;
            ctx.globalAlpha = fa * (0.55 + 0.45 * Math.sin(timeNow * 6 + i));
            ctx.fillStyle = i % 2 ? '#fbbf24' : '#f0abfc';
            ctx.shadowColor = ctx.fillStyle;
            ctx.shadowBlur = 10;
            ctx.beginPath();
            ctx.arc(px + Math.cos(a) * 42, py + Math.sin(a) * 42, 3.2, 0, TAU);
            ctx.fill();
        }
    }
    ctx.restore();
}

function drawPortal(px, py, active, angle) {
    ctx.save();
    ctx.translate(px, py);

    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, Math.PI * 2);
    ctx.fillStyle = active ? '#3b0764' : '#1e1b4b';
    ctx.fill();
    ctx.strokeStyle = active ? '#d8b4fe' : '#4338ca';
    ctx.lineWidth = 3;
    ctx.stroke();

    if (active) {
        const glow = ctx.createRadialGradient(0, 0, 5, 0, 0, 60);
        glow.addColorStop(0, 'rgba(232, 121, 249, 0.7)');
        glow.addColorStop(0.5, 'rgba(168, 85, 247, 0.3)');
        glow.addColorStop(1, 'transparent');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, 60, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.rotate(angle);
        for (let i = 0; i < 4; i++) {
            ctx.rotate(Math.PI / 2);
            ctx.beginPath();
            ctx.arc(12, 0, 8, 0, Math.PI);
            ctx.strokeStyle = '#f472b6';
            ctx.lineWidth = 3;
            ctx.stroke();
        }
        ctx.restore();

    } else {
        ctx.fillStyle = '#94a3b8';
        ctx.font = '20px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('🔒', 0, 1);
    }

    ctx.restore();

}

function drawGem(px, py, gem) {
    const bob = Math.sin(gem.floatOffset) * 5;
    ctx.save();
    ctx.translate(px, py - 3 + bob);

    ctx.beginPath();
    ctx.ellipse(0, 10 - bob, 10, 5, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.fill();

    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 22);
    glow.addColorStop(0, 'rgba(56, 189, 248, 0.6)');
    glow.addColorStop(1, 'transparent');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(0, -13);
    ctx.lineTo(10, -3);
    ctx.lineTo(0, 11);
    ctx.lineTo(-10, -3);
    ctx.closePath();

    const g = ctx.createLinearGradient(-10, -13, 10, 11);
    g.addColorStop(0, '#bae6fd');
    g.addColorStop(0.5, '#38bdf8');
    g.addColorStop(1, '#0284c7');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(4, -3);
    ctx.lineTo(0, 3);
    ctx.closePath();
    ctx.fill();

    ctx.restore();

}

function drawKey(px, py, keyObj) {
    const palette = KEY_COLORS[keyObj.color] || KEY_COLORS.gold;
    const bob = Math.sin(keyObj.floatOffset) * 4;

    ctx.save();
    ctx.translate(px, py - 2 + bob);

    // Тень
    ctx.beginPath();
    ctx.ellipse(0, 11 - bob, 9, 4, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.fill();

    // Свечение
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 22);
    glow.addColorStop(0, palette.main + 'aa');
    glow.addColorStop(1, 'transparent');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();

    // Кольцо ключа
    ctx.strokeStyle = palette.main;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(-6, 0, 5.5, 0, Math.PI * 2);
    ctx.stroke();

    // Стержень и зубцы ключа
    ctx.beginPath();
    ctx.moveTo(-0.5, 0);
    ctx.lineTo(11, 0);
    ctx.moveTo(7, 0);
    ctx.lineTo(7, 5);
    ctx.moveTo(10.5, 0);
    ctx.lineTo(10.5, 4);
    ctx.stroke();

    // Блик
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-7.5, -1.5, 1.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

}

function drawDoor(door, timeNow) {
    const px = door.x * CELL_SIZE;
    const py = door.y * CELL_SIZE;
    const palette = KEY_COLORS[door.color] || KEY_COLORS.gold;

    ctx.save();
    if (door.opened) {
        // Открытая дверь: едва заметный порожек на полу
        ctx.fillStyle = 'rgba(148, 163, 184, 0.14)';
        ctx.fillRect(px + 6, py + CELL_SIZE / 2 - 4, CELL_SIZE - 12, 8);
        ctx.restore();

        return;
    }

    // Основа решётки (тёмный металл + цветной замок)
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fillRect(px + 4, py + 4, CELL_SIZE - 8, CELL_SIZE - 8);

    // Вертикальные прутья решётки
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 4;
    for (let i = 1; i <= 4; i++) {
        const bx = px + (CELL_SIZE / 5) * i;
        ctx.beginPath();
        ctx.moveTo(bx, py + 6);
        ctx.lineTo(bx, py + CELL_SIZE - 6);
        ctx.stroke();
    }

    // Горизонтальные перекладины
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(px + 6, py + 16);
    ctx.lineTo(px + CELL_SIZE - 6, py + 16);
    ctx.moveTo(px + 6, py + CELL_SIZE - 16);
    ctx.lineTo(px + CELL_SIZE - 6, py + CELL_SIZE - 16);
    ctx.stroke();

    // Цветная руна/замок в центре
    const pulse = 0.75 + Math.sin(timeNow * 4) * 0.25;
    ctx.fillStyle = palette.dark;
    ctx.beginPath();
    ctx.arc(px + CELL_SIZE / 2, py + CELL_SIZE / 2, 11, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = palette.main;
    ctx.lineWidth = 2.5;
    ctx.globalAlpha = pulse;
    ctx.stroke();

    ctx.fillStyle = palette.main;
    ctx.beginPath();
    ctx.arc(px + CELL_SIZE / 2, py + CELL_SIZE / 2, 4.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

}

function drawPlayer(px, py, bounce) {
    const b = Math.abs(Math.sin(bounce)) * 3.5;
    const isGhost = playerInvisible;

    ctx.save();
    ctx.translate(px, py - b);

    // 1. Тень под воином (остается горизонтальной на полу)
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, b + 6, 16, 9, 0, 0, Math.PI * 2);
    ctx.fillStyle = isGhost ? 'rgba(56, 189, 248, 0.22)' : 'rgba(0, 0, 0, 0.45)';
    ctx.fill();
    ctx.restore();

    // 2. Режим невидимости (призрачное мерцание) или укрытие в тени
    if (isGhost) {
        const pulse = 0.35 + Math.abs(Math.sin(performance.now() * 0.005)) * 0.25;
        ctx.globalAlpha = pulse;
    } else if (shieldGrace > 0) {
        // Неуязвимость после поломки щита: частое мигание
        ctx.globalAlpha = 0.45 + Math.abs(Math.sin(performance.now() * 0.02)) * 0.4;
    }

    // 3. Поворот воина в сторону движения
    ctx.rotate(player.angle);

    // 4. Развевающийся плащ за спиной
    const capeWave = Math.sin(bounce * 1.5) * 3;
    ctx.beginPath();
    ctx.moveTo(-6, -9);
    ctx.quadraticCurveTo(-19 + capeWave, 0, -6, 9);
    ctx.closePath();
    ctx.fillStyle = isGhost ? '#0284c7' : '#991b1b';
    ctx.fill();
    ctx.strokeStyle = isGhost ? '#38bdf8' : '#7f1d1d';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // 5. Стальные наплечники (Pauldrons)
    // Левый наплечник (со стороны щита)
    const pGradL = ctx.createLinearGradient(-4, -15, 6, -7);
    pGradL.addColorStop(0, isGhost ? '#bae6fd' : '#f1f5f9');
    pGradL.addColorStop(0.5, isGhost ? '#38bdf8' : '#64748b');
    pGradL.addColorStop(1, isGhost ? '#0369a1' : '#334155');
    ctx.beginPath();
    ctx.ellipse(0, -12, 6.5, 4.5, -0.2, 0, Math.PI * 2);
    ctx.fillStyle = pGradL;
    ctx.fill();
    ctx.strokeStyle = isGhost ? '#7dd3fc' : '#1e293b';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Правый наплечник (со стороны меча)
    const pGradR = ctx.createLinearGradient(-4, 7, 6, 15);
    pGradR.addColorStop(0, isGhost ? '#bae6fd' : '#f1f5f9');
    pGradR.addColorStop(0.5, isGhost ? '#38bdf8' : '#64748b');
    pGradR.addColorStop(1, isGhost ? '#0369a1' : '#334155');
    ctx.beginPath();
    ctx.ellipse(0, 12, 6.5, 4.5, 0.2, 0, Math.PI * 2);
    ctx.fillStyle = pGradR;
    ctx.fill();
    ctx.strokeStyle = isGhost ? '#7dd3fc' : '#1e293b';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // 6. РЫЦАРСКИЙ ЩИТ (в левой руке)
    ctx.save();
    ctx.translate(4, -14);
    ctx.beginPath();
    ctx.moveTo(-6, -6);
    ctx.lineTo(10, -5);
    ctx.lineTo(16, 0); // остриё щита
    ctx.lineTo(10, 5);
    ctx.lineTo(-6, 6);
    ctx.closePath();
    const shieldGrad = ctx.createLinearGradient(-6, -6, 16, 6);
    shieldGrad.addColorStop(0, isGhost ? '#0369a1' : '#1e3a8a');
    shieldGrad.addColorStop(1, isGhost ? '#0c4a6e' : '#1e1b4b');
    ctx.fillStyle = shieldGrad;
    ctx.fill();
    // Золотой кант щита
    ctx.strokeStyle = isGhost ? '#38bdf8' : '#fbbf24';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    // Золотой крест на щите
    ctx.strokeStyle = isGhost ? '#bae6fd' : '#fde047';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.lineTo(11, 0);
    ctx.moveTo(5, -3);
    ctx.lineTo(5, 3);
    ctx.stroke();
    ctx.restore();

    // 7. СТАЛЬНОЙ МЕЧ (в правой руке)
    ctx.save();
    ctx.translate(3, 13);
    // Клинок из полированной стали
    const bladeGrad = ctx.createLinearGradient(0, -2, 23, 2);
    bladeGrad.addColorStop(0, '#ffffff');
    bladeGrad.addColorStop(0.4, isGhost ? '#7dd3fc' : '#cbd5e1');
    bladeGrad.addColorStop(1, isGhost ? '#0284c7' : '#64748b');
    ctx.beginPath();
    ctx.moveTo(-1, -2.2);
    ctx.lineTo(20, -1.3);
    ctx.lineTo(25, 0); // остриё меча
    ctx.lineTo(20, 1.3);
    ctx.lineTo(-1, 2.2);
    ctx.closePath();
    ctx.fillStyle = bladeGrad;
    ctx.fill();
    ctx.strokeStyle = isGhost ? '#bae6fd' : '#475569';
    ctx.lineWidth = 0.8;
    ctx.stroke();
    // Золотая гарда (крестовина)
    ctx.fillStyle = isGhost ? '#7dd3fc' : '#fbbf24';
    ctx.fillRect(-2, -6, 2.8, 12);
    ctx.strokeStyle = isGhost ? '#0284c7' : '#92400e';
    ctx.lineWidth = 0.8;
    ctx.strokeRect(-2, -6, 2.8, 12);
    // Рукоять и золотое яблоко (поммель)
    ctx.fillStyle = '#78350f';
    ctx.fillRect(-7, -1.3, 5, 2.6);
    ctx.beginPath();
    ctx.arc(-8, 0, 2, 0, Math.PI * 2);
    ctx.fillStyle = isGhost ? '#bae6fd' : '#f59e0b';
    ctx.fill();
    ctx.restore();

    // 8. РЫЦАРСКИЙ ШЛЕМ (как на фото)
    // Металлический купол шлема с полированным градиентом
    const helmGrad = ctx.createRadialGradient(-3, -2, 2, 0, 0, 12);
    helmGrad.addColorStop(0, isGhost ? '#f0f9ff' : '#f8fafc');
    helmGrad.addColorStop(0.35, isGhost ? '#7dd3fc' : '#94a3b8');
    helmGrad.addColorStop(0.85, isGhost ? '#0284c7' : '#475569');
    helmGrad.addColorStop(1, isGhost ? '#0c4a6e' : '#1e293b');

    ctx.beginPath();
    ctx.arc(0, 0, 11.5, 0, Math.PI * 2);
    ctx.fillStyle = helmGrad;
    ctx.fill();
    ctx.strokeStyle = isGhost ? '#38bdf8' : '#0f172a';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Заострённое забрало (Visor)
    ctx.beginPath();
    ctx.moveTo(3, -9.5);
    ctx.lineTo(13, 0); // нос забрала
    ctx.lineTo(3, 9.5);
    ctx.closePath();
    const visorGrad = ctx.createLinearGradient(3, -9.5, 13, 0);
    visorGrad.addColorStop(0, isGhost ? '#bae6fd' : '#cbd5e1');
    visorGrad.addColorStop(1, isGhost ? '#0284c7' : '#334155');
    ctx.fillStyle = visorGrad;
    ctx.fill();
    ctx.strokeStyle = isGhost ? '#7dd3fc' : '#0f172a';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Вертикальные прорези забрала (дыхательные щели как на референсе!)
    ctx.strokeStyle = isGhost ? '#0369a1' : '#0f172a';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(6, -4.5); ctx.lineTo(9.5, -2);
    ctx.moveTo(7, 0); ctx.lineTo(11, 0);
    ctx.moveTo(6, 4.5); ctx.lineTo(9.5, 2);
    ctx.stroke();

    // 9. ЛАТУННОЕ КРЕПЛЕНИЕ НА МАКУШКЕ (как на фото)
    ctx.beginPath();
    ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = isGhost ? '#7dd3fc' : '#fbbf24';
    ctx.fill();
    ctx.strokeStyle = isGhost ? '#0284c7' : '#b45309';
    ctx.lineWidth = 1;
    ctx.stroke();

    // 10. РОСКОШНОЕ КРАСНОЕ ПЕРО (Султан из перьев, струящийся назад)
    const featherSway = Math.sin(bounce * 1.5) * 2.5;
    ctx.save();
    // Нижний бархатно-бордовый слой
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-9, -10 + featherSway, -20, -7 + featherSway, -24, featherSway);
    ctx.bezierCurveTo(-20, 7 + featherSway, -9, 10 + featherSway, 0, 0);
    ctx.fillStyle = isGhost ? '#0284c7' : '#991b1b';
    ctx.fill();

    // Средний яркий алый слой
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-7, -7 + featherSway, -17, -4 + featherSway, -21, featherSway);
    ctx.bezierCurveTo(-17, 4 + featherSway, -7, 7 + featherSway, 0, 0);
    ctx.fillStyle = isGhost ? '#38bdf8' : '#ef4444';
    ctx.fill();

    // Верхние тонкие волокна и блики перьев
    ctx.strokeStyle = isGhost ? '#bae6fd' : '#fca5a5';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-10, -3 + featherSway, -18, featherSway);
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-9, 3 + featherSway, -16, 2 + featherSway);
    ctx.stroke();
    ctx.restore();

    ctx.restore();

    // 11. Таймер невидимости над героем
    if (isGhost && invisibilityTimer > 0) {
        ctx.save();
        ctx.globalAlpha = 0.95;
        ctx.font = 'bold 13px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillStyle = '#38bdf8';
        ctx.shadowColor = '#0ea5e9';
        ctx.shadowBlur = 8;
        ctx.fillText(`👁 ${Math.ceil(invisibilityTimer)}с`, px, py - b - 20);
        ctx.restore();

    }
}

// Отрисовка крутого тёмного надзирателя с фонарём и секирой
function drawGuard(guard, timeNow) {
    const gpx = guard.x * CELL_SIZE;
    const gpy = guard.y * CELL_SIZE;

    // --- 1. Луч фонаря (строго вперед на viewDist клеток) ---
    ctx.save();
    ctx.translate(gpx, gpy);
    ctx.rotate(guard.angle);

    const coneLength = (guard.viewDist || 3.0) * CELL_SIZE;
    const halfAngle = (guard.viewAngle || 0.44) / 2;

    const coneGrad = ctx.createRadialGradient(10, -10, 5, 0, 0, coneLength);
    const alertAlpha = guard.alertFlash > 0 ? 0.7 : 0.22;
    const alertColor = guard.alertFlash > 0 ? '255, 40, 40' : '255, 70, 70';
    coneGrad.addColorStop(0, `rgba(${alertColor}, ${alertAlpha})`);
    coneGrad.addColorStop(0.8, `rgba(${alertColor}, ${alertAlpha * 0.4})`);
    coneGrad.addColorStop(1, 'rgba(255, 0, 0, 0)');
    ctx.fillStyle = coneGrad;

    ctx.beginPath();
    ctx.moveTo(10, -10);
    ctx.arc(0, 0, coneLength, -halfAngle, halfAngle);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = `rgba(${alertColor}, ${alertAlpha * 0.5})`;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.restore();

    // --- 2. Тело и экипировка тёмного надзирателя ---
    ctx.save();
    ctx.translate(gpx, gpy);

    // Тень
    ctx.beginPath();
    ctx.ellipse(0, 8, 16, 9, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.fill();

    // Поворачиваем надзирателя по направлению движения
    ctx.rotate(guard.angle);

    // Шипастые обсидиановые наплечники
    // Левый наплечник (с фонарём)
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.ellipse(0, -13, 7, 5, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Правый наплечник (с секирой)
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.ellipse(0, 13, 7, 5, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // ФОНАРЬ НАДЗИРАТЕЛЯ (в левой руке)
    ctx.save();
    ctx.translate(11, -11);
    // Кованая железная клетка фонаря
    ctx.fillStyle = '#090d16';
    ctx.fillRect(-4, -4, 8, 8);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(-4, -4, 8, 8);
    // Горящий багровый кристалл внутри фонаря
    const lanternPulse = Math.sin(timeNow * 8) * 2;
    const coreGrad = ctx.createRadialGradient(0, 0, 1, 0, 0, 6);
    coreGrad.addColorStop(0, '#fef08a');
    coreGrad.addColorStop(0.5, '#ef4444');
    coreGrad.addColorStop(1, 'rgba(220, 38, 38, 0)');
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 4 + lanternPulse * 0.3, 0, Math.PI * 2);
    ctx.fill();
    // Верхнее кольцо фонаря
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, -6, 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // ТЁМНАЯ СЕКИРА НАДЗИРАТЕЛЯ (в правой руке)
    ctx.save();
    ctx.translate(2, 13);
    // Рукоять секиры
    ctx.fillStyle = '#292524';
    ctx.fillRect(-6, -1.2, 14, 2.4);
    // Изогнутое лезвие секиры
    ctx.beginPath();
    ctx.moveTo(8, -6);
    ctx.quadraticCurveTo(18, 0, 8, 6);
    ctx.lineTo(5, 3);
    ctx.lineTo(5, -3);
    ctx.closePath();
    ctx.fillStyle = '#1e293b';
    ctx.fill();
    ctx.strokeStyle = guard.alertFlash > 0 ? '#ef4444' : '#7f1d1d';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();

    // ТЁМНЫЙ ШЛЕМ НАДЗИРАТЕЛЯ
    const gHelmGrad = ctx.createRadialGradient(-3, -2, 2, 0, 0, 12);
    gHelmGrad.addColorStop(0, '#334155');
    gHelmGrad.addColorStop(0.5, '#1e293b');
    gHelmGrad.addColorStop(1, '#090d16');

    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fillStyle = gHelmGrad;
    ctx.fill();
    ctx.strokeStyle = guard.alertFlash > 0 ? '#ef4444' : '#450a0a';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Зловещие рога/шипы на шлеме
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#991b1b';
    ctx.lineWidth = 1.2;
    // Левый шип
    ctx.beginPath();
    ctx.moveTo(-2, -11);
    ctx.lineTo(-8, -16);
    ctx.lineTo(-6, -9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Правый шип
    ctx.beginPath();
    ctx.moveTo(-2, 11);
    ctx.lineTo(-8, 16);
    ctx.lineTo(-6, 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Светящаяся багровая прорезь для глаз (Menacing visor slit)
    const eyeAlpha = guard.alertFlash > 0 ? 1 : 0.85;
    ctx.strokeStyle = `rgba(239, 68, 68, ${eyeAlpha})`;
    ctx.lineWidth = 2.5;
    ctx.shadowColor = '#ef4444';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(6, 0, 5, -0.6, 0.6);
    ctx.stroke();
    ctx.shadowBlur = 0; // сброс тени

    // Восклицательный знак при тревоге
    if (guard.alertFlash > 0.1) {
        ctx.save();
        ctx.rotate(-guard.angle); // не вращаем восклицательный знак
        ctx.globalAlpha = Math.min(1, guard.alertFlash);
        ctx.font = 'bold 22px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillStyle = '#fbbf24';
        ctx.shadowColor = '#f59e0b';
        ctx.shadowBlur = 10;
        ctx.fillText('❗', 0, -22);
        ctx.restore();

    }

    ctx.restore();

}

// --- Отрисовка новых механик ---
let fogCanvas = null;
let fogCtx = null;

function drawSpikeTile(spike, time) {
    const px = spike.x * CELL_SIZE;
    const py = spike.y * CELL_SIZE;
    const state = getSpikeState(spike, time);
    const cols = 3;
    const step = CELL_SIZE / (cols + 1);

    ctx.save();
    for (let r = 1; r <= cols; r++) {
        for (let c = 1; c <= cols; c++) {
            const cx = px + c * step;
            const cy = py + r * step;

            // Отверстие в полу
            ctx.beginPath();
            ctx.arc(cx, cy, 4.2, 0, Math.PI * 2);
            ctx.fillStyle = '#090d16';
            ctx.fill();
            if (state === 'warning') {
                ctx.strokeStyle = 'rgba(245, 158, 11, 0.85)';
                ctx.lineWidth = 1.6;
                ctx.stroke();
            } else {
                ctx.strokeStyle = '#334155';
                ctx.lineWidth = 1;
                ctx.stroke();
            }

            if (state === 'active') {
                // Острый стальной шип
                ctx.beginPath();
                ctx.moveTo(cx - 4, cy + 2);
                ctx.lineTo(cx, cy - 9);
                ctx.lineTo(cx + 4, cy + 2);
                ctx.closePath();
                ctx.fillStyle = '#cbd5e1';
                ctx.fill();
                ctx.strokeStyle = '#475569';
                ctx.lineWidth = 1;
                ctx.stroke();

                // Красный кончик
                ctx.beginPath();
                ctx.moveTo(cx - 1.8, cy - 4);
                ctx.lineTo(cx, cy - 9);
                ctx.lineTo(cx + 1.8, cy - 4);
                ctx.closePath();
                ctx.fillStyle = '#ef4444';
                ctx.fill();
            }
        }
    }
    ctx.restore();
}

function drawShadowOrb(orb, timeNow) {
    if (orb.collected) return;
    const cx = (orb.x + 0.5) * CELL_SIZE;
    const cy = (orb.y + 0.5) * CELL_SIZE;
    const bob = Math.sin(timeNow * 2.4 + orb.x * 1.3) * 3;
    const pulse = 0.5 + 0.5 * Math.sin(timeNow * 3.2);

    ctx.save();

    // Свечение на полу (хорошо заметно даже в тёмных залах)
    const halo = ctx.createRadialGradient(cx, cy, 2, cx, cy, CELL_SIZE * 0.8);
    halo.addColorStop(0, `rgba(167, 139, 250, ${0.42 + pulse * 0.2})`);
    halo.addColorStop(1, 'rgba(167, 139, 250, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, CELL_SIZE * 0.8, 0, Math.PI * 2);
    ctx.fill();

    // Тень сферы на полу
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 12, 9 - bob * 0.2, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Вращающееся кольцо вокруг сферы
    ctx.strokeStyle = `rgba(221, 214, 254, ${0.55 + pulse * 0.3})`;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(cx, cy + bob, 17, 6.5, timeNow * 1.4, 0, Math.PI * 2);
    ctx.stroke();

    // Сама сфера
    const sg = ctx.createRadialGradient(cx - 4, cy + bob - 5, 1.5, cx, cy + bob, 12);
    sg.addColorStop(0, '#f5f3ff');
    sg.addColorStop(0.45, '#a78bfa');
    sg.addColorStop(1, '#4c1d95');
    ctx.shadowColor = '#8b5cf6';
    ctx.shadowBlur = 16;
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(cx, cy + bob, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Искры, летающие вокруг
    ctx.fillStyle = '#ede9fe';
    for (let i = 0; i < 3; i++) {
        const ang = timeNow * 1.8 + i * (Math.PI * 2 / 3);
        ctx.globalAlpha = 0.5 + 0.5 * Math.sin(timeNow * 5 + i);
        ctx.beginPath();
        ctx.arc(cx + Math.cos(ang) * 20, cy + bob + Math.sin(ang) * 9, 1.8, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();
}

function drawTeleportRune(pos, color, timeNow, cd) {
    const cx = (pos.x + 0.5) * CELL_SIZE;
    const cy = (pos.y + 0.5) * CELL_SIZE;
    const main = color === 'amber' ? '#fbbf24' : '#38bdf8';
    const glow = color === 'amber' ? 'rgba(251, 191, 36, 0.28)' : 'rgba(56, 189, 248, 0.28)';

    const charging = cd > 0;
    ctx.save();
    ctx.translate(cx, cy);
    if (charging) ctx.globalAlpha = 0.4;

    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 26);
    g.addColorStop(0, glow);
    g.addColorStop(1, 'transparent');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(timeNow * 1.1);
    ctx.strokeStyle = main;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.stroke();

    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.rotate(-timeNow * 2.2);
    ctx.strokeRect(-6, -6, 12, 12);
    ctx.restore();

    if (charging) {
        // кольцо заряда: заполняется по мере перезарядки
        const frac = 1 - cd / TELEPORT_RECHARGE;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
        ctx.beginPath(); ctx.arc(0, 0, 21, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = main;
        ctx.beginPath(); ctx.arc(0, 0, 21, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac); ctx.stroke();
        ctx.restore();
    }
}

// Цвет пары «плита ↔ барьер» определяется id плиты, чтобы связь читалась с первого взгляда
const PLATE_COLORS = [
    { main: '#34d399', glow: '#10b981', dark: '#064e3b' },
    { main: '#e879f9', glow: '#c026d3', dark: '#4a044e' },
    { main: '#fb923c', glow: '#ea580c', dark: '#7c2d12' },
    { main: '#a3e635', glow: '#65a30d', dark: '#365314' }
];

function getPlateColor(id) {
    return PLATE_COLORS[(((id || 1) - 1) % PLATE_COLORS.length + PLATE_COLORS.length) % PLATE_COLORS.length];
}

function drawPlate(plate, timeNow) {
    const cx = (plate.x + 0.5) * CELL_SIZE;
    const cy = (plate.y + 0.5) * CELL_SIZE;
    const col = getPlateColor(plate.id);
    const size = plate.pressed ? 24 : 28;

    ctx.save();
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(cx - 17, cy - 17, 34, 34);

    ctx.strokeStyle = col.main;
    ctx.lineWidth = plate.pressed ? 1.5 : 2.5;
    ctx.globalAlpha = plate.pressed ? 0.55 : 1;
    ctx.strokeRect(cx - size / 2, cy - size / 2, size, size);

    ctx.fillStyle = col.main;
    ctx.globalAlpha = plate.pressed ? 0.14 : 0.24;
    ctx.fillRect(cx - size / 2 + 2, cy - size / 2 + 2, size - 4, size - 4);

    // Рисунок-руна в цвет барьера: ромб с точкой (у нажатой плиты — тусклый)
    ctx.globalAlpha = plate.pressed ? 0.35 : 0.8;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 8);
    ctx.lineTo(cx + 8, cy);
    ctx.lineTo(cx, cy + 8);
    ctx.lineTo(cx - 8, cy);
    ctx.closePath();
    ctx.stroke();

    if (!plate.pressed) {
        ctx.globalAlpha = 0.55 + Math.sin(timeNow * 4) * 0.35;
        ctx.shadowColor = col.glow;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(cx, cy, 3.5, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();
}

// Ориентация барьера: решётка всегда лежит поперёк прохода (от стены до стены)
function getBarrierAxis(bar) {
    if (bar.axis) return bar.axis;
    const m = window.LEVELS[currentLevelIndex].map;
    const wall = (x, y) => y < 0 || y >= m.length || x < 0 || x >= m[0].length || m[y][x] === 1 || m[y][x] === 3;
    const wallsLR = wall(bar.x - 1, bar.y) && wall(bar.x + 1, bar.y);
    const wallsUD = wall(bar.x, bar.y - 1) && wall(bar.x, bar.y + 1);
    // 'h' — решётка тянется по горизонтали (проход идёт вертикально), 'v' — по вертикали
    bar.axis = (wallsLR && !wallsUD) ? 'h' : 'v';
    return bar.axis;
}

function drawBarrier(bar, timeNow) {
    const col = getPlateColor(bar.plateId);
    const half = CELL_SIZE / 2 - 2;
    const depth = 9;
    const pulse = 0.65 + Math.sin(timeNow * 6) * 0.25;

    ctx.save();
    ctx.translate((bar.x + 0.5) * CELL_SIZE, (bar.y + 0.5) * CELL_SIZE);
    if (getBarrierAxis(bar) === 'v') ctx.rotate(Math.PI / 2);

    // Излучатели у стен — остаются на месте и после открытия, чтобы помнить, где был барьер
    ctx.globalAlpha = bar.opened ? 0.35 : 1;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-half, -depth - 2, 9, depth * 2 + 4);
    ctx.fillRect(half - 9, -depth - 2, 9, depth * 2 + 4);
    ctx.fillStyle = col.main;
    ctx.shadowColor = col.glow;
    ctx.shadowBlur = bar.opened ? 0 : 10;
    ctx.fillRect(-half + 3, -4, 3, 8);
    ctx.fillRect(half - 6, -4, 3, 8);
    ctx.shadowBlur = 0;

    if (!bar.opened) {
        // Энергетическое поле между излучателями
        const x0 = -half + 9;
        const x1 = half - 9;
        ctx.globalAlpha = 0.16 + pulse * 0.1;
        ctx.fillStyle = col.main;
        ctx.fillRect(x0, -depth, x1 - x0, depth * 2);

        // Решётка: поперечные энергетические прутья
        ctx.globalAlpha = pulse;
        ctx.strokeStyle = col.main;
        ctx.shadowColor = col.glow;
        ctx.shadowBlur = 10;
        ctx.lineWidth = 2.5;
        const bars = 6;
        for (let i = 0; i <= bars; i++) {
            const bx = x0 + ((x1 - x0) / bars) * i;
            ctx.beginPath();
            ctx.moveTo(bx, -depth);
            ctx.lineTo(bx, depth);
            ctx.stroke();
        }
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x0, -depth);
        ctx.lineTo(x1, -depth);
        ctx.moveTo(x0, depth);
        ctx.lineTo(x1, depth);
        ctx.stroke();

        // Бегущий световой импульс
        ctx.shadowBlur = 0;
        const sweep = x0 + ((timeNow * 0.9) % 1) * (x1 - x0);
        ctx.globalAlpha = 0.85;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(sweep - 1.5, -depth, 3, depth * 2);
    }
    ctx.restore();
}

function drawStatue(statue, timeNow) {
    const px = statue.x * CELL_SIZE;
    const py = statue.y * CELL_SIZE;
    const viewDistPx = (statue.viewDist || 3.2) * CELL_SIZE;
    const halfAngle = statue.viewAngle || 0.44;

    ctx.save();
    ctx.translate(px, py);

    // 1. Красный конус обзора
    ctx.save();
    ctx.rotate(statue.angle);
    const blindPx = STATUE_BLIND_DIST * CELL_SIZE;
    const coneGrad = ctx.createRadialGradient(0, 0, blindPx, 0, 0, viewDistPx);
    const flash = statue.alertFlash > 0 ? 0.55 : 0.26;
    coneGrad.addColorStop(0, `rgba(239, 68, 68, ${flash})`);
    coneGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
    ctx.fillStyle = coneGrad;
    ctx.beginPath();
    ctx.arc(0, 0, viewDistPx, -halfAngle, halfAngle);
    ctx.arc(0, 0, blindPx, halfAngle, -halfAngle, true);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 2. Каменный пьедестал
    ctx.beginPath();
    ctx.arc(0, 0, 19, 0, Math.PI * 2);
    ctx.fillStyle = '#475569';
    ctx.fill();
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2;
    ctx.stroke();

    // 3. Поворачивающаяся каменная голова идола
    ctx.rotate(statue.angle);
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, Math.PI * 2);
    ctx.fillStyle = '#64748b';
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Рожки/наплечники идола
    ctx.fillStyle = '#334155';
    ctx.fillRect(-5, -15, 6, 4);
    ctx.fillRect(-5, 11, 6, 4);

    // Светящиеся красные глаза
    ctx.fillStyle = '#ef4444';
    ctx.shadowColor = '#ef4444';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(7, -4, 2.5, 0, Math.PI * 2);
    ctx.arc(7, 4, 2.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
}

function drawFogOfWar(torches, timeNow) {
    if (!fogCanvas) {
        fogCanvas = document.createElement('canvas');
        fogCtx = fogCanvas.getContext('2d');
    }
    if (fogCanvas.width !== W || fogCanvas.height !== H) {
        fogCanvas.width = W;
        fogCanvas.height = H;
    }

    fogCtx.clearRect(0, 0, W, H);
    fogCtx.globalCompositeOperation = 'source-over';
    fogCtx.fillStyle = 'rgba(4, 6, 12, 0.93)';
    fogCtx.fillRect(0, 0, W, H);

    fogCtx.globalCompositeOperation = 'destination-out';
    const offsetX = W / 2 - camera.x;
    const offsetY = H / 2 - camera.y;

    // Свет вокруг игрока
    const pX = player.x * CELL_SIZE + offsetX;
    const pY = player.y * CELL_SIZE + offsetY;
    const pRad = CELL_SIZE * 3.8 + Math.sin(timeNow * 5) * 3;
    const pGrad = fogCtx.createRadialGradient(pX, pY, CELL_SIZE * 1.1, pX, pY, pRad);
    pGrad.addColorStop(0, 'rgba(0,0,0,1)');
    pGrad.addColorStop(1, 'rgba(0,0,0,0)');
    fogCtx.fillStyle = pGrad;
    fogCtx.beginPath();
    fogCtx.arc(pX, pY, pRad, 0, Math.PI * 2);
    fogCtx.fill();

    // Свет от факелов
    for (const t of torches) {
        const tx = (t.x + 0.5) * CELL_SIZE + offsetX;
        const ty = (t.y + 0.5) * CELL_SIZE + offsetY;
        const tRad = CELL_SIZE * 2.1;
        const tGrad = fogCtx.createRadialGradient(tx, ty, 10, tx, ty, tRad);
        tGrad.addColorStop(0, 'rgba(0,0,0,0.85)');
        tGrad.addColorStop(1, 'rgba(0,0,0,0)');
        fogCtx.fillStyle = tGrad;
        fogCtx.beginPath();
        fogCtx.arc(tx, ty, tRad, 0, Math.PI * 2);
        fogCtx.fill();
    }

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(fogCanvas, 0, 0, canvas.width, canvas.height);
    ctx.restore();
}

// Аура щита вокруг рыцаря
function drawShieldAura(px, py, timeNow) {
    if (!shieldActive && shieldGrace <= 0) return;
    ctx.save();
    ctx.translate(px, py);
    if (shieldActive) {
        const pulse = 0.5 + Math.sin(timeNow * 3) * 0.12;
        ctx.strokeStyle = `rgba(251, 191, 36, ${pulse + 0.15})`;
        ctx.fillStyle = `rgba(125, 211, 252, ${pulse * 0.16})`;
        ctx.shadowColor = '#7dd3fc';
        ctx.shadowBlur = 8;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 21, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.rotate(timeNow * 1.2);
        ctx.setLineDash([6, 8]);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, 25, 0, Math.PI * 2);
        ctx.stroke();
    } else {
        const k = shieldGrace / SHIELD_GRACE_TIME;
        ctx.strokeStyle = `rgba(255, 255, 255, ${0.35 + Math.abs(Math.sin(timeNow * 18)) * 0.4})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 21 + (1 - k) * 12, 0, Math.PI * 2);
        ctx.stroke();
    }
    ctx.restore();
}

// Индикатор щита в левом нижнем углу
function drawShieldHud() {
    if (!shieldEnabled) return;
    let label, color, border;
    if (shieldGrace > 0) {
        label = `🛡 Неуязвим ${shieldGrace.toFixed(1)}с`;
        color = '#ffffff';
        border = 'rgba(255, 255, 255, 0.7)';
    } else if (shieldActive) {
        label = '🛡 Щит';
        color = '#fde68a';
        border = 'rgba(251, 191, 36, 0.8)';
    } else {
        label = '🛡 Щит сломан';
        color = '#64748b';
        border = 'rgba(100, 116, 139, 0.5)';
    }
    ctx.save();
    ctx.font = 'bold 13px sans-serif';
    const w = ctx.measureText(label).width + 20;
    const x = 12;
    const y = H - 40;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.strokeStyle = border;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x, y, w, 28, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + 10, y + 14);
    ctx.restore();
}

function render() {
    const dpr = window.devicePixelRatio || 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.fillStyle = '#080b12';
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.translate(W / 2 - camera.x, H / 2 - camera.y);

    const timeNow = performance.now() * 0.001;
    const levelData = window.LEVELS[currentLevelIndex];
    const curMap = levelData.map;

    // 1. Пол
    for (let y = 0; y < curMap.length; y++) {
        for (let x = 0; x < curMap[y].length; x++) {
            if (curMap[y][x] === 0 || curMap[y][x] === 2) drawFloor(x, y);
        }
    }

    // 1.5. Шипы, телепорты, плиты
    for (const sp of currentSpikes) {
        drawSpikeTile(sp, mechanicTime);
    }
    for (const tp of currentTeleports) {
        drawTeleportRune(tp.a, tp.color, timeNow, tp.cd);
        drawTeleportRune(tp.b, tp.color, timeNow, tp.cd);
    }
    for (const pl of currentPlates) {
        drawPlate(pl, timeNow);
    }

    // 2. Портал
    drawPortalWithReveal(timeNow);

    // 2.5. Двери (решётки) и магические барьеры
    for (const door of currentDoors) {
        drawDoor(door, timeNow);
    }
    for (const bar of currentBarriers) {
        drawBarrier(bar, timeNow);
    }

    // 3. Кристаллы и ключи
    currentGems.forEach(gem => {
        if (!gem.collected) drawGem(gem.x * CELL_SIZE, gem.y * CELL_SIZE, gem);
    });
    currentKeys.forEach(keyObj => {
        if (!keyObj.collected) drawKey(keyObj.x * CELL_SIZE, keyObj.y * CELL_SIZE, keyObj);
    });

    // 3.5. Сфера Тени
    for (const orb of currentOrbs) {
        drawShadowOrb(orb, timeNow);
    }

    // 4. Стены и факелы
    for (let y = 0; y < curMap.length; y++) {
        for (let x = 0; x < curMap[y].length; x++) {
            if (curMap[y][x] === 1) {
                drawWall(x, y, curMap);
                if (levelData.torches && levelData.torches.some(t => t.x === x && t.y === y)) {
                    drawTorch(x, y, timeNow);
                }
            }
        }
    }

    // 5. Охранники и статуи-дозорные (конусы + тела)
    for (const statue of currentStatues) {
        drawStatue(statue, timeNow);
    }
    for (const guard of guards) {
        drawGuard(guard, timeNow);
    }

    // 6. Игрок
    drawPlayer(player.x * CELL_SIZE, player.y * CELL_SIZE, player.bounce);
    drawShieldAura(player.x * CELL_SIZE, player.y * CELL_SIZE, timeNow);
    drawGemCue(timeNow);
    drawPortalRevealFx(timeNow);
    drawPortalTrail(timeNow);
    drawIdleHint(timeNow);

    // 7. Частицы
    for (const p of particles) {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1.0;
    }

    ctx.restore();

    // 7.5. Туман войны (экранный оверлей с вырезами света вокруг игрока и факелов)
    if (levelFogOfWar) {
        drawFogOfWar(levelData.torches || [], timeNow);

        // Сфера Тени светится сквозь туман, чтобы её можно было заметить заранее
        if (currentOrbs.some(o => !o.collected)) {
            ctx.save();
            ctx.translate(W / 2 - camera.x, H / 2 - camera.y);
            for (const orb of currentOrbs) drawShadowOrb(orb, timeNow);
            ctx.restore();
        }
    }

    // 8. Индикатор невидимости (UI поверх канваса)
    if (playerInvisible && invisibilityTimer > 0) {
        const barW = 160;
        const barH = 10;
        const barX = W / 2 - barW / 2;
        const barY = H - 36;
        const fill = (invisibilityTimer / invisibilityMax) * barW;

        ctx.save();
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.beginPath();
        ctx.roundRect(barX - 4, barY - 22, barW + 8, 36, 8);
        ctx.fill();

        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#7dd3fc';
        ctx.fillText('👁 НЕВИДИМОСТЬ', W / 2, barY - 8);

        ctx.fillStyle = '#1e3a5f';
        ctx.beginPath();
        ctx.roundRect(barX, barY, barW, barH, 5);
        ctx.fill();

        ctx.fillStyle = '#38bdf8';
        ctx.shadowColor = '#0ea5e9';
        ctx.shadowBlur = 6;
        ctx.beginPath();
        ctx.roundRect(barX, barY, fill, barH, 5);
        ctx.fill();
        ctx.restore();

    }

    // 8.5. Индикатор щита
    drawShieldHud();

    // 9. Виртуальный джойстик на мобильных
    if (touchStart && touchCurrent) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(touchStart.x, touchStart.y, 50, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        const dist = Math.min(45, Math.hypot(touchCurrent.x - touchStart.x, touchCurrent.y - touchStart.y));
        const angle = Math.atan2(touchCurrent.y - touchStart.y, touchCurrent.x - touchStart.x);
        const stickX = touchStart.x + Math.cos(angle) * dist;
        const stickY = touchStart.y + Math.sin(angle) * dist;

        ctx.beginPath();
        ctx.arc(stickX, stickY, 22, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(56, 189, 248, 0.8)';
        ctx.fill();
        ctx.restore();

    }
}

function gameLoop(now) {
    const dt = Math.min((now - lastFrameTime) / 1000, 0.1);
    lastFrameTime = now;
    update(dt);
    render();
    requestAnimationFrame(gameLoop);
}

// =======================================================
// СТАРТ ИГРЫ: УРОВЕНЬ -> ПЕРВЫЙ РЕНДЕР -> ИНИЦИАЛИЗАЦИЯ SDK И LoadingAPI.ready()
// =======================================================
setupLevel(unlockedLevel);
render();
requestAnimationFrame(gameLoop);

if (window.YandexManager) {
    window.YandexManager.init(() => {
        if (typeof window.YandexManager.loadProgress === 'function') {
            window.YandexManager.loadProgress(progress => {
                const clamped = Math.min(progress.unlockedLevel, window.LEVELS.length - 1);
                if (clamped > unlockedLevel) {
                    unlockedLevel = clamped;
                }
                if (Array.isArray(progress.cleanLevels)) {
                    progress.cleanLevels.forEach(lvlIdx => cleanLevelsSet.add(lvlIdx));
                }
            });
        }
    });
    window.YandexManager.notifyGameReady();
}